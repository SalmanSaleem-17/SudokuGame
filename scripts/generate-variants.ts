/// <reference types="node" />
/**
 * Offline generator for the Thermo, Arrow, Kropki, Anti-Knight and Sandwich puzzles.
 * Run with `npx tsx scripts/generate-variants.ts`; it is never run in the app. The output is
 * fixed by the seed, ordered from most givens to fewest, and checked by the alternate-puzzle tests.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  compileAlternatePuzzle, countAlternateSolutions, knightMoves,
  type AlternateMode, type AlternatePuzzleDefinition,
} from '../src/game/alternateRules';

type NewMode = 'thermo' | 'arrow' | 'kropki' | 'anti-knight' | 'sandwich';
const MODES: readonly NewMode[] = ['thermo', 'arrow', 'kropki', 'anti-knight', 'sandwich'];

const COUNT = 6;
const SIZE = 9;
/** Givens on the first and on the last puzzle of each set. */
const GIVENS: Record<NewMode, readonly [first: number, last: number]> = {
  thermo: [30, 22],
  arrow: [32, 24],
  kropki: [28, 20],
  'anti-knight': [32, 25],
  sandwich: [34, 28],
};
/** A uniqueness search longer than this counts as a failure, which also keeps the bundled puzzles quick to verify. */
const MAX_NODES = 2500;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20261129);
const pickInt = (from: number, to: number) => from + Math.floor(random() * (to - from + 1));

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

const EMPTY = '0'.repeat(SIZE * SIZE);

/** A random full grid that obeys the mode's "no repeats" groups. Other rules are read off it afterwards. */
function fill(mode: AlternateMode): number[] {
  const { peers } = compileAlternatePuzzle(mode, 'blank', { givens: EMPTY, solution: EMPTY });
  for (;;) {
    const grid = Array<number>(SIZE * SIZE).fill(0);
    let steps = 0;
    const place = (): boolean => {
      if (++steps > 20000) return false;
      let target = -1;
      let options: number[] = [];
      for (let cell = 0; cell < grid.length; cell++) {
        if (grid[cell]) continue;
        const open = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => peers[cell].every((peer) => grid[peer] !== digit));
        if (!open.length) return false;
        if (target < 0 || open.length < options.length) {
          target = cell;
          options = open;
        }
      }
      if (target < 0) return true;
      for (const digit of shuffle(options)) {
        grid[target] = digit;
        if (place()) return true;
      }
      grid[target] = 0;
      return false;
    };
    if (place()) return grid;
  }
}

const rowOf = (cell: number) => Math.floor(cell / SIZE);
const colOf = (cell: number) => cell % SIZE;

/** The up to eight cells touching `cell`, corners included. */
function around(cell: number): number[] {
  const cells: number[] = [];
  for (let down = -1; down <= 1; down++) {
    for (let across = -1; across <= 1; across++) {
      const row = rowOf(cell) + down;
      const col = colOf(cell) + across;
      if ((down || across) && row >= 0 && row < SIZE && col >= 0 && col < SIZE) cells.push(row * SIZE + col);
    }
  }
  return cells;
}

/**
 * Lines drawn corner to corner must not cross inside a 2 x 2 block. Each diagonal step is filed
 * under its block and direction; the step is refused when the other diagonal of that block is taken.
 */
class Diagonals {
  private taken = new Set<string>();

  private keys(from: number, to: number): [own: string, other: string] | null {
    if (rowOf(from) === rowOf(to) || colOf(from) === colOf(to)) return null;
    const block = `${Math.min(rowOf(from), rowOf(to))},${Math.min(colOf(from), colOf(to))}`;
    const falling = (rowOf(to) - rowOf(from)) * (colOf(to) - colOf(from)) > 0;
    return [`${block}${falling ? '\\' : '/'}`, `${block}${falling ? '/' : '\\'}`];
  }

  free(from: number, to: number): boolean {
    const keys = this.keys(from, to);
    return !keys || !this.taken.has(keys[1]);
  }

  take(path: readonly number[]): void {
    for (let i = 1; i < path.length; i++) {
      const keys = this.keys(path[i - 1], path[i]);
      if (keys) this.taken.add(keys[0]);
    }
  }
}

/** Thermometers of three to six cells along which the solution's digits rise. */
function makeThermos(solution: readonly number[]): string {
  const used = new Set<number>();
  const diagonals = new Diagonals();
  const thermos: number[][] = [];
  const wanted = pickInt(7, 9);
  for (let attempt = 0; attempt < 600 && thermos.length < wanted; attempt++) {
    const start = pickInt(0, SIZE * SIZE - 1);
    if (used.has(start) || solution[start] > 4) continue;
    const length = pickInt(3, 6);
    const path = [start];
    while (path.length < length) {
      const tip = path[path.length - 1];
      const next = shuffle(around(tip)).find((cell) => !used.has(cell) && !path.includes(cell)
        && solution[cell] > solution[tip] && diagonals.free(tip, cell));
      if (next === undefined) break;
      path.push(next);
    }
    if (path.length < 3) continue;
    path.forEach((cell) => used.add(cell));
    diagonals.take(path);
    thermos.push(path);
  }
  return thermos.map((path) => path.join('-')).join(',');
}

/** Arrows whose two or three shaft digits add up to the digit in the circle. */
function makeArrows(solution: readonly number[]): string {
  const used = new Set<number>();
  const diagonals = new Diagonals();
  const arrows: string[] = [];
  const wanted = pickInt(8, 10);
  for (let attempt = 0; attempt < 900 && arrows.length < wanted; attempt++) {
    const circle = pickInt(0, SIZE * SIZE - 1);
    if (used.has(circle) || solution[circle] < 3) continue;
    const length = pickInt(2, 3);
    const walk = (path: number[], left: number): number[] | null => {
      if (path.length - 1 === length) return left === 0 ? path : null;
      const tip = path[path.length - 1];
      for (const cell of shuffle(around(tip))) {
        if (used.has(cell) || path.includes(cell) || solution[cell] > left || !diagonals.free(tip, cell)) continue;
        const found = walk([...path, cell], left - solution[cell]);
        if (found) return found;
      }
      return null;
    };
    const path = walk([circle], solution[circle]);
    if (!path) continue;
    path.forEach((cell) => used.add(cell));
    diagonals.take(path);
    arrows.push(`${circle}:${path.slice(1).join('-')}`);
  }
  return arrows.join(',');
}

/** A little over half of the neighbouring pairs that differ by one or where one is double the other. */
function makeDots(solution: readonly number[]): string {
  const dots: string[] = [];
  for (let cell = 0; cell < SIZE * SIZE; cell++) {
    for (const other of [colOf(cell) < SIZE - 1 ? cell + 1 : -1, rowOf(cell) < SIZE - 1 ? cell + SIZE : -1]) {
      if (other < 0) continue;
      const [low, high] = [Math.min(solution[cell], solution[other]), Math.max(solution[cell], solution[other])];
      const white = high - low === 1;
      const black = high === low * 2;
      if ((!white && !black) || random() > 0.55) continue;
      // 1 and 2 fit both rules, so either dot may mark them.
      dots.push(`${white && black ? (random() < 0.5 ? 'w' : 'b') : white ? 'w' : 'b'}${cell}-${other}`);
    }
  }
  return dots.join(',');
}

function decorate(mode: NewMode, solution: readonly number[]): Partial<AlternatePuzzleDefinition> {
  if (mode === 'thermo') return { thermos: makeThermos(solution) };
  if (mode === 'arrow') return { arrows: makeArrows(solution) };
  if (mode === 'kropki') return { dots: makeDots(solution) };
  return {};
}

/** Removes givens in random order, keeping the solution unique, until `target` remain. */
function dig(mode: NewMode, solution: number[], extra: Partial<AlternatePuzzleDefinition>, target: number): number[] | null {
  const puzzle = compileAlternatePuzzle(mode, 'candidate', { givens: solution.join(''), solution: solution.join(''), ...extra });
  const givens = solution.slice();
  let left = givens.length;
  for (const cell of shuffle([...givens.keys()])) {
    if (left === target) break;
    const digit = givens[cell];
    givens[cell] = 0;
    if (countAlternateSolutions({ ...puzzle, givens }, 2, MAX_NODES) === 1) left--;
    else givens[cell] = digit;
  }
  return left === target ? givens : null;
}

const output = {} as Record<NewMode, AlternatePuzzleDefinition[]>;
for (const mode of MODES) {
  const [first, last] = GIVENS[mode];
  const set: AlternatePuzzleDefinition[] = [];
  for (let index = 0; index < COUNT; index++) {
    const target = Math.round(first - ((first - last) * index) / (COUNT - 1));
    for (let attempt = 0; ; attempt++) {
      if (attempt > 200) throw new Error(`No ${mode} puzzle with ${target} givens found`);
      const solution = fill(mode);
      const extra = decorate(mode, solution);
      const givens = dig(mode, solution, extra, target);
      if (!givens) continue;
      set.push({ givens: givens.join(''), solution: solution.join(''), ...extra });
      break;
    }
    console.log(`${mode} ${index + 1}/${COUNT}: ${target} givens`);
  }
  output[mode] = set;
}

// Anti-Knight grids are checked once more here, since the rule lives only in the peers.
for (const puzzle of output['anti-knight']) {
  const digits = Array.from(puzzle.solution, Number);
  if (digits.some((digit, cell) => knightMoves(cell, SIZE).some((other) => digits[other] === digit))) throw new Error('Knight clash');
}

writeFileSync(join(__dirname, '..', 'src', 'data', 'variantPuzzles.json'), JSON.stringify(output, null, 1) + '\n');
