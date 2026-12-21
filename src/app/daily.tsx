import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DAILY_POOL } from '../data/pool';
import { DIFFICULTY_NAMES } from '../engine/grader';
import { STREAK_COINS } from '../game/coins';
import { dailyPuzzleFor, dateKeyOf, monthGrid, parseDateKey, resolveDaily } from '../game/daily';
import { currentStreak, repairableDay } from '../game/streak';
import { appStore, clearRewardOutcome, getDailyCompletion, startDaily, watchAdToRepairStreak } from '../state/app';
import { formatTime } from '../state/clock';
import { useStore } from '../state/store';
import type { Completion } from '../storage/repository';
import { CalendarArt, Pawn, Rays, Tile } from '../ui/art';
import { Button, Card, HelpButton, Screen } from '../ui/controls';
import { useAppActive, useScreenFocused } from '../ui/hooks';
import { Text } from '../ui/Text';
import { colors, gradients, radius, spacing, TOUCH, type } from '../ui/theme';
import { useViewport } from '../ui/viewport';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const longDate = (key: string) =>
  parseDateKey(key).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

export default function DailyScreen() {
  const router = useRouter();
  const { width } = useViewport();
  const session = useStore(appStore, (s) => s.sessions.daily);
  const completedList = useStore(appStore, (s) => s.dailyCompleted);
  const streakDays = useStore(appStore, (s) => s.streakDays);
  const streakRepairs = useStore(appStore, (s) => s.streakRepairs);
  const canRequestAds = useStore(appStore, (s) => s.ads.canRequestAds);
  const reward = useStore(appStore, (s) => s.reward);
  const [repairAsked, setRepairAsked] = useState(false);
  // The date is re-read when the screen or app comes back, so the puzzle rolls over at local midnight.
  useScreenFocused();
  useAppActive();
  const today = dateKeyOf(new Date());

  const completed = useMemo(() => new Set(completedList), [completedList]);
  const status = resolveDaily(today, session, completed);
  const puzzle = dailyPuzzleFor(today, DAILY_POOL);

  const [month, setMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const weeks = useMemo(() => monthGrid(month.year, month.month), [month]);
  const monthName = new Date(month.year, month.month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const shiftMonth = (delta: number) =>
    setMonth((m) => {
      const d = new Date(m.year, m.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  const now = new Date();
  const atCurrentMonth = month.year === now.getFullYear() && month.month === now.getMonth();

  const [loaded, setLoaded] = useState<{ dateKey: string; completion: Completion | null } | null>(null);
  const isDone = status.kind === 'completed';
  const result = isDone && loaded?.dateKey === today ? loaded.completion : null;
  useEffect(() => {
    let live = true;
    if (isDone) void getDailyCompletion(today).then((completion) => live && setLoaded({ dateKey: today, completion }));
    return () => {
      live = false;
    };
  }, [isDone, today]);

  const streak = currentStreak(streakDays, new Date());
  const repairable = repairableDay(streakDays, new Date());
  const repaired = useMemo(() => new Set(streakRepairs), [streakRepairs]);
  const adBusy = reward.phase !== 'idle';
  const repairOutcome = repairAsked && !adBusy ? reward.lastOutcome : null;
  useEffect(() => () => clearRewardOutcome(), []);
  const repair = () => {
    if (!repairable || adBusy) return;
    setRepairAsked(true);
    void watchAdToRepairStreak(repairable);
  };

  const play = () => router.push({ pathname: '/game', params: { slot: 'daily' } });
  /** Opens an earlier date's puzzle. It fills the calendar but is too late to count for the streak. */
  const playPast = (dateKey: string) => {
    if (session?.dateKey === dateKey && !session.completed) return play();
    const start = () => {
      startDaily(dateKey);
      play();
    };
    const replacing = session && !session.completed && session.undo.length > 0
      ? ` Your unfinished puzzle from ${longDate(session.dateKey ?? today)} will be replaced.` : '';
    Alert.alert(`Play ${longDate(dateKey)}?`, `This fills the day on your calendar. It does not count toward your streak.${replacing}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Play', onPress: start },
    ]);
  };
  const startToday = () => {
    startDaily(today);
    play();
  };
  const carried = status.kind === 'fresh' ? status.carried : null;
  const confirmStartToday = () => {
    if (!carried) return startToday();
    Alert.alert("Start today's puzzle?", `Your unfinished puzzle from ${longDate(carried)} will be replaced.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Start today', style: 'destructive', onPress: startToday },
    ]);
  };
  // The picture scales with the screen, within limits.
  const art = Math.round(Math.min(Math.max(Math.min(width, 520) * 0.3, 92), 128));

  return (
    <Screen title="Daily Puzzle" hero right={<HelpButton topic="daily" />}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.dateBlock}>
          <View style={styles.dateRow}>
            <Ionicons name="calendar-outline" size={22} color={colors.text} />
            <Text style={styles.dateText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{longDate(today)}</Text>
          </View>
          <Text style={styles.difficulty} accessibilityLabel={`${DIFFICULTY_NAMES[puzzle.difficulty]} difficulty`}>
            {DIFFICULTY_NAMES[puzzle.difficulty]}
          </Text>
        </View>

        <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Tile digit={8} size={art * 0.34} rotate={-14} style={styles.artTile} />
          <Rays size={art * 0.24} />
          <CalendarArt size={art} />
          <Rays size={art * 0.24} flip />
          <View style={styles.artSide}>
            <Tile digit={4} size={art * 0.34} rotate={14} />
            <Pawn color="blue" size={art * 0.46} />
          </View>
        </View>

        {status.kind === 'completed' ? (
          <View style={styles.doneRow}>
            <Ionicons name="checkmark-circle" size={24} color={colors.accent} />
            <Text style={styles.doneText}>
              Completed{result ? ` in ${formatTime(result.timeMs)}` : ''}. Come back tomorrow for a new puzzle.
            </Text>
          </View>
        ) : status.kind === 'resume' ? (
          <Button label="Continue" detail={formatTime(session?.elapsedMs ?? 0)} variant="primary" large icon="play" onPress={play} />
        ) : (
          <Button label="Play today’s puzzle" variant="primary" large icon="play" onPress={confirmStartToday} />
        )}

        <Card style={styles.streak}>
          <View style={styles.streakHalf} accessible accessibilityLabel={`Daily streak, ${streak} ${streak === 1 ? 'day' : 'days'}`}>
            <Ionicons name="flame" size={36} color={colors.accent} />
            <Text style={styles.streakCount} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>{streak}-day{'\n'}streak</Text>
          </View>
          <View style={styles.streakRule} />
          <View style={styles.streakGift}>
            <Ionicons name="gift" size={30} color={colors.accent} />
            <Text style={styles.streakText}>
              Every 7th consecutive day earns <Text style={styles.streakReward}>{STREAK_COINS} coins.</Text>
            </Text>
          </View>
        </Card>

        {repairable && (
          <Card style={styles.repair}>
            <Text style={type.dim}>You missed {longDate(repairable)}. One optional ad repairs it and keeps your streak going.</Text>
            {canRequestAds ? (
              <Button label={adBusy ? 'Loading ad…' : 'Repair streak'} detail="Watch one ad" icon="play-circle-outline" onPress={repair} disabled={adBusy} />
            ) : (
              <Text style={type.dim}>Ads are unavailable right now.</Text>
            )}
            {repairOutcome && repairOutcome.kind !== 'earned' && (
              <Text accessibilityLiveRegion="polite" style={type.dim}>
                {repairOutcome.kind === 'dismissed' ? 'The ad was closed before it finished, so the streak was not repaired.' : 'No ad is available right now.'}
              </Text>
            )}
          </Card>
        )}

        {carried && (
          <Card style={styles.repair}>
            <Text style={type.label}>STILL IN PROGRESS</Text>
            <Text style={type.body}>{longDate(carried)}</Text>
            <Text style={type.dim}>This puzzle stays with the day it was started and will count for that date.</Text>
            <Button label="Continue this puzzle" detail={formatTime(session?.elapsedMs ?? 0)} onPress={play} />
          </Card>
        )}

        <Card style={styles.calendar}>
          <Text style={styles.calendarTitle} accessibilityRole="header">Completed days</Text>
          <View style={styles.monthRow}>
            <MonthArrow icon="chevron-back" label="Previous month" onPress={() => shiftMonth(-1)} />
            <Text style={styles.monthName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{monthName}</Text>
            <MonthArrow icon="chevron-forward" label="Next month" onPress={() => shiftMonth(1)} disabled={atCurrentMonth} />
          </View>
          <View style={styles.week}>
            {WEEKDAYS.map((name) => (
              <Text key={name} allowFontScaling={false} style={styles.weekday}>{name}</Text>
            ))}
          </View>
          {weeks.map((week, w) => (
            <View key={w} style={styles.week}>
              {week.map((day, i) => {
                if (!day) return <View key={i} style={styles.day} />;
                const done = completed.has(day.dateKey);
                const isToday = day.dateKey === today;
                const saved = !done && repaired.has(day.dateKey);
                const playable = !done && day.dateKey < today;
                const label = `${longDate(day.dateKey)}${done ? ', completed' : saved ? ', streak repaired' : ''}${isToday ? ', today' : ''}`;
                const inner = (
                  <View style={[styles.dayInner, done && styles.dayDone, saved && styles.daySaved, isToday && styles.dayToday]}>
                    <Text allowFontScaling={false} style={styles.dayText}>{day.day}</Text>
                    {/* A tick as well as the fill, so completion is not shown by colour alone. */}
                    {done && <Ionicons name="checkmark" size={11} color={colors.accent} style={styles.tick} />}
                    {saved && <Ionicons name="flame" size={10} color={colors.accent} style={styles.tick} />}
                  </View>
                );
                return playable ? (
                  <Pressable
                    key={i}
                    style={({ pressed }) => [styles.day, pressed && styles.dayPressed]}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    accessibilityHint="Plays this day's puzzle"
                    onPress={() => playPast(day.dateKey)}>
                    {inner}
                  </Pressable>
                ) : (
                  <View key={i} style={styles.day} accessible accessibilityLabel={label}>{inner}</View>
                );
              })}
            </View>
          ))}
        </Card>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Earlier dates are available to play"
          accessibilityHint="Shows the previous month. Tap a day there to play its puzzle"
          onPress={() => shiftMonth(-1)}
          style={({ pressed }) => [styles.earlier, pressed && styles.dayPressed]}>
          <Ionicons name="time-outline" size={22} color={colors.text} />
          <Text style={styles.earlierText}>Earlier dates are available to play.</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function MonthArrow({ icon, label, onPress, disabled }: { icon: 'chevron-back' | 'chevron-forward'; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={6}
      style={({ pressed }) => [styles.monthArrow, (pressed || disabled) && styles.monthArrowQuiet]}>
      <Ionicons name={icon} size={24} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md, maxWidth: 520, width: '100%', alignSelf: 'center' },
  dateBlock: { alignItems: 'center', gap: spacing.sm },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, maxWidth: '100%' },
  dateText: { flexShrink: 1, fontSize: 19, lineHeight: 24, fontWeight: '600', color: colors.text },
  difficulty: {
    paddingHorizontal: spacing.lg, paddingVertical: 3, borderRadius: 14, overflow: 'hidden',
    backgroundColor: colors.sky, color: colors.text, fontSize: 17, lineHeight: 23, fontWeight: '600',
  },
  art: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  artTile: { alignSelf: 'center' },
  artSide: { alignItems: 'center', gap: spacing.sm },
  doneRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg,
    borderRadius: radius.md, backgroundColor: colors.accentSoft, borderWidth: 1.5, borderColor: colors.accentEdge,
  },
  doneText: { ...type.body, flex: 1, fontWeight: '500' },
  streak: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.md, backgroundColor: colors.accentSoft, backgroundImage: gradients.selected, borderColor: '#C3D1F7' },
  streakHalf: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 0 },
  streakCount: { fontSize: 19, lineHeight: 22, fontWeight: '700', color: colors.text },
  streakRule: { width: 1.5, alignSelf: 'stretch', marginHorizontal: spacing.md, backgroundColor: colors.accentEdge },
  streakGift: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  streakText: { flex: 1, fontSize: 14, lineHeight: 18, fontWeight: '500', color: colors.text },
  streakReward: { color: colors.accent, fontWeight: '700' },
  repair: { padding: spacing.lg, gap: spacing.sm },
  calendar: { paddingHorizontal: spacing.sm, paddingVertical: spacing.md, gap: 2 },
  calendarTitle: { fontSize: 16, lineHeight: 21, fontWeight: '600', color: colors.text, textAlign: 'center' },
  monthRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm },
  monthArrow: { width: TOUCH, height: 40, alignItems: 'center', justifyContent: 'center' },
  monthArrowQuiet: { opacity: 0.35 },
  monthName: { flex: 1, textAlign: 'center', fontSize: 20, lineHeight: 25, fontWeight: '700', color: colors.text },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', paddingVertical: spacing.xs, fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.textDim },
  day: { flex: 1, aspectRatio: 1.12, padding: 3 },
  dayInner: {
    flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9,
    borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface,
  },
  dayDone: { backgroundColor: '#C9D7FC', borderColor: '#AFC2F7' },
  daySaved: { borderColor: colors.blue, borderStyle: 'dashed' },
  dayToday: { borderColor: colors.accent, borderWidth: 2.5 },
  dayPressed: { opacity: 0.6 },
  dayText: { fontSize: 15, lineHeight: 18, fontWeight: '600', color: colors.text, fontVariant: ['tabular-nums'] },
  tick: { position: 'absolute', bottom: 0 },
  earlier: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface,
  },
  earlierText: { flex: 1, fontSize: 16, lineHeight: 21, fontWeight: '500', color: colors.text },
});
