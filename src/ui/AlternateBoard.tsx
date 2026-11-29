import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { digitBit } from '../game/alternateRules';
import type { AlternatePuzzle } from '../game/alternateRules';
import { useBoardPalette } from './boardTheme';
import type { BoardPalette } from './boardTheme';
import { Text } from './Text';
import { colors } from './theme';

/** Soft fills that tell the jigsaw regions of an Irregular board apart on a light board. */
const REGION_TINTS = ['#FBDDCB', '#E3D9F6', '#D9EBCB', '#CFE3F2', '#F8EDBF', '#F7D9E1', '#CFE8E4', '#EADFCF', '#DCE3F7'];
/** The two long diagonals of a Diagonal board on a light board. */
const DIAGONAL_TINT = '#DAD6F4';

/** True for board themes with pale cells, where the soft fills above read well. */
function isLightBoard(palette: BoardPalette): boolean {
  const value = parseInt(palette.cell.slice(1), 16);
  // Perceived brightness of the cell colour, 0 to 255.
  return ((value >> 16) & 255) * 0.299 + ((value >> 8) & 255) * 0.587 + (value & 255) * 0.114 > 150;
}

interface BoardProps {
  puzzle: AlternatePuzzle;
  edge: number;
  values: readonly number[];
  notes: readonly number[];
  selected: number | null;
  highlightDigit: number;
  errors: ReadonlySet<number>;
  disabled?: boolean;
  onSelect: (cell: number) => void;
}

export const AlternateBoard = memo(function AlternateBoard({
  puzzle, edge, values, notes, selected, highlightDigit, errors, disabled = false, onSelect,
}: BoardProps) {
  const palette = useBoardPalette();
  const light = isLightBoard(palette);
  const { size, regions, cageOf, cages } = puzzle;
  const frame = 3;
  // Sandwich clues sit outside the grid, in a strip along its top and its left side.
  const gutter = puzzle.sandwiches.length ? Math.round(edge * 0.075) : 0;
  const boardEdge = edge - gutter;
  const cellEdge = (boardEdge - frame * 2) / size;
  const marks = useMemo(() => describeMarks(puzzle), [puzzle]);
  const peers = selected !== null ? puzzle.peers[selected] : [];
  const boundary = (cell: number, other: number) => regions[cell] !== regions[other] ? 2 : StyleSheet.hairlineWidth;
  const rows = Array.from({ length: size }, (_, row) => (
    <View key={row} style={styles.row}>
      {Array.from({ length: size }, (_, col) => {
        const cell = row * size + col;
        const cage = cageOf[cell];
        const total = cage >= 0 && cages[cage].cells[0] === cell ? cages[cage].sum : undefined;
        const diagonal = puzzle.mode === 'diagonal' && (row === col || row + col === size - 1);
        // Dark themes keep their own two-tone shading; light ones get the softer fills.
        const fill = !light ? (regions[cell] % 2 ? palette.alternate : palette.cell)
          : diagonal ? DIAGONAL_TINT
            : puzzle.mode === 'irregular' ? REGION_TINTS[regions[cell] % REGION_TINTS.length]
              : regions[cell] % 2 ? palette.alternate : palette.cell;
        return (
          <AlternateCell
            key={cell}
            cell={cell}
            size={size}
            edge={cellEdge}
            value={values[cell]}
            notes={notes[cell]}
            given={puzzle.givens[cell] > 0}
            selected={cell === selected}
            peer={peers.includes(cell)}
            matched={highlightDigit > 0 && values[cell] === highlightDigit}
            error={errors.has(cell)}
            disabled={disabled}
            fill={fill}
            diagonal={diagonal}
            marks={marks[cell]}
            cage={cage}
            sum={cage >= 0 ? cages[cage].sum : undefined}
            cageTotal={total}
            cageTop={cage >= 0 && (row === 0 || cageOf[cell - size] !== cage)}
            cageBottom={cage >= 0 && (row === size - 1 || cageOf[cell + size] !== cage)}
            cageLeft={cage >= 0 && (col === 0 || cageOf[cell - 1] !== cage)}
            cageRight={cage >= 0 && (col === size - 1 || cageOf[cell + 1] !== cage)}
            rightWidth={col < size - 1 ? boundary(cell, cell + 1) : 0}
            bottomWidth={row < size - 1 ? boundary(cell, cell + size) : 0}
            onSelect={onSelect}
            palette={palette}
          />
        );
      })}
    </View>
  ));
  const board = (
    <View
      accessibilityLabel={`${size} by ${size} Sudoku board`}
      style={[styles.board, { width: boardEdge, height: boardEdge, borderWidth: frame, borderColor: palette.frame }]}>
      {rows}
      <Decorations puzzle={puzzle} cell={cellEdge} light={light} />
    </View>
  );
  if (!gutter) return board;

  const selectedRow = selected === null ? -1 : Math.floor(selected / size);
  const selectedCol = selected === null ? -1 : selected % size;
  const clueSize = Math.min(15, Math.max(10, Math.round(gutter * 0.52)));
  return (
    <View style={[styles.sandwich, { width: edge, height: edge }]}>
      {puzzle.sandwiches.map(({ sum }, index) => {
        const column = index >= size;
        const line = column ? index - size : index;
        const offset = gutter + frame + line * cellEdge;
        const current = line === (column ? selectedCol : selectedRow);
        return (
          <Text
            key={index}
            allowFontScaling={false}
            accessibilityLabel={`${column ? 'Column' : 'Row'} ${line + 1}, sandwich total ${sum}`}
            style={[
              styles.clue,
              column ? { left: offset, top: 0, width: cellEdge, height: gutter, lineHeight: gutter }
                : { left: 0, top: offset, width: gutter, height: cellEdge, lineHeight: cellEdge },
              { fontSize: clueSize, color: current ? colors.accent : colors.text },
            ]}>
            {sum}
          </Text>
        );
      })}
      <View style={{ position: 'absolute', left: gutter, top: gutter }}>{board}</View>
    </View>
  );
});

/** What a screen reader adds for each cell about the thermometers, arrows and dots it belongs to. */
function describeMarks(puzzle: AlternatePuzzle): string[] {
  const labels = Array<string>(puzzle.givens.length).fill('');
  for (const cells of puzzle.thermos) {
    cells.forEach((cell, step) => { labels[cell] += `, thermometer step ${step + 1} of ${cells.length}`; });
  }
  for (const { circle, shaft } of puzzle.arrows) {
    labels[circle] += ', arrow total';
    for (const cell of shaft) labels[cell] += ', on an arrow';
  }
  for (const { a, b, kind } of puzzle.dots) {
    labels[a] += `, ${kind} dot ${b === a + 1 ? 'to the right' : 'below'}`;
  }
  return labels;
}

interface Point {
  x: number;
  y: number;
}

/** A straight stroke between two points, drawn as a turned bar. */
function Stroke({ from, to, thickness, color }: { from: Point; to: Point; thickness: number; color: string }) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) + thickness;
  return (
    <View style={{
      position: 'absolute', left: (from.x + to.x) / 2 - length / 2, top: (from.y + to.y) / 2 - thickness / 2, width: length, height: thickness,
      borderRadius: thickness / 2, backgroundColor: color,
      transform: [{ rotate: `${(Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI}deg` }],
    }} />
  );
}

/** Thermometers, arrows and dots, drawn over the grid. Touches pass through to the cells. */
const Decorations = memo(function Decorations({ puzzle, cell, light }: { puzzle: AlternatePuzzle; cell: number; light: boolean }) {
  const { size, thermos, arrows, dots } = puzzle;
  if (!thermos.length && !arrows.length && !dots.length) return null;
  const centre = (index: number): Point => ({ x: (index % size + 0.5) * cell, y: (Math.floor(index / size) + 0.5) * cell });
  const thermoColor = light ? '#F5821F' : '#FFFFFF';
  const arrowColor = light ? '#1D4ADA' : '#C9D6FB';
  const bulb = cell * 0.72;
  const ring = cell * 0.78;
  const line = Math.max(2, cell * 0.07);
  const dot = Math.max(7, cell * 0.27);
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      {thermos.length > 0 && (
        // The shapes are solid and the whole layer is faded, so joints do not show as darker patches.
        <View needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, { opacity: light ? 0.36 : 0.28 }]}>
          {thermos.map((cells, index) => {
            const start = centre(cells[0]);
            return [
              <View key={`b${index}`} style={{
                position: 'absolute', left: start.x - bulb / 2, top: start.y - bulb / 2, width: bulb, height: bulb, borderRadius: bulb / 2, backgroundColor: thermoColor,
              }} />,
              ...cells.slice(1).map((next, step) => (
                <Stroke key={`s${index}-${step}`} from={centre(cells[step])} to={centre(next)} thickness={cell * 0.3} color={thermoColor} />
              )),
            ];
          })}
        </View>
      )}
      {arrows.length > 0 && (
        // Faded like the thermometers, so a shaft that runs through a digit does not strike it out.
        <View needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, { opacity: light ? 0.42 : 0.5 }]}>
          {arrows.map(({ circle, shaft }, index) => {
            const points = [circle, ...shaft].map(centre);
            const first = points[0];
            const second = points[1];
            const reach = Math.hypot(second.x - first.x, second.y - first.y);
            // The shaft starts at the rim of the circle and ends a little past the centre of its last cell.
            points[0] = { x: first.x + ((second.x - first.x) / reach) * (ring / 2), y: first.y + ((second.y - first.y) / reach) * (ring / 2) };
            const last = points[points.length - 1];
            const before = points[points.length - 2];
            const angle = Math.atan2(last.y - before.y, last.x - before.x);
            const tip = { x: last.x + Math.cos(angle) * cell * 0.24, y: last.y + Math.sin(angle) * cell * 0.24 };
            points[points.length - 1] = tip;
            const barb = (turn: number): Point => ({ x: tip.x + Math.cos(angle + Math.PI + turn) * cell * 0.3, y: tip.y + Math.sin(angle + Math.PI + turn) * cell * 0.3 });
            return [
              <View key={`c${index}`} style={{
                position: 'absolute', left: first.x - ring / 2, top: first.y - ring / 2, width: ring, height: ring, borderRadius: ring / 2,
                borderWidth: line, borderColor: arrowColor,
              }} />,
              ...points.slice(1).map((next, step) => <Stroke key={`s${index}-${step}`} from={points[step]} to={next} thickness={line} color={arrowColor} />),
              <Stroke key={`l${index}`} from={tip} to={barb(0.5)} thickness={line} color={arrowColor} />,
              <Stroke key={`r${index}`} from={tip} to={barb(-0.5)} thickness={line} color={arrowColor} />,
            ];
          })}
        </View>
      )}
      {dots.map(({ a, b, kind }) => {
        const from = centre(a);
        const to = centre(b);
        return (
          <View key={`${a}-${b}`} style={{
            position: 'absolute', left: (from.x + to.x) / 2 - dot / 2, top: (from.y + to.y) / 2 - dot / 2, width: dot, height: dot, borderRadius: dot / 2,
            borderWidth: 1.5, backgroundColor: kind === 'white' ? '#FFFFFF' : '#0B1440', borderColor: kind === 'white' ? '#0B1440' : '#FFFFFF',
          }} />
        );
      })}
    </View>
  );
});

interface CellProps {
  cell: number;
  size: number;
  edge: number;
  value: number;
  notes: number;
  given: boolean;
  selected: boolean;
  peer: boolean;
  matched: boolean;
  error: boolean;
  disabled: boolean;
  /** The cell's resting colour, before selection, matches and errors. */
  fill: string;
  diagonal: boolean;
  /** Spoken note about the thermometer, arrow or dots the cell belongs to, or an empty string. */
  marks: string;
  cage: number;
  sum: number | undefined;
  cageTotal: number | undefined;
  cageTop: boolean;
  cageBottom: boolean;
  cageLeft: boolean;
  cageRight: boolean;
  rightWidth: number;
  bottomWidth: number;
  palette: BoardPalette;
  onSelect: (cell: number) => void;
}

const AlternateCell = memo(function AlternateCell({
  cell, size, edge, value, notes, given, selected, peer, matched, error, disabled,
  fill, diagonal, marks, cage, sum, cageTotal, cageTop, cageBottom, cageLeft, cageRight,
  rightWidth, bottomWidth, palette, onSelect,
}: CellProps) {
  const digits = Array.from({ length: size }, (_, digit) => digit + 1);
  const notesLabel = notes ? `, notes ${digits.filter((digit) => notes & digitBit(digit)).join(' ')}` : '';
  const extra = (sum !== undefined ? `, cage ${cage + 1}, total ${sum}` : '')
    + (diagonal ? ', diagonal' : '') + marks + (error ? ', conflict' : '');
  const contentLabel = value ? `${value}, ${given ? 'given' : 'your entry'}` : `empty${notesLabel}`;
  const backgroundColor = selected ? palette.selected
    : error ? palette.errorCell
    : matched ? palette.match
    : peer ? palette.peer
    : fill;
  const digitColor = selected ? error ? palette.selectedError : palette.selectedText
    : error ? palette.error
    : matched ? palette.matchText
    : given ? palette.text : palette.entry;
  const markColor = selected ? palette.selectedText : palette.hint;
  const totalSize = Math.min(13, Math.max(8, Math.round(edge * 0.31)));
  const noteColumns = size === 4 ? 2 : 3;
  const noteRows = Math.ceil(size / noteColumns);
  return (
    <Pressable
      onPress={() => onSelect(cell)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`Row ${Math.floor(cell / size) + 1}, column ${cell % size + 1}, ${contentLabel}${extra}`}
      accessibilityState={{ selected, disabled }}
      style={[
        styles.cell,
        {
          backgroundColor,
          borderRightWidth: rightWidth,
          borderRightColor: rightWidth > 1 ? palette.frame : palette.line,
          borderBottomWidth: bottomWidth,
          borderBottomColor: bottomWidth > 1 ? palette.frame : palette.line,
        },
      ]}>
      {selected && <View pointerEvents="none" style={[styles.selection, { borderColor: palette.selection }]} />}
      {cage >= 0 && (
        <View
          pointerEvents="none"
          style={[
            styles.cage,
            {
              top: cageTop ? 2 : 0,
              bottom: cageBottom ? 2 : -bottomWidth,
              left: cageLeft ? 2 : 0,
              right: cageRight ? 2 : -rightWidth,
              borderColor: markColor,
              borderTopWidth: cageTop ? 1.5 : 0,
              borderBottomWidth: cageBottom ? 1.5 : 0,
              borderLeftWidth: cageLeft ? 1.5 : 0,
              borderRightWidth: cageRight ? 1.5 : 0,
            },
          ]}
        />
      )}
      {cageTotal !== undefined && (
        <Text accessible={false} allowFontScaling={false} style={[styles.total, { color: markColor, fontSize: totalSize }]}>{cageTotal}</Text>
      )}
      {diagonal && <View pointerEvents="none" style={[styles.diagonal, { backgroundColor: markColor }]} />}
      {value ? (
        <Text
          allowFontScaling={false}
          style={[
            styles.number,
            {
              color: digitColor,
              fontSize: edge * (cageTotal === undefined ? 0.58 : 0.51),
              fontWeight: given ? '700' : '500',
              marginTop: cageTotal === undefined ? 0 : totalSize - 1,
              textDecorationLine: error ? 'underline' : 'none',
            },
          ]}>
          {value}
        </Text>
      ) : notes ? (
        <View
          accessible={false}
          style={[
            styles.notes,
            { width: edge * 0.82, height: edge * (cageTotal === undefined ? 0.80 : 0.62), marginTop: cageTotal === undefined ? 0 : totalSize - 1 },
          ]}>
          {digits.map((digit) => (
            <Text
              key={digit}
              allowFontScaling={false}
              style={[
                styles.note,
                {
                  width: `${100 / noteColumns}%`,
                  height: `${100 / noteRows}%`,
                  fontSize: edge * (cageTotal === undefined ? 0.24 : 0.19),
                  color: selected ? palette.selectedText : palette.notes,
                },
              ]}>
              {notes & digitBit(digit) ? digit : ''}
            </Text>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  board: { overflow: 'hidden', borderRadius: 8, alignSelf: 'center' },
  row: { flexDirection: 'row', flex: 1 },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  selection: { ...StyleSheet.absoluteFill, borderWidth: 1.5, borderRadius: 2 },
  cage: { position: 'absolute' },
  sandwich: { alignSelf: 'center' },
  clue: { position: 'absolute', textAlign: 'center', fontWeight: '700', includeFontPadding: false, fontVariant: ['tabular-nums'] },
  total: { position: 'absolute', top: 2, left: 4, fontWeight: '800', includeFontPadding: false, fontVariant: ['tabular-nums'] },
  diagonal: { position: 'absolute', left: 3, top: 3, width: 4, height: 4, borderRadius: 2 },
  number: { includeFontPadding: false, textAlign: 'center', fontVariant: ['tabular-nums'] },
  notes: { flexDirection: 'row', flexWrap: 'wrap' },
  note: { includeFontPadding: false, fontWeight: '600', textAlign: 'center' },
});
