import { expect, test } from 'vitest';
import { colourFor, mapStats } from './contig';

test('stats match the core: 480 free in holes of 300, 100, 80 -> 37.5%', () => {
  const map = [
    { id: 'A', start: 0, end: 99 }, { id: 'free', start: 100, end: 199 }, { id: 'B', start: 200, end: 399 },
    { id: 'free', start: 400, end: 699 }, { id: 'free', start: 900, end: 979 }, { id: 'C', start: 700, end: 899 },
  ];
  expect(mapStats(map)).toEqual({ holes: 3, free: 480, used: 500, largest: 300, frag: 37.5 });
  expect(mapStats([])).toEqual({ holes: 0, free: 0, used: 0, largest: 0, frag: 0 });
});

test('same block name always gets the same colour', () => {
  expect(colourFor('A')).toBe(colourFor('A'));
});
