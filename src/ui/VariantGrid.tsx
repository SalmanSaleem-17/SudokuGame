import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { ALTERNATE_MODES } from '../game/alternate';
import { VARIANT_MODES, type VariantMode } from '../game/variantGuides';
import { VariantPreview } from './art';
import { Text } from './Text';
import { colors, gradients, shadows, spacing } from './theme';

/** Content never grows wider than this, so tablets and unfolded phones keep the phone layout. */
const MAX_WIDTH = 520;
const GAP = spacing.md;

const TONES = {
  blue: { backgroundColor: '#CFE5FB', backgroundImage: 'linear-gradient(180deg, #D8EBFD 0%, #C2DDF9 100%)' },
  yellow: { backgroundColor: '#FCE3A1', backgroundImage: 'linear-gradient(180deg, #FDE9B4 0%, #FADA8C 100%)' },
  green: { backgroundColor: '#D9EBCF', backgroundImage: 'linear-gradient(180deg, #E1F0D8 0%, #CFE6C3 100%)' },
  lavender: { backgroundColor: '#E3D8F6', backgroundImage: 'linear-gradient(180deg, #EAE1FA 0%, #DACDF3 100%)' },
};

const CARD_TONES: Record<VariantMode, keyof typeof TONES> = {
  diagonal: 'blue',
  killer: 'yellow',
  irregular: 'green',
  thermo: 'lavender',
  arrow: 'blue',
  kropki: 'yellow',
  'anti-knight': 'lavender',
  sandwich: 'green',
};

/** The digits of the small board beside "Classic Sudoku". */
const CLASSIC_DIGITS = [8, 3, 6, 4, 1, 9, 7, 2, 5];

/** Every way to play beyond a plain board: Classic Sudoku on top, then a card for each variant. */
export function VariantGrid() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const content = Math.min(width, MAX_WIDTH) - spacing.lg * 2;
  const card = (content - GAP) / 2;
  const preview = Math.round(card * 0.66);
  const narrow = card < 165;
  // On the narrowest phones a name and its Rules button do not fit side by side, so they stack.
  const stacked = card < 150;

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Classic Sudoku, Standard 9 by 9, Play"
        accessibilityHint="Choose a difficulty and rules for a new game"
        onPress={() => router.push('/new-game')}
        style={({ pressed }) => [styles.classic, stacked && styles.classicNarrow, pressed && styles.pressed]}>
        <View style={styles.classicBoard}>
          {CLASSIC_DIGITS.map((digit, index) => (
            <View key={digit} style={[styles.classicCell, index % 3 < 2 && styles.classicRight, index < 6 && styles.classicBottom]}>
              <Text allowFontScaling={false} style={styles.classicDigit}>{digit}</Text>
            </View>
          ))}
        </View>
        <View style={styles.classicCopy}>
          <Text style={[styles.classicName, stacked && styles.classicNameNarrow]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Classic Sudoku</Text>
          <Text style={styles.classicDetail} numberOfLines={1}>Standard 9×9</Text>
        </View>
        <View style={[styles.pill, styles.playPill, stacked && styles.playPillNarrow]}>
          <Text style={styles.playLabel}>Play</Text>
        </View>
      </Pressable>

      <View style={styles.grid}>
        {VARIANT_MODES.map((mode) => {
          const { name, description } = ALTERNATE_MODES[mode];
          const short = name.replace(' Sudoku', '');
          const play = () => router.push({ pathname: '/alternate', params: { mode, source: 'picker' } });
          return (
            // The card holds two separate controls: the game itself, and its rules.
            <View key={mode} style={[styles.card, TONES[CARD_TONES[mode]], { width: card }]}>
              <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityHint={description}
                onPress={play} style={({ pressed }) => [styles.preview, pressed && styles.pressed]}>
                <VariantPreview mode={mode} size={preview} />
              </Pressable>
              <View style={[styles.cardFoot, stacked && styles.cardFootStacked]}>
                <Pressable accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
                  onPress={play} style={({ pressed }) => [styles.cardName, stacked && styles.cardNameStacked, pressed && styles.pressed]}>
                  <Text style={[styles.name, narrow && styles.nameNarrow, stacked && styles.nameStacked]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{short}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${name} rules`}
                  hitSlop={8}
                  onPress={() => router.push({ pathname: '/how-to-play', params: { variant: mode } })}
                  style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
                  <Text style={styles.rulesLabel}>Rules</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center',
    paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: GAP,
  },
  pressed: { opacity: 0.78 },

  classic: {
    minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg,
    borderRadius: 16, borderWidth: 1.5, borderColor: colors.text,
    backgroundColor: colors.surface, backgroundImage: gradients.panel, boxShadow: shadows.card,
  },
  classicNarrow: { gap: spacing.sm, paddingHorizontal: spacing.md },
  classicBoard: {
    width: 51, height: 51, flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1.5, borderColor: colors.text, borderRadius: 4,
    backgroundColor: '#FFFCF5', overflow: 'hidden',
  },
  classicCell: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  classicRight: { borderRightWidth: 1, borderRightColor: colors.text },
  classicBottom: { borderBottomWidth: 1, borderBottomColor: colors.text },
  classicDigit: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: colors.text, includeFontPadding: false },
  classicCopy: { flex: 1 },
  classicName: { fontSize: 21, lineHeight: 26, fontWeight: '700', color: colors.text },
  classicNameNarrow: { fontSize: 17, lineHeight: 22 },
  classicDetail: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: colors.text },

  pill: {
    minHeight: 30, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9, borderRadius: 15,
    borderWidth: 1.5, borderColor: colors.text, backgroundColor: '#FFFCF5',
  },
  playPill: { minHeight: 36, paddingHorizontal: spacing.lg, borderRadius: 18 },
  playPillNarrow: { paddingHorizontal: spacing.md },
  playLabel: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.text },
  rulesLabel: { fontSize: 12.5, lineHeight: 16, fontWeight: '700', color: colors.text },

  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: GAP },
  card: { paddingTop: spacing.md, paddingBottom: spacing.sm, paddingHorizontal: spacing.md, gap: spacing.sm, borderRadius: 18, boxShadow: shadows.card },
  preview: { alignItems: 'center' },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardFootStacked: { flexDirection: 'column', alignItems: 'stretch', gap: 2 },
  cardName: { flex: 1, minHeight: 36, justifyContent: 'center' },
  cardNameStacked: { flex: 0, minHeight: 26 },
  nameStacked: { textAlign: 'center' },
  name: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.text },
  nameNarrow: { fontSize: 15, lineHeight: 20 },
});
