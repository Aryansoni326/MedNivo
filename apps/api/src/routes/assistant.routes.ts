import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth, requirePharmacyTenantAccess } from '../lib/auth.ts';
import { runPharmacyAiAssistant } from '../lib/pharmacyAiAssistant.ts';

const askSchema = z.object({
  question: z.string().min(2).max(500),
});

export async function registerAssistantRoutes(app: FastifyInstance) {
  app.post(
    '/pharmacies/:pharmacyId/assistant',
    { preHandler: [requireAuth, requirePharmacyTenantAccess] },
    async (request, reply) => {
      const { pharmacyId } = request.params as { pharmacyId: string };
      const parsed = askSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
      }
      const res = await runPharmacyAiAssistant(pharmacyId, parsed.data.question);
      return reply.status(200).send(res);
    }
  );
}
