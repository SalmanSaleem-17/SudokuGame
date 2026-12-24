import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Rays } from './art';
import { Wordmark } from './Brand';
import { SplashBoard } from './SplashBoard';
import { Text } from './Text';
import { colors, spacing } from './theme';
import { useViewport } from './viewport';

interface StartupSplashProps {
  /** Saved data and the typeface are loaded, so the game can open. */
  ready: boolean;
  /** The typeface is loaded (or cannot be), so the words can be shown without changing shape. */
  fontsReady: boolean;
  /** The mark is on screen, so the native launch screen can give way to this one. */
  onBrandReady: () => void;
  /** The bar has filled and the game is ready: open it. */
  onDone: () => void;
  reducedMotion: boolean;
}

/** The native launch screen shows the mark at this width (see app.config.ts), and so does this screen. */
const MARK = Platform.OS === 'android' ? 128 : 150;
/** The loading bar is a row of nine cells, like a row of the board, that fill one after another. */
const CELLS = 9;
const CELL = 12;
const CELL_GAP = 5;
/** The bar takes this long to reach most of its length, then finishes as soon as the game is ready. */
const FILL_MS = 900;
/** Long enough to see the missing digit drop into the board before the game opens. */
const FINISH_MS = 340;
const WAVE_MS = 760;
const RING_MS = 1600;

/**
 * Digits drifting faintly behind the mark, placed as fractions of the screen so they keep to the
 * edges on any phone and never sit behind the mark or the words.
 */
const BACKDROP: readonly { digit: number; x: number; y: number; size: number; tilt: number }[] = [
  { digit: 5, x: 0.1, y: 0.1, size: 52, tilt: -12 },
  { digit: 3, x: 0.74, y: 0.07, size: 40, tilt: 10 },
  { digit: 8, x: 0.86, y: 0.24, size: 60, tilt: -6 },
  { digit: 1, x: 0.06, y: 0.31, size: 38, tilt: 14 },
  { digit: 7, x: 0.42, y: 0.15, size: 30, tilt: 4 },
  { digit: 6, x: 0.06, y: 0.7, size: 58, tilt: 8 },
  { digit: 2, x: 0.86, y: 0.74, size: 44, tilt: -14 },
  { digit: 9, x: 0.58, y: 0.84, size: 50, tilt: 12 },
  { digit: 4, x: 0.2, y: 0.88, size: 34, tilt: -8 },
];

/**
 * Shown while saved data loads. The mark sits exactly where the native launch screen draws it,
 * in code to match the picture there, so nothing jumps. Around it a soft blue wash and faint drifting digits fade in, rings pulse out
 * from the mark, its digits ripple, the wordmark rises into place, and a row of nine cells fills
 * as the game loads. When loading finishes, the missing 4 drops into the board and the game opens.
 */
export function StartupSplash({ ready, fontsReady, onBrandReady, onDone, reducedMotion }: StartupSplashProps) {
  const { width, height } = useViewport();
  const insets = useSafeAreaInsets();
  const brandShown = useRef(false);
  const [laidOut, setLaidOut] = useState(false);
  const [wave] = useState(() => new Animated.Value(0));
  const [reveal] = useState(() => new Animated.Value(0));
  const [progress] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));
  const [drift] = useState(() => new Animated.Value(0));
  const [filled, setFilled] = useState(false);

  const mark = Math.min(MARK, width * 0.6);
  // Short screens get a smaller wordmark, so the words never reach the loading bar.
  const compact = height < 640;
  const wordmark = Math.round(Math.min(compact ? 48 : 66, width * 0.17));
  // The backdrop digits scale with the screen, so a small phone is not crowded.
  const digitScale = Math.min(1, width / 390);

  // The board is drawn in the game typeface, so the native launch screen stays until that has loaded
  // and the board is on screen; then the hand-over cannot be seen.
  useEffect(() => {
    if (!laidOut || !fontsReady || brandShown.current) return;
    brandShown.current = true;
    onBrandReady();
  }, [laidOut, fontsReady, onBrandReady]);

  // Everything but the mark waits for the typeface, then fades in together.
  useEffect(() => {
    if (!fontsReady) return;
    if (reducedMotion) {
      reveal.setValue(1);
      return;
    }
    const animation = Animated.parallel([
      Animated.timing(reveal, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false }),
      Animated.timing(wave, { toValue: 1, duration: WAVE_MS, easing: Easing.linear, useNativeDriver: true, isInteraction: false }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [fontsReady, reducedMotion, reveal, wave]);

  // The rings and the drifting digits keep moving until the game opens. Reduced motion keeps them still.
  useEffect(() => {
    if (reducedMotion) return;
    const rings = Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: RING_MS, easing: Easing.out(Easing.quad), useNativeDriver: true, isInteraction: false }),
    );
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
        Animated.timing(drift, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false }),
      ]),
    );
    rings.start();
    float.start();
    return () => {
      rings.stop();
      float.stop();
    };
  }, [reducedMotion, ring, drift]);

  // With reduced motion the bar is simply full, and the game opens the moment it is ready.
  useEffect(() => {
    if (reducedMotion) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 0.85, duration: FILL_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false });
    animation.start(({ finished }) => {
      if (finished) setFilled(true);
    });
    return () => animation.stop();
  }, [progress, reducedMotion]);

  useEffect(() => {
    if (!ready) return;
    if (reducedMotion) {
      onDone();
      return;
    }
    if (!filled) return;
    const animation = Animated.timing(progress, { toValue: 1, duration: FINISH_MS, easing: Easing.out(Easing.quad), useNativeDriver: true, isInteraction: false });
    animation.start(({ finished }) => {
      if (finished) onDone();
    });
    return () => animation.stop();
  }, [ready, filled, reducedMotion, progress, onDone]);

  // Two rings, half a cycle apart, so one is always on its way out.
  const ringStyle = (offset: number) => {
    const phase = Animated.modulo(Animated.add(ring, offset), 1);
    return {
      borderRadius: mark * 0.3,
      opacity: Animated.multiply(reveal, phase.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.4, 0] })),
      transform: [{ scale: phase.interpolate({ inputRange: [0, 1], outputRange: [1, 1.85] }) }],
    };
  };

  // Areas the backdrop digits keep out of: the board and its rings, the words under it, and the loader.
  const middle = height / 2;
  const wordsTop = middle + mark / 2;
  const keepClear = [
    { left: width / 2 - mark, right: width / 2 + mark, top: middle - mark, bottom: wordsTop },
    { left: width * 0.15, right: width * 0.85, top: wordsTop, bottom: wordsTop + (compact ? spacing.lg : 32) + wordmark * 1.3 + 56 },
    { left: width * 0.22, right: width * 0.78, top: height - insets.bottom - (compact ? spacing.xl : 40) - 64, bottom: height },
  ];
  const backdrop = BACKDROP.map((item) => {
    const fontSize = Math.round(item.size * digitScale);
    const left = item.x * width - fontSize / 2;
    const top = item.y * height - fontSize / 2;
    return { ...item, fontSize, left, top };
  }).filter(({ fontSize, left, top }) => keepClear.every((area) =>
    left + fontSize < area.left || left > area.right || top + fontSize * 1.2 < area.top || top > area.bottom));

  return (
    <View
      style={styles.launch}
      accessible
      accessibilityLabel="Loading Sudoku Variants"
      accessibilityState={{ busy: true }}
      onLayout={() => setLaidOut(true)}>
      {/* The native launch screen is plain white, so the wash fades in rather than appearing at once. */}
      <Animated.View pointerEvents="none" style={[styles.wash, { opacity: reveal }]} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: reveal }]}>
        {backdrop.map(({ digit, fontSize, left, top, tilt }, index) => {
          const rise = (index % 2 === 0 ? -1 : 1) * 6;
          return (
            <Animated.View
              key={digit}
              style={[styles.backdropDigit, {
                left,
                top,
                transform: [{ translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [0, rise] }) }, { rotate: `${tilt}deg` }],
              }]}>
              <Text allowFontScaling={false} style={[styles.backdropText, { fontSize, lineHeight: Math.round(fontSize * 1.2) }]}>{digit}</Text>
            </Animated.View>
          );
        })}
      </Animated.View>

      <View style={{ width: mark, height: mark }}>
        <Animated.View pointerEvents="none" style={[styles.ring, ringStyle(0)]} />
        <Animated.View pointerEvents="none" style={[styles.ring, ringStyle(0.5)]} />
        <Animated.View style={[styles.glow, { borderRadius: mark * 0.3, opacity: reveal }]} />
        <SplashBoard size={mark} wave={wave} solve={progress.interpolate({ inputRange: [0, 0.85, 1], outputRange: [0, 0, 1] })} />
        <Animated.View style={[styles.rays, { left: mark * 1.1, top: -mark * 0.06, opacity: reveal }]}>
          <Rays size={mark * 0.36} />
        </Animated.View>
        <Animated.View style={[styles.rays, { right: mark * 1.1, bottom: -mark * 0.06, opacity: reveal }]}>
          <Rays size={mark * 0.28} color={colors.accentEdge} flip />
        </Animated.View>
        <Animated.View
          style={[styles.words, {
            width, left: (mark - width) / 2, marginTop: compact ? spacing.lg : 32,
            opacity: reveal, transform: [{ translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
          }]}>
          <Wordmark size={wordmark} />
          <Text style={[styles.tagline, compact && styles.taglineCompact]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            Train your brain, one cell at a time
          </Text>
        </Animated.View>
      </View>

      <Animated.View style={[styles.foot, { bottom: insets.bottom + (compact ? spacing.xl : 40), opacity: reveal }]}>
        <View style={styles.cells}>
          {Array.from({ length: CELLS }, (_, index) => (
            <View key={index} style={styles.cell}>
              <Animated.View
                style={[styles.cellFill, {
                  opacity: progress.interpolate({ inputRange: [index / CELLS, (index + 1) / CELLS], outputRange: [0, 1], extrapolate: 'clamp' }),
                  transform: [{ scale: progress.interpolate({ inputRange: [index / CELLS, (index + 1) / CELLS], outputRange: [0.4, 1], extrapolate: 'clamp' }) }],
                }]}
              />
            </View>
          ))}
        </View>
        <View style={styles.offline}>
          <Ionicons name="cloud-offline-outline" size={16} color={colors.textFaint} />
          <Text style={styles.offlineText}>Works offline</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  launch: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  /** A pale blue at the top and bottom of the screen, white through the middle where the mark sits. */
  wash: {
    ...StyleSheet.absoluteFill,
    backgroundImage: 'linear-gradient(180deg, #E4ECFE 0%, #F6F9FF 30%, #FFFFFF 48%, #FFFFFF 62%, #F3F7FF 82%, #E1EAFD 100%)',
  },
  backdropDigit: { position: 'absolute' },
  backdropText: { fontWeight: '700', color: '#D6E1FA', includeFontPadding: false },
  ring: { ...StyleSheet.absoluteFill, borderWidth: 2, borderColor: colors.accent },
  /** The soft blue shadow under the mark. It has the mark's own shape, so only its shadow shows. */
  glow: { ...StyleSheet.absoluteFill, backgroundColor: colors.accent, boxShadow: '0 14px 32px rgba(29, 74, 218, 0.35)' },
  rays: { position: 'absolute' },
  words: { position: 'absolute', top: '100%', alignItems: 'center', paddingHorizontal: spacing.xl },
  tagline: { marginTop: spacing.md, fontSize: 17, lineHeight: 23, fontWeight: '500', color: colors.textDim, textAlign: 'center' },
  taglineCompact: { marginTop: spacing.sm, fontSize: 15, lineHeight: 20 },
  foot: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: spacing.md },
  cells: { flexDirection: 'row', gap: CELL_GAP },
  cell: { width: CELL, height: CELL, borderRadius: 3.5, backgroundColor: '#DCE3F1', overflow: 'hidden' },
  cellFill: { ...StyleSheet.absoluteFill, borderRadius: 3.5, backgroundColor: colors.accent },
  offline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  offlineText: { fontSize: 14, lineHeight: 19, fontWeight: '500', color: colors.textFaint },
});
