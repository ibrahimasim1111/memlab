const { createApp } = require('./app');
const { createStore } = require('./store');

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  console.error('Set JWT_SECRET (at least 32 characters)');
  process.exit(1);
}
const port = process.env.PORT || 3000;
createApp(createStore(), secret).listen(port, () => console.log(`MemLab API on :${port}`));
