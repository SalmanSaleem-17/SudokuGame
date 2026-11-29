import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Rays } from './art';
import { SPLASH_MARK, Wordmark } from './Brand';
import { Text } from './Text';
import { colors, gradients, spacing } from './theme';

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
const BAR = 112;
/** The bar takes this long to reach most of its length, then finishes as soon as the game is ready. */
const FILL_MS = 900;
const FINISH_MS = 180;
const WARM_GREY = '#756B5E';

/**
 * Shown while saved data loads. The mark sits exactly where the native launch screen draws it,
 * so nothing jumps; the wordmark, the tagline and the loading bar then fade in around it.
 */
export function StartupSplash({ ready, fontsReady, onBrandReady, onDone, reducedMotion }: StartupSplashProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const laidOut = useRef(false);
  const brandReady = useRef(false);
  const [reveal] = useState(() => new Animated.Value(0));
  const [progress] = useState(() => new Animated.Value(0));
  const [filled, setFilled] = useState(false);

  const mark = Math.min(MARK, width * 0.6);
  // Short screens get a smaller wordmark, so the words never reach the loading bar.
  const compact = height < 640;
  const wordmark = Math.round(Math.min(compact ? 48 : 66, width * 0.17));

  const markBrandReady = () => {
    brandReady.current = true;
    if (laidOut.current) onBrandReady();
  };

  // Everything but the mark waits for the typeface, then fades in together.
  useEffect(() => {
    if (!fontsReady) return;
    if (reducedMotion) {
      reveal.setValue(1);
      return;
    }
    const animation = Animated.timing(reveal, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [fontsReady, reducedMotion, reveal]);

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

  return (
    <View
      style={styles.launch}
      accessible
      accessibilityLabel="Loading Sudoku Vault"
      accessibilityState={{ busy: true }}
      onLayout={() => {
        laidOut.current = true;
        if (brandReady.current) onBrandReady();
      }}>
      <View style={{ width: mark, height: mark }}>
        <Animated.View style={[styles.glow, { borderRadius: mark * 0.3, opacity: reveal }]} />
        {/* If the picture cannot load, the launch screen still gives way to the game. */}
        <Image source={SPLASH_MARK} style={styles.mark} resizeMode="contain" fadeDuration={0} onLoad={markBrandReady} onError={markBrandReady} />
        <Animated.View style={[styles.rays, { left: mark * 1.1, top: -mark * 0.06, opacity: reveal }]}>
          <Rays size={mark * 0.36} />
        </Animated.View>
        <Animated.View
          style={[styles.words, {
            width, left: (mark - width) / 2, marginTop: compact ? spacing.lg : 28,
            opacity: reveal, transform: [{ translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
          }]}>
          <Wordmark size={wordmark} />
          <Text style={[styles.tagline, compact && styles.taglineCompact]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            Train your brain, one cell at a time
          </Text>
        </Animated.View>
      </View>
      <Animated.View style={[styles.foot, { bottom: insets.bottom + (compact ? spacing.xl : 36), opacity: reveal }]}>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-BAR, 0] }) }] }]} />
        </View>
        <Text style={styles.offline}>Works offline</Text>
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
    backgroundImage: gradients.screen,
  },
  mark: { width: '100%', height: '100%' },
  /** The soft blue shadow under the mark. It has the mark's own shape, so only its shadow shows. */
  glow: { ...StyleSheet.absoluteFill, backgroundColor: colors.accent, boxShadow: '0 12px 26px rgba(29, 74, 218, 0.3)' },
  rays: { position: 'absolute' },
  words: { position: 'absolute', top: '100%', alignItems: 'center', paddingHorizontal: spacing.xl },
  tagline: { marginTop: spacing.md, fontSize: 17, lineHeight: 23, fontWeight: '500', color: WARM_GREY, textAlign: 'center' },
  taglineCompact: { marginTop: spacing.sm, fontSize: 15, lineHeight: 20 },
  foot: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: spacing.md },
  track: { width: BAR, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: '#E8DCC6' },
  fill: { width: BAR, height: 6, borderRadius: 3, backgroundColor: colors.accent },
  offline: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: WARM_GREY },
});
