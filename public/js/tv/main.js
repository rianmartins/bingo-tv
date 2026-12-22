import { ApiError, createGame, fetchGame, releaseHost, sendAction } from '../shared/game-api.js';
import { animateDraw, shouldAnimate } from './draw-animation.js';
import { renderQrCode } from './qr-code.js';
import { render, renderNotice, renderReveal } from './render.js';
import { loadSession, saveSession } from './session.js';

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
  else renderNotice(pending?.message ?? '');
}

function showGame(next) {
  // A slow response can arrive after a newer one.
  if (game && next.revision < game.revision) return;
  if (next.revision === game?.revision) return;
  const previous = game;
  game = next;

  stopAnimation?.();
  stopAnimation = null;
  if (!shouldAnimate(previous, next)) {
    render(next);
    return;
  }
  // The rest of the screen keeps the previous state until the number is revealed.
  render(previous);
  stopAnimation = animateDraw(next.drawn, () => {
    stopAnimation = null;
    renderReveal(next);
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
  try {
    const response = await fetchGame(session);
    showGame(response.game);
  } catch (error) {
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

/** Sends one change at a time. */
async function send(request) {
  if (!game || isSending) return;
  isSending = true;
  try {
    showGame(await request());
  } catch (error) {
    console.error(error);
    // A missing game is replaced by the next poll.
    if (!(error instanceof ApiError)) setOffline(true);
  } finally {
    isSending = false;
  }
}

const act = (action) => send(() => sendAction(session, action, game.revision));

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
  if (!game?.started) return;
  const isConfirmed = pending?.message === message;
  clearPending();
  if (isConfirmed) {
    action();
    return;
  }
  pending = { message, timer: setTimeout(clearPending, CONFIRM_MS) };
  updateNotice();
}

const restart = () =>
  confirmTwice('Pressione N de novo para começar um novo jogo', () => act('restart'));

const changePhone = () =>
  confirmTwice('Pressione C de novo para conectar outro celular', () =>
    send(() => releaseHost(session)),
  );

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

if (session) renderQrCode(session.id);
poll();
