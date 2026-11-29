import { describe, expect, it } from 'vitest';

import { VARIANT_MODES, isVariantMode, variantGuide } from '../src/game/variantGuides';

describe('variant how-to-play guides', () => {
  it('has a guide for each of the eight variants and for nothing else', () => {
    expect(VARIANT_MODES).toEqual(['diagonal', 'killer', 'irregular', 'thermo', 'arrow', 'kropki', 'anti-knight', 'sandwich']);
    expect(isVariantMode('killer')).toBe(true);
    expect(isVariantMode('mini-4')).toBe(false);
    expect(isVariantMode(undefined)).toBe(false);
  });

  it.each(VARIANT_MODES)('gives %s four readable cards that point at real cells', (mode) => {
    const guide = variantGuide(mode);
    expect(guide.puzzle.mode).toBe(mode);
    expect(guide.cards).toHaveLength(4);
    expect(new Set(guide.cards.map((card) => card.title)).size).toBe(4);
    for (const card of guide.cards) {
      expect(card.title.length).toBeGreaterThan(5);
      expect(card.body.length).toBeGreaterThan(60);
      expect(card.caption.length).toBeGreaterThan(10);
      if (card.selected !== null) {
        expect(Number.isInteger(card.selected)).toBe(true);
        expect(card.selected).toBeGreaterThanOrEqual(0);
        expect(card.selected).toBeLessThan(guide.puzzle.givens.length);
      }
    }
    // The first card shows the plain board; at least one later card highlights a cell.
    expect(guide.cards[0].selected).toBeNull();
    expect(guide.cards.some((card) => card.selected !== null)).toBe(true);
  });

  it('points the diagonal guide at a diagonal cell and then the centre', () => {
    const { cards } = variantGuide('diagonal');
    const onDiagonal = cards[1].selected!;
    expect(Math.floor(onDiagonal / 9)).toBe(onDiagonal % 9);
    expect(cards[2].selected).toBe(40);
  });

  it('describes a killer cage whose total really has only one combination', () => {
    const { puzzle, cards } = variantGuide('killer');
    const small = puzzle.cages[puzzle.cageOf[cards[1].selected!]];
    expect(small.cells.length).toBeGreaterThanOrEqual(2);

    const tight = puzzle.cages[puzzle.cageOf[cards[2].selected!]];
    expect(tight.combinations).toHaveLength(1);
    // The digits the card names are the cage's actual solution digits and add up to its total.
    const digits = tight.cells.map((cell) => puzzle.solution[cell]).sort((a, b) => a - b);
    expect(digits.reduce((sum, digit) => sum + digit, 0)).toBe(tight.sum);
    expect(cards[2].body).toContain(`has ${tight.cells.length} cells and totals ${tight.sum}`);
    for (const digit of digits) expect(cards[2].body).toMatch(new RegExp(`\\b${digit}\\b`));
  });

  it('points the thermo guide at the bulb and the tip of one thermometer, with true limits', () => {
    const { puzzle, cards } = variantGuide('thermo');
    const thermo = puzzle.thermos.find((cells) => cells[0] === cards[1].selected)!;
    expect(thermo).toBeDefined();
    expect(cards[2].selected).toBe(thermo[thermo.length - 1]);
    expect(cards[2].body).toContain(`has ${thermo.length} cells`);
    expect(cards[2].body).toContain(`at most ${9 - (thermo.length - 1)},`);
    expect(puzzle.solution[thermo[0]]).toBeLessThanOrEqual(9 - (thermo.length - 1));
    expect(puzzle.solution[thermo[thermo.length - 1]]).toBeGreaterThanOrEqual(thermo.length);
  });

  it('points the arrow guide at a circle and then at a shaft', () => {
    const { puzzle, cards } = variantGuide('arrow');
    expect(puzzle.arrows.some((arrow) => arrow.circle === cards[1].selected)).toBe(true);
    const arrow = puzzle.arrows.find((entry) => entry.shaft[0] === cards[2].selected)!;
    expect(cards[2].body).toContain(`has ${arrow.shaft.length} cells on its shaft`);
  });

  it('points the kropki guide at a white dot and then at a black dot', () => {
    const { puzzle, cards } = variantGuide('kropki');
    const touches = (cell: number | null, kind: string) => puzzle.dots.some((dot) => dot.kind === kind && (dot.a === cell || dot.b === cell));
    expect(touches(cards[1].selected, 'white')).toBe(true);
    expect(touches(cards[2].selected, 'black')).toBe(true);
  });

  it('quotes real clues in the sandwich guide', () => {
    const { puzzle, cards } = variantGuide('sandwich');
    const row = puzzle.sandwiches[Math.floor(cards[1].selected! / 9)];
    expect(cards[1].caption).toContain(`is ${row.sum}.`);
    const smallest = Math.min(...puzzle.sandwiches.map((clue) => clue.sum));
    expect(cards[2].caption).toContain(`, ${smallest}.`);
    expect(puzzle.sandwiches.some((clue) => clue.sum === smallest && clue.cells.includes(cards[2].selected!))).toBe(true);
  });

  it('points the irregular guide at two different regions', () => {
    const { puzzle, cards } = variantGuide('irregular');
    const first = puzzle.regions[cards[1].selected!];
    const widest = puzzle.regions[cards[2].selected!];
    expect(first).not.toBe(widest);
    const rows = (region: number) => new Set(puzzle.regions.flatMap((r, cell) => (r === region ? [Math.floor(cell / 9)] : []))).size;
    expect(rows(widest)).toBeGreaterThanOrEqual(rows(first));
  });
});
