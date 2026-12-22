// Every call to the backend goes through here. The token from login is sent on each request.
const BASE = import.meta.env.VITE_API_URL || ''; // '' = same origin (Vite proxy in dev, nginx in Docker)

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Friendly text for users instead of raw errors.
const FRIENDLY = {
  CORE_TIMEOUT: 'The simulation took too long and was stopped. Try a smaller input.',
  CORE_UNAVAILABLE: 'The simulator is not available right now. Please try again later.',
  CORE_FAILED: 'The simulator failed on this input. Please check it and try again.',
  ERROR: 'Something went wrong on the server. Please try again.',
};

export async function call(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your internet connection or that the backend is running.');
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const code = data?.error?.code || 'ERROR';
    if (res.status === 401 && token) onUnauthorized(); // token expired: log out
    throw new ApiError(res.status, code, FRIENDLY[code] || data?.error?.message || 'Request failed');
  }
  return data;
}

export const register = (email, password) => call('/auth/register', 'POST', { email, password });
export const login = (email, password) => call('/auth/login', 'POST', { email, password });
export const simulate = (request) => call('/simulate', 'POST', request); // -> { runId, result: { steps, results, stats } }
export const listRuns = () => call('/runs');
export const getRun = (id) => call(`/runs/${encodeURIComponent(id)}`);
export const saveTrace = (name, request) => call('/traces', 'POST', { name, request });
export const listTraces = () => call('/traces');
export const deleteTrace = (id) => call(`/traces/${encodeURIComponent(id)}`, 'DELETE');
