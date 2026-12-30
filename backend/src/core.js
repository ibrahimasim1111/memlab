// JSON -> line input for memlab-core, and its text output -> JSON.
const { spawn } = require('node:child_process');
const path = require('node:path');

const BIN = process.env.CORE_BIN || path.join(__dirname, '../../build/memlab-core');

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    Object.assign(this, { status, code });
  }
}
const bad = (msg) => new ApiError(400, 'VALIDATION', msg);

function int(v, name, min, max) {
  if (!Number.isInteger(v) || v < min || v > max) throw bad(`${name} must be an integer from ${min} to ${max}`);
  return v;
}
function list(v, name, max) {
  if (!Array.isArray(v) || v.length < 1 || v.length > max) throw bad(`${name} must be an array of 1 to ${max} items`);
  return v;
}
function oneOf(v, name, allowed) {
  if (!allowed.includes(v)) throw bad(`${name} must be one of: ${allowed.join(', ')}`);
  return v;
}
// Strict pattern: stops a newline in an id from injecting extra commands.
function id(v) {
  if (typeof v !== 'string' || !/^[A-Za-z0-9_]{1,31}$/.test(v)) throw bad('id must be 1-31 letters, digits or _');
  return v;
}

function toInput(body) {
  const b = body || {};
  const mode = oneOf(b.mode, 'mode', ['contig', 'paging', 'replace']);
  const out = [`MODE ${mode}`];
  if (mode === 'contig') {
    out.push(`ARENA ${int(b.arena, 'arena', 1, 67108864)}`);
    out.push(`ALGO ${oneOf(b.algo, 'algo', ['first', 'best', 'worst', 'next'])}`);
    for (const o of list(b.ops, 'ops', 200)) {
      if (oneOf(o && o.op, 'op', ['alloc', 'free']) === 'alloc')
        out.push(`ALLOC ${id(o.id)} ${int(o.size, 'size', 1, 67108864)}`);
      else out.push(`FREE ${id(o.id)}`);
    }
  } else if (mode === 'paging') {
    out.push(`PAGESIZE ${int(b.pageSize, 'pageSize', 1, 1048576)}`);
    out.push(`PAGES ${int(b.pages, 'pages', 1, 1024)}`);
    out.push(`FRAMES ${int(b.frames, 'frames', 1, 1024)}`);
    out.push(`TLB ${int(b.tlb, 'tlb', 0, 64)}`);
    for (const m of b.maps === undefined || b.maps.length === 0 ? [] : list(b.maps, 'maps', 1024))
      out.push(`MAP ${int(m && m.page, 'page', 0, 1023)} ${int(m.frame, 'frame', 0, 1023)}`);
    for (const a of list(b.accesses, 'accesses', 1000)) out.push(`ACCESS ${int(a, 'address', 0, 2 ** 31 - 1)}`);
  } else {
    out.push(`ALGO ${oneOf(b.algo, 'algo', ['fifo', 'lru', 'optimal', 'clock', 'all'])}`);
    out.push(`FRAMES ${int(b.frames, 'frames', 1, 64)}`);
    // Sprint 4: sweep = run with 1, 2, ... frames in one go (Belady graph).
    if (b.sweep !== undefined && typeof b.sweep !== 'boolean') throw bad('sweep must be true or false');
    if (b.sweep) {
      int(b.frames, 'frames (with sweep)', 1, 16);
      out.push('SWEEP');
    }
    const refs = list(b.refs, 'refs', 1000).map((r) => int(r, 'ref', 0, 1000000));
    for (let i = 0; i < refs.length; i += 50) out.push(`REFS ${refs.slice(i, i + 50).join(' ')}`);
  }
  return out.join('\n') + '\n';
}

// Every output line is kept in "raw"; known lines also become structured steps.
function parse(text) {
  const steps = [];
  const results = [];
  const preload = []; // paging: MAP lines the core accepted (Sprint 3, for the page table view)
  let algo = null;
  for (const line of text.split('\n')) {
    let m;
    if ((m = line.match(/^REPLACE (\w+)/))) algo = m[1];
    else if ((m = line.match(/^\s+ref (\d+): \[(.*)\] (HIT|FAULT)(?: \(evict (\d+)\))?/)))
      steps.push({ algo, ref: +m[1], frames: m[2].split(' ').map((x) => (x === '-' ? null : +x)),
        hit: m[3] === 'HIT', evicted: m[4] === undefined ? null : +m[4] });
    else if ((m = line.match(/^RESULT (\w+) frames=(\d+) .*faults=(\d+) hits=(\d+)/)))
      results.push({ algo: m[1], frames: +m[2], faults: +m[3], hits: +m[4] });
    else if ((m = line.match(/^\s+map: (.*)/)) && steps.length)
      steps[steps.length - 1].map = [...m[1].matchAll(/\[(\S+) (\d+)-(\d+)\]/g)]
        .map((x) => ({ id: x[1], start: +x[2], end: +x[3] }));
    else if ((m = line.match(/^(ALLOC|FREE) (\S+)(?: (\d+))? -> (.*)/))) {
      // Sprint 3: structured fields so the frontend can draw the memory map.
      const at = m[4].match(/at (\d+)/);
      const prev = steps.length ? steps[steps.length - 1].map : undefined;
      steps.push({ text: line, op: m[1].toLowerCase(), id: m[2], size: m[3] === undefined ? null : +m[3],
        at: at ? +at[1] : null, ok: !/FAILED|REJECTED/.test(m[4]), map: prev });
    }
    else if ((m = line.match(/^MAP page (\d+) -> frame (\d+)/))) preload.push({ page: +m[1], frame: +m[2] });
    else if (/^ACCESS /.test(line)) {
      const p = line.match(/page (\d+) offset (\d+)/);
      const f = line.match(/frame (\d+)/);
      const a = line.match(/physical (\d+)/);
      steps.push({ text: line, address: +line.split(' ')[1], page: p ? +p[1] : null, offset: p ? +p[2] : null,
        frame: f ? +f[1] : null, physical: a ? +a[1] : null, tlbHit: /TLB HIT/.test(line),
        fault: /PAGE FAULT/.test(line), invalid: /INVALID/.test(line) });
    }
  }
  // STATS block: collect key=value pairs that follow it.
  const stats = {};
  const at = text.indexOf('\nSTATS ');
  if (at >= 0)
    for (const m of text.slice(at).matchAll(/([a-z_\/]+)=([\d.]+)/g)) stats[m[1]] = +m[2];
  return { steps, results, stats, preload, raw: text };
}

function runCore(input, { bin = BIN, timeoutMs = 5000 } = {}) {
  return new Promise((resolve, reject) => {
    const started = process.hrtime.bigint(); // Sprint 4: measure the core on this server
    const child = spawn(bin, [], { timeout: timeoutMs, killSignal: 'SIGKILL' });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => {
      out += d;
      if (out.length > 2_000_000) child.kill('SIGKILL');
    });
    child.stderr.on('data', (d) => (err += d));
    child.stdin.on('error', () => {}); // child may exit before reading all input
    child.on('error', () => reject(new ApiError(500, 'CORE_UNAVAILABLE', 'simulation core could not start')));
    child.on('close', (code, signal) => {
      if (code === 0) resolve({ ...parse(out), coreMs: Number(process.hrtime.bigint() - started) / 1e6 });
      else if (code === 2) reject(bad(err.trim()));
      else if (signal || code === 124) reject(new ApiError(504, 'CORE_TIMEOUT', 'simulation was stopped (too long or too large)'));
      else reject(new ApiError(500, 'CORE_FAILED', 'simulation core failed'));
    });
    child.stdin.end(input);
  });
}

module.exports = { ApiError, bad, toInput, parse, runCore };
