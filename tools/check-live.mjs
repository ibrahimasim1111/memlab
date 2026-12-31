// Final demo proof: logs in to the LIVE site and measures Belady's anomaly on the deployed server.
// Run it on GitHub: Actions > Live check > Run workflow. Or: node tools/check-live.mjs https://your-site
const site = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https?:\/\//.test(site)) {
  console.error('Usage: node tools/check-live.mjs https://your-site');
  process.exit(2);
}
const REFS = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];

async function api(path, body, token) {
  const res = await fetch(`${site}/api${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return res.json();
}

// The free host sleeps, so the first request may need about a minute.
async function wake() {
  for (let i = 1; i <= 12; i++) {
    try {
      return await api('/health');
    } catch (e) {
      console.error(`waiting for the site (${i}/12): ${e.message}`);
      await new Promise((r) => setTimeout(r, 10000));
    }
  }
  throw new Error('the site did not answer');
}

try {
  await wake();
  const { token } = await api('/auth/login', { email: 'demo@memlab.test', password: 'demo12345' });

  const core = []; // time of the C core, measured by the server
  const trip = []; // time of the whole request, measured here
  let rows;
  for (let i = 0; i < 10; i++) {
    const start = performance.now();
    const { result } = await api('/simulate', { mode: 'replace', algo: 'all', frames: 7, sweep: true, refs: REFS }, token);
    trip.push(performance.now() - start);
    core.push(result.coreMs);
    rows = result.results;
  }
  const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)].toFixed(1);
  const faults = (algo) => rows.filter((r) => r.algo === algo).map((r) => r.faults);
  const fifo = faults('FIFO');

  console.log(`Measured on ${site} on ${new Date().toISOString().slice(0, 10)}, string ${REFS.join(' ')}\n`);
  console.log('| Frames | 1 | 2 | 3 | 4 | 5 | 6 | 7 |\n|---|---|---|---|---|---|---|---|');
  for (const algo of ['FIFO', 'LRU', 'Optimal', 'Clock']) console.log(`| ${algo} faults | ${faults(algo).join(' | ')} |`);
  console.log(`\nC core time for all 28 runs (median of 10 requests): **${median(core)} ms**. Whole request over the internet: **${median(trip)} ms**.`);

  if (fifo[2] !== 9 || fifo[3] !== 10) throw new Error(`expected 9 and 10 FIFO faults, got ${fifo[2]} and ${fifo[3]}`);
  console.log("\nPASS: login works and FIFO shows Belady's anomaly, 9 faults with 3 frames and 10 with 4.");
} catch (e) {
  console.log(`FAIL: ${e.message}`);
  process.exit(1);
}
