import { isRecord } from './types.js';
import type { FlightParser } from './types.js';

export const geminiParser: FlightParser = {
  name: 'gemini',
  match: (path) => /^\/v1(?:beta)?\/models\/[^/?]+:generateContent(?:\?.*)?$/i.test(path),
  parse(req, res) {
    const r = isRecord(req) ? req : {};
    const o = isRecord(res) ? res : {};
    const usage = isRecord(o['usageMetadata']) ? o['usageMetadata'] : {};
    const model = typeof r['model'] === 'string' ? r['model'] : (typeof o['modelVersion'] === 'string' ? o['modelVersion'] : 'unknown');
    const inputTokens = typeof usage['promptTokenCount'] === 'number' ? usage['promptTokenCount'] : 0;
    const outputTokens = typeof usage['candidatesTokenCount'] === 'number' ? usage['candidatesTokenCount'] : 0;
    const toolCalls: string[] = [];
    if (Array.isArray(o['candidates'])) {
      for (const candidate of o['candidates']) {
        if (!isRecord(candidate) || !isRecord(candidate['content']) || !Array.isArray(candidate['content']['parts'])) continue;
        for (const part of candidate['content']['parts']) {
          if (isRecord(part) && isRecord(part['functionCall']) && typeof part['functionCall']['name'] === 'string') {
            toolCalls.push(part['functionCall']['name']);
          }
        }
      }
    }
    return { provider: 'gemini', model, inputTokens, outputTokens, estimatedCostUsd: 0, toolCalls };
  },
};
