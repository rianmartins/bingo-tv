import { randomUUID } from 'node:crypto';
import { canControl, createRecord, isTv } from '../server/game-access.js';
import { findRecord, saveIfUnchanged } from '../server/game-records.js';
import { applyAction, isAction, publicView } from '../server/game-rules.js';
import { getStore } from '../server/game-store.js';
import { HttpError, gameId, gameKey, handle, json, readBody } from '../server/http.js';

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

  const saved = await saveIfUnchanged(id, { ...record, game }, record);
  // Someone else changed the game first: return their result instead of acting twice.
  const current = saved ? game : (await findRecord(id)).game;
  return json({ game: publicView(current) });
});

/** DELETE /api/game?id= deletes a game. Only the TV page can do it. */
export const DELETE = handle(async (request) => {
  const id = gameId(request);
  const record = await findRecord(id);
  if (!isTv(record, gameKey(request))) throw new HttpError(403, 'Only the TV can do this');
  await getStore().delete(id);
  return json({ deleted: true });
});
