const STORAGE_KEY = 'bingo-tv-session';

/** Remembers which game this TV is showing, so a refresh doesn't lose it. */
export function loadSession() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

export function saveSession({ id, key }) {
  const session = { id, key };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  return session;
}
