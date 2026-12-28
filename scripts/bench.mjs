import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { JsonlFlightStore } from '../dist/index.mjs';

const logPath = join(process.cwd(), '.tmp-bench-flights.jsonl');
rmSync(logPath, { force: true });
const store = new JsonlFlightStore(logPath);
const iterations = 1000;
const start = performance.now();
for (let i = 0; i < iterations; i += 1) {
  store.append({
    id: `f${i}`, timestamp: '2026-12-28T15:00:00Z', provider: 'openai', method: 'POST', path: '/v1/chat/completions',
    model: 'gpt-4o', status: 200, latencyMs: 120, inputTokens: 500, outputTokens: 200, estimatedCostUsd: 0.00325,
    toolCalls: ['search'], requestPreview: '{"msg":"hi"}', responsePreview: '{"ok":true}',
  });
}
const elapsedMs = performance.now() - start;
if (existsSync(logPath)) rmSync(logPath, { force: true });
console.log(JSON.stringify({ workload: '1,000 JSONL flight records persisted', elapsedMs: Number(elapsedMs.toFixed(2)), writesPerSec: Math.round((iterations / elapsedMs) * 1000) }, null, 2));
