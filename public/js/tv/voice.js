import { formatNumber } from '../shared/numbers.js';

let audio = null;
/** Whether the prepared number still has to be said. */
let isWaiting = false;

/** Stops the voice, so it never talks over the next number. */
export function stopVoice() {
  audio?.pause();
  audio = null;
  isWaiting = false;
}

/** Loads the audio of a number before it is needed, so it plays without delay. */
export function prepareVoice(number) {
  stopVoice();
  audio = new Audio(`/audio/${formatNumber(number)}.m4a`);
  audio.preload = 'auto';
  isWaiting = true;
}

/** Says the letter and number that were prepared. Each one is said only once. */
export function playVoice() {
  if (!isWaiting) return;
  isWaiting = false;
  audio.play().catch((error) => {
    // Stopping the voice while it loads also ends up here.
    if (error.name !== 'AbortError') console.error(error);
  });
}

/** Chrome only plays sound after a click or key press on the page. */
export function isSoundBlocked() {
  return !navigator.userActivation.hasBeenActive;
}
