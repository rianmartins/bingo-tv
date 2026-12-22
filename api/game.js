import { randomUUID } from 'node:crypto';
import { applyAction, createGame, isAction, publicView } from '../server/game-rules.js';
import { getRecord, saveRecord, updateRecord } from '../server/game-store.js';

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

async function readBody(request) {
  const body = await request.json().catch(() => null);
  if (body === null || typeof body !== 'object') throw new HttpError(400, 'Invalid JSON body');
  return body;
}

async function findRecord(id) {
  const record = typeof id === 'string' ? await getRecord(id) : null;
  if (!record) throw new HttpError(404, 'Game not found');
  return record;
}

/** GET /api/game?id=... returns the current game. */
export const GET = handle(async (request) => {
  const { searchParams } = new URL(request.url, 'http://localhost');
  const { game } = await findRecord(searchParams.get('id'));
  return json({ game: publicView(game) });
});

/** POST /api/game creates a game. The key is needed to control it. */
export const POST = handle(async () => {
  const [id, key] = [randomUUID(), randomUUID()];
  const game = createGame();
  await saveRecord(id, { key, game });
  return json({ id, key, game: publicView(game) }, 201);
});

/** PATCH /api/game { id, key, action, revision } changes a game. */
export const PATCH = handle(async (request) => {
  const { id, key, action, revision } = await readBody(request);
  if (!isAction(action)) throw new HttpError(400, 'Unknown action');

  const record = await findRecord(id);
  if (key !== record.key) throw new HttpError(403, 'Not allowed to control this game');

  const game = applyAction(record.game, action, revision);
  if (game === record.game) return json({ game: publicView(game) });

  const saved = await updateRecord(id, { ...record, game }, record.game.revision);
  // Someone else changed the game first: return their result instead of acting twice.
  const current = saved ? game : (await findRecord(id)).game;
  return json({ game: publicView(current) });
});
