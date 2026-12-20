// Demo account + one saved trace. Safe to run many times (it skips if already seeded).
const { createStore } = require('./store');
const { hashPassword } = require('./auth');

async function seed(store) {
  const email = 'demo@memlab.test';
  const createdAt = new Date().toISOString();
  if (!(await store.createUser(email, { passwordHash: hashPassword('demo12345'), createdAt }))) return 'already seeded';
  const traces = [
    ["Belady's anomaly (FIFO)", { mode: 'replace', algo: 'fifo', frames: 3, refs: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] }],
    ['Textbook string, all algorithms', { mode: 'replace', algo: 'all', frames: 3, refs: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1] }],
    ['First fit with holes', { mode: 'contig', arena: 1000, algo: 'first', ops: [
      { op: 'alloc', id: 'A', size: 100 }, { op: 'alloc', id: 'B', size: 200 }, { op: 'alloc', id: 'C', size: 100 },
      { op: 'free', id: 'B' }, { op: 'alloc', id: 'D', size: 150 }] }],
    ['Paging with a 2-entry TLB', { mode: 'paging', pageSize: 256, pages: 8, frames: 4, tlb: 2,
      maps: [{ page: 0, frame: 2 }, { page: 1, frame: 0 }], accesses: [10, 20, 300, 530, 10, 300, 530, 5000] }],
  ];
  for (const [name, request] of traces) await store.add('traces', { userId: email, name, request, createdAt });
  return 'seeded demo@memlab.test / demo12345';
}

if (require.main === module) {
  seed(createStore())
    .then((msg) => console.log(msg))
    .catch((e) => { console.error(e.message); process.exit(1); });
}
module.exports = { seed };
