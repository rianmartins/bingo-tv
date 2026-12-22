import { randomInt } from 'node:crypto';
import { ALL_NUMBERS } from '../public/js/shared/numbers.js';

/**
 * A game is a shuffled deck and how many of its numbers have been drawn.
 * `revision` goes up with every change, which lets the server recognize
 * requests based on an outdated screen. While `started` is false, the TV shows
 * the QR code and no numbers can be drawn.
 *
 * @typedef {object} Game
 * @property {number[]} deck
 * @property {number} drawnCount
 * @property {boolean} started
 * @property {boolean} boardVisible Whether the TV shows the 01-99 board.
 * @property {boolean} [muted] Whether the voice on the TV is off. Missing in games
 *   saved before the voice existed.
 * @property {number} revision
 */

/** Fisher-Yates shuffle with a cryptographic random source. */
function shuffledDeck() {
  const deck = [...ALL_NUMBERS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** @returns {Game} */
export function createGame() {
  return {
    deck: shuffledDeck(),
    drawnCount: 0,
    started: false,
    boardVisible: true,
    muted: false,
    revision: 0,
  };
}

const actions = {
  start: (game) => (game.started ? game : { ...game, started: true }),
  draw: (game) =>
    game.started && game.drawnCount < game.deck.length
      ? { ...game, drawnCount: game.drawnCount + 1 }
      : game,
  undo: (game) =>
    game.started && game.drawnCount > 0 ? { ...game, drawnCount: game.drawnCount - 1 } : game,
  restart: (game) =>
    game.started ? { ...game, deck: shuffledDeck(), drawnCount: 0 } : game,
  showBoard: (game) => (game.boardVisible ? game : { ...game, boardVisible: true }),
  hideBoard: (game) => (game.boardVisible ? { ...game, boardVisible: false } : game),
  mute: (game) => (game.muted ? game : { ...game, muted: true }),
  unmute: (game) => (game.muted ? { ...game, muted: false } : game),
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
export function publicView({ deck, drawnCount, started, boardVisible, muted = false, revision }) {
  return { drawn: deck.slice(0, drawnCount), started, boardVisible, muted, revision };
}
