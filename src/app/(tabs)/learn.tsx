import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { drillsOf } from '../../data/pool';
import { DRILL_TECHNIQUES } from '../../engine/pool';
import { ALTERNATE_MODES } from '../../game/alternate';
import { DRILL_INFO } from '../../game/drills';
import { TECHNIQUE_PACKS } from '../../game/learning';
import { VARIANT_MODES } from '../../game/variantGuides';
import { Pawn, PuzzleBlock, Rays, Sprig, Tile, VariantPreview } from '../../ui/art';
import { Screen } from '../../ui/controls';
import { PRACTICE_STYLES, PracticePreview } from '../../ui/PracticePreview';
import { Text } from '../../ui/Text';
import { colors, gradients, shadows, spacing } from '../../ui/theme';
import { useViewport } from '../../ui/viewport';

/** Content never grows wider than this, so tablets and unfolded phones keep the phone layout. */
const MAX_WIDTH = 520;
/** Width kept at both ends of the header, so the title stays centred beside the Progress link. */
const HEADER_SIDE = 104;

const packNames = Object.values(TECHNIQUE_PACKS).map((pack) => pack.title);
const PACKS_DETAIL = `${packNames.slice(0, -1).join(', ')} & ${packNames[packNames.length - 1]}`;

/** The Learn section of the bottom bar: the tutorial, practice drills, technique packs and the variant guides. */
export default function LearnScreen() {
  const router = useRouter();
  const { width } = useViewport();
  const content = Math.min(width, MAX_WIDTH) - spacing.lg * 2;
  const [guidesOpen, setGuidesOpen] = useState(false);

  return (
    <Screen
      title="Learn"
      sideWidth={HEADER_SIDE}
      right={(
        <Pressable accessibilityRole="button" accessibilityLabel="Your Progress" onPress={() => router.push('/statistics')}
          style={({ pressed }) => [styles.progress, pressed && styles.pressed]}>
          <Ionicons name="stats-chart" size={18} color={colors.accent} />
          <Text style={styles.progressLabel} numberOfLines={1}>Progress</Text>
        </Pressable>
      )}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="How to Play, Start tutorial"
          onPress={() => router.push('/how-to-play')}
          style={({ pressed }) => [styles.hero, pressed && styles.pressed]}>
          <View style={{ width: content * 0.36, height: content * 0.3 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Sprig size={content * 0.13} style={[styles.pinned, { left: 0, bottom: content * 0.02 }]} />
            <PuzzleBlock size={content * 0.33} style={[styles.pinned, { right: 0, bottom: 0 }]} />
            <Pawn color="white" size={content * 0.15} style={[styles.pinned, { left: content * 0.03, bottom: 0 }]} />
          </View>
          <View style={styles.heroCopy}>
            <Text style={styles.heroTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>How to Play</Text>
            <View style={styles.heroButton}>
              <Text style={styles.heroButtonLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Start tutorial</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.onAccent} />
            </View>
          </View>
        </Pressable>

        <Text style={styles.heading} accessibilityRole="header">Practice Techniques</Text>
        {DRILL_TECHNIQUES.map((technique) => {
          const { title, summary } = DRILL_INFO[technique];
          const drills = `${drillsOf(technique).length} drills`;
          const { edge, tile, gradient } = PRACTICE_STYLES[technique];
          return (
            <Pressable
              key={technique}
              accessibilityRole="button"
              accessibilityLabel={`${title}. ${summary} ${drills}.`}
              onPress={() => router.push({ pathname: '/practice/[technique]', params: { technique } })}
              style={({ pressed }) => [styles.row, { borderColor: edge, backgroundColor: tile, backgroundImage: gradient }, pressed && styles.pressed]}>
              <View style={styles.rowArt}>
                <PracticePreview technique={technique} />
              </View>
              <View style={styles.rule} />
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{title}</Text>
                <Text style={styles.rowDetail} numberOfLines={2}>{summary}</Text>
                <Text style={styles.rowCount}>{drills}</Text>
              </View>
              <Ionicons name="chevron-forward" size={21} color={colors.text} />
            </Pressable>
          );
        })}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Technique Packs, ${PACKS_DETAIL}`}
          onPress={() => router.push('/practice/packs')}
          style={({ pressed }) => [styles.row, styles.packs, pressed && styles.pressed]}>
          <View style={[styles.rowArt, styles.stack]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Tile digit={4} tone="sky" size={34} rotate={-12} style={[styles.pinned, { left: 2, top: 0 }]} />
            <Tile digit={7} size={38} rotate={8} style={[styles.pinned, { left: 26, top: 16 }]} />
            <Rays size={15} style={[styles.pinned, { right: 0, top: 0 }]} />
          </View>
          <View style={styles.rule} />
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Technique Packs</Text>
            <Text style={styles.rowDetail} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{PACKS_DETAIL}</Text>
          </View>
          <Ionicons name="chevron-forward" size={21} color={colors.text} />
        </Pressable>

        <View style={styles.guides}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Variant Rule Guides, ${VARIANT_MODES.length} guides`}
            accessibilityState={{ expanded: guidesOpen }}
            onPress={() => setGuidesOpen((open) => !open)}
            style={({ pressed }) => [styles.guidesHeader, pressed && styles.pressed]}>
            <View style={[styles.rowArt, styles.stack]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <VariantPreview mode="diagonal" size={40} style={[styles.pinned, { left: 2, top: 0 }]} />
              <VariantPreview mode="irregular" size={40} style={[styles.pinned, { left: 30, top: 18 }]} />
            </View>
            <View style={styles.rule} />
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Variant Rule Guides</Text>
              <Text style={styles.rowDetail}>{VARIANT_MODES.length} guides</Text>
            </View>
            <Ionicons name={guidesOpen ? 'chevron-up' : 'chevron-down'} size={21} color={colors.text} />
          </Pressable>
          {guidesOpen && (
            <View style={styles.guideList}>
              {VARIANT_MODES.map((mode) => (
                <Pressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityLabel={`How to play ${ALTERNATE_MODES[mode].name}`}
                  onPress={() => router.push({ pathname: '/how-to-play', params: { variant: mode } })}
                  style={({ pressed }) => [styles.guide, pressed && styles.pressed]}>
                  <VariantPreview mode={mode} size={32} />
                  <Text style={styles.guideName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{ALTERNATE_MODES[mode].name.replace(' Sudoku', '')}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center',
    paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xl, gap: spacing.md,
  },
  pressed: { opacity: 0.8 },
  pinned: { position: 'absolute' },
  progress: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.xs },
  progressLabel: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: colors.accent },

  hero: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, paddingHorizontal: spacing.lg,
    borderRadius: 20, overflow: 'hidden',
    backgroundColor: colors.sky, backgroundImage: gradients.sky, boxShadow: shadows.card,
  },
  heroCopy: { flex: 1, gap: spacing.md, alignItems: 'flex-start' },
  heroTitle: { fontSize: 27, lineHeight: 32, fontWeight: '700', color: colors.text },
  heroButton: {
    // Never wider than the card, so a narrow screen shrinks the label instead of cutting the button off.
    maxWidth: '100%',
    minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingLeft: spacing.lg, paddingRight: spacing.md,
    borderRadius: 14, backgroundColor: colors.accent, backgroundImage: gradients.primary,
    borderBottomWidth: 3, borderBottomColor: colors.accentDeep, boxShadow: shadows.blue,
  },
  heroButtonLabel: { flexShrink: 1, fontSize: 18, lineHeight: 23, fontWeight: '700', color: colors.onAccent },

  heading: { fontSize: 22, lineHeight: 27, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  row: {
    minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
    borderRadius: 16, borderWidth: 1.5, boxShadow: shadows.card,
  },
  rowArt: { width: 72, alignItems: 'center', justifyContent: 'center' },
  /** Two pictures laid one over the other, each pinned inside this box. */
  stack: { height: 58 },
  rule: { width: 1.5, alignSelf: 'stretch', marginVertical: spacing.xs, borderRadius: 1, backgroundColor: 'rgba(11, 20, 64, 0.22)' },
  rowCopy: { flex: 1, gap: 1 },
  rowTitle: { fontSize: 19, lineHeight: 24, fontWeight: '700', color: colors.text },
  rowDetail: { fontSize: 14, lineHeight: 19, color: colors.textDim },
  rowCount: { fontSize: 13, lineHeight: 17, fontWeight: '600', color: colors.text },

  packs: { borderColor: '#D9DFEC', backgroundColor: colors.steelSoft, backgroundImage: gradients.mist },

  guides: {
    borderRadius: 16, borderWidth: 1.5, borderColor: '#C3D3F6', overflow: 'hidden',
    backgroundColor: '#DCE6FB', backgroundImage: 'linear-gradient(160deg, #E4ECFD 0%, #D0DDF8 100%)', boxShadow: shadows.card,
  },
  guidesHeader: { minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  guideList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, padding: spacing.md, paddingTop: 0 },
  guide: {
    flexBasis: '47%', flexGrow: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6, paddingHorizontal: spacing.sm,
    borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line,
  },
  guideName: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.text },
});
