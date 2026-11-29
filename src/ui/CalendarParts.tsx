import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { DayInfo } from '../lib/cycle';
import { ISODate, addDays, fromISO, monthGrid, startOfWeek } from '../lib/dates';
import { useTheme } from './theme';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function WeekdayHeader() {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row' }}>
      {WEEKDAYS.map((d, i) => (
        <Text key={i} style={{ flex: 1, textAlign: 'center', color: t.muted, fontSize: 12, fontWeight: '700' }}>
          {d}
        </Text>
      ))}
    </View>
  );
}

/**
 * One day cell. Logged period days are filled; predicted days are outlined
 * with a dashed border; fertile days get a soft tint; dots mark events and workouts.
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
  const isPeriod = info.phase === 'period';
  const fertile = info.phase === 'fertile' || info.phase === 'ovulation';
  const filled = isPeriod && !info.predicted;
  const bg = filled ? t.phase.period : fertile ? t.phaseSoft.fertile : 'transparent';
  const borderColor = selected ? t.text : isPeriod && info.predicted ? t.phase.period : 'transparent';
  const color = filled ? '#fff' : isToday ? t.accent : t.text;

  return (
    <Pressable onPress={onPress} style={{ flex: 1, alignItems: 'center', paddingVertical: 3, opacity: dimmed ? 0.35 : 1 }} accessibilityLabel={fromISO(date).toDateString()}>
      <View
        style={{
          width: size - 6,
          height: size - 6,
          borderRadius: (size - 6) / 2,
          backgroundColor: bg,
          borderWidth: selected || (isPeriod && info.predicted) ? 1.5 : 0,
          borderStyle: isPeriod && info.predicted && !selected ? 'dashed' : 'solid',
          borderColor,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color, fontSize: size > 40 ? 16 : 13, fontWeight: isToday || filled ? '800' : '500' }}>{fromISO(date).getDate()}</Text>
        {info.phase === 'ovulation' ? <View style={{ position: 'absolute', top: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: t.phase.ovulation }} /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 2, height: 5, marginTop: 2 }}>
        {Array.from({ length: Math.min(dots, 3) }, (_, i) => (
          <View key={i} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.muted }} />
        ))}
      </View>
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
            {fromISO(d).toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2)}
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
  const item = (el: React.ReactNode, label: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {el}
      <Text style={{ color: t.muted, fontSize: 12 }}>{label}</Text>
    </View>
  );
  const dot = (style: object) => <View style={[{ width: 12, height: 12, borderRadius: 6 }, style]} />;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {item(dot({ backgroundColor: t.phase.period }), 'Period')}
      {item(dot({ borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.phase.period }), 'Predicted')}
      {item(dot({ backgroundColor: t.phaseSoft.fertile }), 'Fertile (est.)')}
      {item(dot({ backgroundColor: t.phase.ovulation, width: 6, height: 6 }), 'Ovulation (est.)')}
    </View>
  );
}
