import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { getPuzzle } from '../data/pool';
import { DIFFICULTY_NAMES } from '../engine/grader';
import type { DrillTechnique, PuzzleRecord } from '../engine/pool';
import { parseDateKey } from '../game/daily';
import { DRILL_INFO } from '../game/drills';
import { TECHNIQUE_PACKS } from '../game/learning';
import { LEVEL_COUNT } from '../game/levels';
import { PLAY_BOARD_SIZES, isMiniResult } from '../game/playFormat';
import { appStore, getCompletion, openLevel, watchAdToDoubleRewards } from '../state/app';
import { formatTime } from '../state/clock';
import { useStore } from '../state/store';
import type { Completion } from '../storage/repository';
import { AdOffer } from '../ui/AdOffer';
import { Rays, Ribbon, TrophyArt } from '../ui/art';
import { BannerSlot } from '../ui/BannerSlot';
import { ChallengeResults, formatChallengeTime } from '../ui/ChallengeResults';
import { Button, Card, type IconName, Screen } from '../ui/controls';
import { Motion } from '../ui/Motion';
import { Text } from '../ui/Text';
import { colors, gradients, radius, spacing, type, useReducedMotion } from '../ui/theme';

/**
 * The lesson most relevant to a puzzle, taken from its verified solution path: the
 * hardest practice technique that path actually uses.
 */
function lessonFor(puzzle: PuzzleRecord | null): { technique: DrillTechnique; times: number } | null {
  if (!puzzle) return null;
  for (const technique of ['lockedCandidates', 'nakedSingle', 'hiddenSingle'] as DrillTechnique[]) {
    const times = puzzle.techniques[technique] ?? 0;
    if (times > 0) return { technique, times };
  }
  return null;
}

export default function ResultsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  // The picture scales with the screen, within limits.
  const art = Math.round(Math.min(Math.max(Math.min(width, 520) * 0.5, 150), 210));
  const [completion, setCompletion] = useState<Completion | null | undefined>(undefined);
  const lastRewards = useStore(appStore, (s) => s.lastRewards);

  useEffect(() => {
    let live = true;
    void getCompletion(id ?? '').then(
      (result) => { if (live) setCompletion(result); },
      () => { if (live) setCompletion(null); },
    );
    return () => {
      live = false;
    };
  }, [id]);

  if (completion === undefined) return <Screen title="" back={false}>{null}</Screen>;

  if (completion === null) {
    return (
      <Screen title="Results">
        <View style={styles.missing}>
          <Text style={type.body}>This result is no longer available.</Text>
          <Button label="Home" variant="primary" onPress={() => router.replace('/')} />
        </View>
      </Screen>
    );
  }

  const puzzle = getPuzzle(completion.puzzleId);
  const pack = completion.techniquePack;
  const lesson = pack ? null : lessonFor(puzzle);
  const isDaily = completion.slot === 'daily' && completion.dateKey;
  const isWeekly = completion.slot === 'weekly';
  const isMini = isMiniResult(completion);
  const level = completion.slot === 'level' ? completion.level ?? null : null;
  const rewards = lastRewards?.sessionId === completion.sessionId ? lastRewards : null;
  const credits = rewards?.grants.reduce((sum, grant) => sum + grant.credits, 0) ?? 0;
  const size = PLAY_BOARD_SIZES[completion.difficulty];
  const reviewCount = completion.mistakeReview?.length ?? 0;
  const challengeScore = completion.challengeCode ? {
    challengeCode: completion.challengeCode,
    sessionId: completion.sessionId,
    timeMs: completion.timeMs,
    mistakes: completion.mistakes,
    hints: completion.hints,
  } : null;
  const subtitle = isDaily
    ? `Daily puzzle · ${parseDateKey(completion.dateKey!).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}`
    : level !== null ? `Level ${level} · ${DIFFICULTY_NAMES[completion.difficulty]}${isMini ? ` · ${size} × ${size}` : ''}`
    : pack ? `${TECHNIQUE_PACKS[pack].title} practice`
      : isWeekly ? `Weekly challenge · ${DIFFICULTY_NAMES[completion.difficulty]}`
        : isMini ? `${DIFFICULTY_NAMES[completion.difficulty]} · ${size} × ${size}`
        : `${DIFFICULTY_NAMES[completion.difficulty]} ${challengeScore ? 'challenge' : 'puzzle'}`;

  if (level !== null) {
    return <LevelCleared completion={completion} level={level} rewards={rewards} lesson={lesson} reducedMotion={reducedMotion} />;
  }

  return (
    <Screen back={false}>
      <ScrollView
        automaticallyAdjustKeyboardInsets={!!challengeScore}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps={challengeScore ? 'handled' : 'never'}
        showsVerticalScrollIndicator={false}>
        <Motion reduced={reducedMotion} style={styles.hero}>
          <Ribbon tone="blue">
            <Text style={styles.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {challengeScore ? 'Challenge complete!' : 'Puzzle solved!'}
            </Text>
          </Ribbon>
          <View style={styles.art}>
            <Rays size={art * 0.16} />
            <Motion reduced={reducedMotion} variant="pop">
              <TrophyArt size={art} />
            </Motion>
            <Rays size={art * 0.16} flip />
          </View>
        </Motion>

        <Card style={styles.stats}>
          <Text style={styles.subtitle} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75}>{subtitle}</Text>
          <View style={styles.statRows}>
            <Stat
              label={challengeScore ? 'Active time' : 'Time'}
              value={challengeScore ? formatChallengeTime(completion.timeMs) : formatTime(completion.timeMs)}
              icon="timer-outline"
            />
            <Stat label="Mistakes" value={String(completion.mistakes)} icon="warning" divided />
            {!isMini && <Stat label={pack ? 'Guided moves' : 'Hints'} value={String(completion.hints)} icon="bulb" divided />}
          </View>
        </Card>

        {rewards && (
          <View style={styles.xp} accessible accessibilityLabel={`${rewards.xp} experience points`}>
            <Rays size={18} />
            <View style={styles.xpPill}>
              <Ionicons name="star" size={24} color="#FDB42F" />
              <Text style={styles.xpText}>+{rewards.xp} XP</Text>
            </View>
            <Rays size={18} flip />
          </View>
        )}

        {rewards && rewards.grants.length > 0 && (
          <Card style={styles.rewards}>
            <View style={styles.lessonLabel}>
              <Ionicons name="gift" size={18} color={colors.orange} />
              <Text style={styles.lessonEyebrow}>REWARDS</Text>
            </View>
            {rewards.grants.map((grant) => (
              <View key={grant.id} style={styles.rewardRow} accessible accessibilityLabel={`${grant.label}, ${grant.credits} hint ${grant.credits === 1 ? 'credit' : 'credits'}`}>
                <Text style={[type.body, styles.rewardLabel]}>{grant.label}</Text>
                <Text style={styles.rewardCredits}>+{grant.credits}</Text>
                <Ionicons name="bulb" size={16} color={colors.orange} />
              </View>
            ))}
            {credits > 0 && (
              <Text style={type.dim} accessibilityLiveRegion="polite">
                {rewards.doubled ? `Doubled: ${credits * 2} hint credits added.` : `${credits} hint ${credits === 1 ? 'credit' : 'credits'} added.`}
              </Text>
            )}
            {credits > 0 && !rewards.doubled && (
              <AdOffer
                label={`Watch ad: +${credits} more`}
                detail="Doubles the hint credits from this game"
                lost="the credits were not doubled"
                onWatch={() => watchAdToDoubleRewards(completion.sessionId)}
              />
            )}
          </Card>
        )}

        {challengeScore && <ChallengeResults key={challengeScore.sessionId} score={challengeScore} />}

        {reviewCount > 0 && (
          <Button
            label="Review mistakes"
            detail={`${reviewCount} ${reviewCount === 1 ? 'entry' : 'entries'} to revisit`}
            icon="search-outline"
            trailingIcon="chevron-forward"
            onPress={() => router.push({ pathname: '/mistake-review', params: { id: completion.sessionId } })}
          />
        )}

        {lesson && (
          <Card style={styles.lesson}>
            <View style={styles.lessonLabel}>
              <Ionicons name="school-outline" size={17} color={colors.purple} />
              <Text style={styles.lessonEyebrow}>TECHNIQUE IN THIS PUZZLE</Text>
            </View>
            <Text style={type.heading}>{DRILL_INFO[lesson.technique].title}</Text>
            <Text style={type.dim}>
              {DRILL_INFO[lesson.technique].summary} The logical solution uses it {lesson.times === 1 ? 'once' : `${lesson.times} times`}.
            </Text>
            <Button
              label={`Practice ${DRILL_INFO[lesson.technique].title}`}
              icon="school-outline"
              onPress={() => router.push({ pathname: '/practice/[technique]', params: { technique: lesson.technique } })}
            />
          </Card>
        )}

        <View style={styles.actions}>
          {isDaily ? (
                <Button label="Daily calendar" variant="primary" large icon="calendar-outline" onPress={() => router.replace('/daily')} />
              ) : challengeScore ? (
                <Button label="Challenge a Friend" variant="primary" large icon="people-outline" onPress={() => router.dismissTo('/challenge')} />
              ) : isWeekly ? (
                <Button label="Weekly Challenge" variant="primary" large icon="calendar-outline" onPress={() => router.dismissTo('/weekly')} />
              ) : pack ? (
                <Button label="Technique Packs" variant="primary" large icon="layers-outline" onPress={() => router.dismissTo({ pathname: '/practice/packs', params: { pack } })} />
              ) : (
            <Button label="New Game" variant="primary" large icon="play" onPress={() => router.replace('/new-game')} />
          )}
          <Button label="Home" icon="home" onPress={() => router.dismissTo('/')} />
        </View>
      </ScrollView>
    </Screen>
  );
}

type LastRewards = NonNullable<ReturnType<typeof appStore.getState>['lastRewards']>;

interface LevelClearedProps {
  completion: Completion;
  level: number;
  rewards: LastRewards | null;
  lesson: { technique: DrillTechnique; times: number } | null;
  reducedMotion: boolean;
}

/**
 * The result of a cleared level. Everything fits the upper part of the screen without
 * scrolling: the trophy takes whatever height the rest leaves. The strip below it holds a
 * banner ad, or one of the game's own modes when no ad can be shown.
 */
function LevelCleared({ completion, level, rewards, lesson, reducedMotion }: LevelClearedProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  // Height left for the trophy, known once the screen has been laid out.
  const [room, setRoom] = useState<number | null>(null);
  const art = room === null ? 0 : Math.round(Math.max(64, Math.min(room, Math.min(width, 520) * 0.6, 236)));
  const stars = completion.stars ?? 0;
  const isMini = isMiniResult(completion);
  const size = PLAY_BOARD_SIZES[completion.difficulty];
  const credits = rewards?.grants.reduce((sum, grant) => sum + grant.credits, 0) ?? 0;
  const paid = rewards?.doubled ? credits * 2 : credits;
  const reviewCount = completion.mistakeReview?.length ?? 0;
  const last = level >= LEVEL_COUNT;

  return (
    <Screen back={false}>
      <View style={styles.cleared}>
      {/* It only scrolls if very large text or a very short screen leaves no other way to show everything. */}
      <ScrollView style={styles.clearedScroll} contentContainerStyle={styles.clearedContent} bounces={false} overScrollMode="never" showsVerticalScrollIndicator={false}>
        <Motion reduced={reducedMotion} style={styles.clearedHero}>
          <Ribbon tone="blue">
            <Text style={styles.clearedTitle} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Level Cleared!</Text>
          </Ribbon>
          <View style={styles.trophy} accessible accessibilityLabel={`${stars} of 3 stars`} onLayout={(event) => setRoom(event.nativeEvent.layout.height)}>
            {art > 0 && (
              <>
                <Rays size={art * 0.16} />
                <Motion reduced={reducedMotion} variant="pop">
                  <TrophyArt size={art} stars={stars} />
                </Motion>
                <Rays size={art * 0.16} flip />
              </>
            )}
          </View>
        </Motion>

        <Text style={styles.clearedSubtitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
          Level {level} · {DIFFICULTY_NAMES[completion.difficulty]}{isMini ? ` · ${size} × ${size}` : ''}
        </Text>

        <View style={styles.tiles}>
          <Tile label="Time" value={formatTime(completion.timeMs)} icon="timer-outline" />
          <Tile label="Mistakes" value={String(completion.mistakes)} icon="warning" />
          {!isMini && <Tile label="Hints" value={String(completion.hints)} icon="bulb" />}
        </View>

        {rewards && (
          <View style={styles.pills}>
            <View style={styles.pill} accessible accessibilityLabel={`${rewards.xp} experience points`}>
              <Ionicons name="star" size={18} color="#FDB42F" />
              <Text style={styles.pillText}>+{rewards.xp} XP</Text>
            </View>
            {credits > 0 && (
              <View
                style={styles.pill}
                accessible
                accessibilityLiveRegion="polite"
                accessibilityLabel={`${rewards.grants.map((grant) => grant.label).join(', ')}: ${paid} hint ${paid === 1 ? 'credit' : 'credits'} added${rewards.doubled ? ', doubled' : ''}`}>
                <Ionicons name="bulb" size={18} color={colors.orange} />
                <Text style={styles.pillText}>+{paid} {paid === 1 ? 'credit' : 'credits'}</Text>
              </View>
            )}
          </View>
        )}
        {rewards && credits > 0 && !rewards.doubled && (
          <AdOffer
            label={`Watch ad: +${credits} more`}
            detail="Doubles the hint credits from this level"
            lost="the credits were not doubled"
            onWatch={() => watchAdToDoubleRewards(completion.sessionId)}
            style={styles.compact}
          />
        )}

        {(reviewCount > 0 || lesson) && (
          <View style={styles.pair}>
            {reviewCount > 0 && (
              <Shortcut label="Review mistakes" icon="search-outline"
                onPress={() => router.push({ pathname: '/mistake-review', params: { id: completion.sessionId } })} />
            )}
            {lesson && (
              <Shortcut label={`Practice ${DRILL_INFO[lesson.technique].title}`} icon="school-outline"
                onPress={() => router.push({ pathname: '/practice/[technique]', params: { technique: lesson.technique } })} />
            )}
          </View>
        )}

        <View style={styles.clearedActions}>
          {!last && (
            <Button
              label="Next level"
              variant="primary"
              large
              icon="play"
              style={styles.next}
              onPress={() => {
                void openLevel(completion.difficulty, level + 1).then((route) => { if (route) router.replace(route); }, () => undefined);
              }}
            />
          )}
          <View style={styles.pair}>
            <Button label="Levels" icon="list" variant={last ? 'primary' : 'secondary'} style={[styles.half, styles.compact]}
              onPress={() => router.dismissTo({ pathname: '/levels', params: { difficulty: completion.difficulty } })} />
            <Button label="Home" icon="home" style={[styles.half, styles.compact]} onPress={() => router.dismissTo('/')} />
          </View>
        </View>
      </ScrollView>
      </View>
      <View style={styles.banner}>
        <BannerSlot />
      </View>
    </Screen>
  );
}

/** One figure of a cleared level, in a row of two or three. */
function Tile({ label, value, icon }: { label: string; value: string; icon: IconName }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label} ${value}`}>
      <View style={styles.tileFigure}>
        <Ionicons name={icon} size={18} color={colors.orange} />
        <Text style={styles.tileValue} numberOfLines={1}>{value}</Text>
      </View>
      <Text style={styles.tileLabel} numberOfLines={1}>{label}</Text>
    </View>
  );
}

/** A small secondary link of a cleared level, in a row of one or two. */
function Shortcut({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.shortcut, pressed && styles.shortcutPressed]}>
      <Ionicons name={icon} size={17} color={colors.accent} />
      <Text style={styles.shortcutLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{label}</Text>
    </Pressable>
  );
}

function Stat({ label, value, icon, divided }: { label: string; value: string; icon: IconName; divided?: boolean }) {
  return (
    <View style={[styles.stat, divided && styles.statDivided]} accessible accessibilityLabel={`${label} ${value}`}>
      <Ionicons name={icon} size={24} color={colors.orange} />
      <Text style={styles.statLabel} numberOfLines={1}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.lg, maxWidth: 520, width: '100%', alignSelf: 'center' },
  hero: { alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  art: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  stats: { padding: spacing.lg, gap: spacing.md },
  subtitle: { fontSize: 23, lineHeight: 28, fontWeight: '700', color: colors.text, textAlign: 'center' },
  statRows: { borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#FFFDF8', paddingHorizontal: spacing.lg },
  stat: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  statDivided: { borderTopWidth: 1, borderTopColor: colors.line },
  statLabel: { flex: 1, fontSize: 18, lineHeight: 23, fontWeight: '500', color: colors.text },
  statValue: { fontSize: 22, lineHeight: 27, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  xp: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  xpPill: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm,
    borderRadius: 18, backgroundColor: '#FFD9A4', backgroundImage: gradients.amber, borderWidth: 1.5, borderColor: '#F6CE96',
  },
  xpText: { fontSize: 28, lineHeight: 34, fontWeight: '700', color: colors.orangeDeep },
  rewards: { padding: spacing.lg, gap: spacing.sm },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  rewardLabel: { flex: 1 },
  rewardCredits: { fontSize: 17, fontWeight: '700', color: colors.orangeDeep, fontVariant: ['tabular-nums'] },
  lesson: { padding: spacing.lg, gap: spacing.sm },
  lessonLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  lessonEyebrow: { ...type.label, flex: 1 },
  actions: { gap: spacing.md },
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },

  // A cleared level: the result takes 85 parts of the height, the banner strip 15.
  cleared: { flex: 85 },
  clearedScroll: { flex: 1 },
  clearedContent: {
    flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center',
    paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: 10,
  },
  banner: { flex: 15, minHeight: 76 },
  clearedHero: { flex: 1, alignItems: 'center', gap: spacing.xs },
  clearedTitle: { fontSize: 26, lineHeight: 31, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  trophy: { flex: 1, minHeight: 64, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  clearedSubtitle: { fontSize: 20, lineHeight: 25, fontWeight: '700', color: colors.text, textAlign: 'center' },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: {
    flex: 1, alignItems: 'center', paddingVertical: spacing.sm, paddingHorizontal: spacing.xs,
    borderRadius: 14, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#FFFDF8',
  },
  tileFigure: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tileValue: { fontSize: 20, lineHeight: 25, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.textDim },
  pills: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.lg, paddingVertical: 6,
    borderRadius: 16, backgroundColor: '#FFD9A4', backgroundImage: gradients.amber, borderWidth: 1.5, borderColor: '#F6CE96',
  },
  pillText: { fontSize: 19, lineHeight: 24, fontWeight: '700', color: colors.orangeDeep },
  shortcut: {
    flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.sm,
    borderRadius: 14, borderWidth: 1.5, borderColor: colors.accentEdge, backgroundColor: '#FFFDF8',
  },
  shortcutPressed: { opacity: 0.75 },
  shortcutLabel: { flexShrink: 1, fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.accent },
  clearedActions: { gap: 10 },
  next: { minHeight: 58 },
  compact: { minHeight: 48 },
});
