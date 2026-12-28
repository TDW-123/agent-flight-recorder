import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { createDefaultParsers } from './parsers/registry.js';
import type { FlightParser, FlightRecord } from './parsers/types.js';
import { safeJsonParse } from './parsers/types.js';
import { JsonlFlightStore } from './storage/jsonl-store.js';
import { renderViewerHtml } from './ui/viewer.js';

export interface RecorderOptions {
  readonly targetUrl: string;
  readonly port?: number | undefined;
  readonly logFile?: string | undefined;
  readonly parsers?: readonly FlightParser[] | undefined;
}

export interface RecorderHandle {
  readonly server: Server;
  readonly port: number;
  readonly store: JsonlFlightStore;
  close(): Promise<void>;
}

const SKIP_HEADERS = new Set(['host', 'connection', 'content-length', 'transfer-encoding', 'accept-encoding']);

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

export async function startRecorder(options: RecorderOptions): Promise<RecorderHandle> {
  const store = new JsonlFlightStore(options.logFile ?? 'flights.jsonl');
  const parsers = options.parsers ?? createDefaultParsers();
  const baseTarget = options.targetUrl.replace(/\/+$/, '');

  const server = createServer(async (req, res) => {
    const urlPath = req.url ?? '/';
    if (urlPath === '/_recorder' || urlPath === '/_recorder/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(renderViewerHtml());
      return;
    }
    if (urlPath === '/_recorder/api/flights') {
      sendJson(res, 200, { summary: store.summary(), flights: store.list() });
      return;
    }

    const start = performance.now();
    const method = (req.method ?? 'GET').toUpperCase();
    const reqText = await readBody(req);
    const forwardHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (SKIP_HEADERS.has(k.toLowerCase()) || v === undefined) continue;
      forwardHeaders[k] = Array.isArray(v) ? v.join(', ') : v;
    }

    try {
      const init: RequestInit = { method, headers: forwardHeaders };
      if (method !== 'GET' && method !== 'HEAD' && reqText) {
        init.body = reqText;
      }
      const upstream = await fetch(`${baseTarget}${urlPath}`, init);
      const resText = await upstream.text();
      const latencyMs = Math.round(performance.now() - start);
      const parsedReq = safeJsonParse(reqText);
      const parsedRes = safeJsonParse(resText);
      const parser = parsers.find((p) => p.match(urlPath, parsedReq)) ?? parsers[parsers.length - 1];
      const meta = parser ? parser.parse(parsedReq, parsedRes) : { provider: 'generic', model: 'unknown', inputTokens: 0, outputTokens: 0, estimatedCostUsd: 0, toolCalls: [] };

      const record: FlightRecord = {
        id: randomUUID().slice(0, 8),
        timestamp: new Date().toISOString(),
        method,
        path: urlPath,
        status: upstream.status,
        latencyMs,
        requestPreview: reqText.slice(0, 4000),
        responsePreview: resText.slice(0, 4000),
        ...meta,
      };
      store.append(record);

      res.writeHead(upstream.status, { 'content-type': upstream.headers.get('content-type') ?? 'application/json' });
      res.end(resText);
    } catch (error) {
      sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
    }
  });

  await new Promise<void>((resolve) => server.listen(options.port ?? 4040, '127.0.0.1', resolve));
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr !== null ? addr.port : (options.port ?? 4040);

  return {
    server,
    port: actualPort,
    store,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

export { anthropicParser, createDefaultParsers, genericParser, geminiParser, openaiParser } from './parsers/registry.js';
export type { FlightParser, FlightRecord, ParsedFlightMeta } from './parsers/types.js';
export { JsonlFlightStore } from './storage/jsonl-store.js';
export { renderViewerHtml } from './ui/viewer.js';
