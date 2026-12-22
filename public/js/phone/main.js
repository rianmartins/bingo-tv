import { byId } from '../shared/dom.js';
import { ApiError, fetchGame, joinGame, sendAction } from '../shared/game-api.js';
import { isNewDraw } from '../shared/game-changes.js';
import { render, renderMessage } from './render.js';
import { loadSession } from './session.js';
import { MESSAGES } from './texts.js';

const POLL_INTERVAL_MS = 2000;
/** Time for the TV to receive the number (up to 1 s) and finish its animation (2.6 s). */
const REVEAL_DELAY_MS = 4000;

const session = loadSession();

/** Latest game from the server. */
let game = null;
/** Game on screen. It stays one number behind while the TV reveals the new one. */
let shownGame = null;
let revealTimer = null;

let isHost = false;
/** True after a message that ends the connection, until the person tries again. */
let isStopped = false;
let isReviewing = false;
let isSending = false;
let isOffline = false;
let isSyncing = false;
let pollTimer = null;

function update() {
  if (!isHost) return;
  render({ game: shownGame, isReviewing, isRevealing: revealTimer !== null, isSending, isOffline });
}

function finishReveal() {
  clearTimeout(revealTimer);
  revealTimer = null;
  shownGame = game;
}

function setGame(next) {
  // A slow response can arrive after a newer one.
  if (game && next.revision <= game.revision) return;
  const previous = game;
  game = next;
  finishReveal();
  if (isNewDraw(previous, next)) {
    shownGame = previous;
    revealTimer = setTimeout(() => {
      finishReveal();
      update();
    }, REVEAL_DELAY_MS);
  }
}

/** Stops controlling the game until the person tries again. */
function stop(message) {
  isHost = false;
  isStopped = true;
  clearTimeout(pollTimer);
  finishReveal();
  renderMessage(message);
}

function handleError(error) {
  const messages = {
    403: MESSAGES.released,
    404: MESSAGES.missing,
    409: MESSAGES.busy,
  };
  const message = error instanceof ApiError && messages[error.status];
  if (message) {
    stop(message);
    return;
  }
  console.error(error);
  isOffline = true;
  if (!isHost) renderMessage(MESSAGES.offline);
}

async function join() {
  setGame(await joinGame(session));
  isHost = true;
}

async function refresh() {
  const response = await fetchGame(session);
  if (!response.canControl) throw new ApiError(403);
  setGame(response.game);
}

/** Joins or refreshes the game, then repeats while this phone may control it. */
async function poll() {
  if (isSyncing) return;
  isSyncing = true;
  clearTimeout(pollTimer);
  try {
    await (isHost ? refresh() : join());
    isOffline = false;
  } catch (error) {
    handleError(error);
  }
  isSyncing = false;
  update();
  // Polling resumes when the page is visible again.
  if (!isStopped && !document.hidden) pollTimer = setTimeout(poll, POLL_INTERVAL_MS);
}

async function act(action) {
  if (!isHost || isSending || revealTimer) return;
  isSending = true;
  update();
  try {
    setGame(await sendAction(session, action, game.revision));
    isOffline = false;
  } catch (error) {
    handleError(error);
  }
  isSending = false;
  update();
}

function setReviewing(value) {
  isReviewing = value;
  update();
  scrollTo(0, 0);
}

byId('draw').addEventListener('click', () => act('draw'));
byId('undo').addEventListener('click', () => act('undo'));
byId('toggle-board').addEventListener('click', () =>
  act(game.boardVisible ? 'hideBoard' : 'showBoard'),
);
byId('toggle-voice').addEventListener('click', () => act(game.muted ? 'unmute' : 'mute'));
byId('open-review').addEventListener('click', () => setReviewing(true));
byId('close-review').addEventListener('click', () => setReviewing(false));

byId('restart').addEventListener('click', () => byId('confirm').showModal());
byId('cancel-restart').addEventListener('click', () => byId('confirm').close());
byId('confirm-restart').addEventListener('click', () => {
  byId('confirm').close();
  act('restart');
});

function connect() {
  isStopped = false;
  renderMessage(MESSAGES.connecting);
  poll();
}

byId('retry').addEventListener('click', connect);
// Scanning another code can reuse this tab, changing only the part after #.
addEventListener('hashchange', () => location.reload());

if (session) {
  connect();
  document.addEventListener('visibilitychange', () => {
    if (!isStopped && !document.hidden) poll();
  });
} else {
  renderMessage(MESSAGES.noCode);
}
