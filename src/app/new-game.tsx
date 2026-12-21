import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ENABLED_DIFFICULTIES } from '../data/pool';
import { DIFFICULTY_NAMES, Difficulty } from '../engine/grader';
import { miniClassicStatus } from '../game/miniClassic';
import { PLAY_BOARD_SIZES, miniModeForDifficulty, type MiniMode } from '../game/playFormat';
import { DEFAULT_SESSION_RULES, getSessionFailure, type SessionRules } from '../game/session';
import { appStore, prepareChallenge, startClassic, startMiniClassic } from '../state/app';
import { useStore } from '../state/store';
import { PuzzleBlock, Rays, Tile } from '../ui/art';
import { Button, Chip, HelpButton, Screen, type IconName } from '../ui/controls';
import { Text } from '../ui/Text';
import { colors, gradients, radius, shadows, spacing, TOUCH, type } from '../ui/theme';
import { useViewport } from '../ui/viewport';

const DIFFICULTIES: Record<Difficulty, { detail: string; tint: string; icon: IconName }> = {
  easy: { detail: 'Find the only spot for a number.', tint: '#86A8F3', icon: 'leaf' },
  medium: { detail: 'Find the only number that fits or the only spot left.', tint: colors.blue, icon: 'star' },
  hard: { detail: 'Narrow the options and find pairs.', tint: colors.accent, icon: 'diamond' },
  expert: { detail: 'Use triples and X-Wings.', tint: colors.text, icon: 'ribbon' },
};

const TIMERS = [0, 5, 10, 15] as const;
const MINI_DETAILS = { 'mini-4': 'Fill a 4 × 4 board using digits 1–4.', 'mini-6': 'Fill a 6 × 6 board using digits 1–6.' };
const MISTAKE_OPTIONS = [
  { value: 'off', label: 'Off', hint: 'Turn off the mistake counter.' },
  { value: 3, label: '3', hint: 'The game ends at 3 mistakes.' },
  { value: 5, label: '5', hint: 'The game ends at 5 mistakes.' },
  { value: 'unlimited', label: 'Unlimited', hint: 'Count mistakes without a limit.' },
] as const;

export default function NewGameScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const challengeSetup = mode === 'challenge';
  const current = useStore(appStore, (s) => s.sessions.classic);
  const currentMini = useStore(appStore, (s) => s.miniClassic);
  const [difficulty, setDifficulty] = useState<Difficulty>(ENABLED_DIFFICULTIES[0]);
  const [rules, setRules] = useState<SessionRules>(DEFAULT_SESSION_RULES);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startInProgress = useRef(false);
  const { width } = useViewport();
  // Four choices fit side by side on every phone except the very narrowest.
  const twoColumns = width < 330;
  const miniMode = challengeSetup ? null : miniModeForDifficulty(difficulty);
  const pendingMini = miniMode && currentMini && miniClassicStatus(currentMini) === 'solved' ? currentMini : null;

  const begin = () => {
    startClassic(difficulty, rules);
    router.replace({ pathname: '/game', params: { slot: 'classic' } });
  };

  const openMini = (mode: MiniMode) => router.replace({ pathname: '/alternate', params: { mode, play: 'classic' } });

  const beginMini = async (mode: MiniMode) => {
    if (startInProgress.current) return;
    startInProgress.current = true;
    setStarting(true);
    setError(null);
    try {
      await startMiniClassic(mode, rules);
      openMini(mode);
    } catch {
      setError('Could not save the new puzzle. Try again.');
    } finally {
      startInProgress.current = false;
      setStarting(false);
    }
  };

  const confirmStart = () => {
    if (challengeSetup) {
      const challenge = prepareChallenge(difficulty, rules);
      router.dismissTo({ pathname: '/challenge', params: { code: challenge.code } });
      return;
    }
    if (pendingMini) {
      openMini(pendingMini.mode);
      return;
    }
    if (miniMode) {
      const start = () => { void beginMini(miniMode); };
      if (currentMini?.progress.undo.length && miniClassicStatus(currentMini) === 'playing') {
        Alert.alert('Start a new mini puzzle?', 'Your current mini puzzle and its progress will be replaced.', [
          { text: 'Keep playing', style: 'cancel' },
          { text: 'Start new', style: 'destructive', onPress: start },
        ]);
      } else start();
      return;
    }
    if (!current || current.completed || getSessionFailure(current) || !(current.undo.length || current.redo?.length)) {
      begin();
      return;
    }
    Alert.alert('Start a new game?', 'Your current puzzle and its progress will be replaced.', [
      { text: 'Keep playing', style: 'cancel' },
      { text: 'Start new', style: 'destructive', onPress: begin },
    ]);
  };

  return (
    <Screen
      right={<HelpButton />}
      titleContent={(
        <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Tile digit={3} size={30} rotate={-14} style={styles.artTileLeft} />
          <PuzzleBlock size={112} />
          <Tile digit={4} size={30} rotate={12} style={styles.artTileRight} />
        </View>
      )}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.titleRow}>
          <Rays size={22} />
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {challengeSetup ? 'Challenge Setup' : 'Game Setup'}
          </Text>
          <Rays size={22} flip />
        </View>

        <View style={styles.group}>
          <Text accessibilityRole="header" style={styles.groupLabel}>Difficulty</Text>
          <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Difficulty">
            {ENABLED_DIFFICULTIES.map((level) => {
              const mini = challengeSetup ? null : miniModeForDifficulty(level);
              const size = PLAY_BOARD_SIZES[level];
              return (
                <Option
                  key={level}
                  label={DIFFICULTY_NAMES[level]}
                  detail={challengeSetup ? undefined : `${size} × ${size}`}
                  hint={mini ? MINI_DETAILS[mini] : DIFFICULTIES[level].detail}
                  icon={DIFFICULTIES[level].icon}
                  tint={DIFFICULTIES[level].tint}
                  twoColumns={twoColumns}
                  selected={level === difficulty}
                  onPress={() => setDifficulty(level)}
                />
              );
            })}
          </View>
          <Text style={styles.explanation}>{miniMode ? MINI_DETAILS[miniMode] : DIFFICULTIES[difficulty].detail}</Text>
        </View>

        <View style={styles.group}>
          <Text accessibilityRole="header" style={styles.groupLabel}>Time limit</Text>
          <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Time limit">
            {TIMERS.map((minutes) => (
              <Chip
                key={minutes}
                label={minutes ? `${minutes} min` : 'No limit'}
                selected={rules.timerMinutes === minutes}
                onPress={() => setRules((previous) => ({ ...previous, timerMinutes: minutes }))}
                style={twoColumns ? styles.chipWide : styles.chip}
              />
            ))}
          </View>
          <Text style={styles.explanation}>
            {rules.timerMinutes === 0 ? 'Elapsed timer follows Settings.' : 'The game ends when time runs out.'}
          </Text>
        </View>

        <View style={styles.group}>
          <Text accessibilityRole="header" style={styles.groupLabel}>Mistakes</Text>
          <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Mistakes">
            {MISTAKE_OPTIONS.map(({ value, label }) => (
              <Chip
                key={value}
                label={label}
                selected={rules.mistakes === value}
                onPress={() => setRules((previous) => ({ ...previous, mistakes: value }))}
                style={twoColumns ? styles.chipWide : value === 'unlimited' ? styles.chipLong : styles.chip}
              />
            ))}
          </View>
          <Text style={styles.explanation}>
            {MISTAKE_OPTIONS.find(({ value }) => value === rules.mistakes)?.hint}
          </Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
        <Button
          label={challengeSetup ? 'Create challenge' : pendingMini ? 'Save finished puzzle' : starting ? 'Starting…' : 'Start Game'}
          icon={challengeSetup ? 'link-outline' : 'play'}
          variant="primary"
          large
          onPress={confirmStart}
          disabled={starting}
        />
      </View>
    </Screen>
  );
}

function Option({ label, detail, hint, icon, tint, selected, twoColumns, onPress }: {
  label: string;
  detail?: string;
  hint?: string;
  icon: IconName;
  tint: string;
  selected: boolean;
  twoColumns: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityHint={hint}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.option, twoColumns && styles.optionWide, selected && styles.optionSelected, pressed && styles.pressed]}>
      <Ionicons name={icon} size={34} color={tint} />
      <Text style={styles.optionLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{label}</Text>
      {detail && <Text style={styles.optionDetail} numberOfLines={1}>{detail}</Text>}
      {selected && (
        <View style={styles.check}>
          <Ionicons name="checkmark" size={14} color={colors.onAccent} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.lg },
  art: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  artTileLeft: { marginRight: -6, marginTop: 6 },
  artTileRight: { marginLeft: -2, marginTop: 30 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginTop: -spacing.xs },
  title: { flexShrink: 1, fontSize: 34, lineHeight: 38, fontWeight: '700', color: colors.text, textAlign: 'center' },
  group: { gap: spacing.sm },
  groupLabel: { ...type.heading, fontSize: 21 },
  options: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm, rowGap: spacing.lg },
  option: {
    flexGrow: 1,
    flexBasis: '22%',
    minHeight: 104,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.xs,
    gap: 2,
    backgroundColor: colors.surface,
    backgroundImage: gradients.panel,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.md,
    boxShadow: shadows.card,
  },
  optionWide: { flexBasis: '45%' },
  optionSelected: { backgroundColor: colors.accentSoft, backgroundImage: gradients.selected, borderColor: colors.accent, borderWidth: 2.5 },
  optionLabel: { color: colors.text, fontSize: 17, lineHeight: 22, fontWeight: '700', textAlign: 'center' },
  optionDetail: { ...type.dim, fontSize: 14, lineHeight: 18, textAlign: 'center' },
  check: {
    position: 'absolute', bottom: -12, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.accent, borderWidth: 2, borderColor: '#FFFFFF',
  },
  chip: { flexBasis: '18%', flexGrow: 1, minHeight: TOUCH },
  chipLong: { flexBasis: '27%', flexGrow: 1.5, minHeight: TOUCH },
  chipWide: { flexBasis: '45%', flexGrow: 1, minHeight: TOUCH },
  explanation: { ...type.dim, fontSize: 13, lineHeight: 18, marginTop: spacing.xs },
  pressed: { opacity: 0.74 },
  footer: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  error: { ...type.dim, color: colors.warn, marginBottom: spacing.sm },
});
