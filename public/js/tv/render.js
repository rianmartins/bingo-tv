import { TOTAL_NUMBERS, columnLetter, formatNumber } from '../shared/numbers.js';

const RECENT_COUNT = 3;
const EMPTY = '—';

const byId = (id) => document.getElementById(id);

function createElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderSpotlight(latest) {
  const current = byId('current');
  current.textContent = latest ? formatNumber(latest) : EMPTY;
  current.classList.toggle('spotlight__number--empty', !latest);
  current.classList.remove('spotlight__number--revealed');
  byId('hint').textContent = latest ? 'Confira a sua cartela' : 'Aguardando o primeiro sorteio';
}

function createRecentItem(number, isLatest) {
  if (!number) return createElement('li', 'recent__item recent__item--empty', EMPTY);

  const item = createElement('li', 'recent__item');
  item.classList.toggle('recent__item--latest', isLatest);
  item.append(
    createElement('span', 'recent__letter', columnLetter(number)),
    createElement('span', 'recent__number', formatNumber(number)),
  );
  return item;
}

function renderRecent(drawn) {
  const newestFirst = drawn.slice(-RECENT_COUNT).reverse();
  const items = Array.from({ length: RECENT_COUNT }, (_, i) =>
    createRecentItem(newestFirst[i], i === 0),
  );
  byId('recent').replaceChildren(...items);
}

function renderBoard(drawn, latest) {
  const drawnSet = new Set(drawn);
  const cells = Array.from({ length: TOTAL_NUMBERS }, (_, i) => {
    const number = i + 1;
    const cell = createElement('li', 'board__number', formatNumber(number));
    cell.classList.toggle('board__number--drawn', drawnSet.has(number));
    cell.classList.toggle('board__number--latest', number === latest);
    return cell;
  });
  byId('board-numbers').replaceChildren(...cells);
}

/** Shows a short message over the screen, or hides it when the text is empty. */
export function renderNotice(text) {
  const notice = byId('notice');
  notice.textContent = text;
  notice.hidden = !text;
}

/**
 * Shows the game on the TV.
 * @param {{ started: boolean, drawn: number[], boardVisible?: boolean }} game
 *   `drawn` is in draw order, oldest first.
 */
export function render({ started, drawn, boardVisible = true }) {
  const latest = drawn.at(-1);

  byId('connect').hidden = started;
  byId('game').hidden = !started;
  byId('count').hidden = !started;
  if (!started) return;

  byId('count').textContent = `${drawn.length} de ${TOTAL_NUMBERS} sorteados`;
  byId('game').classList.toggle('game--board-hidden', !boardVisible);
  byId('board').hidden = !boardVisible;

  renderSpotlight(latest);
  renderRecent(drawn);
  renderBoard(drawn, latest);
}

/** Shows the game with an accent on the number that was just drawn. */
export function renderReveal(game) {
  render(game);
  byId('current').classList.add('spotlight__number--revealed');
}
