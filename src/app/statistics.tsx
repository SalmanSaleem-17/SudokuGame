import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ENABLED_DIFFICULTIES } from '../data/pool';
import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty } from '../engine/grader';
import { ALTERNATE_MODES } from '../game/alternate';
import { LEVEL_COUNT, totalStars } from '../game/levels';
import { miniClassicStatus } from '../game/miniClassic';
import { PLAY_BOARD_SIZES, isMiniResult } from '../game/playFormat';
import { formatPlayTime, gameLabel, levelPosition, variantPosition, type VariantPosition } from '../game/progress';
import { playerLevel } from '../game/rewards';
import { getSessionFailure } from '../game/session';
import { currentStreak, longestStreak } from '../game/streak';
import { VARIANT_MODES } from '../game/variantGuides';
import { appStore, loadModeProgress } from '../state/app';
import { formatTime } from '../state/clock';
import { useStore } from '../state/store';
import type { Completion } from '../storage/repository';
import { PuzzleBlock, VariantPreview } from '../ui/art';
import { Card, type IconName, Screen } from '../ui/controls';
import { useAppActive, useScreenFocused } from '../ui/hooks';
import { Text } from '../ui/Text';
import { colors, gradients, shadows, spacing, type } from '../ui/theme';
import { useCompletionHistory } from '../ui/useCompletionHistory';
import { useViewport } from '../ui/viewport';

interface DifficultySummary {
  solved: number;
  bestMs: number;
}

function summarizeByDifficulty(completions: readonly Completion[]) {
  const results = new Map<string, DifficultySummary>();
  for (const completion of completions) {
    const size = isMiniResult(completion) ? PLAY_BOARD_SIZES[completion.difficulty] : 9;
    const key = `${completion.difficulty}:${size}`;
    const previous = results.get(key);
    results.set(key, {
      solved: (previous?.solved ?? 0) + 1,
      bestMs: previous ? Math.min(previous.bestMs, completion.timeMs) : completion.timeMs,
    });
  }
  return results;
}

/** Easy and Medium are played on small boards now; results from full boards are listed only if any exist. */
const FULL_SIZE_LEVELS: Difficulty[] = ['easy', 'medium'];
/** How many variants and recent games the screen lists. */
const VARIANT_ROWS = 4;
const RECENT_GAMES = 4;

export default function ProgressScreen() {
  const router = useRouter();
  const { width } = useViewport();
  const levelStars = useStore(appStore, (state) => state.levelStars);
  const boardLevel = useStore(appStore, (state) => state.sessions.level);
  const miniLevel = useStore(appStore, (state) => state.miniLevel);
  const streakDays = useStore(appStore, (state) => state.streakDays);
  const rank = playerLevel(useStore(appStore, (state) => state.xp));
  const completions = useCompletionHistory();
  const focused = useScreenFocused();
  useAppActive();

  // Each variant keeps one saved game; where it stands is read again whenever the screen comes back.
  const [variants, setVariants] = useState<VariantPosition[] | null>(null);
  useEffect(() => {
    if (!focused) return;
    let live = true;
    void Promise.all(VARIANT_MODES.map((mode) =>
      loadModeProgress(`alternate:${mode}`).then((saved) => variantPosition(mode, saved), () => variantPosition(mode, null)),
    )).then((positions) => { if (live) setVariants(positions); });
    return () => { live = false; };
  }, [focused]);

  const games = useMemo(() => [...(completions ?? [])].sort((a, b) => b.completedAt - a.completedAt), [completions]);
  const summary = useMemo(() => summarizeByDifficulty(games), [games]);
  const playing = miniLevel?.level && miniClassicStatus(miniLevel) === 'playing' ? miniLevel.difficulty
    : boardLevel?.level && !boardLevel.completed && !getSessionFailure(boardLevel) ? boardLevel.difficulty : null;
  const position = levelPosition(levelStars, playing, games.find((game) => game.slot === 'level')?.difficulty ?? null);
  const streak = currentStreak(streakDays, new Date());
  const best = longestStreak(streakDays);
  const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;
  const fullSize = FULL_SIZE_LEVELS.filter((difficulty) => summary.has(`${difficulty}:9`));
  // Variants the player has started come first, the furthest along at the top.
  const listed = variants && [...variants].sort((a, b) => Number(b.started) - Number(a.started) || b.progress - a.progress).slice(0, VARIANT_ROWS);
  const openLevels = () => router.push({ pathname: '/levels', params: { difficulty: position.difficulty } });

  // The level chips: the one before the next level, the next level, and the two after. A narrow screen has room for three.
  const chipCount = width < 312 ? 3 : 4;
  const firstChip = position.next === null ? 0 : Math.max(1, Math.min(position.next - 1, LEVEL_COUNT - (chipCount - 1)));
  const chips = position.next === null ? [] : Array.from({ length: chipCount }, (_, offset) => firstChip + offset).filter((level) => level <= LEVEL_COUNT);

  return (
    <Screen title="Your Progress">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={position.next === null
            ? `All ${position.total} levels cleared`
            : `Current position: level ${position.next}, ${DIFFICULTY_NAMES[position.difficulty]}. ${position.cleared} of ${position.total} levels cleared. Opens Levels`}
          onPress={openLevels}
          style={({ pressed }) => [styles.hero, pressed && styles.pressed]}>
          <PuzzleBlock size={88} />
          <View style={styles.heroRule} />
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>Current position</Text>
            <Text style={styles.heroTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {position.next === null ? 'All levels cleared' : `Level ${position.next} · ${DIFFICULTY_NAMES[position.difficulty]}`}
            </Text>
            {chips.length > 0 && (
              <View style={styles.chips}>
                {chips.map((level, index) => {
                  const cleared = levelStars[position.difficulty][level - 1] > 0;
                  const current = level === position.next;
                  return (
                    <View key={level} style={styles.chipStep}>
                      {/* A solid link leads out of a cleared level; a dotted one leads to levels still locked. */}
                      {index > 0 && <View style={[styles.chipLink, !cleared && !current && styles.chipLinkAhead]} />}
                      <View style={[styles.chip, current && styles.chipCurrent, !cleared && !current && styles.chipAhead]}>
                        <Text allowFontScaling={false} style={[styles.chipText, !cleared && !current && styles.chipTextAhead]}>{level}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
            <Text style={styles.heroDetail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {position.cleared} of {position.total} levels cleared · {position.stars} ★
            </Text>
          </View>
        </Pressable>

        <Card style={styles.panel}>
          {DIFFICULTIES.map((difficulty) => {
            const stars = levelStars[difficulty];
            const cleared = stars.filter((earned) => earned > 0).length;
            return (
              <View key={difficulty} style={styles.track} accessible
                accessibilityLabel={`${DIFFICULTY_NAMES[difficulty]}: ${cleared} of ${stars.length} levels cleared, ${totalStars(stars)} stars`}>
                <Text style={styles.trackName} numberOfLines={1}>{DIFFICULTY_NAMES[difficulty]}</Text>
                <Bar grow value={cleared / stars.length} />
                <Text style={styles.trackCount}>{cleared}/{stars.length}</Text>
              </View>
            );
          })}
        </Card>

        {completions === undefined ? (
          <ActivityIndicator color={colors.accent} accessibilityLabel="Loading your results" style={styles.loading} />
        ) : completions === null ? (
          <Text style={type.body}>Game results are currently unavailable.</Text>
        ) : (
          <>
            <View style={styles.tiles}>
              <Tile icon="grid-outline" tint={colors.accent} label="Puzzles solved" value={String(games.length)} />
              <Tile icon="flame" tint={colors.text} label="Current streak" value={days(streak)} />
            </View>
            <View style={styles.tiles}>
              <Tile icon="trophy" tint={colors.steel} label="Best streak" value={days(best)} />
              <Tile icon="time-outline" tint={colors.accent} label="Total play time" value={formatPlayTime(games.reduce((sum, game) => sum + game.timeMs, 0))} />
            </View>

            <Card style={[styles.panel, styles.rank]}>
              <View style={styles.rankHeading} accessible accessibilityLabel={`Player level ${rank.level}. ${rank.xp} of ${rank.next} experience.`}>
                <View style={styles.rankIcon}>
                  <Ionicons name="ribbon" size={21} color={colors.accent} />
                </View>
                <View style={styles.rankCopy}>
                  <Text style={styles.rankTitle}>Player level {rank.level}</Text>
                  <Text style={styles.small}>{rank.xp} / {rank.next} XP to the next level</Text>
                </View>
              </View>
              <Bar value={rank.progress} />
            </Card>

            <Text style={styles.heading} accessibilityRole="header">Best Times</Text>
            <View style={styles.times}>
              {ENABLED_DIFFICULTIES.map((difficulty, index) => {
                const size = PLAY_BOARD_SIZES[difficulty];
                const stats = summary.get(`${difficulty}:${size}`);
                return (
                  <View key={difficulty} style={[styles.time, index > 0 && styles.timeDivided]} accessible
                    accessibilityLabel={`${DIFFICULTY_NAMES[difficulty]}, ${size} by ${size}: ${stats ? `best time ${formatTime(stats.bestMs)}, ${stats.solved} solved` : 'not played yet'}`}>
                    <Text style={styles.timeName} numberOfLines={1}>{DIFFICULTY_NAMES[difficulty]}</Text>
                    <Text style={styles.timeValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{stats ? formatTime(stats.bestMs) : '–'}</Text>
                    <Text style={styles.small} numberOfLines={1}>{size} × {size}</Text>
                    <Text style={styles.small} numberOfLines={1}>{stats?.solved ?? 0} solved</Text>
                  </View>
                );
              })}
            </View>
            {fullSize.map((difficulty) => {
              const stats = summary.get(`${difficulty}:9`)!;
              return (
                <Text key={difficulty} style={styles.small}>
                  {DIFFICULTY_NAMES[difficulty]} on a 9 × 9 board: best {formatTime(stats.bestMs)}, {stats.solved} solved.
                </Text>
              );
            })}
          </>
        )}

        {listed && (
          <>
            <Text style={styles.heading} accessibilityRole="header">Variant Progress</Text>
            <Card style={styles.panel}>
              {listed.map(({ mode, puzzle, count, started, solved, progress }) => {
                const name = ALTERNATE_MODES[mode].name.replace(' Sudoku', '');
                const status = !started ? 'Not started' : solved && puzzle === count ? `All ${count} solved` : `Puzzle ${puzzle} of ${count}`;
                return (
                  <Pressable key={mode} accessibilityRole="button" accessibilityLabel={`${ALTERNATE_MODES[mode].name}, ${status}`}
                    onPress={() => router.push({ pathname: '/alternate', params: { mode, source: 'picker' } })}
                    style={({ pressed }) => [styles.variant, pressed && styles.pressed]}>
                    <VariantPreview mode={mode} size={34} />
                    <Text style={styles.variantName} numberOfLines={1}>{name}</Text>
                    <Bar grow value={progress} />
                    <Text style={[styles.small, styles.variantStatus]} numberOfLines={1}>{status}</Text>
                  </Pressable>
                );
              })}
              <Pressable accessibilityRole="button" accessibilityLabel="View all variants" onPress={() => router.dismissTo('/variants')}
                style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
                <Text style={styles.moreLabel}>View all variants</Text>
                <Ionicons name="chevron-forward" size={17} color={colors.accent} />
              </Pressable>
            </Card>
          </>
        )}

        {games.length > 0 && (
          <>
            <Text style={styles.heading} accessibilityRole="header">Recent Games</Text>
            <Card style={styles.list}>
              {games.slice(0, RECENT_GAMES).map((game, index) => (
                <Pressable key={game.sessionId} accessibilityRole="button" accessibilityLabel={`${gameLabel(game)}, ${formatTime(game.timeMs)}`}
                  onPress={() => router.push({ pathname: '/results', params: { id: game.sessionId } })}
                  style={({ pressed }) => [styles.listRow, index > 0 && styles.listDivided, pressed && styles.pressed]}>
                  <Ionicons name={game.slot === 'level' ? 'flag-outline' : game.slot === 'daily' ? 'calendar-outline' : 'grid-outline'} size={22} color={colors.accent} />
                  <Text style={styles.listLabel} numberOfLines={1}>{gameLabel(game)}</Text>
                  <Text style={styles.listValue}>{formatTime(game.timeMs)}</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.text} />
                </Pressable>
              ))}
            </Card>
          </>
        )}

        <Text style={styles.heading} accessibilityRole="header">More</Text>
        <Card style={styles.list}>
          <Link icon="search-outline" label="Mistake Review" detail="Revisit mistakes from past games" onPress={() => router.push('/mistake-review')} />
          <Link icon="flash-outline" label="Speed Round Statistics" divided onPress={() => router.push('/speed-statistics')} />
          <Link icon="trophy-outline" label="Achievements" divided onPress={() => router.push('/achievements')} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

/** A slim progress bar. `value` runs from 0 to 1. `grow` lets it take the free width of a row. */
function Bar({ value, grow }: { value: number; grow?: boolean }) {
  const share = Math.max(0, Math.min(1, value));
  return (
    <View style={[styles.bar, grow && styles.barGrow]}>
      {/* A little is always drawn once anything is done, so the first step is visible. */}
      <View style={[styles.barFill, { width: `${share > 0 ? Math.max(6, share * 100) : 0}%` }]} />
    </View>
  );
}

function Tile({ icon, tint, label, value }: { icon: IconName; tint: string; label: string; value: string }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={26} color={tint} />
      <View style={styles.tileCopy}>
        <Text style={styles.tileLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{label}</Text>
        <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Text>
      </View>
    </View>
  );
}

function Link({ icon, label, detail, divided, onPress }: { icon: IconName; label: string; detail?: string; divided?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${label}, ${detail}` : label} onPress={onPress}
      style={({ pressed }) => [styles.listRow, divided && styles.listDivided, pressed && styles.pressed]}>
      <Ionicons name={icon} size={22} color={colors.accent} />
      <View style={styles.rankCopy}>
        <Text style={styles.linkLabel} numberOfLines={1}>{label}</Text>
        {detail ? <Text style={styles.small} numberOfLines={1}>{detail}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xxl, gap: spacing.md, maxWidth: 520, width: '100%', alignSelf: 'center' },
  pressed: { opacity: 0.8 },
  loading: { alignSelf: 'center', marginVertical: spacing.lg },
  heading: { fontSize: 21, lineHeight: 26, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  small: { fontSize: 13, lineHeight: 17, color: colors.textDim },

  hero: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: 20, overflow: 'hidden',
    backgroundColor: colors.accent, backgroundImage: 'linear-gradient(160deg, #2A5BE8 0%, #1D4ADA 52%, #1840C6 100%)', boxShadow: shadows.blue,
  },
  heroRule: { width: 1.5, alignSelf: 'stretch', borderRadius: 1, backgroundColor: 'rgba(255, 255, 255, 0.35)' },
  heroCopy: { flex: 1, gap: 6 },
  heroEyebrow: { fontSize: 14, lineHeight: 18, fontWeight: '600', color: '#DCE6FF' },
  heroTitle: { fontSize: 25, lineHeight: 30, fontWeight: '700', color: '#FFFFFF' },
  heroDetail: { fontSize: 14, lineHeight: 18, fontWeight: '500', color: '#DCE6FF' },
  chips: { flexDirection: 'row', alignItems: 'center' },
  chipStep: { flexDirection: 'row', alignItems: 'center' },
  chipLink: { width: 12, height: 2.5, backgroundColor: '#FFFFFF' },
  chipLinkAhead: { backgroundColor: 'rgba(255, 255, 255, 0.45)' },
  chip: {
    minWidth: 34, height: 30, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderRadius: 9,
    backgroundColor: '#FFFFFF', borderWidth: 2.5, borderColor: '#FFFFFF',
  },
  chipCurrent: { borderColor: colors.text },
  chipAhead: { backgroundColor: 'rgba(255, 255, 255, 0.16)', borderColor: 'rgba(255, 255, 255, 0.4)' },
  chipText: { fontSize: 15, lineHeight: 19, fontWeight: '700', color: colors.text, includeFontPadding: false },
  chipTextAhead: { color: '#FFFFFF' },

  panel: { padding: spacing.lg, gap: spacing.md, backgroundImage: gradients.panel },
  track: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  trackName: { width: 66, fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.text },
  trackCount: { width: 44, textAlign: 'right', fontSize: 14, lineHeight: 18, fontWeight: '600', color: colors.textDim, fontVariant: ['tabular-nums'] },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: '#DCE3F1' },
  barGrow: { flex: 1 },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },

  tiles: { flexDirection: 'row', gap: spacing.md },
  tile: {
    flex: 1, minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
    borderRadius: 16, backgroundColor: colors.steelSoft, backgroundImage: gradients.mist, boxShadow: shadows.card,
  },
  tileCopy: { flex: 1 },
  tileLabel: { fontSize: 13, lineHeight: 17, fontWeight: '600', color: colors.textDim },
  tileValue: { fontSize: 23, lineHeight: 28, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },

  rank: { gap: spacing.md },
  rankHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rankIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSoft },
  rankCopy: { flex: 1 },
  rankTitle: { fontSize: 18, lineHeight: 23, fontWeight: '700', color: colors.text },

  times: {
    flexDirection: 'row', paddingVertical: spacing.md, borderRadius: 16,
    backgroundColor: colors.blueSoft, backgroundImage: 'linear-gradient(180deg, #E7EEFE 0%, #D6E1FB 100%)', boxShadow: shadows.card,
  },
  time: { flex: 1, alignItems: 'center', gap: 1, paddingHorizontal: spacing.xs },
  timeDivided: { borderLeftWidth: 1.5, borderLeftColor: colors.accentEdge },
  timeName: { fontSize: 14, lineHeight: 18, fontWeight: '600', color: colors.text },
  timeValue: { fontSize: 22, lineHeight: 27, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },

  variant: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  variantName: { width: 84, fontSize: 16, lineHeight: 21, fontWeight: '600', color: colors.text },
  variantStatus: { width: 88, textAlign: 'right' },
  more: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 32, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.line },
  moreLabel: { fontSize: 16, lineHeight: 21, fontWeight: '600', color: colors.accent },

  list: { backgroundImage: gradients.panel },
  listRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  listDivided: { borderTopWidth: 1, borderTopColor: colors.line },
  listLabel: { flex: 1, fontSize: 16, lineHeight: 21, fontWeight: '600', color: colors.text },
  linkLabel: { fontSize: 16, lineHeight: 21, fontWeight: '600', color: colors.text },
  listValue: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
});
