import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { FlightRecord } from '../parsers/types.js';

export class JsonlFlightStore {
  private readonly filePath: string;
  private readonly memory: FlightRecord[] = [];

  constructor(filePath: string) {
    this.filePath = filePath;
    if (existsSync(filePath)) {
      const lines = readFileSync(filePath, 'utf8').split(/\r?\n/).filter(Boolean);
      for (const line of lines) {
        try { this.memory.push(JSON.parse(line) as FlightRecord); } catch { /* skip malformed line */ }
      }
    }
  }

  append(record: FlightRecord): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    appendFileSync(this.filePath, `${JSON.stringify(record)}\n`, 'utf8');
    this.memory.push(record);
  }

  list(): readonly FlightRecord[] {
    return [...this.memory];
  }

  summary(): { count: number; totalCostUsd: number; totalInputTokens: number; totalOutputTokens: number; avgLatencyMs: number } {
    const count = this.memory.length;
    const totalCostUsd = Number(this.memory.reduce((s, r) => s + r.estimatedCostUsd, 0).toFixed(6));
    const totalInputTokens = this.memory.reduce((s, r) => s + r.inputTokens, 0);
    const totalOutputTokens = this.memory.reduce((s, r) => s + r.outputTokens, 0);
    const avgLatencyMs = count === 0 ? 0 : Math.round(this.memory.reduce((s, r) => s + r.latencyMs, 0) / count);
    return { count, totalCostUsd, totalInputTokens, totalOutputTokens, avgLatencyMs };
  }
}
