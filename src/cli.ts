import { startRecorder } from './index.js';
const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('agent-flight-recorder v1.0.0\nUsage: agent-flight-recorder --target https://api.openai.com [--port 4040] [--log flights.jsonl]');
  process.exit(0);
}
if (argv.includes('--version') || argv.includes('-v')) { console.log('1.0.0'); process.exit(0); }
const getFlag = (name: string, fallback: string): string => {
  const i = argv.indexOf(`--${name}`);
  return i !== -1 && argv[i + 1] !== undefined ? (argv[i + 1] ?? fallback) : fallback;
};
const targetUrl = getFlag('target', 'https://api.openai.com');
const port = Number(getFlag('port', '4040')) || 4040;
const logFile = getFlag('log', 'flights.jsonl');
const handle = await startRecorder({ targetUrl, port, logFile });
console.log(`agent-flight-recorder proxying http://127.0.0.1:${handle.port} -> ${targetUrl}`);
console.log(`Timeline viewer: http://127.0.0.1:${handle.port}/_recorder`);
