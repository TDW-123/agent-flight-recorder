import { isRecord } from './types.js';
import type { FlightParser } from './types.js';

export const anthropicParser: FlightParser = {
  name: 'anthropic',
  match: (path) => /\/v1\/messages/i.test(path),
  parse(req, res) {
    const r = isRecord(req) ? req : {};
    const o = isRecord(res) ? res : {};
    const usage = isRecord(o['usage']) ? o['usage'] : {};
    const model = typeof r['model'] === 'string' ? r['model'] : (typeof o['model'] === 'string' ? o['model'] : 'unknown');
    const inputTokens = typeof usage['input_tokens'] === 'number' ? usage['input_tokens'] : 0;
    const outputTokens = typeof usage['output_tokens'] === 'number' ? usage['output_tokens'] : 0;
    const toolCalls: string[] = [];
    if (Array.isArray(o['content'])) {
      for (const block of o['content']) {
        if (isRecord(block) && block['type'] === 'tool_use' && typeof block['name'] === 'string') {
          toolCalls.push(block['name']);
        }
      }
    }
    const cost = Number(((inputTokens * 3 + outputTokens * 15) / 1_000_000).toFixed(6));
    return { provider: 'anthropic', model, inputTokens, outputTokens, estimatedCostUsd: cost, toolCalls };
  },
};
