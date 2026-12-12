import React from 'react';
import { View } from 'react-native';
import { useStore } from '../state/store';
import { useTheme } from './theme';

export const targets = [
  'sunny', 'chevron-forward', 'ellipse-outline', 'help-circle-outline', 'happy-outline',
  'help-circle-outline', 'calendar-outline', 'calendar', 'grid-outline', 'add', 'add-circle',
  'add', 'water', 'moon-outline', 'analytics', 'settings-outline', 'checkmark-circle',
] as const;

export function GuideMark({ step }: { step: number }) {
  const active = useStore(state => state.guide.active && state.guide.step === step);
  const theme = useTheme();
  if (!active) return null;
  return <View testID={'guide-target-' + step} pointerEvents="none" style={{
    position: 'absolute', top: -4, left: -4, bottom: -4, right: -4, borderRadius: 16,
    borderWidth: 3, borderColor: theme.accent, backgroundColor: theme.accent + '19', zIndex: 2,
  }} />;
}
