import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAction, createGame, publicView } from '../server/game-rules.js';

const act = (game, action) => applyAction(game, action, game.revision);
const drawn = (game) => publicView(game).drawn;

function startedGame(draws = 0) {
  let game = act(createGame(), 'start');
  for (let i = 0; i < draws; i++) game = act(game, 'draw');
  return game;
}

test('draws all 99 numbers exactly once, then stops', () => {
  const game = startedGame(99);
  const inOrder = [...drawn(game)].sort((a, b) => a - b);
  assert.deepEqual(inOrder, Array.from({ length: 99 }, (_, i) => i + 1));
  assert.equal(act(game, 'draw'), game);
});

test('does not draw before the game starts', () => {
  assert.deepEqual(drawn(act(createGame(), 'draw')), []);
});

test('a second press from the same screen is ignored', () => {
  const game = startedGame();
  const once = applyAction(game, 'draw', game.revision);
  const twice = applyAction(once, 'draw', game.revision);
  assert.equal(drawn(twice).length, 1);
});

test('undo removes the last number, which is drawn next', () => {
  const game = startedGame(3);
  const undone = act(game, 'undo');
  assert.deepEqual(drawn(undone), drawn(game).slice(0, 2));
  assert.deepEqual(drawn(act(undone, 'draw')), drawn(game));
});

test('undo with no numbers drawn changes nothing', () => {
  const game = startedGame();
  assert.equal(act(game, 'undo'), game);
});

test('restart clears the numbers, reshuffles and stays started', () => {
  const game = startedGame(10);
  const restarted = act(game, 'restart');
  assert.deepEqual(drawn(restarted), []);
  assert.equal(restarted.started, true);
  assert.notDeepEqual(restarted.deck, game.deck);
  assert.ok(restarted.revision > game.revision);
});

test('the board can be hidden and shown without changing the draw', () => {
  const game = startedGame(3);
  const hidden = act(game, 'hideBoard');
  assert.equal(publicView(hidden).boardVisible, false);
  assert.deepEqual(drawn(hidden), drawn(game));
  assert.equal(act(hidden, 'hideBoard'), hidden);
  assert.equal(publicView(act(hidden, 'showBoard')).boardVisible, true);
});

test('the voice can be turned off and on', () => {
  const game = startedGame();
  assert.equal(publicView(game).muted, false);
  const muted = act(game, 'mute');
  assert.equal(publicView(muted).muted, true);
  assert.equal(act(muted, 'mute'), muted);
  assert.equal(publicView(act(muted, 'unmute')).muted, false);
});
