import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createDefaultParsers, startRecorder } from '../dist/index.mjs';

const require = createRequire(import.meta.url);

test('selects Gemini generateContent and maps synthetic usage and function names', () => {
  const parsers = createDefaultParsers();
  const path = '/v1beta/models/gemini-example:generateContent';
  const request = { model: 'gemini-example', contents: [{ role: 'user', parts: [{ text: 'synthetic request' }] }] };
  const parser = parsers.find((candidate) => candidate.match(path, request));
  assert.equal(parser.name, 'gemini');
  assert.equal(parsers.find((candidate) => candidate.match(`${path}?key=synthetic`, request)).name, 'gemini');
  const response = {
    usageMetadata: { promptTokenCount: 123, candidatesTokenCount: 45 },
    candidates: [{ content: { parts: [
      { text: 'synthetic response' },
      { functionCall: { name: 'lookup_item', args: { item: 'SYNTHETIC_ARGUMENT' } } },
      { functionCall: { name: 'summarize_item', args: { detail: 'example' } } },
    ] } }],
  };
  const meta = parser.parse(request, response);
  assert.equal(meta.provider, 'gemini');
  assert.equal(meta.inputTokens, 123);
  assert.equal(meta.outputTokens, 45);
  assert.deepEqual(meta.toolCalls, ['lookup_item', 'summarize_item']);
  assert.doesNotMatch(JSON.stringify(meta), /SYNTHETIC_ARGUMENT/);

  const textOnly = parser.parse(request, {
    usageMetadata: { promptTokenCount: 7, candidatesTokenCount: 3 },
    candidates: [{ content: { parts: [{ text: 'only text' }] } }],
  });
  assert.equal(textOnly.inputTokens, 7);
  assert.equal(textOnly.outputTokens, 3);
  assert.deepEqual(textOnly.toolCalls, []);

  const fallback = parsers.find((candidate) => candidate.match('/unrelated', {}));
  assert.equal(fallback.name, 'generic');
  assert.equal(fallback.parse({}, {}).provider, 'generic');
});

test('proxies LLM calls, persists JSONL flights, serves /_recorder web UI & API', async () => {
  const logFile = join(process.cwd(), '.tmp-test-flights.jsonl');
  rmSync(logFile, { force: true });

  const upstream = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    if (req.url === '/v1/messages') {
      res.end(JSON.stringify({
        model: 'claude-sonnet-4',
        usage: { input_tokens: 1000, output_tokens: 200 },
        content: [{ type: 'tool_use', name: 'read_file' }],
      }));
    } else {
      res.end(JSON.stringify({
        model: 'gpt-4o',
        usage: { prompt_tokens: 500, completion_tokens: 100 },
        choices: [{ message: { tool_calls: [{ function: { name: 'search_web' } }] } }],
      }));
    }
  });

  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  const upPort = upstream.address().port;
  const recorder = await startRecorder({ targetUrl: `http://127.0.0.1:${upPort}`, port: 0, logFile });

  try {
    const r1 = await fetch(`http://127.0.0.1:${recorder.port}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-4o', messages: [{ role: 'user', content: 'hi' }] }),
    });
    assert.equal(r1.status, 200);

    const r2 = await fetch(`http://127.0.0.1:${recorder.port}/v1/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'claude-sonnet-4', messages: [{ role: 'user', content: 'read' }] }),
    });
    assert.equal(r2.status, 200);

    const api = await (await fetch(`http://127.0.0.1:${recorder.port}/_recorder/api/flights`)).json();
    assert.equal(api.summary.count, 2);
    assert.equal(api.flights[0].toolCalls[0], 'search_web');
    assert.equal(api.flights[1].toolCalls[0], 'read_file');
    assert.ok(api.summary.totalCostUsd > 0);

    const html = await (await fetch(`http://127.0.0.1:${recorder.port}/_recorder`)).text();
    assert.match(html, /agent-flight-recorder/);

    const cjs = require('../dist/index.cjs');
    assert.equal(typeof cjs.startRecorder, 'function');
  } finally {
    await recorder.close();
    await new Promise((resolve) => upstream.close(resolve));
    rmSync(logFile, { force: true });
  }
});
