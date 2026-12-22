export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

/** Turns errors into JSON responses without exposing unexpected ones. */
export function handle(handler) {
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

export const gameId = (request) => new URL(request.url, 'http://localhost').searchParams.get('id');

/** Keys travel in a header, because URLs can end up in logs. */
export const gameKey = (request) => request.headers.get('x-game-key');

export async function readBody(request) {
  const body = await request.json().catch(() => null);
  if (body === null || typeof body !== 'object') throw new HttpError(400, 'Invalid JSON body');
  return body;
}
