import { describe, expect, it } from 'vitest';

import {
  ALTERNATE_MODES, alternatePuzzleCount, applyAlternateInput, createAlternateProgress, getAlternatePuzzle,
  isAlternateComplete, isAlternateMode, loadAlternateProgress, undoAlternateInput,
} from '../src/game/alternate';
import {
  alternateConflicts, compileAlternatePuzzle, countAlternateSolutions, digitBit, knightMoves, regularRegions, sandwichSum,
} from '../src/game/alternateRules';
import type { AlternateMode } from '../src/game/alternateRules';

function contiguous(cells: readonly number[], size: number): boolean {
  const seen = new Set<number>();
  const pending = [cells[0]];
  const members = new Set(cells);
  while (pending.length) {
    const cell = pending.pop()!;
    if (seen.has(cell)) continue;
    seen.add(cell);
    const neighbors = [cell - size, cell + size];
    if (cell % size > 0) neighbors.push(cell - 1);
    if (cell % size < size - 1) neighbors.push(cell + 1);
    for (const neighbor of neighbors) {
      if (members.has(neighbor) && !seen.has(neighbor)) pending.push(neighbor);
    }
  }
  return seen.size === cells.length;
}

/** True when two cells share an edge or a corner. */
const touching = (a: number, b: number) =>
  a !== b && Math.abs(Math.floor(a / 9) - Math.floor(b / 9)) <= 1 && Math.abs(a % 9 - b % 9) <= 1;

const modes = Object.keys(ALTERNATE_MODES).filter(isAlternateMode);

describe('mini and variant puzzle catalogs', () => {
  it.each(modes)('validates the geometry and unique solution for every %s puzzle', (mode: AlternateMode) => {
    expect(alternatePuzzleCount(mode)).toBeGreaterThanOrEqual(3);
    for (let index = 0; index < alternatePuzzleCount(mode); index++) {
      const puzzle = getAlternatePuzzle(mode, index);
      const { size, givens, solution, units, cages } = puzzle;
      const digits = Array.from({ length: size }, (_, i) => i + 1);
      expect(givens).toHaveLength(size * size);
      expect(givens).toContain(0);
      expect(givens.every((digit, cell) => digit === 0 || digit === solution[cell])).toBe(true);
      expect(units).toHaveLength(size * 3 + (mode === 'diagonal' ? 2 : 0));
      for (const unit of units) {
        expect(unit.map((cell) => solution[cell]).sort((a, b) => a - b)).toEqual(digits);
      }
      if (mode === 'irregular') {
        expect(puzzle.regions).not.toEqual(regularRegions(9));
        expect(units.slice(2 * size).every((unit) => contiguous(unit, size))).toBe(true);
      }
      if (mode === 'killer') {
        const covered = cages.flatMap((cage) => cage.cells).sort((a, b) => a - b);
        expect(covered).toEqual(Array.from({ length: 81 }, (_, i) => i));
        for (const cage of cages) {
          const cageDigits = cage.cells.map((cell) => solution[cell]);
          expect(cageDigits.reduce((sum, digit) => sum + digit, 0)).toBe(cage.sum);
          expect(new Set(cageDigits).size).toBe(cage.cells.length);
          expect(contiguous(cage.cells, size)).toBe(true);
        }
      }
      if (mode === 'thermo') {
        expect(puzzle.thermos.length).toBeGreaterThanOrEqual(5);
        const used = puzzle.thermos.flat();
        expect(new Set(used).size).toBe(used.length);
        for (const cells of puzzle.thermos) {
          expect(cells.length).toBeGreaterThanOrEqual(3);
          cells.slice(1).forEach((cell, step) => {
            expect(touching(cells[step], cell)).toBe(true);
            expect(solution[cell]).toBeGreaterThan(solution[cells[step]]);
          });
        }
      }
      if (mode === 'arrow') {
        expect(puzzle.arrows.length).toBeGreaterThanOrEqual(5);
        const used = puzzle.arrows.flatMap((arrow) => [arrow.circle, ...arrow.shaft]);
        expect(new Set(used).size).toBe(used.length);
        for (const { circle, shaft } of puzzle.arrows) {
          expect(shaft.length).toBeGreaterThanOrEqual(2);
          [circle, ...shaft].slice(1).forEach((cell, step) => expect(touching([circle, ...shaft][step], cell)).toBe(true));
          expect(shaft.reduce((sum, cell) => sum + solution[cell], 0)).toBe(solution[circle]);
        }
      }
      if (mode === 'kropki') {
        expect(puzzle.dots.length).toBeGreaterThanOrEqual(12);
        for (const { a, b, kind } of puzzle.dots) {
          expect(b === a + 1 && a % 9 < 8 || b === a + 9).toBe(true);
          const [low, high] = [solution[a], solution[b]].sort((x, y) => x - y);
          expect(kind === 'white' ? high - low === 1 : high === low * 2).toBe(true);
        }
      }
      if (mode === 'anti-knight') {
        expect(solution.every((digit, cell) => knightMoves(cell, 9).every((other) => solution[other] !== digit))).toBe(true);
      }
      if (mode === 'sandwich') {
        expect(puzzle.sandwiches).toHaveLength(18);
        puzzle.sandwiches.forEach(({ cells, sum }, index) => {
          expect(cells).toEqual(units[index]);
          expect(sum).toBe(sandwichSum(cells.map((cell) => solution[cell]), 9));
        });
      } else {
        expect(puzzle.sandwiches).toHaveLength(0);
      }
      expect(alternateConflicts(puzzle, solution, false).size).toBe(0);
      expect(countAlternateSolutions(puzzle)).toBe(1);
    }
  });

  it('checks diagonals and outlines along with rows and columns', () => {
    const diagonal = getAlternatePuzzle('diagonal', 0);
    const diagonalValues = Array<number>(81).fill(0);
    diagonalValues[0] = diagonalValues[40] = 3;
    expect([...alternateConflicts(diagonal, diagonalValues, false)]).toEqual([0, 40]);

    const irregular = getAlternatePuzzle('irregular', 0);
    const options = irregular.units.slice(18).flatMap((unit) => unit.flatMap((cell) =>
      unit.filter((other) => Math.floor(cell / 9) !== Math.floor(other / 9) && cell % 9 !== other % 9
        && regularRegions(9)[cell] !== regularRegions(9)[other]).map((other) => [cell, other])));
    const [cell, other] = options[0];
    const irregularValues = Array<number>(81).fill(0);
    irregularValues[cell] = irregularValues[other] = 7;
    expect(alternateConflicts(irregular, irregularValues, false)).toEqual(new Set([cell, other]));
  });

  const SOLVED = '123456789456789123789123456214365897365897214897214365531642978642978531978531642';
  const blank = () => Array<number>(81).fill(0);
  const variant = (mode: AlternateMode, extra: object = {}) =>
    compileAlternatePuzzle(mode, 'test', { givens: '0'.repeat(81), solution: SOLVED, ...extra });

  it('makes thermometer digits rise and keeps each cell within its range', () => {
    const puzzle = variant('thermo', { thermos: '0-1-2-3' });
    const values = blank();
    values[0] = 2;
    values[2] = 3;
    // Two steps apart, so the digits must differ by at least 2.
    expect(alternateConflicts(puzzle, values, false)).toEqual(new Set([0, 2]));
    values[2] = 4;
    expect(alternateConflicts(puzzle, values, false).size).toBe(0);
    // The bulb of a four-cell thermometer cannot be above 6, nor its tip below 4.
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 0: 7 }), false)).toEqual(new Set([0]));
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 3: 3 }), false)).toEqual(new Set([3]));
  });

  it('adds an arrow up to its circle', () => {
    const puzzle = variant('arrow', { arrows: '0:10-20' });
    const values = blank();
    values[0] = 7;
    values[10] = 3;
    expect(alternateConflicts(puzzle, values, false).size).toBe(0);
    values[20] = 5;
    expect(alternateConflicts(puzzle, values, false)).toEqual(new Set([0, 10, 20]));
    values[20] = 4;
    expect(alternateConflicts(puzzle, values, false).size).toBe(0);
    // One shaft cell left to fill, and it will add at least 1.
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 0: 3, 10: 3 }), false)).toEqual(new Set([0, 10]));
    // No circle yet: the shaft alone cannot pass 9.
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 10: 6, 20: 5 }), false)).toEqual(new Set([10, 20]));
  });

  it('reads white and black dots, and nothing from a missing dot', () => {
    const puzzle = variant('kropki', { dots: 'w0-1,b9-18' });
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 0: 4, 1: 5 }), false).size).toBe(0);
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 0: 4, 1: 6 }), false)).toEqual(new Set([0, 1]));
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 9: 6, 18: 3 }), false).size).toBe(0);
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 9: 6, 18: 5 }), false)).toEqual(new Set([9, 18]));
    // Cells 3 and 4 share an edge without a dot, so 4 beside 5 is allowed there.
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 3: 4, 4: 5 }), false).size).toBe(0);
  });

  it('keeps equal digits a knight’s move apart only in Anti-Knight', () => {
    // Row 1 column 3 and row 3 column 4 are a knight's move apart and share no row, column or box.
    const values = Object.assign(blank(), { 2: 8, 21: 8 });
    expect(knightMoves(2, 9)).toContain(21);
    expect(alternateConflicts(variant('anti-knight'), values, false)).toEqual(new Set([2, 21]));
    expect(alternateConflicts(variant('thermo'), values, false).size).toBe(0);
    expect(knightMoves(0, 9)).toHaveLength(2);
    expect(knightMoves(40, 9)).toHaveLength(8);
  });

  it('totals the digits between 1 and 9 for a sandwich clue', () => {
    expect(sandwichSum([1, 3, 7, 9, 2, 4, 5, 6, 8], 9)).toBe(10);
    expect(sandwichSum([9, 1, 2, 3, 4, 5, 6, 7, 8], 9)).toBe(0);
    expect(sandwichSum([1, 2, 3, 4, 5, 6, 7, 8, 9], 9)).toBe(35);
    const puzzle = variant('sandwich');
    // The first row of the solution is 1 to 9 in order, so its clue is 35.
    expect(puzzle.sandwiches[0].sum).toBe(35);
    // With the 1 and the 9 side by side, nothing lies between them.
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 0: 1, 1: 9 }), false)).toEqual(new Set([0, 1]));
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 0: 1, 8: 9 }), false).size).toBe(0);
    expect(alternateConflicts(puzzle, Object.assign(blank(), { 0: 9, 8: 1, 4: 5 }), false).size).toBe(0);
  });

  it('flags a cage whose remaining digits cannot reach the sum', () => {
    const puzzle = getAlternatePuzzle('killer', 0);
    const cage = puzzle.cages.find((entry) => entry.combinations.every((mask) => !(mask & digitBit(9))));
    expect(cage).toBeDefined();
    const [cell] = cage!.cells;
    const values = Array<number>(81).fill(0);
    values[cell] = 9;
    expect([...alternateConflicts(puzzle, values, false)]).toEqual([cell]);
  });
});

describe('alternate progress', () => {
  it('round-trips a later puzzle and undoes a move with peer note cleanup', () => {
    const puzzle = getAlternatePuzzle('mini-6', 2);
    const cell = puzzle.givens.findIndex((digit) => digit === 0);
    const peer = puzzle.peers[cell].find((i) => puzzle.givens[i] === 0)!;
    const digit = puzzle.solution[cell];
    const initial = createAlternateProgress(puzzle);
    const annotated = applyAlternateInput(puzzle, initial, peer, digit, true, true);
    const played = applyAlternateInput(puzzle, annotated, cell, digit, false, true);
    expect(played.notes[peer]).toBe(0);
    expect(played.values[cell]).toBe(digit);
    const restored = loadAlternateProgress(puzzle.mode, JSON.parse(JSON.stringify(played)));
    expect(restored.index).toBe(2);
    expect(restored.progress).toEqual(played);
    expect(undoAlternateInput(restored.progress)).toEqual(annotated);
  });

  it('retains wrong entries for correction and locks givens and completed boards', () => {
    const puzzle = getAlternatePuzzle('mini-4', 0);
    const initial = createAlternateProgress(puzzle);
    const fixed = puzzle.givens.findIndex(Boolean);
    const empty = puzzle.givens.indexOf(0);
    expect(applyAlternateInput(puzzle, initial, fixed, 1, false, false)).toBe(initial);
    expect(applyAlternateInput(puzzle, initial, empty, 5, false, false)).toBe(initial);
    const wrongDigit = puzzle.solution[empty] % puzzle.size + 1;
    const wrong = applyAlternateInput(puzzle, initial, empty, wrongDigit, false, false);
    expect(wrong.values[empty]).toBe(wrongDigit);
    expect(alternateConflicts(puzzle, wrong.values, true).has(empty)).toBe(true);
    expect(isAlternateComplete(puzzle, wrong)).toBe(false);
    const solved = puzzle.givens.reduce((progress, given, cell) => given
      ? progress
      : applyAlternateInput(puzzle, progress, cell, puzzle.solution[cell], false, false), wrong);
    expect(isAlternateComplete(puzzle, solved)).toBe(true);
    expect(applyAlternateInput(puzzle, solved, empty, 0, false, false)).toBe(solved);
  });

  it('rejects invalid board contents and preserves a playable board if only undo data is invalid', () => {
    const puzzle = getAlternatePuzzle('mini-4', 3);
    const initial = createAlternateProgress(puzzle);
    const bad = { ...initial, values: Array<number>(16).fill(0) };
    expect(loadAlternateProgress(puzzle.mode, bad)).toEqual({ index: 3, progress: initial });
    expect(loadAlternateProgress('mini-6', initial).index).toBe(0);
    const empty = puzzle.givens.indexOf(0);
    const played = applyAlternateInput(puzzle, initial, empty, puzzle.solution[empty], false, false);
    const badUndo = { ...played, undo: [[{ cell: 99, value: 0, notes: 0 }]] };
    expect(loadAlternateProgress(puzzle.mode, badUndo).progress).toEqual({ ...played, undo: [] });
  });
});
