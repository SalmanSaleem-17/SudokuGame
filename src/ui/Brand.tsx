import { StyleSheet, View } from 'react-native';

import { Text } from './Text';
import { colors } from './theme';

/** The mark shown while the game starts. It is the same picture as the native launch screen. */
export const SPLASH_MARK = require('../../assets/splash-mark.png');

/**
 * The game's wordmark: "Sudoku" in slanted navy letters over an orange stroke.
 * `size` is the letter height in dp; the stroke scales with it.
 */
export function Wordmark({ size = 44 }: { size?: number }) {
  return (
    <View style={styles.wordmark} accessible accessibilityRole="header" accessibilityLabel="Sudoku Vault">
      <Text allowFontScaling={false} style={[styles.letters, { fontSize: size, lineHeight: size * 1.14 }]}>Sudoku</Text>
      {/* Only the lower edge of a wide ellipse shows, which draws a shallow curved stroke. */}
      <View style={[styles.strokeWindow, { height: size * 0.17, marginTop: -size * 0.1 }]}>
        <View style={[styles.stroke, { height: size * 1.3, borderWidth: Math.max(3, size * 0.1) }]} />
      </View>
    </View>
  );
}

/** The compact title in a game's header. */
export function BrandTitle({ compact = false }: { compact?: boolean }) {
  return <Wordmark size={compact ? 26 : 44} />;
}

const styles = StyleSheet.create({
  wordmark: { alignItems: 'center' },
  letters: {
    color: colors.text,
    fontWeight: '700',
    letterSpacing: -0.5,
    includeFontPadding: false,
    transform: [{ skewX: '-9deg' }],
  },
  strokeWindow: { width: '84%', overflow: 'hidden', transform: [{ rotate: '-3deg' }] },
  stroke: { position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: '50%', borderColor: colors.orange },
});
