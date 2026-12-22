const ENDPOINT = '/api/game';

export class ApiError extends Error {
  constructor(status) {
    super(`Game API responded with ${status}`);
    this.status = status;
  }
}

async function request(url, options) {
  const response = await fetch(url, { cache: 'no-store', ...options });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}

/** @returns {Promise<{ id: string, key: string, game: object }>} */
export function createGame() {
  return request(ENDPOINT, { method: 'POST' });
}

export async function fetchGame({ id }) {
  const { game } = await request(`${ENDPOINT}?id=${encodeURIComponent(id)}`);
  return game;
}

/** @param {'start' | 'draw' | 'undo' | 'restart'} action */
export async function sendAction({ id, key }, action, revision) {
  const body = JSON.stringify({ id, key, action, revision });
  const { game } = await request(ENDPOINT, { method: 'PATCH', body });
  return game;
}
