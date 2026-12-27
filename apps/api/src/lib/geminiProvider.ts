import { z } from 'zod';

export const StructuredPrescriptionOcrSchema = z.object({
  doctorName: z.string().nullable().default(null),
  clinicName: z.string().nullable().default(null),
  prescriptionDate: z.string().nullable().default(null),
  items: z
    .array(
      z.object({
        rawText: z.string(),
        medicineName: z.string(),
        strength: z.string(),
        dosageForm: z.string(),
        quantity: z.number().int().positive().default(1),
        dosageNote: z.string().nullable().default(null),
        confidence: z.number().min(0).max(1),
        requiresReview: z.boolean(),
      })
    )
    .min(1),
});

export type StructuredPrescriptionOcr = z.infer<typeof StructuredPrescriptionOcrSchema>;

const GEMINI_RESPONSE_JSON_SCHEMA = {
  type: 'OBJECT',
  properties: {
    doctorName: { type: 'STRING', nullable: true },
    clinicName: { type: 'STRING', nullable: true },
    prescriptionDate: { type: 'STRING', nullable: true },
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          rawText: { type: 'STRING' },
          medicineName: { type: 'STRING' },
          strength: { type: 'STRING' },
          dosageForm: { type: 'STRING' },
          quantity: { type: 'INTEGER' },
          dosageNote: { type: 'STRING', nullable: true },
          confidence: { type: 'NUMBER' },
          requiresReview: { type: 'BOOLEAN' },
        },
        required: [
          'rawText',
          'medicineName',
          'strength',
          'dosageForm',
          'quantity',
          'confidence',
          'requiresReview',
        ],
      },
    },
  },
  required: ['items'],
};

export interface GeminiOcrOptions {
  imageBase64?: string;
  mimeType?: string;
  textFallback?: string;
  timeoutMs?: number;
  maxRetries?: number;
}

export async function extractPrescriptionWithGemini(
  opts: GeminiOcrOptions
): Promise<{ ocr: StructuredPrescriptionOcr; model: string; durationMs: number }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured on the server'),
      { code: 'GEMINI_NOT_CONFIGURED', statusCode: 503 }
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash';
  const timeoutMs = opts.timeoutMs ?? 15000;
  const maxRetries = opts.maxRetries ?? 2;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const parts: any[] = [
    {
      text: [
        'You are MedNivo Responsible-AI Medical Prescription OCR.',
        'Extract each prescribed medicine into structured JSON.',
        'NEVER guess illegible medicine names or strengths; set confidence < 0.7 and requiresReview = true when uncertain.',
        opts.textFallback ? `Prescription text hint:\n${opts.textFallback}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    },
  ];

  if (opts.imageBase64) {
    const cleanBase64 = opts.imageBase64.replace(/^data:[^;]+;base64,/, '');
    parts.push({
      inline_data: {
        mime_type: opts.mimeType || 'image/jpeg',
        data: cleanBase64,
      },
    });
  }

  let lastError: Error | null = null;
  const startedAt = Date.now();

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseSchema: GEMINI_RESPONSE_JSON_SCHEMA,
          },
        }),
      });
      clearTimeout(timer);

      if (!res.ok) {
        const errBody = await res.text();
        if ((res.status === 429 || res.status >= 500) && attempt < maxRetries) {
          await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
        throw Object.assign(new Error(`Gemini API HTTP ${res.status}: ${errBody.slice(0, 200)}`), {
          code: 'GEMINI_UPSTREAM_ERROR',
          statusCode: 502,
        });
      }

      const json = (await res.json()) as any;
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw Object.assign(new Error('Gemini returned empty OCR response'), {
          code: 'GEMINI_INVALID_OUTPUT',
          statusCode: 502,
        });
      }

      const parsedJson = JSON.parse(rawText);
      const validated = StructuredPrescriptionOcrSchema.parse(parsedJson);
      return {
        ocr: validated,
        model,
        durationMs: Date.now() - startedAt,
      };
    } catch (err: any) {
      clearTimeout(timer);
      lastError =
        err?.name === 'AbortError'
          ? Object.assign(new Error(`Gemini OCR timed out after ${timeoutMs}ms`), {
              code: 'GEMINI_TIMEOUT',
              statusCode: 504,
            })
          : err;
      if (attempt < maxRetries && (err?.name === 'AbortError' || err?.code === 'ECONNRESET')) {
        await new Promise(r => setTimeout(r, 350 * (attempt + 1)));
        continue;
      }
      break;
    }
  }

  throw lastError || new Error('Gemini OCR failed');
}

export const PurchaseBillItemSchema = z.object({
  brandName: z.string().min(1),
  genericComposition: z.string().optional(),
  strength: z.string().optional(),
  dosageForm: z.string().optional(),
  quantity: z.number().int().min(1).default(10),
  mrp: z.number().min(0).default(50),
  sellingPrice: z.number().min(0).optional(),
  batchNumber: z.string().optional(),
  expiryDate: z.string().optional(),
  confidence: z.number().min(0).max(1).default(0.9),
});

export const StructuredPurchaseBillOcrSchema = z.object({
  supplierName: z.string().optional(),
  invoiceNumber: z.string().optional(),
  items: z.array(PurchaseBillItemSchema).default([]),
});

export type StructuredPurchaseBillOcr = z.infer<typeof StructuredPurchaseBillOcrSchema>;

const PURCHASE_BILL_JSON_SCHEMA = {
  type: 'OBJECT',
  properties: {
    supplierName: { type: 'STRING' },
    invoiceNumber: { type: 'STRING' },
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          brandName: { type: 'STRING' },
          genericComposition: { type: 'STRING' },
          strength: { type: 'STRING' },
          dosageForm: { type: 'STRING' },
          quantity: { type: 'INTEGER' },
          mrp: { type: 'NUMBER' },
          sellingPrice: { type: 'NUMBER' },
          batchNumber: { type: 'STRING' },
          expiryDate: { type: 'STRING' },
          confidence: { type: 'NUMBER' },
        },
        required: ['brandName', 'quantity', 'mrp'],
      },
    },
  },
  required: ['items'],
};

export async function extractPurchaseBillWithGemini(
  opts: GeminiOcrOptions
): Promise<{ ocr: StructuredPurchaseBillOcr; model: string; durationMs: number }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured on the server'),
      { code: 'GEMINI_NOT_CONFIGURED', statusCode: 503 }
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash';
  const timeoutMs = opts.timeoutMs ?? 20000;
  const maxRetries = opts.maxRetries ?? 2;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const parts: any[] = [
    {
      text: [
        'You are MedNivo Pharmacy Purchase Bill / Wholesale Invoice OCR.',
        'Extract every medicine or pharmacy product line item from this supplier purchase bill into structured JSON.',
        'Include brandName, genericComposition (if visible), strength, dosageForm (TABLET, CAPSULE, SYRUP, INJECTION, DROPS, CREAM, INHALER, POWDER, DEVICE, OTHER), quantity (integer units/packs), mrp (number), sellingPrice (number if visible), batchNumber, expiryDate (YYYY-MM-DD if visible).',
        opts.textFallback ? `Invoice text:\n${opts.textFallback}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    },
  ];

  if (opts.imageBase64) {
    const cleanBase64 = opts.imageBase64.replace(/^data:[^;]+;base64,/, '');
    parts.push({
      inline_data: {
        mime_type: opts.mimeType || 'image/jpeg',
        data: cleanBase64,
      },
    });
  }

  let lastError: Error | null = null;
  const startedAt = Date.now();

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseSchema: PURCHASE_BILL_JSON_SCHEMA,
          },
        }),
      });
      clearTimeout(timer);

      if (!res.ok) {
        const errBody = await res.text();
        if ((res.status === 429 || res.status >= 500) && attempt < maxRetries) {
          await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
        throw Object.assign(new Error(`Gemini API HTTP ${res.status}: ${errBody.slice(0, 200)}`), {
          code: 'GEMINI_UPSTREAM_ERROR',
          statusCode: 502,
        });
      }

      const json = (await res.json()) as any;
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw Object.assign(new Error('Gemini returned empty purchase bill OCR response'), {
          code: 'GEMINI_INVALID_OUTPUT',
          statusCode: 502,
        });
      }

      const parsedJson = JSON.parse(rawText);
      const validated = StructuredPurchaseBillOcrSchema.parse(parsedJson);
      return {
        ocr: validated,
        model,
        durationMs: Date.now() - startedAt,
      };
    } catch (err: any) {
      clearTimeout(timer);
      lastError =
        err?.name === 'AbortError'
          ? Object.assign(new Error(`Gemini Purchase Bill OCR timed out after ${timeoutMs}ms`), {
              code: 'GEMINI_TIMEOUT',
              statusCode: 504,
            })
          : err;
      if (attempt < maxRetries && (err?.name === 'AbortError' || err?.code === 'ECONNRESET')) {
        await new Promise(r => setTimeout(r, 350 * (attempt + 1)));
        continue;
      }
      break;
    }
  }

  throw lastError || new Error('Gemini Purchase Bill OCR failed');
}
