/**
 * Whether the only difference is one more number, which is revealed with some
 * suspense. A refresh, an undo or a new game is shown straight away.
 */
export function isNewDraw(previous, next) {
  return previous?.started === true && next.drawn.length === previous.drawn.length + 1;
}
