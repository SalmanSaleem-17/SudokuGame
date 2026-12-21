import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { AdBanner, isBannerConfigured } from '../ads/AdBanner';
import { appStore } from '../state/app';
import { useStore } from '../state/store';
import { Text } from './Text';
import { colors, shadows, spacing } from './theme';
import { useViewport } from './viewport';

/** The game's own banner, shown while no ad is on screen: "Sudoku, Classic & 8 variants, Play Now". */
const HOUSE_BANNER = require('../../assets/house-banner.png');
/** Width over height of that picture. */
const HOUSE_RATIO = 1200 / 375;
/** The picture's own background, so its card has no seam while the picture loads. */
const HOUSE_PAPER = '#FFFFFF';

/** An ad that has not arrived by now is given up on, so the slot never changes under a late tap. */
const LOAD_TIMEOUT_MS = 8000;

/**
 * The strip at the foot of a finished screen. It shows a banner ad when one loads. Offline,
 * without consent, or when no ad is available, it shows the game's own banner instead.
 */
export function BannerSlot() {
  const router = useRouter();
  const { width } = useViewport();
  const canRequestAds = useStore(appStore, (s) => s.ads.canRequestAds);
  const wanted = canRequestAds && isBannerConfigured();
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  // The strip's height, known once it has been laid out. The game's banner is sized to fit inside it.
  const [room, setRoom] = useState(0);

  useEffect(() => {
    if (!wanted || status !== 'loading') return;
    const timer = setTimeout(() => setStatus('failed'), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [wanted, status]);

  const trying = wanted && status !== 'failed';
  const showingAd = trying && status === 'loaded';
  const houseHeight = Math.floor(Math.max(0, Math.min(room - spacing.lg, (Math.min(width, 520) - spacing.lg * 2) / HOUSE_RATIO)));

  return (
    <View style={styles.slot} onLayout={(event) => setRoom(event.nativeEvent.layout.height)}>
      {trying && (
        // The ad view is mounted while it loads, but out of sight and out of the layout.
        <View style={showingAd ? styles.ad : styles.adWaiting} pointerEvents={showingAd ? 'auto' : 'none'}>
          {showingAd && <Text allowFontScaling={false} style={styles.adLabel}>Advertisement</Text>}
          <AdBanner width={width} onLoaded={() => setStatus('loaded')} onFailed={() => setStatus('failed')} />
        </View>
      )}
      {!showingAd && houseHeight > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sudoku: Classic and 8 variants. Play now"
          // While an ad may still arrive the banner cannot be pressed, so a tap never lands on the ad that replaces it.
          disabled={trying}
          onPress={() => router.dismissTo('/variants')}
          style={({ pressed }) => [styles.house, { width: Math.floor(houseHeight * HOUSE_RATIO), height: houseHeight }, pressed && styles.pressed]}>
          <Image source={HOUSE_BANNER} style={styles.houseImage} resizeMode="contain" fadeDuration={0} accessibilityIgnoresInvertColors />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1.5, borderTopColor: colors.line, backgroundColor: 'rgba(255, 255, 255, 0.6)' },
  ad: { alignItems: 'center', gap: 2 },
  adWaiting: { position: 'absolute', opacity: 0 },
  adLabel: { fontSize: 10, lineHeight: 13, fontWeight: '600', letterSpacing: 0.6, color: colors.textFaint },
  pressed: { opacity: 0.8 },
  house: {
    borderRadius: 14, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: HOUSE_PAPER, boxShadow: shadows.card,
  },
  houseImage: { width: '100%', height: '100%' },
});
