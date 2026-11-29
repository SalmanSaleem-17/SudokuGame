/**
 * How-to-play guides for the Sudoku variants. Each card can select a cell on a real
 * puzzle of that variant, so the board highlights exactly the cells the rule is about.
 */
import { ALTERNATE_MODES, getAlternatePuzzle } from './alternate';
import type { AlternatePuzzle } from './alternateRules';

export const VARIANT_MODES = ['diagonal', 'killer', 'irregular', 'thermo', 'arrow', 'kropki', 'anti-knight', 'sandwich'] as const;
export type VariantMode = (typeof VARIANT_MODES)[number];

export function isVariantMode(value: unknown): value is VariantMode {
  return VARIANT_MODES.some((mode) => mode === value);
}

export interface GuideCard {
  title: string;
  body: string;
  caption: string;
  /** Cell to select on the example board, or null to show the board plainly. */
  selected: number | null;
}

export interface VariantGuide {
  mode: VariantMode;
  name: string;
  puzzle: AlternatePuzzle;
  cards: GuideCard[];
}

const digitsIn = (mask: number): number[] => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => mask & (1 << (digit - 1)));

function joinDigits(digits: readonly number[]): string {
  return digits.length <= 1 ? digits.join('') : `${digits.slice(0, -1).join(', ')} and ${digits[digits.length - 1]}`;
}

/** The first empty cell matching the test, or any matching cell when none is empty. */
function pick(puzzle: AlternatePuzzle, test: (cell: number) => boolean): number {
  const cells = puzzle.givens.map((_, cell) => cell).filter(test);
  return cells.find((cell) => puzzle.givens[cell] === 0) ?? cells[0] ?? 0;
}

function diagonalCards(puzzle: AlternatePuzzle): GuideCard[] {
  const { size } = puzzle;
  const centre = Math.floor((size * size) / 2);
  const onMain = (cell: number) => Math.floor(cell / size) === cell % size && cell !== centre;
  return [
    {
      title: 'Classic rules, plus two diagonals',
      body: 'Fill every row, column and 3 × 3 box with 1–9, exactly as in classic Sudoku. The two long diagonals, marked with dots, must also hold 1–9 once each.',
      caption: 'Dotted cells are on a diagonal.',
      selected: null,
    },
    {
      title: 'A diagonal is one more line',
      body: 'The selected cell sits on a diagonal. The highlighted cells are everything it must differ from: its row, its column, its box and the whole diagonal.',
      caption: 'In a game, tap any cell to see what it must differ from.',
      selected: pick(puzzle, onMain),
    },
    {
      title: 'The centre belongs to both',
      body: 'The centre cell is on both diagonals, so it is checked against more cells than any other. Cells near the centre are often the easiest place to start.',
      caption: 'Both diagonals cross here.',
      selected: centre,
    },
    {
      title: 'Solving tips',
      body: 'When a digit is already on a diagonal, cross it off for every other cell on that diagonal. Check the diagonals whenever a row, column and box are not enough to settle a cell.',
      caption: 'Notes help: jot down what still fits.',
      selected: null,
    },
  ];
}

function killerCards(puzzle: AlternatePuzzle): GuideCard[] {
  const bySize = [...puzzle.cages].filter((cage) => cage.cells.length >= 2).sort((a, b) => a.cells.length - b.cells.length);
  const small = bySize[0];
  // A cage whose total can be made only one way is the natural starting point.
  const tight = bySize.find((cage) => cage.combinations.length === 1);
  return [
    {
      title: 'Cages and totals',
      body: 'Dashed outlines are cages. The small number in a cage is the total its digits must add up to. Rows, columns and boxes still use 1–9 once each.',
      caption: 'Each total sits in the first cell of its cage.',
      selected: null,
    },
    {
      title: 'No repeats inside a cage',
      body: 'Digits in a cage must all be different, even when the cage crosses two boxes. The highlighted cells show the selected cell’s cage along with its row, column and box.',
      caption: 'A cage is one more group that cannot repeat a digit.',
      selected: small ? small.cells[0] : null,
    },
    tight
      ? {
        title: 'Start with cages that have one answer',
        body: `This cage has ${tight.cells.length} cells and totals ${tight.sum}. Only ${joinDigits(digitsIn(tight.combinations[0]))} add up to that, so those digits go here in some order.`,
        caption: 'Very small and very large totals have the fewest options.',
        selected: tight.cells[0],
      }
      : {
        title: 'Start with cages that have one answer',
        body: 'Some totals can be made only one way. Two cells totalling 3 must be 1 and 2; two cells totalling 17 must be 8 and 9. Fill those cages in your notes first.',
        caption: 'Very small and very large totals have the fewest options.',
        selected: null,
      },
    {
      title: 'Solving tips',
      body: 'Every row, column and box adds up to 45. If the cages inside a box cover all but one cell, subtract their totals from 45 to find that cell. Use notes to track which digits a cage can still take.',
      caption: 'Killer puzzles may start with few or no digits.',
      selected: null,
    },
  ];
}

function irregularCards(puzzle: AlternatePuzzle): GuideCard[] {
  const { size, regions } = puzzle;
  // The region that reaches across the most rows shows the idea best.
  const rowsOf = (region: number) => new Set(regions.flatMap((r, cell) => (r === region ? [Math.floor(cell / size)] : []))).size;
  const widest = [...new Set(regions)].sort((a, b) => rowsOf(b) - rowsOf(a))[0];
  const first = pick(puzzle, (cell) => regions[cell] !== widest);
  return [
    {
      title: 'Nine shapes instead of nine boxes',
      body: 'Rows and columns work as in classic Sudoku. Instead of 3 × 3 boxes, the board is cut into nine outlined regions of different shapes, and each region holds 1–9 once.',
      caption: 'Thick lines mark the regions.',
      selected: null,
    },
    {
      title: 'Follow the outline',
      body: 'The highlighted cells are the selected cell’s row, column and region. A region is not a square, so trace its outline rather than counting three across and three down.',
      caption: 'In a game, tap any cell to see its region.',
      selected: first,
    },
    {
      title: 'Long regions reach far',
      body: 'A region that winds across the board rules a digit out in many rows and columns at once. Look for a digit that can fit only one cell of a region.',
      caption: 'This region crosses several rows.',
      selected: pick(puzzle, (cell) => regions[cell] === widest),
    },
    {
      title: 'Solving tips',
      body: 'Start where a row or column crosses a region in just one or two empty cells. After placing a digit, re-check the three groups it belongs to: its row, its column and its region.',
      caption: 'Notes help: jot down what still fits.',
      selected: null,
    },
  ];
}

const CLASSIC = 'Fill every row, column and 3 × 3 box with 1–9, exactly as in classic Sudoku.';

function thermoCards(puzzle: AlternatePuzzle): GuideCard[] {
  const longest = [...puzzle.thermos].sort((a, b) => b.length - a.length)[0];
  const length = longest.length;
  return [
    {
      title: 'Classic rules, plus thermometers',
      body: `${CLASSIC} Along each thermometer, digits get larger as you move from the round bulb to the tip.`,
      caption: 'Every thermometer starts at its round bulb.',
      selected: null,
    },
    {
      title: 'Read from the bulb',
      body: 'Each digit must be greater than the one before it, even when the thermometer bends or points downward. Digits may skip numbers: 2, then 4, then 7 is a valid thermometer.',
      caption: 'The selected cell is a bulb, the lowest digit on its thermometer.',
      selected: longest[0],
    },
    {
      title: 'Count the cells',
      body: `This thermometer has ${length} cells. Its bulb can be at most ${puzzle.size - (length - 1)}, because ${length - 1} larger digits must fit after it, and its tip must be at least ${length}.`,
      caption: 'The selected cell is the tip. Longer thermometers leave fewer choices.',
      selected: longest[length - 1],
    },
    {
      title: 'Solving tips',
      body: 'If the tip of a four-cell thermometer is 4, the whole thermometer must read 1, 2, 3, 4. Each time you place a digit on a thermometer, the cells before it must be smaller and the cells after it larger.',
      caption: 'Notes help: jot down what still fits.',
      selected: null,
    },
  ];
}

function arrowCards(puzzle: AlternatePuzzle): GuideCard[] {
  const [first] = puzzle.arrows;
  const long = puzzle.arrows.find((arrow) => arrow.shaft.length > 2) ?? first;
  return [
    {
      title: 'Classic rules, plus arrows',
      body: `${CLASSIC} Add the digits along each arrow’s shaft: their total must equal the digit in the circle.`,
      caption: 'The circle holds the answer to the sum.',
      selected: null,
    },
    {
      title: 'The circle is the total',
      body: 'Count every cell on the shaft once, including the cell with the arrowhead. A circle holding 7 can point through 3 and 4, because 3 + 4 = 7.',
      caption: 'The selected cell is a circle.',
      selected: first.circle,
    },
    {
      title: 'Longer shafts need bigger circles',
      body: `This arrow has ${long.shaft.length} cells on its shaft, so its circle is at least ${long.shaft.length}. Digits may repeat along a shaft, but only when the cells are not in the same row, column or box.`,
      caption: 'The selected cell is the first cell of a shaft.',
      selected: long.shaft[0],
    },
    {
      title: 'Solving tips',
      body: 'If a circle is 7 and one of its two shaft cells is 3, the other must be 4. With both shaft cells empty in the same row, the pairs for 7 are 1 and 6, 2 and 5, or 3 and 4, in either order.',
      caption: 'Small circles have the fewest options.',
      selected: null,
    },
  ];
}

function kropkiCards(puzzle: AlternatePuzzle): GuideCard[] {
  const beside = (kind: 'white' | 'black') => {
    const dot = puzzle.dots.find((entry) => entry.kind === kind);
    return dot ? (puzzle.givens[dot.a] === 0 ? dot.a : dot.b) : null;
  };
  return [
    {
      title: 'Classic rules, plus dots',
      body: `${CLASSIC} A dot on the edge between two neighbouring cells tells you how their digits relate.`,
      caption: 'Either of the two cells can hold the larger digit.',
      selected: null,
    },
    {
      title: 'White dots: one apart',
      body: 'A white dot joins two digits that differ by exactly 1, such as 4 and 5 or 8 and 9. It does not say which of the two cells holds the larger digit.',
      caption: 'The selected cell touches a white dot.',
      selected: beside('white'),
    },
    {
      title: 'Black dots: one is double',
      body: 'A black dot joins two digits where one is exactly double the other. The only pairs are 1 and 2, 2 and 4, 3 and 6, or 4 and 8, so 5, 7 and 9 never sit beside a black dot.',
      caption: 'The selected cell touches a black dot.',
      selected: beside('black'),
    },
    {
      title: 'No dot, no clue',
      body: 'Only some pairs are marked, so draw no conclusion from an edge without a dot. The pair 1 and 2 fits both rules and may carry either dot. If a cell beside a black dot holds 6, the other must be 3.',
      caption: 'Start with the black dots: they have the fewest pairs.',
      selected: null,
    },
  ];
}

function antiKnightCards(puzzle: AlternatePuzzle): GuideCard[] {
  return [
    {
      title: 'Classic rules, plus the knight',
      body: `${CLASSIC} In addition, two cells a chess knight’s move apart can never hold the same digit.`,
      caption: 'Nothing extra is drawn on the board.',
      selected: null,
    },
    {
      title: 'The knight’s move',
      body: 'A knight moves two cells in one direction and one cell sideways, in an L shape. The highlighted cells are every knight’s move from the selected cell, along with its row, column and box.',
      caption: 'In a game, tap any cell to see what it must differ from.',
      selected: Math.floor((puzzle.size * puzzle.size) / 2),
    },
    {
      title: 'It reaches across boxes',
      body: 'The rule applies across the whole board, including across box lines. A digit in a corner rules itself out in only two extra cells, while a digit near the centre rules itself out in eight.',
      caption: 'Corner cells have the fewest knight’s moves.',
      selected: 0,
    },
    {
      title: 'Solving tips',
      body: 'Pick a given digit, trace every knight’s move from its cell, and cross that digit off at each landing cell. This often leaves a digit only one place in a neighbouring box.',
      caption: 'Notes help: jot down what still fits.',
      selected: null,
    },
  ];
}

function sandwichCards(puzzle: AlternatePuzzle): GuideCard[] {
  const { size, sandwiches } = puzzle;
  const rows = sandwiches.slice(0, size);
  const largest = [...rows].sort((a, b) => b.sum - a.sum)[0];
  const smallest = [...sandwiches].sort((a, b) => a.sum - b.sum)[0];
  const line = sandwiches.indexOf(smallest) < size ? 'row' : 'column';
  const firstEmpty = (cells: readonly number[]) => cells.find((cell) => puzzle.givens[cell] === 0) ?? cells[0];
  return [
    {
      title: 'Classic rules, plus outside clues',
      body: `${CLASSIC} Each number outside the grid is the total of the digits between the 1 and the 9 in that row or column.`,
      caption: 'Row clues are on the left, column clues along the top.',
      selected: null,
    },
    {
      title: 'Only what lies between',
      body: 'Find the 1 and the 9, then add only the digits strictly between them. The 9 may come before the 1. A row that reads 1, 3, 7, 9 in a line has the clue 10.',
      caption: `The clue for the selected cell’s row is ${largest.sum}.`,
      selected: firstEmpty(largest.cells),
    },
    {
      title: 'Clues of 0 and 35',
      body: 'A clue of 0 means the 1 and the 9 sit side by side. A clue of 35 means they are at opposite ends, because all seven digits from 2 to 8 lie between them.',
      caption: `The selected cell’s ${line} has the smallest clue on the board, ${smallest.sum}.`,
      selected: firstEmpty(smallest.cells),
    },
    {
      title: 'Solving tips',
      body: 'Small clues have few answers: 2 needs just a 2 between the 1 and the 9, and 5 needs a 5, or a 2 and a 3. The digits outside the 1 and the 9 always add up to 35 minus the clue.',
      caption: 'Start with the smallest and the largest clues.',
      selected: null,
    },
  ];
}

const CARDS: Record<VariantMode, (puzzle: AlternatePuzzle) => GuideCard[]> = {
  diagonal: diagonalCards,
  killer: killerCards,
  irregular: irregularCards,
  thermo: thermoCards,
  arrow: arrowCards,
  kropki: kropkiCards,
  'anti-knight': antiKnightCards,
  sandwich: sandwichCards,
};

export function variantGuide(mode: VariantMode): VariantGuide {
  const puzzle = getAlternatePuzzle(mode, 0);
  return { mode, name: ALTERNATE_MODES[mode].name, puzzle, cards: CARDS[mode](puzzle) };
}
