import { ReactNode, createContext, useCallback, useContext, useState } from 'react';
// This file is the one place allowed to read the reported window size (see eslint.config.js).
// eslint-disable-next-line no-restricted-imports
import { LayoutChangeEvent, StyleSheet, View, useWindowDimensions } from 'react-native';

import { colors } from './theme';

/** The space the app has, in the same units every style uses. */
export interface Viewport {
  width: number;
  height: number;
}

const ViewportContext = createContext<Viewport | null>(null);

/**
 * Measures the space the app is really laid out in and shares it with every screen.
 *
 * Some phones report a window size that differs from the one their views are laid out in (a
 * Galaxy A50 reported a width a third larger than its screen), so anything sized from the
 * reported figure ran off the edges. The size of this view is what the layout itself uses, so
 * it is right on every device. Nothing is drawn until it is known; the native launch screen
 * covers that moment.
 */
export function ViewportProvider({ children }: { children: ReactNode }) {
  const [measured, setMeasured] = useState<Viewport | null>(null);
  const measure = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width <= 0 || height <= 0) return;
    setMeasured((last) => (last && last.width === width && last.height === height ? last : { width, height }));
  }, []);
  return (
    <View style={styles.fill} onLayout={measure}>
      {measured && <ViewportContext.Provider value={measured}>{children}</ViewportContext.Provider>}
    </View>
  );
}

/** Width and height of the app's own area. Size layouts from this, never from the reported window size. */
export function useViewport(): Viewport {
  const measured = useContext(ViewportContext);
  const reported = useWindowDimensions();
  return measured ?? reported;
}

/** How much larger than normal the user has set text, from the system's font size setting. */
export function useFontScale(): number {
  return useWindowDimensions().fontScale;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
});
