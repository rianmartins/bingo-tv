import {
  ApiError,
  createGame,
  deleteGame,
  fetchGame,
  releaseHost,
  sendAction,
} from '../shared/game-api.js';
import { isNewDraw } from '../shared/game-changes.js';
import { animateDraw, shouldAnimate } from './draw-animation.js';
import { renderQrCode } from './qr-code.js';
import { render, renderNotice, renderReveal } from './render.js';
import { loadSession, saveSession } from './session.js';
import { isSoundBlocked, playVoice, prepareVoice, stopVoice } from './voice.js';

const POLL_INTERVAL_MS = 1000;
const CONFIRM_MS = 5000;

let session = loadSession();
let game = null;
let isSending = false;
let isOffline = false;
/** Action waiting for its key to be pressed again. */
let pending = null;
let stopAnimation = null;

function updateNotice() {
  if (isOffline) renderNotice('Sem conexão. Tentando reconectar…');
  else if (pending) renderNotice(pending.message);
  else if (game && !game.muted && isSoundBlocked()) {
    renderNotice('Clique na tela para ativar a voz');
  } else renderNotice('');
}

function showGame(next) {
  // A slow response can arrive after a newer one.
  if (game && next.revision < game.revision) return;
  if (next.revision === game?.revision) return;
  const previous = game;
  game = next;

  stopAnimation?.();
  stopAnimation = null;
  updateNotice();
  // Other changes, such as hiding the board, don't interrupt the voice.
  if (next.muted || next.drawn.length !== previous?.drawn.length) stopVoice();
  const isSpoken = isNewDraw(previous, next) && !next.muted;
  if (isSpoken) prepareVoice(next.drawn.at(-1));

  if (!shouldAnimate(previous, next)) {
    render(next);
    if (isSpoken) playVoice();
    return;
  }
  // The rest of the screen keeps the previous state until the number is revealed.
  render(previous);
  stopAnimation = animateDraw(next.drawn, () => {
    stopAnimation = null;
    renderReveal(next);
    if (isSpoken) playVoice();
  });
}

function setOffline(value) {
  isOffline = value;
  updateNotice();
}

async function startNewSession() {
  const created = await createGame();
  session = saveSession(created);
  renderQrCode(session.id);
  game = null;
  showGame(created.game);
}

async function loadGame() {
  if (!session) return startNewSession();
  const requested = session;
  // A reset may replace the game while its request is on the way.
  const isCurrent = () => requested === session;
  try {
    const response = await fetchGame(requested);
    if (isCurrent()) showGame(response.game);
  } catch (error) {
    if (!isCurrent()) return;
    const isMissing = error instanceof ApiError && error.status === 404;
    if (!isMissing) throw error;
    await startNewSession();
  }
}

async function poll() {
  try {
    await loadGame();
    setOffline(false);
  } catch (error) {
    console.error(error);
    setOffline(true);
  }
  setTimeout(poll, POLL_INTERVAL_MS);
}

/** Makes one change at a time. */
async function send(change) {
  if (!game || isSending) return;
  isSending = true;
  try {
    await change();
  } catch (error) {
    console.error(error);
    // A missing game is replaced by the next poll.
    if (!(error instanceof ApiError)) setOffline(true);
  } finally {
    isSending = false;
  }
}

const act = (action) =>
  send(async () => showGame(await sendAction(session, action, game.revision)));

function startOrDraw() {
  // Wait for the number on screen to be revealed before drawing another.
  if (stopAnimation) return;
  act(game?.started ? 'draw' : 'start');
}

function clearPending() {
  clearTimeout(pending?.timer);
  pending = null;
  updateNotice();
}

/** Runs an action only when its key is pressed twice, to avoid accidents. */
function confirmTwice(message, action) {
  const isConfirmed = pending?.message === message;
  clearPending();
  if (isConfirmed) {
    action();
    return;
  }
  pending = { message, timer: setTimeout(clearPending, CONFIRM_MS) };
  updateNotice();
}

function restart() {
  if (!game?.started) return;
  confirmTwice('Pressione N de novo para começar um novo jogo', () => act('restart'));
}

function changePhone() {
  if (!game?.started) return;
  confirmTwice('Pressione C de novo para conectar outro celular', () =>
    send(async () => showGame(await releaseHost(session))),
  );
}

/** Starts over with a new game and QR code. Phones that used the old one lose control. */
function reset() {
  confirmTwice('Pressione R de novo para recomeçar do zero', () =>
    send(async () => {
      const previous = session;
      await startNewSession();
      await deleteGame(previous);
    }),
  );
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}

// Keys are lowercase so shortcuts also work with Shift or Caps Lock.
const shortcuts = {
  ' ': startOrDraw,
  backspace: () => act('undo'),
  n: restart,
  c: changePhone,
  r: reset,
  f: toggleFullscreen,
};

document.addEventListener('keydown', (event) => {
  // Holding a key down must not keep drawing numbers.
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  const shortcut = shortcuts[event.key.toLowerCase()];
  if (!shortcut) return;
  event.preventDefault();
  shortcut();
});

// Any click or key allows sound, so the notice about it can go away.
for (const type of ['click', 'keydown']) document.addEventListener(type, updateNotice);

if (session) renderQrCode(session.id);
poll();
