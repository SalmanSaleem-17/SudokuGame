import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ALTERNATE_MODES } from '../../game/alternate';
import { shortCoins } from '../../game/coins';
import { dateKeyOf } from '../../game/daily';
import { LEVEL_COUNT } from '../../game/levels';
import { listPlayNowSaves } from '../../game/savedGames';
import { appStore } from '../../state/app';
import { useStore } from '../../state/store';
import { BoardArt, CoinIcon, DeskCalendar, LevelPath, PencilTiles, Rays, Stopwatch, VariantThumb, type VariantKind } from '../../ui/art';
import { Wordmark } from '../../ui/Brand';
import { Screen, type IconName } from '../../ui/controls';
import { useScreenFocused } from '../../ui/hooks';
import { Motion } from '../../ui/Motion';
import { Text } from '../../ui/Text';
import { colors, gradients, radius, shadows, spacing, TOUCH, type, useReducedMotion } from '../../ui/theme';
import { useViewport } from '../../ui/viewport';

const VARIANTS: { mode: VariantKind; label: string }[] = [
  { mode: 'diagonal', label: 'Diagonal' },
  { mode: 'killer', label: 'Killer' },
  { mode: 'irregular', label: 'Irregular' },
];

const MORE_MODES: { label: string; icon: IconName; tint: string; href: Href }[] = [
  { label: 'Weekly Challenge', icon: 'trophy', tint: colors.accent, href: '/weekly' },
  { label: 'Mini Sudoku', icon: 'grid', tint: colors.blue, href: { pathname: '/alternate', params: { mode: 'mini' } } },
  { label: 'Challenge a Friend', icon: 'people', tint: colors.text, href: '/challenge' },
  { label: 'Learn and Practice', icon: 'school', tint: colors.steel, href: '/learn' },
];

/** Content never grows wider than this, so tablets and unfolded phones keep the phone layout. */
const MAX_WIDTH = 480;

export default function HomeScreen() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { width } = useViewport();
  const classic = useStore(appStore, (s) => s.sessions.classic);
  const mini = useStore(appStore, (s) => s.miniClassic);
  const daily = useStore(appStore, (s) => s.sessions.daily);
  const dailyCompleted = useStore(appStore, (s) => s.dailyCompleted);
  const coins = useStore(appStore, (s) => s.coins);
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
  // The four shortcuts and the gaps between them shrink on narrow phones so the row never runs off the screen.
  const shortcut = content < 264 ? 34 : content < 300 ? 38 : content < 344 ? 40 : 44;
  const narrow = content < 344;
  const bannerHeight = Math.round(content * 0.26);
  const thumb = Math.floor(content * 0.175);

  const dailyDetail = dailyCompleted.includes(today) ? 'Completed today'
    : daily?.dateKey === today && !daily.completed ? 'In progress'
    : 'Today’s challenge';
  const saves = listPlayNowSaves(classic, mini);
  const savedDetail = saves.length === 0 ? 'None yet' : saves.length === 1 ? saves[0].title : `${saves.length} puzzles`;

  return (
    <Screen back={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Wordmark size={content < 264 ? 27 : content < 300 ? 31 : content < 344 ? 36 : 40} />
          <View style={[styles.shortcuts, content < 300 ? styles.shortcutsTight : content < 344 && styles.shortcutsClose]}>
            <Shortcut
              size={shortcut}
              art={
                // The balance sits inside the button, under the coin, so it can be read at a glance.
                <View style={styles.coinStack}>
                  <CoinIcon size={Math.round(shortcut * 0.42)} />
                  <Text allowFontScaling={false} numberOfLines={1} style={[styles.coinCount, { fontSize: Math.round(shortcut * 0.27), lineHeight: Math.round(shortcut * 0.32) }]}>
                    {shortCoins(coins)}
                  </Text>
                </View>
              }
              label={`Coins, ${coins}`}
              onPress={() => router.push('/coins')}
            />
            <Shortcut size={shortcut} glyph="?" label="How to Play" onPress={() => router.push('/how-to-play')} />
            <Shortcut size={shortcut} icon="stats-chart" label="Your Progress" onPress={() => router.push('/statistics')} />
            <Shortcut size={shortcut} icon="trophy" label="Achievements" onPress={() => router.push('/achievements')} />
          </View>
        </View>

        <Motion reduced={reducedMotion} style={styles.hero}>
          <View style={styles.heroCopy}>
            <View accessible accessibilityRole="header" accessibilityLabel="Ready to play?">
              <Text style={[styles.heroTitle, { fontSize: scaled(36), lineHeight: scaled(40) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Ready to</Text>
              <View style={styles.titleRow}>
                <Text style={[styles.heroTitle, { fontSize: scaled(36), lineHeight: scaled(40) }]} numberOfLines={1}>play?</Text>
                <Rays size={scaled(28)} color={colors.sky} />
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
              <Rays size={scaled(17)} color={colors.accent} />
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
          rays={colors.accent}
          background={gradients.skyDeep}
          fallback={colors.sky}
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
          <Hill size={content * 0.3} left={0.38} drop={0.7} stretch={2.4} color="#B9CCF7" />
          <Hill size={content * 0.3} left={-0.03} drop={0.74} stretch={2.2} color="#9DB7F3" />
          <Hill size={content * 0.3} left={0.68} drop={0.66} stretch={2} color="#ABC2F5" />
          <DeskCalendar size={content * 0.22} style={[styles.bannerArt, { right: content * 0.1, bottom: content * 0.012 }]} />
          <Rays size={content * 0.055} color={colors.accent} style={[styles.bannerArt, { right: content * 0.035, bottom: bannerHeight * 0.42 }]} />
        </Banner>

        <PictureRow label="Speed Round" detail="1–10 minutes" artWidth={content * 0.3} onPress={() => router.push('/speed-round')}>
          <View style={styles.speedLines}>
            <View style={[styles.speedLine, { width: 18, backgroundColor: colors.accentEdge }]} />
            <View style={[styles.speedLine, { width: 28, backgroundColor: colors.accent }]} />
            <View style={[styles.speedLine, { width: 14, backgroundColor: colors.accentEdge }]} />
          </View>
          <Stopwatch size={52} />
        </PictureRow>
        <PictureRow label="Your Puzzle" detail="Enter one to solve" artWidth={content * 0.3} onPress={() => router.push('/custom')}>
          <Rays flip size={16} color={colors.accent} />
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
          <View style={styles.rule} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${coins} ${coins === 1 ? 'coin' : 'coins'}`}
            accessibilityHint="Opens Coins: earn more, buy hints, extra undos and board themes"
            hitSlop={8}
            onPress={() => router.push('/coins')}
            style={({ pressed }) => [styles.footerItem, pressed && styles.pressed]}>
            <CoinIcon size={20} />
            <Text style={[styles.footerText, styles.footerCoins]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{coins.toLocaleString('en-US')} {coins === 1 ? 'coin' : 'coins'}</Text>
            <Ionicons name="chevron-forward" size={15} color={colors.text} />
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

/** One of the four soft square buttons beside the wordmark. */
function Shortcut({ icon, glyph, art, label, size, onPress }: {
  icon?: IconName;
  /** A drawn picture instead of an icon. */
  art?: ReactNode;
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
      {art}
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

/** A pale blue hill at the foot of a banner: a circle stretched sideways, with only its top showing. */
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
  /** The white bar shared by the saved games link, the picture rows and the footer. */
  strip: {
    flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.surface, backgroundImage: gradients.panel, boxShadow: shadows.card,
  },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs, marginBottom: 2 },
  shortcuts: { flexDirection: 'row', gap: spacing.sm, flexShrink: 0 },
  shortcutsClose: { gap: 6 },
  shortcutsTight: { gap: spacing.xs },
  coinStack: { alignItems: 'center', justifyContent: 'center', gap: 1 },
  coinCount: { fontWeight: '700', color: colors.accentPressed, includeFontPadding: false, fontVariant: ['tabular-nums'] },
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
    backgroundColor: '#F3F6FC', backgroundImage: 'linear-gradient(180deg, #FFFFFF, #E8EDF8)',
    borderBottomWidth: 3, borderBottomColor: '#B9C5E0',
  },
  playLabel: { flexShrink: 1, fontWeight: '700', color: colors.text },

  saved: { minHeight: 52, gap: spacing.sm, paddingHorizontal: spacing.lg },
  stripLabel: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.text, marginRight: spacing.xs },
  savedDetail: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '500', color: colors.text },
  savedEmpty: { color: colors.textFaint },

  variants: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, paddingLeft: spacing.lg,
    borderRadius: 18, borderWidth: 1.5, borderColor: '#C9D7F8',
    backgroundColor: colors.sky, backgroundImage: gradients.sky, boxShadow: shadows.card,
  },
  variantsNarrow: { paddingLeft: spacing.md, gap: 6 },
  variantsCopy: { flex: 1, minHeight: TOUCH, justifyContent: 'center' },
  variantsTitle: { flexShrink: 1, fontWeight: '700', color: colors.text },
  variantsRule: { width: 1.5, alignSelf: 'stretch', marginVertical: spacing.sm, borderRadius: 1, backgroundColor: colors.accentEdge },
  variant: { alignItems: 'center', gap: 6 },
  variantPill: {
    alignSelf: 'stretch', minHeight: 22, justifyContent: 'center', marginHorizontal: -2, paddingHorizontal: 2, borderRadius: 11,
    backgroundColor: colors.surface, boxShadow: '0 1px 2px rgba(28, 45, 100, 0.16)',
  },
  variantLabel: { fontSize: 13, lineHeight: 17, fontWeight: '600', color: colors.text, textAlign: 'center' },
  variantLabelSmall: { fontSize: 11.5, lineHeight: 15 },

  banner: { justifyContent: 'center', borderRadius: 18, overflow: 'hidden', boxShadow: shadows.card },
  bannerArt: { position: 'absolute', right: 0, bottom: 0 },
  bannerCopy: { alignSelf: 'flex-start', alignItems: 'flex-start', gap: spacing.xs, paddingLeft: spacing.lg, paddingVertical: spacing.sm },
  bannerLabel: { fontWeight: '700', color: colors.text },
  bannerPill: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 13, backgroundColor: 'rgba(255, 255, 255, 0.9)' },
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
  footerCoins: { fontWeight: '700' },
  footerText: { flexShrink: 1, fontSize: 14, lineHeight: 18, fontWeight: '500', color: colors.text },
});
