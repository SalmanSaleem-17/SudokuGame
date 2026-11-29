import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { ALTERNATE_MODES } from '../../game/alternate';
import { dateKeyOf } from '../../game/daily';
import { LEVEL_COUNT } from '../../game/levels';
import { DAILY_GIFT_CREDITS } from '../../game/rewards';
import { listPlayNowSaves } from '../../game/savedGames';
import { appStore, isDailyGiftReady, watchAdForDailyGift } from '../../state/app';
import { useStore } from '../../state/store';
import { promptForAd } from '../../ui/adPrompt';
import { BoardArt, DeskCalendar, LevelPath, PencilTiles, Rays, Stopwatch, VariantThumb, type VariantKind } from '../../ui/art';
import { Wordmark } from '../../ui/Brand';
import { Screen, type IconName } from '../../ui/controls';
import { useScreenFocused } from '../../ui/hooks';
import { Motion } from '../../ui/Motion';
import { Text } from '../../ui/Text';
import { colors, gradients, radius, shadows, spacing, TOUCH, type, useReducedMotion } from '../../ui/theme';

const VARIANTS: { mode: VariantKind; label: string }[] = [
  { mode: 'diagonal', label: 'Diagonal' },
  { mode: 'killer', label: 'Killer' },
  { mode: 'irregular', label: 'Irregular' },
];

const MORE_MODES: { label: string; icon: IconName; tint: string; href: Href }[] = [
  { label: 'Weekly Challenge', icon: 'trophy', tint: '#F2A81D', href: '/weekly' },
  { label: 'Mini Sudoku', icon: 'grid', tint: colors.good, href: { pathname: '/alternate', params: { mode: 'mini' } } },
  { label: 'Challenge a Friend', icon: 'people', tint: colors.orange, href: '/challenge' },
  { label: 'Practice', icon: 'school', tint: colors.blue, href: '/practice' },
];

/** Content never grows wider than this, so tablets and unfolded phones keep the phone layout. */
const MAX_WIDTH = 480;

export default function HomeScreen() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const classic = useStore(appStore, (s) => s.sessions.classic);
  const mini = useStore(appStore, (s) => s.miniClassic);
  const daily = useStore(appStore, (s) => s.sessions.daily);
  const dailyCompleted = useStore(appStore, (s) => s.dailyCompleted);
  const credits = useStore(appStore, (s) => s.credits);
  const levelStars = useStore(appStore, (s) => s.levelStars);
  const levelsCleared = Object.values(levelStars).reduce((sum, stars) => sum + stars.filter((earned) => earned > 0).length, 0);
  const levelsTotal = Object.keys(levelStars).length * LEVEL_COUNT;
  const [moreOpen, setMoreOpen] = useState(false);
  useScreenFocused();
  const today = dateKeyOf(new Date());

  // Every picture is sized from the content width, so the layout keeps its proportions on any phone.
  const content = Math.min(width, MAX_WIDTH) - spacing.lg * 2;
  // Large type follows the width too, between a readable minimum and the designed size.
  const scaled = (size: number) => Math.round(Math.min(size, Math.max(size * 0.74, (content / 358) * size)));
  const shortcut = 44;
  const narrow = content < 344;
  const bannerHeight = Math.round(content * 0.26);
  const thumb = Math.floor(content * 0.175);

  const dailyDetail = dailyCompleted.includes(today) ? 'Completed today'
    : daily?.dateKey === today && !daily.completed ? 'In progress'
    : 'Today’s challenge';
  const saves = listPlayNowSaves(classic, mini);
  const savedDetail = saves.length === 0 ? 'None yet' : saves.length === 1 ? saves[0].title : `${saves.length} puzzles`;
  const giftDay = useStore(appStore, (s) => s.giftDay);
  const canRequestAds = useStore(appStore, (s) => s.ads.canRequestAds);
  const giftReady = canRequestAds && isDailyGiftReady(giftDay);
  // The ad starts only if the player chooses it in this prompt.
  const offerGift = () => promptForAd({
    title: 'Daily gift',
    message: `Watch one ad to get ${DAILY_GIFT_CREDITS} hint credits. You can do this once a day.`,
    watch: watchAdForDailyGift,
    earned: `${DAILY_GIFT_CREDITS} hint credits added. A new gift is ready tomorrow.`,
    lost: 'no credits were added',
  });

  return (
    <Screen back={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Wordmark size={content < 300 ? 36 : 40} />
          <View style={styles.shortcuts}>
            <Shortcut size={shortcut} glyph="?" label="How to Play" onPress={() => router.push('/how-to-play')} />
            <Shortcut size={shortcut} icon="trophy" label="Achievements" onPress={() => router.push('/achievements')} />
          </View>
        </View>

        <Motion reduced={reducedMotion} style={styles.hero}>
          <View style={styles.heroCopy}>
            <View accessible accessibilityRole="header" accessibilityLabel="Ready to play?">
              <Text style={[styles.heroTitle, { fontSize: scaled(36), lineHeight: scaled(40) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Ready to</Text>
              <View style={styles.titleRow}>
                <Text style={[styles.heroTitle, { fontSize: scaled(36), lineHeight: scaled(40) }]} numberOfLines={1}>play?</Text>
                <Rays size={scaled(28)} color={colors.orange} />
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Play Now"
              accessibilityHint="Choose a difficulty and rules for a new game"
              onPress={() => router.push('/new-game')}
              style={({ pressed }) => [styles.play, pressed && styles.pressed]}>
              <Ionicons name="play" size={scaled(22)} color={colors.text} />
              <Text style={[styles.playLabel, { fontSize: scaled(22), lineHeight: scaled(27) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Play Now</Text>
            </Pressable>
          </View>
          <BoardArt size={Math.round(content * 0.41)} />
        </Motion>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Saved Games, ${saves.length === 0 ? 'none yet' : savedDetail}`}
          onPress={() => router.push('/saved-games')}
          style={({ pressed }) => [styles.strip, styles.saved, pressed && styles.pressed]}>
          <Ionicons name="bookmark" size={21} color={colors.accent} />
          <Text style={styles.stripLabel} numberOfLines={1}>Saved Games</Text>
          <View style={styles.rule} />
          {!narrow && <Ionicons name="grid-outline" size={19} color={saves.length ? colors.text : colors.textFaint} />}
          <Text style={[styles.savedDetail, saves.length === 0 && styles.savedEmpty]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{savedDetail}</Text>
          <Ionicons name="chevron-forward" size={19} color={colors.text} />
        </Pressable>

        <View style={[styles.variants, narrow && styles.variantsNarrow]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sudoku Variants"
            accessibilityHint="Shows every variant with its rules"
            onPress={() => router.navigate('/variants')}
            style={({ pressed }) => [styles.variantsCopy, pressed && styles.pressed]}>
            <View style={styles.titleRow}>
              <Text style={[styles.variantsTitle, { fontSize: scaled(23), lineHeight: scaled(26) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Sudoku</Text>
              <Rays size={scaled(17)} color={colors.purple} />
            </View>
            <Text style={[styles.variantsTitle, { fontSize: scaled(23), lineHeight: scaled(26) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Variants</Text>
          </Pressable>
          <View style={styles.variantsRule} />
          {VARIANTS.map(({ mode, label }) => (
            <Pressable
              key={mode}
              accessibilityRole="button"
              accessibilityLabel={ALTERNATE_MODES[mode].name}
              onPress={() => router.push({ pathname: '/alternate', params: { mode, source: 'picker' } })}
              style={({ pressed }) => [styles.variant, { width: thumb }, pressed && styles.pressed]}>
              <VariantThumb kind={mode} size={thumb} />
              <View style={styles.variantPill}>
                <Text style={[styles.variantLabel, thumb < 60 && styles.variantLabelSmall]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{label}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        <Banner
          label="Levels"
          labelSize={scaled(29)}
          detailSize={scaled(15)}
          detail={`${levelsCleared} / ${levelsTotal} cleared`}
          spoken={`${levelsCleared} of ${levelsTotal} cleared`}
          rays={colors.orange}
          background={gradients.sun}
          fallback={colors.yellow}
          height={bannerHeight}
          onPress={() => router.push('/levels')}>
          <LevelPath size={content * 0.62} style={styles.bannerArt} />
        </Banner>
        <Banner
          label="Daily Puzzle"
          labelSize={scaled(29)}
          detailSize={scaled(15)}
          detail={dailyDetail}
          rays={colors.accent}
          background={gradients.sky}
          fallback={colors.sky}
          height={bannerHeight}
          onPress={() => router.push('/daily')}>
          <Hill size={content * 0.3} left={0.38} drop={0.7} stretch={2.4} color="#6DBB57" />
          <Hill size={content * 0.3} left={-0.03} drop={0.74} stretch={2.2} color="#3F9142" />
          <Hill size={content * 0.3} left={0.68} drop={0.66} stretch={2} color="#4FA046" />
          <DeskCalendar size={content * 0.22} style={[styles.bannerArt, { right: content * 0.1, bottom: content * 0.012 }]} />
          <Rays size={content * 0.055} color={colors.orange} style={[styles.bannerArt, { right: content * 0.035, bottom: bannerHeight * 0.42 }]} />
        </Banner>

        <PictureRow label="Speed Round" detail="1–10 minutes" artWidth={content * 0.3} onPress={() => router.push('/speed-round')}>
          <View style={styles.speedLines}>
            <View style={[styles.speedLine, { width: 18, backgroundColor: colors.yellow }]} />
            <View style={[styles.speedLine, { width: 28, backgroundColor: colors.orange }]} />
            <View style={[styles.speedLine, { width: 14, backgroundColor: colors.yellow }]} />
          </View>
          <Stopwatch size={52} />
        </PictureRow>
        <PictureRow label="Your Puzzle" detail="Enter one to solve" artWidth={content * 0.3} onPress={() => router.push('/custom')}>
          <Rays flip size={16} color={colors.purple} />
          <PencilTiles size={68} />
        </PictureRow>

        <View style={styles.more}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More ways to play"
            accessibilityState={{ expanded: moreOpen }}
            onPress={() => setMoreOpen((open) => !open)}
            style={({ pressed }) => [styles.moreHeader, pressed && styles.pressed]}>
            <Ionicons name="layers" size={24} color={colors.text} />
            <Text style={styles.moreLabel} numberOfLines={1}>More ways to play</Text>
            <Ionicons name={moreOpen ? 'chevron-up' : 'chevron-down'} color={colors.text} size={21} />
          </Pressable>
          {moreOpen && MORE_MODES.map(({ label, icon, tint, href }) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() => router.push(href)}
              style={({ pressed }) => [styles.modeRow, pressed && styles.pressed]}>
              <View style={styles.modeIcon}>
                <Ionicons name={icon} size={22} color={tint} />
              </View>
              <Text style={styles.modeLabel} numberOfLines={1}>{label}</Text>
              <Ionicons name="chevron-forward" size={19} color={colors.text} />
            </Pressable>
          ))}
        </View>

        <View style={[styles.strip, styles.footer]}>
          <View style={styles.footerItem}>
            <Ionicons name="cloud-offline-outline" size={19} color={colors.text} />
            <Text style={styles.footerText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Works offline</Text>
          </View>
          {giftReady && (
            <>
              <View style={styles.rule} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Daily gift"
                accessibilityHint={`Offers one optional ad for ${DAILY_GIFT_CREDITS} hint credits`}
                hitSlop={8}
                onPress={offerGift}
                style={({ pressed }) => [styles.footerItem, pressed && styles.pressed]}>
                <Ionicons name="gift" size={19} color={colors.accent} />
                <Text style={styles.footerText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Daily gift</Text>
              </Pressable>
            </>
          )}
          <View style={styles.rule} />
          <View style={styles.footerItem}>
            <Ionicons name="bulb-outline" size={19} color={colors.orange} />
            <Text style={styles.footerText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{credits} hint {credits === 1 ? 'credit' : 'credits'}</Text>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

/** One of the four soft square buttons beside the wordmark. */
function Shortcut({ icon, glyph, label, size, onPress }: {
  icon?: IconName;
  /** A character drawn in the game typeface instead of an icon. */
  glyph?: string;
  label: string;
  size: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      // A smaller button keeps the full touch area through its hit slop.
      hitSlop={(TOUCH - size) / 2}
      onPress={onPress}
      style={({ pressed }) => [styles.shortcut, { width: size, height: size }, pressed && styles.pressed]}>
      {icon && <Ionicons name={icon} size={Math.round(size * 0.52)} color={colors.text} />}
      {glyph && <Text allowFontScaling={false} style={[styles.shortcutGlyph, { fontSize: Math.round(size * 0.62), lineHeight: Math.round(size * 0.74) }]}>{glyph}</Text>}
    </Pressable>
  );
}

/** A wide picture link: Levels and the Daily Puzzle. The picture is passed as children and sits behind the words. */
function Banner({ label, detail, spoken, labelSize, detailSize, rays, background, fallback, height, children, onPress }: {
  label: string;
  /** Font size of the label, already scaled to the screen. */
  labelSize: number;
  detailSize: number;
  detail: string;
  /** How a screen reader says the detail, when it differs from what is shown. */
  spoken?: string;
  /** Colour of the strokes beside the label. */
  rays: string;
  background: string;
  fallback: string;
  height: number;
  children: ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${spoken ?? detail}`}
      onPress={onPress}
      style={({ pressed }) => [styles.banner, { minHeight: height, backgroundColor: fallback, backgroundImage: background }, pressed && styles.pressed]}>
      {children}
      <View style={styles.bannerCopy}>
        <View style={styles.titleRow}>
          <Text style={[styles.bannerLabel, { fontSize: labelSize, lineHeight: Math.round(labelSize * 1.16) }]} numberOfLines={1}>{label}</Text>
          <Rays size={labelSize * 0.62} color={rays} />
        </View>
        <View style={styles.bannerPill}>
          <Text style={[styles.bannerDetail, { fontSize: detailSize, lineHeight: Math.round(detailSize * 1.34) }]} numberOfLines={1}>{detail}</Text>
        </View>
      </View>
    </Pressable>
  );
}

/** A green hill at the foot of a banner: a circle stretched sideways, with only its top showing. */
function Hill({ size, left, drop, stretch, color }: { size: number; left: number; drop: number; stretch: number; color: string }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute', left: `${left * 100}%`, bottom: -size * drop, width: size, height: size, borderRadius: size / 2,
        backgroundColor: color, transform: [{ scaleX: stretch }],
      }}
    />
  );
}

/** A full-width link with a picture on its left: Speed Round and Your Puzzle. */
function PictureRow({ label, detail, artWidth, children, onPress }: { label: string; detail: string; artWidth: number; children: ReactNode; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [styles.strip, styles.row, pressed && styles.pressed]}>
      <View style={[styles.rowArt, { width: artWidth }]}>{children}</View>
      <View style={styles.rule} />
      <View style={styles.rowCopy}>
        <Text style={styles.rowLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{label}</Text>
        <Text style={styles.rowDetail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{detail}</Text>
      </View>
      <Ionicons name="chevron-forward" size={19} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: 10,
  },
  pressed: { opacity: 0.8 },
  rule: { width: 1.5, height: 24, borderRadius: 1, backgroundColor: colors.line },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  /** The cream bar shared by the saved games link, the picture rows and the footer. */
  strip: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.surface, backgroundImage: gradients.panel, boxShadow: shadows.card,
  },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs, marginBottom: 2 },
  shortcuts: { flexDirection: 'row', gap: spacing.sm, flexShrink: 0 },
  shortcut: { alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.surfaceHigh },
  shortcutGlyph: { fontWeight: '700', color: colors.text, includeFontPadding: false },

  hero: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: 14, paddingLeft: spacing.lg,
    borderRadius: radius.lg, overflow: 'hidden',
    backgroundColor: colors.accent, backgroundImage: 'linear-gradient(160deg, #2A5BE8 0%, #1D4ADA 52%, #1840C6 100%)', boxShadow: shadows.blue,
  },
  heroCopy: { flex: 1, gap: spacing.md },
  heroTitle: { fontWeight: '700', color: '#FFFFFF' },
  play: {
    minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, borderRadius: 16,
    backgroundColor: '#FBEEDA', backgroundImage: 'linear-gradient(180deg, #FFF8EA, #F6E4C8)',
    borderBottomWidth: 3, borderBottomColor: '#D9C29C',
  },
  playLabel: { flexShrink: 1, fontWeight: '700', color: colors.text },

  saved: { minHeight: 52, gap: spacing.sm, paddingHorizontal: spacing.lg },
  stripLabel: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.text, marginRight: spacing.xs },
  savedDetail: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '500', color: colors.text },
  savedEmpty: { color: colors.textFaint },

  variants: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, paddingLeft: spacing.lg,
    borderRadius: 18, borderWidth: 1.5, borderColor: '#DDD2F6',
    backgroundColor: colors.purpleSoft, backgroundImage: 'linear-gradient(180deg, #F0EAFD 0%, #E0D6F8 100%)', boxShadow: shadows.card,
  },
  variantsNarrow: { paddingLeft: spacing.md, gap: 6 },
  variantsCopy: { flex: 1, minHeight: TOUCH, justifyContent: 'center' },
  variantsTitle: { flexShrink: 1, fontWeight: '700', color: colors.text },
  variantsRule: { width: 1.5, alignSelf: 'stretch', marginVertical: spacing.sm, borderRadius: 1, backgroundColor: '#B9A6EA' },
  variant: { alignItems: 'center', gap: 6 },
  variantPill: {
    alignSelf: 'stretch', minHeight: 22, justifyContent: 'center', marginHorizontal: -2, paddingHorizontal: 2, borderRadius: 11,
    backgroundColor: '#FFF8EE', boxShadow: '0 1px 2px rgba(70, 50, 140, 0.18)',
  },
  variantLabel: { fontSize: 13, lineHeight: 17, fontWeight: '600', color: colors.text, textAlign: 'center' },
  variantLabelSmall: { fontSize: 11.5, lineHeight: 15 },

  banner: { justifyContent: 'center', borderRadius: 18, overflow: 'hidden', boxShadow: shadows.card },
  bannerArt: { position: 'absolute', right: 0, bottom: 0 },
  bannerCopy: { alignSelf: 'flex-start', alignItems: 'flex-start', gap: spacing.xs, paddingLeft: spacing.lg, paddingVertical: spacing.sm },
  bannerLabel: { fontWeight: '700', color: colors.text },
  bannerPill: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 13, backgroundColor: 'rgba(255, 249, 235, 0.9)' },
  bannerDetail: { fontWeight: '500', color: colors.text },

  row: { minHeight: 62, gap: spacing.md, paddingRight: spacing.lg, overflow: 'hidden' },
  rowArt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingLeft: spacing.sm },
  rowCopy: { flex: 1 },
  rowLabel: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.text },
  rowDetail: { fontSize: 14, lineHeight: 18, color: colors.textDim },
  speedLines: { alignItems: 'flex-end', gap: 5 },
  speedLine: { height: 4, borderRadius: 2 },

  more: {
    borderRadius: 14, borderWidth: 1.5, borderColor: colors.line, overflow: 'hidden',
    backgroundColor: colors.surface, backgroundImage: gradients.panel, boxShadow: shadows.card,
  },
  moreHeader: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg },
  moreLabel: { ...type.heading, fontSize: 18, lineHeight: 24, flex: 1 },
  modeRow: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg,
    borderTopWidth: 1, borderTopColor: colors.line,
  },
  modeIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHigh },
  modeLabel: { flex: 1, fontSize: 17, lineHeight: 22, fontWeight: '600', color: colors.text },

  footer: { minHeight: TOUCH, justifyContent: 'space-evenly', paddingHorizontal: spacing.sm, gap: spacing.xs },
  footerItem: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 28 },
  footerText: { flexShrink: 1, fontSize: 14, lineHeight: 18, fontWeight: '500', color: colors.text },
});
