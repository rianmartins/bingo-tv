import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import test from 'node:test';
import { ALL_NUMBERS, formatNumber } from '../public/js/shared/numbers.js';

test('every number has its audio file', async () => {
  const files = await readdir(new URL('../public/audio', import.meta.url));
  const expected = ALL_NUMBERS.map((number) => `${formatNumber(number)}.m4a`);
  assert.deepEqual(files.filter((name) => name.endsWith('.m4a')).sort(), expected);
});
