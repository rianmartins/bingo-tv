import assert from 'node:assert/strict';
import test from 'node:test';
import { buildReel } from '../public/js/tv/draw-animation.js';

const upTo = (count) => Array.from({ length: count }, (_, i) => i + 1);

test('the reel ends with the drawn number and never repeats back to back', () => {
  const reel = buildReel([24, 71, 86], 18);
  assert.equal(reel.length, 18);
  assert.equal(reel.at(-1), 86);
  reel.slice(1).forEach((number, i) => assert.notEqual(number, reel[i]));
});

test('only numbers still in play roll past', () => {
  const drawn = upTo(90);
  const passing = buildReel(drawn, 50).slice(0, -1);
  assert.ok(passing.every((number) => number > 90 && number <= 99));
});

test('the reel is shorter when few numbers are left', () => {
  assert.deepEqual(buildReel(upTo(98)), [99, 98]);
  assert.deepEqual(buildReel(upTo(99)), [99]);
});
