// Same interface as backend/src/store.js, kept in this browser's localStorage.
let memory = {};
let persistent = true;
const read = (k) => {
  try { return JSON.parse(localStorage.getItem(`memlab.${k}`)) ?? memory[k]; } catch { return memory[k]; }
};
const write = (k, v) => {
  memory[k] = v;
  try { localStorage.setItem(`memlab.${k}`, JSON.stringify(v)); } catch { persistent = false; }
};
const LIMIT = { runs: 100, traces: 100 };

export const isPersistent = () => { write('probe', 1); return persistent; };
export const store = {
  async createUser(email, data) {
    if (read('user')) return false;
    write('user', { email, createdAt: data.createdAt });
    return true;
  },
  async add(col, data) {
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    write(col, [...(read(col) || []), { id, ...data }].slice(-LIMIT[col]));
    return id;
  },
  async get(col, id) { return (read(col) || []).find((r) => r.id === id) || null; },
  async list(col) { return [...(read(col) || [])]; },
  async remove(col, id) { write(col, (read(col) || []).filter((r) => r.id !== id)); },
};
