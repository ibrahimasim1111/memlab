const path = require('node:path');
const express = require('express');
const { ApiError, bad, toInput, runCore } = require('./core');
const auth = require('./auth');

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

function createApp(store, secret) {
  const app = express();
  // CORS so the React frontend (another port) can call the API.
  app.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || 'http://localhost:5173');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') return res.status(204).end();
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  const credentials = (b = {}) => {
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
    if (!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(email) || email.length > 100) throw bad('a valid email is required');
    if (typeof b.password !== 'string' || b.password.length < 8 || b.password.length > 100) throw bad('password must be 8 to 100 characters');
    return { email, password: b.password };
  };

  // Sprint 3: health check for Docker and the frontend (no login needed).
  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.post('/api/auth/register', wrap(async (req, res) => {
    const { email, password } = credentials(req.body);
    const made = await store.createUser(email, { passwordHash: auth.hashPassword(password), createdAt: new Date().toISOString() });
    if (!made) throw new ApiError(409, 'EMAIL_TAKEN', 'email already registered');
    res.status(201).json({ token: auth.sign(email, secret) });
  }));

  app.post('/api/auth/login', wrap(async (req, res) => {
    const { email, password } = credentials(req.body);
    const user = await store.getUser(email);
    if (!user || !auth.checkPassword(password, user.passwordHash)) throw new ApiError(401, 'BAD_LOGIN', 'wrong email or password');
    res.json({ token: auth.sign(email, secret) });
  }));

  app.use('/api', (req, res, next) => {
    try {
      req.userId = auth.verify((req.headers.authorization || '').replace(/^Bearer /, ''), secret).sub;
      next();
    } catch (e) {
      next(e.status ? e : new ApiError(401, 'UNAUTHORIZED', 'invalid token'));
    }
  });

  const own = async (col, req) => {
    const row = await store.get(col, req.params.id);
    if (!row || row.userId !== req.userId) throw new ApiError(404, 'NOT_FOUND', 'not found');
    return row;
  };
  const newest = (rows) => rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // results are saved as a string to keep Firestore documents simple
  const view = (r) => ({ ...r, result: r.result && JSON.parse(r.result) });

  app.post('/api/simulate', wrap(async (req, res) => {
    const result = await runCore(toInput(req.body));
    const runId = await store.add('runs', { userId: req.userId, request: req.body, result: JSON.stringify(result), createdAt: new Date().toISOString() });
    res.status(201).json({ runId, result });
  }));
  app.get('/api/runs', wrap(async (req, res) => {
    res.json(newest(await store.list('runs', req.userId)).map(({ result, ...r }) => r));
  }));
  app.get('/api/runs/:id', wrap(async (req, res) => res.json(view(await own('runs', req)))));

  app.post('/api/traces', wrap(async (req, res) => {
    const { name, request } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.length > 80) throw bad('name must be 1 to 80 characters');
    toInput(request); // validate before saving
    const id = await store.add('traces', { userId: req.userId, name: name.trim(), request, createdAt: new Date().toISOString() });
    res.status(201).json({ id });
  }));
  app.get('/api/traces', wrap(async (req, res) => res.json(newest(await store.list('traces', req.userId)))));
  app.get('/api/traces/:id', wrap(async (req, res) => res.json(await own('traces', req))));
  app.delete('/api/traces/:id', wrap(async (req, res) => {
    await own('traces', req);
    await store.remove('traces', req.params.id);
    res.status(204).end();
  }));

  // Unknown /api routes give a JSON 404.
  app.use('/api', (req, res, next) => next(new ApiError(404, 'NOT_FOUND', 'no such route')));
  // Sprint 4: on the public host this server also sends the React app (one container, one URL).
  if (process.env.PUBLIC_DIR) {
    app.use(express.static(process.env.PUBLIC_DIR));
    app.get('*', (req, res) => res.sendFile(path.join(process.env.PUBLIC_DIR, 'index.html'))); // /replace, /history, ...
  }
  app.use((req, res, next) => next(new ApiError(404, 'NOT_FOUND', 'no such route')));
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    const code = err.type === 'entity.parse.failed' ? 'BAD_JSON' : err.code && err.status ? err.code : 'ERROR';
    res.status(status).json({ error: { code, message: status === 500 ? 'server error' : err.message } });
  });
  return app;
}
module.exports = { createApp };
