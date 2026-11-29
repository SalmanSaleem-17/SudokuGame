import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { ReactNode, createContext, useContext } from 'react';
import { Pressable, StyleProp, StyleSheet, Switch, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MODE_GUIDES, type HelpTopic } from './modeGuides';
import { Text } from './Text';
import { TOUCH, colors, gradients, radius, shadows, spacing, type } from './theme';

export type IconName = keyof typeof Ionicons.glyphMap;

/**
 * True for the screens on the bottom bar. They are the top of the app, so they show no back
 * button, and the bar below them already keeps clear of the system navigation area.
 */
export const TabScreenContext = createContext(false);

interface ScreenProps {
  title?: string;
  titleContent?: ReactNode;
  /** Show the title large, with an orange stroke under it: for a mode's own front page. */
  hero?: boolean;
  /** A smaller line under the title. */
  subtitle?: string;
  /** Show a back button. Defaults to true, except on a bottom bar screen, which never has one. */
  back?: boolean;
  onBack?: () => void;
  right?: ReactNode;
  /** Width given to both ends of the header, so the title stays centred when `right` holds two buttons. */
  sideWidth?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Page frame that keeps content inside the system safe areas. */
export function Screen({ title, titleContent, hero, subtitle, back = true, onBack, right, sideWidth, children, style }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const onTab = useContext(TabScreenContext);
  const showBack = back && !onTab;
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top,
          paddingBottom: onTab ? 0 : insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}>
      {(title !== undefined || titleContent !== undefined || showBack || right !== undefined) && (
        <View style={styles.header}>
          {showBack ? (
            <View style={sideWidth ? { minWidth: sideWidth, alignItems: 'flex-start' } : undefined}>
              <IconButton icon="arrow-back" label="Back" onPress={goBack} filled />
            </View>
          ) : <View style={styles.headerSide} />}
          <View style={styles.headerCenter}>
            {titleContent ?? (title ? (
              <>
                <Text style={[styles.headerTitle, hero && styles.headerTitleHero]} accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>
                  {title}
                </Text>
                {hero && <View style={styles.swoosh} />}
              </>
            ) : null)}
            {subtitle ? <Text style={styles.headerSubtitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{subtitle}</Text> : null}
          </View>
          <View style={[styles.headerSide, sideWidth ? { minWidth: sideWidth } : null]}>{right}</View>
        </View>
      )}
      <View style={[styles.body, style]}>{children}</View>
    </View>
  );
}

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  /** A blue button with a white icon, used for Back. */
  filled?: boolean;
  /** Diameter in dp, for rows of buttons that must fit a narrow screen. Defaults to the touch size. */
  size?: number;
}

export function IconButton({ icon, label, onPress, disabled, color = colors.text, filled, size }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      // A smaller button keeps the full touch area through its hit slop.
      hitSlop={size ? Math.max(0, (TOUCH - size) / 2) : undefined}
      style={({ pressed }) => [
        styles.iconButton,
        size ? { width: size, height: size, borderRadius: size / 2 } : null,
        filled && styles.iconButtonFilled,
        pressed && (filled ? styles.filledPressed : styles.pressed),
        disabled && styles.disabled,
      ]}>
      <Ionicons name={icon} size={filled ? 23 : 22} color={filled ? colors.onAccent : color} />
    </Pressable>
  );
}

/** Diameter of a header button when two share the right end of the header. */
export const HEADER_BUTTON = 40;
const HEADER_GAP = 6;
/** Width of two such buttons side by side: pass it to the screen as `sideWidth`. */
export const HEADER_PAIR_WIDTH = HEADER_BUTTON * 2 + HEADER_GAP;

/** Two header buttons in a row, for the right end of a screen's header. */
export function HeaderActions({ children }: { children: ReactNode }) {
  return <View style={styles.headerActions}>{children}</View>;
}

interface HelpButtonProps {
  /** The mode whose guide opens. Leave it out for the general How to Play tour. */
  topic?: HelpTopic;
  disabled?: boolean;
  /** Diameter in dp. Defaults to the touch size. */
  size?: number;
}

/** The ? button in a screen's header. It opens the guide for that screen. */
export function HelpButton({ topic, disabled, size }: HelpButtonProps) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => (topic ? router.push({ pathname: '/help', params: { topic } }) : router.push('/how-to-play'))}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={topic ? `How ${MODE_GUIDES[topic].name} works` : 'How to Play'}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={size ? Math.max(0, (TOUCH - size) / 2) : undefined}
      style={({ pressed }) => [
        styles.iconButton,
        size ? { width: size, height: size, borderRadius: size / 2 } : null,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Text allowFontScaling={false} style={styles.helpGlyph}>?</Text>
    </Pressable>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: IconName;
  trailingIcon?: IconName;
  large?: boolean;
  disabled?: boolean;
  detail?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

export function Button({ label, onPress, variant = 'secondary', icon, trailingIcon, large, disabled, detail, style, accessibilityHint }: ButtonProps) {
  const primary = variant === 'primary';
  const off = primary && disabled;
  const textColor = off ? colors.textFaint : primary ? colors.onAccent : variant === 'ghost' ? colors.textDim : colors.text;
  const iconColor = primary || variant === 'ghost' ? textColor : colors.accent;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        primary && styles.buttonPrimary,
        large && styles.buttonLarge,
        variant === 'secondary' && styles.buttonSecondary,
        pressed && (primary ? styles.buttonPrimaryPressed : styles.pressed),
        off ? styles.buttonPrimaryOff : disabled && styles.disabled,
        style,
      ]}>
      {icon && <Ionicons name={icon} size={large ? 24 : 20} color={iconColor} style={styles.buttonIcon} />}
      <View style={styles.buttonText}>
        <Text style={[styles.buttonLabel, large && styles.buttonLabelLarge, { color: textColor }]}>
          {label}
        </Text>
        {detail ? (
          <Text style={[styles.buttonDetail, primary && !off && styles.buttonDetailPrimary]}>
            {detail}
          </Text>
        ) : null}
      </View>
      {trailingIcon && <Ionicons name={trailingIcon} size={20} color={textColor} style={styles.trailingIcon} />}
    </Pressable>
  );
}

interface ChipProps {
  label: string;
  /** A second, smaller line, for example the board size under a difficulty. */
  detail?: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** Anything shown above the label, for example an emblem. */
  children?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** One choice in a row of choices. The selected one is blue with a tick in its corner. */
export function Chip({ label, detail, selected, onPress, disabled, children, accessibilityLabel, style }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel ?? (detail ? `${label}, ${detail}` : label)}
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && !selected && styles.pressed, disabled && styles.disabled, style]}>
      {children}
      <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{label}</Text>
      {detail ? (
        <Text style={[styles.chipDetail, selected && styles.chipLabelSelected]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{detail}</Text>
      ) : null}
      {selected && (
        <View style={styles.chipTick}>
          <Ionicons name="checkmark" size={12} color={colors.accent} />
        </View>
      )}
    </Pressable>
  );
}

/** The large centred title of a mode's own screen, with an orange stroke under it. */
export function HeroTitle({ children, detail }: { children: string; detail?: ReactNode }) {
  return (
    <View style={styles.hero}>
      <Text style={styles.heroTitle} accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>{children}</Text>
      <View style={styles.swoosh} />
      {detail}
    </View>
  );
}

interface ToggleRowProps {
  label: string;
  icon: IconName;
  tint: string;
  description?: string;
  accessibilityHint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function ToggleRow({ label, icon, tint, description, accessibilityHint, value, onChange }: ToggleRowProps) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint ?? description}
      accessibilityState={{ checked: value }}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {description ? <Text style={styles.rowDescription}>{description}</Text> : null}
      </View>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Switch
          value={value}
          trackColor={{ false: colors.lineStrong, true: colors.accent }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={colors.lineStrong}
        />
      </View>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children.toUpperCase()}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, backgroundImage: gradients.screen },
  header: {
    minHeight: 60,
    flexDirection: 'row',
    // The buttons stay at the top when a tall title or a picture sits between them.
    alignItems: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: spacing.lg,
    columnGap: spacing.sm,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  headerSide: { minWidth: TOUCH, flexShrink: 0, minHeight: TOUCH, alignItems: 'flex-end', justifyContent: 'center' },
  headerCenter: { flex: 1, minHeight: TOUCH, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { textAlign: 'center', fontSize: 23, lineHeight: 28, fontWeight: '700', color: colors.text },
  headerTitleHero: { fontSize: 33, lineHeight: 37 },
  headerSubtitle: { ...type.dim, fontSize: 15, textAlign: 'center' },
  body: { flex: 1 },
  iconButton: {
    width: TOUCH,
    height: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TOUCH / 2,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    backgroundImage: gradients.panel,
    boxShadow: shadows.card,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: HEADER_GAP },
  helpGlyph: { fontSize: 24, lineHeight: 29, fontWeight: '700', color: colors.text, includeFontPadding: false },
  iconButtonFilled: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
    backgroundImage: gradients.primary,
    boxShadow: shadows.blue,
  },
  filledPressed: { opacity: 0.82 },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.45 },
  button: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  buttonPrimary: {
    backgroundColor: colors.accent,
    backgroundImage: gradients.primary,
    borderBottomWidth: 4,
    borderBottomColor: colors.accentDeep,
    boxShadow: shadows.blue,
  },
  buttonPrimaryPressed: { opacity: 0.86 },
  buttonPrimaryOff: { backgroundColor: '#E6DDCE', backgroundImage: 'linear-gradient(180deg, #EAE1D2, #E2D8C7)', borderBottomColor: '#D3C7B3', boxShadow: '0 0 0 rgba(0, 0, 0, 0)' },
  buttonLarge: { minHeight: 64, borderRadius: 20, borderBottomWidth: 5 },
  buttonSecondary: {
    backgroundColor: colors.surface,
    backgroundImage: gradients.panel,
    borderWidth: 1.5,
    borderColor: colors.line,
    boxShadow: shadows.card,
  },
  buttonIcon: { marginRight: spacing.sm },
  trailingIcon: { marginLeft: spacing.md },
  buttonText: { alignItems: 'center', flexShrink: 1 },
  buttonLabel: { fontSize: 18, lineHeight: 23, fontWeight: '700', textAlign: 'center' },
  buttonLabelLarge: { fontSize: 23, lineHeight: 28 },
  buttonDetail: { fontSize: 13, lineHeight: 17, color: colors.textDim, marginTop: 1, textAlign: 'center' },
  buttonDetailPrimary: { color: '#DCE5FF' },
  chip: {
    flex: 1,
    minHeight: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    backgroundImage: gradients.panel,
    boxShadow: shadows.card,
  },
  chipSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
    backgroundImage: gradients.primary,
    borderBottomWidth: 3,
    borderBottomColor: colors.accentDeep,
    boxShadow: shadows.blue,
  },
  chipLabel: { fontSize: 16, lineHeight: 20, fontWeight: '600', color: colors.text, textAlign: 'center' },
  chipDetail: { fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.textDim, textAlign: 'center' },
  chipLabelSelected: { color: colors.onAccent },
  chipTick: {
    position: 'absolute', top: -6, right: -4, width: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: colors.accent,
  },
  hero: { alignItems: 'center', gap: spacing.xs },
  heroTitle: { fontSize: 36, lineHeight: 40, fontWeight: '700', color: colors.text, textAlign: 'center' },
  swoosh: { width: 132, maxWidth: '42%', height: 5, borderRadius: 3, backgroundColor: colors.orange, marginBottom: spacing.xs },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
  },
  rowText: { flex: 1, gap: 1 },
  rowPressed: { backgroundColor: 'rgba(29, 74, 218, 0.07)' },
  rowLabel: { ...type.body, fontWeight: '600' },
  rowDescription: { ...type.dim, fontSize: 12, lineHeight: 16 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.line,
    overflow: 'hidden',
    boxShadow: shadows.card,
  },
  sectionLabel: { ...type.label, marginTop: spacing.xl, marginBottom: spacing.sm, marginHorizontal: spacing.xs },
});
