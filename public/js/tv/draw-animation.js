import { TOTAL_NUMBERS, formatNumber } from '../shared/numbers.js';

const DURATION_MS = 2600;
const REEL_LENGTH = 18;

const easeOut = (progress) => 1 - (1 - progress) ** 2;

/**
 * Numbers that roll past, ending with the one just drawn. The others are
 * picked from those still in play, never the same one twice in a row.
 *
 * @param {number[]} drawn In draw order, including the new number.
 * @returns {number[]}
 */
export function buildReel(drawn, length = REEL_LENGTH) {
  const drawnSet = new Set(drawn);
  const pending = Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1).filter(
    (number) => !drawnSet.has(number),
  );
  const reel = [];
  while (pending.length > 0 && reel.length < length - 1) {
    const options = pending.filter((number) => number !== reel.at(-1));
    if (options.length === 0) break;
    reel.push(options[Math.floor(Math.random() * options.length)]);
  }
  return [...reel, drawn.at(-1)];
}

/**
 * Only a single new number is animated, not a refresh, an undo or a new game.
 * The last number has no others left to roll past.
 */
export function shouldAnimate(previous, next) {
  return (
    previous?.started === true &&
    next.drawn.length === previous.drawn.length + 1 &&
    next.drawn.length < TOTAL_NUMBERS &&
    !document.hidden &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function createReelElement(numbers) {
  const reel = document.createElement('span');
  reel.className = 'spotlight__reel';
  // Screen readers only need the final number.
  reel.setAttribute('aria-hidden', 'true');
  for (const number of numbers) {
    const item = document.createElement('span');
    item.textContent = formatNumber(number);
    reel.append(item);
  }
  return reel;
}

/**
 * Rolls the numbers over the current screen, then calls `onFinish`.
 * @param {number[]} drawn In draw order, including the new number.
 * @param {() => void} onFinish
 * @returns {() => void} Stops the animation without calling `onFinish`.
 */
export function animateDraw(drawn, onFinish) {
  const numbers = buildReel(drawn);
  const reel = createReelElement(numbers);
  const current = document.getElementById('current');
  const cells = document.getElementById('board-numbers').children;
  const startedAt = performance.now();
  let passingCell = null;
  let frame = null;

  current.classList.remove('spotlight__number--empty');
  current.replaceChildren(reel);
  document.getElementById('hint').textContent = 'Sorteando…';

  function highlight(number) {
    const cell = cells[number - 1];
    if (cell === passingCell) return;
    passingCell?.classList.remove('board__number--passing');
    cell.classList.add('board__number--passing');
    passingCell = cell;
  }

  function step(now) {
    const progress = Math.min(Math.max((now - startedAt) / DURATION_MS, 0), 1);
    const position = easeOut(progress) * (numbers.length - 1);
    reel.style.transform = `translateY(${(-100 * position) / numbers.length}%)`;
    highlight(numbers[Math.round(position)]);

    if (progress < 1) frame = requestAnimationFrame(step);
    else onFinish();
  }

  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
