/** Keeps games in memory, for local use. They are lost when the server stops. */
export function createMemoryStore() {
  const records = new Map();

  return {
    async get(id) {
      return structuredClone(records.get(id) ?? null);
    },

    async save(id, record) {
      records.set(id, structuredClone(record));
    },

    async update(id, record, expectedRevision) {
      if (records.get(id)?.game.revision !== expectedRevision) return false;
      records.set(id, structuredClone(record));
      return true;
    },

    async delete(id) {
      records.delete(id);
    },
  };
}
