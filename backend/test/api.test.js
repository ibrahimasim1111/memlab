const test = require('node:test');
const assert = require('node:assert');
process.env.STORE = 'memory';
const { createApp } = require('../src/app');
const { createStore } = require('../src/store');
const { seed } = require('../src/seed');

async function start(t) {
  const store = createStore();
  const server = createApp(store, 's'.repeat(32)).listen(0);
  t.after(() => server.close());
  const call = async (path, body, token, method) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method: method || (body ? 'POST' : 'GET'),
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, json: res.status === 204 ? null : await res.json() };
  };
  return { store, call };
}

test('register, simulate, save, errors', async (t) => {
  const { call } = await start(t);
  const user = { email: 'a@b.co', password: 'secret123' };
  const { json } = await call('/auth/register', user);
  assert.equal((await call('/auth/register', user)).status, 409);
  const req = { mode: 'replace', algo: 'lru', frames: 3, refs: [1, 2, 1] };
  assert.equal((await call('/simulate', req)).status, 401);
  const run = await call('/simulate', req, json.token);
  assert.equal(run.status, 201);
  assert.equal((await call(`/runs/${run.json.runId}`, null, json.token)).status, 200);
  assert.equal((await call('/simulate', { mode: 'x' }, json.token)).status, 400);
  assert.equal((await call('/traces', { name: 't', request: req }, json.token)).status, 201);
});

// Sprint 3: the routes every screen of the frontend uses.
test('health needs no login', async (t) => {
  const { call } = await start(t);
  const r = await call('/health');
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { ok: true });
});

test('login: right password works, wrong one is 401, bad email is 400', async (t) => {
  const { store, call } = await start(t);
  await seed(store);
  const ok = await call('/auth/login', { email: 'demo@memlab.test', password: 'demo12345' });
  assert.equal(ok.status, 200);
  assert.ok(ok.json.token);
  assert.equal((await call('/auth/login', { email: 'demo@memlab.test', password: 'wrongpass' })).status, 401);
  const bad = await call('/auth/login', { email: 'nope', password: 'demo12345' });
  assert.equal(bad.status, 400);
  assert.equal(bad.json.error.code, 'VALIDATION');
});

test('history screen: runs are listed newest first, without the big result', async (t) => {
  const { call } = await start(t);
  const { json } = await call('/auth/register', { email: 'h@b.co', password: 'secret123' });
  await call('/simulate', { mode: 'replace', algo: 'fifo', frames: 3, refs: [1, 2, 3] }, json.token);
  await new Promise((r) => setTimeout(r, 5));
  await call('/simulate', { mode: 'paging', pageSize: 100, pages: 4, frames: 2, tlb: 1, accesses: [150] }, json.token);
  const list = await call('/runs', null, json.token);
  assert.equal(list.status, 200);
  assert.equal(list.json.length, 2);
  assert.equal(list.json[0].request.mode, 'paging');
  assert.equal(list.json[0].result, undefined);
  const one = await call(`/runs/${list.json[1].id}`, null, json.token);
  assert.equal(one.json.result.results[0].faults, 3);
});

test('traces screen: list, read, delete; other users get 404', async (t) => {
  const { call } = await start(t);
  const a = (await call('/auth/register', { email: 'a@b.co', password: 'secret123' })).json.token;
  const b = (await call('/auth/register', { email: 'b@b.co', password: 'secret123' })).json.token;
  const req = { mode: 'contig', arena: 100, algo: 'best', ops: [{ op: 'alloc', id: 'A', size: 10 }] };
  const { id } = (await call('/traces', { name: 'mine', request: req }, a)).json;
  assert.equal((await call('/traces', { name: '', request: req }, a)).status, 400);
  assert.equal((await call('/traces', null, a)).json.length, 1);
  assert.equal((await call(`/traces/${id}`, null, a)).json.name, 'mine');
  assert.equal((await call(`/traces/${id}`, null, b)).status, 404);
  assert.equal((await call(`/traces/${id}`, null, b, 'DELETE')).status, 404);
  assert.equal((await call(`/traces/${id}`, null, a, 'DELETE')).status, 204);
  assert.equal((await call('/traces', null, a)).json.length, 0);
});

test('contig steps carry op, id, size and the map for the memory view', async (t) => {
  const { call } = await start(t);
  const { json } = await call('/auth/register', { email: 'c@b.co', password: 'secret123' });
  const r = await call('/simulate', { mode: 'contig', arena: 100, algo: 'first', ops: [
    { op: 'alloc', id: 'A', size: 40 }, { op: 'free', id: 'B' }, { op: 'alloc', id: 'C', size: 500 }] }, json.token);
  const [s1, s2, s3] = r.json.result.steps;
  assert.deepEqual([s1.op, s1.id, s1.size, s1.at, s1.ok], ['alloc', 'A', 40, 0, true]);
  assert.equal(s2.ok, false); // freeing an unknown id is rejected
  assert.deepEqual(s2.map, s1.map); // rejected step keeps the previous map
  assert.equal(s3.ok, false); // too big
  assert.equal(r.json.result.stats.holes, 1);
});

test('unknown route is a JSON 404', async (t) => {
  const { call } = await start(t);
  const { json } = await call('/auth/register', { email: 'd@b.co', password: 'secret123' });
  const r = await call('/nothing', null, json.token);
  assert.equal(r.status, 404);
  assert.equal(r.json.error.code, 'NOT_FOUND');
});

// Sprint 4: the Belady graph sends one request with sweep.
test('Belady graph: sweep through the API gives 9 then 10 faults', async (t) => {
  const { call } = await start(t);
  const { json } = await call('/auth/register', { email: 'e@b.co', password: 'secret123' });
  const r = await call('/simulate', { mode: 'replace', algo: 'all', frames: 7, sweep: true,
    refs: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] }, json.token);
  assert.equal(r.status, 201);
  const fifo = r.json.result.results.filter((x) => x.algo === 'FIFO').map((x) => x.faults);
  assert.deepEqual(fifo, [12, 12, 9, 10, 5, 5, 5]);
  assert.ok(r.json.result.coreMs > 0);
});
