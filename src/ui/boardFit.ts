/** The widest a board is ever drawn, on a tablet or a phone on its side. */
export const BOARD_MAX = 560;
/** The smallest board that is still playable. A shorter screen scrolls instead. */
export const BOARD_MIN = 252;

interface Frame {
  width: number;
  height: number;
}

interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * Edge of the largest square board that fits a screen, beside the given vertical chrome.
 *
 * The board never comes out wider than the screen less its gutters, whatever the height allows:
 * a board that is too tall can be scrolled to, one that is too wide is cut off.
 */
export function fitBoard(frame: Frame, insets: Insets, reservedHeight: number, horizontalGutter: number): number {
  // A wrong inset must never widen the board, so a negative one counts as none.
  const side = Math.max(0, insets.left) + Math.max(0, insets.right);
  const ends = Math.max(0, insets.top) + Math.max(0, insets.bottom);
  const byWidth = frame.width - side - horizontalGutter * 2;
  const byHeight = frame.height - ends - reservedHeight;
  return Math.max(0, Math.floor(Math.min(byWidth, BOARD_MAX, Math.max(BOARD_MIN, byHeight))));
}
