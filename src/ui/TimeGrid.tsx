import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { DayInfo } from '../lib/cycle';
import { ISODate, formatDay, fromISO } from '../lib/dates';
import { layoutDay } from '../lib/timeGrid';
import { workoutLabel } from '../lib/workoutTypes';
import type { AgendaItem } from '../state/useAgenda';
import { eventTimeLabel } from '../state/useAgenda';
import type { DayLog } from '../state/store';
import type { IconName } from './components';
import { formatTime } from './TimeField';
import { useTheme } from './theme';

const HOUR_H = 48;
const AXIS_W = 40;

/**
 * Apple-Calendar-style grid: one column per day, one row per hour. Timed
 * plans and workouts are blocks in their category color; all-day plans,
 * period days and check-ins sit in the row above the hours.
 */
export function TimeGrid({
  days,
  items,
  info,
  logs,
  today,
  showFertile,
  onPressItem,
  onPressSlot,
  onPressDay,
}: {
  days: ISODate[];
  items: AgendaItem[];
  info: (d: ISODate) => DayInfo;
  logs: Record<ISODate, DayLog>;
  today: ISODate;
  showFertile: boolean;
  onPressItem: (i: AgendaItem) => void;
  onPressSlot: (d: ISODate, hour: number) => void;
  onPressDay: (d: ISODate) => void;
}) {
  const t = useTheme();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const single = days.length === 1;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  useEffect(() => {
    // Start around 7:00, or an hour before now if today is visible.
    const startHour = days.includes(today) ? Math.max(0, Math.min(now.getHours() - 1, 16)) : 7;
    const id = setTimeout(() => scroll.current?.scrollTo({ y: startHour * HOUR_H, animated: false }), 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.join()]);

  const allDay = (d: ISODate) => {
    const out: { key: string; icon: IconName; color: string; label: string; faded?: boolean; onPress: () => void }[] = [];
    const di = info(d);
    if (di.phase === 'period') out.push({ key: 'p', icon: 'water', color: t.phase.period, label: di.predicted ? 'Period (expected)' : `Period day ${di.cycleDay}`, faded: di.predicted, onPress: () => onPressDay(d) });
    else if (showFertile && di.phase === 'ovulation') out.push({ key: 'o', icon: 'flower', color: t.phase.ovulation, label: 'Ovulation (est.)', faded: true, onPress: () => onPressDay(d) });
    const log = logs[d];
    const logged = [...(log?.mood ?? []), ...(log?.symptoms ?? [])];
    if (logged.length) out.push({ key: 'l', icon: 'happy', color: t.accent, label: logged.slice(0, 3).join(', '), onPress: () => onPressDay(d) });
    for (const i of items) {
      if (i.date === d && !i.time) out.push({ key: i.id, icon: i.icon as IconName, color: i.color, label: i.title, onPress: () => onPressItem(i) });
    }
    return out;
  };
  const allDayRows = Math.max(1, ...days.map((d) => allDay(d).length));
  const allDayHeight = single ? allDayRows * 26 + 8 : Math.min(allDayRows, 4) * 18 + 8;

  return (
    <View style={{ flex: 1 }}>
      {/* Day headers */}
      <View style={{ flexDirection: 'row', paddingLeft: AXIS_W, borderBottomWidth: 1, borderBottomColor: t.border }}>
        {days.map((d) => {
          const di = info(d);
          const isToday = d === today;
          const band = di.phase === 'period' ? t.phase.period : showFertile && (di.phase === 'fertile' || di.phase === 'ovulation') ? t.phase.fertile : 'transparent';
          return (
            <Pressable key={d} onPress={() => onPressDay(d)} style={{ flex: 1, alignItems: 'center', paddingBottom: 4 }}>
              <Text style={{ color: isToday ? t.accent : t.muted, fontSize: 11, fontWeight: '700' }}>{formatDay(d, { weekday: single ? 'long' : 'short' }).slice(0, single ? 20 : 2)}</Text>
              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: isToday ? t.todayBg : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: isToday ? t.todayText : t.text, fontSize: 16, fontWeight: '700' }}>{fromISO(d).getDate()}</Text>
              </View>
              <View style={{ height: 4, width: '80%', borderRadius: 2, backgroundColor: band, opacity: di.predicted ? 0.45 : 1, marginTop: 2 }} />
            </Pressable>
          );
        })}
      </View>

      {/* All-day row */}
      <View style={{ flexDirection: 'row', minHeight: allDayHeight, borderBottomWidth: 1, borderBottomColor: t.border }}>
        <View style={{ width: AXIS_W, justifyContent: 'center' }}>
          <Text style={{ color: t.muted, fontSize: 9, textAlign: 'center' }}>all-day</Text>
        </View>
        {days.map((d) => (
          <View key={d} style={{ flex: 1, padding: 2, gap: 2, alignItems: single ? 'stretch' : 'center', borderLeftWidth: 1, borderLeftColor: t.border }}>
            {allDay(d)
              .slice(0, single ? 99 : 4)
              .map((a) =>
                single ? (
                  <Pressable key={a.key} onPress={a.onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: a.color + '22' }}>
                    <Ionicons name={a.icon} size={14} color={a.color} style={{ opacity: a.faded ? 0.6 : 1 }} />
                    <Text style={{ color: t.text, fontSize: 13 }} numberOfLines={1}>
                      {a.label}
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable key={a.key} onPress={a.onPress} hitSlop={4} accessibilityLabel={a.label}>
                    <Ionicons name={a.icon} size={14} color={a.color} style={{ opacity: a.faded ? 0.6 : 1 }} />
                  </Pressable>
                ),
              )}
          </View>
        ))}
      </View>

      {/* Hours */}
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', height: 24 * HOUR_H }}>
          <View style={{ width: AXIS_W }}>
            {Array.from({ length: 24 }, (_, h) => (
              <Text key={h} style={{ position: 'absolute', top: h * HOUR_H - 6, right: 6, color: t.muted, fontSize: 10 }}>
                {h === 0 ? '' : formatTime(`${String(h).padStart(2, '0')}:00`).replace(':00', '')}
              </Text>
            ))}
          </View>
          {days.map((d) => (
            <View key={d} style={{ flex: 1, borderLeftWidth: 1, borderLeftColor: t.border }}>
              {/* empty hour slots: tap to add a plan */}
              {Array.from({ length: 24 }, (_, h) => (
                <Pressable key={h} onPress={() => onPressSlot(d, h)} accessibilityLabel={`Add a plan at ${h}:00`} style={{ height: HOUR_H, borderTopWidth: 1, borderTopColor: t.border + '99' }} />
              ))}
              {layoutDay(items.filter((i): i is AgendaItem & { time: string } => i.date === d && !!i.time)).map(({ item, startMin, endMin, col, cols }) => {
                const top = (startMin / 60) * HOUR_H;
                const height = ((endMin - startMin) / 60) * HOUR_H - 2;
                const done = item.kind === 'workout' && item.workout.done;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => onPressItem(item)}
                    accessibilityLabel={`${item.title}, ${eventTimeLabel(item)}`}
                    style={{
                      position: 'absolute',
                      top,
                      height,
                      left: `${(col / cols) * 100}%`,
                      width: `${100 / cols}%`,
                      padding: 1,
                    }}
                  >
                    <View style={{ flex: 1, borderRadius: 6, backgroundColor: item.color + (done ? '22' : '33'), borderLeftWidth: 3, borderLeftColor: item.color, paddingHorizontal: 3, paddingVertical: 2, overflow: 'hidden' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                        <Ionicons name={(done ? 'checkmark-circle' : item.icon) as IconName} size={single ? 14 : 11} color={item.color} />
                        {single || cols === 1 ? (
                          <Text style={{ flex: 1, color: t.text, fontSize: single ? 13 : 10, fontWeight: '600' }} numberOfLines={single ? 1 : 3}>
                            {/* Narrow week columns: just the workout type, e.g. "Strength". */}
                            {!single && item.kind === 'workout' ? workoutLabel(item.workout.type) : item.title}
                          </Text>
                        ) : null}
                      </View>
                      {single && height > 36 ? <Text style={{ color: t.muted, fontSize: 11 }}>{eventTimeLabel(item)}</Text> : null}
                    </View>
                  </Pressable>
                );
              })}
              {d === today ? <View pointerEvents="none" style={{ position: 'absolute', top: (nowMin / 60) * HOUR_H, left: 0, right: 0, height: 2, backgroundColor: t.accent }} /> : null}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
