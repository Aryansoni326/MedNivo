import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { extractPrescriptionWithGemini, extractPurchaseBillWithGemini } from '../lib/geminiProvider.ts';
import { fetchEtaDisplay } from '../lib/distance.ts';

const ocrSchema = z.object({
  imageBase64: z.string().min(10).optional(),
  mimeType: z.string().optional(),
  textFallback: z.string().optional(),
});

export async function registerPrescriptionRoutes(app: FastifyInstance) {
  app.post('/prescriptions/ocr', async (request, reply) => {
    const parsed = ocrSchema.safeParse(request.body);
    if (!parsed.success || (!parsed.data.imageBase64 && !parsed.data.textFallback)) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Provide either imageBase64 or textFallback for prescription extraction.',
      });
    }

    try {
      const result = await extractPrescriptionWithGemini({
        imageBase64: parsed.data.imageBase64,
        mimeType: parsed.data.mimeType,
        textFallback: parsed.data.textFallback,
      });
      return reply.status(200).send({
        ok: true,
        ...result,
      });
    } catch (err: any) {
      const status = Number(err?.statusCode) || 502;
      return reply.status(status).send({
        ok: false,
        error: err?.code || 'OCR_FAILED',
        message: err?.message || 'Prescription extraction failed. Please retry or edit manually.',
      });
    }
  });

  app.post('/purchase-bills/ocr', async (request, reply) => {
    const parsed = ocrSchema.safeParse(request.body);
    if (!parsed.success || (!parsed.data.imageBase64 && !parsed.data.textFallback)) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Provide either imageBase64 or textFallback for purchase bill extraction.',
      });
    }

    try {
      const result = await extractPurchaseBillWithGemini({
        imageBase64: parsed.data.imageBase64,
        mimeType: parsed.data.mimeType,
        textFallback: parsed.data.textFallback,
      });
      return reply.status(200).send({
        ok: true,
        ...result,
      });
    } catch (err: any) {
      const status = Number(err?.statusCode) || 502;
      return reply.status(status).send({
        ok: false,
        error: err?.code || 'OCR_FAILED',
        message: err?.message || 'Purchase bill extraction failed. Please retry or edit manually.',
      });
    }
  });

  app.get('/distance/eta', async (request, reply) => {
    const q = request.query as Record<string, string>;
    const oLat = Number(q.originLat);
    const oLng = Number(q.originLng);
    const dLat = Number(q.destLat);
    const dLng = Number(q.destLng);
    if (![oLat, oLng, dLat, dLng].every(Number.isFinite)) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'originLat, originLng, destLat, destLng numeric query params are required',
      });
    }
    const eta = await fetchEtaDisplay({ lat: oLat, lng: oLng }, { lat: dLat, lng: dLng });
    return reply.status(200).send(eta);
  });
}
