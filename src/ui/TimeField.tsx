import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform, Pressable, Text, View, useColorScheme } from 'react-native';
import { getDateOrder } from '../lib/dates';
import { IconButton, tap } from './components';
import { radius, useTheme } from './theme';

const toDate = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
};
const toHHMM = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Shows "18:30" (Europe) or "6:30 PM" (US). */
export function formatTime(hhmm: string): string {
  if (getDateOrder() !== 'mdy') return hhmm;
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * Time input with a scroll wheel. On iPhone it's the native wheel shown
 * inline; on Android the system clock dialog; in the web preview, steppers.
 */
export function TimeField({
  label,
  value,
  onChange,
  placeholder = 'Choose a time',
  onClear,
  defaultValue,
}: {
  label?: string;
  value?: string;
  onChange: (hhmm: string) => void;
  placeholder?: string;
  /** Shows a remove button for optional times. */
  onClear?: () => void;
  /** Time the wheel starts at when there's no value yet. */
  defaultValue?: string;
}) {
  const t = useTheme();
  const scheme = useColorScheme();
  const [open, setOpen] = useState(false);
  const is24 = getDateOrder() !== 'mdy';
  const current = value ?? defaultValue ?? '12:00';

  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>{label}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          onPress={() => {
            tap();
            if (!value) onChange(current);
            setOpen(!open);
          }}
          accessibilityRole="button"
          accessibilityLabel={label ?? placeholder}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.card, borderRadius: radius.md, padding: 14, borderWidth: 1, borderColor: open ? t.accent : t.border }}
        >
          <Ionicons name="time-outline" size={20} color={t.accent} />
          <Text style={{ flex: 1, color: value ? t.text : t.muted, fontSize: 16, fontWeight: value ? '600' : '400' }}>{value ? formatTime(value) : placeholder}</Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={t.muted} />
        </Pressable>
        {onClear && value ? <IconButton icon="close" label={`Remove ${label ?? 'time'}`} onPress={() => { setOpen(false); onClear(); }} /> : null}
      </View>

      {open && Platform.OS === 'ios' ? (
        <View style={{ backgroundColor: t.card, borderRadius: radius.lg, borderWidth: 1, borderColor: t.border, overflow: 'hidden' }}>
          <DateTimePicker
            value={toDate(current)}
            mode="time"
            display="spinner"
            minuteInterval={5}
            locale={is24 ? 'en-GB' : 'en-US'}
            themeVariant={scheme === 'dark' ? 'dark' : 'light'}
            textColor={t.text}
            onValueChange={(_, d) => onChange(toHHMM(d))}
          />
          <Pressable onPress={() => setOpen(false)} style={{ padding: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: t.border }}>
            <Text style={{ color: t.accent, fontWeight: '700', fontSize: 16 }}>Done</Text>
          </Pressable>
        </View>
      ) : null}

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={toDate(current)}
          mode="time"
          is24Hour={is24}
          onValueChange={(_, d) => {
            onChange(toHHMM(d));
            setOpen(false);
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}

      {open && Platform.OS === 'web' ? <StepperFallback value={current} onChange={onChange} /> : null}
    </View>
  );
}

function StepperFallback({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTheme();
  const [h, m] = value.split(':').map(Number);
  const set = (nh: number, nm: number) => onChange(`${String((nh + 24) % 24).padStart(2, '0')}:${String((nm + 60) % 60).padStart(2, '0')}`);
  const col = (v: number, up: () => void, down: () => void, label: string) => (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <IconButton icon="chevron-up" label={`${label} up`} onPress={up} />
      <Text style={{ color: t.text, fontSize: 28, fontWeight: '700', width: 56, textAlign: 'center' }}>{String(v).padStart(2, '0')}</Text>
      <IconButton icon="chevron-down" label={`${label} down`} onPress={down} />
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16, backgroundColor: t.card, borderRadius: radius.lg, padding: 12, borderWidth: 1, borderColor: t.border }}>
      {col(h, () => set(h + 1, m), () => set(h - 1, m), 'Hour')}
      <Text style={{ color: t.text, fontSize: 28, fontWeight: '700' }}>:</Text>
      {col(m, () => set(h, m + 5 - (m % 5)), () => set(h, m - (m % 5 || 5)), 'Minute')}
    </View>
  );
}
