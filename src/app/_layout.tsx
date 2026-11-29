import * as LocalAuthentication from 'expo-local-authentication';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { AppState, Platform, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { dayInfo } from '../lib/cycle';
import { addDays } from '../lib/dates';
import { rescheduleAll } from '../lib/notifications';
import { useStore } from '../state/store';
import { useCycle } from '../state/useCycle';
import { Button } from '../ui/components';
import { useTheme } from '../ui/theme';

function useHydrated() {
  const [hydrated, setHydrated] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useStore.persist.hasHydrated());
    return unsub;
  }, []);
  return hydrated;
}

/** Keeps scheduled reminders in sync with settings, predictions and plans. */
function ReminderSync() {
  const settings = useStore((s) => s.settings);
  const supplements = useStore((s) => s.supplements);
  const workouts = useStore((s) => s.workouts);
  const { predictions, ctx, today } = useCycle();
  useEffect(() => {
    // First estimated fertile day in the next 40 days, for the fertile-window reminder.
    const fertileStart = Array.from({ length: 40 }, (_, i) => addDays(today, i + 1)).find((d) => dayInfo(ctx, d).phase === 'fertile');
    rescheduleAll({ settings, supplements, predictions, fertileStart, workouts }).catch(() => {});
  }, [settings, supplements, workouts, predictions, ctx, today]);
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
    if (!unlocked) unlock();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') setUnlocked(false);
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
  const t = useTheme();
  if (!hydrated) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <LockGate>
        <ReminderSync />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
          <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
          <Stack.Screen name="day/[date]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-event" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-workout" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-meal" options={{ presentation: 'modal' }} />
        </Stack>
      </LockGate>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
