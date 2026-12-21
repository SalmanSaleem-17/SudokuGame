import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { isPremiumTheme, themePrice } from '../game/coins';
import { BOARD_THEMES, FREE_BOARD_THEMES, isThemeAvailable, type BoardTheme } from '../game/settings';
import { appStore, buyTheme, updateSettings } from '../state/app';
import { useStore } from '../state/store';
import { CoinIcon } from '../ui/art';
import { BOARD_PALETTES, BOARD_THEME_NAMES } from '../ui/boardTheme';
import { Button, IconButton, Screen } from '../ui/controls';
import { Text } from '../ui/Text';
import { ThemeBoard } from '../ui/ThemeBoard';
import { colors, gradients, radius, shadows, spacing, type, useReducedMotion } from '../ui/theme';
import { useViewport } from '../ui/viewport';

/** A 3 × 3 corner of a board with a few digits on it. */
const PREVIEW = ['5', '', '3', '', '7', '', '9', '', '1'] as const;

const byPrice = (a: BoardTheme, b: BoardTheme) => themePrice(a) - themePrice(b);
const FREE = BOARD_THEMES.filter((theme) => FREE_BOARD_THEMES.includes(theme));
const STANDARD = BOARD_THEMES.filter((theme) => !FREE_BOARD_THEMES.includes(theme) && !isPremiumTheme(theme)).sort(byPrice);
const PREMIUM = BOARD_THEMES.filter(isPremiumTheme).sort(byPrice);
const tierOf = (theme: BoardTheme) => (FREE_BOARD_THEMES.includes(theme) ? 'Free' : isPremiumTheme(theme) ? 'Premium' : 'Standard');

/**
 * Every board theme: the free ones, then the ones bought with coins. Tapping a theme opens
 * a full board in its colours, with the button that uses it or buys it. A bought theme is kept for good.
 */
export default function BoardThemesScreen() {
  const router = useRouter();
  const current = useStore(appStore, (s) => s.settings.boardTheme);
  const unlocked = useStore(appStore, (s) => s.unlockedThemes);
  const coins = useStore(appStore, (s) => s.coins);
  const [viewing, setViewing] = useState<BoardTheme | null>(null);

  const section = (title: string, themes: readonly BoardTheme[]) => (
    <>
      <Text style={styles.heading} accessibilityRole="header">{title}</Text>
      <View style={styles.grid}>
        {themes.map((theme) => (
          <ThemeTile key={theme} theme={theme} selected={theme === current}
            locked={!isThemeAvailable(theme, unlocked, current)} onPress={() => setViewing(theme)} />
        ))}
      </View>
    </>
  );

  return (
    <Screen
      title="Board Themes"
      sideWidth={96}
      right={(
        <Pressable accessibilityRole="button" accessibilityLabel={`${coins} coins`} accessibilityHint="Opens Coins" hitSlop={6}
          onPress={() => router.push('/coins')} style={({ pressed }) => [styles.balance, pressed && styles.pressed]}>
          <CoinIcon size={18} />
          <Text style={styles.balanceText} numberOfLines={1}>{coins.toLocaleString('en-US')}</Text>
        </Pressable>
      )}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>Tap a theme to see it on a full board. Themes you buy are yours for good.</Text>
        {section('Free', FREE)}
        {section('Standard', STANDARD)}
        {section('Premium', PREMIUM)}
      </ScrollView>
      {viewing && (
        <ThemePreview
          theme={viewing}
          inUse={viewing === current}
          owned={isThemeAvailable(viewing, unlocked, current)}
          coins={coins}
          onClose={() => setViewing(null)}
          onGetCoins={() => {
            setViewing(null);
            router.push('/coins');
          }}
        />
      )}
    </Screen>
  );
}

interface ThemePreviewProps {
  theme: BoardTheme;
  inUse: boolean;
  owned: boolean;
  coins: number;
  onClose: () => void;
  onGetCoins: () => void;
}

/** One theme on a full 9 × 9 board, over the list, with the button that uses it or buys it. */
function ThemePreview({ theme, inUse, owned, coins, onClose, onGetCoins }: ThemePreviewProps) {
  const reducedMotion = useReducedMotion();
  const { width, height } = useViewport();
  const [buying, setBuying] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const name = BOARD_THEME_NAMES[theme];
  const price = themePrice(theme);
  const short = Math.max(0, price - coins);
  // The board fits the sheet's width, and never takes more than half the screen's height.
  const board = Math.floor(Math.min(width - spacing.lg * 4, 380, height * 0.5));

  const use = () => {
    updateSettings({ boardTheme: theme });
    onClose();
  };
  const buy = () => {
    if (buying) return;
    setBuying(true);
    setProblem(null);
    void buyTheme(theme).then((result) => {
      setBuying(false);
      if (result === 'bought' || result === 'owned') onClose();
      else setProblem(result === 'insufficient' ? 'There are not enough coins for this theme.' : 'The theme was not unlocked, and no coins were spent. Try again.');
    });
  };

  return (
    <Modal visible transparent statusBarTranslucent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close preview" />
        <View style={[styles.sheet, { width: board + spacing.lg * 2 }]} accessibilityViewIsModal>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitle}>
              <Text style={styles.sheetName} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{name}</Text>
              <Text style={styles.sheetTier}>{tierOf(theme)} theme</Text>
            </View>
            <IconButton icon="close" label="Close preview" size={40} onPress={onClose} />
          </View>

          <ThemeBoard theme={theme} size={board} />

          {owned ? (
            <Button label={inUse ? 'In use' : 'Use this theme'} icon={inUse ? 'checkmark' : undefined} variant="primary" disabled={inUse} onPress={use} />
          ) : (
            <>
              <View style={styles.priceRow} accessible accessibilityLabel={`${price} coins. You have ${coins}.`}>
                <CoinIcon size={22} />
                <Text style={styles.priceValue}>{price.toLocaleString('en-US')}</Text>
                <Text style={styles.priceNote} numberOfLines={1}>
                  {short > 0 ? `You need ${short.toLocaleString('en-US')} more` : `You have ${coins.toLocaleString('en-US')}`}
                </Text>
              </View>
              {problem && <Text accessibilityLiveRegion="polite" style={styles.problem}>{problem}</Text>}
              <Button
                label={buying ? 'Buying…' : `Buy · ${price.toLocaleString('en-US')} coins`}
                variant="primary"
                disabled={buying || short > 0}
                accessibilityHint="Spends the coins and puts this theme on your board"
                onPress={buy}
              />
              {short > 0 && <Button label="Get coins" icon="add-circle-outline" onPress={onGetCoins} />}
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

function ThemeTile({ theme, selected, locked, onPress }: { theme: BoardTheme; selected: boolean; locked: boolean; onPress: () => void }) {
  const palette = BOARD_PALETTES[theme];
  const name = BOARD_THEME_NAMES[theme];
  const price = themePrice(theme);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={locked ? `${name}, ${price} coins` : selected ? `${name}, in use` : name}
      accessibilityHint="Shows this theme on a full board"
      style={({ pressed }) => [styles.tile, selected && styles.tileSelected, pressed && styles.pressed]}>
      <View style={[styles.preview, { backgroundColor: palette.frame, borderColor: palette.frame }]}>
        {PREVIEW.map((text, index) => (
          <View key={index} style={[styles.cell, { backgroundColor: index % 2 === 0 ? palette.cell : palette.alternate, borderColor: palette.line }]}>
            <Text allowFontScaling={false} style={[styles.digit, { color: theme === 'charcoal' ? palette.selected : palette.text }]}>{text}</Text>
          </View>
        ))}
      </View>
      {selected && (
        <View style={styles.tick}>
          <Ionicons name="checkmark" size={15} color={colors.onAccent} />
        </View>
      )}
      <View style={[styles.caption, selected && styles.captionSelected]}>
        <Text style={[styles.name, selected && styles.nameSelected]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>{name}</Text>
        {locked && (
          <View style={styles.price}>
            <CoinIcon size={14} />
            <Text allowFontScaling={false} style={styles.priceText}>{price.toLocaleString('en-US')}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md, maxWidth: 520, width: '100%', alignSelf: 'center' },
  intro: { fontSize: 16, lineHeight: 22, color: colors.text, textAlign: 'center' },
  heading: { fontSize: 21, lineHeight: 26, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  balance: {
    minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, borderRadius: 18,
    borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface, backgroundImage: gradients.panel, boxShadow: shadows.card,
  },
  balanceText: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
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
  tick: {
    position: 'absolute', top: -8, right: -8, width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, borderWidth: 2, borderColor: '#FFFFFF',
  },
  caption: {
    minHeight: 46, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 2,
    paddingHorizontal: spacing.xs, paddingVertical: 4, borderRadius: radius.sm, backgroundColor: colors.surfaceHigh,
  },
  captionSelected: { backgroundColor: colors.accent, backgroundImage: gradients.primary },
  name: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '600', textAlign: 'center' },
  nameSelected: { color: colors.onAccent },
  price: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  priceText: { fontSize: 13, lineHeight: 17, fontWeight: '700', color: colors.accent, fontVariant: ['tabular-nums'] },

  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, backgroundColor: colors.overlay },
  sheet: {
    maxWidth: '100%', gap: spacing.md, padding: spacing.lg, borderRadius: 22,
    backgroundColor: colors.surface, backgroundImage: gradients.panel, boxShadow: '0 10px 30px rgba(11, 20, 64, 0.35)',
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sheetTitle: { flex: 1 },
  sheetName: { fontSize: 24, lineHeight: 29, fontWeight: '700', color: colors.text },
  sheetTier: { ...type.dim, fontWeight: '600' },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  priceValue: { fontSize: 24, lineHeight: 29, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  priceNote: { ...type.dim, flexShrink: 1 },
  problem: { ...type.dim, color: colors.warn, textAlign: 'center' },
});
