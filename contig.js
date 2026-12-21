// Helpers for the allocation screen: colours and statistics for the memory map the core returned.
const COLOURS = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#0891b2', '#dc2626', '#4f46e5', '#65a30d', '#c026d3', '#0d9488'];

export function colourFor(id) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLOURS[h % COLOURS.length];
}

// Holes, largest hole and external fragmentation for one map (same formula as src/contig.c).
export function mapStats(map = []) {
  const holes = map.filter((b) => b.id === 'free').map((b) => b.end - b.start + 1);
  const free = holes.reduce((a, b) => a + b, 0);
  const used = map.filter((b) => b.id !== 'free').reduce((a, b) => a + b.end - b.start + 1, 0);
  const largest = holes.length ? Math.max(...holes) : 0;
  const frag = free ? Math.round((1 - largest / free) * 1000) / 10 : 0;
  return { holes: holes.length, free, used, largest, frag };
}
