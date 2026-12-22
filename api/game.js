import { randomUUID } from 'node:crypto';
import { addHost, canControl, createRecord, removeHost } from '../server/game-access.js';
import { applyAction, isAction, publicView } from '../server/game-rules.js';
import { getStore } from '../server/game-store.js';

const KEY_FORMAT = /^[\w-]{32,64}$/;
const MAX_ATTEMPTS = 5;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

/** Turns errors into JSON responses without exposing unexpected ones. */
function handle(handler) {
  return async (request) => {
    try {
      return await handler(request);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: 'Internal error' }, 500);
    }
  };
}

const gameId = (request) => new URL(request.url, 'http://localhost').searchParams.get('id');

/** Keys travel in a header, because URLs can end up in logs. */
const gameKey = (request) => request.headers.get('x-game-key');

async function readBody(request) {
  const body = await request.json().catch(() => null);
  if (body === null || typeof body !== 'object') throw new HttpError(400, 'Invalid JSON body');
  return body;
}

async function findRecord(id) {
  const record = id ? await getStore().get(id) : null;
  if (!record) throw new HttpError(404, 'Game not found');
  return record;
}

/** Saves a changed record, unless someone else changed the game first. */
function save(id, changed, previous) {
  return getStore().update(id, changed, previous.game.revision);
}

/**
 * Applies a change to the latest record, trying again if the game changed
 * meanwhile. Returning the same record means there is nothing to save.
 */
async function changeRecord(id, change) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const record = await findRecord(id);
    const changed = change(record);
    if (changed === record || (await save(id, changed, record))) return changed;
  }
  throw new HttpError(503, 'The game is changing too fast, try again');
}

/** GET /api/game?id= returns the game, and whether the caller controls it. */
export const GET = handle(async (request) => {
  const record = await findRecord(gameId(request));
  return json({
    game: publicView(record.game),
    canControl: canControl(record, gameKey(request)),
  });
});

/** POST /api/game creates a game. The key is needed to control it. */
export const POST = handle(async () => {
  const id = randomUUID();
  const record = createRecord();
  await getStore().save(id, record);
  return json({ id, key: record.key, game: publicView(record.game) }, 201);
});

/**
 * PUT /api/game?id= makes the caller's phone the host, if there is none.
 * The phone creates its own key, so it can safely repeat a request whose
 * response was lost.
 */
export const PUT = handle(async (request) => {
  const key = gameKey(request);
  if (!KEY_FORMAT.test(key ?? '')) throw new HttpError(400, 'Invalid key');

  const { game } = await changeRecord(gameId(request), (record) => {
    if (record.hostKey === key) return record;
    if (record.hostKey) throw new HttpError(409, 'Another phone controls this game');
    return addHost(record, key);
  });
  return json({ game: publicView(game) });
});

/** PATCH /api/game?id= { action, revision } changes a game. */
export const PATCH = handle(async (request) => {
  const id = gameId(request);
  const { action, revision } = await readBody(request);
  if (!isAction(action)) throw new HttpError(400, 'Unknown action');

  const record = await findRecord(id);
  if (!canControl(record, gameKey(request))) {
    throw new HttpError(403, 'Not allowed to control this game');
  }

  const game = applyAction(record.game, action, revision);
  if (game === record.game) return json({ game: publicView(game) });

  const saved = await save(id, { ...record, game }, record);
  // Someone else changed the game first: return their result instead of acting twice.
  const current = saved ? game : (await findRecord(id)).game;
  return json({ game: publicView(current) });
});

/** DELETE /api/game?id= removes the host phone. Only the TV page can do it. */
export const DELETE = handle(async (request) => {
  const { game } = await changeRecord(gameId(request), (record) => {
    if (gameKey(request) !== record.key) throw new HttpError(403, 'Only the TV can do this');
    return removeHost(record);
  });
  return json({ game: publicView(game) });
});
