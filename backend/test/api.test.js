const test = require('node:test');
const assert = require('node:assert');
process.env.STORE = 'memory';
const { createApp } = require('../src/app');
const { createStore } = require('../src/store');

test('register, simulate, save, errors', async (t) => {
  const server = createApp(createStore(), 's'.repeat(32)).listen(0);
  t.after(() => server.close());
  const call = async (path, body, token) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, json: await res.json() };
  };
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
