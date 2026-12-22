import { randomInt } from 'node:crypto';
import { TOTAL_NUMBERS } from '../public/js/shared/numbers.js';

/**
 * A game is a shuffled deck and how many of its numbers have been drawn.
 * `revision` goes up with every change, which lets the server recognize
 * requests based on an outdated screen.
 *
 * @typedef {{ deck: number[], drawnCount: number, started: boolean, revision: number }} Game
 */

/** Fisher-Yates shuffle with a cryptographic random source. */
function shuffledDeck() {
  const deck = Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** @returns {Game} */
export function createGame() {
  return { deck: shuffledDeck(), drawnCount: 0, started: false, revision: 0 };
}

const actions = {
  start: (game) => (game.started ? game : { ...game, started: true }),
  draw: (game) =>
    game.started && game.drawnCount < game.deck.length
      ? { ...game, drawnCount: game.drawnCount + 1 }
      : game,
  undo: (game) => (game.drawnCount > 0 ? { ...game, drawnCount: game.drawnCount - 1 } : game),
  restart: (game) => ({ ...game, deck: shuffledDeck(), drawnCount: 0 }),
};

export const isAction = (name) => Object.hasOwn(actions, name);

/**
 * Returns the game after an action, or the same object if nothing changed.
 * An outdated revision changes nothing, so a double press counts once.
 *
 * @param {Game} game
 * @param {string} action
 * @param {number} revision Revision the player was looking at.
 * @returns {Game}
 */
export function applyAction(game, action, revision) {
  if (revision !== game.revision) return game;
  const next = actions[action](game);
  return next === game ? game : { ...next, revision: game.revision + 1 };
}

/** What the screens may see. The numbers still to be drawn stay on the server. */
export function publicView({ deck, drawnCount, started, revision }) {
  return { drawn: deck.slice(0, drawnCount), started, revision };
}
