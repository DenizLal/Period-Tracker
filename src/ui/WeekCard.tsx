import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import type { DayInfo, Prediction } from '../lib/cycle';
import { ISODate, addDays, diffDays, formatDay, fromISO } from '../lib/dates';
import { AgendaItem, eventTimeLabel } from '../state/useAgenda';
import { Card, Divider, IconName } from './components';
import { HelpButton, useHelp } from './Help';
import { GuideMark } from './GuideMark';
import { Pager } from './Pager';
import { tr } from '../i18n';
import { useCardTheme } from './theme';

type Line = { key: string; icon: IconName; color: string; title: string; sub: string; faded?: boolean; onPress?: () => void };

export function dayLabel(d: ISODate, today: ISODate): string {
  if (d === today) return 'Today';
  if (d === addDays(today, 1)) return 'Tomorrow';
  if (d === addDays(today, -1)) return 'Yesterday';
  return formatDay(d, { weekday: 'short', day: 'numeric', month: 'short' });
}

/**
 * Seven days at a glance: under each day, icons for plans, workouts and
 * period/fertile days. Tap a day to see just that day's plans.
 */
export function WeekCard({
  start,
  focus,
  today,
  items,
  info,
  showFertile,
  showWorkouts,
}: {
  /** First day shown (usually today). */
  start: ISODate;
  /** Day to open on (e.g. the day you swiped to on Today): its week is shown and its plans listed. */
  focus?: ISODate;
  today: ISODate;
  items: AgendaItem[];
  info: (d: ISODate) => DayInfo;
  next?: Prediction;
  showFertile: boolean;
  showWorkouts: boolean;
}) {
  const t = useCardTheme();
  const help = useHelp();
  const [sel, setSel] = useState<ISODate | null>(focus && focus !== start ? focus : null);
  // Swipe sideways week by week; 0 = the 7 days from `start`.
  const [shift, setShift] = useState(focus ? Math.floor(diffDays(start, focus) / 7) : 0);
  const daysOf = (o: number) => Array.from({ length: 7 }, (_, i) => addDays(start, 7 * (shift + o) + i));
  const days = daysOf(0);
  const picked = sel && days.includes(sel) ? sel : null;
  const title =
    shift === 0
      ? start === today
        ? 'Next 7 days'
        : `7 days from ${formatDay(start, { day: 'numeric', month: 'short' })}`
      : `${formatDay(days[0], { day: 'numeric', month: 'short' })} – ${formatDay(days[6], { day: 'numeric', month: 'short' })}`;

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

  // ----- the picked day's list -----
  const lines: Line[] = [];
  if (picked) {
    for (const i of items) {
      if (i.date !== picked || (i.kind === 'workout' && !showWorkouts)) continue;
      if (i.kind === 'event') {
        lines.push({ key: i.id, icon: i.icon as IconName, color: i.color, title: i.title, sub: `${eventTimeLabel(i)}${i.categoryName ? ` · ${i.categoryName}` : ''}`, onPress: () => router.push(`/day/${i.date}`) });
      } else {
        lines.push({
          key: i.id,
          icon: i.workout.done ? 'checkmark-circle' : (i.icon as IconName),
          color: t.success,
          title: i.title,
          sub: `${i.time ? `${eventTimeLabel(i)} · ` : ''}${i.workout.done ? 'Done' : 'Planned'}`,
          faded: i.workout.done,
          onPress: () => router.push('/workout'),
        });
      }
    }
  }
  const cycleNote = (() => {
    if (!picked) return null;
    const di = info(picked);
    const est = di.predicted ? ' (expected)' : '';
    if (di.phase === 'period') return { icon: 'water' as IconName, color: t.phase.period, text: [tr('Period'), est ? ` ${tr('(expected)')}` : '', di.cycleDay ? ` · ${tr('cycle day {0}').replace('{0}', String(di.cycleDay))}` : ''].join('') };
    if (showFertile && di.phase === 'ovulation') return { icon: 'ellipse' as IconName, color: t.phase.ovulation, text: 'Ovulation (estimate)' };
    if (showFertile && di.phase === 'fertile') return { icon: 'flower' as IconName, color: t.phase.fertile, text: 'Fertile window (estimate)' };
    return di.cycleDay ? { icon: 'ellipse-outline' as IconName, color: t.muted, text: `Cycle day ${di.cycleDay}` } : null;
  })();

  return (
    <Card tint={t.phase.fertile}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
          {title}
        </Text>
        {shift !== 0 ? (
          <Pressable onPress={() => setShift(0)} hitSlop={8} accessibilityRole="button" style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: t.cardAlt }}>
            <Text style={{ color: t.accent, fontWeight: '700', fontSize: 13 }}>{start === today ? 'This week' : 'Back'}</Text>
          </Pressable>
        ) : null}
        <View><GuideMark step={5} /><HelpButton {...help.week} /></View>
      </View>

      <Pager
        onChange={(dir) => setShift((x) => x + dir)}
        render={(o) => {
          const ds = daysOf(o);
          return (
            <View style={{ flexDirection: 'row' }}>
              {ds.map((d) => {
                const icons = iconsFor(d);
                const isToday = d === today;
                const on = d === picked;
                return (
                  <Pressable
                    key={d}
                    onPress={() => setSel(on ? null : d)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${formatDay(d, { weekday: 'long', day: 'numeric', month: 'long' })}, show plans`}
                    style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 4, borderRadius: 14, backgroundColor: on ? t.cardAlt : 'transparent', opacity: pressed ? 0.7 : 1 })}
                  >
                    <Text style={{ color: isToday || on ? t.accent : t.muted, fontSize: 11, fontWeight: '700' }}>{formatDay(d, { weekday: 'short' }).slice(0, 2)}</Text>
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: isToday ? t.todayBg : 'transparent',
                        borderWidth: on ? 2 : 0,
                        borderColor: t.accent,
                      }}
                    >
                      <Text style={{ color: isToday ? t.todayText : t.text, fontSize: 16, fontWeight: isToday || on ? '800' : '600' }}>{fromISO(d).getDate()}</Text>
                    </View>
                    <View style={{ gap: 2, alignItems: 'center', minHeight: 14 }}>
                      {icons.map((ic) => (
                        <Ionicons key={ic.icon} name={ic.icon} size={13} color={ic.color} style={{ opacity: ic.faded ? 0.55 : 1 }} />
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          );
        }}
      />
      {picked ? (
        <View style={{ gap: 10 }}>
          <Divider />
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: t.text, fontSize: 15, fontWeight: '800' }}>{dayLabel(picked, today)}</Text>
            <Pressable onPress={() => router.push(`/new-event?date=${picked}`)} hitSlop={8} accessibilityLabel={`Add a plan on ${formatDay(picked, { day: 'numeric', month: 'long' })}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="add-circle" size={20} color={t.accent} />
              <Text style={{ color: t.accent, fontWeight: '700', fontSize: 13 }}>Add</Text>
            </Pressable>
          </View>
          {cycleNote ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name={cycleNote.icon} size={16} color={cycleNote.color} />
              <Text style={{ color: t.muted, fontSize: 14 }}>{cycleNote.text}</Text>
            </View>
          ) : null}
          {lines.length === 0 ? <Text style={{ color: t.muted, fontSize: 14 }}>Nothing planned.</Text> : null}
          {lines.map((l) => (
            <Pressable key={l.key} onPress={l.onPress} disabled={!l.onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name={l.icon} size={16} color={l.color} style={{ opacity: l.faded ? 0.6 : 1 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
                  {l.title}
                </Text>
                <Text style={{ color: t.muted, fontSize: 13 }}>{l.sub}</Text>
              </View>
              {l.onPress ? <Ionicons name="chevron-forward" size={14} color={t.muted} /> : null}
            </Pressable>
          ))}
        </View>
      ) : (
        <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>Tap a day to see its plans · swipe for other weeks</Text>
      )}
    </Card>
  );
}
