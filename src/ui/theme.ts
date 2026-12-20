import { useEffect, useState } from 'react';
import { AccessibilityInfo, type ViewStyle } from 'react-native';

import { appStore } from '../state/app';
import { useStore } from '../state/store';

/** White pages, navy type and royal blue for everything that acts or stands out: one hue at many depths. */
export const colors = {
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceHigh: '#EAEFF9',
  line: '#DEE4F0',
  lineStrong: '#B3BDD3',
  text: '#0B1440',
  textDim: '#3B456B',
  textFaint: '#6B7391',
  /** A lighter blue, for pictures and for icons that sit beside a royal blue one. */
  blue: '#3F74EC',
  blueSoft: '#DFE7FE',
  /** Grey-blue, for the quiet parts of pictures and third-rank icons. */
  steel: '#6C789C',
  steelSoft: '#E8ECF5',
  /** The main action colour: buttons, selections, links, highlights and progress. */
  accent: '#1D4ADA',
  accentPressed: '#163CB6',
  accentSoft: '#DFE7FE',
  accentEdge: '#9FB4F3',
  /** The darker lower edge of a raised blue control. */
  accentDeep: '#1236A8',
  onAccent: '#FFFFFF',
  /** Pale blue: the fill of pictures and banners, and strokes drawn on royal blue. */
  sky: '#D5E1FA',
  /** Digits the player entered. */
  entry: '#1D4ADA',
  /** Conflicts and mistakes. Always paired with a marker, never colour alone. */
  warn: '#C7332A',
  warnSoft: '#FDE4DF',
  /** A right answer, where it is shown beside a wrong one. Nothing else is green. */
  good: '#2F8A3E',
  goodSoft: '#DDF0DE',
  cell: '#FFFFFF',
  cellAlternate: '#F4F7FD',
  cellPeer: '#E6EDFD',
  overlay: 'rgba(11, 20, 64, 0.55)',
};

export const gradients = {
  /** Raised blue buttons, medals and progress. */
  primary: 'linear-gradient(180deg, #2E5BEA 0%, #1D4ADA 55%, #1740C4 100%)',
  panel: 'linear-gradient(180deg, #FFFFFF 0%, #F3F6FC 100%)',
  selected: 'linear-gradient(180deg, #E9EEFF 0%, #D6DFFB 100%)',
  hero: 'linear-gradient(135deg, #2452CF 0%, #1B45B8 52%, #173A9F 100%)',
  /** Pale blue banners and picture cards. */
  sky: 'linear-gradient(180deg, #E6EDFD 0%, #D3DFFA 100%)',
  /** The same, a shade deeper, so two banners in a row do not run together. */
  skyDeep: 'linear-gradient(180deg, #D8E3FC 0%, #C2D2F8 100%)',
  /** Grey-blue picture cards, between the pale blue ones. */
  mist: 'linear-gradient(180deg, #F3F5FA 0%, #E6EAF3 100%)',
};

/** Soft shadows under raised white and blue surfaces. */
export const shadows = {
  card: '0 2px 5px rgba(28, 45, 100, 0.1)',
  raised: '0 4px 10px rgba(28, 45, 100, 0.15)',
  blue: '0 4px 10px rgba(23, 60, 170, 0.28)',
};

/** Gameplay controls: blue digit keys, white tools, navy for whatever is switched on. */
export const gameControlSurfaces = {
  key: {
    backgroundColor: '#2149D3',
    backgroundImage: 'linear-gradient(180deg, #2F5BE6 0%, #2149D3 60%, #1B40C2 100%)',
    borderColor: '#1B40C2', borderTopColor: '#4A72EE', borderBottomColor: '#12309A',
  },
  keyPressed: {
    backgroundColor: '#17369F',
    backgroundImage: 'linear-gradient(180deg, #1B3FB5, #17369F)',
    borderColor: '#12309A', borderTopColor: '#17369F', borderBottomColor: '#0E2680',
  },
  keyQuiet: {
    backgroundColor: '#C9D3F1',
    backgroundImage: 'linear-gradient(180deg, #D5DDF5, #C2CDEE)',
    borderColor: '#B4C1E8', borderTopColor: '#DCE3F8', borderBottomColor: '#A3B2DF',
  },
  tool: {
    backgroundColor: '#F1F4FA',
    backgroundImage: 'linear-gradient(180deg, #FFFFFF, #EAEEF7)',
    borderColor: '#D7DEEC', borderTopColor: '#FFFFFF', borderBottomColor: '#BFC9DE',
  },
  toolWarm: {
    backgroundColor: '#F1F4FA',
    backgroundImage: 'linear-gradient(180deg, #FFFFFF, #EAEEF7)',
    borderColor: '#D7DEEC', borderTopColor: '#FFFFFF', borderBottomColor: '#BFC9DE',
  },
  toolPressed: {
    backgroundColor: '#DDE3F0',
    backgroundImage: 'linear-gradient(180deg, #E3E8F3, #D7DEEC)',
    borderColor: '#BFC9DE', borderTopColor: '#D7DEEC', borderBottomColor: '#ABB7D0',
  },
  toolQuiet: {
    backgroundColor: '#F3F5FA',
    backgroundImage: 'linear-gradient(180deg, #F7F8FC, #EEF1F8)',
    borderColor: '#E4E8F2', borderTopColor: '#F7F8FC', borderBottomColor: '#D9DFEC',
  },
  active: {
    backgroundColor: colors.text,
    backgroundImage: 'linear-gradient(180deg, #1C2A6B 0%, #0B1440 60%, #080F33 100%)',
    borderColor: '#080F33', borderTopColor: '#34427F', borderBottomColor: '#040922',
  },
} satisfies Record<string, ViewStyle>;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 16, lg: 22 };

/** Minimum touch target edge, in dp. */
export const TOUCH = 48;

/** The one typeface of the game. Loaded at startup in the root layout. */
export const FONT = 'Fredoka';

export const type = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 16, lineHeight: 23, color: colors.text },
  dim: { fontSize: 14, lineHeight: 20, color: colors.textDim },
  label: { fontSize: 13, fontWeight: '600' as const, letterSpacing: 0.4, color: colors.textDim },
};

/** True when the player or the system asks for reduced motion. */
export function useReducedMotion(): boolean {
  const setting = useStore(appStore, (s) => s.settings.reducedMotion);
  const [system, setSystem] = useState(true);
  useEffect(() => {
    let mounted = true;
    let changed = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      changed = true;
      setSystem(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted && !changed) setSystem(enabled);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return setting || system;
}
