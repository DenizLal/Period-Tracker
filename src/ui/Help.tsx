import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from './Text';
import type { IconName } from './components';
import { radius, useTheme } from './theme';

type Item = { kind: 'dot' | 'dashed' | 'soft' | 'small' | 'icon' | 'marker'; color: string; icon?: IconName; label: string; text: string };

/** A soft glowing ring that pulses around the "?" to invite a first tap. */
function Pulse({ color }: { color: string }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: color,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.3] }) }],
      }}
    />
  );
}

/** "?" button that explains what the symbols and colors in a section mean. */
export function HelpButton({ title, intro, items, highlight, onOpen }: { title: string; intro?: string; items: Item[]; highlight?: boolean; onOpen?: () => void }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);

  const symbol = (it: Item) => {
    switch (it.kind) {
      case 'dot':
        return <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: it.color }} />;
      case 'dashed':
        return <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderStyle: 'dashed', borderColor: it.color }} />;
      case 'soft':
        return <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: it.color, opacity: 0.35 }} />;
      case 'small':
        return <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: it.color, margin: 5.5 }} />;
      case 'marker':
        return <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: it.color, backgroundColor: t.card }} />;
      case 'icon':
        return <Ionicons name={it.icon ?? 'ellipse'} size={18} color={it.color} />;
    }
  };

  return (
    <>
      <Pressable
        onPress={() => {
          setOpen(true);
          onOpen?.();
        }}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={`What does this mean: ${title}`}
        style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}
      >
        {highlight ? <Pulse color={t.accent} /> : null}
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: highlight ? t.accent : t.muted, backgroundColor: highlight ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: highlight ? t.onAccent : t.muted, fontSize: 14, fontWeight: '800', marginTop: -1 }}>?</Text>
        </View>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: t.bg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '80%' }}>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, color: t.text, fontSize: 20, fontWeight: '800' }}>{title}</Text>
                <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityLabel="Close">
                  <Ionicons name="close-circle" size={28} color={t.muted} />
                </Pressable>
              </View>
              {intro ? <Text style={{ color: t.muted, fontSize: 15, lineHeight: 21 }}>{intro}</Text> : null}
              {items.map((it) => (
                <View key={it.label} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
                  <View style={{ width: 24, alignItems: 'center', paddingTop: 2 }}>{symbol(it)}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>{it.label}</Text>
                    <Text style={{ color: t.muted, fontSize: 14, lineHeight: 20 }}>{it.text}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/** Ready-made explanations for each section. */
export function useHelp() {
  const t = useTheme();
  const phases: Item[] = [
    { kind: 'dot', color: t.phase.period, label: 'Period', text: 'Days you bleed. Day 1 of bleeding is day 1 of your cycle.' },
    { kind: 'dot', color: t.phase.follicular, label: 'Follicular phase', text: 'From the end of your period until the fertile window.' },
    { kind: 'dot', color: t.phase.fertile, label: 'Fertile window (estimate)', text: 'The ~6 days when pregnancy is possible. Not birth control.' },
    { kind: 'dot', color: t.phase.ovulation, label: 'Ovulation (estimate)', text: 'The day the egg is most likely released.' },
    { kind: 'dot', color: t.phase.luteal, label: 'Luteal phase', text: 'After ovulation until your next period.' },
  ];
  return {
    ring: {
      title: 'Your cycle ring',
      intro: 'Each segment is one day of your current cycle, starting at the top with day 1 and going clockwise. When the ring closes, your next period is due.',
      items: [
        { kind: 'marker', color: t.accent, label: 'Today', text: 'The circle with a number is where you are today.' },
        { kind: 'dot', color: t.muted, label: 'Solid vs. faded', text: 'Solid days have already happened. Faded days are predicted.' },
        { kind: 'small', color: t.phase.period, label: 'Red dot at the top', text: 'Your next period is expected where the ring closes. The small numbers around the ring are cycle days.' },
        ...phases,
      ] as Item[],
    },
    week: {
      title: 'Next 7 days',
      intro: 'Small icons under each day show what is planned. Tap a day to see the plans of just that day.',
      items: [
        { kind: 'icon', icon: 'calendar', color: t.accent, label: 'Plans', text: 'Events from AllTrack or your phone calendar.' },
        { kind: 'icon', icon: 'barbell', color: t.success, label: 'Workouts', text: 'Planned or completed workouts.' },
        { kind: 'icon', icon: 'water', color: t.phase.period, label: 'Period', text: 'Logged or expected period days.' },
        { kind: 'icon', icon: 'flower', color: t.phase.fertile, label: 'Fertile window', text: 'Estimated fertile days.' },
      ] as Item[],
    },
    calendar: {
      title: 'Calendar symbols',
      items: [
        { kind: 'dot', color: t.phase.period, label: 'Filled red circle', text: 'A period day you logged.' },
        { kind: 'dashed', color: t.phase.period, label: 'Dashed red circle', text: 'A predicted period day.' },
        { kind: 'soft', color: t.phase.ovulation, label: 'Light purple', text: 'Estimated fertile window.' },
        { kind: 'small', color: t.phase.ovulation, label: 'Small purple dot', text: 'Estimated ovulation day.' },
        { kind: 'small', color: t.muted, label: 'Grey dots below a day', text: 'Number of plans and workouts that day (up to 3).' },
        { kind: 'marker', color: t.text, label: 'Outlined circle', text: 'The day you selected.' },
      ] as Item[],
    },
  };
}
