import { Screen } from '../../ui/controls';
import { VariantGrid } from '../../ui/VariantGrid';

/** The Variants section of the bottom bar: Classic Sudoku and the eight variants. */
export default function VariantsScreen() {
  return (
    <Screen title="Sudoku Variants">
      <VariantGrid />
    </Screen>
  );
}
