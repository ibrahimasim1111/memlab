// Runs the real C core (WebAssembly) once per request, like the backend starts one process per request.
import createCore from './core-wasm.mjs';
import backendCore from '../backend/src/core.js';

const { ApiError, bad, parse } = backendCore;

export async function execCore(input) {
  const bytes = new TextEncoder().encode(input);
  const out = [];
  const err = [];
  let pos = 0;
  const core = await createCore({
    preRun: [(m) => m.FS.init(
      () => (pos < bytes.length ? bytes[pos++] : null),
      (c) => { if (c !== null) out.push(c & 255); },
      (c) => { if (c !== null) err.push(c & 255); },
    )],
  });
  const code = core.callMain([]);
  const text = (a) => new TextDecoder().decode(new Uint8Array(a));
  return { code, out: text(out), err: text(err) };
}

export async function runCore(input) {
  let r;
  try {
    r = await execCore(input);
  } catch (e) {
    console.error(e);
    throw new ApiError(500, 'CORE_FAILED', 'simulation core failed');
  }
  if (r.out.length > 2_000_000) throw new ApiError(504, 'CORE_TIMEOUT', 'simulation was stopped (too long or too large)');
  if (r.code === 0) return parse(r.out);
  if (r.code === 2) throw bad(r.err.trim());
  throw new ApiError(500, 'CORE_FAILED', 'simulation core failed');
}
