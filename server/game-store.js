/**
 * Keeps games in memory, for local use.
 * Ticket 5 adds the Redis storage used on Vercel, where memory isn't shared
 * between requests.
 */
const records = new Map();

function assertAvailable() {
  if (process.env.VERCEL) throw new Error('The game database is not connected yet');
}

export async function getRecord(id) {
  assertAvailable();
  return structuredClone(records.get(id) ?? null);
}

export async function saveRecord(id, record) {
  assertAvailable();
  records.set(id, structuredClone(record));
}

/**
 * Saves the record only if the stored game is still at `expectedRevision`.
 * @returns {Promise<boolean>} Whether it was saved.
 */
export async function updateRecord(id, record, expectedRevision) {
  assertAvailable();
  if (records.get(id)?.game.revision !== expectedRevision) return false;
  records.set(id, structuredClone(record));
  return true;
}
