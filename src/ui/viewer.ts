export function renderViewerHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>agent-flight-recorder</title>
<style>
  body { font-family: ui-monospace, SFMono-Regular, monospace; background: #0d1117; color: #e6edf3; margin: 0; padding: 24px; }
  h1 { margin: 0 0 12px; font-size: 20px; color: #58a6ff; }
  .stats { display: flex; gap: 16px; margin-bottom: 18px; flex-wrap: wrap; }
  .card { background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 10px 14px; font-size: 13px; }
  .controls { margin-bottom: 14px; display: flex; gap: 8px; align-items: center; }
  button { background: #21262d; color: #e6edf3; border: 1px solid #30363d; border-radius: 6px; padding: 6px 10px; cursor: pointer; }
  button:hover { background: #30363d; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { text-align: left; border-bottom: 1px solid #21262d; padding: 8px; }
  tr.selected { background: #1f2937; }
  pre { background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 12px; overflow: auto; max-height: 280px; }
</style>
</head>
<body>
  <h1>agent-flight-recorder</h1>
  <div class="stats" id="stats"></div>
  <div class="controls">
    <button id="prev">Prev</button>
    <button id="next">Next</button>
    <button id="refresh">Refresh</button>
    <span id="cursor"></span>
  </div>
  <table><thead><tr><th>Time</th><th>Provider</th><th>Model</th><th>Tools</th><th>Latency</th><th>Cost</th><th>Status</th></tr></thead><tbody id="rows"></tbody></table>
  <h3>Request / Response Rewind</h3>
  <pre id="detail">No flights recorded yet.</pre>
<script>
let flights = [], idx = 0;
function render() {
  const s = flights.reduce((a, f) => ({ cost: a.cost + f.estimatedCostUsd, inT: a.inT + f.inputTokens, outT: a.outT + f.outputTokens, lat: a.lat + f.latencyMs }), { cost: 0, inT: 0, outT: 0, lat: 0 });
  document.getElementById('stats').innerHTML =
    '<div class="card">Flights: ' + flights.length + '</div>' +
    '<div class="card">Tokens: ' + s.inT + ' in / ' + s.outT + ' out</div>' +
    '<div class="card">Avg Latency: ' + (flights.length ? Math.round(s.lat / flights.length) : 0) + ' ms</div>' +
    '<div class="card">Total Cost: $' + s.cost.toFixed(6) + '</div>';
  const rows = document.getElementById('rows');
  rows.innerHTML = flights.map((f, i) => '<tr data-i="' + i + '" class="' + (i === idx ? 'selected' : '') + '"><td>' + f.timestamp.slice(11, 19) + '</td><td>' + f.provider + '</td><td>' + f.model + '</td><td>' + (f.toolCalls.join(', ') || '-') + '</td><td>' + f.latencyMs + 'ms</td><td>$' + f.estimatedCostUsd.toFixed(5) + '</td><td>' + f.status + '</td></tr>').join('');
  rows.querySelectorAll('tr').forEach((tr) => tr.addEventListener('click', () => { idx = Number(tr.dataset.i); render(); }));
  document.getElementById('cursor').textContent = flights.length ? ('Step ' + (idx + 1) + ' / ' + flights.length) : '';
  const f = flights[idx];
  document.getElementById('detail').textContent = f ? ('REQUEST\\n' + f.requestPreview + '\\n\\nRESPONSE\\n' + f.responsePreview) : 'No flights recorded yet.';
}
async function load() {
  const res = await fetch('/_recorder/api/flights');
  flights = (await res.json()).flights || [];
  if (idx >= flights.length) idx = Math.max(0, flights.length - 1);
  render();
}
document.getElementById('prev').onclick = () => { if (idx > 0) { idx -= 1; render(); } };
document.getElementById('next').onclick = () => { if (idx < flights.length - 1) { idx += 1; render(); } };
document.getElementById('refresh').onclick = load;
load();
</script>
</body>
</html>`;
}
