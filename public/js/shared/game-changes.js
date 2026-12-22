/**
 * Whether exactly one more number was drawn, which is revealed with some
 * suspense. A refresh, an undo or a new game is shown straight away.
 */
export function isNewDraw(previous, next) {
  return previous?.started === true && next.drawn.length === previous.drawn.length + 1;
}
