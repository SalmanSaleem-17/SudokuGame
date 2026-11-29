import { Text as NativeText, type TextProps } from 'react-native';

import { FONT } from './theme';

const BASE = { fontFamily: FONT };

/**
 * The game's text. It sets the game typeface, and it limits how far the system font size
 * can enlarge text so that large-text settings never push a layout out of shape.
 * Use this instead of React Native's `Text` everywhere.
 */
export function Text({ style, maxFontSizeMultiplier = 1.2, ...rest }: TextProps) {
  return <NativeText maxFontSizeMultiplier={maxFontSizeMultiplier} {...rest} style={[BASE, style]} />;
}
