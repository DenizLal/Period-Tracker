import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { DayInfo, Prediction } from '../lib/cycle';
import { ISODate, addDays, formatDay, formatRange, fromISO } from '../lib/dates';
import { AgendaItem, eventTimeLabel } from '../state/useAgenda';
import { Card, Divider, IconName } from './components';
import { HelpButton, useHelp } from './Help';
import { useCardTheme } from './theme';

type Line = { key: string; icon: IconName; color: string; title: string; sub: string; faded?: boolean; onPress?: () => void };

export function dayLabel(d: ISODate, today: ISODate): string {
  if (d === today) return 'Today';
  if (d === addDays(today, 1)) return 'Tomorrow';
  if (d === addDays(today, -1)) return 'Yesterday';
  return formatDay(d, { weekday: 'short', day: 'numeric', month: 'short' });
}

/**
 * Next 7 days at a glance: under each day, icons for plans, workouts and
 * period/fertile days. Tapping opens everything grouped by category.
 */
export function WeekCard({
  today,
  items,
  info,
  next,
  showFertile,
  showWorkouts,
}: {
  today: ISODate;
  items: AgendaItem[];
  info: (d: ISODate) => DayInfo;
  next?: Prediction;
  showFertile: boolean;
  showWorkouts: boolean;
}) {
  const t = useCardTheme();
  const help = useHelp();
  const [open, setOpen] = useState(false);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const end = days[6];

  const iconsFor = (d: ISODate) => {
    const out: { icon: IconName; color: string; faded?: boolean }[] = [];
    // One icon per category (in its color), then workouts.
    const seen = new Set<string>();
    for (const i of items) {
      const key = i.kind === 'workout' ? 'barbell' : i.icon;
      if (i.date !== d || seen.has(key) || (i.kind === 'workout' && !showWorkouts)) continue;
      seen.add(key);
      out.push({ icon: key as IconName, color: i.color });
    }
    out.splice(3);
    const di = info(d);
    if (di.phase === 'period') out.push({ icon: 'water', color: t.phase.period, faded: di.predicted });
    else if (showFertile && (di.phase === 'fertile' || di.phase === 'ovulation')) out.push({ icon: 'flower', color: t.phase.fertile, faded: true });
    return out;
  };

  // ----- grouped lists for the opened view -----
  const plans: Line[] = items
    .filter((i): i is Extract<AgendaItem, { kind: 'event' }> => i.kind === 'event' && i.date >= today && i.date <= end)
    .map((i) => ({ key: i.id, icon: i.icon as IconName, color: i.color, title: i.title, sub: `${dayLabel(i.date, today)} · ${eventTimeLabel(i)}${i.categoryName ? ` · ${i.categoryName}` : ''}`, onPress: () => router.push(`/day/${i.date}`) }));

  const workouts: Line[] = showWorkouts
    ? items
        .filter((i): i is Extract<AgendaItem, { kind: 'workout' }> => i.kind === 'workout' && (i.workout.done ? i.date >= addDays(today, -6) && i.date <= today : i.date >= today && i.date <= end))
        .map((i) => ({
          key: i.id,
          icon: i.workout.done ? 'checkmark-circle' : (i.icon as IconName),
          color: t.success,
          title: i.title,
          sub: `${dayLabel(i.date, today)}${i.time ? ` · ${eventTimeLabel(i)}` : ''} · ${i.workout.done ? 'Done' : 'Planned'}`,
          faded: i.workout.done,
          onPress: () => router.push('/workout'),
        }))
    : [];

  const cycle: Line[] = [];
  const ti = info(today);
  if (ti.phase === 'period' && !ti.predicted) cycle.push({ key: 'on', icon: 'water', color: t.phase.period, title: `Period · day ${ti.cycleDay}`, sub: 'Today' });
  if (next && next.earliest <= end && next.likely >= today) {
    cycle.push({ key: 'next', icon: 'water-outline', color: t.phase.period, title: 'Period expected', sub: formatRange(next.earliest, next.latest), faded: true });
  }
  if (showFertile) {
    const fertileStart = days.find((d) => info(d).phase === 'fertile' && (d === today || info(addDays(d, -1)).phase !== 'fertile'));
    const ov = days.find((d) => info(d).phase === 'ovulation');
    if (fertileStart) cycle.push({ key: 'fertile', icon: 'flower-outline', color: t.phase.fertile, title: fertileStart === today ? 'Fertile window (estimate)' : 'Fertile window starts (estimate)', sub: dayLabel(fertileStart, today), faded: true });
    if (ov) cycle.push({ key: 'ov', icon: 'ellipse', color: t.phase.ovulation, title: 'Ovulation (estimate)', sub: dayLabel(ov, today), faded: true });
  }

  const section = (title: string, icon: IconName, color: string, lines: Line[], empty: string) => (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name={icon} size={16} color={color} />
        <Text style={{ color: t.text, fontSize: 15, fontWeight: '800' }}>{title}</Text>
      </View>
      {lines.length === 0 ? <Text style={{ color: t.muted, fontSize: 14, paddingLeft: 24 }}>{empty}</Text> : null}
      {lines.map((l) => (
        <Pressable key={l.key} onPress={l.onPress} disabled={!l.onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 24 }}>
          <Ionicons name={l.icon} size={16} color={l.color} style={{ opacity: l.faded ? 0.6 : 1 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
              {l.title}
            </Text>
            <Text style={{ color: t.muted, fontSize: 13 }}>{l.sub}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );

  return (
    <Card tint={t.phase.fertile}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: '800' }}>Next 7 days</Text>
        <HelpButton {...help.week} />
        <Pressable onPress={() => setOpen(!open)} hitSlop={10} accessibilityLabel={open ? 'Show less' : 'Show everything'}>
          <Ionicons name={open ? 'chevron-up-circle' : 'chevron-down-circle'} size={26} color={t.accent} />
        </Pressable>
      </View>

      <Pressable onPress={() => setOpen(!open)} style={{ flexDirection: 'row' }} accessibilityLabel="Next 7 days">
        {days.map((d) => {
          const icons = iconsFor(d);
          const isToday = d === today;
          return (
            <View key={d} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Text style={{ color: isToday ? t.accent : t.muted, fontSize: 11, fontWeight: '700' }}>{formatDay(d, { weekday: 'short' }).slice(0, 2)}</Text>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? t.todayBg : 'transparent' }}>
                <Text style={{ color: isToday ? t.todayText : t.text, fontSize: 16, fontWeight: isToday ? '800' : '600' }}>{fromISO(d).getDate()}</Text>
              </View>
              <View style={{ gap: 2, alignItems: 'center', minHeight: 14 }}>
                {icons.map((ic) => (
                  <Ionicons key={ic.icon} name={ic.icon} size={13} color={ic.color} style={{ opacity: ic.faded ? 0.55 : 1 }} />
                ))}
              </View>
            </View>
          );
        })}
      </Pressable>

      {open ? (
        <View style={{ gap: 14 }}>
          <Divider />
          {section('Plans', 'calendar', t.accent, plans, 'Nothing planned.')}
          {showWorkouts ? section('Workouts', 'barbell', t.success, workouts, 'No workouts planned or done this week.') : null}
          {section('Cycle', 'water', t.phase.period, cycle, 'Nothing special expected.')}
        </View>
      ) : null}
    </Card>
  );
}
