import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { dateKeyOf } from '../../game/daily';
import { WEEKLY_DIFFICULTIES, localWeekKey, weeklyProgress } from '../../game/events';
import { appStore } from '../../state/app';
import { useStore } from '../../state/store';
import { DeskCalendar, MedalArt, Pawn, PencilTiles, Rays, Sprig, Stopwatch } from '../../ui/art';
import { HelpButton, Screen } from '../../ui/controls';
import { useAppActive, useScreenFocused } from '../../ui/hooks';
import { Text } from '../../ui/Text';
import { colors, gradients, shadows, spacing } from '../../ui/theme';

/** Content never grows wider than this, so tablets and unfolded phones keep the phone layout. */
const MAX_WIDTH = 480;

/** The Challenges section of the bottom bar: every way to play that is more than a plain game. */
export default function ChallengesScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const daily = useStore(appStore, (s) => s.sessions.daily);
  const dailyCompleted = useStore(appStore, (s) => s.dailyCompleted);
  const weeklyCompleted = useStore(appStore, (s) => s.weeklyCompleted);
  // The date is re-read when the screen or the app comes back, so the day and the week roll over on time.
  useScreenFocused();
  useAppActive();
  const today = dateKeyOf(new Date());
  const week = weeklyProgress(localWeekKey(), weeklyCompleted);

  // Every picture is sized from the content width, so the layout keeps its proportions on any phone.
  const content = Math.min(width, MAX_WIDTH) - spacing.lg * 2;
  // Large type follows the width too, between a readable minimum and the designed size.
  const scaled = (size: number) => Math.round(Math.min(size, Math.max(size * 0.74, (content / 358) * size)));
  const title = (size: number) => [styles.title, { fontSize: scaled(size), lineHeight: Math.round(scaled(size) * 1.16) }];
  const detail = [styles.detail, { fontSize: scaled(16), lineHeight: scaled(21) }];

  const dailyDone = dailyCompleted.includes(today);
  const dailyOpen = daily?.dateKey === today && !daily.completed;
  const dailyDetail = dailyDone ? 'Completed today' : dailyOpen ? 'In progress' : 'Today’s puzzle';
  const dailyAction = dailyDone ? 'View' : dailyOpen ? 'Continue' : 'Play';
  const stages = WEEKLY_DIFFICULTIES.length;
  const weeklyDetail = week.earned ? 'Badge earned' : `${week.completed.length} / ${stages} complete`;

  return (
    <Screen title="Challenges" right={<HelpButton topic="challenges" />}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Daily Puzzle, ${dailyDetail}`}
          onPress={() => router.push('/daily')}
          style={({ pressed }) => [styles.card, styles.daily, { minHeight: Math.round(content * 0.42) }, pressed && styles.pressed]}>
          <Sprig size={content * 0.17} style={[styles.pinned, { right: content * 0.33, bottom: -2 }]} />
          <Sprig size={content * 0.15} style={[styles.pinned, { right: -content * 0.03, bottom: -2 }]} />
          <DeskCalendar size={content * 0.31} style={[styles.pinned, { right: content * 0.045, bottom: content * 0.035 }]} />
          <View style={styles.titleRow}>
            <Text style={title(29)} numberOfLines={1}>Daily Puzzle</Text>
            <Rays size={scaled(19)} color="#FFB300" />
          </View>
          <Text style={detail} numberOfLines={1}>{dailyDetail}</Text>
          <View style={[styles.play, { minWidth: content * 0.36 }]}>
            <Text style={[styles.playLabel, { fontSize: scaled(19), lineHeight: scaled(24) }]} numberOfLines={1}>{dailyAction}</Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Weekly Challenge, ${week.earned ? 'badge earned' : `${week.completed.length} of ${stages} complete`}`}
          onPress={() => router.push('/weekly')}
          style={({ pressed }) => [styles.card, styles.weekly, { minHeight: Math.round(content * 0.32) }, pressed && styles.pressed]}>
          <MedalArt size={content * 0.2} />
          <View style={styles.weeklyCopy}>
            <Text style={title(25)} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Weekly Challenge</Text>
            <View style={styles.track}>
              <View style={styles.trackLine} />
              {WEEKLY_DIFFICULTIES.map((difficulty) => {
                const done = week.completed.includes(difficulty);
                return (
                  <View key={difficulty} style={[styles.stage, done && styles.stageDone]}>
                    {done && <Ionicons name="checkmark" size={15} color={colors.onAccent} />}
                  </View>
                );
              })}
            </View>
            <Text style={detail} numberOfLines={1}>{weeklyDetail}</Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Challenge a Friend, Play the same puzzle"
          onPress={() => router.push('/challenge')}
          style={({ pressed }) => [styles.card, styles.friend, { minHeight: Math.round(content * 0.25) }, pressed && styles.pressed]}>
          <View style={styles.friendCopy}>
            <Text style={title(21)} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Challenge a Friend</Text>
            <Text style={detail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Play the same puzzle</Text>
          </View>
          <View style={{ width: content * 0.26, height: content * 0.19 }}>
            <Sprig size={content * 0.11} style={[styles.pinned, { left: 0, bottom: 0 }]} />
            <Sprig size={content * 0.11} style={[styles.pinned, { right: 0, bottom: 0 }]} />
            <Pawn color="orange" size={content * 0.15} style={[styles.pinned, { left: content * 0.045, bottom: 0 }]} />
            <Pawn color="blue" size={content * 0.185} style={[styles.pinned, { left: content * 0.125, bottom: content * 0.008 }]} />
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>

        <View style={styles.pair}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Your Puzzle, Enter a puzzle"
            onPress={() => router.push('/custom')}
            style={({ pressed }) => [styles.card, styles.half, styles.custom, { minHeight: Math.round(content * 0.5) }, pressed && styles.pressed]}>
            <Text style={title(22)} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Your Puzzle</Text>
            <Text style={detail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Enter a puzzle</Text>
            <View style={styles.halfArt}>
              <Sprig size={content * 0.11} style={[styles.pinned, { left: -content * 0.01, bottom: 0 }]} />
              <Sprig size={content * 0.11} style={[styles.pinned, { right: -content * 0.01, bottom: 0 }]} />
              <PencilTiles size={content * 0.27} />
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Speed Round, 1 to 10 minutes"
            onPress={() => router.push('/speed-round')}
            style={({ pressed }) => [styles.card, styles.half, styles.speed, { minHeight: Math.round(content * 0.5) }, pressed && styles.pressed]}>
            <Text style={title(22)} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Speed Round</Text>
            <Text style={detail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>1–10 minutes</Text>
            <View style={[styles.halfArt, styles.speedArt]}>
              <Sprig size={content * 0.11} style={[styles.pinned, { right: -content * 0.01, bottom: 0 }]} />
              <View style={styles.speedLines}>
                <View style={[styles.speedLine, { width: content * 0.045 }]} />
                <View style={[styles.speedLine, { width: content * 0.07 }]} />
                <View style={[styles.speedLine, { width: content * 0.04 }]} />
              </View>
              <Stopwatch size={content * 0.21} />
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center',
    paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.lg, gap: spacing.md,
  },
  pressed: { opacity: 0.8 },
  card: { borderRadius: 18, overflow: 'hidden', boxShadow: shadows.card },
  pinned: { position: 'absolute' },
  title: { flexShrink: 1, fontWeight: '700', color: colors.text },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  detail: { fontWeight: '600', color: colors.text },

  daily: { justifyContent: 'center', alignItems: 'flex-start', gap: spacing.xs, padding: spacing.lg, backgroundColor: colors.sky, backgroundImage: gradients.sky },
  play: {
    minHeight: 42, marginTop: spacing.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, borderRadius: 21,
    backgroundColor: '#FBEEDA', backgroundImage: 'linear-gradient(180deg, #FFF8EA, #F6E4C8)', borderBottomWidth: 3, borderBottomColor: '#D9C29C',
  },
  playLabel: { fontWeight: '700', color: colors.text },

  weekly: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    backgroundColor: colors.purpleSoft, backgroundImage: 'linear-gradient(180deg, #EEE7FD 0%, #DFD5F8 100%)',
  },
  weeklyCopy: { flex: 1, alignItems: 'center', gap: spacing.sm },
  track: { width: '72%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  trackLine: { position: 'absolute', left: 10, right: 10, height: 3, borderRadius: 2, backgroundColor: '#B9A6EA' },
  stage: {
    width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFF8EE', borderWidth: 2, borderColor: '#B9A6EA',
  },
  stageDone: { backgroundColor: colors.purple, borderColor: colors.purple },

  friend: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingLeft: spacing.lg, paddingRight: spacing.md,
    borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface, backgroundImage: gradients.panel,
  },
  friendCopy: { flex: 1, gap: 2, paddingVertical: spacing.md },

  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1, padding: spacing.md, paddingBottom: 0, gap: 2 },
  custom: { backgroundColor: colors.goodSoft, backgroundImage: 'linear-gradient(180deg, #E6F5E4 0%, #D3ECD1 100%)' },
  speed: { backgroundColor: colors.purpleSoft, backgroundImage: 'linear-gradient(180deg, #F0EAFD 0%, #E2D9F9 100%)' },
  halfArt: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingTop: spacing.sm, paddingBottom: spacing.sm },
  speedArt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  speedLines: { alignItems: 'flex-end', gap: 6 },
  speedLine: { height: 4, borderRadius: 2, backgroundColor: colors.blue },
});
