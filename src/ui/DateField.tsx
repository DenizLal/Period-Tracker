import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import { ISODate, addMonths, formatNumeric, fromISO, monthGrid, monthTitle, startOfMonth, today } from '../lib/dates';
import { tap } from './components';
import { Pager } from './Pager';
import { radius, useTheme } from './theme';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * Date input that opens a calendar instead of asking people to type a date.
 * Shows the date in the user's format (06.11.2026 or 11/06/2026).
 */
export function DateField({
  label,
  value,
  onChange,
  min,
  max,
  placeholder = 'Choose a date',
  startOpen = false,
}: {
  label?: string;
  value?: ISODate;
  onChange: (d: ISODate) => void;
  min?: ISODate;
  max?: ISODate;
  placeholder?: string;
  startOpen?: boolean;
}) {
  const t = useTheme();
  const [open, setOpen] = useState(startOpen);

  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>{label}</Text> : null}
      <Pressable
        onPress={() => {
          tap();
          setOpen(!open);
        }}
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.card, borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: open ? t.accent : t.border }}
      >
        <Ionicons name="calendar-outline" size={20} color={t.accent} />
        <Text style={{ flex: 1, color: value ? t.text : t.muted, fontSize: 16, fontWeight: value ? '600' : '400' }}>{value ? formatNumeric(value) : placeholder}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={t.muted} />
      </Pressable>
      {open ? (
        <CalendarPicker
          value={value}
          min={min}
          max={max}
          onPick={(d) => {
            onChange(d);
            setOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

export function CalendarPicker({ value, onPick, min, max }: { value?: ISODate; onPick: (d: ISODate) => void; min?: ISODate; max?: ISODate }) {
  const t = useTheme();
  const t0 = today();
  const [month, setMonth] = useState(startOfMonth(value ?? (max && max < t0 ? max : t0)));
  const canGo = (m: ISODate) => (!min || m >= startOfMonth(min)) && (!max || m <= max);
  const go = (dir: -1 | 1) => {
    const next = addMonths(month, dir);
    if (canGo(next)) setMonth(next);
  };

  const grid = (mo: ISODate) => {
    const m = mo.slice(0, 7);
    const days = monthGrid(mo);
    const weeks = Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7)).filter((wk) => wk.some((d) => d.slice(0, 7) === m));
    return weeks.map((wk, i) => (
      <View key={i} style={{ flexDirection: 'row' }}>
        {wk.map((d) => {
          const inMonth = d.slice(0, 7) === m;
          const disabled = (min && d < min) || (max && d > max);
          const selected = d === value;
          const isToday = d === t0;
          return (
            <Pressable
              key={d}
              disabled={!!disabled || !inMonth}
              onPress={() => {
                tap();
                onPick(d);
              }}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 2 }}
              accessibilityLabel={inMonth ? formatNumeric(d) : undefined}
              accessibilityState={{ selected, disabled: !!disabled }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? t.accent : 'transparent', borderWidth: isToday && !selected ? 1.5 : 0, borderColor: t.accent }}>
                <Text style={{ color: selected ? t.onAccent : isToday ? t.accent : t.text, fontSize: 16, fontWeight: selected || isToday ? '700' : '500', opacity: !inMonth ? 0 : disabled ? 0.25 : 1 }}>{fromISO(d).getDate()}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    ));
  };

  return (
    <View style={{ backgroundColor: t.card, borderRadius: radius.lg, padding: 12, gap: 6, borderWidth: 1, borderColor: t.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <Pressable onPress={() => go(-1)} hitSlop={10} style={{ padding: 6, opacity: canGo(addMonths(month, -1)) ? 1 : 0.3 }} accessibilityLabel="Previous month">
          <Ionicons name="chevron-back" size={22} color={t.accent} />
        </Pressable>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>{monthTitle(month)}</Text>
        <Pressable onPress={() => go(1)} hitSlop={10} style={{ padding: 6, opacity: canGo(addMonths(month, 1)) ? 1 : 0.3 }} accessibilityLabel="Next month">
          <Ionicons name="chevron-forward" size={22} color={t.accent} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {WEEKDAYS.map((d, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', color: t.muted, fontSize: 12, fontWeight: '700' }}>
            {d}
          </Text>
        ))}
      </View>
      {/* Swipe left/right to change the month */}
      <Pager render={(o) => grid(addMonths(month, o))} onChange={go} />
      <Text style={{ color: t.muted, fontSize: 11, textAlign: 'center' }}>Swipe to change the month</Text>
    </View>
  );
}
