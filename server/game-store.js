import { createMemoryStore } from './memory-store.js';
import { createRedisStore } from './redis-store.js';

/**
 * @typedef {import('./game-access.js').GameRecord} GameRecord
 *
 * @typedef {object} GameStore
 * @property {(id: string) => Promise<GameRecord | null>} get
 * @property {(id: string, record: GameRecord) => Promise<void>} save
 * @property {(id: string, record: GameRecord, expectedRevision: number) => Promise<boolean>} update
 *   Saves only if the stored game is still at `expectedRevision`, and returns
 *   whether it did.
 * @property {(id: string) => Promise<void>} delete
 */

/** @returns {GameStore} */
function createStore() {
  // Set by the Upstash integration on Vercel.
  const { KV_REST_API_URL: url, KV_REST_API_TOKEN: token, VERCEL } = process.env;
  if (url && token) return createRedisStore({ url, token });
  // Memory isn't shared between requests on Vercel, so games would disappear.
  if (VERCEL) throw new Error('KV_REST_API_URL and KV_REST_API_TOKEN are not set');
  return createMemoryStore();
}

let store;

/** Created on first use, so a missing setting becomes an API error. */
export function getStore() {
  store ??= createStore();
  return store;
}
