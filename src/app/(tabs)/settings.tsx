import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ReactNode, useRef, useState } from 'react';
import { Alert, type LayoutChangeEvent, Linking, Pressable, ScrollView, type ScrollViewInstance, Share, StyleSheet, View } from 'react-native';

import { CREDITS_PER_REWARD } from '../../ads/rewardController';
import { STORE_URL } from '../../game/links';
import { REMINDER_HOURS } from '../../game/settings';
import { pickBackup, shareBackup } from '../../platform/backup';
import { requestReminderPermission, syncReminder } from '../../platform/reminders';
import { DAILY_GIFT_CREDITS } from '../../game/rewards';
import { appStore, exportBackup, importBackup, isDailyGiftReady, resetProgress, showPrivacyOptions, updateSettings, watchAdForDailyGift } from '../../state/app';
import { useStore } from '../../state/store';
import { InvalidBackupError } from '../../storage/repository';
import { BOARD_PALETTES, BOARD_THEME_NAMES } from '../../ui/boardTheme';
import { AdOffer } from '../../ui/AdOffer';
import { Card, type IconName, Screen, ToggleRow } from '../../ui/controls';
import { colors, radius, spacing, TOUCH, type } from '../../ui/theme';
import { Text } from '../../ui/Text';

const PRIVACY_URL = 'https://salmansaleem.dev/privacy/sudoku-studio';
const TERMS_URL = 'https://salmansaleem.dev/terms/sudoku-studio';

const palettes = {
  gameplay: { tint: '#1D4ADA', fill: '#EEF2FE', border: '#CBD7F8' },
  comfort: { tint: '#2F8A3E', fill: '#EDF6EC', border: '#CBE3C8' },
  appearance: { tint: '#D96508', fill: '#FEF2DE', border: '#F4D9AE' },
  data: { tint: '#7A4DD4', fill: '#F3EDFC', border: '#D9CBF3' },
  about: { tint: '#3B456B', fill: '#FFF8EE', border: '#EBDAC2' },
};

/** Opens the system share sheet with a link to the game on Google Play. */
function shareGame() {
  void Share.share({ title: 'Sudoku Vault', message: `Play Sudoku Vault with me: ${STORE_URL}` }).catch(() => undefined);
}

function openUrl(url: string) {
  void Linking.openURL(url).catch(() => undefined);
}

export default function SettingsScreen() {
  const router = useRouter();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const openAbout = section === 'about';
  const scroll = useRef<ScrollViewInstance>(null);
  const aboutOffset = useRef<number | null>(null);
  const settings = useStore(appStore, (s) => s.settings);
  const privacyOptionsRequired = useStore(appStore, (s) => s.ads.privacyOptionsRequired);
  const credits = useStore(appStore, (s) => s.credits);
  const [reminderNote, setReminderNote] = useState<string | null>(null);
  const [dataNote, setDataNote] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const setReminder = async (reminder: boolean, reminderHour = settings.reminderHour) => {
    setReminderNote(null);
    if (reminder && !(await requestReminderPermission())) {
      setReminderNote('Notifications are turned off for Sudoku Vault. Allow them in your phone settings to use the reminder.');
      updateSettings({ reminder: false });
      return;
    }
    updateSettings({ reminder, reminderHour });
    await syncReminder(reminder, reminderHour);
  };

  const run = async (task: () => Promise<string | null>) => {
    if (working) return;
    setWorking(true);
    setDataNote(null);
    try {
      setDataNote(await task());
    } catch (error) {
      setDataNote(error instanceof InvalidBackupError ? error.message : 'That did not work. Nothing was changed.');
    } finally {
      setWorking(false);
    }
  };

  const exportData = () => run(async () => {
    await shareBackup(await exportBackup());
    return 'Backup file created. Keep it somewhere safe; hint credits and unlocked themes are not included.';
  });

  const restoreData = () => run(async () => {
    const data = await pickBackup();
    if (data === null) return null;
    return new Promise<string | null>((resolve, reject) => {
      Alert.alert('Restore this backup?', 'Your current games, results and settings on this device will be replaced. Hint credits and unlocked themes stay as they are.', [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
        { text: 'Restore', style: 'destructive', onPress: () => importBackup(data).then(() => resolve('Backup restored.'), reject) },
      ], { cancelable: false });
    });
  });

  const confirmReset = () => {
    Alert.alert('Reset all progress?', 'Saved games, results, statistics, level stars and achievements will be erased. Hint credits, unlocked themes and settings are kept. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => void run(async () => { await resetProgress(); return 'Progress reset.'; }) },
    ]);
  };

  const scrollToAbout = () => {
    const y = aboutOffset.current;
    if (y !== null) scroll.current?.scrollTo({ y: Math.max(0, y - spacing.lg), animated: false });
  };
  const layoutAbout = (event: LayoutChangeEvent) => {
    aboutOffset.current = event.nativeEvent.layout.y;
    scrollToAbout();
  };

  return (
    <Screen title="Settings">
      <ScrollView
        key={openAbout ? 'about' : 'settings'}
        ref={scroll}
        contentContainerStyle={styles.content}
        onContentSizeChange={openAbout ? scrollToAbout : undefined}>
        <SettingsGroup title="Gameplay" palette={palettes.gameplay}>
          <ToggleRow label="Show elapsed timer" icon="time-outline" tint={palettes.gameplay.tint}
            value={settings.timer} onChange={(timer) => updateSettings({ timer })} />
          <Divider />
          <ToggleRow label="Mistake feedback" icon="shield-checkmark-outline" tint={palettes.gameplay.tint}
            accessibilityHint="Mark entries that differ from the solution. Conflicts and mistake limits still apply."
            value={settings.mistakeFeedback} onChange={(mistakeFeedback) => updateSettings({ mistakeFeedback })} />
          <Divider />
          <ToggleRow label="Smart notes" description="Clear matching notes" icon="pencil-outline" tint={palettes.gameplay.tint}
            accessibilityHint="Placing a digit clears that digit from notes in the same row, column, and box."
            value={settings.smartNotes} onChange={(smartNotes) => updateSettings({ smartNotes })} />
          <Divider />
          <ToggleRow label="Pick number first" icon="keypad-outline" tint={palettes.gameplay.tint}
            accessibilityHint="Choose a number, then tap a cell to place it."
            value={settings.numberFirst} onChange={(numberFirst) => updateSettings({ numberFirst })} />
        </SettingsGroup>

        <SettingsGroup title="Comfort" palette={palettes.comfort}>
          <ToggleRow label="Vibration" icon="phone-portrait-outline" tint={palettes.comfort.tint}
            value={settings.haptics} onChange={(haptics) => updateSettings({ haptics })} />
          <Divider />
          <ToggleRow label="Reduce motion" icon="contrast-outline" tint={palettes.comfort.tint}
            accessibilityHint="Reduce animations and transitions. Your system setting also applies."
            value={settings.reducedMotion} onChange={(reducedMotion) => updateSettings({ reducedMotion })} />
        </SettingsGroup>

        <SettingsGroup title="Daily reminder" palette={palettes.comfort}>
          <ToggleRow label="Daily Puzzle reminder" description="One notification a day, from this device" icon="notifications-outline"
            tint={palettes.comfort.tint} value={settings.reminder} onChange={(reminder) => void setReminder(reminder)} />
          {settings.reminder && (
            <>
              <Divider />
              <View style={styles.hours} accessibilityRole="radiogroup" accessibilityLabel="Reminder time">
                {REMINDER_HOURS.map((hour) => {
                  const selected = settings.reminderHour === hour;
                  const label = new Date(2000, 0, 1, hour).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
                  return (
                    <Pressable
                      key={hour}
                      accessibilityRole="radio"
                      accessibilityLabel={label}
                      accessibilityState={{ checked: selected }}
                      onPress={() => void setReminder(true, hour)}
                      style={({ pressed }) => [styles.hour, selected && styles.hourSelected, pressed && styles.pressed]}>
                      <Text style={[styles.hourLabel, selected && styles.hourLabelSelected]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
          {reminderNote && <Text accessibilityLiveRegion="polite" style={styles.note}>{reminderNote}</Text>}
        </SettingsGroup>

        <SettingsGroup title="Board theme" palette={palettes.appearance}>
          <Pressable
            onPress={() => router.push('/board-themes')}
            accessibilityRole="button"
            accessibilityLabel={`Board theme, ${BOARD_THEME_NAMES[settings.boardTheme]}`}
            accessibilityHint="Choose from all board themes"
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <ThemeSwatch theme={settings.boardTheme} />
            <View style={styles.rowCopy}>
              <Text style={styles.actionLabel}>{BOARD_THEME_NAMES[settings.boardTheme]}</Text>
              <Text style={styles.creditSubtitle}>{Object.keys(BOARD_PALETTES).length} themes</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={palettes.appearance.tint} />
          </Pressable>
        </SettingsGroup>

        <HintCredits credits={credits} />

        <SettingsGroup title="Your data" palette={palettes.data}>
          <ActionRow label="Save a backup file" icon="download-outline" tint={palettes.data.tint} disabled={working} onPress={() => void exportData()} />
          <Divider />
          <ActionRow label="Restore from a backup" icon="cloud-upload-outline" tint={palettes.data.tint} disabled={working} onPress={() => void restoreData()} />
          <Divider />
          <ActionRow label="Reset all progress" icon="trash-outline" tint={colors.warn} disabled={working} onPress={confirmReset} />
          {dataNote && <Text accessibilityLiveRegion="polite" style={styles.note}>{dataNote}</Text>}
        </SettingsGroup>

        <SettingsGroup title="About and privacy" palette={palettes.about} onLayout={openAbout ? layoutAbout : undefined}>
          <ActionRow label="How to Play" icon="book-outline" onPress={() => router.push('/how-to-play')} />
          <Divider />
          <ActionRow label="Share Sudoku Vault" icon="share-social-outline" onPress={shareGame} />
          <Divider />
          {privacyOptionsRequired && (
            <>
              <ActionRow label="Ad privacy choices" icon="options-outline" onPress={() => void showPrivacyOptions()} />
              <Divider />
            </>
          )}
          <ActionRow label="Privacy policy" icon="lock-closed-outline" external onPress={() => openUrl(PRIVACY_URL)} />
          <Divider />
          <ActionRow label="Terms of service" icon="document-text-outline" external onPress={() => openUrl(TERMS_URL)} />
        </SettingsGroup>
      </ScrollView>
    </Screen>
  );
}

function ThemeSwatch({ theme }: { theme: keyof typeof BOARD_PALETTES }) {
  const palette = BOARD_PALETTES[theme];
  return (
    <View style={[styles.themeSwatch, { borderColor: palette.frame, backgroundColor: palette.line }]}>
      {[palette.cell, palette.selected, palette.alternate, palette.cell].map((color, index) => (
        <View key={index} style={[styles.themeSquare, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

function SettingsGroup({ title, palette, children, onLayout }: {
  title: string;
  palette: { tint: string; fill: string; border: string };
  children: ReactNode;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  return (
    <View style={styles.group} onLayout={onLayout}>
      <Text style={[styles.groupTitle, { color: palette.tint }]} accessibilityRole="header">{title}</Text>
      <Card style={{ backgroundColor: palette.fill, borderColor: palette.border }}>{children}</Card>
    </View>
  );
}

function HintCredits({ credits }: { credits: number }) {
  const [expanded, setExpanded] = useState(false);
  const giftDay = useStore(appStore, (s) => s.giftDay);

  return (
    <Card style={styles.creditCard}>
      <Pressable
        onPress={() => setExpanded((previous) => !previous)}
        accessibilityRole="button"
        accessibilityLabel={`${credits} hint ${credits === 1 ? 'credit' : 'credits'}. One free hint per puzzle.`}
        accessibilityHint="Shows how credits work"
        accessibilityState={{ expanded }}
        style={({ pressed }) => [styles.creditAction, pressed && styles.pressed]}>
        <View style={styles.creditIcon}>
          <Ionicons name="bulb" size={22} color={colors.onAccent} />
        </View>
        <View style={styles.rowCopy}>
          <Text style={styles.actionLabel}>Hint credits</Text>
          <Text style={styles.creditSubtitle}>1 free hint per puzzle</Text>
        </View>
        <Text style={styles.creditCount}>{credits}</Text>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={17} color={colors.accent} />
      </Pressable>
      {expanded && (
        <View style={styles.creditDetails}>
          <Text style={type.dim}>Finish an optional ad in the hint panel to earn {CREDITS_PER_REWARD} credits.</Text>
          {isDailyGiftReady(giftDay) ? (
            <AdOffer
              label={`Daily gift: +${DAILY_GIFT_CREDITS} credits`}
              detail="One optional ad, once a day"
              lost="no credits were added"
              onWatch={watchAdForDailyGift}
            />
          ) : (
            <Text style={type.dim}>Today’s daily gift is claimed. A new one is ready tomorrow.</Text>
          )}
          <Text style={type.dim}>Credits stay on this device. Clearing app data or uninstalling removes them.</Text>
        </View>
      )}
    </Card>
  );
}

function ActionRow({ label, icon, external = false, tint = palettes.about.tint, disabled, onPress }: {
  label: string;
  icon: IconName;
  external?: boolean;
  tint?: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={label}
      accessibilityHint={external ? 'Opens in your browser' : undefined}
      style={({ pressed }) => [styles.action, pressed && styles.pressed, disabled && styles.disabled]}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={19} color={tint} />
      </View>
      <Text style={[styles.actionLabel, styles.rowCopy]}>{label}</Text>
      <Ionicons name={external ? 'open-outline' : 'chevron-forward'} size={17} color={tint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg, maxWidth: 520, width: '100%', alignSelf: 'center' },
  group: { gap: spacing.sm },
  groupTitle: { ...type.label, fontSize: 15, fontWeight: '700', color: colors.text, paddingHorizontal: spacing.xs },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(11, 20, 64, 0.12)', marginHorizontal: spacing.md },
  action: {
    minHeight: TOUCH + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  actionIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  themeSwatch: {
    width: 33, height: 33, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between',
    alignContent: 'space-between', borderWidth: 1, borderRadius: 5, overflow: 'hidden',
  },
  themeSquare: { width: '48%', height: '48%' },
  actionLabel: { ...type.body, fontWeight: '700' },
  rowCopy: { flex: 1 },
  pressed: { backgroundColor: 'rgba(29, 74, 218, 0.07)' },
  disabled: { opacity: 0.45 },
  note: { ...type.dim, fontSize: 12, lineHeight: 17, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, padding: spacing.md },
  hour: {
    flexGrow: 1, flexBasis: '22%', minHeight: TOUCH - 4, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#FFFDF8',
  },
  hourSelected: { borderColor: colors.accent, backgroundColor: colors.accent },
  hourLabel: { color: colors.text, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  hourLabelSelected: { color: colors.onAccent },
  creditCard: {
    backgroundColor: '#FEF0D2',
    backgroundImage: 'linear-gradient(180deg, #FFEFCB 0%, #FEE0AC 100%)',
    borderColor: '#F6DDAE',
  },
  creditAction: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  creditIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.orange,
    width: 39,
    height: 39,
    borderRadius: radius.md,
    marginRight: spacing.xs,
  },
  creditSubtitle: { ...type.dim, fontSize: 12, lineHeight: 17 },
  creditCount: {
    color: colors.text,
    backgroundColor: '#FFFDF8',
    borderRadius: radius.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    fontSize: 17,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  creditDetails: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.xs },
});
