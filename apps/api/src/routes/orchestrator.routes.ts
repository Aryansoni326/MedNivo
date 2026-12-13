import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../lib/auth.ts';
import { prisma } from '../lib/prisma.ts';
import { runSevenAgentOrchestrator } from '../lib/agentOrchestrator.ts';

const runOrchestratorSchema = z.object({
  requestId: z.string().min(2).optional(),
  imageBase64: z.string().min(10).optional(),
  mimeType: z.string().optional(),
  textFallback: z.string().optional(),
  patientLat: z.number().optional(),
  patientLng: z.number().optional(),
  items: z
    .array(
      z.object({
        medicineName: z.string().min(1),
        strength: z.string().min(1),
        dosageForm: z.string().min(1),
        quantity: z.number().int().positive().optional(),
        saltComposition: z.string().optional(),
      })
    )
    .optional(),
});

export async function registerOrchestratorRoutes(app: FastifyInstance) {
  app.post('/orchestrator/run', { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = runOrchestratorSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
    }

    try {
      const result = await runSevenAgentOrchestrator({
        ...parsed.data,
        userId: request.authUser!.sub,
      });
      return reply.status(200).send({ ok: true, ...result });
    } catch (err: any) {
      const status = Number(err?.statusCode) || 500;
      if (status < 500 || status === 503 || status === 502) {
        return reply.status(status).send({ ok: false, error: err?.code || 'ORCHESTRATOR_ERROR', message: err.message });
      }
      throw err;
    }
  });

  app.get('/orchestrator/trace/:requestId', async (request, reply) => {
    const { requestId } = request.params as { requestId: string };
    const allowPublic = process.env.ENABLE_AGENT_TRACE_PUBLIC === 'true';

    if (!allowPublic) {
      await requireAuth(request, reply);
      if (reply.sent) return;
    }

    const trace = await prisma.agentExecution.findMany({
      where: { requestId },
      orderBy: [{ stepOrder: 'asc' }, { startedAt: 'asc' }],
    });

    return reply.status(200).send({
      requestId,
      totalSteps: trace.length,
      trace,
    });
  });
}
