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
import { confirmTwice, setOffline, setVoiceOn } from './notices.js';
import { renderQrCode } from './qr-code.js';
import { render, renderReveal } from './render.js';
import { loadSession, saveSession } from './session.js';
import { listenToShortcuts } from './shortcuts.js';
import { playVoice, prepareVoice, stopVoice } from './voice.js';

/** The phone's REVEAL_DELAY_MS depends on this. */
const POLL_INTERVAL_MS = 1000;

let session = loadSession();
let game = null;
let isSending = false;
let stopAnimation = null;

/** Shows a change on the TV. A new number rolls and is spoken. */
function showGame(next) {
  // A slow response can arrive after a newer one.
  if (game && next.revision <= game.revision) return;
  const previous = game;
  game = next;

  stopAnimation?.();
  stopAnimation = null;
  setVoiceOn(!next.muted);
  // Other changes, such as hiding the board, don't interrupt the voice.
  const isSameDraw = next.started && next.drawn.length === previous?.drawn.length;
  if (next.muted || !isSameDraw) stopVoice();
  if (isNewDraw(previous, next) && !next.muted) prepareVoice(next.drawn.at(-1));

  if (!shouldAnimate(previous, next)) {
    render(next);
    playVoice();
    return;
  }
  // The rest of the screen keeps the previous state until the number is revealed.
  render(previous);
  stopAnimation = animateDraw(next.drawn, () => {
    stopAnimation = null;
    renderReveal(next);
    playVoice();
  });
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

listenToShortcuts({
  ' ': startOrDraw,
  backspace: () => act('undo'),
  n: restart,
  c: changePhone,
  r: reset,
  f: toggleFullscreen,
});

if (session) renderQrCode(session.id);
poll();
