import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { requireAuth, requirePharmacyTenantAccess } from '../lib/auth.ts';
import { prisma, withDbRetry } from '../lib/prisma.ts';
import { sseHub } from '../lib/sseHub.ts';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

const createProductSchema = z.object({
  id: z.string().min(2).max(64).optional(),
  name: z.string().min(2).max(160),
  brandName: z.string().min(2).max(160),
  genericName: z.string().min(2).max(200),
  saltComposition: z.string().min(2).max(240),
  strength: z.string().min(1).max(60),
  dosageForm: z.string().min(1).max(60),
  packSize: z.string().min(1).max(80),
  manufacturer: z.string().min(2).max(160),
  category: z.string().min(2).max(80),
  hsnCode: z.string().max(20).optional(),
  gstRate: z.number().min(0).max(28).optional(),
  barcode: z.string().max(64).optional(),
  rxRequired: z.boolean().optional(),
  mrpInr: z.number().positive(),
  sellingPriceInr: z.number().positive(),
});

const createBatchSchema = z.object({
  productId: z.string().min(2),
  batchNumber: z.string().min(1).max(64),
  qty: z.number().int().min(1),
  expiryDate: z.string().min(8),
  purchasePriceInr: z.number().positive(),
  sellingPriceInr: z.number().positive(),
  supplierName: z.string().max(160).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
});

const adjustBatchSchema = z.object({
  qtyDelta: z.number().int().optional(),
  newQty: z.number().int().min(0).optional(),
  reason: z.string().min(2).max(240),
});

const posCheckoutSchema = z.object({
  idempotencyKey: z.string().min(4).max(128).optional(),
  customerName: z.string().max(120).optional(),
  paymentMethod: z.string().min(2).max(40).default('UPI'),
  discountInr: z.number().min(0).default(0),
  items: z
    .array(
      z.object({
        productId: z.string().min(2),
        quantity: z.number().int().positive(),
        unitPriceInr: z.number().positive().optional(),
      })
    )
    .min(1),
});

export async function registerPharmacyRoutes(app: FastifyInstance) {
  // Public / Patient Discovery
  app.get('/pharmacies', async (request, reply) => {
    const q = request.query as { lat?: string; lng?: string; city?: string };
    const lat = q.lat ? Number(q.lat) : 23.0225;
    const lng = q.lng ? Number(q.lng) : 72.5714;

    const rows = await prisma.pharmacy.findMany({
      where: q.city ? { city: { contains: q.city, mode: 'insensitive' } } : undefined,
      orderBy: { id: 'asc' },
    });

    const enriched = rows
      .map(p => ({
        ...p,
        distanceKm: haversineKm(lat, lng, p.lat, p.lng),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return reply.status(200).send({ pharmacies: enriched });
  });

  app.get('/products', async (request, reply) => {
    const q = request.query as { search?: string; category?: string; limit?: string };
    const take = Math.min(Number(q.limit || 100), 250);
    const search = q.search?.trim();

    const products = await prisma.product.findMany({
      where: {
        isArchived: false,
        ...(q.category ? { category: { contains: q.category, mode: 'insensitive' } } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { brandName: { contains: search, mode: 'insensitive' } },
                { genericName: { contains: search, mode: 'insensitive' } },
                { saltComposition: { contains: search, mode: 'insensitive' } },
                { barcode: { equals: search } },
              ],
            }
          : {}),
      },
      take,
      orderBy: { name: 'asc' },
    });

    return reply.status(200).send({ products });
  });

  // Live availability engine: computes Physical Usable (non-expired) - Reserved Stock,
  // excluding stale inventory older than STALE_INVENTORY_MINUTES from live confirmed availability.
  app.get('/availability', async (request, reply) => {
    const q = request.query as { productId?: string; pharmacyId?: string; lat?: string; lng?: string };
    const staleMinutes = Number(process.env.STALE_INVENTORY_MINUTES || 30);
    const staleCutoff = new Date(Date.now() - staleMinutes * 60 * 1000);
    const now = new Date();
    const lat = q.lat ? Number(q.lat) : 23.0225;
    const lng = q.lng ? Number(q.lng) : 72.5714;

    const batches = await prisma.inventoryBatch.findMany({
      where: {
        ...(q.productId ? { productId: q.productId } : {}),
        ...(q.pharmacyId ? { pharmacyId: q.pharmacyId } : {}),
        expiryDate: { gt: now },
      },
      include: {
        pharmacy: true,
        product: true,
      },
      orderBy: [{ expiryDate: 'asc' }, { id: 'asc' }],
    });

    const grouped = new Map<string, any>();
    for (const b of batches) {
      const usable = Math.max(0, b.qty - b.reservedQty);
      if (usable <= 0) continue;
      const isFresh = b.updatedAt >= staleCutoff;
      const key = `${b.pharmacyId}:${b.productId}`;
      const existing = grouped.get(key);
      if (!existing) {
        grouped.set(key, {
          pharmacyId: b.pharmacyId,
          pharmacyName: b.pharmacy.name,
          address: b.pharmacy.address,
          distanceKm: haversineKm(lat, lng, b.pharmacy.lat, b.pharmacy.lng),
          pickupEnabled: b.pharmacy.pickupEnabled,
          deliveryEnabled: b.pharmacy.deliveryEnabled,
          productId: b.productId,
          productName: b.product.brandName,
          strength: b.product.strength,
          dosageForm: b.product.dosageForm,
          sellingPriceInr: b.sellingPriceInr,
          reservableQty: isFresh ? usable : 0,
          staleQty: isFresh ? 0 : usable,
          freshnessStatus: isFresh ? 'RECENTLY_SYNCHRONIZED' : 'STALE_INFORMATION',
          lastUpdatedAt: b.updatedAt.toISOString(),
        });
      } else {
        if (isFresh) {
          existing.reservableQty += usable;
          existing.freshnessStatus = 'RECENTLY_SYNCHRONIZED';
        } else {
          existing.staleQty += usable;
        }
        if (b.updatedAt.toISOString() > existing.lastUpdatedAt) {
          existing.lastUpdatedAt = b.updatedAt.toISOString();
        }
      }
    }

    return reply.status(200).send({
      staleThresholdMinutes: staleMinutes,
      results: Array.from(grouped.values()).sort((a, b) => a.distanceKm - b.distanceKm),
    });
  });

  // ============================================================================
  // Tenant-Isolated PharmaOS Routes
  // ============================================================================

  app.get(
    '/pharmacies/:pharmacyId/dashboard',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId } = request.params as { pharmacyId: string };
      const now = new Date();
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      const nearExpiryCutoff = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

      const [batches, todayOrdersAgg, totalOrders, pendingReservations, recentOrders] = await Promise.all([
        prisma.inventoryBatch.findMany({ where: { pharmacyId }, include: { product: true } }),
        prisma.order.aggregate({
          where: { pharmacyId, createdAt: { gte: startOfDay } },
          _sum: { totalInr: true },
          _count: true,
        }),
        prisma.order.count({ where: { pharmacyId } }),
        prisma.reservation.count({ where: { pharmacyId, status: { in: ['CONFIRMED', 'READY'] } } }),
        prisma.order.findMany({
          where: { pharmacyId },
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { items: true },
        }),
      ]);

      const usableBatches = batches.filter(b => b.expiryDate > now && b.qty - b.reservedQty > 0);
      const lowStockBatches = usableBatches.filter(b => b.qty - b.reservedQty <= b.lowStockThreshold);
      const nearExpiryBatches = batches.filter(b => b.expiryDate > now && b.expiryDate <= nearExpiryCutoff && b.qty > 0);
      const expiredBatches = batches.filter(b => b.expiryDate <= now && b.qty > 0);
      const uniqueAvailableProducts = new Set(usableBatches.map(b => b.productId)).size;

      return reply.status(200).send({
        pharmacyId,
        metrics: {
          todaySalesInr: Number((todayOrdersAgg._sum.totalInr || 0).toFixed(2)),
          todayOrdersCount: todayOrdersAgg._count,
          totalOrders,
          pendingReservations,
          availableProducts: uniqueAvailableProducts,
          lowStockCount: lowStockBatches.length,
          nearExpiryCount: nearExpiryBatches.length,
          expiredCount: expiredBatches.length,
        },
        recentOrders,
        alerts: [
          ...expiredBatches.slice(0, 5).map(b => ({
            type: 'EXPIRED_BATCH',
            batchId: b.id,
            productName: b.product.brandName,
            batchNumber: b.batchNumber,
            expiryDate: b.expiryDate,
          })),
          ...nearExpiryBatches.slice(0, 5).map(b => ({
            type: 'NEAR_EXPIRY',
            batchId: b.id,
            productName: b.product.brandName,
            batchNumber: b.batchNumber,
            expiryDate: b.expiryDate,
          })),
        ],
      });
    }
  );

  app.get(
    '/pharmacies/:pharmacyId/inventory',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId } = request.params as { pharmacyId: string };
      const batches = await prisma.inventoryBatch.findMany({
        where: { pharmacyId },
        include: { product: true },
        orderBy: [{ expiryDate: 'asc' }, { id: 'asc' }],
      });
      const now = new Date();
      return reply.status(200).send({
        pharmacyId,
        batches: batches.map(b => ({
          ...b,
          availableQty: b.expiryDate > now ? Math.max(0, b.qty - b.reservedQty) : 0,
          isExpired: b.expiryDate <= now,
        })),
      });
    }
  );

  app.post(
    '/pharmacies/:pharmacyId/products',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId } = request.params as { pharmacyId: string };
      const parsed = createProductSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
      }
      const id = parsed.data.id || `prod_${pharmacyId}_${Date.now().toString(36)}`;
      const created = await prisma.product.create({
        data: {
          ...parsed.data,
          id,
          ownerPharmacyId: pharmacyId,
        },
      });
      await prisma.auditLog.create({
        data: {
          actorUserId: request.authUser!.sub,
          pharmacyId,
          action: 'PRODUCT_CREATED',
          entityType: 'product',
          entityId: created.id,
          metadata: { brandName: created.brandName, strength: created.strength },
        },
      });
      return reply.status(201).send({ product: created });
    }
  );

  app.post('/pharmacies/:pharmacyId/inventory/publish', async (request, reply) => {
    const { pharmacyId } = request.params as { pharmacyId: string };
    const schema = z.object({
      id: z.string().min(1),
      brandName: z.string().min(1),
      genericComposition: z.string().optional(),
      strength: z.string().optional(),
      dosageForm: z.string().optional(),
      packSize: z.string().optional(),
      mrp: z.number().min(0).default(50),
      sellingPrice: z.number().min(0).default(45),
      quantity: z.number().int().min(1).default(1),
      batchNumber: z.string().optional(),
      expiryDate: z.string().optional(),
      manufacturer: z.string().optional(),
      categoryName: z.string().optional(),
    });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
    }
    const d = parsed.data;
    const pharmacy = await prisma.pharmacy.findUnique({ where: { id: pharmacyId } });
    if (!pharmacy) {
      return reply.status(404).send({ error: 'PHARMACY_NOT_FOUND' });
    }

    const product = await prisma.product.upsert({
      where: { id: d.id },
      update: {
        name: d.brandName,
        brandName: d.brandName,
        genericName: d.genericComposition || d.brandName,
        saltComposition: d.genericComposition || d.brandName,
        strength: d.strength || 'Standard',
        dosageForm: d.dosageForm || 'TABLET',
        mrpInr: d.mrp,
        sellingPriceInr: d.sellingPrice,
        category: d.categoryName || 'Medicine',
      },
      create: {
        id: d.id,
        name: d.brandName,
        brandName: d.brandName,
        genericName: d.genericComposition || d.brandName,
        saltComposition: d.genericComposition || d.brandName,
        strength: d.strength || 'Standard',
        dosageForm: d.dosageForm || 'TABLET',
        packSize: d.packSize || '1 Pack',
        manufacturer: d.manufacturer || 'Verified Supplier',
        category: d.categoryName || 'Medicine',
        mrpInr: d.mrp,
        sellingPriceInr: d.sellingPrice,
        ownerPharmacyId: pharmacyId,
      },
    });

    const batchNo = d.batchNumber || `MN-${Math.floor(5000 + Math.random() * 4000)}`;
    const expDate = d.expiryDate && !Number.isNaN(Date.parse(d.expiryDate))
      ? new Date(d.expiryDate)
      : new Date('2028-06-01');

    const batch = await prisma.inventoryBatch.upsert({
      where: {
        pharmacyId_productId_batchNumber: {
          pharmacyId,
          productId: product.id,
          batchNumber: batchNo,
        },
      },
      update: {
        qty: { increment: d.quantity },
        sellingPriceInr: d.sellingPrice,
        expiryDate: expDate,
      },
      create: {
        pharmacyId,
        productId: product.id,
        batchNumber: batchNo,
        qty: d.quantity,
        reservedQty: 0,
        expiryDate: expDate,
        purchasePriceInr: Math.round(d.mrp * 0.72),
        sellingPriceInr: d.sellingPrice,
        lowStockThreshold: 10,
      },
    });

    sseHub.publish('saas:global', 'inventory_changed', { pharmacyId, productId: product.id });
    return reply.status(200).send({ ok: true, product, batch });
  });

  app.post(
    '/pharmacies/:pharmacyId/inventory/batches',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId } = request.params as { pharmacyId: string };
      const parsed = createBatchSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
      }
      const d = parsed.data;
      const batch = await prisma.inventoryBatch.upsert({
        where: {
          pharmacyId_productId_batchNumber: {
            pharmacyId,
            productId: d.productId,
            batchNumber: d.batchNumber,
          },
        },
        update: {
          qty: { increment: d.qty },
          expiryDate: new Date(d.expiryDate),
          purchasePriceInr: d.purchasePriceInr,
          sellingPriceInr: d.sellingPriceInr,
          supplierName: d.supplierName || null,
          lowStockThreshold: d.lowStockThreshold ?? 10,
        },
        create: {
          pharmacyId,
          productId: d.productId,
          batchNumber: d.batchNumber,
          qty: d.qty,
          reservedQty: 0,
          expiryDate: new Date(d.expiryDate),
          purchasePriceInr: d.purchasePriceInr,
          sellingPriceInr: d.sellingPriceInr,
          supplierName: d.supplierName || null,
          lowStockThreshold: d.lowStockThreshold ?? 10,
        },
      });

      await prisma.auditLog.create({
        data: {
          actorUserId: request.authUser!.sub,
          pharmacyId,
          action: 'BATCH_STOCK_IN',
          entityType: 'inventory_batch',
          entityId: batch.id,
          metadata: { productId: d.productId, batchNumber: d.batchNumber, addedQty: d.qty },
        },
      });
      sseHub.publish(`pharmacy:${pharmacyId}`, 'inventory_updated', { pharmacyId, batchId: batch.id });
      return reply.status(201).send({ batch });
    }
  );

  app.patch(
    '/pharmacies/:pharmacyId/inventory/batches/:batchId',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId, batchId } = request.params as { pharmacyId: string; batchId: string };
      const parsed = adjustBatchSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
      }

      try {
        const updated = await prisma.$transaction(async tx => {
          const rows = await tx.$queryRaw<Array<{ id: string; qty: number; reserved_qty: number }>>`
            SELECT "id", "qty", "reserved_qty"
            FROM "inventory_batches"
            WHERE "id" = ${batchId} AND "pharmacy_id" = ${pharmacyId}
            FOR UPDATE
          `;
          const current = rows[0];
          if (!current) {
            throw Object.assign(new Error('Batch not found for pharmacy'), { statusCode: 404 });
          }

          const nextQty =
            parsed.data.newQty !== undefined
              ? parsed.data.newQty
              : current.qty + (parsed.data.qtyDelta || 0);

          if (nextQty < current.reserved_qty || nextQty < 0) {
            throw Object.assign(
              new Error(`Cannot reduce quantity below reserved units (${current.reserved_qty})`),
              { statusCode: 409 }
            );
          }

          const batch = await tx.inventoryBatch.update({
            where: { id: batchId },
            data: { qty: nextQty },
          });

          await tx.auditLog.create({
            data: {
              actorUserId: request.authUser!.sub,
              pharmacyId,
              action: 'BATCH_STOCK_ADJUSTED',
              entityType: 'inventory_batch',
              entityId: batchId,
              metadata: { previousQty: current.qty, nextQty, reason: parsed.data.reason },
            },
          });

          return batch;
        });

        sseHub.publish(`pharmacy:${pharmacyId}`, 'inventory_updated', { pharmacyId, batchId: updated.id });
        return reply.status(200).send({ batch: updated });
      } catch (err: any) {
        if (err?.statusCode === 404) {
          return reply.status(404).send({ error: 'NOT_FOUND', message: err.message });
        }
        if (err?.statusCode === 409) {
          return reply.status(409).send({ error: 'CONFLICT', message: err.message });
        }
        throw err;
      }
    }
  );

  app.get(
    '/pharmacies/:pharmacyId/reservations',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId } = request.params as { pharmacyId: string };
      const reservations = await prisma.reservation.findMany({
        where: { pharmacyId },
        include: { items: { include: { product: true } }, user: { select: { id: true, fullName: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
      });
      return reply.status(200).send({ reservations });
    }
  );

  app.post(
    '/pharmacies/:pharmacyId/pos/checkout',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId } = request.params as { pharmacyId: string };
      const parsed = posCheckoutSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
      }
      const d = parsed.data;
      const idempotencyKey =
        (request.headers['idempotency-key'] as string | undefined) || d.idempotencyKey;

      try {
        const order = await prisma.$transaction(async tx => {
          if (idempotencyKey) {
            const existing = await tx.order.findUnique({
              where: { idempotencyKey },
              include: { items: true },
            });
            if (existing) return existing;
          }

          const productIds = Array.from(new Set(d.items.map(i => i.productId))).sort();
          // Lock batches ordered by id to avoid deadlocks across concurrent checkouts/reservations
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

          const products = await tx.product.findMany({ where: { id: { in: productIds } } });
          const prodMap = new Map(products.map(p => [p.id, p]));

          const orderItemsData: Array<{
            productId: string;
            batchId: string;
            productName: string;
            quantity: number;
            unitPriceInr: number;
            gstRate: number;
            lineTotalInr: number;
          }> = [];

          let subtotalInr = 0;
          let taxInr = 0;

          for (const reqItem of d.items) {
            const prod = prodMap.get(reqItem.productId);
            if (!prod) {
              throw Object.assign(new Error(`Unknown product ${reqItem.productId}`), { statusCode: 400 });
            }

            // FEFO sort among locked batches for this product
            const candidates = lockedBatches
              .filter(b => b.product_id === reqItem.productId && b.qty - b.reserved_qty > 0)
              .sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime());

            let remaining = reqItem.quantity;
            for (const b of candidates) {
              if (remaining <= 0) break;
              const freeQty = b.qty - b.reserved_qty;
              const take = Math.min(freeQty, remaining);
              if (take <= 0) continue;

              b.qty -= take;
              remaining -= take;
              await tx.inventoryBatch.update({
                where: { id: b.id },
                data: { qty: b.qty },
              });

              const unitPrice = reqItem.unitPriceInr ?? b.selling_price_inr;
              const lineSub = unitPrice * take;
              const gstRate = prod.gstRate || 12;
              const lineTax = (lineSub * gstRate) / (100 + gstRate);
              subtotalInr += lineSub - lineTax;
              taxInr += lineTax;

              orderItemsData.push({
                productId: prod.id,
                batchId: b.id,
                productName: prod.brandName,
                quantity: take,
                unitPriceInr: unitPrice,
                gstRate,
                lineTotalInr: Number(lineSub.toFixed(2)),
              });
            }

            if (remaining > 0) {
              throw Object.assign(new Error(`Insufficient usable stock for ${prod.brandName}`), {
                statusCode: 409,
              });
            }
          }

          const totalInr = Math.max(0, Number((subtotalInr + taxInr - d.discountInr).toFixed(2)));
          const createdOrder = await tx.order.create({
            data: {
              orderNumber: `INV-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
              idempotencyKey: idempotencyKey || null,
              pharmacyId,
              source: 'POS_WALKIN',
              paymentMethod: d.paymentMethod,
              customerName: d.customerName || 'Walk-in Customer',
              subtotalInr: Number(subtotalInr.toFixed(2)),
              taxInr: Number(taxInr.toFixed(2)),
              discountInr: d.discountInr,
              totalInr,
              items: { create: orderItemsData },
            },
            include: { items: true },
          });

          await tx.auditLog.create({
            data: {
              actorUserId: request.authUser!.sub,
              pharmacyId,
              action: 'POS_ORDER_COMPLETED',
              entityType: 'order',
              entityId: createdOrder.id,
              metadata: { totalInr, itemCount: orderItemsData.length },
            },
          });

          return createdOrder;
        });

        sseHub.publish(`pharmacy:${pharmacyId}`, 'order_completed', { pharmacyId, orderId: order.id });
        sseHub.publish('saas:global', 'inventory_changed', { pharmacyId, source: 'POS_WALKIN' });
        return reply.status(201).send({ order });
      } catch (err: any) {
        if (err?.statusCode === 400) {
          return reply.status(400).send({ error: 'BAD_REQUEST', message: err.message });
        }
        if (err?.statusCode === 409) {
          return reply.status(409).send({ error: 'INSUFFICIENT_STOCK', message: err.message });
        }
        throw err;
      }
    }
  );

  app.get(
    '/pharmacies/:pharmacyId/orders',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId } = request.params as { pharmacyId: string };
      const orders = await prisma.order.findMany({
        where: { pharmacyId },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      });
      return reply.status(200).send({ orders });
    }
  );

  app.get(
    '/pharmacies/:pharmacyId/audit-logs',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId } = request.params as { pharmacyId: string };
      const logs = await prisma.auditLog.findMany({
        where: { pharmacyId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      return reply.status(200).send({ logs });
    }
  );

  app.post('/pharmacies/register', async (request, reply) => {
    const schema = z.object({
      pharmacyName: z.string().trim().min(2).max(180),
      ownerName: z.string().trim().min(2).max(120),
      mobileNumber: z.string().trim().min(7).max(20),
      email: z.string().trim().email().optional().or(z.literal('')),
      location: z.string().trim().min(4).max(300),
      district: z.string().trim().max(80).optional(),
      city: z.string().trim().min(2).max(80),
      state: z.string().trim().min(2).max(80),
      pincode: z.string().trim().min(4).max(12),
      drugLicenseNumber: z.string().trim().min(3).max(80),
      gstNumber: z.string().trim().min(5).max(30),
      licenseDocumentName: z.string().trim().max(200).optional(),
      licenseDocumentData: z.string().max(8_000_000).optional(),
      openingHours: z.string().trim().max(120).optional(),
      deliverySupported: z.boolean().optional(),
      planTier: z.string().trim().max(80).optional(),
    });

    const body = schema.parse(request.body);
    const districtValue = (body.district || body.city).trim();
    const validation = evaluatePharmacyRegistration({
      gstNumber: body.gstNumber.toUpperCase(),
      drugLicenseNumber: body.drugLicenseNumber,
      licenseDocumentData: body.licenseDocumentData,
      mobileNumber: body.mobileNumber,
      pincode: body.pincode,
      location: body.location,
      district: districtValue,
      city: body.city,
      state: body.state,
      email: body.email,
    });

    const now = new Date();
    const year = now.getFullYear();
    const yearShort = String(year).slice(-2);
    const startOfYear = new Date(year, 0, 1);
    const startOfNextYear = new Date(year + 1, 0, 1);

    const existingCountThisYear = await prisma.registeredPharmacy.count({
      where: {
        createdAt: {
          gte: startOfYear,
          lt: startOfNextYear,
        },
      },
    });

    let seq = existingCountThisYear + 1;
    let created:
      | {
          id: string;
          pharmacyName: string;
          ownerName: string;
          mobileNumber: string;
          district: string;
          city: string;
          state: string;
          status: string;
          validationScore: number;
          validationChecklist: unknown;
          createdAt: Date;
        }
      | undefined;

    for (let attempt = 0; attempt < 10; attempt++) {
      const candidateId = `Med${yearShort}@${seq + attempt}`;
      try {
        created = await prisma.registeredPharmacy.create({
          data: {
            id: candidateId,
            pharmacyName: body.pharmacyName,
            ownerName: body.ownerName,
            mobileNumber: body.mobileNumber,
            email: body.email || null,
            location: body.location,
            district: districtValue,
            city: body.city,
            state: body.state,
            pincode: body.pincode,
            drugLicenseNumber: body.drugLicenseNumber,
            gstNumber: body.gstNumber.toUpperCase(),
            licenseDocumentName: body.licenseDocumentName || null,
            licenseDocumentData: body.licenseDocumentData || null,
            openingHours: body.openingHours || '08:00 AM - 10:00 PM',
            deliverySupported: body.deliverySupported ?? true,
            planTier: body.planTier || 'Starter (₹499/mo)',
            validationScore: validation.score,
            validationChecklist: validation.checklist,
          },
          select: {
            id: true,
            pharmacyName: true,
            ownerName: true,
            mobileNumber: true,
            district: true,
            city: true,
            state: true,
            status: true,
            validationScore: true,
            validationChecklist: true,
            createdAt: true,
          },
        });
        break;
      } catch (err: any) {
        if (err?.code === 'P2002' && attempt < 9) continue;
        throw err;
      }
    }

    if (!created) {
      throw new Error('Could not allocate pharmacy registration ID');
    }

    return reply.status(201).send({
      registration: created,
      message: 'Pharmacy registration submitted successfully.',
    });
  });

  app.get('/pharmacies/registration-status', async (request, reply) => {
    const query = request.query as { id?: string; mobile?: string };
    const id = query.id?.trim();
    const mobile = query.mobile?.trim();
    if (!id && !mobile) {
      return reply.status(400).send({ error: 'BAD_REQUEST', message: 'Provide registration id or mobile number' });
    }
    const reg = await prisma.registeredPharmacy.findFirst({
      where: id ? { id } : { mobileNumber: mobile },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        pharmacyName: true,
        ownerName: true,
        mobileNumber: true,
        email: true,
        location: true,
        district: true,
        city: true,
        state: true,
        pincode: true,
        drugLicenseNumber: true,
        gstNumber: true,
        licenseDocumentName: true,
        planTier: true,
        validationScore: true,
        validationChecklist: true,
        status: true,
        rejectionReason: true,
        requestedDocument: true,
        requestedDocumentMessage: true,
        requestedByStaffName: true,
        reviewedByStaffName: true,
        approvedAt: true,
        pharmacyId: true,
        createdAt: true,
      },
    });
    if (!reg) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'No pharmacy registration found' });
    }
    const ownerStaff = reg.pharmacyId
      ? await prisma.pharmacyStaff.findFirst({
          where: { pharmacyId: reg.pharmacyId, staffRole: 'owner', isActive: true },
          select: { id: true },
        })
      : null;
    return reply.status(200).send({
      registration: {
        ...reg,
        ownerConfigured: Boolean(ownerStaff),
      },
    });
  });

  app.post('/pharmacies/registrations/:id/resubmit-document', async (request, reply) => {
    const { id } = request.params as { id: string };
    const schema = z.object({
      licenseDocumentName: z.string().trim().min(1).max(200),
      licenseDocumentData: z.string().min(10).max(8_000_000),
      drugLicenseNumber: z.string().trim().min(3).max(80).optional(),
      gstNumber: z.string().trim().min(5).max(30).optional(),
    });
    const body = schema.parse(request.body);
    const existing = await prisma.registeredPharmacy.findUnique({ where: { id } });
    if (!existing) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Registration not found' });
    }
    const nextGst = (body.gstNumber || existing.gstNumber).toUpperCase();
    const nextLicense = body.drugLicenseNumber || existing.drugLicenseNumber;
    const validation = evaluatePharmacyRegistration({
      gstNumber: nextGst,
      drugLicenseNumber: nextLicense,
      licenseDocumentData: body.licenseDocumentData,
      mobileNumber: existing.mobileNumber,
      pincode: existing.pincode,
      location: existing.location,
      district: existing.district || existing.city,
      city: existing.city,
      state: existing.state,
      email: existing.email || undefined,
    });

    const updated = await prisma.registeredPharmacy.update({
      where: { id },
      data: {
        licenseDocumentName: body.licenseDocumentName,
        licenseDocumentData: body.licenseDocumentData,
        drugLicenseNumber: nextLicense,
        gstNumber: nextGst,
        validationScore: validation.score,
        validationChecklist: validation.checklist,
        status: 'PENDING_VERIFICATION',
        requestedDocument: null,
        requestedDocumentMessage: null,
      },
      select: {
        id: true,
        pharmacyName: true,
        status: true,
        validationScore: true,
        validationChecklist: true,
      },
    });
    return reply.status(200).send({ registration: updated });
  });

  app.get('/pharmacies/registrations', async (request, reply) => {
    const query = request.query as { status?: string };
    const where = query.status ? { status: query.status } : {};
    const registrations = await prisma.registeredPharmacy.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const approvedPharmacyIds = registrations
      .map((r) => r.pharmacyId)
      .filter((pid): pid is string => Boolean(pid));

    const [ordersAgg, deliveriesAgg, stockAgg] = approvedPharmacyIds.length
      ? await Promise.all([
          prisma.order.groupBy({
            by: ['pharmacyId'],
            where: { pharmacyId: { in: approvedPharmacyIds } },
            _count: { _all: true },
          }),
          prisma.order.groupBy({
            by: ['pharmacyId'],
            where: { pharmacyId: { in: approvedPharmacyIds }, status: 'COMPLETED' },
            _count: { _all: true },
          }),
          prisma.inventoryBatch.groupBy({
            by: ['pharmacyId'],
            where: { pharmacyId: { in: approvedPharmacyIds }, qty: { gt: 0 } },
            _count: { _all: true },
          }),
        ])
      : [[], [], []];

    const ordersMap = new Map(ordersAgg.map((o) => [o.pharmacyId, o._count._all]));
    const deliveriesMap = new Map(deliveriesAgg.map((d) => [d.pharmacyId, d._count._all]));
    const stockMap = new Map(stockAgg.map((s) => [s.pharmacyId, s._count._all]));

    const enriched = registrations.map((r) => ({
      ...r,
      ordersCount: r.pharmacyId ? ordersMap.get(r.pharmacyId) || 0 : 0,
      deliveriesCount: r.pharmacyId ? deliveriesMap.get(r.pharmacyId) || 0 : 0,
      activeProductsCount: r.pharmacyId ? stockMap.get(r.pharmacyId) || 0 : 0,
    }));

    return reply.status(200).send({ registrations: enriched });
  });

  app.post('/pharmacies/registrations/:id/approve', async (request, reply) => {
    const { id } = request.params as { id: string };
    const schema = z.object({
      staffName: z.string().trim().min(2).max(120).optional(),
      planTier: z.string().trim().max(80).optional(),
    });
    const body = schema.parse(request.body || {});
    const existing = await prisma.registeredPharmacy.findUnique({ where: { id } });
    if (!existing) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Registration not found' });
    }

    const pharmacyId = existing.pharmacyId || `phm_${existing.id.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`;
    const coords = cityCoordinatesFor(existing.city);

    const result = await prisma.$transaction(async (tx) => {
      const pharmacy = await tx.pharmacy.upsert({
        where: { id: pharmacyId },
        create: {
          id: pharmacyId,
          legalName: existing.pharmacyName,
          name: existing.pharmacyName,
          branchName: existing.district || existing.city,
          city: existing.city,
          address: `${existing.location}, ${existing.district || existing.city}, ${existing.state} - ${existing.pincode}`,
          lat: coords.lat,
          lng: coords.lng,
          phone: existing.mobileNumber,
          gstin: existing.gstNumber,
          licenseNumber: existing.drugLicenseNumber,
          openingHours: existing.openingHours || '08:00 AM - 10:00 PM',
          deliveryEnabled: existing.deliverySupported,
          pickupEnabled: true,
          isVerified: true,
          isOpen: true,
        },
        update: {
          name: existing.pharmacyName,
          branchName: existing.district || existing.city,
          city: existing.city,
          address: `${existing.location}, ${existing.district || existing.city}, ${existing.state} - ${existing.pincode}`,
          phone: existing.mobileNumber,
          gstin: existing.gstNumber,
          licenseNumber: existing.drugLicenseNumber,
          openingHours: existing.openingHours || '08:00 AM - 10:00 PM',
          deliveryEnabled: existing.deliverySupported,
          isVerified: true,
          isOpen: true,
        },
      });

      const registration = await tx.registeredPharmacy.update({
        where: { id },
        data: {
          status: 'APPROVED',
          approvedAt: new Date(),
          pharmacyId: pharmacy.id,
          planTier: body.planTier || existing.planTier,
          reviewedByStaffName: body.staffName || 'MedNivo Super Staff',
          rejectionReason: null,
          requestedDocument: null,
          requestedDocumentMessage: null,
        },
      });

      return { pharmacy, registration };
    });

    return reply.status(200).send(result);
  });

  app.post('/pharmacies/registrations/:id/reject', async (request, reply) => {
    const { id } = request.params as { id: string };
    const schema = z.object({
      reason: z.string().trim().min(4).max(500),
      staffName: z.string().trim().min(2).max(120).optional(),
    });
    const body = schema.parse(request.body);
    const existing = await prisma.registeredPharmacy.findUnique({ where: { id } });
    if (!existing) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Registration not found' });
    }
    const updated = await prisma.registeredPharmacy.update({
      where: { id },
      data: {
        status: 'REJECTED',
        rejectionReason: body.reason,
        reviewedByStaffName: body.staffName || 'MedNivo Super Staff',
      },
    });
    return reply.status(200).send({ registration: updated });
  });

  app.post('/pharmacies/registrations/:id/request-document', async (request, reply) => {
    const { id } = request.params as { id: string };
    const schema = z.object({
      documentName: z.string().trim().min(2).max(160),
      note: z.string().trim().max(400).optional(),
      staffName: z.string().trim().min(2).max(120).optional(),
    });
    const body = schema.parse(request.body);
    const existing = await prisma.registeredPharmacy.findUnique({ where: { id } });
    if (!existing) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: 'Registration not found' });
    }
    const staff = body.staffName || 'Krina Patel (MedNivo Onboarding Team)';
    const professionalMessage = `Dear ${existing.ownerName}, our verification specialist ${staff} has reviewed your application (${existing.id}) for ${existing.pharmacyName}. To complete your pharmacy approval, please upload a clear copy of your "${body.documentName}".${body.note ? ` Note: ${body.note}` : ''}`;

    const updated = await prisma.registeredPharmacy.update({
      where: { id },
      data: {
        status: 'DOCUMENT_REQUESTED',
        requestedDocument: body.documentName,
        requestedDocumentMessage: professionalMessage,
        requestedByStaffName: staff,
      },
    });
    return reply.status(200).send({ registration: updated });
  });

  app.get('/pharmacies/approved-directory', async (_request, reply) => {
    const approved = await prisma.registeredPharmacy.findMany({
      where: { status: 'APPROVED' },
      orderBy: { approvedAt: 'desc' },
      select: {
        id: true,
        pharmacyId: true,
        pharmacyName: true,
        ownerName: true,
        mobileNumber: true,
        location: true,
        district: true,
        city: true,
        state: true,
        pincode: true,
        drugLicenseNumber: true,
        gstNumber: true,
        openingHours: true,
        deliverySupported: true,
        planTier: true,
        approvedAt: true,
      },
    });
    const coordsMap = approved.map((p) => {
      const coords = cityCoordinatesFor(p.city);
      return {
        ...p,
        lat: coords.lat,
        lng: coords.lng,
      };
    });
    return reply.status(200).send({ pharmacies: coordsMap });
  });

  app.post('/pharmacies/registrations/:id/setup-owner', async (request, reply) => {
    const { id } = request.params as { id: string };
    const schema = z.object({
      ownerName: z.string().trim().min(2).max(120),
      employeeCount: z.number().int().min(1).max(5000),
      ownerEmail: z.string().trim().email(),
      ownerPassword: z.string().min(6).max(100),
    });
    const body = schema.parse(request.body);
    const existing = await prisma.registeredPharmacy.findUnique({ where: { id } });
    if (!existing || existing.status !== 'APPROVED' || !existing.pharmacyId) {
      return reply.status(400).send({
        error: 'NOT_APPROVED',
        message: 'Pharmacy must be approved before setting up Owner Admin credentials.',
      });
    }

    const emailNormalized = (existing.email || body.ownerEmail).toLowerCase();
    const passwordHash = await bcrypt.hash(body.ownerPassword, 10);
    const pharmacyId = existing.pharmacyId;

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.upsert({
        where: { email: emailNormalized },
        create: {
          email: emailNormalized,
          fullName: body.ownerName,
          passwordHash,
          role: 'owner',
          isActive: true,
        },
        update: {
          fullName: body.ownerName,
          passwordHash,
          role: 'owner',
          isActive: true,
        },
      });

      const existingStaff = await tx.pharmacyStaff.findFirst({
        where: { pharmacyId, userId: user.id },
      });
      if (!existingStaff) {
        await tx.pharmacyStaff.create({
          data: {
            pharmacyId,
            userId: user.id,
            staffRole: 'owner',
            isActive: true,
          },
        });
      } else {
        await tx.pharmacyStaff.update({
          where: { id: existingStaff.id },
          data: { staffRole: 'owner', isActive: true },
        });
      }

      await tx.registeredPharmacy.update({
        where: { id },
        data: {
          ownerName: body.ownerName,
          email: emailNormalized,
        },
      });
    });

    return reply.status(200).send({
      pharmacyId,
      ownerName: body.ownerName,
      ownerEmail: emailNormalized,
      employeeCount: body.employeeCount,
    });
  });

  app.post('/pharmacies/registrations/:id/verify-owner-login', async (request, reply) => {
    const { id } = request.params as { id: string };
    const schema = z.object({
      email: z.string().trim().email(),
      password: z.string().min(1).max(100),
    });
    const body = schema.parse(request.body);
    const existing = await prisma.registeredPharmacy.findUnique({ where: { id } });
    if (!existing || existing.status !== 'APPROVED' || !existing.pharmacyId) {
      return reply.status(400).send({
        error: 'NOT_APPROVED',
        message: 'Pharmacy is not approved yet.',
      });
    }

    const emailNormalized = body.email.toLowerCase();
    const staff = await prisma.pharmacyStaff.findFirst({
      where: {
        pharmacyId: existing.pharmacyId,
        staffRole: 'owner',
        isActive: true,
        user: { email: emailNormalized },
      },
      include: { user: true },
    });

    if (!staff?.user?.passwordHash) {
      return reply.status(401).send({
        error: 'INVALID_CREDENTIALS',
        message: 'Invalid Owner Admin email or password.',
      });
    }

    const valid = await bcrypt.compare(body.password, staff.user.passwordHash);
    if (!valid) {
      return reply.status(401).send({
        error: 'INVALID_CREDENTIALS',
        message: 'Invalid Owner Admin email or password.',
      });
    }

    return reply.status(200).send({
      verified: true,
      pharmacyId: existing.pharmacyId,
      ownerName: staff.user.fullName,
      ownerEmail: staff.user.email,
    });
  });

  app.get('/pharmacies/:pharmacyId/distributors', async (request, reply) => {
    const { pharmacyId } = request.params as { pharmacyId: string };
    const distributors = await prisma.pharmacyDistributor.findMany({
      where: { pharmacyId },
      orderBy: { name: 'asc' },
    });
    return reply.status(200).send({ distributors });
  });

  app.post('/pharmacies/:pharmacyId/distributors', async (request, reply) => {
    const { pharmacyId } = request.params as { pharmacyId: string };
    const schema = z.object({
      name: z.string().trim().min(2).max(180),
    });
    const body = schema.parse(request.body);
    const distributor = await prisma.pharmacyDistributor.upsert({
      where: {
        pharmacyId_name: {
          pharmacyId,
          name: body.name,
        },
      },
      create: {
        pharmacyId,
        name: body.name,
      },
      update: {},
    });
    return reply.status(201).send({ distributor });
  });

  app.post('/pharmacies/owner-login', async (request, reply) => {
    const schema = z.object({
      email: z.string().trim().email(),
      password: z.string().min(1).max(100),
    });
    const body = schema.parse(request.body);
    const emailNormalized = body.email.toLowerCase();

    const staff = await withDbRetry(() =>
      prisma.pharmacyStaff.findFirst({
        where: {
          staffRole: 'owner',
          isActive: true,
          user: { email: emailNormalized },
        },
        include: { user: true },
      })
    );

    if (!staff) {
      return reply.status(404).send({
        error: 'NOT_REGISTERED',
        message: 'You have not registered your pharmacy yet. Please register your pharmacy first.',
      });
    }

    if (!staff.user?.passwordHash) {
      return reply.status(401).send({
        error: 'WRONG_PASSWORD',
        message: 'Incorrect password. Please check your password and try again.',
      });
    }

    const valid = await bcrypt.compare(body.password, staff.user.passwordHash);
    if (!valid) {
      return reply.status(401).send({
        error: 'WRONG_PASSWORD',
        message: 'Incorrect password. Please check your password and try again.',
      });
    }

    return reply.status(200).send({
      verified: true,
      pharmacyId: staff.pharmacyId,
      ownerName: staff.user.fullName,
      ownerEmail: staff.user.email,
    });
  });
}

function cityCoordinatesFor(city: string): { lat: number; lng: number } {
  const c = city.trim().toLowerCase();
  if (c.includes('surat')) return { lat: 21.1702, lng: 72.8311 };
  if (c.includes('vadodara') || c.includes('baroda')) return { lat: 22.3072, lng: 73.1812 };
  if (c.includes('rajkot')) return { lat: 22.3039, lng: 70.8022 };
  if (c.includes('mumbai')) return { lat: 19.076, lng: 72.8777 };
  if (c.includes('pune')) return { lat: 18.5204, lng: 73.8567 };
  if (c.includes('delhi')) return { lat: 28.6139, lng: 77.209 };
  if (c.includes('bengaluru') || c.includes('bangalore')) return { lat: 12.9716, lng: 77.5946 };
  if (c.includes('goa') || c.includes('panaji')) return { lat: 15.4909, lng: 73.8278 };
  return { lat: 23.0365, lng: 72.5611 };
}

function evaluatePharmacyRegistration(input: {
  gstNumber: string;
  drugLicenseNumber: string;
  licenseDocumentData?: string;
  mobileNumber: string;
  pincode: string;
  location: string;
  district: string;
  city: string;
  state: string;
  email?: string;
}) {
  const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  const gstValid = gstRegex.test(input.gstNumber.trim().toUpperCase());

  const lic = input.drugLicenseNumber.trim();
  const licValid = lic.length >= 6 && /[A-Za-z]/.test(lic) && /[0-9]/.test(lic);

  const docUploaded = Boolean(input.licenseDocumentData && input.licenseDocumentData.length > 20);

  const digits = input.mobileNumber.replace(/\D/g, '');
  const pinDigits = input.pincode.replace(/\D/g, '');
  const contactValid = digits.length >= 10 && pinDigits.length === 6;

  const addressComplete =
    input.location.trim().length >= 5 &&
    input.district.trim().length >= 2 &&
    input.city.trim().length >= 2 &&
    input.state.trim().length >= 2 &&
    Boolean(input.email && input.email.includes('@'));

  const checklist = [
    {
      key: 'gst',
      label: 'GSTIN Format Validation (15-char)',
      passed: gstValid,
      points: gstValid ? 25 : 0,
      maxPoints: 25,
      detail: gstValid
        ? `Valid GSTIN (${input.gstNumber})`
        : `Invalid or incomplete GSTIN format (${input.gstNumber || 'missing'})`,
    },
    {
      key: 'license_number',
      label: 'Drug / Medical License Number',
      passed: licValid,
      points: licValid ? 25 : 0,
      maxPoints: 25,
      detail: licValid
        ? `Valid license format (${lic})`
        : 'License number appears incomplete (must include letters & digits, min 6 chars)',
    },
    {
      key: 'license_document',
      label: 'Pharmacy / Medical License Document',
      passed: docUploaded,
      points: docUploaded ? 25 : 0,
      maxPoints: 25,
      detail: docUploaded
        ? 'License document uploaded for staff review'
        : 'Missing uploaded pharmacy/medical license document',
    },
    {
      key: 'contact_pincode',
      label: 'Mobile Number & 6-Digit Pincode',
      passed: contactValid,
      points: contactValid ? 15 : 0,
      maxPoints: 15,
      detail: contactValid
        ? 'Valid 10+ digit mobile & 6-digit pincode'
        : 'Mobile number or 6-digit pincode is invalid',
    },
    {
      key: 'address_email',
      label: 'Complete Store Location, District & Email',
      passed: addressComplete,
      points: addressComplete ? 10 : 0,
      maxPoints: 10,
      detail: addressComplete
        ? 'Full address, district, state, and email provided'
        : 'Missing email or full address/district details',
    },
  ];

  const score = checklist.reduce((sum, item) => sum + item.points, 0);
  return { score, checklist };
}
