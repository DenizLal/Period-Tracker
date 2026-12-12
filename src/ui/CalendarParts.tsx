import React from 'react';
import { Pressable, View } from 'react-native';
import { Text, useLang } from './Text';
import type { DayInfo } from '../lib/cycle';
import { ISODate, addDays, formatDay, fromISO, monthGrid, startOfWeek } from '../lib/dates';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import { orbColors } from '../lib/orbColors';
import { Theme, useTheme } from './theme';


export function WeekdayHeader() {
  const t = useTheme();
  useLang();
  // Monday-first initials in the app language (30 Nov 2026 is a Monday).
  const days = Array.from({ length: 7 }, (_, i) => formatDay(addDays('2026-11-30', i), { weekday: 'narrow' }));
  return (
    <View style={{ flexDirection: 'row' }}>
      {days.map((d, i) => (
        <Text key={i} style={{ flex: 1, textAlign: 'center', color: t.muted, fontSize: 12, fontWeight: '700' }}>
          {d}
        </Text>
      ))}
    </View>
  );
}

type Look = { bg: string; border?: string; dashed?: boolean; borderWidth?: number; text: string; bold?: boolean; orb?: [string, string, string]; orbOpacity?: number };

/** How a day looks in the current theme's calendar style. */
function dayLook(t: Theme, date: ISODate, info: DayInfo, isToday: boolean): Look {
  const isPeriod = info.phase === 'period';
  const logged = isPeriod && !info.predicted;
  const pred = isPeriod && info.predicted;
  const fertile = info.phase === 'fertile';
  const ov = info.phase === 'ovulation';
  const today = { bg: t.todayBg, text: t.todayText, bold: true };
  switch (t.calendarStyle) {
    case 'outline':
      if (isToday) return today;
      if (logged) return { bg: 'transparent', border: t.phase.period, borderWidth: 1.5, text: t.text };
      if (pred) return { bg: 'transparent', border: t.phase.period, borderWidth: 1.5, dashed: true, text: t.text };
      if (ov) return { bg: t.phase.ovulation, text: '#FFFFFF', bold: true };
      if (fertile) return { bg: 'transparent', border: t.phase.fertile, borderWidth: 1.5, text: t.text };
      return { bg: 'transparent', text: t.text };
    case 'soft':
      if (isToday) return today;
      if (logged) return { bg: t.phaseSoft.period, border: t.phase.period, borderWidth: 1.5, text: t.text };
      if (pred) return { bg: 'transparent', border: t.phase.period, borderWidth: 1.5, dashed: true, text: t.text };
      if (ov) return { bg: t.phaseSoft.fertile, border: t.phase.ovulation, borderWidth: 2, text: t.text };
      if (fertile) return { bg: t.phaseSoft.fertile, text: t.text };
      return { bg: 'transparent', text: t.text };
    case 'glass':
      if (isToday) return today;
      if (logged) return { bg: t.phase.period + '66', border: '#FFDEC8', borderWidth: 1, text: '#FFF4EC' };
      if (pred) return { bg: t.phase.period + '14', border: t.phase.period, borderWidth: 1.5, dashed: true, text: t.text };
      if (ov) return { bg: t.phase.ovulation + 'C0', border: t.phase.fertile, borderWidth: 1, text: '#FFFFFF', bold: true };
      if (fertile) return { bg: t.phase.fertile + '40', border: t.phase.fertile + 'B0', borderWidth: 1, text: t.text };
      return { bg: 'rgba(255,243,234,.06)', border: 'rgba(255,255,255,.14)', borderWidth: 1, text: t.text };
    case 'orbs':
      if (pred) return { bg: '#FFFFFF', border: t.phase.period, borderWidth: 1.5, dashed: true, text: t.phase.period };
      return {
        bg: 'transparent',
        orb: orbColors(date, info.phase),
        orbOpacity: info.predicted ? 0.5 : 0.92,
        text: '#FFFFFF',
        bold: true,
        border: isToday ? t.text : ov ? '#FFFFFF' : undefined,
        borderWidth: isToday || ov ? 2.5 : 0,
      };
    default: {
      const filled = logged;
      return {
        bg: filled ? t.phase.period : fertile || ov ? t.phaseSoft.fertile : 'transparent',
        border: pred ? t.phase.period : undefined,
        borderWidth: pred ? 1.5 : 0,
        dashed: pred,
        text: filled ? '#fff' : isToday ? t.accent : t.text,
        bold: isToday || filled,
      };
    }
  }
}

/** A flat, translucent colour orb: soft colour fields blending into each other (Aura Orbs theme). */
export function Orb({ size, colors, opacity = 0.92, id }: { size: number; colors: [string, string, string]; opacity?: number; id: string }) {
  const [a, b, c] = colors;
  const r = size / 2;
  return (
    <Svg width={size} height={size} style={{ position: 'absolute' }} opacity={opacity}>
      <Defs>
        <LinearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={a} stopOpacity={0.75} />
          <Stop offset="1" stopColor={b} stopOpacity={0.75} />
        </LinearGradient>
        <RadialGradient id={`${id}a`} cx="22%" cy="28%" r="64%">
          <Stop offset="0" stopColor={a} stopOpacity={0.85} />
          <Stop offset="1" stopColor={a} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`${id}c`} cx="80%" cy="78%" r="68%">
          <Stop offset="0" stopColor={c} stopOpacity={0.8} />
          <Stop offset="1" stopColor={c} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={r} cy={r} r={r} fill={`url(#${id}l)`} />
      <Circle cx={r} cy={r} r={r} fill={`url(#${id}a)`} />
      <Circle cx={r} cy={r} r={r} fill={`url(#${id}c)`} />
    </Svg>
  );
}

/**
 * One day cell, styled by the theme: filled, outlined, soft, glass bubbles
 * or colour orbs. Predicted period days are always dashed. Dots below mark
 * plans and workouts.
 */
export function DayCell({
  date,
  info,
  selected,
  isToday,
  dimmed,
  dots = 0,
  size = 44,
  onPress,
}: {
  date: ISODate;
  info: DayInfo;
  selected?: boolean;
  isToday?: boolean;
  dimmed?: boolean;
  dots?: number;
  size?: number;
  onPress?: () => void;
}) {
  const t = useTheme();
  const look = dayLook(t, date, info, !!isToday);
  const d = size - 6;
  const small = size < 24;
  // Tiny year-view cells: a plain dot of the main orb colour is enough.
  const orbBg = look.orb && small ? look.orb[0] : undefined;
  const border = selected ? t.text : look.border;
  const bw = selected ? 1.5 : look.borderWidth ?? 0;

  if (small) {
    // Year view: plain numbers (circles would cut them off), coloured by phase.
    const c = info.phase === 'period' || info.phase === 'fertile' || info.phase === 'ovulation' ? (look.orb ? look.orb[0] : t.phase[info.phase]) : t.text;
    return (
      <View style={{ flex: 1, alignItems: 'center', paddingVertical: 1, opacity: dimmed ? 0 : 1 }}>
        <Text style={{ color: isToday ? t.accent : c, fontSize: 9, opacity: info.phase === 'period' && info.predicted ? 0.6 : 1, fontWeight: isToday || info.phase === 'period' ? '800' : '500', textDecorationLine: isToday ? 'underline' : 'none' }}>{fromISO(date).getDate()}</Text>
      </View>
    );
  }

  return (
    <Pressable onPress={onPress} style={{ flex: 1, alignItems: 'center', paddingVertical: small ? 1 : 3, opacity: dimmed ? 0.35 : 1 }} accessibilityLabel={fromISO(date).toDateString() + (info.phase === 'period' && info.predicted ? ' · Predicted period · unconfirmed' : '')}>
      <View
        style={{
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: orbBg ?? look.bg,
          borderWidth: bw,
          borderStyle: look.dashed ? 'dashed' : 'solid',
          borderColor: border ?? 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {look.orb && !small ? <Orb size={d} colors={look.orb} opacity={look.orbOpacity} id={`o${date.replace(/-/g, '')}${size}`} /> : null}
        <Text style={{ color: look.text, fontSize: size > 40 ? 16 : small ? 9 : 13, fontWeight: look.bold ? '800' : '500' }}>{fromISO(date).getDate()}</Text>
        {info.phase === 'ovulation' && t.calendarStyle === 'filled' ? <View style={{ position: 'absolute', top: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: t.phase.ovulation }} /> : null}
      </View>
      {small ? null : (
        <View style={{ flexDirection: 'row', gap: 2, height: 5, marginTop: 2 }}>
          {Array.from({ length: Math.min(dots, 3) }, (_, i) => (
            <View key={i} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.muted }} />
          ))}
        </View>
      )}
    </Pressable>
  );
}

export function MonthGrid({
  month,
  info,
  today,
  selected,
  dotsFor,
  onSelect,
  size,
}: {
  month: ISODate;
  info: (d: ISODate) => DayInfo;
  today: ISODate;
  selected?: ISODate;
  dotsFor?: (d: ISODate) => number;
  onSelect?: (d: ISODate) => void;
  size?: number;
}) {
  const days = monthGrid(month);
  const m = month.slice(0, 7);
  const weeks = Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7)).filter((wk) => wk.some((d) => d.slice(0, 7) === m));
  return (
    <View style={{ gap: 2 }}>
      {weeks.map((wk, i) => (
        <View key={i} style={{ flexDirection: 'row' }}>
          {wk.map((d) => (
            <DayCell
              key={d}
              date={d}
              info={info(d)}
              isToday={d === today}
              selected={d === selected}
              dimmed={d.slice(0, 7) !== m}
              dots={dotsFor?.(d)}
              size={size}
              onPress={() => onSelect?.(d)}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export function WeekStrip({ anchor, info, today, selected, dotsFor, onSelect }: { anchor: ISODate; info: (d: ISODate) => DayInfo; today: ISODate; selected?: ISODate; dotsFor?: (d: ISODate) => number; onSelect?: (d: ISODate) => void }) {
  const t = useTheme();
  const start = startOfWeek(anchor);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return (
    <View style={{ flexDirection: 'row' }}>
      {days.map((d) => (
        <View key={d} style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ color: d === today ? t.accent : t.muted, fontSize: 11, fontWeight: '700', marginBottom: 2 }}>
            {formatDay(d, { weekday: 'short' }).slice(0, 2)}
          </Text>
          <DayCell date={d} info={info(d)} isToday={d === today} selected={d === selected} dots={dotsFor?.(d)} onPress={() => onSelect?.(d)} />
        </View>
      ))}
    </View>
  );
}

/** Small legend explaining the calendar markings. */
export function Legend() {
  const t = useTheme();
  // Samples drawn with the same rules as the calendar, so the legend always matches the theme.
  const samples: [DayInfo, string][] = [
    [{ phase: 'period', predicted: false, cycleDay: 2 }, 'Period'],
    [{ phase: 'period', predicted: true, cycleDay: 1 }, 'Predicted'],
    [{ phase: 'fertile', predicted: true, cycleDay: 12 }, 'Fertile (est.)'],
    [{ phase: 'ovulation', predicted: true, cycleDay: 14 }, 'Ovulation (est.)'],
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {samples.map(([info, label], i) => {
        const look = dayLook(t, `2026-01-0${i + 1}`, { ...info, predicted: t.calendarStyle === 'orbs' && info.phase !== 'period' ? false : info.predicted }, false);
        return (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 14, height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: look.orb ? look.orb[0] : look.bg, borderWidth: Math.min(look.borderWidth ?? 0, 1.5), borderStyle: look.dashed ? 'dashed' : 'solid', borderColor: look.border ?? 'transparent' }}>
              {info.phase === 'ovulation' && t.calendarStyle === 'filled' ? <View style={{ margin: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: t.phase.ovulation }} /> : null}
            </View>
            <Text style={{ color: t.muted, fontSize: 12 }}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}
