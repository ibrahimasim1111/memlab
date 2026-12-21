// Turns what the user typed into the JSON the API expects. Throws an Error with a clear message.

// "1, 2 3,4" -> [1, 2, 3, 4]
export function parseNumbers(text, name = 'value') {
  const parts = String(text).split(/[\s,]+/).filter(Boolean);
  if (parts.length === 0) throw new Error(`Enter at least one ${name}.`);
  return parts.map((p) => {
    if (!/^\d+$/.test(p)) throw new Error(`"${p}" is not a whole number (${name}).`);
    return Number(p);
  });
}

// "0:2, 1:0" -> [{page:0, frame:2}, {page:1, frame:0}]
export function parseMaps(text) {
  const parts = String(text).split(/[\s,]+/).filter(Boolean);
  return parts.map((p) => {
    const m = p.match(/^(\d+):(\d+)$/);
    if (!m) throw new Error(`"${p}" should look like page:frame, for example 0:2.`);
    return { page: Number(m[1]), frame: Number(m[2]) };
  });
}

// One command per line: "alloc A 100" or "free A"
export function parseOps(text) {
  const lines = String(text).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  if (lines.length === 0) throw new Error('Enter at least one command, for example: alloc A 100');
  return lines.map((line, i) => {
    const [op, id, size, extra] = line.split(/\s+/);
    const where = `Line ${i + 1} ("${line}")`;
    if (!/^[A-Za-z0-9_]{1,31}$/.test(id || '')) throw new Error(`${where}: the name must be 1-31 letters, digits or _.`);
    if (/^alloc$/i.test(op)) {
      if (!/^\d+$/.test(size || '') || extra) throw new Error(`${where}: use "alloc NAME SIZE".`);
      return { op: 'alloc', id, size: Number(size) };
    }
    if (/^free$/i.test(op)) {
      if (size) throw new Error(`${where}: use "free NAME".`);
      return { op: 'free', id };
    }
    throw new Error(`${where}: start with alloc or free.`);
  });
}

// Back from JSON to text, used when a saved trace or run is opened again.
export const opsToText = (ops = []) => ops.map((o) => (o.op === 'alloc' ? `alloc ${o.id} ${o.size}` : `free ${o.id}`)).join('\n');
export const mapsToText = (maps = []) => maps.map((m) => `${m.page}:${m.frame}`).join(', ');

// One line description of a request, for History and Saved traces lists.
export function describe(req = {}) {
  if (req.mode === 'replace') return `Page replacement · ${String(req.algo).toUpperCase()} · ${req.frames} frames · ${req.refs?.length} refs`;
  if (req.mode === 'paging') return `Paging · page ${req.pageSize} B · ${req.frames} frames · TLB ${req.tlb} · ${req.accesses?.length} accesses`;
  if (req.mode === 'contig') return `Allocation · ${req.algo} fit · arena ${req.arena} B · ${req.ops?.length} commands`;
  return 'Unknown';
}

export const pathFor = (mode) => ({ replace: '/replace', paging: '/paging', contig: '/contig' })[mode] || '/';
