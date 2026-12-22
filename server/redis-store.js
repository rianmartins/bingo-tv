const EXPIRES_IN_SECONDS = 7 * 24 * 60 * 60;

// Redis runs a script as one step, so two requests can't both pass the check.
const UPDATE_IF_UNCHANGED = `
local current = redis.call('GET', KEYS[1])
if not current then return 0 end
if cjson.decode(current).game.revision ~= tonumber(ARGV[2]) then return 0 end
redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[3])
return 1
`;

// The version changes when the saved format does, so old games are ignored.
const keyFor = (id) => `bingo:v2:game:${id}`;

/**
 * Keeps games in Upstash Redis, through its HTTP API. A game is deleted a week
 * after its last change.
 *
 * @param {{ url: string, token: string }} credentials
 */
export function createRedisStore({ url, token }) {
  async function run(...command) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(command),
    });
    const { result, error } = await response.json();
    if (error || !response.ok) throw new Error(`Redis error: ${error ?? response.status}`);
    return result;
  }

  return {
    async get(id) {
      return JSON.parse(await run('GET', keyFor(id)));
    },

    async save(id, record) {
      await run('SET', keyFor(id), JSON.stringify(record), 'EX', EXPIRES_IN_SECONDS);
    },

    async update(id, record, expectedRevision) {
      const args = [JSON.stringify(record), expectedRevision, EXPIRES_IN_SECONDS];
      return (await run('EVAL', UPDATE_IF_UNCHANGED, 1, keyFor(id), ...args)) === 1;
    },

    async delete(id) {
      await run('DEL', keyFor(id));
    },
  };
}
