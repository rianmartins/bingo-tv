import assert from 'node:assert/strict';
import test from 'node:test';
import { GET, PATCH, POST } from '../api/game.js';

const URL_BASE = 'http://localhost/api/game';

async function call(handler, { query = '', body } = {}) {
  const init = body === undefined ? {} : { method: 'PATCH', body: JSON.stringify(body) };
  const response = await handler(new Request(URL_BASE + query, init));
  return { status: response.status, body: await response.json() };
}

async function newGame() {
  const { body } = await call(POST);
  const { id, key } = body;
  const act = (action, revision) => call(PATCH, { body: { id, key, action, revision } });
  await act('start', 0);
  return { id, key, act };
}

test('a saved game can be read again', async () => {
  const { id, act } = await newGame();
  const { body: afterDraw } = await act('draw', 1);
  const { body: read } = await call(GET, { query: `?id=${id}` });
  assert.equal(read.game.drawn.length, 1);
  assert.deepEqual(read, afterDraw);
});

test('simultaneous presses draw one number', async () => {
  const { act } = await newGame();
  const results = await Promise.all([act('draw', 1), act('draw', 1), act('draw', 1)]);
  for (const { status, body } of results) {
    assert.equal(status, 200);
    assert.equal(body.game.drawn.length, 1);
  }
});

test('only the key holder can control the game', async () => {
  const { id } = await newGame();
  const { status } = await call(PATCH, {
    body: { id, key: 'wrong', action: 'draw', revision: 1 },
  });
  assert.equal(status, 403);
});

test('responses never reveal the key or the numbers still to come', async () => {
  const { id } = await newGame();
  const { body } = await call(GET, { query: `?id=${id}` });
  assert.deepEqual(Object.keys(body), ['game']);
  assert.deepEqual(Object.keys(body.game).sort(), ['drawn', 'revision', 'started']);
});

test('invalid requests are rejected', async () => {
  const { id, key } = await newGame();
  assert.equal((await call(GET, { query: '?id=missing' })).status, 404);
  assert.equal((await call(GET)).status, 404);
  assert.equal((await call(PATCH, { body: null })).status, 400);
  const unknown = { id, key, action: 'toString', revision: 1 };
  assert.equal((await call(PATCH, { body: unknown })).status, 400);
});
