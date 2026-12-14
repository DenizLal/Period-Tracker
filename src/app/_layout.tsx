import * as LocalAuthentication from 'expo-local-authentication';
import { Stack } from 'expo-router';
import { CormorantGaramond_500Medium, CormorantGaramond_500Medium_Italic } from '@expo-google-fonts/cormorant-garamond';
import { DMSans_300Light, DMSans_400Regular, DMSans_500Medium } from '@expo-google-fonts/dm-sans';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif';
import { JosefinSans_400Regular } from '@expo-google-fonts/josefin-sans';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Platform, View } from 'react-native';
import { Text } from '../ui/Text';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { dayInfo } from '../lib/cycle';
import { addDays, setDateOrder } from '../lib/dates';
import { setLanguage } from '../i18n';
import { rescheduleAll } from '../lib/notifications';
import { useStore } from '../state/store';
import { useCycle } from '../state/useCycle';
import { Button } from '../ui/components';
import { GuideOverlay } from '../ui/GuideOverlay';
import { SyncNotice } from '../ui/Account';
import { useAccount } from '../state/cloud';
import { useTheme } from '../ui/theme';

/** True once saved data has been loaded from the phone. */
function useHydrated() {
  return useSyncExternalStore(
    (onChange) => useStore.persist.onFinishHydration(onChange),
    () => useStore.persist.hasHydrated(),
  );
}

/** Keeps scheduled reminders in sync with settings, predictions and plans. */
function ReminderSync() {
  const settings = useStore((s) => s.settings);
  const reminders = useStore((s) => s.reminders);
  const workouts = useStore((s) => s.workouts);
  const { predictions, ctx, today } = useCycle();
  useEffect(() => {
    // First estimated fertile day in the next 40 days, for the fertile-window reminder.
    const fertileStart = Array.from({ length: 40 }, (_, i) => addDays(today, i + 1)).find((d) => dayInfo(ctx, d).phase === 'fertile');
    rescheduleAll({ settings, reminders, predictions, fertileStart, workouts }).catch(() => {});
  }, [settings, reminders, workouts, predictions, ctx, today]);
  return null;
}

function LockGate({ children }: { children: React.ReactNode }) {
  const enabled = useStore((s) => s.settings.faceIdLock);
  const [unlocked, setUnlocked] = useState(!enabled || Platform.OS === 'web');
  const t = useTheme();

  const unlock = async () => {
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock AllTrack' });
    if (res.success) setUnlocked(true);
  };

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    let cancelled = false;
    // Ask for Face ID as soon as the lock screen shows.
    if (!unlocked) {
      LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock AllTrack' }).then((res) => {
        if (!cancelled && res.success) setUnlocked(true);
      });
    }
    // Lock again whenever the app goes to the background.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') setUnlocked(false);
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [enabled, unlocked]);

  if (unlocked || !enabled) return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 }}>
      <Text style={{ fontSize: 40 }}>🔒</Text>
      <Text style={{ color: t.text, fontSize: 20, fontWeight: '700' }}>AllTrack is locked</Text>
      <Button label="Unlock" icon="lock-open" onPress={unlock} />
    </View>
  );
}

export default function RootLayout() {
  const hydrated = useHydrated();
  const needsLogin = useAccount(state => state.status === 'login' || (Platform.OS !== 'web' && !state.name));
  // Fonts used by the themes (bundled with the app, so this is quick).
  const [fontsLoaded] = useFonts({
    CormorantGaramond_500Medium,
    CormorantGaramond_500Medium_Italic,
    JosefinSans_400Regular,
    DMSans_300Light,
    DMSans_400Regular,
    DMSans_500Medium,
    SpaceMono_400Regular,
    InstrumentSerif_400Regular,
  });
  const t = useTheme();
  // Apply the chosen date format before anything renders.
  const lang = useStore((s) => s.settings.language ?? 'en');
  setDateOrder(useStore((s) => s.settings.dateOrder), lang);
  setLanguage(lang);
  if (!hydrated || !fontsLoaded || needsLogin) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: t.bg }}><SyncNotice /></View>;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <LockGate>
        <ReminderSync />
        <View style={{ backgroundColor: t.bg }}><SyncNotice /></View>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
          <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
          <Stack.Screen name="day/[date]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-event" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-workout" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-meal" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-reminder" options={{ presentation: 'modal' }} />
          <Stack.Screen name="help" options={{ presentation: 'modal' }} />
          <Stack.Screen name="feedback" options={{ presentation: 'modal' }} />
          <Stack.Screen name="phase" options={{ presentation: 'modal' }} />
          <Stack.Screen name="category" options={{ presentation: 'modal' }} />
          <Stack.Screen name="nutrition-setup" options={{ presentation: 'modal' }} />
        </Stack>
        <GuideOverlay />
      </LockGate>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
