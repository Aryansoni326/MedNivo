import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth, requireRole, signQrToken, verifyQrToken } from '../lib/auth.ts';
import { prisma } from '../lib/prisma.ts';
import { sseHub } from '../lib/sseHub.ts';

const createReservationSchema = z.object({
  pharmacyId: z.string().min(2),
  planId: z.string().optional(),
  requestId: z.string().optional(),
  idempotencyKey: z.string().min(4).max(128).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(2),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

const redeemQrSchema = z.object({
  qrToken: z.string().min(10),
  pharmacyId: z.string().min(2),
});

export async function sweepExpiredReservations(): Promise<number> {
  const now = new Date();
  const expired = await prisma.reservation.findMany({
    where: {
      status: { in: ['CONFIRMED', 'READY'] },
      expiresAt: { lt: now },
    },
    select: { id: true },
  });

  let releasedCount = 0;
  for (const row of expired) {
    const done = await prisma.$transaction(async tx => {
      const locked = await tx.$queryRaw<Array<{ id: string; status: string; pharmacy_id: string }>>`
        SELECT "id", "status", "pharmacy_id"
        FROM "reservations"
        WHERE "id" = ${row.id} AND "status" IN ('CONFIRMED', 'READY')
        FOR UPDATE
      `;
      if (!locked[0]) return false;

      const items = await tx.reservationItem.findMany({
        where: { reservationId: row.id },
        orderBy: { batchId: 'asc' },
      });
      for (const item of items) {
        await tx.$executeRaw`
          UPDATE "inventory_batches"
          SET "reserved_qty" = GREATEST(0, "reserved_qty" - ${item.quantity}), "updated_at" = NOW()
          WHERE "id" = ${item.batchId}
        `;
      }

      await tx.reservation.update({
        where: { id: row.id },
        data: { status: 'EXPIRED' },
      });

      await tx.auditLog.create({
        data: {
          pharmacyId: locked[0].pharmacy_id,
          action: 'RESERVATION_EXPIRED_STOCK_RELEASED',
          entityType: 'reservation',
          entityId: row.id,
          metadata: { releasedItems: items.length },
        },
      });
      return true;
    });
    if (done) releasedCount++;
  }
  return releasedCount;
}

export async function registerReservationRoutes(app: FastifyInstance) {
  // Periodic background sweeper for expired 60-min Smart Reserve holds
  const sweeperInterval = setInterval(() => {
    void sweepExpiredReservations().catch(() => {});
  }, 60000);
  sweeperInterval.unref?.();

  // Atomic Reservation with SELECT ... FOR UPDATE (Scenario D safe)
  app.post('/reservations', { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = createReservationSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
    }
    const { pharmacyId, planId, requestId, items } = parsed.data;
    const idempotencyKey =
      (request.headers['idempotency-key'] as string | undefined) || parsed.data.idempotencyKey;
    const userId = request.authUser!.sub;

    try {
      const result = await prisma.$transaction(async tx => {
        if (idempotencyKey) {
          const existing = await tx.reservation.findUnique({
            where: { idempotencyKey },
            include: { items: true },
          });
          if (existing) {
            return { reservation: existing, idempotentReplay: true };
          }
        }

        const productIds = Array.from(new Set(items.map(i => i.productId))).sort();

        // Lock candidate batches ordered deterministically by id to eliminate deadlocks
        const lockedBatches = await tx.$queryRaw<
          Array<{
            id: string;
            product_id: string;
            qty: number;
            reserved_qty: number;
            expiry_date: Date;
            selling_price_inr: number;
          }>
        >`
          SELECT "id", "product_id", "qty", "reserved_qty", "expiry_date", "selling_price_inr"
          FROM "inventory_batches"
          WHERE "pharmacy_id" = ${pharmacyId}
            AND "product_id" = ANY(${productIds}::text[])
            AND "expiry_date" > NOW()
          ORDER BY "id"
          FOR UPDATE
        `;

        const reservationItemsData: Array<{
          productId: string;
          batchId: string;
          quantity: number;
          unitPriceInr: number;
        }> = [];
        let totalPriceInr = 0;

        for (const reqItem of items) {
          // FEFO allocation among locked usable batches
          const candidates = lockedBatches
            .filter(b => b.product_id === reqItem.productId && b.qty - b.reserved_qty > 0)
            .sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime());

          let remaining = reqItem.quantity;
          for (const b of candidates) {
            if (remaining <= 0) break;
            const available = b.qty - b.reserved_qty;
            const take = Math.min(available, remaining);
            if (take <= 0) continue;

            b.reserved_qty += take;
            remaining -= take;

            await tx.inventoryBatch.update({
              where: { id: b.id },
              data: { reservedQty: b.reserved_qty },
            });

            totalPriceInr += b.selling_price_inr * take;
            reservationItemsData.push({
              productId: reqItem.productId,
              batchId: b.id,
              quantity: take,
              unitPriceInr: b.selling_price_inr,
            });
          }

          if (remaining > 0) {
            throw Object.assign(
              new Error(`Insufficient usable stock at pharmacy ${pharmacyId} for product ${reqItem.productId}`),
              { statusCode: 409 }
            );
          }
        }

        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
        const reservationId = `res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        const reservationCode = `MN-${Math.floor(1000 + Math.random() * 9000)}-${pharmacyId.slice(-2).toUpperCase()}`;
        const { token: qrToken, jti: qrJti } = signQrToken({
          reservationId,
          pharmacyId,
          userId,
          exp: expiresAt.getTime(),
        });

        const reservation = await tx.reservation.create({
          data: {
            id: reservationId,
            reservationCode,
            idempotencyKey: idempotencyKey || null,
            requestId: requestId || null,
            userId,
            pharmacyId,
            planId: planId || null,
            status: 'CONFIRMED',
            qrToken,
            qrJti,
            expiresAt,
            totalPriceInr: Number(totalPriceInr.toFixed(2)),
            items: { create: reservationItemsData },
          },
          include: { items: true },
        });

        await tx.notification.create({
          data: {
            pharmacyId,
            type: 'NEW_RESERVATION',
            title: `Smart Reserve ${reservationCode}`,
            message: `Patient reserved ${reservationItemsData.reduce((s, i) => s + i.quantity, 0)} unit(s). Hold valid 60 mins.`,
            payload: { reservationId: reservation.id, reservationCode },
          },
        });

        await tx.auditLog.create({
          data: {
            actorUserId: userId,
            pharmacyId,
            action: 'RESERVATION_CREATED_ATOMIC',
            entityType: 'reservation',
            entityId: reservation.id,
            requestId: requestId || null,
            metadata: {
              planId: planId || null,
              totalPriceInr: reservation.totalPriceInr,
              items: reservationItemsData,
            },
          },
        });

        return { reservation, idempotentReplay: false };
      });

      sseHub.publish(`pharmacy:${pharmacyId}`, 'reservation_created', {
        reservationId: result.reservation.id,
        reservationCode: result.reservation.reservationCode,
      });
      sseHub.publish('saas:global', 'reservation_changed', {
        pharmacyId,
        reservationId: result.reservation.id,
      });

      return reply.status(result.idempotentReplay ? 200 : 201).send({
        reservation: result.reservation,
        idempotentReplay: result.idempotentReplay,
      });
    } catch (err: any) {
      if (err?.statusCode === 409) {
        return reply.status(409).send({ error: 'INSUFFICIENT_STOCK', message: err.message });
      }
      throw err;
    }
  });

  app.get('/reservations/my', { preHandler: [requireAuth] }, async (request, reply) => {
    const reservations = await prisma.reservation.findMany({
      where: { userId: request.authUser!.sub },
      include: { pharmacy: true, items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return reply.status(200).send({ reservations });
  });

  app.post('/reservations/:id/cancel', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const user = request.authUser!;

    try {
      const updated = await prisma.$transaction(async tx => {
        const locked = await tx.$queryRaw<
          Array<{ id: string; user_id: string; pharmacy_id: string; status: string }>
        >`
          SELECT "id", "user_id", "pharmacy_id", "status"
          FROM "reservations"
          WHERE "id" = ${id}
          FOR UPDATE
        `;
        const resRow = locked[0];
        if (!resRow) {
          throw Object.assign(new Error('Reservation not found'), { statusCode: 404 });
        }

        const isOwnerOrStaff =
          user.role === 'super_admin' ||
          resRow.user_id === user.sub ||
          user.pharmacyIds.includes(resRow.pharmacy_id);
        if (!isOwnerOrStaff) {
          throw Object.assign(new Error('Forbidden'), { statusCode: 403 });
        }
        if (resRow.status !== 'CONFIRMED' && resRow.status !== 'READY') {
          throw Object.assign(new Error(`Cannot cancel reservation in status ${resRow.status}`), {
            statusCode: 409,
          });
        }

        const items = await tx.reservationItem.findMany({
          where: { reservationId: id },
          orderBy: { batchId: 'asc' },
        });
        for (const item of items) {
          await tx.$executeRaw`
            UPDATE "inventory_batches"
            SET "reserved_qty" = GREATEST(0, "reserved_qty" - ${item.quantity}), "updated_at" = NOW()
            WHERE "id" = ${item.batchId}
          `;
        }

        const resUpdated = await tx.reservation.update({
          where: { id },
          data: { status: 'CANCELLED' },
          include: { items: true },
        });

        await tx.auditLog.create({
          data: {
            actorUserId: user.sub,
            pharmacyId: resRow.pharmacy_id,
            action: 'RESERVATION_CANCELLED_STOCK_RELEASED',
            entityType: 'reservation',
            entityId: id,
            metadata: { releasedItems: items.length },
          },
        });

        return resUpdated;
      });

      sseHub.publish(`pharmacy:${updated.pharmacyId}`, 'reservation_cancelled', { reservationId: id });
      sseHub.publish('saas:global', 'reservation_changed', { pharmacyId: updated.pharmacyId, reservationId: id });
      return reply.status(200).send({ reservation: updated });
    } catch (err: any) {
      if (err?.statusCode === 404) return reply.status(404).send({ error: 'NOT_FOUND', message: err.message });
      if (err?.statusCode === 403) return reply.status(403).send({ error: 'FORBIDDEN', message: err.message });
      if (err?.statusCode === 409) return reply.status(409).send({ error: 'CONFLICT', message: err.message });
      throw err;
    }
  });

  app.post(
    '/reservations/redeem-qr',
    { preHandler: [requireAuth, requireRole('pharmacy_staff', 'owner', 'super_staff', 'super_admin')] },
    async (request, reply) => {
      const parsed = redeemQrSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
      }
      const { qrToken, pharmacyId } = parsed.data;
      const user = request.authUser!;
      if (user.role !== 'super_admin' && user.role !== 'super_staff' && !user.pharmacyIds.includes(pharmacyId)) {
        return reply.status(403).send({ error: 'TENANT_ISOLATION_DENIED', message: 'Wrong pharmacy tenant' });
      }

      const verified = verifyQrToken(qrToken);
      if (!verified.valid || !verified.payload) {
        return reply.status(400).send({ error: 'INVALID_QR', message: verified.error || 'Invalid QR token' });
      }
      if (verified.payload.pharmacyId !== pharmacyId) {
        return reply.status(403).send({
          error: 'WRONG_BRANCH_QR',
          message: 'QR token was issued for a different pharmacy branch.',
        });
      }

      try {
        const redeemed = await prisma.$transaction(async tx => {
          const locked = await tx.$queryRaw<
            Array<{
              id: string;
              status: string;
              pharmacy_id: string;
              qr_redeemed_at: Date | null;
              expires_at: Date;
              user_id: string;
              total_price_inr: number;
            }>
          >`
            SELECT "id", "status", "pharmacy_id", "qr_redeemed_at", "expires_at", "user_id", "total_price_inr"
            FROM "reservations"
            WHERE "id" = ${verified.payload!.reservationId} AND "qr_jti" = ${verified.payload!.jti}
            FOR UPDATE
          `;
          const resRow = locked[0];
          if (!resRow) {
            throw Object.assign(new Error('Reservation QR record not found'), { statusCode: 404 });
          }
          if (resRow.qr_redeemed_at || resRow.status === 'DISPENSED') {
            throw Object.assign(new Error('Anti-replay protection: QR already redeemed'), { statusCode: 409 });
          }
          if (resRow.status !== 'CONFIRMED' && resRow.status !== 'READY') {
            throw Object.assign(new Error(`Cannot redeem reservation in status ${resRow.status}`), { statusCode: 409 });
          }
          if (new Date(resRow.expires_at) < new Date()) {
            throw Object.assign(new Error('Reservation hold expired'), { statusCode: 410 });
          }

          const items = await tx.reservationItem.findMany({
            where: { reservationId: resRow.id },
            include: { product: true },
            orderBy: { batchId: 'asc' },
          });

          for (const item of items) {
            await tx.$executeRaw`
              UPDATE "inventory_batches"
              SET "qty" = "qty" - ${item.quantity},
                  "reserved_qty" = GREATEST(0, "reserved_qty" - ${item.quantity}),
                  "updated_at" = NOW()
              WHERE "id" = ${item.batchId}
            `;
          }

          const updatedRes = await tx.reservation.update({
            where: { id: resRow.id },
            data: { status: 'DISPENSED', qrRedeemedAt: new Date() },
            include: { items: true },
          });

          const order = await tx.order.create({
            data: {
              orderNumber: `ORD-${Date.now().toString().slice(-6)}`,
              userId: resRow.user_id,
              pharmacyId: resRow.pharmacy_id,
              reservationId: resRow.id,
              source: 'DISCOVER_PICKUP',
              paymentMethod: 'COUNTER_QR',
              subtotalInr: Number((resRow.total_price_inr / 1.12).toFixed(2)),
              taxInr: Number((resRow.total_price_inr - resRow.total_price_inr / 1.12).toFixed(2)),
              totalInr: resRow.total_price_inr,
              items: {
                create: items.map(i => ({
                  productId: i.productId,
                  batchId: i.batchId,
                  productName: i.product.brandName,
                  quantity: i.quantity,
                  unitPriceInr: i.unitPriceInr,
                  gstRate: i.product.gstRate || 12,
                  lineTotalInr: Number((i.unitPriceInr * i.quantity).toFixed(2)),
                })),
              },
            },
          });

          await tx.auditLog.create({
            data: {
              actorUserId: user.sub,
              pharmacyId,
              action: 'RESERVATION_QR_REDEEMED',
              entityType: 'reservation',
              entityId: resRow.id,
              metadata: { jti: verified.payload!.jti, orderId: order.id },
            },
          });

          return { reservation: updatedRes, order };
        });

        sseHub.publish(`pharmacy:${pharmacyId}`, 'qr_redeemed', {
          reservationId: redeemed.reservation.id,
          orderId: redeemed.order.id,
        });
        sseHub.publish('saas:global', 'reservation_changed', {
          pharmacyId,
          reservationId: redeemed.reservation.id,
        });
        return reply.status(200).send(redeemed);
      } catch (err: any) {
        if (err?.statusCode === 404) return reply.status(404).send({ error: 'NOT_FOUND', message: err.message });
        if (err?.statusCode === 409) return reply.status(409).send({ error: 'CONFLICT', message: err.message });
        if (err?.statusCode === 410) return reply.status(410).send({ error: 'EXPIRED', message: err.message });
        throw err;
      }
    }
  );
}
