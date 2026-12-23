import { Animated, StyleSheet, View } from 'react-native';

import { Text } from './Text';
import { FONT } from './theme';

/**
 * The launch mark drawn in code: a blue tile holding a three by three board with one cell left
 * to solve. It matches assets/splash-mark.png, which the native launch screen shows first, to the
 * pixel, so the hand-over to this screen cannot be seen. Proportions are fractions of that 512 px
 * picture.
 */
const DIGITS = [5, 3, 7, 6, 0, 2, 1, 9, 8] as const;
/** The digits drawn white; the others are pale blue, as in the picture. */
const BRIGHT = new Set([5, 7, 1, 8]);
/** The digit that solves the board, which drops into the empty cell as loading finishes. */
export const SOLUTION = 4;

const P = (px: number) => px / 512;
const GRID_INSET = P(78);
const GRID_SIZE = P(356);
const BORDER = P(15);
const LINE = P(4);

interface SplashBoardProps {
  size: number;
  /** 0 to 1: the digits ripple in reading order as it runs. */
  wave: Animated.Value;
  /** 0 to 1: the solving digit appears over its last stretch. */
  solve: Animated.AnimatedInterpolation<number>;
}

export function SplashBoard({ size, wave, solve }: SplashBoardProps) {
  const line = Math.max(1, LINE * size);
  const border = Math.max(2, BORDER * size);
  // The three cells share what the border and the two lines leave, so rounding never overflows the grid.
  const cell = (GRID_SIZE * size - border * 2 - line * 2) / 3;
  const fontSize = Math.round(size * 0.205);
  let order = 0;
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.29 }]}>
      <View style={[styles.grid, {
        left: GRID_INSET * size, top: GRID_INSET * size, width: GRID_SIZE * size, height: GRID_SIZE * size,
        borderWidth: border, borderRadius: size * 0.055,
      }]}>
        {/* The thin pale lines between the cells, under the empty cell, which covers them. */}
        {[1, 2].map((n) => (
          <View key={`v${n}`} style={[styles.line, { top: 0, bottom: 0, width: line, left: n * cell + (n - 1) * line }]} />
        ))}
        {[1, 2].map((n) => (
          <View key={`h${n}`} style={[styles.line, { left: 0, right: 0, height: line, top: n * cell + (n - 1) * line }]} />
        ))}
        {[0, 1, 2].map((row) => (
          <View key={row} style={[styles.row, row > 0 && { marginTop: line }]}>
            {[0, 1, 2].map((column) => {
              const digit = DIGITS[row * 3 + column];
              const gap = column > 0 ? { marginLeft: line } : null;
              if (digit === 0) {
                return (
                  <View key={column} style={[{ width: cell, height: cell }, gap]}>
                    {/* The empty cell spills over the lines around it, as in the picture. */}
                    <View style={[styles.emptyCell, { margin: -line, borderRadius: size * 0.03 }]}>
                      <Animated.View style={[styles.dashes, {
                        width: cell * 0.62, height: cell * 0.62, borderRadius: size * 0.012, borderWidth: Math.max(1.5, size * 0.011),
                        opacity: solve.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                      }]} />
                      <Animated.View style={[StyleSheet.absoluteFill, styles.center, {
                        opacity: solve,
                        transform: [{ scale: solve.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.3, 1.15, 1] }) }],
                      }]}>
                        <Text allowFontScaling={false} style={[styles.digit, styles.solved, { fontSize, lineHeight: Math.round(fontSize * 1.15) }]}>{SOLUTION}</Text>
                      </Animated.View>
                    </View>
                  </View>
                );
              }
              const start = (order++) * 0.08;
              return (
                <View key={column} style={[styles.center, { width: cell, height: cell }, gap]}>
                  <Animated.Text
                    allowFontScaling={false}
                    style={[styles.digit, {
                      fontSize, lineHeight: Math.round(fontSize * 1.15),
                      color: BRIGHT.has(digit) ? '#FFFFFF' : '#B2C4FC',
                      transform: [{ scale: wave.interpolate({ inputRange: [start, start + 0.14, start + 0.3], outputRange: [1, 1.2, 1], extrapolate: 'clamp' }) }],
                    }]}>
                    {digit}
                  </Animated.Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: '#2449DD',
    backgroundImage: 'linear-gradient(135deg, #2D59EB 0%, #2449DD 50%, #1B39CB 100%)',
    overflow: 'hidden',
  },
  grid: { position: 'absolute', borderColor: '#FFFFFF' },
  line: { position: 'absolute', backgroundColor: '#94AAF8' },
  row: { flexDirection: 'row' },
  center: { alignItems: 'center', justifyContent: 'center' },
  emptyCell: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8EFFF' },
  dashes: { borderStyle: 'dashed', borderColor: '#1D4ADA' },
  digit: { fontFamily: FONT, fontWeight: '700', includeFontPadding: false, textAlign: 'center' },
  solved: { color: '#1D4ADA' },
});
