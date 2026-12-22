import { EMPTY, createBoardCells, createRecentItems } from '../shared/number-views.js';
import { TOTAL_NUMBERS, formatNumber } from '../shared/numbers.js';

const byId = (id) => document.getElementById(id);

function renderSpotlight(latest) {
  const current = byId('current');
  current.textContent = latest ? formatNumber(latest) : EMPTY;
  current.classList.toggle('spotlight__number--empty', !latest);
  current.classList.remove('spotlight__number--revealed');
  byId('hint').textContent = latest ? 'Confira a sua cartela' : 'Aguardando o primeiro sorteio';
}

/** Shows a short message over the screen, or hides it when the text is empty. */
export function renderNotice(text) {
  const notice = byId('notice');
  notice.textContent = text;
  notice.hidden = !text;
}

/**
 * Shows the game on the TV.
 * @param {{ started: boolean, drawn: number[], boardVisible: boolean }} game
 *   `drawn` is in draw order, oldest first.
 */
export function render({ started, drawn, boardVisible }) {
  byId('connect').hidden = started;
  byId('game').hidden = !started;
  byId('count').hidden = !started;
  if (!started) return;

  byId('count').textContent = `${drawn.length} de ${TOTAL_NUMBERS} sorteados`;
  byId('game').classList.toggle('game--board-hidden', !boardVisible);
  byId('board').hidden = !boardVisible;

  renderSpotlight(drawn.at(-1));
  byId('recent').replaceChildren(...createRecentItems(drawn));
  byId('board-numbers').replaceChildren(...createBoardCells(drawn));
}

/** Shows the game with an accent on the number that was just drawn. */
export function renderReveal(game) {
  render(game);
  byId('current').classList.add('spotlight__number--revealed');
}
