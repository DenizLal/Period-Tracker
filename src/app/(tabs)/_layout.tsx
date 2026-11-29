import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import type { ColorValue } from 'react-native';
import { useStore } from '../../state/store';
import type { IconName } from '../../ui/components';
import { useTheme } from '../../ui/theme';

function icon(name: IconName, focusedName: IconName) {
  return function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? focusedName : name} color={color as string} size={size} />;
  };
}

export default function TabsLayout() {
  const t = useTheme();
  const onboarded = useStore((s) => s.settings.onboarded);
  const tabs = useStore((s) => s.settings.tabs);
  // Re-render all tabs when the date format changes.
  const dateOrder = useStore((s) => s.settings.dateOrder);
  if (!onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      key={dateOrder}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.card, borderTopColor: t.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: t.bg },
      }}
    >
      {/* Today is always shown; the others can be switched off in Settings. */}
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('sunny-outline', 'sunny') }} />
      <Tabs.Screen name="calendar" options={{ title: 'Calendar', tabBarIcon: icon('calendar-outline', 'calendar'), href: tabs.calendar ? undefined : null }} />
      <Tabs.Screen name="health" options={{ title: 'Cycle', tabBarIcon: icon('water-outline', 'water'), href: tabs.health ? undefined : null }} />
      <Tabs.Screen name="workout" options={{ title: 'Workout', tabBarIcon: icon('barbell-outline', 'barbell'), href: tabs.workout ? undefined : null }} />
      <Tabs.Screen name="food" options={{ title: 'Food', tabBarIcon: icon('nutrition-outline', 'nutrition'), href: tabs.food ? undefined : null }} />
    </Tabs>
  );
}
