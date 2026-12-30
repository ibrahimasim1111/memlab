const test = require('node:test');
const assert = require('node:assert');
const { toInput, runCore } = require('../src/core');
const auth = require('../src/auth');

const refs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];

test("Belady: 9 faults with 3 frames, 10 with 4", async () => {
  for (const [frames, faults] of [[3, 9], [4, 10]]) {
    const r = await runCore(toInput({ mode: 'replace', algo: 'fifo', frames, refs }));
    assert.equal(r.results[0].faults, faults);
    assert.equal(r.steps.length, 12);
  }
});
test('contig and paging give structured steps', async () => {
  const c = await runCore(toInput({ mode: 'contig', arena: 100, algo: 'first', ops: [{ op: 'alloc', id: 'A', size: 40 }] }));
  assert.deepEqual(c.steps[0].map[0], { id: 'A', start: 0, end: 39 });
  const p = await runCore(toInput({ mode: 'paging', pageSize: 100, pages: 4, frames: 2, tlb: 1, accesses: [150] }));
  assert.equal(p.steps[0].physical, 50);
  assert.equal(p.stats.page_faults, 1);
});
test('rejects injection and bad values', () => {
  assert.throws(() => toInput({ mode: 'contig', arena: 100, algo: 'first', ops: [{ op: 'free', id: 'A\nFREE B' }] }), { status: 400 });
  assert.throws(() => toInput({ mode: 'replace', algo: 'fifo', frames: 0, refs }), { status: 400 });
});
test('core timeout and missing binary are handled', async () => {
  await assert.rejects(runCore('x\n', { bin: '/usr/bin/yes', timeoutMs: 200 }), { status: 504 });
  await assert.rejects(runCore('x\n', { bin: '/nope' }), { status: 500 });
});
test('JWT and password', () => {
  const t = auth.sign('a@b.co', 's'.repeat(32));
  assert.equal(auth.verify(t, 's'.repeat(32)).sub, 'a@b.co');
  assert.throws(() => auth.verify(t, 'x'.repeat(32)), { status: 401 });
  assert.ok(auth.checkPassword('secret123', auth.hashPassword('secret123')));
});

// Sprint 3: extra fields the frontend uses to draw the views.
test('paging result lists the preloaded pages the core accepted', async () => {
  const r = await runCore(toInput({ mode: 'paging', pageSize: 256, pages: 8, frames: 4, tlb: 2,
    maps: [{ page: 0, frame: 2 }, { page: 1, frame: 2 }], accesses: [10] }));
  assert.deepEqual(r.preload, [{ page: 0, frame: 2 }]); // page 1 -> frame 2 is rejected (frame in use)
  assert.equal(r.steps[0].frame, 2);
});
test('contig step has op, id, size and address', async () => {
  const r = await runCore(toInput({ mode: 'contig', arena: 100, algo: 'best', ops: [{ op: 'alloc', id: 'A', size: 30 }, { op: 'free', id: 'A' }] }));
  assert.deepEqual([r.steps[0].op, r.steps[0].id, r.steps[0].size, r.steps[0].at], ['alloc', 'A', 30, 0]);
  assert.deepEqual([r.steps[1].op, r.steps[1].id, r.steps[1].ok], ['free', 'A', true]);
  assert.deepEqual(r.steps[1].map, [{ id: 'free', start: 0, end: 99 }]);
});

// Sprint 4: one core run gives the faults for 1..N frames (Belady graph).
test('sweep gives faults for every number of frames and no steps', async () => {
  const r = await runCore(toInput({ mode: 'replace', algo: 'fifo', frames: 5, sweep: true, refs }));
  assert.deepEqual(r.results.map((x) => [x.frames, x.faults]), [[1, 12], [2, 12], [3, 9], [4, 10], [5, 5]]);
  assert.equal(r.steps.length, 0);
  assert.ok(r.coreMs > 0);
  assert.throws(() => toInput({ mode: 'replace', algo: 'fifo', frames: 17, sweep: true, refs }), { status: 400 });
  assert.throws(() => toInput({ mode: 'replace', algo: 'fifo', frames: 3, sweep: 'yes', refs }), { status: 400 });
});
