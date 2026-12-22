const GAME = '/api/game';
const HOST = '/api/host';
const TIMEOUT_MS = 8000;

export class ApiError extends Error {
  constructor(status) {
    super(`Game API responded with ${status}`);
    this.status = status;
  }
}

/** @typedef {{ id: string, key: string }} Session */

/**
 * What the server tells the pages about a game.
 *
 * @typedef {object} PublicGame
 * @property {number[]} drawn In draw order, oldest first.
 * @property {boolean} started
 * @property {boolean} boardVisible
 * @property {boolean} muted
 * @property {number} revision Goes up with every change.
 */

async function request(method, path, { id, key } = {}, body) {
  const url = id ? `${path}?id=${encodeURIComponent(id)}` : path;
  const response = await fetch(url, {
    method,
    cache: 'no-store',
    headers: key ? { 'X-Game-Key': key } : {},
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}

/** @returns {Promise<{ id: string, key: string, game: PublicGame }>} */
export function createGame() {
  return request('POST', GAME);
}

/**
 * Deletes a game, which disconnects its phone.
 * @param {Session} session
 */
export function deleteGame(session) {
  return request('DELETE', GAME, session);
}

/** @returns {Promise<{ game: PublicGame, canControl: boolean }>} */
export function fetchGame(session) {
  return request('GET', GAME, session);
}

/**
 * Makes this phone the host. Fails with status 409 if there already is one.
 * @param {Session} session
 */
export async function joinGame(session) {
  const { game } = await request('PUT', HOST, session);
  return game;
}

/**
 * Removes the host phone, so another one can join.
 * @param {Session} session
 */
export async function releaseHost(session) {
  const { game } = await request('DELETE', HOST, session);
  return game;
}

/**
 * @param {Session} session
 * @param {'start' | 'draw' | 'undo' | 'restart' | 'showBoard' | 'hideBoard' | 'mute' | 'unmute'} action
 * @param {number} revision Revision of the game on screen.
 */
export async function sendAction(session, action, revision) {
  const { game } = await request('PATCH', GAME, session, { action, revision });
  return game;
}
