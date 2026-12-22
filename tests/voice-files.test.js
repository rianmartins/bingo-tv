import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import test from 'node:test';
import { TOTAL_NUMBERS, formatNumber } from '../public/js/shared/numbers.js';

test('every number has its audio file', async () => {
  const files = await readdir(new URL('../public/audio', import.meta.url));
  const expected = Array.from({ length: TOTAL_NUMBERS }, (_, i) => `${formatNumber(i + 1)}.m4a`);
  assert.deepEqual(files.sort(), expected);
});
