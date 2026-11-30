import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import type { DayInfo } from '../lib/cycle';
import { ISODate, addMonths, formatDay, monthTitle, startOfMonth } from '../lib/dates';
import { useStore } from '../state/store';
import { Legend, MonthGrid, WeekdayHeader } from './CalendarParts';
import { Card } from './components';
import { HelpButton, useHelp } from './Help';
import { Pager } from './Pager';
import { PHASE_LABEL, useCardTheme } from './theme';

/**
 * A calendar with only your cycle on it (no plans): swipe sideways for other
 * months, tap a day to see its phase and log it.
 */
export function CycleCalendar({ today, info: rawInfo }: { today: ISODate; info: (d: ISODate) => DayInfo }) {
  const t = useCardTheme();
  const help = useHelp();
  const [month, setMonth] = useState(startOfMonth(today));
  const [selected, setSelected] = useState<ISODate>(today);
  const hideFertile = !useStore((s) => s.settings.modules.fertility);
  const log = useStore((s) => s.logs[selected]);

  const info = (d: ISODate): DayInfo => {
    const i = rawInfo(d);
    return hideFertile && (i.phase === 'fertile' || i.phase === 'ovulation') ? { ...i, phase: 'luteal' } : i;
  };
  const sel = info(selected);
  const flowText = log?.flow ? ` · ${log.flow} flow logged` : '';

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable onPress={() => setMonth(addMonths(month, -1))} hitSlop={10} accessibilityLabel="Previous month">
          <Ionicons name="chevron-back" size={18} color={t.muted} />
        </Pressable>
        <Text style={{ flex: 1, textAlign: 'center', color: t.text, fontSize: 17, fontWeight: '800' }}>{monthTitle(month)}</Text>
        <Pressable onPress={() => setMonth(addMonths(month, 1))} hitSlop={10} accessibilityLabel="Next month">
          <Ionicons name="chevron-forward" size={18} color={t.muted} />
        </Pressable>
      </View>
      <WeekdayHeader />
      <Pager render={(o) => <MonthGrid month={addMonths(month, o)} info={info} today={today} selected={selected} onSelect={setSelected} />} onChange={(dir) => setMonth(addMonths(month, dir))} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Legend />
        </View>
        <HelpButton {...help.calendar} />
      </View>

      <Pressable
        onPress={() => router.push(`/day/${selected}`)}
        accessibilityRole="button"
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.cardAlt, padding: 12, borderRadius: 14, opacity: pressed ? 0.8 : 1 })}
      >
        <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: sel.phase === 'none' ? t.muted : t.phase[sel.phase] }} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>{formatDay(selected, { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
          <Text style={{ color: t.muted, fontSize: 13 }}>
            {sel.phase === 'none' ? 'No cycle data for this day' : `${sel.cycleDay ? `Cycle day ${sel.cycleDay} · ` : ''}${PHASE_LABEL[sel.phase]}${sel.predicted ? ' (estimate)' : ''}`}
            {flowText}
          </Text>
        </View>
        <Text style={{ color: t.accent, fontWeight: '700', fontSize: 13 }}>{selected > today ? 'Open' : 'Log'}</Text>
        <Ionicons name="chevron-forward" size={16} color={t.accent} />
      </Pressable>
    </Card>
  );
}
