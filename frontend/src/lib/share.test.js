import { expect, test } from 'vitest';
import { shareLink, workloadFromHash } from './share';

const request = { mode: 'replace', algo: 'fifo', frames: 3, refs: [1, 2, 3, 4, 1, 2, 5] };

test('a share link gives the same workload back', () => {
  const url = new URL(shareLink(request, 'https://memlab.test'));
  expect(url.pathname).toBe('/replace');
  expect(workloadFromHash(url.hash)).toEqual(request);
});

test('no link gives null, a broken link gives a clear error', () => {
  expect(workloadFromHash('')).toBe(null);
  expect(() => workloadFromHash('#w=abc')).toThrow('broken');
  expect(() => workloadFromHash(`#w=${btoa('{"mode":"x"}')}`)).toThrow('broken');
});
