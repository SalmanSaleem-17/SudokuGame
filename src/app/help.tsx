import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, Screen } from '../ui/controls';
import { MODE_GUIDES, isHelpTopic } from '../ui/modeGuides';
import { Text } from '../ui/Text';
import { colors, gradients, spacing, type } from '../ui/theme';

/** The icon colours repeat down the list, so neighbouring points are easy to tell apart. */
const TINTS = [
  { tint: colors.accent, soft: colors.accentSoft },
  { tint: colors.orangeDeep, soft: colors.orangeSoft },
  { tint: colors.good, soft: colors.goodSoft },
  { tint: colors.purple, soft: colors.purpleSoft },
];

/** How one mode works, as a short list. Opened by the ? button on that mode's screen. */
export default function HelpScreen() {
  const router = useRouter();
  const { topic } = useLocalSearchParams<{ topic?: string }>();
  // An unknown topic falls back to the general guide.
  if (!isHelpTopic(topic)) return <Redirect href="/how-to-play" />;
  const guide = MODE_GUIDES[topic];

  return (
    <Screen title={guide.name} subtitle="How it works">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>{guide.intro}</Text>
        <Card style={styles.points}>
          {guide.points.map(({ icon, title, body }, index) => {
            const { tint, soft } = TINTS[index % TINTS.length];
            return (
              <View key={title} style={[styles.point, index > 0 && styles.pointBorder]}>
                <View style={[styles.pointIcon, { backgroundColor: soft }]}>
                  <Ionicons name={icon} size={21} color={tint} />
                </View>
                <View style={styles.pointText}>
                  <Text style={styles.pointTitle} accessibilityRole="header">{title}</Text>
                  <Text style={styles.pointBody}>{body}</Text>
                </View>
              </View>
            );
          })}
        </Card>
        <Button label="How to play Sudoku" detail="The basic rules, step by step" icon="book-outline" trailingIcon="chevron-forward"
          onPress={() => router.push('/how-to-play')} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
  intro: { fontSize: 18, lineHeight: 25, fontWeight: '500', color: colors.text, textAlign: 'center' },
  points: { backgroundImage: gradients.panel },
  point: { flexDirection: 'row', gap: spacing.md, padding: spacing.lg },
  pointBorder: { borderTopWidth: 1, borderTopColor: colors.line },
  pointIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  pointText: { flex: 1, gap: 2 },
  pointTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: colors.text },
  pointBody: { ...type.dim, fontSize: 15, lineHeight: 21 },
});
