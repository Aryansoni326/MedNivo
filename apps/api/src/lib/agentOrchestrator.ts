import crypto from 'node:crypto';
import { prisma } from './prisma.ts';
import { extractPrescriptionWithGemini } from './geminiProvider.ts';
import { optimizeFulfilment, type OptimizableItem } from './fulfilmentOptimizer.ts';
import { createInitialPlanAndReservations } from './replanService.ts';
import { sseHub } from './sseHub.ts';

export type AgentName =
  | 'PrescriptionAgent'
  | 'MedicineMatchingAgent'
  | 'ComplianceSafetyAgent'
  | 'AvailabilityAgent'
  | 'FulfilmentOptimizationAgent'
  | 'PharmacyCoordinationAgent'
  | 'FollowThroughAgent';

export interface OrchestratorInput {
  requestId?: string;
  userId: string;
  imageBase64?: string;
  mimeType?: string;
  textFallback?: string;
  patientLat?: number;
  patientLng?: number;
  items?: Array<{
    medicineName: string;
    strength: string;
    dosageForm: string;
    quantity?: number;
    saltComposition?: string;
  }>;
}

function norm(v: string | null | undefined): string {
  return (v || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function redactInput(raw: Record<string, unknown>) {
  const copy = { ...raw };
  if ('imageBase64' in copy) copy.imageBase64 = '[REDACTED_IMAGE_BASE64]';
  if ('patientAlias' in copy) copy.patientAlias = '[REDACTED_ALIAS]';
  return copy;
}

async function runLoggedAgentStep<TIn extends Record<string, unknown>, TOut extends Record<string, unknown>>(
  requestId: string,
  agentName: AgentName,
  stepOrder: number,
  input: TIn,
  fn: () => Promise<{ output: TOut; dbChanges: Record<string, unknown>; retryCount?: number }>
): Promise<TOut> {
  const startedAt = new Date();
  const safeInput = redactInput(input);

  sseHub.publish(`patient:${requestId}`, 'agent_step', {
    requestId,
    agentName,
    stepOrder,
    status: 'RUNNING',
    startedAt: startedAt.toISOString(),
  });

  try {
    const { output, dbChanges, retryCount = 0 } = await fn();
    const durationMs = Math.max(1, Date.now() - startedAt.getTime());

    const row = await prisma.agentExecution.create({
      data: {
        requestId,
        agentName,
        stepOrder,
        input: safeInput as any,
        output: output as any,
        startedAt,
        durationMs,
        status: 'COMPLETED',
        retryCount,
        dbChanges: dbChanges as any,
      },
    });

    sseHub.publish(`patient:${requestId}`, 'agent_step', row);
    return output;
  } catch (err: any) {
    const durationMs = Math.max(1, Date.now() - startedAt.getTime());
    const row = await prisma.agentExecution.create({
      data: {
        requestId,
        agentName,
        stepOrder,
        input: safeInput as any,
        output: { error: err?.message || 'Agent step failed', code: err?.code || 'AGENT_ERROR' },
        startedAt,
        durationMs,
        status: 'FAILED',
        retryCount: 0,
        dbChanges: {},
      },
    });
    sseHub.publish(`patient:${requestId}`, 'agent_step', row);
    throw err;
  }
}

export async function runSevenAgentOrchestrator(opts: OrchestratorInput) {
  const requestId = opts.requestId?.trim() || `req_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

  // Clear previous trace for repeatable runs on same requestId (keeps FollowThrough history if needed? clean per-run trace)
  await prisma.agentExecution.deleteMany({ where: { requestId } });

  // STEP 1: PrescriptionAgent
  const rxOutput = await runLoggedAgentStep(
    requestId,
    'PrescriptionAgent',
    1,
    {
      requestId,
      hasImage: Boolean(opts.imageBase64),
      hasTextHint: Boolean(opts.textFallback),
      providedItemCount: opts.items?.length || 0,
    },
    async () => {
      const existingRx = await prisma.prescription.findUnique({
        where: { requestId },
        include: { items: { orderBy: { id: 'asc' } } },
      });

      if (existingRx && !opts.imageBase64 && !opts.textFallback && (!opts.items || opts.items.length === 0)) {
        return {
          output: {
            prescriptionId: existingRx.id,
            itemCount: existingRx.items.length,
            requiresHumanReview: existingRx.items.some(i => i.requiresReview),
            source: 'EXISTING_PRESCRIPTION_RECORD',
          },
          dbChanges: {},
        };
      }

      let extractedItems: Array<{
        rawText: string;
        medicineName: string;
        strength: string;
        dosageForm: string;
        quantity: number;
        saltComposition?: string | null;
        confidence: number;
        requiresReview: boolean;
      }> = [];

      let retryCount = 0;
      if (opts.imageBase64 || opts.textFallback) {
        const ocrRes = await extractPrescriptionWithGemini({
          imageBase64: opts.imageBase64,
          mimeType: opts.mimeType,
          textFallback: opts.textFallback,
        });
        extractedItems = ocrRes.ocr.items.map(i => ({
          rawText: i.rawText,
          medicineName: i.medicineName,
          strength: i.strength,
          dosageForm: i.dosageForm,
          quantity: i.quantity,
          confidence: i.confidence,
          requiresReview: i.requiresReview,
        }));
      } else if (opts.items && opts.items.length > 0) {
        extractedItems = opts.items.map(i => ({
          rawText: `${i.medicineName} ${i.strength} ${i.dosageForm}`,
          medicineName: i.medicineName,
          strength: i.strength,
          dosageForm: i.dosageForm,
          quantity: i.quantity || 1,
          saltComposition: i.saltComposition || null,
          confidence: 0.98,
          requiresReview: false,
        }));
      } else {
        throw Object.assign(new Error('Prescription input or existing requestId is required'), { statusCode: 400 });
      }

      const rx = await prisma.prescription.upsert({
        where: { requestId },
        update: {
          status: 'EXTRACTED',
          patientLat: opts.patientLat ?? 23.0301,
          patientLng: opts.patientLng ?? 72.5481,
        },
        create: {
          requestId,
          userId: opts.userId,
          patientAlias: 'Patient',
          status: 'EXTRACTED',
          patientLat: opts.patientLat ?? 23.0301,
          patientLng: opts.patientLng ?? 72.5481,
        },
      });

      await prisma.prescriptionItem.deleteMany({ where: { prescriptionId: rx.id } });
      await prisma.prescriptionItem.createMany({
        data: extractedItems.map(i => ({
          prescriptionId: rx.id,
          rawText: i.rawText,
          medicineName: i.medicineName,
          saltComposition: i.saltComposition || null,
          strength: i.strength,
          dosageForm: i.dosageForm,
          quantity: i.quantity,
          confidence: i.confidence,
          requiresReview: i.requiresReview,
        })),
      });

      return {
        retryCount,
        output: {
          prescriptionId: rx.id,
          itemCount: extractedItems.length,
          requiresHumanReview: extractedItems.some(i => i.requiresReview),
          source: opts.imageBase64 || opts.textFallback ? 'GEMINI_VISION_OCR' : 'STRUCTURED_INPUT',
        },
        dbChanges: { prescriptionId: rx.id, createdItems: extractedItems.length },
      };
    }
  );

  // STEP 2: MedicineMatchingAgent
  const matchOutput = await runLoggedAgentStep(
    requestId,
    'MedicineMatchingAgent',
    2,
    { prescriptionId: rxOutput.prescriptionId },
    async () => {
      const rxItems = await prisma.prescriptionItem.findMany({
        where: { prescriptionId: String(rxOutput.prescriptionId) },
        orderBy: { id: 'asc' },
      });
      const products = await prisma.product.findMany({ where: { isArchived: false } });

      let matchedCount = 0;
      const unmatched: string[] = [];

      for (const item of rxItems) {
        if (item.matchedProductId) {
          matchedCount++;
          continue;
        }
        const match = products.find(p => {
          const sameBrandOrSalt =
            norm(p.brandName) === norm(item.medicineName) ||
            norm(p.saltComposition || p.genericName) === norm(item.saltComposition || item.medicineName);
          return (
            sameBrandOrSalt &&
            norm(p.strength) === norm(item.strength) &&
            norm(p.dosageForm) === norm(item.dosageForm)
          );
        });

        if (match) {
          await prisma.prescriptionItem.update({
            where: { id: item.id },
            data: { matchedProductId: match.id, saltComposition: match.saltComposition },
          });
          matchedCount++;
        } else {
          unmatched.push(`${item.medicineName} ${item.strength} ${item.dosageForm}`);
        }
      }

      return {
        output: {
          totalItems: rxItems.length,
          matchedCount,
          unmatchedItems: unmatched,
          strictSaltStrengthFormEnforced: true,
        },
        dbChanges: { matchedItemsUpdated: matchedCount },
      };
    }
  );

  // STEP 3: ComplianceSafetyAgent
  await runLoggedAgentStep(
    requestId,
    'ComplianceSafetyAgent',
    3,
    { prescriptionId: rxOutput.prescriptionId, matchedCount: matchOutput.matchedCount },
    async () => {
      const rxItems = await prisma.prescriptionItem.findMany({
        where: { prescriptionId: String(rxOutput.prescriptionId) },
        include: { matchedProduct: { select: { id: true, brandName: true, rxRequired: true } } },
      });

      const rxRequiredItems = rxItems
        .filter(i => i.matchedProduct?.rxRequired)
        .map(i => i.matchedProduct!.brandName);
      const flaggedForPharmacistReview = rxItems.filter(i => i.requiresReview || !i.matchedProductId).length;

      return {
        output: {
          rxRequiredItems,
          flaggedForPharmacistReview,
          unauthorizedSubstitutionBlocked: true,
          pharmacistVerificationRequired: rxRequiredItems.length > 0 || flaggedForPharmacistReview > 0,
        },
        dbChanges: {},
      };
    }
  );

  // STEP 4: AvailabilityAgent
  const availOutput = await runLoggedAgentStep(
    requestId,
    'AvailabilityAgent',
    4,
    { prescriptionId: rxOutput.prescriptionId, staleMinutes: Number(process.env.STALE_INVENTORY_MINUTES || 30) },
    async () => {
      const rxItems = await prisma.prescriptionItem.findMany({
        where: { prescriptionId: String(rxOutput.prescriptionId) },
      });
      const productIds = rxItems.map(i => i.matchedProductId).filter((id): id is string => Boolean(id));
      const now = new Date();
      const staleCutoff = new Date(now.getTime() - Number(process.env.STALE_INVENTORY_MINUTES || 30) * 60 * 1000);

      const freshBatches = await prisma.inventoryBatch.findMany({
        where: {
          productId: { in: productIds },
          expiryDate: { gt: now },
          updatedAt: { gte: staleCutoff },
        },
        select: { pharmacyId: true, productId: true, qty: true, reservedQty: true },
      });

      const usableBatches = freshBatches.filter(b => b.qty - b.reservedQty > 0);
      const uniquePharmacies = new Set(usableBatches.map(b => b.pharmacyId));

      return {
        output: {
          queriedProducts: productIds.length,
          freshUsableBatches: usableBatches.length,
          eligiblePharmacies: uniquePharmacies.size,
          expiredAndStaleExcluded: true,
        },
        dbChanges: {},
      };
    }
  );

  // STEP 5: FulfilmentOptimizationAgent
  const optOutput = await runLoggedAgentStep(
    requestId,
    'FulfilmentOptimizationAgent',
    5,
    { eligiblePharmacies: availOutput.eligiblePharmacies },
    async () => {
      const rx = await prisma.prescription.findUnique({
        where: { requestId },
        include: { items: { orderBy: { id: 'asc' } } },
      });
      const optItems: OptimizableItem[] = (rx?.items || []).map(i => ({
        prescriptionItemId: i.id,
        matchedProductId: i.matchedProductId,
        medicineName: i.medicineName,
        saltComposition: i.saltComposition,
        strength: i.strength,
        dosageForm: i.dosageForm,
        quantity: i.quantity,
      }));
      const opt = await optimizeFulfilment(prisma, optItems, {
        lat: rx?.patientLat ?? 23.0301,
        lng: rx?.patientLng ?? 72.5481,
      });

      return {
        output: {
          coveredCount: opt.coveredCount,
          totalItems: opt.totalItems,
          pharmacyCount: opt.pharmacyCount,
          totalPriceInr: opt.totalPriceInr,
          totalDistanceKm: opt.totalDistanceKm,
          summary: opt.summary,
        },
        dbChanges: {},
      };
    }
  );

  // STEP 6: PharmacyCoordinationAgent
  const coordOutput = await runLoggedAgentStep(
    requestId,
    'PharmacyCoordinationAgent',
    6,
    { requestId, plannedTotalInr: optOutput.totalPriceInr },
    async () => {
      const res = await createInitialPlanAndReservations(requestId, opts.userId);
      return {
        output: {
          planId: res.plan.id,
          planVersion: res.plan.version,
          reservationCount: res.reservations.length,
          alreadyExisted: res.alreadyExisted,
        },
        dbChanges: {
          fulfilmentPlanId: res.plan.id,
          reservationIds: res.reservations.map((r: any) => r.id),
        },
      };
    }
  );

  // STEP 7: FollowThroughAgent (monitoring active plan & ready for rejection replanning)
  await runLoggedAgentStep(
    requestId,
    'FollowThroughAgent',
    7,
    { requestId, planId: coordOutput.planId },
    async () => {
      return {
        output: {
          monitoringActive: true,
          sseChannel: `patient:${requestId}`,
          autoReplanOnRejectionEnabled: true,
        },
        dbChanges: {},
      };
    }
  );

  const trace = await prisma.agentExecution.findMany({
    where: { requestId },
    orderBy: [{ stepOrder: 'asc' }, { startedAt: 'asc' }],
  });

  return {
    requestId,
    planId: coordOutput.planId,
    trace,
  };
}
