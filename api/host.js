import { addHost, isTv, removeHost } from '../server/game-access.js';
import { changeRecord } from '../server/game-records.js';
import { publicView } from '../server/game-rules.js';
import { HttpError, gameId, gameKey, handle, json } from '../server/http.js';

const KEY_FORMAT = /^[\w-]{32,64}$/;

/**
 * PUT /api/host?id= makes the caller's phone the host, if there is none.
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

/** DELETE /api/host?id= removes the host phone. Only the TV page can do it. */
export const DELETE = handle(async (request) => {
  const { game } = await changeRecord(gameId(request), (record) => {
    if (!isTv(record, gameKey(request))) throw new HttpError(403, 'Only the TV can do this');
    return removeHost(record);
  });
  return json({ game: publicView(game) });
});
