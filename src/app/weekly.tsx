import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { DIFFICULTY_NAMES } from '../engine/grader';
import { parseDateKey } from '../game/daily';
import { WEEKLY_DIFFICULTIES, localWeekKey, weeklyProgress } from '../game/events';
import { appStore, startWeekly } from '../state/app';
import { formatTime } from '../state/clock';
import { useStore } from '../state/store';
import { MedalArt, Pawn, Rays, Ribbon, Tile } from '../ui/art';
import { Button, Card, HelpButton, Screen } from '../ui/controls';
import { useAppActive, useScreenFocused } from '../ui/hooks';
import { Text } from '../ui/Text';
import { colors, gradients, radius, shadows, spacing, type } from '../ui/theme';
import { useViewport } from '../ui/viewport';

const STAGE_PAWNS = ['sky', 'blue', 'navy'] as const;

function weekRange(weekKey: string): string {
  const monday = parseDateKey(weekKey);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 12);
  const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const start = monday.toLocaleDateString(undefined, options);
  const end = sunday.toLocaleDateString(undefined, options);
  return `${start} – ${end}`;
}

export default function WeeklyScreen() {
  const router = useRouter();
  const { width } = useViewport();
  const session = useStore(appStore, (s) => s.sessions.weekly);
  const completions = useStore(appStore, (s) => s.weeklyCompleted);
  const ready = useStore(appStore, (s) => s.ready);
  const loadError = useStore(appStore, (s) => s.loadError);
  const focused = useScreenFocused();
  const appActive = useAppActive();
  const [displayedWeek, setDisplayedWeek] = useState(localWeekKey);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!focused || !appActive) return;
    const updateWeek = () => setDisplayedWeek(localWeekKey());
    updateWeek();
    const rollover = setInterval(updateWeek, 30_000);
    return () => clearInterval(rollover);
  }, [appActive, focused]);

  const week = displayedWeek;
  const progress = weeklyProgress(week, completions);
  const activeWeek = session?.dateKey ?? null;
  const carried = activeWeek !== week ? activeWeek : null;
  const activeStage = activeWeek === week ? session?.difficulty : null;
  const atNextStage = !!progress.next && progress.next === activeStage;
  const pending = !!session?.completed;
  const play = () => router.push({ pathname: '/game', params: { slot: 'weekly' } });
  // The picture scales with the screen, within limits, so it never crowds out the stages.
  const art = Math.round(Math.min(Math.max(Math.min(width, 540) * 0.36, 108), 150));

  const launch = () => {
    setError(null);
    if (week !== localWeekKey()) {
      setDisplayedWeek(localWeekKey());
      setError('A new weekly challenge is ready.');
      return;
    }
    if (!progress.next) return;
    const next = startWeekly(week, progress.next);
    if (next) play();
    else setError('Could not open this stage. Try again.');
  };

  const launchNext = () => {
    if (!carried) return launch();
    Alert.alert('Start this week’s challenge?', 'This replaces the unfinished board from your previous week.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Start new week', onPress: launch },
    ]);
  };

  return (
    <Screen title="Weekly Challenge" hero right={<HelpButton topic="weekly" />}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.dates}>
          <Ionicons name="calendar-outline" size={22} color={colors.text} />
          <Text style={styles.datesText}>{weekRange(week)}</Text>
        </View>

        <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.artSide}>
            <Tile digit={5} size={art * 0.3} rotate={-16} />
            <Tile digit={3} size={art * 0.3} rotate={10} style={styles.artLow} />
          </View>
          <Rays size={art * 0.2} />
          <MedalArt size={art} />
          <Rays size={art * 0.2} flip />
          <View style={styles.artSide}>
            <Tile digit={9} size={art * 0.3} rotate={14} />
            <Pawn color="blue" size={art * 0.4} style={styles.artLow} />
          </View>
        </View>

        <Ribbon style={styles.ribbon}>
          <Text style={styles.ribbonText} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {progress.earned ? 'Weekly badge earned' : 'Three puzzles, one badge'}
          </Text>
        </Ribbon>

        <Card style={styles.progress}>
          <Text style={styles.progressLabel} accessibilityLabel={`${progress.completed.length} of 3 stages complete`}>
            Progress: {progress.completed.length}/3
          </Text>
          <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {WEEKLY_DIFFICULTIES.map((difficulty) => {
              const done = progress.completed.includes(difficulty);
              return (
                <View key={difficulty} style={[styles.dot, done && styles.dotDone]}>
                  {done && <Ionicons name="checkmark" size={18} color={colors.onAccent} />}
                </View>
              );
            })}
          </View>
        </Card>

        <View style={styles.stageList}>
          {WEEKLY_DIFFICULTIES.map((difficulty, index) => {
            const done = progress.completed.includes(difficulty);
            const current = progress.next === difficulty;
            const moving = current && atNextStage;
            const result = done ? completions.find((item) => item.dateKey === week && item.difficulty === difficulty) : null;
            const status = done ? `Completed${result ? ` · ${formatTime(result.timeMs)}` : ''}`
              : moving ? (pending ? 'Result ready to save' : 'In progress')
                : current ? 'Ready to play'
                  : `Complete ${DIFFICULTY_NAMES[WEEKLY_DIFFICULTIES[index - 1] ?? difficulty]} to unlock`;
            const locked = !done && !current;
            return (
              <View key={difficulty} style={[styles.stage, current && styles.currentStage]}
                accessible accessibilityLabel={`${DIFFICULTY_NAMES[difficulty]}, ${status}`}>
                <Pawn color={STAGE_PAWNS[index]} size={42} />
                <View style={styles.stageText}>
                  <Text style={styles.stageName} numberOfLines={1}>{DIFFICULTY_NAMES[difficulty]}</Text>
                  <View style={styles.stageStatus}>
                    {locked && <Ionicons name="lock-closed" size={14} color={colors.textDim} />}
                    <Text style={styles.stageStatusText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{status}</Text>
                  </View>
                </View>
                <Ionicons name={done ? 'checkmark-circle' : current ? 'chevron-forward' : 'lock-closed'}
                  size={done ? 26 : 22} color={done || current ? colors.accent : colors.textFaint} />
              </View>
            );
          })}
        </View>

        {loadError ? (
          <Text style={styles.error}>Your weekly progress could not be loaded.</Text>
        ) : pending ? (
          <Button label="Save pending result" variant="primary" large icon="checkmark-circle-outline" onPress={play} />
        ) : progress.next ? (
          <Button label={atNextStage ? 'Continue puzzle' : `Play ${DIFFICULTY_NAMES[progress.next]}`}
            variant="primary" large icon="play" disabled={!ready} onPress={atNextStage ? play : launchNext} />
        ) : (
          <>
            <Text style={styles.done}>You cleared all three stages. A new set opens Monday.</Text>
            <Button label="View achievements" icon="trophy-outline" onPress={() => router.push('/achievements')} />
          </>
        )}
        {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
        {carried && !pending ? (
          <Card style={styles.carried}>
            <Text style={type.heading}>Previous round in progress</Text>
            <Text style={type.dim}>{weekRange(carried)}</Text>
            <Button label="Continue previous puzzle" icon="return-up-back-outline" onPress={play} />
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  dates: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  datesText: { fontSize: 18, lineHeight: 23, fontWeight: '500', color: colors.text },
  art: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  artSide: { alignItems: 'center', gap: spacing.md },
  artLow: { marginTop: spacing.xs },
  ribbon: { marginTop: -spacing.lg },
  ribbonText: { fontSize: 19, lineHeight: 24, fontWeight: '700', color: colors.text },
  progress: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  progressLabel: { ...type.heading, fontSize: 18, flexShrink: 1 },
  dots: { flexDirection: 'row', gap: spacing.md },
  dot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DCE3F1' },
  dotDone: { backgroundColor: colors.accent, backgroundImage: gradients.primary },
  stageList: { gap: spacing.sm },
  stage: {
    minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
    borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.surface, backgroundImage: gradients.panel, boxShadow: shadows.card,
  },
  currentStage: { borderColor: colors.accent, borderWidth: 2.5, backgroundColor: colors.accentSoft, backgroundImage: gradients.selected },
  stageText: { flex: 1, gap: 1 },
  stageName: { fontSize: 21, lineHeight: 26, fontWeight: '700', color: colors.text },
  stageStatus: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  stageStatusText: { ...type.dim, fontSize: 15, flexShrink: 1 },
  done: { ...type.dim, textAlign: 'center' },
  carried: { gap: spacing.sm, padding: spacing.lg },
  error: { ...type.dim, color: colors.warn, textAlign: 'center' },
});
