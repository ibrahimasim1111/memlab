import { expect, test } from 'vitest';
import { checkGuess, groupByAlgo } from './replace';

const result = {
  steps: [
    { algo: 'FIFO', ref: 1, frames: [1, null], hit: false, evicted: null },
    { algo: 'FIFO', ref: 1, frames: [1, null], hit: true, evicted: null },
    { algo: 'LRU', ref: 1, frames: [1, null], hit: false, evicted: null },
  ],
  results: [{ algo: 'FIFO', faults: 1, hits: 1 }, { algo: 'LRU', faults: 1, hits: 0 }],
};

test('groups steps per algorithm with their fault count', () => {
  const g = groupByAlgo(result);
  expect(g.map((x) => [x.algo, x.steps.length, x.faults])).toEqual([['FIFO', 2, 1], ['LRU', 1, 1]]);
});

test('checks a prediction', () => {
  expect(checkGuess({ hit: true }, { hit: true })).toBe(true);
  expect(checkGuess({ hit: true }, { hit: false, evicted: 3 })).toBe(false);
  expect(checkGuess({ hit: false, evicted: 3 }, { hit: false, evicted: 3 })).toBe(true);
  expect(checkGuess({ hit: false, evicted: 2 }, { hit: false, evicted: 3 })).toBe(false);
  expect(checkGuess({ hit: false }, { hit: false, evicted: null })).toBe(true);
});
