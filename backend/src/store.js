const { createStore } = require('./store');
const { hashPassword } = require('./auth');

(async () => {
  const store = createStore();
  const email = 'demo@memlab.test';
  const createdAt = new Date().toISOString();
  if (!(await store.createUser(email, { passwordHash: hashPassword('demo12345'), createdAt }))) return console.log('already seeded');
  const request = { mode: 'replace', algo: 'fifo', frames: 3, refs: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] };
  await store.add('traces', { userId: email, name: "Belady's anomaly", request, createdAt });
  console.log('seeded demo@memlab.test / demo12345');
})().catch((e) => { console.error(e.message); process.exit(1); });
