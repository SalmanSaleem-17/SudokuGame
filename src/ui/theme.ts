import { useEffect, useState } from 'react';
import { AccessibilityInfo, type ViewStyle } from 'react-native';

import { appStore } from '../state/app';
import { useStore } from '../state/store';

/** Warm cream pages, navy type, royal blue actions and orange highlights. */
export const colors = {
  bg: '#FBF1E6',
  surface: '#FFF8EE',
  surfaceHigh: '#F6E7D2',
  line: '#EBDAC2',
  lineStrong: '#C6B49B',
  text: '#0B1440',
  textDim: '#3B456B',
  textFaint: '#767C96',
  blue: '#2C66DD',
  blueSoft: '#DFE7FE',
  purple: '#7A4DD4',
  purpleSoft: '#ECE4FB',
  /** The main action colour: buttons, selections and links. */
  accent: '#1D4ADA',
  accentPressed: '#163CB6',
  accentSoft: '#DFE7FE',
  accentEdge: '#9FB4F3',
  /** The darker lower edge of a raised blue control. */
  accentDeep: '#1236A8',
  onAccent: '#FFFFFF',
  /** Highlights, icons and progress. */
  orange: '#F5821F',
  orangeDeep: '#D96508',
  orangeSoft: '#FEE5BA',
  yellow: '#FEC84E',
  sky: '#9CCFFC',
  /** Digits the player entered. */
  entry: '#1D4ADA',
  /** Conflicts and mistakes. Always paired with a marker, never colour alone. */
  warn: '#C7332A',
  warnSoft: '#FDE4DF',
  good: '#2F8A3E',
  goodSoft: '#DDF0DE',
  cell: '#FFFDF8',
  cellAlternate: '#F7EFE2',
  cellPeer: '#E6EDFD',
  overlay: 'rgba(11, 20, 64, 0.55)',
};

export const gradients = {
  screen: 'linear-gradient(180deg, #FEF5E8 0%, #FBF1E6 46%, #F8EAD9 100%)',
  /** Raised blue buttons. */
  primary: 'linear-gradient(180deg, #2E5BEA 0%, #1D4ADA 55%, #1740C4 100%)',
  /** Medals, stars and progress. */
  gold: 'linear-gradient(180deg, #FFD466 0%, #FDB436 52%, #F58A1C 100%)',
  panel: 'linear-gradient(180deg, #FFFAF2 0%, #FCF0DF 100%)',
  selected: 'linear-gradient(180deg, #E9EEFF 0%, #D6DFFB 100%)',
  hero: 'linear-gradient(135deg, #2452CF 0%, #1B45B8 52%, #173A9F 100%)',
  sun: 'linear-gradient(180deg, #FFD46B 0%, #FEC546 100%)',
  sky: 'linear-gradient(180deg, #A9D6FD 0%, #8EC6FA 100%)',
  amber: 'linear-gradient(180deg, #FFEFCB 0%, #FEE0AC 100%)',
};

/** Soft shadows under raised cream and blue surfaces. */
export const shadows = {
  card: '0 2px 5px rgba(133, 94, 38, 0.13)',
  raised: '0 4px 10px rgba(133, 94, 38, 0.18)',
  blue: '0 4px 10px rgba(23, 60, 170, 0.28)',
};

/** Gameplay controls: blue digit keys, cream tools, orange for whatever is switched on. */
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
    backgroundColor: '#FAEEDD',
    backgroundImage: 'linear-gradient(180deg, #FFF8EC, #F7E8D3)',
    borderColor: '#E6D4BA', borderTopColor: '#FFFDF7', borderBottomColor: '#D6C2A5',
  },
  toolWarm: {
    backgroundColor: '#FAEEDD',
    backgroundImage: 'linear-gradient(180deg, #FFF8EC, #F7E8D3)',
    borderColor: '#E6D4BA', borderTopColor: '#FFFDF7', borderBottomColor: '#D6C2A5',
  },
  toolPressed: {
    backgroundColor: '#EEDDC4',
    backgroundImage: 'linear-gradient(180deg, #F1E1CA, #EAD7BC)',
    borderColor: '#D6C2A5', borderTopColor: '#E6D4BA', borderBottomColor: '#C6B193',
  },
  toolQuiet: {
    backgroundColor: '#F3EADC',
    backgroundImage: 'linear-gradient(180deg, #F7EFE3, #F0E5D5)',
    borderColor: '#E8DCC9', borderTopColor: '#F7EFE3', borderBottomColor: '#DFD1BB',
  },
  active: {
    backgroundColor: colors.orange,
    backgroundImage: 'linear-gradient(180deg, #FF9D3C 0%, #F5821F 60%, #E66F0C 100%)',
    borderColor: '#E66F0C', borderTopColor: '#FFB869', borderBottomColor: '#B95506',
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
