const STORAGE_KEY = 'bingo-phone-key';

/** Random key that identifies this phone. It stays the same after a refresh. */
function phoneKey() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return saved;
  const key = crypto.randomUUID();
  localStorage.setItem(STORAGE_KEY, key);
  return key;
}

/** The game comes from the scanned address, after the #. */
export function loadSession() {
  const id = location.hash.slice(1);
  return id ? { id, key: phoneKey() } : null;
}
