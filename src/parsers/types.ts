export interface FlightRecord {
  readonly id: string;
  readonly timestamp: string;
  readonly provider: string;
  readonly method: string;
  readonly path: string;
  readonly model: string;
  readonly status: number;
  readonly latencyMs: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly estimatedCostUsd: number;
  readonly toolCalls: readonly string[];
  readonly requestPreview: string;
  readonly responsePreview: string;
}

export interface ParsedFlightMeta {
  readonly provider: string;
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly estimatedCostUsd: number;
  readonly toolCalls: readonly string[];
}

export interface FlightParser {
  readonly name: string;
  match(path: string, requestBody: unknown): boolean;
  parse(requestBody: unknown, responseBody: unknown): ParsedFlightMeta;
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function safeJsonParse(raw: string): unknown {
  try { return JSON.parse(raw); } catch { return raw; }
}
