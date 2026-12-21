import { describe, expect, it } from 'vitest';

import { BOARD_MAX, BOARD_MIN, fitBoard } from '../src/ui/boardFit';

const NO_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };
/** Phone and tablet sizes in dp, from the narrowest phones in use to a tablet on its side. */
const FRAMES = [
  { width: 280, height: 653 },
  { width: 320, height: 568 },
  { width: 320, height: 693 },
  { width: 360, height: 640 },
  { width: 360, height: 780 },
  { width: 384, height: 832 },
  { width: 411, height: 891 },
  { width: 480, height: 1040 },
  { width: 600, height: 960 },
  { width: 800, height: 1280 },
  { width: 1280, height: 800 },
];

describe('fitBoard', () => {
  it('never makes the board wider than the screen less its gutters', () => {
    for (const frame of FRAMES) {
      for (const gutter of [8, 12, 14, 16]) {
        for (const reserved of [0, 245, 300, 352, 400, 900]) {
          const insets = { top: 28, bottom: 24, left: 0, right: 0 };
          expect(fitBoard(frame, insets, reserved, gutter)).toBeLessThanOrEqual(frame.width - gutter * 2);
        }
      }
    }
  });

  it('fills the width of a tall phone', () => {
    expect(fitBoard({ width: 384, height: 832 }, { top: 28, bottom: 24, left: 0, right: 0 }, 300, 12)).toBe(360);
  });

  it('shrinks to leave room for the controls on a short screen, down to the playable minimum', () => {
    expect(fitBoard({ width: 360, height: 640 }, NO_INSETS, 340, 12)).toBe(300);
    expect(fitBoard({ width: 360, height: 480 }, NO_INSETS, 340, 12)).toBe(BOARD_MIN);
  });

  it('stays inside a screen narrower than the playable minimum', () => {
    expect(fitBoard({ width: 240, height: 320 }, NO_INSETS, 300, 12)).toBe(216);
  });

  it('stops growing on a tablet', () => {
    expect(fitBoard({ width: 800, height: 1280 }, NO_INSETS, 300, 12)).toBe(BOARD_MAX);
  });

  it('keeps clear of side insets and ignores negative ones', () => {
    expect(fitBoard({ width: 384, height: 832 }, { top: 0, bottom: 0, left: 20, right: 20 }, 300, 12)).toBe(320);
    expect(fitBoard({ width: 384, height: 832 }, { top: 0, bottom: 0, left: -60, right: -60 }, 300, 12)).toBe(360);
  });

  it('is a whole number and never negative', () => {
    expect(fitBoard({ width: 411.43, height: 891.4 }, NO_INSETS, 300, 12)).toBe(387);
    expect(fitBoard({ width: 10, height: 10 }, NO_INSETS, 300, 12)).toBe(0);
  });
});
