import { createBoardCells, createElement, createRecentItems } from '../shared/number-views.js';
import { COLUMNS, TOTAL_NUMBERS, columnLetter, formatNumber } from '../shared/numbers.js';
import { boardText, drawButtonText, remainingText, restartText, voiceText } from './texts.js';

const byId = (id) => document.getElementById(id);

/** @param {'message' | 'remote' | 'review'} name */
function showScreen(name) {
  for (const id of ['message', 'remote', 'review']) byId(id).hidden = id !== name;
  byId('count').hidden = name === 'message';
}

/** Shows a message instead of the controls. */
export function renderMessage({ title, text, canRetry = false }) {
  showScreen('message');
  byId('confirm').close();
  byId('message-title').textContent = title;
  byId('message-text').textContent = text;
  byId('retry').hidden = !canRetry;
}

function renderSpotlight(drawn, isRevealing) {
  const latest = isRevealing ? undefined : drawn.at(-1);
  const current = byId('current');
  current.textContent = latest ? formatNumber(latest) : '';
  current.classList.toggle('spotlight__number--empty', !latest);
  byId('hint').textContent = isRevealing ? 'Acompanhe na TV' : remainingText(drawn.length);
}

function renderBoard(drawn) {
  const cells = createBoardCells(drawn);
  const columns = COLUMNS.map((letter) => {
    const column = createElement('div', 'board__column');
    const numbers = createElement('ol', 'board__numbers');
    numbers.append(...cells.filter((_, i) => columnLetter(i + 1) === letter));
    column.append(createElement('h3', 'board__letter', letter), numbers);
    return column;
  });
  byId('board').replaceChildren(...columns);
}

function renderButtons({ drawn, isRevealing, isBlocked }) {
  const isEmpty = drawn.length === 0;
  const isComplete = drawn.length === TOTAL_NUMBERS;

  byId('draw').textContent = isRevealing ? 'Sorteando…' : drawButtonText(drawn.length);
  byId('draw').disabled = isBlocked || isComplete;
  byId('undo').disabled = isBlocked || isEmpty;
  byId('restart').disabled = isBlocked || isEmpty;
  byId('restart').classList.toggle('button--primary', isComplete);
  byId('confirm-restart').disabled = isBlocked || isEmpty;
  byId('toggle-board').disabled = isBlocked;
  byId('toggle-voice').disabled = isBlocked;
}

/**
 * Shows the controls or the drawn numbers.
 * @param {object} state
 * @param {{ drawn: number[], boardVisible: boolean, muted: boolean }} state.game
 * @param {boolean} state.isReviewing Shows the drawn numbers.
 * @param {boolean} state.isRevealing A new number is about to appear on the TV.
 * @param {boolean} state.isSending
 * @param {boolean} state.isOffline
 */
export function render({ game, isReviewing, isRevealing, isSending, isOffline }) {
  const { drawn, boardVisible, muted } = game;

  showScreen(isReviewing ? 'review' : 'remote');
  byId('count').textContent = `${drawn.length} de ${TOTAL_NUMBERS}`;
  byId('offline').hidden = !isOffline;
  byId('recent').replaceChildren(...createRecentItems(drawn));
  byId('confirm-text').textContent = restartText(drawn.length);
  byId('toggle-board').setAttribute('aria-checked', boardVisible);
  byId('board-text').textContent = boardText(boardVisible);
  byId('toggle-voice').setAttribute('aria-checked', !muted);
  byId('voice-text').textContent = voiceText(!muted);

  renderSpotlight(drawn, isRevealing);
  renderBoard(drawn);
  renderButtons({ drawn, isRevealing, isBlocked: isRevealing || isSending || isOffline });
}
