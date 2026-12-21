import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { COINS_PER_REWARD } from '../ads/rewardController';
import {
  DAILY_COINS, FREE_UNDOS, HINT_COST, LEVEL_CLEAR_COINS, THEME_PRICES, UNDO_COST, WEEKLY_COINS,
  walletEntryLabel, type WalletEntry,
} from '../game/coins';
import { dateKeyOf } from '../game/daily';
import { localWeekKey, weeklyProgress } from '../game/events';
import { appStore, buyItem, listWalletEntries, watchRewardedAd } from '../state/app';
import { useStore } from '../state/store';
import { AdOffer } from '../ui/AdOffer';
import { CoinStack } from '../ui/art';
import { BOARD_PALETTES, BOARD_THEME_NAMES } from '../ui/boardTheme';
import { Card, type IconName, Screen } from '../ui/controls';
import { useAppActive, useScreenFocused } from '../ui/hooks';
import { Text } from '../ui/Text';
import { colors, gradients, shadows, spacing, type } from '../ui/theme';

/** Lines of activity shown at first, and after "View all". */
const RECENT = 4;
const ALL = 40;

const prices = Object.values(THEME_PRICES);
const STANDARD_FROM = Math.min(...prices);
const PREMIUM_UP_TO = Math.max(...prices);
const coinsText = (count: number) => `${count.toLocaleString('en-US')} ${count === 1 ? 'coin' : 'coins'}`;

/** The wallet: the balance, how coins are earned, what they buy, and what happened lately. */
export default function CoinsScreen() {
  const router = useRouter();
  const coins = useStore(appStore, (s) => s.coins);
  const hintStock = useStore(appStore, (s) => s.hintStock);
  const undoStock = useStore(appStore, (s) => s.undoStock);
  const dailyCompleted = useStore(appStore, (s) => s.dailyCompleted);
  const weeklyCompleted = useStore(appStore, (s) => s.weeklyCompleted);
  const focused = useScreenFocused();
  // The date is re-read when the screen or the app comes back, so "Done" follows the day and the week.
  useAppActive();
  const dailyDone = dailyCompleted.includes(dateKeyOf(new Date()));
  const weeklyDone = weeklyProgress(localWeekKey(), weeklyCompleted).earned;

  const [showAll, setShowAll] = useState(false);
  const [entries, setEntries] = useState<WalletEntry[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);

  // The list follows the wallet: any purchase or reward changes one of these three numbers.
  useEffect(() => {
    if (!focused) return;
    let live = true;
    void listWalletEntries(ALL).then((list) => { if (live) setEntries(list); }, () => undefined);
    return () => { live = false; };
  }, [focused, coins, hintStock, undoStock]);

  const buy = (item: 'hint' | 'undo') => {
    if (buying) return;
    setBuying(true);
    setProblem(null);
    void buyItem(item).then((result) => {
      setBuying(false);
      if (result === 'insufficient') setProblem('Not enough coins for that yet.');
      else if (result === 'error') setProblem('That could not be saved, so no coins were spent. Try again.');
    });
  };

  const shown = showAll ? entries : entries.slice(0, RECENT);

  return (
    <Screen title="Coins">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.balance} accessible accessibilityLabel={`Your balance: ${coinsText(coins)}`}>
          <View style={styles.balanceCopy}>
            <Text style={styles.balanceLabel}>Your balance</Text>
            <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{coinsText(coins)}</Text>
          </View>
          <CoinStack size={104} />
        </View>

        <Text style={styles.heading} accessibilityRole="header">Earn coins</Text>
        <AdOffer
          label={`Watch ad · +${COINS_PER_REWARD} coins`}
          lost="no coins were added"
          unavailable="Ads are unavailable right now. Coins from playing still work offline."
          onWatch={watchRewardedAd}
          style={styles.watch}
        />
        <Card style={styles.list}>
          <Earn icon="flag" tint={colors.accent} label="Clear a level" detail="First clear of each level" coins={LEVEL_CLEAR_COINS} href="/levels" />
          <Earn icon="calendar" tint={colors.accent} label="Daily Puzzle" detail="Once a day" coins={DAILY_COINS} href="/daily" done={dailyDone} divided />
          <Earn icon="ribbon" tint={colors.text} label="Weekly Challenge" detail="All three stages" coins={WEEKLY_COINS} href="/weekly" done={weeklyDone} divided />
        </Card>

        <Text style={styles.heading} accessibilityRole="header">Spend coins</Text>
        <View style={styles.pair}>
          <Item icon="bulb" tint={colors.accent} name="Hint" stock={hintStock} price={HINT_COST}
            note="After each game’s free hint" disabled={buying || coins < HINT_COST} onBuy={() => buy('hint')} />
          <Item icon="arrow-undo" tint={colors.accent} name="Extra undo" stock={undoStock} price={UNDO_COST}
            note={`After ${FREE_UNDOS} free undos in Play Now`} disabled={buying || coins < UNDO_COST} onBuy={() => buy('undo')} />
        </View>
        {problem && <Text accessibilityLiveRegion="polite" style={styles.problem}>{problem}</Text>}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Board Themes shop. Standard from ${STANDARD_FROM} coins, premium up to ${PREMIUM_UP_TO} coins`}
          onPress={() => router.push('/board-themes')}
          style={({ pressed }) => [styles.themes, pressed && styles.pressed]}>
          <View style={styles.themesCopy}>
            <Text style={styles.themesTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Board Themes</Text>
            <Text style={styles.themesDetail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Standard from {STANDARD_FROM} coins</Text>
            <Text style={styles.themesDetail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Premium up to {PREMIUM_UP_TO.toLocaleString('en-US')} coins</Text>
          </View>
          <View style={styles.swatches} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Swatch theme="light" turn="-7deg" />
            <Swatch theme="aurora" turn="8deg" />
          </View>
          <View style={styles.shop}>
            <Text style={styles.shopLabel}>Shop</Text>
          </View>
        </Pressable>

        <View style={styles.activityHeading}>
          <Text style={[styles.heading, styles.activityTitle]} accessibilityRole="header">Recent activity</Text>
          {entries.length > RECENT && (
            <Pressable accessibilityRole="button" accessibilityLabel={showAll ? 'Show less activity' : 'View all activity'} hitSlop={10}
              onPress={() => setShowAll((all) => !all)} style={({ pressed }) => pressed && styles.pressed}>
              <Text style={styles.viewAll}>{showAll ? 'Show less' : 'View all'}</Text>
            </Pressable>
          )}
        </View>
        <Card style={styles.list}>
          {shown.length === 0 ? (
            <Text style={[type.dim, styles.empty]}>Coins you earn and spend will be listed here.</Text>
          ) : shown.map((entry, index) => {
            const label = walletEntryLabel(entry, (theme) => BOARD_THEME_NAMES[theme]);
            const earned = entry.type === 'earn';
            return (
              <View key={`${entry.type}${entry.ref}${entry.at}${index}`} style={[styles.row, index > 0 && styles.divided]} accessible
                accessibilityLabel={`${label}, ${earned ? 'plus' : 'minus'} ${coinsText(entry.amount)}`}>
                <View style={[styles.rowIcon, { backgroundColor: earned ? colors.accentSoft : colors.steelSoft }]}>
                  <Ionicons name={earned ? 'add' : 'remove'} size={20} color={earned ? colors.accent : colors.steel} />
                </View>
                <Text style={styles.rowLabel} numberOfLines={1}>{label}</Text>
                <Text style={[styles.amount, !earned && styles.amountSpent]}>{earned ? '+' : '−'}{entry.amount}</Text>
              </View>
            );
          })}
        </Card>
        <Text style={styles.footnote}>Coins and what you buy with them stay on this device. Clearing app data or uninstalling removes them.</Text>
      </ScrollView>
    </Screen>
  );
}

/** One way of earning coins by playing, with a button that goes there. */
function Earn({ icon, tint, label, detail, coins, href, done, divided }: {
  icon: IconName; tint: string; label: string; detail: string; coins: number; href: Href; done?: boolean; divided?: boolean;
}) {
  const router = useRouter();
  return (
    <View style={[styles.row, divided && styles.divided]}>
      <Ionicons name={icon} size={26} color={tint} />
      <View style={styles.rowCopy}>
        <Text style={styles.rowLabel} numberOfLines={1}>{label}</Text>
        <Text style={styles.rowDetail} numberOfLines={1}>{detail}</Text>
      </View>
      <Text style={styles.amount}>+{coins}</Text>
      {done ? (
        <View style={[styles.pill, styles.pillDone]} accessible accessibilityLabel={`${label}, done`}>
          <Ionicons name="checkmark" size={15} color={colors.accent} />
          <Text style={[styles.pillLabel, styles.pillLabelDone]}>Done</Text>
        </View>
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel={`Play ${label} for ${coinsText(coins)}`} hitSlop={6}
          onPress={() => router.push(href)} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
          <Ionicons name="play" size={13} color={colors.accent} />
          <Text style={styles.pillLabel}>Play</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Something bought ahead of time: a hint or an extra undo. */
function Item({ icon, tint, name, stock, price, note, disabled, onBuy }: {
  icon: IconName; tint: string; name: string; stock: number; price: number; note: string; disabled: boolean; onBuy: () => void;
}) {
  return (
    <View style={styles.item}>
      <View style={styles.itemTop}>
        <Ionicons name={icon} size={34} color={tint} />
        <View style={styles.itemCopy}>
          <Text style={styles.itemName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{name}</Text>
          <View style={styles.stock}>
            <Text style={styles.stockLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{stock} available</Text>
          </View>
        </View>
      </View>
      <Text style={styles.itemNote} numberOfLines={2}>{note}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Buy one ${name.toLowerCase()} for ${coinsText(price)}. ${stock} available`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onBuy}
        style={({ pressed }) => [styles.buy, disabled && styles.buyOff, pressed && styles.pressed]}>
        <Text style={[styles.buyLabel, disabled && styles.buyLabelOff]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Buy · {price} coins</Text>
      </Pressable>
    </View>
  );
}

/** A corner of a board in one theme's colours. */
function Swatch({ theme, turn }: { theme: keyof typeof BOARD_PALETTES; turn: string }) {
  const palette = BOARD_PALETTES[theme];
  return (
    <View style={[styles.swatch, { backgroundColor: palette.frame, borderColor: palette.frame, transform: [{ rotate: turn }] }]}>
      {['5', '', '', '8'].map((digit, index) => (
        <View key={index} style={[styles.swatchCell, { backgroundColor: index % 3 === 0 ? palette.cell : palette.alternate }]}>
          <Text allowFontScaling={false} style={[styles.swatchDigit, { color: palette.text }]}>{digit}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xxl, gap: spacing.md, maxWidth: 520, width: '100%', alignSelf: 'center' },
  pressed: { opacity: 0.78 },
  heading: { fontSize: 23, lineHeight: 28, fontWeight: '700', color: colors.text, marginTop: spacing.xs },

  balance: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingLeft: spacing.xl, paddingRight: spacing.lg,
    borderRadius: 20, overflow: 'hidden',
    backgroundColor: colors.accent, backgroundImage: 'linear-gradient(160deg, #2A5BE8 0%, #1D4ADA 52%, #1840C6 100%)', boxShadow: shadows.blue,
  },
  balanceCopy: { flex: 1 },
  balanceLabel: { fontSize: 18, lineHeight: 23, fontWeight: '600', color: '#DCE6FF' },
  balanceValue: { fontSize: 38, lineHeight: 45, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums'] },

  watch: { borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface },
  list: { backgroundImage: gradients.panel },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  divided: { borderTopWidth: 1, borderTopColor: colors.line },
  rowCopy: { flex: 1 },
  rowIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flexShrink: 1, flexGrow: 1, fontSize: 17, lineHeight: 22, fontWeight: '600', color: colors.text },
  rowDetail: { fontSize: 13, lineHeight: 17, color: colors.textDim },
  amount: { fontSize: 19, lineHeight: 24, fontWeight: '700', color: colors.accent, fontVariant: ['tabular-nums'] },
  amountSpent: { color: colors.textDim },
  pill: {
    minHeight: 34, minWidth: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: spacing.md,
    borderRadius: 12, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface,
  },
  pillDone: { borderColor: colors.accentEdge, backgroundColor: colors.accentSoft },
  pillLabel: { fontSize: 15, lineHeight: 19, fontWeight: '700', color: colors.accent },
  pillLabelDone: { color: colors.accent },

  pair: { flexDirection: 'row', gap: spacing.md },
  item: {
    flex: 1, gap: spacing.sm, padding: spacing.md, borderRadius: 16, borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.surface, backgroundImage: gradients.panel, boxShadow: shadows.card,
  },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  itemCopy: { flex: 1, gap: 4, alignItems: 'flex-start' },
  itemName: { fontSize: 19, lineHeight: 24, fontWeight: '700', color: colors.text },
  stock: { maxWidth: '100%', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 10, backgroundColor: colors.accentSoft },
  stockLabel: { fontSize: 13, lineHeight: 17, fontWeight: '700', color: colors.accentPressed },
  itemNote: { flexGrow: 1, fontSize: 13, lineHeight: 17, color: colors.textDim },
  buy: {
    minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm, borderRadius: 12,
    backgroundColor: colors.accent, backgroundImage: gradients.primary, borderBottomWidth: 3, borderBottomColor: colors.accentDeep,
  },
  buyOff: { backgroundColor: '#E1E6F0', backgroundImage: 'linear-gradient(180deg, #E6EAF3, #DCE2EE)', borderBottomColor: '#C9D1E2' },
  buyLabel: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: colors.onAccent },
  buyLabelOff: { color: colors.textFaint },
  problem: { ...type.dim, color: colors.warn, textAlign: 'center' },

  themes: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderRadius: 18,
    backgroundColor: colors.sky, backgroundImage: gradients.sky, boxShadow: shadows.card,
  },
  themesCopy: { flex: 1 },
  themesTitle: { fontSize: 21, lineHeight: 26, fontWeight: '700', color: colors.text },
  themesDetail: { fontSize: 14, lineHeight: 19, color: colors.text },
  swatches: { flexDirection: 'row', alignItems: 'center' },
  swatch: { width: 44, height: 44, flexDirection: 'row', flexWrap: 'wrap', borderWidth: 2, borderRadius: 7, overflow: 'hidden', marginLeft: -8, boxShadow: shadows.card },
  swatchCell: { width: '50%', height: '50%', alignItems: 'center', justifyContent: 'center' },
  swatchDigit: { fontSize: 12, lineHeight: 15, fontWeight: '700', includeFontPadding: false },
  shop: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: 12, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface },
  shopLabel: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: colors.accent },

  activityHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.md },
  activityTitle: { flex: 1 },
  viewAll: { fontSize: 16, lineHeight: 28, fontWeight: '700', color: colors.accent },
  empty: { padding: spacing.lg, textAlign: 'center' },
  footnote: { ...type.dim, fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
