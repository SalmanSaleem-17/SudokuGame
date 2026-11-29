/**
 * A Google Mobile Ads (AdMob) banner. Like googleProvider.ts, it reaches the SDK only through
 * the lazily loaded module, so the app still runs where the native side is absent.
 */
import { useMemo } from 'react';

import { getAdsConfig } from './config';
import { loadGoogleAdsModule } from './googleProvider';

/** True when this build has a banner unit for this platform. Says nothing about consent or the network. */
export function isBannerConfigured(): boolean {
  return getAdsConfig().bannerUnitId !== null;
}

interface AdBannerProps {
  /** Width the banner may use, in dp. Its height follows from this. */
  width: number;
  onLoaded: () => void;
  /** No ad could be loaded: offline, no ad to show, or the SDK is missing. */
  onFailed: () => void;
}

/**
 * One adaptive banner. It takes up no room until an ad has loaded. Render it only once
 * consent allows ad requests.
 */
export function AdBanner({ width, onLoaded, onFailed }: AdBannerProps) {
  const banner = useMemo(() => {
    const unitId = getAdsConfig().bannerUnitId;
    const ads = unitId ? loadGoogleAdsModule() : null;
    return ads && unitId ? { ads, unitId } : null;
  }, []);
  if (!banner) return null;
  const { BannerAd, BannerAdSize } = banner.ads;
  return (
    <BannerAd
      unitId={banner.unitId}
      size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
      width={Math.floor(width)}
      onAdLoaded={onLoaded}
      onAdFailedToLoad={onFailed}
    />
  );
}
