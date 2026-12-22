import { randomUUID } from 'node:crypto';
import { createGame } from './game-rules.js';

/**
 * A stored game and who may control it: the TV page that created it and the
 * host phone, if one has joined.
 *
 * @typedef {object} GameRecord
 * @property {string} key Key of the TV page.
 * @property {string | null} hostKey Key of the host phone.
 * @property {import('./game-rules.js').Game} game
 */

/** @returns {GameRecord} */
export function createRecord() {
  return { key: randomUUID(), hostKey: null, game: createGame() };
}

/** @param {GameRecord} record */
export function isTv(record, key) {
  return key === record.key;
}

/** @param {GameRecord} record */
export function canControl(record, key) {
  return Boolean(key) && (isTv(record, key) || key === record.hostKey);
}

/** Gives control to a phone and starts the game. */
export function addHost(record, hostKey) {
  const game = { ...record.game, started: true, revision: record.game.revision + 1 };
  return { ...record, hostKey, game };
}

/** Removes the host phone and shows the QR code again. The drawn numbers are kept. */
export function removeHost(record) {
  const game = { ...record.game, started: false, revision: record.game.revision + 1 };
  return { ...record, hostKey: null, game };
}
