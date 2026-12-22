import assert from 'node:assert/strict';
import test from 'node:test';
import { columnLetter, formatNumber } from '../public/js/shared/numbers.js';

test('columns match the ranges printed on the cards', () => {
  const ranges = { B: [1, 20], I: [21, 40], N: [41, 60], G: [61, 80], O: [81, 99] };
  for (const [letter, [first, last]] of Object.entries(ranges)) {
    assert.equal(columnLetter(first), letter);
    assert.equal(columnLetter(last), letter);
  }
});

test('numbers are shown with two digits', () => {
  assert.equal(formatNumber(7), '07');
  assert.equal(formatNumber(99), '99');
});
