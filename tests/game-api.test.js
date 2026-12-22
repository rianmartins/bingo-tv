import assert from 'node:assert/strict';
import test from 'node:test';
import * as gameApi from '../api/game.js';
import * as hostApi from '../api/host.js';

const PHONE = 'a'.repeat(32);
const OTHER_PHONE = 'b'.repeat(32);

async function call(method, { api = gameApi, id, key, body } = {}) {
  const url = new URL('http://localhost/api');
  if (id) url.searchParams.set('id', id);
  const response = await api[method](
    new Request(url, {
      method,
      headers: key ? { 'X-Game-Key': key } : {},
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  return { status: response.status, body: await response.json() };
}

/** Creates a game with helpers that act as any of its devices. */
async function newGame() {
  const { body } = await call('POST');
  const { id, key: tv } = body;
  return {
    id,
    tv,
    read: (key) => call('GET', { id, key }),
    join: (key) => call('PUT', { api: hostApi, id, key }),
    release: (key) => call('DELETE', { api: hostApi, id, key }),
    remove: (key) => call('DELETE', { id, key }),
    act: (key, action, revision) => call('PATCH', { id, key, body: { action, revision } }),
  };
}

test('a saved game can be read again', async () => {
  const { tv, act, read } = await newGame();
  await act(tv, 'start', 0);
  const { body: afterDraw } = await act(tv, 'draw', 1);
  const { body } = await read(tv);
  assert.equal(body.game.drawn.length, 1);
  assert.deepEqual(body.game, afterDraw.game);
});

test('simultaneous presses draw one number', async () => {
  const { tv, act } = await newGame();
  await act(tv, 'start', 0);
  const results = await Promise.all([1, 1, 1].map((revision) => act(tv, 'draw', revision)));
  for (const { status, body } of results) {
    assert.equal(status, 200);
    assert.equal(body.game.drawn.length, 1);
  }
});

test('the first phone starts the game and controls it', async () => {
  const { join, act, read } = await newGame();
  const { status, body } = await join(PHONE);
  assert.equal(status, 200);
  assert.equal(body.game.started, true);
  assert.equal((await act(PHONE, 'draw', body.game.revision)).body.game.drawn.length, 1);
  assert.equal((await read(PHONE)).body.canControl, true);
});

test('a second phone is refused', async () => {
  const { join, act, read } = await newGame();
  await join(PHONE);
  assert.equal((await join(OTHER_PHONE)).status, 409);
  assert.equal((await act(OTHER_PHONE, 'draw', 1)).status, 403);
  assert.equal((await read(OTHER_PHONE)).body.canControl, false);
});

test('only one of two phones joining together becomes the host', async () => {
  const { join } = await newGame();
  const results = await Promise.all([join(PHONE), join(OTHER_PHONE)]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [200, 409]);
});

test('the host can join again without changing the game', async () => {
  const { join } = await newGame();
  const first = await join(PHONE);
  assert.deepEqual(await join(PHONE), first);
});

test('the TV can release the phone, keeping the drawn numbers', async () => {
  const { tv, join, act, read, release } = await newGame();
  await join(PHONE);
  const { body: before } = await act(PHONE, 'draw', 1);

  const { body: released } = await release(tv);
  assert.equal(released.game.started, false);
  assert.equal((await read(PHONE)).body.canControl, false);
  assert.equal((await act(PHONE, 'draw', released.game.revision)).status, 403);

  const { body: joined } = await join(OTHER_PHONE);
  assert.deepEqual(joined.game.drawn, before.game.drawn);
});

test('a phone cannot release the host', async () => {
  const { join, release } = await newGame();
  await join(PHONE);
  assert.equal((await release(PHONE)).status, 403);
  assert.equal((await release(OTHER_PHONE)).status, 403);
});

test('only the TV can delete a game, which disconnects the phone', async () => {
  const { tv, join, read, remove } = await newGame();
  await join(PHONE);
  assert.equal((await remove(PHONE)).status, 403);
  assert.equal((await remove(tv)).status, 200);
  assert.equal((await read(PHONE)).status, 404);
  assert.equal((await join(PHONE)).status, 404);
});

test('responses never reveal the keys or the numbers still to come', async () => {
  const { join, read } = await newGame();
  await join(PHONE);
  const { body } = await read();
  assert.deepEqual(Object.keys(body).sort(), ['canControl', 'game']);
  assert.deepEqual(Object.keys(body.game).sort(), [
    'boardVisible',
    'drawn',
    'muted',
    'revision',
    'started',
  ]);
});

test('invalid requests are rejected', async () => {
  const { id, tv, join, act } = await newGame();
  assert.equal((await call('GET', { id: 'missing' })).status, 404);
  assert.equal((await call('GET')).status, 404);
  assert.equal((await call('PUT', { api: hostApi, id: 'missing', key: PHONE })).status, 404);
  assert.equal((await join('short')).status, 400);
  assert.equal((await call('PATCH', { id, key: tv, body: null })).status, 400);
  assert.equal((await act(tv, 'toString', 0)).status, 400);
  assert.equal((await act(undefined, 'start', 0)).status, 403);
});
