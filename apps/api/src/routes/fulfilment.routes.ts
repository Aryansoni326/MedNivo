import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth, requireRole } from '../lib/auth.ts';
import { prisma } from '../lib/prisma.ts';
import {
  createInitialPlanAndReservations,
  rejectItemAndReplan,
  resetDemoState,
} from '../lib/replanService.ts';

const rejectItemSchema = z.object({
  pharmacyId: z.string().min(2),
  productId: z.string().min(2),
  reason: z.string().min(2).max(240).default('Out of stock at counter'),
});

export async function registerFulfilmentRoutes(app: FastifyInstance) {
  app.get('/fulfilment/:requestId', { preHandler: [requireAuth] }, async (request, reply) => {
    const { requestId } = request.params as { requestId: string };
    const rx = await prisma.prescription.findUnique({
      where: { requestId },
      include: {
        items: { orderBy: { id: 'asc' } },
        fulfilmentPlans: {
          orderBy: { version: 'desc' },
          include: {
            items: {
              include: {
                pharmacy: { select: { id: true, name: true, city: true, address: true } },
                prescriptionItem: true,
              },
            },
            reservations: {
              include: {
                pharmacy: { select: { id: true, name: true } },
                items: true,
              },
            },
          },
        },
      },
    });
    if (!rx) {
      return reply.status(404).send({ error: 'NOT_FOUND', message: `Prescription request ${requestId} not found` });
    }

    const user = request.authUser!;
    const isAdmin = user.role === 'super_admin' || user.role === 'super_staff';
    const isOwner = rx.userId === user.sub;
    const isDemoSeed = process.env.DEMO_MODE === 'true' && requestId === 'req_seed_001';
    const assignedPharmacyIds = new Set(
      rx.fulfilmentPlans.flatMap(p => p.items.map(i => i.pharmacyId).filter((id): id is string => Boolean(id)))
    );
    const isAssignedPharmacy = user.pharmacyIds.some(pid => assignedPharmacyIds.has(pid));

    if (!isAdmin && !isOwner && !isDemoSeed && !isAssignedPharmacy) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: 'Not authorized to view this fulfilment request' });
    }

    const activePlan = rx.fulfilmentPlans.find(p => p.status === 'ACTIVE') || rx.fulfilmentPlans[0] || null;
    const agentExecutions = await prisma.agentExecution.findMany({
      where: { requestId },
      orderBy: [{ stepOrder: 'asc' }, { startedAt: 'asc' }],
    });

    return reply.status(200).send({
      requestId,
      prescription: {
        id: rx.id,
        patientAlias: rx.patientAlias,
        status: rx.status,
        items: rx.items,
      },
      activePlan,
      planHistory: rx.fulfilmentPlans,
      agentExecutions,
    });
  });

  app.post('/fulfilment/:requestId/plan', { preHandler: [requireAuth] }, async (request, reply) => {
    const { requestId } = request.params as { requestId: string };
    try {
      const result = await createInitialPlanAndReservations(requestId, request.authUser!.sub);
      return reply.status(200).send(result);
    } catch (err: any) {
      if (err?.statusCode === 404) return reply.status(404).send({ error: 'NOT_FOUND', message: err.message });
      if (err?.statusCode === 409) return reply.status(409).send({ error: 'CONFLICT', message: err.message });
      throw err;
    }
  });

  app.post('/fulfilment/:requestId/reject-item', { preHandler: [requireAuth] }, async (request, reply) => {
    const { requestId } = request.params as { requestId: string };
    const parsed = rejectItemSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
    }

    const { pharmacyId, productId, reason } = parsed.data;
    const user = request.authUser!;
    const isAdmin = user.role === 'super_admin' || user.role === 'super_staff';
    const isPharmacyMember =
      (user.role === 'owner' || user.role === 'pharmacy_staff') && user.pharmacyIds.includes(pharmacyId);

    if (!isAdmin && !isPharmacyMember) {
      return reply.status(403).send({
        error: 'TENANT_ISOLATION_DENIED',
        message: `You do not have permission to reject items for pharmacy ${pharmacyId}`,
      });
    }

    try {
      const outcome = await rejectItemAndReplan({
        requestId,
        pharmacyId,
        productId,
        reason,
        actorUserId: user.sub,
      });
      return reply.status(200).send(outcome);
    } catch (err: any) {
      if (err?.statusCode === 404) return reply.status(404).send({ error: 'NOT_FOUND', message: err.message });
      if (err?.statusCode === 409) return reply.status(409).send({ error: 'CONFLICT', message: err.message });
      throw err;
    }
  });

  app.post(
    '/admin/reset-demo',
    { preHandler: [requireAuth, requireRole('super_admin')] },
    async (request, reply) => {
      if (process.env.NODE_ENV === 'production' && process.env.DEMO_MODE !== 'true') {
        return reply.status(403).send({
          error: 'DEMO_RESET_DISABLED',
          message: 'Reset demo is disabled in production unless DEMO_MODE=true',
        });
      }
      const res = await resetDemoState(request.authUser!.sub);
      return reply.status(200).send(res);
    }
  );
}
