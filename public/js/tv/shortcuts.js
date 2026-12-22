/**
 * Runs an action when its key is pressed.
 * @param {Record<string, () => void>} shortcuts Actions by key, in lowercase so
 *   they also work with Shift or Caps Lock.
 */
export function listenToShortcuts(shortcuts) {
  document.addEventListener('keydown', (event) => {
    // Holding a key down must not keep drawing numbers.
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    const shortcut = shortcuts[event.key.toLowerCase()];
    if (!shortcut) return;
    event.preventDefault();
    shortcut();
  });
}
