import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { drillsOf } from '../../data/pool';
import { DRILL_TECHNIQUES } from '../../engine/pool';
import { DRILL_INFO } from '../../game/drills';
import { Button, Card, Screen } from '../../ui/controls';
import { PRACTICE_STYLES, PracticePreview } from '../../ui/PracticePreview';
import { Text } from '../../ui/Text';
import { colors, radius, spacing, type } from '../../ui/theme';

export default function PracticeScreen() {
  const router = useRouter();
  return (
    <Screen title="Practice">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <Text style={styles.introTitle} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Learn by solving</Text>
          <Text style={styles.introText}>Pick a technique to try on a real board.</Text>
        </View>
        <View style={styles.packs}>
          <Button label="Technique Packs" variant="primary" onPress={() => router.push('/practice/packs')} style={styles.packsButton} />
          <View style={styles.packsRule} />
          <Text style={styles.packsText}>Full puzzles for Pairs, Triples, and X-Wing</Text>
        </View>
        {DRILL_TECHNIQUES.map((technique) => {
          const { title, summary } = DRILL_INFO[technique];
          const drills = `${drillsOf(technique).length} drills`;
          const { accent, edge, tile, gradient } = PRACTICE_STYLES[technique];
          return (
            <Card key={technique} style={{ borderColor: edge, backgroundColor: tile, backgroundImage: gradient }}>
              <Pressable
                onPress={() => router.push({ pathname: '/practice/[technique]', params: { technique } })}
                accessibilityRole="button"
                accessibilityLabel={`${title}. ${summary} ${drills}.`}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
                <PracticePreview technique={technique} large />
                <View style={styles.technique}>
                  <Text style={styles.techniqueTitle} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>{title}</Text>
                  <Text style={styles.techniqueText}>{summary}</Text>
                  <Text style={[styles.drills, { backgroundColor: accent }]}>{drills}</Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color={colors.text} />
              </Pressable>
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md, maxWidth: 520, width: '100%', alignSelf: 'center' },
  intro: { gap: spacing.xs, marginBottom: spacing.xs },
  introTitle: { fontSize: 34, lineHeight: 40, fontWeight: '700', color: colors.text },
  introText: { fontSize: 18, lineHeight: 24, color: colors.text },
  packs: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md,
    borderRadius: radius.md, backgroundColor: '#D5E2FB', backgroundImage: 'linear-gradient(160deg, #E3ECFD 0%, #C7D7F8 100%)',
  },
  packsButton: { flexShrink: 0, minHeight: 48, paddingHorizontal: spacing.md },
  packsRule: { width: 2, alignSelf: 'stretch', borderRadius: 1, backgroundColor: colors.orange },
  packsText: { flex: 1, fontSize: 15, lineHeight: 20, color: colors.text },
  row: { minHeight: 124, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  rowPressed: { opacity: 0.75 },
  technique: { flex: 1, gap: spacing.xs, alignItems: 'flex-start' },
  techniqueTitle: { ...type.heading, fontSize: 22, lineHeight: 27 },
  techniqueText: { fontSize: 15, lineHeight: 20, color: colors.text },
  drills: {
    marginTop: 2, paddingHorizontal: spacing.md, paddingVertical: 2, borderRadius: 12, overflow: 'hidden',
    fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.text,
  },
});
