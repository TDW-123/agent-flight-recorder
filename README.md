# agent-flight-recorder

[![CI](https://github.com/TDW-123/agent-flight-recorder/actions/workflows/ci.yml/badge.svg)](https://github.com/TDW-123/agent-flight-recorder/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)

**Local zero-dependency HTTP proxy, persistent JSONL flight recorder, and built-in interactive web timeline viewer to rewind AI agent prompts, tool calls, latency, and cost.**

## Why This Exists

Debugging multi-step AI agents in production logs is miserable. Point your SDK base URL at `agent-flight-recorder` and inspect every prompt, tool call, token count, latency spike, and cost step-by-step at `/_recorder` — with zero external database or cloud signup.

## Benchmark

Measured on Node.js (`npm run bench`):

| Workload | Total Time | Throughput |
| --- | ---: | --- |
| 1,000 JSONL flight records persisted | 325.58 ms | **3,071 writes/sec** |

## Quick Start

```bash
npx agent-flight-recorder --target https://api.openai.com --port 4040 --log flights.jsonl
# Open http://127.0.0.1:4040/_recorder in your browser
```

```ts
import { startRecorder } from 'agent-flight-recorder';

const recorder = await startRecorder({ targetUrl: 'https://api.anthropic.com', port: 4040 });
```

## Contributing

Add a new provider parser in 2 minutes — see [CONTRIBUTING.md](CONTRIBUTING.md).

## 15 Good First Issues

1. Add `gemini` flight parser for `generateContent` endpoints
2. Add `bedrock` flight parser
3. Add `sse-streaming` response assembly support in the proxy
4. Add `node:sqlite` optional storage backend (Node 22+)
5. Add header redaction filter inside stored request previews
6. Add regex search/filter box to `/_recorder` web viewer
7. Add model/provider cost chart in `/_recorder`
8. Add step diff viewer comparing two flight records
9. Add `replay` button sending a recorded flight back to upstream
10. Add JSON/HAR export endpoint (`/_recorder/api/export`)
11. Add configurable pricing table hook (`open-llm-registry` integration)
12. Add rotation/max-size limit for `flights.jsonl`
13. Add WebSocket live-push updating the UI without clicking Refresh
14. Add `--filter-status` query parameter to API endpoint
15. Add Docker Compose example proxying an agent stack

## License

[MIT](LICENSE) © TDW-123
