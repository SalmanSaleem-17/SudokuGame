import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty } from '../engine/grader';
import {
  LEVEL_BOARD_SIZES, LEVEL_COUNT, LEVEL_TIMES, MAX_EXTRA_MISTAKES, formatLimit, isLevelUnlocked, levelRules, nextLevel, totalStars,
} from '../game/levels';
import { LEVEL_CLEAR_COINS } from '../game/coins';
import { miniClassicStatus } from '../game/miniClassic';
import { miniModeForDifficulty } from '../game/playFormat';
import { getSessionFailure } from '../game/session';
import { appStore, openLevel } from '../state/app';
import { useStore } from '../state/store';
import { PuzzleBlock } from '../ui/art';
import { Button, Chip, HelpButton, Screen, type IconName } from '../ui/controls';
import { Text } from '../ui/Text';
import { colors, gradients, radius, shadows, spacing, TOUCH, type } from '../ui/theme';

const isDifficulty = (value: unknown): value is Difficulty => DIFFICULTIES.some((difficulty) => difficulty === value);

export default function LevelsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ difficulty?: string }>();
  const levelStars = useStore(appStore, (s) => s.levelStars);
  const board = useStore(appStore, (s) => s.sessions.level);
  const mini = useStore(appStore, (s) => s.miniLevel);
  const [starting, setStarting] = useState(false);
  // Hard and Expert share one saved attempt; Easy and Medium share another.
  const boardLevel = board && !board.completed && !getSessionFailure(board) && board.level
    ? { difficulty: board.difficulty, number: board.level.number, started: board.undo.length > 0 } : null;
  const miniLevel = mini?.level && miniClassicStatus(mini) === 'playing'
    ? { difficulty: mini.difficulty as Difficulty, number: mini.level.number, started: mini.progress.undo.length > 0 } : null;

  const [difficulty, setDifficulty] = useState<Difficulty>(
    isDifficulty(params.difficulty) ? params.difficulty : miniLevel?.difficulty ?? boardLevel?.difficulty ?? 'easy',
  );
  const inProgress = miniModeForDifficulty(difficulty) ? miniLevel : boardLevel;
  const stars = levelStars[difficulty];
  const upNext = nextLevel(stars);
  const [picked, setPicked] = useState<{ difficulty: Difficulty; number: number } | null>(null);
  // Until the player picks a level, the next one to clear is selected.
  const number = picked?.difficulty === difficulty ? picked.number
    : inProgress?.difficulty === difficulty ? inProgress.number : upNext ?? LEVEL_COUNT;
  const rules = levelRules(difficulty, number);
  const times = LEVEL_TIMES[difficulty];
  const size = LEVEL_BOARD_SIZES[difficulty];
  const resuming = inProgress?.difficulty === difficulty && inProgress.number === number;
  // A level pays coins the first time it is cleared.
  const reward = stars[number - 1] === 0;
  const cleared = stars.filter((earned) => earned > 0).length;

  const play = () => {
    if (starting) return;
    setStarting(true);
    void openLevel(difficulty, number)
      .then((route) => { if (route) router.push(route); }, () => undefined)
      .finally(() => setStarting(false));
  };
  const confirmPlay = () => {
    if (!inProgress || resuming || !inProgress.started) return play();
    Alert.alert('Start this level?', `Your progress in Level ${inProgress.number} (${DIFFICULTY_NAMES[inProgress.difficulty]}) will be replaced.`, [
      { text: 'Keep playing', style: 'cancel' },
      { text: 'Start', style: 'destructive', onPress: play },
    ]);
  };

  return (
    <Screen titleContent={<PuzzleBlock size={104} />} right={<HelpButton topic="levels" />}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title} accessibilityRole="header">Levels</Text>

        <View style={styles.tracks} accessibilityRole="radiogroup" accessibilityLabel="Difficulty">
          {DIFFICULTIES.map((track) => (
            <Chip
              key={track}
              label={DIFFICULTY_NAMES[track]}
              selected={track === difficulty}
              accessibilityLabel={`${DIFFICULTY_NAMES[track]}, ${totalStars(levelStars[track])} of ${LEVEL_COUNT * 3} stars`}
              onPress={() => setDifficulty(track)}
              style={styles.track}
            />
          ))}
        </View>

        <View style={styles.progress} accessible accessibilityLabel={`${cleared} of ${LEVEL_COUNT} ${DIFFICULTY_NAMES[difficulty]} levels cleared`}>
          <Text style={styles.progressText} numberOfLines={1}>{cleared} of {LEVEL_COUNT} cleared</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.max(cleared > 0 ? 6 : 0, (cleared / LEVEL_COUNT) * 100)}%` }]} />
          </View>
          <Text style={styles.progressCount}>{cleared} / {LEVEL_COUNT}</Text>
        </View>

        <View style={styles.grid}>
          {stars.map((earned, index) => {
            const level = index + 1;
            const unlocked = isLevelUnlocked(stars, level);
            const selected = level === number;
            const status = !unlocked ? 'locked' : earned > 0 ? `${earned} of 3 stars` : 'not cleared yet';
            return (
              <Pressable
                key={level}
                disabled={!unlocked}
                accessibilityRole="radio"
                accessibilityLabel={`Level ${level}, ${status}`}
                accessibilityState={{ checked: selected, disabled: !unlocked }}
                onPress={() => setPicked({ difficulty, number: level })}
                style={({ pressed }) => [styles.tile, selected && styles.tileSelected, pressed && styles.pressed]}>
                <Text allowFontScaling={false} style={[styles.tileNumber, !unlocked && styles.tileNumberLocked]}>{level}</Text>
                {!unlocked ? (
                  <Ionicons name="lock-closed" size={13} color={colors.lineStrong} />
                ) : earned > 0 ? (
                  <View style={styles.tileStars}>
                    {[1, 2, 3].map((star) => (
                      <Ionicons key={star} name={star <= earned ? 'star' : 'star-outline'} size={11}
                        color={star <= earned ? colors.accent : colors.lineStrong} />
                    ))}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.note}>
          {DIFFICULTY_NAMES[difficulty]} levels use a {size} × {size} board. 3 stars within {formatLimit(times.threeStarSec)}, 2 stars within {formatLimit(times.twoStarSec)}, 1 star for finishing in time.
          {' '}Out of mistakes or time? An optional ad adds one more mistake or extra time, each up to {MAX_EXTRA_MISTAKES} times per level.
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.rules}>
          <Text style={styles.rulesTitle} accessibilityRole="header" numberOfLines={1}>
            Level {number} · {DIFFICULTY_NAMES[difficulty]}
          </Text>
          <View style={styles.ruleRow}>
            <Rule icon="grid-outline" tint={colors.text} text={`${size} × ${size}`} label={`${size} by ${size} board`} />
            <Rule icon="timer-outline" tint={colors.accent} text={formatLimit(rules.timeLimitSec)} label={`Time limit ${formatLimit(rules.timeLimitSec)}`} />
            <Rule icon="warning" tint={colors.accent} text={`${rules.mistakeLimit} mistakes`} label={`Mistake limit ${rules.mistakeLimit}`} />
            {reward && <Rule icon="add-circle" tint={colors.accent} text={`${LEVEL_CLEAR_COINS} coins`} label={`First clear pays ${LEVEL_CLEAR_COINS} coins`} />}
          </View>
        </View>
        <Button
          label={starting ? 'Starting…' : resuming ? 'Continue' : stars[number - 1] > 0 ? 'Play again' : 'Start Level'}
          icon="play"
          variant="primary"
          large
          onPress={confirmPlay}
          disabled={starting || !isLevelUnlocked(stars, number)}
        />
      </View>
    </Screen>
  );
}

function Rule({ icon, tint, text, label }: { icon: IconName; tint: string; text: string; label: string }) {
  return (
    <View style={styles.rule} accessible accessibilityLabel={label}>
      <Ionicons name={icon} size={18} color={tint} />
      <Text style={styles.ruleText} numberOfLines={1}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md },
  title: { fontSize: 34, lineHeight: 38, fontWeight: '700', color: colors.text, textAlign: 'center', marginTop: -spacing.xs },
  tracks: { flexDirection: 'row', gap: spacing.sm },
  track: { minHeight: 44, paddingVertical: spacing.xs },
  progress: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  progressText: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: colors.text },
  progressTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#DCE3F1', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
  progressCount: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: colors.text, fontVariant: ['tabular-nums'] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    // Five tiles per row with four gaps between them.
    flexBasis: '17%', flexGrow: 1, maxWidth: '18.6%', aspectRatio: 1.08, minHeight: TOUCH, alignItems: 'center', justifyContent: 'center', gap: 2,
    backgroundColor: colors.surface, backgroundImage: gradients.panel, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md,
    boxShadow: shadows.card,
  },
  tileSelected: { backgroundColor: colors.accentSoft, backgroundImage: gradients.selected, borderColor: colors.accent, borderWidth: 2.5 },
  tileNumber: { color: colors.text, fontSize: 19, lineHeight: 23, fontWeight: '700', fontVariant: ['tabular-nums'] },
  tileNumberLocked: { color: colors.textDim },
  tileStars: { flexDirection: 'row', gap: 1 },
  pressed: { opacity: 0.74 },
  note: { ...type.dim, fontSize: 12, lineHeight: 17, textAlign: 'center' },
  footer: {
    width: '100%', maxWidth: 520, alignSelf: 'center', gap: spacing.md,
    paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md,
  },
  rules: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: '#E7EAF3', borderWidth: 1, borderColor: '#D5DAEA' },
  rulesTitle: { ...type.heading, fontSize: 19 },
  ruleRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: spacing.xs },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  ruleText: { color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: '500', fontVariant: ['tabular-nums'] },
});
