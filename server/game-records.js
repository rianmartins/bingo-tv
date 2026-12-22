import { getStore } from './game-store.js';
import { HttpError } from './http.js';

const MAX_ATTEMPTS = 5;

export async function findRecord(id) {
  const record = id ? await getStore().get(id) : null;
  if (!record) throw new HttpError(404, 'Game not found');
  return record;
}

/** Saves a changed record, unless someone else changed the game first. Returns whether it was saved. */
export function saveIfUnchanged(id, changed, previous) {
  return getStore().update(id, changed, previous.game.revision);
}

/**
 * Applies a change to the latest record, trying again if the game changed
 * meanwhile. Returning the same record means there is nothing to save.
 */
export async function changeRecord(id, change) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const record = await findRecord(id);
    const changed = change(record);
    if (changed === record || (await saveIfUnchanged(id, changed, record))) return changed;
  }
  throw new HttpError(503, 'The game is changing too fast, try again');
}
