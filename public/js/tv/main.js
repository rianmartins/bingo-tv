import { ApiError, createGame, fetchGame, sendAction } from '../shared/game-api.js';
import { animateDraw, shouldAnimate } from './draw-animation.js';
import { render, renderNotice, renderReveal } from './render.js';
import { loadSession, saveSession } from './session.js';

const POLL_INTERVAL_MS = 1000;
const RESTART_CONFIRM_MS = 5000;

let session = loadSession();
let game = null;
let isSending = false;
let isOffline = false;
let restartTimer = null;
let stopAnimation = null;

function updateNotice() {
  if (isOffline) renderNotice('Sem conexão. Tentando reconectar…');
  else if (restartTimer) renderNotice('Pressione N de novo para começar um novo jogo');
  else renderNotice('');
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
  game = null;
  showGame(created.game);
}

async function loadGame() {
  if (!session) return startNewSession();
  try {
    showGame(await fetchGame(session));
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

async function act(action) {
  if (!game || isSending) return;
  isSending = true;
  try {
    showGame(await sendAction(session, action, game.revision));
  } catch (error) {
    console.error(error);
    // A missing game is replaced by the next poll.
    if (!(error instanceof ApiError)) setOffline(true);
  } finally {
    isSending = false;
  }
}

function cancelRestart() {
  clearTimeout(restartTimer);
  restartTimer = null;
  updateNotice();
}

function startOrDraw() {
  // Wait for the number on screen to be revealed before drawing another.
  if (stopAnimation) return;
  act(game?.started ? 'draw' : 'start');
}

/** Needs two presses, because it clears every drawn number. */
function restart() {
  if (!game?.started) return;
  if (restartTimer) {
    cancelRestart();
    act('restart');
  } else {
    restartTimer = setTimeout(cancelRestart, RESTART_CONFIRM_MS);
    updateNotice();
  }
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

poll();
