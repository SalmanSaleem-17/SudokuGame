import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import type { IconName } from './controls';
import { haptic } from './hooks';
import { Text } from './Text';
import { colors, gradients, spacing, TOUCH } from './theme';

/** Each tab's icon: outlined at rest, filled when it is the open tab. Keyed by route name. */
const TAB_ICONS: Record<string, { rest: IconName; open: IconName }> = {
  index: { rest: 'play', open: 'play' },
  variants: { rest: 'grid-outline', open: 'grid' },
  challenges: { rest: 'trophy-outline', open: 'trophy' },
  learn: { rest: 'book-outline', open: 'book' },
  settings: { rest: 'settings-outline', open: 'settings' },
};

/** True while the on-screen keyboard is up, so the bar can step aside instead of riding on top of it. */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return open;
}

/** The game's bottom bar: one button per main section, with the open one picked out in blue. */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const keyboardOpen = useKeyboardOpen();
  if (keyboardOpen) return null;

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.row} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const icons = TAB_ICONS[route.name];
          if (!icons) return null;
          const open = index === state.index;
          const label = descriptors[route.key].options.title ?? route.name;
          const press = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (open || event.defaultPrevented) return;
            haptic('tap');
            navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: open }}
              onPress={press}
              style={({ pressed }) => [styles.tab, pressed && !open && styles.pressed]}>
              {/* The open tab sits on a blue tile that holds both its icon and its name. */}
              <View style={[styles.tile, open && styles.tileOpen]}>
                <Ionicons name={open ? icons.open : icons.rest} size={23} color={open ? colors.onAccent : colors.text} />
                <Text allowFontScaling={false} style={[styles.label, open && styles.labelOpen]} numberOfLines={1}>{label}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface, borderTopWidth: 1.5, borderTopColor: colors.line,
    boxShadow: '0 -2px 8px rgba(28, 45, 100, 0.08)',
  },
  row: { flexDirection: 'row', width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: spacing.xs },
  tab: { flex: 1, minHeight: TOUCH + 16, alignItems: 'center', justifyContent: 'center', paddingVertical: 5 },
  pressed: { opacity: 0.7 },
  tile: { alignSelf: 'stretch', flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, marginHorizontal: 1, borderRadius: 16 },
  tileOpen: { backgroundColor: colors.accent, backgroundImage: gradients.primary },
  label: { fontSize: 12, lineHeight: 15, fontWeight: '600', color: colors.text },
  labelOpen: { fontWeight: '700', color: colors.onAccent },
});
