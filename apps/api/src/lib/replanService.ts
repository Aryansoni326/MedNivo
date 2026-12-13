import crypto from 'node:crypto';
import { Prisma } from '../generated/prisma/client.ts';
import { prisma } from './prisma.ts';
import { signQrToken } from './auth.ts';
import { optimizeFulfilment, type OptimizableItem, type PlannedAssignment } from './fulfilmentOptimizer.ts';
import { sseHub } from './sseHub.ts';

async function allocateReservationsForPlan(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    requestId: string;
    planId: string;
    assignments: PlannedAssignment[];
  }
) {
  const byPharmacy = new Map<string, PlannedAssignment[]>();
  for (const a of params.assignments) {
    if (a.status !== 'PLANNED' || !a.pharmacyId || !a.productId) continue;
    const list = byPharmacy.get(a.pharmacyId) || [];
    list.push(a);
    byPharmacy.set(a.pharmacyId, list);
  }

  const createdReservations: Array<{
    id: string;
    reservationCode: string;
    pharmacyId: string;
    pharmacyName: string | null;
    totalPriceInr: number;
    qrToken: string;
    items: Array<{ productId: string; medicineName: string; quantity: number; unitPriceInr: number }>;
  }> = [];

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000);

  for (const [pharmacyId, items] of byPharmacy.entries()) {
    const productIds = Array.from(new Set(items.map(i => i.productId!))).sort();
    const batches = await tx.$queryRaw<
      Array<{
        id: string;
        product_id: string;
        qty: number;
        reserved_qty: number;
        selling_price_inr: number;
        expiry_date: Date;
      }>
    >`
      SELECT "id", "product_id", "qty", "reserved_qty", "selling_price_inr", "expiry_date"
      FROM "inventory_batches"
      WHERE "pharmacy_id" = ${pharmacyId}
        AND "product_id" IN (${Prisma.join(productIds)})
        AND "expiry_date" > ${now}
      ORDER BY "expiry_date" ASC, "id" ASC
      FOR UPDATE
    `;

    const resItemsCreate: Array<{
      productId: string;
      batchId: string;
      quantity: number;
      unitPriceInr: number;
    }> = [];
    let totalPriceInr = 0;

    for (const item of items) {
      let remaining = item.quantity;
      const eligible = batches.filter(b => b.product_id === item.productId && b.qty - b.reserved_qty > 0);
      for (const batch of eligible) {
        if (remaining <= 0) break;
        const avail = batch.qty - batch.reserved_qty;
        const take = Math.min(avail, remaining);
        batch.reserved_qty += take;
        remaining -= take;

        await tx.$executeRaw`
          UPDATE "inventory_batches"
          SET "reserved_qty" = "reserved_qty" + ${take}, "updated_at" = NOW()
          WHERE "id" = ${batch.id}
        `;
        const unitPrice = batch.selling_price_inr || item.unitPriceInr;
        totalPriceInr += unitPrice * take;
        resItemsCreate.push({
          productId: item.productId!,
          batchId: batch.id,
          quantity: take,
          unitPriceInr: unitPrice,
        });
      }

      if (remaining > 0) {
        throw Object.assign(
          new Error(`Insufficient live stock at ${pharmacyId} for ${item.medicineName}`),
          { statusCode: 409 }
        );
      }
    }

    const reservationId = `res_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const reservationCode = `MN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const qrSigned = signQrToken({
      reservationId,
      pharmacyId,
      userId: params.userId,
      expiresInSeconds: 3600,
    });

    await tx.reservation.create({
      data: {
        id: reservationId,
        reservationCode,
        requestId: params.requestId,
        userId: params.userId,
        pharmacyId,
        planId: params.planId,
        status: 'CONFIRMED',
        qrToken: qrSigned.token,
        qrJti: qrSigned.jti,
        expiresAt,
        totalPriceInr: Number(totalPriceInr.toFixed(2)),
        items: { create: resItemsCreate },
      },
    });

    for (const item of items) {
      await tx.pharmacyItemResponse.create({
        data: {
          requestId: params.requestId,
          planId: params.planId,
          prescriptionItemId: item.prescriptionItemId,
          pharmacyId,
          productId: item.productId!,
          decision: 'PENDING',
        },
      });
    }

    createdReservations.push({
      id: reservationId,
      reservationCode,
      pharmacyId,
      pharmacyName: items[0]?.pharmacyName || null,
      totalPriceInr: Number(totalPriceInr.toFixed(2)),
      qrToken: qrSigned.token,
      items: items.map(i => ({
        productId: i.productId!,
        medicineName: i.medicineName,
        quantity: i.quantity,
        unitPriceInr: i.unitPriceInr,
      })),
    });
  }

  return createdReservations;
}

async function releaseActiveReservationsForRequest(tx: Prisma.TransactionClient, requestId: string, rejectedPharmacyId?: string, rejectedProductId?: string, reason?: string) {
  const activeRes = await tx.reservation.findMany({
    where: {
      requestId,
      status: { in: ['CONFIRMED', 'READY'] },
    },
    include: { items: true },
  });

  for (const res of activeRes) {
    const sortedItems = [...res.items].sort((a, b) => a.batchId.localeCompare(b.batchId));
    for (const item of sortedItems) {
      await tx.$executeRaw`
        UPDATE "inventory_batches"
        SET "reserved_qty" = GREATEST(0, "reserved_qty" - ${item.quantity}), "updated_at" = NOW()
        WHERE "id" = ${item.batchId}
      `;
    }

    const isRejectedTarget =
      rejectedPharmacyId &&
      res.pharmacyId === rejectedPharmacyId &&
      (!rejectedProductId || res.items.some(i => i.productId === rejectedProductId));

    await tx.reservation.update({
      where: { id: res.id },
      data: {
        status: 'CANCELLED',
        rejectionReason: isRejectedTarget ? reason || 'Rejected by pharmacist' : 'Superseded by replan',
      },
    });
  }
}

export async function createInitialPlanAndReservations(requestId: string, actorUserId: string) {
  const result = await prisma.$transaction(async tx => {
    const rx = await tx.prescription.findUnique({
      where: { requestId },
      include: { items: { orderBy: { id: 'asc' } } },
    });
    if (!rx) {
      throw Object.assign(new Error(`Prescription request ${requestId} not found`), { statusCode: 404 });
    }

    // Check if active plan already exists
    const existingActive = await tx.fulfilmentPlan.findFirst({
      where: { requestId, status: 'ACTIVE' },
      include: {
        items: { include: { pharmacy: true, prescriptionItem: true } },
        reservations: { include: { pharmacy: true, items: true } },
      },
    });
    if (existingActive) {
      return { plan: existingActive, reservations: existingActive.reservations, alreadyExisted: true };
    }

    const optItems: OptimizableItem[] = rx.items.map(i => ({
      prescriptionItemId: i.id,
      matchedProductId: i.matchedProductId,
      medicineName: i.medicineName,
      saltComposition: i.saltComposition,
      strength: i.strength,
      dosageForm: i.dosageForm,
      quantity: i.quantity,
    }));

    const coords = {
      lat: rx.patientLat ?? 23.0301,
      lng: rx.patientLng ?? 72.5481,
    };

    const opt = await optimizeFulfilment(tx, optItems, coords);

    const latestPlan = await tx.fulfilmentPlan.findFirst({
      where: { requestId },
      orderBy: { version: 'desc' },
    });
    const nextVersion = (latestPlan?.version ?? 0) + 1;

    const plan = await tx.fulfilmentPlan.create({
      data: {
        requestId,
        prescriptionId: rx.id,
        version: nextVersion,
        status: 'ACTIVE',
        coveredCount: opt.coveredCount,
        totalItems: opt.totalItems,
        pharmacyCount: opt.pharmacyCount,
        totalPriceInr: opt.totalPriceInr,
        totalDistanceKm: opt.totalDistanceKm,
        summary: opt.summary,
        changeReason: 'Initial multi-pharmacy fulfilment plan generated',
        items: {
          create: opt.items.map(i => ({
            prescriptionItemId: i.prescriptionItemId,
            pharmacyId: i.pharmacyId,
            productId: i.productId,
            quantity: i.quantity,
            unitPriceInr: i.unitPriceInr,
            distanceKm: i.distanceKm,
            status: i.status,
            note: i.note,
          })),
        },
      },
      include: {
        items: { include: { pharmacy: true, prescriptionItem: true } },
      },
    });

    const reservations = await allocateReservationsForPlan(tx, {
      userId: rx.userId,
      requestId,
      planId: plan.id,
      assignments: opt.items,
    });

    await tx.auditLog.create({
      data: {
        actorUserId,
        action: 'FULFILMENT_PLAN_CREATED',
        entityType: 'fulfilment_plan',
        entityId: plan.id,
        metadata: { requestId, version: plan.version, coveredCount: plan.coveredCount },
      },
    });

    return { plan, reservations, alreadyExisted: false };
  }, { timeout: 20000, maxWait: 10000 });

  if (!result.alreadyExisted) {
    sseHub.publish(`patient:${requestId}`, 'plan_created', {
      requestId,
      planId: result.plan.id,
      version: result.plan.version,
      summary: result.plan.summary,
    });
  }

  return result;
}

export async function rejectItemAndReplan(params: {
  requestId: string;
  pharmacyId: string;
  productId: string;
  reason: string;
  actorUserId: string;
}) {
  const startedAt = Date.now();
  const { requestId, pharmacyId, productId, reason, actorUserId } = params;

  const outcome = await prisma.$transaction(async tx => {
    const lockedPlans = await tx.$queryRaw<
      Array<{ id: string; version: number; prescription_id: string; total_price_inr: number }>
    >`
      SELECT "id", "version", "prescription_id", "total_price_inr"
      FROM "fulfilment_plans"
      WHERE "request_id" = ${requestId} AND "status" = 'ACTIVE'
      ORDER BY "version" DESC
      LIMIT 1
      FOR UPDATE
    `;
    const activePlan = lockedPlans[0];
    if (!activePlan) {
      throw Object.assign(new Error(`No active fulfilment plan for ${requestId}`), { statusCode: 404 });
    }

    const rx = await tx.prescription.findUnique({
      where: { id: activePlan.prescription_id },
      include: { items: { orderBy: { id: 'asc' } } },
    });
    if (!rx) {
      throw Object.assign(new Error('Prescription not found'), { statusCode: 404 });
    }

    const rejectedPharmacy = await tx.pharmacy.findUnique({ where: { id: pharmacyId }, select: { id: true, name: true } });
    const rejectedProduct = await tx.product.findUnique({ where: { id: productId }, select: { id: true, brandName: true } });

    const prevPlanItems = await tx.fulfilmentPlanItem.findMany({
      where: { planId: activePlan.id },
      include: { pharmacy: true, prescriptionItem: true },
    });

    const targetPlanItem = prevPlanItems.find(
      i => i.pharmacyId === pharmacyId && i.productId === productId
    );
    if (!targetPlanItem) {
      throw Object.assign(
        new Error(`Item ${productId} is not currently assigned to ${pharmacyId} in active plan v${activePlan.version}`),
        { statusCode: 409 }
      );
    }

    // 1. Record rejection on PharmacyItemResponse
    const updatedResp = await tx.pharmacyItemResponse.updateMany({
      where: { requestId, planId: activePlan.id, pharmacyId, productId },
      data: {
        decision: 'REJECTED',
        reason,
        respondedByUserId: actorUserId,
        respondedAt: new Date(),
      },
    });
    if (updatedResp.count === 0) {
      await tx.pharmacyItemResponse.create({
        data: {
          requestId,
          planId: activePlan.id,
          prescriptionItemId: targetPlanItem.prescriptionItemId,
          pharmacyId,
          productId,
          decision: 'REJECTED',
          reason,
          respondedByUserId: actorUserId,
          respondedAt: new Date(),
        },
      });
    }

    // 2. Release reserved stock on active reservations for this request & mark rejected
    await releaseActiveReservationsForRequest(tx, requestId, pharmacyId, productId, reason);

    // 3. Collect all historical rejections for this request so we never re-assign rejected (pharmacy, product)
    const allRejections = await tx.pharmacyItemResponse.findMany({
      where: { requestId, decision: 'REJECTED' },
      select: { pharmacyId: true, productId: true },
    });
    const excludedPairs = new Set<string>(allRejections.map(r => `${r.pharmacyId}:${r.productId}`));
    excludedPairs.add(`${pharmacyId}:${productId}`);

    // 4. Mark previous plan SUPERSEDED
    await tx.fulfilmentPlan.update({
      where: { id: activePlan.id },
      data: { status: 'SUPERSEDED' },
    });

    // 5. Re-run optimizer excluding rejected pharmacies
    const optItems: OptimizableItem[] = rx.items.map(i => ({
      prescriptionItemId: i.id,
      matchedProductId: i.matchedProductId,
      medicineName: i.medicineName,
      saltComposition: i.saltComposition,
      strength: i.strength,
      dosageForm: i.dosageForm,
      quantity: i.quantity,
    }));

    const coords = {
      lat: rx.patientLat ?? 23.0301,
      lng: rx.patientLng ?? 72.5481,
    };

    const opt = await optimizeFulfilment(tx, optItems, coords, excludedPairs);
    const nextVersion = activePlan.version + 1;

    const newAssignmentForRejected = opt.items.find(
      i => i.prescriptionItemId === targetPlanItem.prescriptionItemId
    );
    const rejectedPharmLabel = rejectedPharmacy?.name || pharmacyId;
    const medLabel = rejectedProduct?.brandName || targetPlanItem.prescriptionItem.medicineName;

    let changeSummary = '';
    if (newAssignmentForRejected && newAssignmentForRejected.status === 'PLANNED' && newAssignmentForRejected.pharmacyName) {
      changeSummary = `${rejectedPharmLabel} rejected ${medLabel} (${reason}) — moved to ${newAssignmentForRejected.pharmacyName}. New total Rs. ${opt.totalPriceInr}`;
    } else {
      changeSummary = `${rejectedPharmLabel} rejected ${medLabel} (${reason}) — no alternate pharmacy has live stock; marked UNAVAILABLE. New total Rs. ${opt.totalPriceInr}`;
    }

    const newPlan = await tx.fulfilmentPlan.create({
      data: {
        requestId,
        prescriptionId: rx.id,
        version: nextVersion,
        status: 'ACTIVE',
        coveredCount: opt.coveredCount,
        totalItems: opt.totalItems,
        pharmacyCount: opt.pharmacyCount,
        totalPriceInr: opt.totalPriceInr,
        totalDistanceKm: opt.totalDistanceKm,
        summary: opt.summary,
        changeReason: changeSummary,
        items: {
          create: opt.items.map(i => ({
            prescriptionItemId: i.prescriptionItemId,
            pharmacyId: i.pharmacyId,
            productId: i.productId,
            quantity: i.quantity,
            unitPriceInr: i.unitPriceInr,
            distanceKm: i.distanceKm,
            status: i.status,
            note: i.note,
          })),
        },
      },
      include: {
        items: { include: { pharmacy: true, prescriptionItem: true } },
      },
    });

    // 6. Allocate atomic reservations for the new plan version
    const newReservations = await allocateReservationsForPlan(tx, {
      userId: rx.userId,
      requestId,
      planId: newPlan.id,
      assignments: opt.items,
    });

    const durationMs = Date.now() - startedAt;

    // 7. AuditLog + AgentExecution + Notification
    await tx.auditLog.create({
      data: {
        actorUserId,
        pharmacyId,
        action: 'FULFILMENT_REJECTED_AND_REPLANNED',
        entityType: 'fulfilment_plan',
        entityId: newPlan.id,
        metadata: {
          requestId,
          previousPlanId: activePlan.id,
          previousVersion: activePlan.version,
          newVersion: newPlan.version,
          rejectedPharmacyId: pharmacyId,
          rejectedProductId: productId,
          reason,
          changeSummary,
        },
      },
    });

    await tx.agentExecution.create({
      data: {
        requestId,
        agentName: 'FollowThroughAgent',
        stepOrder: 7,
        status: 'COMPLETED',
        startedAt: new Date(startedAt),
        input: { requestId, rejectedPharmacyId: pharmacyId, rejectedProductId: productId, reason },
        output: {
          previousVersion: activePlan.version,
          newVersion: newPlan.version,
          coveredCount: newPlan.coveredCount,
          totalItems: newPlan.totalItems,
          totalPriceInr: newPlan.totalPriceInr,
          movedToPharmacyId: newAssignmentForRejected?.pharmacyId || null,
          changeSummary,
        },
        durationMs,
        dbChanges: {
          supersededPlanId: activePlan.id,
          createdPlanId: newPlan.id,
          createdReservations: newReservations.map(r => r.id),
        },
      },
    });

    await tx.notification.create({
      data: {
        userId: rx.userId,
        type: 'PLAN_REPLANNED',
        title: `Order Replanned (v${newPlan.version})`,
        message: changeSummary,
        payload: { requestId, planId: newPlan.id, version: newPlan.version },
      },
    });

    return {
      requestId,
      previousVersion: activePlan.version,
      previousTotalPriceInr: activePlan.total_price_inr,
      plan: newPlan,
      reservations: newReservations,
      changeSummary,
      movedItem: {
        productId,
        medicineName: medLabel,
        fromPharmacyId: pharmacyId,
        fromPharmacyName: rejectedPharmLabel,
        toPharmacyId: newAssignmentForRejected?.pharmacyId || null,
        toPharmacyName: newAssignmentForRejected?.pharmacyName || null,
        status: newAssignmentForRejected?.status || 'UNAVAILABLE',
        reason,
      },
    };
  }, { timeout: 20000, maxWait: 10000 });

  // 8. Push live SSE events after DB commit
  sseHub.publish(`patient:${requestId}`, 'plan_replanned', outcome);
  sseHub.publish(`pharmacy:${pharmacyId}`, 'reservation_rejected', {
    requestId,
    pharmacyId,
    productId,
    reason,
    newPlanVersion: outcome.plan.version,
  });
  for (const res of outcome.reservations) {
    sseHub.publish(`pharmacy:${res.pharmacyId}`, 'reservation_created', {
      requestId,
      reservationId: res.id,
      reservationCode: res.reservationCode,
      planVersion: outcome.plan.version,
    });
  }
  sseHub.publish('saas:global', 'reservation_changed', { requestId, replanned: true });

  return outcome;
}

export async function resetDemoState(actorUserId: string) {
  const requestId = 'req_seed_001';

  await prisma.$transaction(async tx => {
    await releaseActiveReservationsForRequest(tx, requestId);

    await tx.reservationItem.deleteMany({ where: { reservation: { requestId } } });
    await tx.reservation.deleteMany({ where: { requestId } });
    await tx.pharmacyItemResponse.deleteMany({ where: { requestId } });
    await tx.fulfilmentPlanItem.deleteMany({ where: { plan: { requestId } } });
    await tx.fulfilmentPlan.deleteMany({ where: { requestId } });
    await tx.agentExecution.deleteMany({ where: { requestId } });

    // Restore 1-unit race test batch cleanly & refresh live demo batches (except intentionally stale STALE-90M)
    await tx.inventoryBatch.updateMany({
      where: { batchNumber: { not: 'STALE-90M' } },
      data: { reservedQty: 0, updatedAt: new Date() },
    });
    await tx.inventoryBatch.updateMany({
      where: { pharmacyId: 'branch_05', productId: 'med_001', batchNumber: 'RACE-1-UNIT' },
      data: { qty: 1, reservedQty: 0, updatedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        actorUserId,
        action: 'DEMO_STATE_RESET',
        entityType: 'prescription',
        entityId: requestId,
        metadata: { requestId },
      },
    });
  }, { timeout: 20000, maxWait: 10000 });

  const freshPlan = await createInitialPlanAndReservations(requestId, actorUserId);

  sseHub.publish(`patient:${requestId}`, 'demo_reset', {
    requestId,
    planId: freshPlan.plan.id,
    version: freshPlan.plan.version,
    summary: freshPlan.plan.summary,
  });
  sseHub.publish('saas:global', 'reservation_changed', { requestId, reset: true });

  return { ok: true, requestId, ...freshPlan };
}
