import { isRecord } from './types.js';
import type { FlightParser } from './types.js';

export const genericParser: FlightParser = {
  name: 'generic',
  match: () => true,
  parse(req) {
    const r = isRecord(req) ? req : {};
    return {
      provider: 'generic',
      model: typeof r['model'] === 'string' ? r['model'] : 'unknown',
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
      toolCalls: [],
    };
  },
};
