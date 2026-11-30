import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import Svg, { Circle, Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { orbColors } from '../lib/orbColors';
import { useStore } from '../state/store';
import { tap } from './components';
import { THEMES, THEME_DESCRIPTIONS, Theme, ThemeId, useTheme } from './theme';

/** A tiny picture of the theme: its background, a card, and a row of calendar days. */
function Preview({ th }: { th: Theme }) {
  const W = 150;
  const H = 96;
  const bd = th.backdrop;
  const days: (keyof Theme['phase'])[] = ['period', 'period', 'follicular', 'fertile', 'ovulation', 'luteal'];
  const cardText = th.cardSurface?.text ?? th.text;
  return (
    <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={`pv-${th.id}`} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0" stopColor={bd?.colors[0] ?? th.bg} />
          <Stop offset="1" stopColor={bd?.colors[1] ?? th.bg} />
        </LinearGradient>
        {(bd?.blobs ?? []).map((b, i) => (
          <RadialGradient key={i} id={`pv-${th.id}-${i}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={b.color} stopOpacity={b.opacity} />
            <Stop offset="1" stopColor={b.color} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect width={W} height={H} fill={`url(#pv-${th.id})`} />
      {(bd?.blobs ?? []).map((b, i) => (
        <Ellipse key={i} cx={(b.x / 100) * W} cy={(b.y / 100) * H} rx={(b.r / 100) * W} ry={(b.r / 100) * H} fill={`url(#pv-${th.id}-${i})`} />
      ))}
      <Rect x={12} y={14} width={W - 24} height={34} rx={9} fill={th.card} stroke={th.border} strokeWidth={0.8} />
      <Rect x={20} y={23} width={46} height={6} rx={3} fill={cardText} opacity={0.75} />
      <Rect x={20} y={34} width={70} height={5} rx={2.5} fill={cardText} opacity={0.3} />
      <Rect x={W - 44} y={24} width={24} height={14} rx={7} fill={th.chipOn} />
      {days.map((p, i) => {
        const cx = 22 + i * 21;
        const cy = 70;
        if (th.calendarStyle === 'orbs') {
          const [a, b] = orbColors(`2026-01-1${i}`, p);
          return (
            <React.Fragment key={i}>
              <Circle cx={cx} cy={cy} r={8.5} fill={b} opacity={0.9} />
              <Circle cx={cx - 2} cy={cy - 2} r={6} fill={a} opacity={0.85} />
            </React.Fragment>
          );
        }
        const outline = th.calendarStyle === 'outline' || th.calendarStyle === 'soft' || th.calendarStyle === 'glass';
        return outline && p !== 'ovulation' ? (
          <Circle key={i} cx={cx} cy={cy} r={8} fill={th.phaseSoft[p]} stroke={th.phase[p]} strokeWidth={1.5} />
        ) : (
          <Circle key={i} cx={cx} cy={cy} r={8} fill={th.phase[p]} />
        );
      })}
    </Svg>
  );
}

/** Grid of themes; tapping one applies it right away. */
export function ThemePicker() {
  const t = useTheme();
  const current = useStore((s) => s.settings.theme);
  const update = useStore((s) => s.updateSettings);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {THEMES.map((th) => {
        const selected = th.id === current;
        return (
          <Pressable
            key={th.id}
            onPress={() => {
              tap();
              update({ theme: th.id as ThemeId });
            }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`Theme ${th.name}`}
            style={{ width: '48%', borderRadius: 16, overflow: 'hidden', borderWidth: 2, borderColor: selected ? t.accent : t.border, backgroundColor: t.cardAlt }}
          >
            <Preview th={th} />
            <View style={{ padding: 10, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ color: t.text, fontSize: 14, fontWeight: '700' }}>{th.name}</Text>
                {selected ? <Ionicons name="checkmark-circle" size={18} color={t.accent} /> : null}
              </View>
              <Text style={{ color: t.muted, fontSize: 11, lineHeight: 15 }} numberOfLines={2}>
                {THEME_DESCRIPTIONS[th.id]}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
