import { TOTAL_NUMBERS, columnLetter, formatNumber } from './numbers.js';

const RECENT_COUNT = 3;

export const EMPTY = '—';

export function createElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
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

/** The last three numbers, newest first. */
export function createRecentItems(drawn) {
  const newestFirst = drawn.slice(-RECENT_COUNT).reverse();
  return Array.from({ length: RECENT_COUNT }, (_, i) =>
    createRecentItem(newestFirst[i], i === 0),
  );
}

/** One cell for each number from 01 to 99, with the drawn ones marked. */
export function createBoardCells(drawn) {
  const drawnSet = new Set(drawn);
  const latest = drawn.at(-1);
  return Array.from({ length: TOTAL_NUMBERS }, (_, i) => {
    const number = i + 1;
    const cell = createElement('li', 'board__number', formatNumber(number));
    cell.classList.toggle('board__number--drawn', drawnSet.has(number));
    cell.classList.toggle('board__number--latest', number === latest);
    return cell;
  });
}
