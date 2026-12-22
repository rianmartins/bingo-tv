import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { createMemoryStore } from '../server/memory-store.js';
import { createRedisStore } from '../server/redis-store.js';

const TOKEN = 'test-token';
const record = (revision, drawnCount = 0) => ({
  key: 'key',
  game: { deck: [3, 1, 2], drawnCount, started: true, revision },
});

/** Answers the commands the store uses, like Upstash's HTTP API. */
async function startFakeUpstash(t) {
  const values = new Map();
  const commands = {
    GET: (key) => values.get(key) ?? null,
    SET: (key, value) => {
      values.set(key, value);
      return 'OK';
    },
    DEL: (key) => Number(values.delete(key)),
    EVAL: (_script, _keyCount, key, value, revision) => {
      if (!values.has(key) || JSON.parse(values.get(key)).game.revision !== revision) return 0;
      values.set(key, value);
      return 1;
    },
  };
  const server = createServer(async (req, res) => {
    if (req.headers.authorization !== `Bearer ${TOKEN}`) {
      res.writeHead(401).end(JSON.stringify({ error: 'WRONGPASS' }));
      return;
    }
    const [name, ...args] = JSON.parse(Buffer.concat(await Array.fromAsync(req)));
    res.end(JSON.stringify({ result: commands[name](...args) }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}`;
}

const stores = {
  memory: () => createMemoryStore(),
  redis: async (t) => createRedisStore({ url: await startFakeUpstash(t), token: TOKEN }),
};

for (const [name, createStore] of Object.entries(stores)) {
  test(`${name} store: returns what was saved, or null`, async (t) => {
    const store = await createStore(t);
    assert.equal(await store.get('a'), null);
    await store.save('a', record(0));
    assert.deepEqual(await store.get('a'), record(0));
  });

  test(`${name} store: only the first of two conflicting updates is saved`, async (t) => {
    const store = await createStore(t);
    await store.save('a', record(4));
    const results = await Promise.all([
      store.update('a', record(5, 1), 4),
      store.update('a', record(5, 2), 4),
    ]);
    assert.deepEqual(results.sort(), [false, true]);
  });

  test(`${name} store: a missing game cannot be updated`, async (t) => {
    const store = await createStore(t);
    assert.equal(await store.update('missing', record(1), 0), false);
    assert.equal(await store.get('missing'), null);
  });

  test(`${name} store: a deleted game is gone`, async (t) => {
    const store = await createStore(t);
    await store.save('a', record(0));
    await store.delete('a');
    assert.equal(await store.get('a'), null);
  });
}

test('redis store: reports a rejected request', async (t) => {
  const store = createRedisStore({ url: await startFakeUpstash(t), token: 'wrong' });
  await assert.rejects(store.get('a'), /WRONGPASS/);
});
