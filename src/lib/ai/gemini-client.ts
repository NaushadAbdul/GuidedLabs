import { GoogleGenAI } from '@google/genai';
import type { z } from 'zod';
import { isAiConfigured } from '@/lib/firebase/config';
import { withCircuitBreaker } from '@/lib/resilience/circuit-breaker';

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
}

export function createGeminiClient(): GoogleGenAI | null {
  if (!isAiConfigured()) return null;
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  if (provider !== 'gemini') return null;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const useVertex = process.env.GEMINI_USE_VERTEX === 'true';
  return new GoogleGenAI(useVertex ? { apiKey, vertexai: true } : { apiKey });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  // Strip outer markdown fence ONLY when the entire response starts with ```
  if (trimmed.startsWith('```')) {
    const outer = trimmed.match(/^```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```\s*$/i);
    if (outer && outer[1]) {
      return outer[1].trim();
    }
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  if (/BILLING_DISABLED|API_KEY_INVALID|PERMISSION_DENIED|"code":403|"code":401/i.test(msg)) {
    return false;
  }
  return /429|rate limit|quota|resource exhausted|503|502|500|timeout|network|fetch failed/i.test(
    msg
  );
}

function formatGeminiApiError(err: unknown): Error {
  const raw = err instanceof Error ? err.message : String(err);
  if (/BILLING_DISABLED/i.test(raw)) {
    return new Error(
      'Google Cloud billing is disabled for this Vertex AI key (aiplatform.googleapis.com). Either enable billing on that GCP project or replace GEMINI_API_KEY in .env.local with a free Google AI Studio key (AIza...) from https://aistudio.google.com/apikey.'
    );
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(raw)) {
    return new Error(
      'Gemini API key was rejected (401/403). Verify GEMINI_API_KEY in .env.local and restart the dev server.'
    );
  }
  return err instanceof Error ? err : new Error(raw);
}

const FALLBACK_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-flash-latest',
];

export async function generateStructuredJson<T>(params: {
  prompt: string;
  systemInstruction: string;
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  maxOutputTokens?: number;
  temperature?: number;
  retries?: number;
}): Promise<T> {
  const ai = createGeminiClient();
  if (!ai) {
    throw new Error(
      'Gemini AI is not configured on the server. Set GEMINI_API_KEY in .env.local.'
    );
  }

  const primaryModel = getGeminiModel();
  const candidateModels = Array.from(
    new Set([primaryModel, ...FALLBACK_GEMINI_MODELS])
  );
  let modelIdx = 0;
  let temperature = params.temperature ?? 0.25;
  const maxAttempts = Math.max(3, (params.retries ?? 3) + 1);
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const model = candidateModels[Math.min(modelIdx, candidateModels.length - 1)];
    try {
      const response = await withCircuitBreaker(
        'gemini',
        () =>
          Promise.race([
            ai.models.generateContent({
              model,
              contents: params.prompt,
              config: {
                systemInstruction: params.systemInstruction,
                temperature,
                maxOutputTokens: params.maxOutputTokens ?? 6000,
                responseMimeType: 'application/json',
              },
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Gemini API request timed out after 25s.')), 25_000)
            ),
          ]),
        {
          failureThreshold: 4,
          cooldownMs: 30_000,
          shouldCountFailure: (e) => {
            const msg = e instanceof Error ? e.message : String(e);
            return !/BILLING_DISABLED|API_KEY_INVALID|PERMISSION_DENIED/i.test(msg);
          },
        }
      );

      const rawText = response.text || '';
      const jsonText = extractJsonText(rawText);
      const rawJson = JSON.parse(jsonText);
      const parsed = params.schema.safeParse(rawJson);

      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        throw new Error(
          `AI returned invalid structured JSON (${issue?.path.join('.') || 'root'}: ${issue?.message || 'schema mismatch'})`
        );
      }

      return parsed.data;
    } catch (err) {
      lastError = err;
      const errText = err instanceof Error ? err.message : String(err);

      if (/no longer available|"code":404|503|UNAVAILABLE|high demand|429|rate limit|quota/i.test(errText)) {
        if (modelIdx + 1 < candidateModels.length) {
          modelIdx += 1;
          await sleep(500 * attempt);
          continue;
        }
      }
      if (attempt < maxAttempts && isRetryableGeminiError(err)) {
        await sleep(1200 * attempt);
        continue;
      }
      if (attempt < maxAttempts && /invalid structured JSON|Unexpected token|Expected|JSON/i.test(errText)) {
        temperature = 0.1;
        if (modelIdx + 1 < candidateModels.length) {
          modelIdx += 1;
        }
        await sleep(500 * attempt);
        continue;
      }
      break;
    }
  }

  throw formatGeminiApiError(lastError);
}

export async function extractTextWithGeminiVision(params: {
  base64Png: string;
  pageNumber: number;
  mimeType?: string;
}): Promise<{ text: string; headings: string[] }> {
  const ai = createGeminiClient();
  if (!ai) {
    throw new Error('Gemini AI is not configured for scanned PDF OCR.');
  }

  const cleanBase64 = params.base64Png.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
  const model = getGeminiModel();

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: params.mimeType || 'image/png',
              data: cleanBase64,
            },
          },
          {
            text: `Transcribe all educational text, headings, formulas, tables, and code blocks visible on PDF page ${params.pageNumber}. Preserve exact code formatting and return plain readable text.`,
          },
        ],
      },
    ],
    config: {
      temperature: 0.1,
      maxOutputTokens: 3000,
    },
  });

  const text = (response.text || '').trim();
  const headings = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3 && l.length <= 90 && (/^#{1,3}\s/.test(l) || /^[0-9]+(\.[0-9]+)*\s+[A-Z]/.test(l)))
    .map((l) => l.replace(/^#{1,3}\s*/, ''))
    .slice(0, 8);

  return { text, headings };
}
