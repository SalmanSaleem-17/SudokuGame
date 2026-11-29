import { StyleSheet, View } from 'react-native';

import type { BoardTheme } from '../game/settings';
import { BOARD_PALETTES } from './boardTheme';
import { Text } from './Text';

/** The clues of the sample game, row by row. A dot is an empty cell. */
const GIVENS = '5...9...3..7....6.4....82....1.5...9.6...3....9....47.8..2....5.3.....1.1....6..4';
/** Digits the player has entered, by cell. The one at cell 19 repeats a clue in its row, so it shows as a mistake. */
const ENTRIES: Record<number, number> = { 1: 2, 9: 9, 19: 4, 40: 7, 53: 1, 61: 3 };
const SELECTED = 40;
const MISTAKE = 19;
const HINTED = 58;
/** A cell holding pencil marks instead of a digit. */
const NOTED = 67;
const NOTES = [1, 4, 6];

const rowOf = (cell: number) => Math.floor(cell / 9);
const colOf = (cell: number) => cell % 9;
const boxOf = (cell: number) => Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3);

/**
 * A 9 × 9 game in one theme's colours, as it looks mid-play: clues, entries, the selected
 * cell with its row, column and box, matching digits, a mistake, a hinted cell and notes.
 * It is a picture only and cannot be played.
 */
export function ThemeBoard({ theme, size }: { theme: BoardTheme; size: number }) {
  const palette = BOARD_PALETTES[theme];
  const frame = 3;
  const cell = (size - frame * 2) / 9;
  const chosen = ENTRIES[SELECTED];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.board, { width: size, height: size, borderWidth: frame, borderColor: palette.frame, backgroundColor: palette.cell }]}>
      {Array.from({ length: 9 }, (_, row) => (
        <View key={row} style={styles.row}>
          {Array.from({ length: 9 }, (__, col) => {
            const index = row * 9 + col;
            const given = GIVENS[index] === '.' ? 0 : Number(GIVENS[index]);
            const value = given || ENTRIES[index] || 0;
            const selected = index === SELECTED;
            const mistake = index === MISTAKE;
            const matched = !selected && value === chosen;
            const peer = row === rowOf(SELECTED) || col === colOf(SELECTED) || boxOf(index) === boxOf(SELECTED);
            const backgroundColor = selected ? palette.selected
              : mistake ? palette.errorCell
                : matched ? palette.match
                  : index === HINTED ? palette.hintCell
                    : peer ? palette.peer
                      : boxOf(index) % 2 ? palette.alternate : palette.cell;
            const color = selected ? palette.selectedText
              : mistake ? palette.error
                : matched ? palette.matchText
                  : given ? palette.text : palette.entry;
            const boxRight = col % 3 === 2 && col < 8;
            const boxBottom = row % 3 === 2 && row < 8;
            return (
              <View key={col} style={[styles.cell, {
                backgroundColor,
                borderRightWidth: col === 8 ? 0 : boxRight ? 2 : StyleSheet.hairlineWidth,
                borderRightColor: boxRight ? palette.frame : palette.line,
                borderBottomWidth: row === 8 ? 0 : boxBottom ? 2 : StyleSheet.hairlineWidth,
                borderBottomColor: boxBottom ? palette.frame : palette.line,
              }]}>
                {selected && <View style={[styles.selection, { borderColor: palette.selection }]} />}
                {value ? (
                  <Text allowFontScaling={false} style={[styles.digit, {
                    color, fontSize: cell * 0.58, lineHeight: cell * 0.76, fontWeight: given ? '700' : '500',
                    textDecorationLine: mistake ? 'underline' : 'none',
                  }]}>
                    {value}
                  </Text>
                ) : index === NOTED ? (
                  <Text allowFontScaling={false} style={[styles.notes, { color: palette.notes, fontSize: cell * 0.24, lineHeight: cell * 0.3 }]}>{NOTES.join(' ')}</Text>
                ) : index === HINTED ? (
                  <View style={[styles.hint, { width: cell * 0.22, height: cell * 0.22, borderRadius: cell * 0.11, backgroundColor: palette.hint }]} />
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { overflow: 'hidden', borderRadius: 8, alignSelf: 'center' },
  row: { flex: 1, flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  selection: { ...StyleSheet.absoluteFill, borderWidth: 1.5, borderRadius: 2 },
  digit: { includeFontPadding: false, textAlign: 'center', fontVariant: ['tabular-nums'] },
  notes: { includeFontPadding: false, fontWeight: '600', textAlign: 'center' },
  hint: {},
});
