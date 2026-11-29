import { StyleSheet, View } from 'react-native';

import { DIFFICULTIES, DIFFICULTY_NAMES } from '../engine/grader';
import { SPEED_MINUTES, speedBoardSize, type SpeedOptions } from '../game/eventSpeed';
import { Chip } from './controls';
import { Text } from './Text';
import { spacing, type } from './theme';

interface Props {
  options: SpeedOptions;
  onChange: (next: SpeedOptions) => void;
}

/** Board and round length for a Speed Round: four difficulties, then ten lengths in two rows of five. */
export function SpeedOptionsPicker({ options, onChange }: Props) {
  return (
    <View style={styles.options}>
      <Text style={styles.heading} accessibilityRole="header">Difficulty</Text>
      <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel="Board difficulty">
        {DIFFICULTIES.map((difficulty) => {
          const size = speedBoardSize(difficulty);
          return (
            <Chip
              key={difficulty}
              label={DIFFICULTY_NAMES[difficulty]}
              detail={`${size} × ${size}`}
              accessibilityLabel={`${DIFFICULTY_NAMES[difficulty]}, ${size} by ${size}`}
              selected={options.difficulty === difficulty}
              onPress={() => onChange({ ...options, difficulty })}
              style={styles.board}
            />
          );
        })}
      </View>
      <Text style={[styles.heading, styles.second]} accessibilityRole="header">Round length</Text>
      <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel="Round length in minutes">
        {SPEED_MINUTES.map((minutes) => (
          <Chip
            key={minutes}
            label={String(minutes)}
            detail="min"
            accessibilityLabel={`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`}
            selected={options.minutes === minutes}
            onPress={() => onChange({ ...options, minutes })}
            style={styles.minute}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  options: { gap: spacing.sm },
  heading: { ...type.heading, fontSize: 21 },
  second: { marginTop: spacing.sm },
  choices: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm, rowGap: spacing.md },
  board: { flexBasis: '22%', flexGrow: 1, minHeight: 60 },
  // Five to a row: each is a little under a fifth of the width, and they grow to fill it.
  minute: { flexBasis: '17%', flexGrow: 1, maxWidth: '18.6%', minHeight: 58 },
});
