import { isRecord } from './types.js';
import type { FlightParser } from './types.js';

export const openaiParser: FlightParser = {
  name: 'openai',
  match: (path) => /\/(?:chat\/completions|responses)/i.test(path),
  parse(req, res) {
    const r = isRecord(req) ? req : {};
    const o = isRecord(res) ? res : {};
    const usage = isRecord(o['usage']) ? o['usage'] : {};
    const model = typeof r['model'] === 'string' ? r['model'] : (typeof o['model'] === 'string' ? o['model'] : 'unknown');
    const inputTokens = typeof usage['prompt_tokens'] === 'number' ? usage['prompt_tokens'] : 0;
    const outputTokens = typeof usage['completion_tokens'] === 'number' ? usage['completion_tokens'] : 0;
    const toolCalls: string[] = [];
    if (Array.isArray(o['choices'])) {
      for (const ch of o['choices']) {
        if (!isRecord(ch) || !isRecord(ch['message']) || !Array.isArray(ch['message']['tool_calls'])) continue;
        for (const tc of ch['message']['tool_calls']) {
          if (isRecord(tc) && isRecord(tc['function']) && typeof tc['function']['name'] === 'string') {
            toolCalls.push(tc['function']['name']);
          }
        }
      }
    }
    const cost = Number(((inputTokens * 2.5 + outputTokens * 10) / 1_000_000).toFixed(6));
    return { provider: 'openai', model, inputTokens, outputTokens, estimatedCostUsd: cost, toolCalls };
  },
};
