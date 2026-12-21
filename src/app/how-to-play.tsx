import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ReactNode, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { isVariantMode, variantGuide, type VariantMode } from '../game/variantGuides';
import { AlternateBoard } from '../ui/AlternateBoard';
import { BOARD_PALETTES } from '../ui/boardTheme';
import { Button, Screen } from '../ui/controls';
import { Text } from '../ui/Text';
import { colors, spacing, type } from '../ui/theme';
import { useViewport } from '../ui/viewport';

const LESSONS = [
  { title: 'Fill the empty cells', body: 'The bold digits are clues. Fill the spaces so every row, column, and box uses each digit once.', mark: [1, 6, 9, 14], caption: 'Mini Sudoku uses 1–4. Classic uses 1–9.' },
  { title: 'Check the row', body: 'Read across. This row already has 1, 3, and 4, so the empty cell must be 2.', mark: [0, 1, 2, 3], target: 1, answer: 2, caption: 'Each digit appears once across a row.' },
  { title: 'Check the column', body: 'Read down. The third column has 3, 4, and 2. Its missing digit is 1.', mark: [2, 6, 10, 14], target: 6, answer: 1, clue: [14, 2], caption: 'Each digit appears once down a column.' },
  { title: 'Check the box', body: 'Thicker lines divide the board into boxes. The lower-left box is missing 1, so it belongs in the highlighted cell.', mark: [8, 9, 12, 13], target: 9, answer: 1, caption: 'Each digit appears once inside a box.' },
  { title: 'Tap, take notes, or ask for help', body: 'Tap a cell, then a digit. Turn on Notes to jot down possibilities. On 9×9 boards, Notes can also fill in every possibility at once and mark cells with a colour. Use Undo to reverse a move or Hint on a 9×9 board to see the next step.', mark: [14], target: 14, caption: 'Small digits are notes you can change.' },
  { title: 'Climb the levels', body: 'Levels give every puzzle a time limit and a mistake limit. Easy levels use 4×4 boards, Medium 6×6, and Hard and Expert 9×9. Solve faster to earn up to 3 stars, and clear a level to unlock the next.', mark: [0, 5, 10, 15], caption: 'Open Levels from the home screen.' },
] as const;

const EXAMPLE = [1, 0, 3, 4, 3, 4, 0, 2, 2, 0, 4, 3, 4, 3, 0, 1];
type Lesson = (typeof LESSONS)[number];

const NO_ERRORS: ReadonlySet<number> = new Set();
const ignoreSelect = () => undefined;

/** The tour never grows wider than this, so tablets keep the phone layout. */
const TOUR_MAX_WIDTH = 500;

export default function HowToPlayScreen() {
  const { variant } = useLocalSearchParams<{ variant?: string }>();
  return isVariantMode(variant) ? <VariantHowToPlay key={variant} mode={variant} /> : <ClassicHowToPlay />;
}

interface TourProps {
  screenTitle: string;
  step: number;
  /** One title per card; also drives the progress bar. */
  titles: readonly string[];
  body: string;
  caption: string;
  illustration: ReactNode;
  /** Shown under the last card's caption, for example a button that starts a game. */
  extra?: ReactNode;
  onStep: (step: number) => void;
  onClose: () => void;
}

/**
 * The card-by-card tour frame. A row of segments shows how far along the player is. Each
 * card's content scrolls when it does not fit, and the Previous and Next buttons stay in
 * place at the bottom of the screen.
 */
function Tour({ screenTitle, step, titles, body, caption, illustration, extra, onStep, onClose }: TourProps) {
  const last = step === titles.length - 1;

  return (
    <Screen title={screenTitle} subtitle={`Card ${step + 1} of ${titles.length}`} onBack={onClose}>
      <View style={styles.tour}>
        <View style={styles.segments} accessible accessibilityLabel={`Card ${step + 1} of ${titles.length}`}>
          {titles.map((title, index) => <View key={title} style={[styles.segment, index <= step && styles.segmentFilled]} />)}
        </View>

        {/* A fresh scroll view per card starts each one at the top. */}
        <ScrollView key={step} style={styles.scroll} contentContainerStyle={styles.cardContent} showsVerticalScrollIndicator={false}>
          <Text accessibilityRole="header" style={styles.title}>{titles[step]}</Text>
          <Text style={styles.body}>{body}</Text>
          {illustration}
          <View style={styles.captionBox}>
            <Text style={styles.caption}>{caption}</Text>
          </View>
          {last && extra}
        </ScrollView>

        <View style={styles.actions}>
          <Button label="Previous" variant="primary" onPress={() => onStep(step - 1)} disabled={step === 0} style={styles.action} />
          <Button label={last ? 'Done' : 'Next'} variant="primary" onPress={last ? onClose : () => onStep(step + 1)} style={styles.action} />
        </View>
      </View>
    </Screen>
  );
}

/** The guide for one Sudoku variant, shown on a real board of that variant. */
function VariantHowToPlay({ mode }: { mode: VariantMode }) {
  const router = useRouter();
  const { width, height } = useViewport();
  const guide = useMemo(() => variantGuide(mode), [mode]);
  const [step, setStep] = useState(0);
  const card = guide.cards[step];
  const close = () => router.canGoBack() ? router.back() : router.replace('/');
  // The board fits the screen's width, and never takes more than 45% of its height.
  const edge = Math.floor(Math.min(Math.min(width, TOUR_MAX_WIDTH) - spacing.lg * 2, height * 0.45));
  const notes = useMemo(() => new Array<number>(guide.puzzle.givens.length).fill(0), [guide]);

  return (
    <Tour
      screenTitle={`How to Play ${guide.name}`}
      step={step}
      titles={guide.cards.map(({ title }) => title)}
      body={card.body}
      caption={card.caption}
      onStep={setStep}
      onClose={close}
      illustration={
        <View style={styles.variantBoard} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <AlternateBoard
            puzzle={guide.puzzle}
            edge={edge}
            values={guide.puzzle.givens}
            notes={notes}
            selected={card.selected}
            highlightDigit={0}
            errors={NO_ERRORS}
            onSelect={ignoreSelect}
            disabled
          />
        </View>
      }
      extra={
        <Button label={`Play ${guide.name}`} icon="play"
          onPress={() => router.replace({ pathname: '/alternate', params: { mode, source: 'picker' } })} />
      }
    />
  );
}

function ClassicHowToPlay() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const lesson = LESSONS[step];
  const close = () => router.canGoBack() ? router.back() : router.replace('/');

  return (
    <Tour
      screenTitle="How to Play"
      step={step}
      titles={LESSONS.map(({ title }) => title)}
      body={lesson.body}
      caption={lesson.caption}
      onStep={setStep}
      onClose={close}
      illustration={<ExampleBoard lesson={lesson} />}
      extra={<Button label="Try a 4×4 puzzle" icon="play" onPress={() => router.replace({ pathname: '/alternate', params: { mode: 'mini-4' } })} />}
    />
  );
}

function ExampleBoard({ lesson }: { lesson: Lesson }) {
  // The lessons always use the game's own light board, whatever theme the player's boards use.
  const palette = BOARD_PALETTES.light;
  const marks: readonly number[] = lesson.mark;
  const target = 'target' in lesson ? lesson.target : -1;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.example, { backgroundColor: palette.frame }]}>
      {[0, 1, 2, 3].map((row) => (
        <View key={row} style={[styles.exampleRow, row === 1 && styles.boxSpaceBottom]}>
          {[0, 1, 2, 3].map((col) => {
            const index = row * 4 + col;
            const selected = index === target;
            const value = selected && 'answer' in lesson ? lesson.answer
              : 'clue' in lesson && index === lesson.clue[0] ? lesson.clue[1] : EXAMPLE[index];
            const backgroundColor = selected ? palette.selected : marks.includes(index) ? palette.match : palette.cell;
            const color = selected ? palette.selectedText : palette.text;
            return (
              <View key={col} style={[styles.exampleCell, { backgroundColor, borderColor: palette.line }, col === 1 && styles.boxSpaceRight]}>
                {value > 0 && <Text allowFontScaling={false} style={[styles.digit, { color }]}>{value}</Text>}
                {selected && value === 0 && <Text allowFontScaling={false} style={[styles.notes, { color }]}>2</Text>}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tour: { flex: 1, width: '100%', maxWidth: TOUR_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.md },
  segments: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.xl },
  segment: { flex: 1, height: 7, borderRadius: 4, backgroundColor: '#D5DCEB' },
  segmentFilled: { backgroundColor: colors.accent },
  // The content keeps the space between the segments and the buttons; longer text scrolls inside it.
  scroll: { flex: 1 },
  cardContent: { flexGrow: 1, paddingVertical: spacing.sm, gap: spacing.md },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', color: colors.text },
  body: { fontSize: 18, lineHeight: 26, color: colors.text },
  example: {
    width: '86%', maxWidth: 320, aspectRatio: 1, padding: 3, alignSelf: 'center', borderRadius: 6, overflow: 'hidden',
    marginVertical: spacing.sm,
  },
  exampleRow: { flex: 1, flexDirection: 'row' },
  exampleCell: { flex: 1, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  boxSpaceBottom: { marginBottom: 3 },
  boxSpaceRight: { marginRight: 3 },
  digit: { fontSize: 34, lineHeight: 40, fontWeight: '700', includeFontPadding: false },
  notes: { fontSize: 14, fontWeight: '600' },
  variantBoard: { alignItems: 'center', marginVertical: spacing.sm },
  captionBox: { borderLeftWidth: 5, borderLeftColor: colors.accent, borderRadius: 6, backgroundColor: colors.surfaceHigh, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  caption: { ...type.body, fontSize: 16 },
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { flex: 1 },
});
