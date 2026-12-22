import assert from 'node:assert/strict';
import test from 'node:test';
import { isNewDraw } from '../public/js/shared/game-changes.js';

const game = (drawn, started = true) => ({ drawn, started });

test('one more number is a new draw', () => {
  assert.equal(isNewDraw(game([]), game([7])), true);
  assert.equal(isNewDraw(game([7]), game([7, 24])), true);
});

test('other changes are not a new draw', () => {
  assert.equal(isNewDraw(null, game([7])), false, 'opening the page');
  assert.equal(isNewDraw(game([7]), game([7])), false, 'hiding the board');
  assert.equal(isNewDraw(game([7, 24]), game([7])), false, 'undo');
  assert.equal(isNewDraw(game([7]), game([])), false, 'new game');
  assert.equal(isNewDraw(game([], false), game([7])), false, 'before the game starts');
});
