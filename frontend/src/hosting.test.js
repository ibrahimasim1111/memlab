// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { execCore } from '../../hosting/runCore.js';

const dir = (d) => path.join(__dirname, '../../tests', d);
const inputs = (d) => fs.readdirSync(dir(d)).filter((f) => f.endsWith('.in'));
const read = (d, f) => fs.readFileSync(path.join(dir(d), f), 'utf8');

test.each(inputs('cases'))('the browser core gives the same output as the C core: %s', async (f) => {
  const r = await execCore(read('cases', f));
  expect(r.code).toBe(0);
  expect(r.out).toBe(read('cases', f.replace(/\.in$/, '.out')));
});
test.each(inputs('bad'))('the browser core rejects bad input: %s', async (f) => {
  expect((await execCore(read('bad', f))).code).toBe(2);
});
