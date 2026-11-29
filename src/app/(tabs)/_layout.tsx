import { Tabs } from 'expo-router';

import { TabScreenContext } from '../../ui/controls';
import { TabBar } from '../../ui/TabBar';
import { colors } from '../../ui/theme';

/**
 * The five main sections, each behind a button on the bottom bar. Every other screen (a game,
 * a mode's own page, a guide) opens above this from the root stack, so the bar is covered while
 * a puzzle is on screen.
 */
export default function TabsLayout() {
  return (
    <TabScreenContext.Provider value>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
        <Tabs.Screen name="index" options={{ title: 'Play' }} />
        <Tabs.Screen name="variants" options={{ title: 'Variants' }} />
        <Tabs.Screen name="challenges" options={{ title: 'Challenges' }} />
        <Tabs.Screen name="statistics" options={{ title: 'Stats' }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      </Tabs>
    </TabScreenContext.Provider>
  );
}
