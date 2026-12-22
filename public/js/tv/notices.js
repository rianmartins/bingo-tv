import { renderNotice } from './render.js';
import { isSoundBlocked } from './voice.js';

const CONFIRM_MS = 5000;

let isOffline = false;
let isVoiceOn = false;
/** Action waiting for its key to be pressed again. */
let pending = null;

/** Only one notice fits on the screen, so the most important one is shown. */
function update() {
  if (isOffline) renderNotice('Sem conexão. Tentando reconectar…');
  else if (pending) renderNotice(pending.message);
  else if (isVoiceOn && isSoundBlocked()) renderNotice('Clique na tela para ativar a voz');
  else renderNotice('');
}

/** @param {boolean} value */
export function setOffline(value) {
  isOffline = value;
  update();
}

/** @param {boolean} value Whether the game uses the voice, which needs sound to be allowed. */
export function setVoiceOn(value) {
  isVoiceOn = value;
  update();
}

function clearPending() {
  clearTimeout(pending?.timer);
  pending = null;
  update();
}

/** Runs an action only when it is asked for twice, to avoid accidents. */
export function confirmTwice(message, action) {
  const isConfirmed = pending?.message === message;
  clearPending();
  if (isConfirmed) {
    action();
    return;
  }
  pending = { message, timer: setTimeout(clearPending, CONFIRM_MS) };
  update();
}

// Any click or key allows sound, so the notice about it can go away.
for (const type of ['click', 'keydown']) document.addEventListener(type, update);
