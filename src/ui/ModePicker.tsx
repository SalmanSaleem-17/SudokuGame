import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ALTERNATE_MODES } from '../game/alternate';
import type { AlternateMode } from '../game/alternateRules';
import { Text } from './Text';
import { colors, gradients, radius, shadows, spacing, type } from './theme';
import { useViewport } from './viewport';

type MiniMode = Extract<AlternateMode, 'mini-4' | 'mini-6'>;
const MINI: MiniMode[] = ['mini-4', 'mini-6'];

/** The two mini boards to choose from. */
export function ModePicker() {
  const router = useRouter();
  const { width } = useViewport();
  // The small board in each card scales with the screen, within limits.
  const preview = Math.round(Math.min(Math.max((Math.min(width, 520) - spacing.lg * 4) * 0.44, 104), 176));
  return (
    <ScrollView contentContainerStyle={styles.picker} showsVerticalScrollIndicator={false}>
      {MINI.map((mode) => {
        const detail = ALTERNATE_MODES[mode];
        const play = () => router.push({ pathname: '/alternate', params: { mode, source: 'picker' } });
        return (
          <View key={mode} style={styles.choice}>
            <Pressable accessibilityRole="button" accessibilityLabel={detail.name} accessibilityHint={detail.description}
              onPress={play} style={({ pressed }) => pressed && styles.pressed}>
              <ModePreview mode={mode} size={preview} />
            </Pressable>
            <View style={styles.choiceRule} />
            <View style={styles.choiceText}>
              <Pressable accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
                onPress={play} style={({ pressed }) => [styles.choiceName, pressed && styles.pressed]}>
                <Text style={styles.choiceTitle} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75}>{detail.name}</Text>
                <Text style={type.dim}>{detail.description}</Text>
              </Pressable>
              <Pressable accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
                onPress={play} style={({ pressed }) => [styles.howTo, pressed && styles.pressed]}>
                <Text style={styles.howToLabel} numberOfLines={1}>Play</Text>
                <Ionicons name="chevron-forward" size={17} color={colors.accent} />
              </Pressable>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

/** A small picture of each board: what makes it different, without any digits to read. */
function ModePreview({ mode, size }: { mode: MiniMode; size: number }) {
  const side = mode === 'mini-4' ? 4 : 6;
  const cell = (size - 4) / side;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.preview, { width: size, height: size }]}>
      {Array.from({ length: side * side }, (_, index) => {
        const row = Math.floor(index / side);
        const column = index % side;
        // Alternate boxes are shaded: 2 x 3 boxes on the 6 x 6 board, 2 x 2 on the 4 x 4.
        const shaded = (Math.floor(row / 2) + Math.floor(column / (side === 6 ? 3 : 2))) % 2 === 1;
        return <View key={index} style={[styles.previewCell, { width: cell, height: cell, backgroundColor: shaded ? colors.surfaceHigh : '#FFFFFF' }]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: spacing.lg, gap: spacing.lg },
  choice: {
    padding: spacing.lg, gap: spacing.md, flexDirection: 'row', alignItems: 'center',
    borderRadius: radius.lg, backgroundColor: colors.surface, backgroundImage: gradients.panel, boxShadow: shadows.card,
  },
  choiceRule: { width: 2, alignSelf: 'stretch', marginVertical: spacing.sm, borderRadius: 1, backgroundColor: colors.accent },
  choiceText: { flex: 1, gap: spacing.md, alignItems: 'flex-start' },
  choiceName: { alignSelf: 'stretch', gap: spacing.xs },
  choiceTitle: { fontSize: 25, lineHeight: 30, fontWeight: '700', color: colors.text },
  howTo: {
    minHeight: 44, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md,
    borderRadius: 12, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface,
  },
  howToLabel: { flexShrink: 1, fontSize: 17, lineHeight: 22, fontWeight: '600', color: colors.accent },
  preview: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 2, borderColor: colors.text, backgroundColor: '#FFFFFF' },
  previewCell: { borderWidth: StyleSheet.hairlineWidth, borderColor: '#8B90A8' },
  pressed: { opacity: 0.78 },
});
