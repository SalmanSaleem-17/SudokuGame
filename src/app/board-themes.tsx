import Ionicons from '@expo/vector-icons/Ionicons';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BOARD_THEMES, FREE_BOARD_THEMES, isThemeAvailable, type BoardTheme } from '../game/settings';
import { appStore, updateSettings, watchAdToUnlockTheme } from '../state/app';
import { useStore } from '../state/store';
import { promptForAd } from '../ui/adPrompt';
import { Rays } from '../ui/art';
import { BOARD_PALETTES, BOARD_THEME_NAMES } from '../ui/boardTheme';
import { Screen } from '../ui/controls';
import { Text } from '../ui/Text';
import { colors, gradients, radius, shadows, spacing } from '../ui/theme';

/** A 3 × 3 corner of a board with a few digits on it. */
const PREVIEW = ['5', '', '3', '', '7', '', '9', '', '1'] as const;

export default function BoardThemesScreen() {
  const current = useStore(appStore, (s) => s.settings.boardTheme);
  const unlocked = useStore(appStore, (s) => s.unlockedThemes);
  const canRequestAds = useStore(appStore, (s) => s.ads.canRequestAds);
  const adIdle = useStore(appStore, (s) => s.reward.phase === 'idle');
  const anyLocked = BOARD_THEMES.some((theme) => !isThemeAvailable(theme, unlocked, current));

  const choose = (theme: BoardTheme) => {
    if (isThemeAvailable(theme, unlocked, current)) {
      updateSettings({ boardTheme: theme });
      return;
    }
    const name = BOARD_THEME_NAMES[theme];
    if (!adIdle) return;
    if (!canRequestAds) {
      Alert.alert(`${name} is locked`, 'This theme opens with one optional ad, and ads are unavailable right now. Try again later.');
      return;
    }
    // The ad starts only if the player chooses it here.
    promptForAd({
      title: `Unlock ${name}?`,
      message: 'Watch one ad to unlock this board theme. It stays unlocked on this device.',
      watch: () => watchAdToUnlockTheme(theme),
      lost: 'the theme is still locked',
    });
  };

  // The free themes come first, then a note about the locks, then the rest.
  const free = BOARD_THEMES.filter((theme) => FREE_BOARD_THEMES.includes(theme));
  const extra = BOARD_THEMES.filter((theme) => !FREE_BOARD_THEMES.includes(theme));
  const tile = (theme: BoardTheme) => (
    <ThemeTile key={theme} theme={theme} selected={theme === current}
      locked={!isThemeAvailable(theme, unlocked, current)} onPress={() => choose(theme)} />
  );

  return (
    <Screen title="Board Themes" hero>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>Choose a look for your Sudoku board.</Text>
        <View style={styles.grid} accessibilityLabel="Board theme">
          {free.map(tile)}
          {extra.slice(0, 6).map(tile)}
        </View>
        {anyLocked && (
          <View style={styles.note}>
            <View style={styles.noteIcon}>
              <Ionicons name="play" size={18} color={colors.onAccent} />
            </View>
            <Rays size={18} />
            <Text style={styles.noteText}>Unlock a locked theme with one optional ad.</Text>
          </View>
        )}
        <View style={styles.grid}>
          {extra.slice(6).map(tile)}
        </View>
      </ScrollView>
    </Screen>
  );
}

function ThemeTile({ theme, selected, locked, onPress }: { theme: BoardTheme; selected: boolean; locked: boolean; onPress: () => void }) {
  const palette = BOARD_PALETTES[theme];
  const name = BOARD_THEME_NAMES[theme];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={locked ? 'button' : 'radio'}
      accessibilityLabel={locked ? `${name}, locked` : name}
      accessibilityHint={locked ? 'Offers one optional ad to unlock this theme' : undefined}
      accessibilityState={locked ? undefined : { checked: selected }}
      style={({ pressed }) => [styles.tile, selected && styles.tileSelected, pressed && styles.pressed]}>
      <View style={[styles.preview, { backgroundColor: palette.frame, borderColor: palette.frame }]}>
        {PREVIEW.map((text, index) => (
          <View key={index} style={[styles.cell, { backgroundColor: index % 2 === 0 ? palette.cell : palette.alternate, borderColor: palette.line }]}>
            <Text allowFontScaling={false} style={[styles.digit, { color: theme === 'charcoal' ? palette.selected : palette.text }]}>{text}</Text>
          </View>
        ))}
      </View>
      {/* The preview stays fully visible so a locked theme can still be judged before unlocking. */}
      {locked && (
        <View style={styles.lock}>
          <Ionicons name="lock-closed" size={13} color={colors.onAccent} />
        </View>
      )}
      {selected && (
        <View style={styles.tick}>
          <Ionicons name="checkmark" size={15} color={colors.onAccent} />
        </View>
      )}
      <View style={[styles.caption, selected && styles.captionSelected]}>
        {locked && <Ionicons name="lock-closed" size={13} color={colors.text} />}
        <Text style={[styles.name, selected && styles.nameSelected]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>{name}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg, maxWidth: 520, width: '100%', alignSelf: 'center' },
  intro: { fontSize: 17, lineHeight: 23, color: colors.text, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: {
    // Three tiles per row with two gaps between them.
    flexBasis: '29%', flexGrow: 1, maxWidth: '31.5%', alignItems: 'center', gap: spacing.sm,
    padding: spacing.sm, borderRadius: radius.md, borderWidth: 2.5, borderColor: 'transparent',
  },
  tileSelected: { borderColor: colors.accent, backgroundColor: colors.accentSoft, backgroundImage: gradients.selected, boxShadow: shadows.card },
  pressed: { opacity: 0.78 },
  preview: {
    width: '100%', aspectRatio: 1, flexDirection: 'row', flexWrap: 'wrap',
    borderWidth: 2.5, borderRadius: 10, overflow: 'hidden', boxShadow: shadows.card,
  },
  cell: { width: '33.333%', height: '33.333%', alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  digit: { fontSize: 19, lineHeight: 23, fontWeight: '700', includeFontPadding: false, fontVariant: ['tabular-nums'] },
  lock: {
    position: 'absolute', top: 0, right: 0, width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.orange, borderWidth: 2, borderColor: '#FFFFFF',
  },
  tick: {
    position: 'absolute', top: -8, right: -8, width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, borderWidth: 2, borderColor: '#FFFFFF',
  },
  caption: {
    minHeight: 36, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    paddingHorizontal: spacing.xs, borderRadius: radius.sm, backgroundColor: '#F8ECDA',
  },
  captionSelected: { backgroundColor: colors.accent, backgroundImage: gradients.primary },
  name: { flexShrink: 1, color: colors.text, fontSize: 14, lineHeight: 17, fontWeight: '600', textAlign: 'center' },
  nameSelected: { color: colors.onAccent },
  note: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.lg,
    borderRadius: radius.md, backgroundColor: colors.orangeSoft, backgroundImage: gradients.amber,
  },
  noteIcon: { width: 44, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  noteText: { flex: 1, fontSize: 17, lineHeight: 22, fontWeight: '600', color: colors.text },
});
