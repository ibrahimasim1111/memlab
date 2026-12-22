import { describe as group, expect, test } from 'vitest';
import { describe, parseMaps, parseNumbers, parseOps, opsToText } from './input';

group('parseNumbers', () => {
  test('accepts commas and spaces', () => {
    expect(parseNumbers('1, 2 3,4')).toEqual([1, 2, 3, 4]);
  });
  test('rejects words and empty input', () => {
    expect(() => parseNumbers('1 x')).toThrow('"x" is not a whole number');
    expect(() => parseNumbers('  ')).toThrow('at least one');
  });
});

group('parseMaps', () => {
  test('reads page:frame pairs', () => {
    expect(parseMaps('0:2, 1:0')).toEqual([{ page: 0, frame: 2 }, { page: 1, frame: 0 }]);
    expect(parseMaps('')).toEqual([]);
  });
  test('rejects a bad pair', () => {
    expect(() => parseMaps('0-2')).toThrow('page:frame');
  });
});

group('parseOps', () => {
  test('reads alloc and free lines and round-trips', () => {
    const ops = parseOps('alloc A 100\n# comment\nfree A');
    expect(ops).toEqual([{ op: 'alloc', id: 'A', size: 100 }, { op: 'free', id: 'A' }]);
    expect(opsToText(ops)).toBe('alloc A 100\nfree A');
  });
  test('blocks names that could inject commands', () => {
    expect(() => parseOps('alloc A;B 10')).toThrow('letters, digits');
    expect(() => parseOps('move A 10')).toThrow('alloc or free');
  });
});

test('describe gives a short summary', () => {
  expect(describe({ mode: 'replace', algo: 'fifo', frames: 3, refs: [1, 2] })).toBe('Page replacement · FIFO · 3 frames · 2 refs');
});
