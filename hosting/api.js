// Firebase Hosting version of frontend/src/api.js: same functions, no server and no login.
import backendCore from '../backend/src/core.js';
import seedModule from '../backend/src/seed.js';
import { runCore } from './runCore.js';
import { store } from './store.js';

const { ApiError, bad, toInput } = backendCore;
export { ApiError };
export function setUnauthorizedHandler() {}

const ready = seedModule.seed(store); // the same four example traces as the full app
const newest = (rows) => rows.reverse(); // stored oldest first
const now = () => new Date().toISOString();

export async function simulate(request) {
  await ready;
  const result = await runCore(toInput(request));
  // Only the request is stored. The core is deterministic, so opening a run computes the same result again.
  const runId = await store.add('runs', { request, createdAt: now() });
  return { runId, result };
}
export async function listRuns() { await ready; return newest(await store.list('runs')); }
export async function getRun(id) {
  const run = await store.get('runs', id);
  if (!run) throw new ApiError(404, 'NOT_FOUND', 'not found');
  return { ...run, result: await runCore(toInput(run.request)) };
}
export async function saveTrace(name, request) {
  await ready;
  if (typeof name !== 'string' || !name.trim() || name.length > 80) throw bad('name must be 1 to 80 characters');
  toInput(request);
  if ((await store.list('traces')).length >= 100) throw bad('100 traces are saved already; delete one first');
  return { id: await store.add('traces', { name: name.trim(), request, createdAt: now() }) };
}
export async function listTraces() { await ready; return newest(await store.list('traces')); }
export async function deleteTrace(id) { await store.remove('traces', id); return null; }
const noLogin = async () => { throw new ApiError(400, 'NO_LOGIN', 'This version has no accounts.'); };
export const login = noLogin;
export const register = noLogin;
