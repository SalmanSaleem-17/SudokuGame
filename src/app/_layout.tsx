import { Fredoka_400Regular, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { isRunningInExpoGo } from 'expo';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { syncReminder } from '../platform/reminders';
import { appStore, initApp } from '../state/app';
import { useStore } from '../state/store';
import { StartupSplash } from '../ui/StartupSplash';
import { Text } from '../ui/Text';
import { FONT, colors, spacing, type, useReducedMotion } from '../ui/theme';
import { ViewportProvider } from '../ui/viewport';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

// The layouts are designed left to right. Never mirror them for right-to-left languages;
// the Android manifest says the same (see app.config.ts), so this also holds on first launch.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

/** One family with four weights, so `fontWeight` picks the matching cut. */
const GAME_FONT = [{
  fontFamily: FONT,
  fontDefinitions: [
    { path: Fredoka_400Regular, weight: 400 },
    { path: Fredoka_500Medium, weight: 500 },
    { path: Fredoka_600SemiBold, weight: 600 },
    { path: Fredoka_700Bold, weight: 700 },
  ],
}];

export default function RootLayout() {
  const dataReady = useStore(appStore, (s) => s.ready);
  const loadError = useStore(appStore, (s) => s.loadError);
  const reducedMotion = useReducedMotion();
  const splashHidden = useRef(false);
  // If the typeface cannot load, the game still opens, in the system font.
  const [fontsLoaded, fontError] = useFonts(GAME_FONT);
  const fontsReady = fontsLoaded || !!fontError;
  const ready = dataReady && fontsReady;
  // The startup screen stays until its loading bar has finished, even if the data loads sooner.
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);

  const hideSplash = useCallback(() => {
    if (splashHidden.current) return;
    splashHidden.current = true;
    if (!isRunningInExpoGo()) {
      SplashScreen.setOptions({ duration: reducedMotion ? 0 : 160, fade: !reducedMotion });
    }
    SplashScreen.hide();
  }, [reducedMotion]);

  useEffect(() => {
    // Local data only. Consent and ads start afterwards, in the background.
    void initApp().then(() => {
      // Re-create the daily reminder after an app update or a device restart.
      const { reminder, reminderHour } = appStore.getState().settings;
      if (reminder) void syncReminder(true, reminderHour);
    });
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {/* Every screen takes its size from this measurement, never from the reported window size. */}
      <ViewportProvider>
        {!ready || !introDone ? (
          <StartupSplash ready={ready} fontsReady={fontsReady} onBrandReady={hideSplash} onDone={finishIntro} reducedMotion={reducedMotion} />
        ) : (
          <View style={styles.root} onLayout={hideSplash}>
            {loadError ? (
              <View style={styles.center}>
                <Text style={[type.heading, styles.errorTitle]}>Saved data could not be opened</Text>
                <Text style={[type.dim, styles.message]}>{loadError}</Text>
              </View>
            ) : (
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.bg },
                  animation: reducedMotion ? 'none' : 'fade',
                }}
              />
            )}
          </View>
        )}
      </ViewportProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  // `direction` keeps every screen left to right even before a restart applies the setting above.
  root: { flex: 1, backgroundColor: colors.bg, direction: 'ltr' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, padding: spacing.xl },
  errorTitle: { textAlign: 'center' },
  message: { marginTop: spacing.sm, textAlign: 'center' },
});
