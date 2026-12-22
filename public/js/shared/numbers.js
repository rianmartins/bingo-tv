export const TOTAL_NUMBERS = 99;

/** From 1 to 99, in order. */
export const ALL_NUMBERS = Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);

export const COLUMNS = ['B', 'I', 'N', 'G', 'O'];
const NUMBERS_PER_COLUMN = 20;

/** Column printed on the cards: B 1-20, I 21-40, N 41-60, G 61-80, O 81-99. */
export function columnLetter(number) {
  return COLUMNS[Math.floor((number - 1) / NUMBERS_PER_COLUMN)];
}

/** Two-digit form used on the cards and screens, such as "07". */
export function formatNumber(number) {
  return String(number).padStart(2, '0');
}
