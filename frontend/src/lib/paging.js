// Rebuilds what memory looks like after each paging step, from the C core's step list.
// The core decides every hit, miss and fault; this file only replays those decisions for drawing.
export function pagingView(result, cfg, upto) {
  const pageTable = Array.from({ length: cfg.pages }, () => null); // page -> frame
  const frames = Array.from({ length: cfg.frames }, () => null); // frame -> page
  for (const m of result.preload || []) {
    pageTable[m.page] = m.frame;
    frames[m.frame] = m.page;
  }
  // TLB: same LRU rule as src/paging.c (empty slot first, else least recently used).
  const tlb = Array.from({ length: cfg.tlb }, () => null); // { page, frame, used }
  let tick = 0;
  const steps = result.steps.slice(0, upto + 1);
  for (const s of steps) {
    if (s.invalid || s.frame === null) continue; // invalid address, or fault with no free frame
    pageTable[s.page] = s.frame;
    frames[s.frame] = s.page;
    tick += 1;
    if (s.tlbHit) {
      const e = tlb.find((x) => x && x.page === s.page);
      if (e) e.used = tick;
    } else if (tlb.length) {
      let slot = tlb.findIndex((x) => x === null);
      if (slot < 0) slot = tlb.reduce((best, x, i) => (x.used < tlb[best].used ? i : best), 0);
      tlb[slot] = { page: s.page, frame: s.frame, used: tick };
    }
  }
  return { pageTable, frames, tlb };
}

// Counters up to the current step.
export function pagingCounts(steps, upto) {
  const done = steps.slice(0, upto + 1);
  return {
    tlbHits: done.filter((s) => s.tlbHit).length,
    faults: done.filter((s) => s.fault).length,
    invalid: done.filter((s) => s.invalid).length,
  };
}
