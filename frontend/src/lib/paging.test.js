import { expect, test } from 'vitest';
import { pagingCounts, pagingView } from './paging';

const cfg = { pages: 4, frames: 2, tlb: 1 };
const result = {
  preload: [{ page: 0, frame: 1 }],
  steps: [
    { page: 0, frame: 1, tlbHit: false, fault: false, invalid: false },
    { page: 2, frame: 0, tlbHit: false, fault: true, invalid: false },
    { page: null, frame: null, tlbHit: false, fault: false, invalid: true },
  ],
};

test('page table, frames and TLB after each step', () => {
  const first = pagingView(result, cfg, 0);
  expect(first.pageTable).toEqual([1, null, null, null]);
  expect(first.tlb).toEqual([{ page: 0, frame: 1, used: 1 }]);
  const last = pagingView(result, cfg, 2);
  expect(last.pageTable).toEqual([1, null, 0, null]);
  expect(last.frames).toEqual([2, 0]);
  expect(last.tlb[0].page).toBe(2); // 1-entry TLB: page 2 replaced page 0
});

test('counters', () => {
  expect(pagingCounts(result.steps, 2)).toEqual({ tlbHits: 0, faults: 1, invalid: 1 });
});
