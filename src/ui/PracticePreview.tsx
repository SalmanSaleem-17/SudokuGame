import { StyleSheet, View } from 'react-native';

import type { DrillTechnique } from '../engine/pool';
import { Text } from './Text';
import { colors } from './theme';

interface TechniqueStyle {
  accent: string;
  edge: string;
  tile: string;
  gradient: string;
  sample: readonly (readonly (number | null)[])[];
  highlighted: readonly number[];
}

export const PRACTICE_STYLES: Record<DrillTechnique, TechniqueStyle> = {
  nakedSingle: {
    accent: '#BCD0F7',
    edge: '#C3D3F6',
    tile: '#DCE6FB',
    gradient: 'linear-gradient(160deg, #E4ECFD, #D0DDF8)',
    sample: [[5, 7, 8], [6, null, null], [null, 4, 9]],
    highlighted: [4],
  },
  hiddenSingle: {
    accent: '#C2DDBF',
    edge: '#CADFC6',
    tile: '#DFEBDA',
    gradient: 'linear-gradient(160deg, #E7F0E2, #D5E5CF)',
    sample: [[null, 3, null], [1, null, null], [null, null, 5]],
    highlighted: [4],
  },
  lockedCandidates: {
    accent: '#F5D48E',
    edge: '#F1D9A6',
    tile: '#FBEBCB',
    gradient: 'linear-gradient(160deg, #FDF1D8, #F8E3B9)',
    sample: [[null, 8, null], [null, null, null], [2, null, null]],
    highlighted: [3, 4, 5],
  },
};

export function PracticePreview({ technique, large }: { technique: DrillTechnique; large?: boolean }) {
  const { sample, highlighted } = PRACTICE_STYLES[technique];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.preview, large && styles.previewLarge]}>
      {sample.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((value, column) => {
            const selected = highlighted.includes(rowIndex * 3 + column);
            return (
              <View key={column} style={[styles.cell, column < 2 && styles.cellRight, rowIndex < 2 && styles.cellBottom, selected && styles.cellSelected]}>
                {value !== null ? (
                  <Text allowFontScaling={false} style={[styles.digit, large && styles.digitLarge]}>{value}</Text>
                ) : (
                  <View style={styles.dot} />
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    width: 66,
    height: 66,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: '#FFFCF5',
    overflow: 'hidden',
  },
  previewLarge: { width: 96, height: 96 },
  row: { flex: 1, flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cellRight: { borderRightWidth: 1, borderRightColor: colors.text },
  cellBottom: { borderBottomWidth: 1, borderBottomColor: colors.text },
  cellSelected: { backgroundColor: '#C7DFFC' },
  digit: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '700', includeFontPadding: false },
  digitLarge: { fontSize: 20, lineHeight: 25 },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.text },
});
