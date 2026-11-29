export type AlternateMode =
  | 'mini-4' | 'mini-6' | 'diagonal' | 'killer' | 'irregular'
  | 'thermo' | 'arrow' | 'kropki' | 'anti-knight' | 'sandwich';
export type AlternateSize = 4 | 6 | 9;

export interface Cage {
  cells: readonly number[];
  sum: number;
  combinations: readonly number[];
}

/** An Arrow Sudoku arrow: the digits along the shaft add up to the digit in the circle. */
export interface Arrow {
  circle: number;
  shaft: readonly number[];
}

/** A Kropki dot on the edge between two neighbouring cells. */
export interface Dot {
  a: number;
  b: number;
  kind: 'white' | 'black';
}

/** A Sandwich Sudoku clue: the total of the digits between 1 and the largest digit in one row or column. */
export interface Sandwich {
  cells: readonly number[];
  sum: number;
}

/**
 * One extra rule of a variant, over the cells it involves. `check` returns true when the
 * digits placed so far already break the rule, and adds the offending cells to `errors`
 * when a set is passed.
 */
export interface VariantRule {
  cells: readonly number[];
  check(values: readonly number[], errors?: Set<number>): boolean;
}

export interface AlternatePuzzle {
  id: string;
  mode: AlternateMode;
  size: AlternateSize;
  givens: readonly number[];
  solution: readonly number[];
  regions: readonly number[];
  units: readonly (readonly number[])[];
  peers: readonly (readonly number[])[];
  cages: readonly Cage[];
  cageOf: readonly number[];
  /** Thermo Sudoku thermometers, each listed from its bulb to its tip. */
  thermos: readonly (readonly number[])[];
  arrows: readonly Arrow[];
  dots: readonly Dot[];
  /** Sandwich clues for the rows, top to bottom, then the columns, left to right. Empty in other modes. */
  sandwiches: readonly Sandwich[];
  /** The rules beyond "no repeats among peers" and cage totals. */
  rules: readonly VariantRule[];
  /** For each cell, the indexes into `rules` of the rules it takes part in. */
  rulesOf: readonly (readonly number[])[];
}

export interface AlternatePuzzleDefinition {
  givens: string;
  solution: string;
  regions?: string;
  cages?: string;
  /** Thermometers as cell lists from bulb to tip: `0-1-2,40-31-22`. */
  thermos?: string;
  /** Arrows as circle, then shaft cells: `40:31-22,8:7-6`. */
  arrows?: string;
  /** Dots as kind and the two cells: `w3-4,b10-19`. */
  dots?: string;
}

export const digitBit = (digit: number): number => 1 << (digit - 1);

export function regularRegions(size: AlternateSize): number[] {
  const height = size === 9 ? 3 : 2;
  const width = size / height;
  return Array.from({ length: size * size }, (_, cell) => {
    const row = Math.floor(cell / size);
    const col = cell % size;
    return Math.floor(row / height) * (size / width) + Math.floor(col / width);
  });
}

export function alternateCellUnits(mode: AlternateMode, size: AlternateSize, regions: readonly number[]): number[][] {
  const rows = Array.from({ length: size }, () => [] as number[]);
  const cols = Array.from({ length: size }, () => [] as number[]);
  const groups = Array.from({ length: size }, () => [] as number[]);
  for (let cell = 0; cell < size * size; cell++) {
    rows[Math.floor(cell / size)].push(cell);
    cols[cell % size].push(cell);
    groups[regions[cell]].push(cell);
  }
  const units = [...rows, ...cols, ...groups];
  if (mode === 'diagonal') {
    units.push(
      rows.map((row, index) => row[index]),
      rows.map((row, index) => row[size - 1 - index]),
    );
  }
  return units;
}

export function cageCombinations(size: AlternateSize, count: number, total: number): number[] {
  const combinations: number[] = [];
  function visit(next: number, remaining: number, sum: number, mask: number): void {
    if (remaining === 0) {
      if (sum === 0) combinations.push(mask);
      return;
    }
    for (let digit = next; digit <= size - remaining + 1 && digit <= sum; digit++) {
      visit(digit + 1, remaining - 1, sum - digit, mask | digitBit(digit));
    }
  }
  visit(1, count, total, 0);
  return combinations;
}

const KNIGHT_MOVES = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]] as const;

/** The cells a chess knight could jump to from `cell`. */
export function knightMoves(cell: number, size: number): number[] {
  const row = Math.floor(cell / size);
  const col = cell % size;
  return KNIGHT_MOVES
    .map(([down, across]) => [row + down, col + across])
    .filter(([r, c]) => r >= 0 && r < size && c >= 0 && c < size)
    .map(([r, c]) => r * size + c);
}

/** The total of the digits strictly between 1 and the largest digit in a full row or column. */
export function sandwichSum(digits: readonly number[], size: number): number {
  const low = digits.indexOf(1);
  const high = digits.indexOf(size);
  let sum = 0;
  for (let i = Math.min(low, high) + 1; i < Math.max(low, high); i++) sum += digits[i];
  return sum;
}

/** Digits must rise from the bulb to the tip, so each cell also has a lowest and a highest digit it can hold. */
function thermoRule(cells: readonly number[], size: number): VariantRule {
  const length = cells.length;
  return {
    cells,
    check(values, errors) {
      let bad = false;
      for (let i = 0; i < length; i++) {
        const digit = values[cells[i]];
        if (!digit) continue;
        if (digit < i + 1 || digit > size - (length - 1 - i)) {
          bad = true;
          errors?.add(cells[i]);
        }
        for (let j = 0; j < i; j++) {
          const earlier = values[cells[j]];
          // Every step up needs at least one more, so cells further apart need a bigger gap.
          if (earlier && digit - earlier < i - j) {
            bad = true;
            errors?.add(cells[i]).add(cells[j]);
          }
        }
        if (bad && !errors) return true;
      }
      return bad;
    },
  };
}

function arrowRule({ circle, shaft }: Arrow, size: number): VariantRule {
  const cells = [circle, ...shaft];
  return {
    cells,
    check(values, errors) {
      let sum = 0;
      let empty = 0;
      for (const cell of shaft) {
        if (values[cell]) sum += values[cell];
        else empty++;
      }
      const total = values[circle];
      // Each empty shaft cell will add at least 1.
      const bad = total ? (empty ? sum + empty > total : sum !== total) : sum + empty > size;
      if (bad && errors) {
        for (const cell of cells) {
          if (values[cell]) errors.add(cell);
        }
      }
      return bad;
    },
  };
}

function dotRule({ a, b, kind }: Dot): VariantRule {
  return {
    cells: [a, b],
    check(values, errors) {
      const first = values[a];
      const second = values[b];
      if (!first || !second) return false;
      const bad = kind === 'white' ? Math.abs(first - second) !== 1 : first !== second * 2 && second !== first * 2;
      if (bad) errors?.add(a).add(b);
      return bad;
    },
  };
}

function sandwichRule({ cells, sum }: Sandwich, size: number): VariantRule {
  return {
    cells,
    check(values, errors) {
      let low = -1;
      let high = -1;
      let placed = 0;
      for (let i = 0; i < cells.length; i++) {
        const digit = values[cells[i]];
        if (digit === 1) low = i;
        if (digit === size) high = i;
        if (digit) placed |= digitBit(digit);
      }
      if (low < 0 || high < 0) return false;
      const from = Math.min(low, high) + 1;
      const to = Math.max(low, high);
      let filled = 0;
      let empty = 0;
      for (let i = from; i < to; i++) {
        if (values[cells[i]]) filled += values[cells[i]];
        else empty++;
      }
      // The least and the most the empty cells could still add, from digits not yet in this line.
      let least = 0;
      let most = 0;
      let need = empty;
      for (let digit = 2; digit < size && need > 0; digit++) {
        if (!(placed & digitBit(digit))) { least += digit; need--; }
      }
      const short = need > 0;
      need = empty;
      for (let digit = size - 1; digit > 1 && need > 0; digit--) {
        if (!(placed & digitBit(digit))) { most += digit; need--; }
      }
      const bad = short || filled + least > sum || filled + most < sum;
      if (bad && errors) {
        for (let i = from - 1; i <= to; i++) {
          if (values[cells[i]]) errors.add(cells[i]);
        }
      }
      return bad;
    },
  };
}

const cellList = (text: string): number[] => text.split('-').map(Number);

export function compileAlternatePuzzle(mode: AlternateMode, id: string, data: AlternatePuzzleDefinition): AlternatePuzzle {
  const size = mode === 'mini-4' ? 4 : mode === 'mini-6' ? 6 : 9;
  const givens = Array.from(data.givens, Number);
  const solution = Array.from(data.solution, Number);
  const regions = data.regions ? Array.from(data.regions, Number) : regularRegions(size);
  const units = alternateCellUnits(mode, size, regions);
  const peerSets = Array.from({ length: size * size }, () => new Set<number>());
  const cageOf = Array<number>(size * size).fill(-1);
  const cages: Cage[] = [];
  for (const unit of units) {
    for (const cell of unit) {
      for (const other of unit) {
        if (cell !== other) peerSets[cell].add(other);
      }
    }
  }
  if (mode === 'anti-knight') {
    peerSets.forEach((set, cell) => {
      for (const other of knightMoves(cell, size)) set.add(other);
    });
  }
  if (data.cages) {
    const groups = new Map<string, number[]>();
    Array.from(data.cages).forEach((label, cell) => {
      let cells = groups.get(label);
      if (!cells) {
        cells = [];
        groups.set(label, cells);
      }
      cells.push(cell);
    });
    for (const cells of groups.values()) {
      const sum = cells.reduce((total, cell) => total + solution[cell], 0);
      for (const cell of cells) {
        cageOf[cell] = cages.length;
        for (const other of cells) {
          if (cell !== other) peerSets[cell].add(other);
        }
      }
      cages.push({ cells, sum, combinations: cageCombinations(size, cells.length, sum) });
    }
  }
  const peers = peerSets.map((set) => [...set]);

  const thermos = data.thermos ? data.thermos.split(',').map(cellList) : [];
  const arrows: Arrow[] = data.arrows ? data.arrows.split(',').map((entry) => {
    const [circle, shaft] = entry.split(':');
    return { circle: Number(circle), shaft: cellList(shaft) };
  }) : [];
  const dots: Dot[] = data.dots ? data.dots.split(',').map((entry) => {
    const [a, b] = cellList(entry.slice(1));
    return { a, b, kind: entry[0] === 'b' ? 'black' : 'white' };
  }) : [];
  // The rows come first in `units`, then the columns.
  const sandwiches: Sandwich[] = mode === 'sandwich'
    ? units.slice(0, size * 2).map((cells) => ({ cells, sum: sandwichSum(cells.map((cell) => solution[cell]), size) }))
    : [];
  const rules = [
    ...thermos.map((cells) => thermoRule(cells, size)),
    ...arrows.map((arrow) => arrowRule(arrow, size)),
    ...dots.map(dotRule),
    ...sandwiches.map((sandwich) => sandwichRule(sandwich, size)),
  ];
  const rulesOf = Array.from({ length: size * size }, () => [] as number[]);
  rules.forEach((rule, index) => {
    for (const cell of rule.cells) rulesOf[cell].push(index);
  });

  return { id, mode, size, givens, solution, regions, units, peers, cages, cageOf, thermos, arrows, dots, sandwiches, rules, rulesOf };
}

export function alternateConflicts(puzzle: AlternatePuzzle, values: readonly number[], showWrong: boolean): Set<number> {
  const errors = new Set<number>();
  for (let cell = 0; cell < values.length; cell++) {
    const digit = values[cell];
    if (digit && (showWrong && digit !== puzzle.solution[cell] || puzzle.peers[cell].some((peer) => values[peer] === digit))) {
      errors.add(cell);
    }
  }
  for (const cage of puzzle.cages) {
    let used = 0;
    for (const cell of cage.cells) {
      if (values[cell]) used |= digitBit(values[cell]);
    }
    if (cage.combinations.every((mask) => (mask & used) !== used)) {
      for (const cell of cage.cells) {
        if (values[cell]) errors.add(cell);
      }
    }
  }
  for (const rule of puzzle.rules) rule.check(values, errors);
  return errors;
}

/**
 * Count up to a small limit. Used to verify every bundled puzzle before release.
 * `maxNodes` stops a search that is taking too long; the count is then reported as `limit`,
 * which callers read as "not known to be unique".
 */
export function countAlternateSolutions(puzzle: AlternatePuzzle, limit = 2, maxNodes = Infinity): number {
  if (alternateConflicts(puzzle, puzzle.givens, false).size) return 0;
  const values = [...puzzle.givens];
  const completeMask = (1 << puzzle.size) - 1;
  let solutions = 0;
  let nodes = 0;

  function candidates(cell: number): number {
    let excluded = 0;
    for (const peer of puzzle.peers[cell]) {
      if (values[peer]) excluded |= digitBit(values[peer]);
    }
    let allowed = completeMask & ~excluded;
    const cage = puzzle.cages[puzzle.cageOf[cell]];
    if (cage) {
      let used = 0;
      for (const member of cage.cells) {
        if (values[member]) used |= digitBit(values[member]);
      }
      let fits = 0;
      for (const combination of cage.combinations) {
        if ((combination & used) === used) fits |= combination;
      }
      allowed &= fits;
    }
    const rules = puzzle.rulesOf[cell];
    if (!rules.length) return allowed;
    // Try each remaining digit against the variant's own rules.
    let kept = 0;
    for (let remaining = allowed; remaining; remaining &= remaining - 1) {
      const bit = remaining & -remaining;
      values[cell] = 32 - Math.clz32(bit);
      if (rules.every((rule) => !puzzle.rules[rule].check(values))) kept |= bit;
    }
    values[cell] = 0;
    return kept;
  }

  function visit(): void {
    if (++nodes > maxNodes) {
      solutions = limit;
      return;
    }
    let target = -1;
    let choices = 0;
    let minCount = puzzle.size + 1;
    for (let cell = 0; cell < values.length; cell++) {
      if (values[cell]) continue;
      const available = candidates(cell);
      if (!available) return;
      let count = 0;
      for (let remaining = available; remaining; remaining &= remaining - 1) count++;
      if (count < minCount) {
        minCount = count;
        target = cell;
        choices = available;
        if (count === 1) break;
      }
    }
    if (target === -1) {
      solutions++;
      return;
    }
    while (choices && solutions < limit) {
      const bit = choices & -choices;
      choices ^= bit;
      values[target] = 32 - Math.clz32(bit);
      visit();
    }
    values[target] = 0;
  }

  visit();
  return solutions;
}
