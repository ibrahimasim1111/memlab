const fs = require('node:fs');
const { createApp } = require('./app');
const { createStore } = require('./store');
const { seed } = require('./seed');

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  console.error('Set JWT_SECRET (at least 32 characters)');
  process.exit(1);
}
// Sprint 3: clear message instead of a Firebase stack trace when the key is missing.
const key = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (process.env.STORE !== 'memory' && !process.env.FIREBASE_KEY && (!key || !fs.existsSync(key))) {
  console.error(`Firebase key not found at "${key}". Put serviceAccount.json in the secrets/ folder, or paste it into FIREBASE_KEY, or set STORE=memory for a demo without Firebase.`);
  process.exit(1);
}

const store = createStore();
const port = process.env.PORT || 3000;
(async () => {
  if (process.env.SEED === '1') console.log(await seed(store)); // docker compose seeds the demo account
  createApp(store, secret).listen(port, () => console.log(`MemLab API on :${port} (store: ${process.env.STORE || 'firestore'})`));
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
