import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from './Text';
import type { DayInfo } from '../lib/cycle';
import { ISODate, addDays, formatDay, fromISO } from '../lib/dates';
import { layoutDay } from '../lib/timeGrid';
import { workoutLabel } from '../lib/workoutTypes';
import type { AgendaItem } from '../state/useAgenda';
import { eventTimeLabel } from '../state/useAgenda';
import type { DayLog } from '../state/store';
import type { IconName } from './components';
import { formatTime } from './TimeField';
import { useTheme } from './theme';

const AXIS_W = 40;
const HEADER_H = 62;
/** Days loaded on each side of the anchor; the window re-centres as you scroll. */
const SPAN = 14;

type Props = {
  anchor: ISODate;
  mode: 'week' | 'day';
  items: AgendaItem[];
  info: (d: ISODate) => DayInfo;
  logs: Record<ISODate, DayLog>;
  today: ISODate;
  showFertile: boolean;
  showCycle: boolean;
  hourHeight: number;
  onPressItem: (i: AgendaItem) => void;
  onPressSlot: (d: ISODate, hour: number) => void;
  onPressDay: (d: ISODate) => void;
  onVisibleChange?: (firstVisible: ISODate) => void;
};

/**
 * Apple-Calendar-style grid. Days are columns you scroll through sideways
 * (about 3 per screen in week view, one in day view); hours are rows you
 * scroll up and down. Plans outside the visible hours get a small
 * "earlier / later" marker.
 */
export function TimeGrid({ anchor, mode, items, info, logs, today, showFertile, showCycle, hourHeight: HH, onPressItem, onPressSlot, onPressDay, onVisibleChange }: Props) {
  const t = useTheme();
  // Grid lines: a soft grey/white that is visible on every background (card borders can be white).
  const line = t.dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.09)';
  const hScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const vScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const axisScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [windowAnchor, setWindowAnchor] = useState(anchor);
  // Scroll positions live in refs so scrolling doesn't redraw the whole grid;
  // only the small "earlier / later" markers update when they change.
  const scrollX = useRef(0);
  const scrollY = useRef(0);
  const [marks, setMarks] = useState({ above: 0, aboveY: 0, below: 0, belowY: 0 });
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const single = mode === 'day';
  const colW = size.w ? (single ? size.w - AXIS_W : Math.floor((size.w - AXIS_W) / 3.3)) : 0;
  const days = useMemo(() => Array.from({ length: SPAN * 2 + 1 }, (_, i) => addDays(windowAnchor, i - SPAN)), [windowAnchor]);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  // All-day row: period/ovulation, check-ins and plans without a time.
  const allDay = (d: ISODate) => {
    const out: { key: string; icon: IconName; color: string; label: string; faded?: boolean; onPress: () => void }[] = [];
    const di = info(d);
    if (showCycle && di.phase === 'period') out.push({ key: 'p', icon: 'water', color: t.phase.period, label: di.predicted ? 'Period?' : `Period day ${di.cycleDay}`, faded: di.predicted, onPress: () => onPressDay(d) });
    else if (showCycle && showFertile && di.phase === 'ovulation') out.push({ key: 'o', icon: 'flower', color: t.phase.ovulation, label: 'Ovulation', faded: true, onPress: () => onPressDay(d) });
    const log = logs[d];
    const logged = [...(log?.mood ?? []), ...(log?.symptoms ?? [])];
    if (logged.length) out.push({ key: 'l', icon: 'happy', color: t.accent, label: logged.slice(0, 2).join(', '), onPress: () => onPressDay(d) });
    for (const i of items) if (i.date === d && !i.time) out.push({ key: i.id, icon: i.icon as IconName, color: i.color, label: i.title, onPress: () => onPressItem(i) });
    return out;
  };
  const allDayRows = Math.min(3, Math.max(1, ...days.map((d) => allDay(d).length)));
  const allDayH = allDayRows * 22 + 6;
  const gridH = Math.max(0, size.h - HEADER_H - allDayH);

  // Start at the anchor day, and near "now" (or 7:00).
  useEffect(() => {
    if (!colW) return;
    hScroll.current?.scrollTo({ x: SPAN * colW, animated: false });
  }, [colW, windowAnchor]);
  useEffect(() => {
    if (!gridH) return;
    const y = (days.slice(SPAN, SPAN + 4).includes(today) ? Math.max(0, Math.min(now.getHours() - 1, 16)) : 7) * HH;
    const id = setTimeout(() => {
      scrollY.current = y;
      vScroll.current?.scrollTo({ y, animated: false });
      axisScroll.current?.scrollTo({ y, animated: false });
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridH > 0, mode]);

  const settleX = (x: number) => {
    if (!colW) return;
    const idx = Math.round(x / colW);
    const first = days[Math.max(0, Math.min(days.length - 1, idx))];
    onVisibleChange?.(first);
    // Near the edge of the loaded days: re-centre the window on the visible day.
    if (idx < 8 || idx > days.length - 12) setWindowAnchor(first);
  };
  const onHScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    scrollX.current = x;
    updateMarks();
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => settleX(x), Platform.OS === 'web' ? 160 : 260);
  };
  const onVScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    axisScroll.current?.scrollTo({ y, animated: false });
    scrollY.current = y;
    updateMarks();
  };

  // Plans in the visible columns that are above or below the visible hours.
  const top = (i: AgendaItem) => (parseInt(i.time!.slice(0, 2), 10) * 60 + parseInt(i.time!.slice(3, 5), 10)) * (HH / 60);
  function updateMarks() {
    if (!colW) return;
    const from = Math.floor(scrollX.current / colW);
    const to = Math.ceil((scrollX.current + size.w - AXIS_W) / colW);
    const visibleDays = new Set(days.slice(from, to));
    const timed = items.filter((i) => i.time && visibleDays.has(i.date));
    const above = timed.filter((i) => top(i) + HH / 2 < scrollY.current).map(top);
    const below = timed.filter((i) => top(i) > scrollY.current + gridH - 12).map(top);
    const next = { above: above.length, aboveY: above.length ? Math.min(...above) : 0, below: below.length, belowY: below.length ? Math.min(...below) : 0 };
    setMarks((m) => (m.above === next.above && m.below === next.below && m.aboveY === next.aboveY && m.belowY === next.belowY ? m : next));
  }
  useEffect(updateMarks);
  const jump = (y: number) => vScroll.current?.scrollTo({ y: Math.max(0, y - 20), animated: true });

  // Zooming the hours keeps the middle of the screen in place.
  const prevHH = useRef(HH);
  useLayoutEffect(() => {
    const old = prevHH.current;
    prevHH.current = HH;
    if (old === HH || !gridH) return;
    const mid = scrollY.current + gridH / 2;
    const y = Math.max(0, (mid * HH) / old - gridH / 2);
    scrollY.current = y;
    vScroll.current?.scrollTo({ y, animated: false });
    axisScroll.current?.scrollTo({ y, animated: false });
  }, [HH, gridH]);

  const column = (d: ISODate) => {
    const blocks = layoutDay(items.filter((i): i is AgendaItem & { time: string } => i.date === d && !!i.time));
    return (
      <Pressable
        key={d}
        // Tap an empty spot to plan something at that hour.
        onPress={(e) => onPressSlot(d, Math.min(23, Math.floor(e.nativeEvent.locationY / HH)))}
        accessibilityLabel={`Add a plan on ${formatDay(d, { weekday: 'long', day: 'numeric', month: 'long' })}`}
        style={{ width: colW, height: 24 * HH, borderLeftWidth: 1, borderLeftColor: line }}
      >
        {blocks.map(({ item, startMin, endMin, col, cols }) => {
          const y = (startMin / 60) * HH;
          const h = ((endMin - startMin) / 60) * HH - 2;
          const done = item.kind === 'workout' && item.workout.done;
          const w = (colW - 2) / cols;
          return (
            <Pressable
              key={item.id}
              onPress={() => onPressItem(item)}
              accessibilityLabel={`${item.title}, ${eventTimeLabel(item)}`}
              style={{ position: 'absolute', top: y, height: h, left: 1 + col * w, width: w, padding: 1 }}
            >
              <View style={{ flex: 1, borderRadius: 6, backgroundColor: item.color + (done ? '26' : '3A'), borderLeftWidth: 3, borderLeftColor: item.color, paddingHorizontal: 4, paddingVertical: 2, overflow: 'hidden' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Ionicons name={(done ? 'checkmark-circle' : item.icon) as IconName} size={12} color={item.color} />
                  <Text style={{ flex: 1, color: t.text, fontSize: 12, fontWeight: '600' }} numberOfLines={h > 40 ? 2 : 1}>
                    {item.kind === 'workout' && !single ? workoutLabel(item.workout.type) : item.title}
                  </Text>
                </View>
                {h > 34 ? <Text style={{ color: t.muted, fontSize: 10 }} numberOfLines={1}>{eventTimeLabel(item)}</Text> : null}
              </View>
            </Pressable>
          );
        })}
        {d === today ? <View pointerEvents="none" style={{ position: 'absolute', top: (nowMin / 60) * HH, left: 0, right: 0, height: 2, backgroundColor: t.accent }} /> : null}
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {colW ? (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {/* Hour labels stay on the left while days scroll sideways */}
          <View style={{ width: AXIS_W }}>
            <View style={{ height: HEADER_H }} />
            <View style={{ height: allDayH, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: line }}>
              <Text style={{ color: t.muted, fontSize: 9, textAlign: 'center' }}>all-day</Text>
            </View>
            <ScrollView ref={axisScroll} scrollEnabled={false} showsVerticalScrollIndicator={false} style={{ height: gridH }}>
              <View style={{ height: 24 * HH + 40 }}>
                {Array.from({ length: 24 }, (_, h) => (
                  <Text key={h} style={{ position: 'absolute', top: h * HH - 6, right: 6, color: t.muted, fontSize: 10 }}>
                    {h === 0 ? '' : formatTime(`${String(h).padStart(2, '0')}:00`).replace(':00', '')}
                  </Text>
                ))}
              </View>
            </ScrollView>
          </View>

          <ScrollView
            ref={hScroll}
            horizontal
            snapToInterval={colW}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: SPAN * colW, y: 0 }}
            onScroll={onHScroll}
            scrollEventThrottle={32}
          >
            <View>
              {/* Day headers */}
              <View style={{ flexDirection: 'row', height: HEADER_H, borderBottomWidth: 1, borderBottomColor: line }}>
                {days.map((d) => {
                  const di = info(d);
                  const isToday = d === today;
                  const band = !showCycle ? 'transparent' : di.phase === 'period' ? t.phase.period : showFertile && (di.phase === 'fertile' || di.phase === 'ovulation') ? t.phase.fertile : 'transparent';
                  return (
                    <Pressable key={d} onPress={() => onPressDay(d)} style={{ width: colW, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={formatDay(d, { weekday: 'long', day: 'numeric', month: 'long' })}>
                      <Text style={{ color: isToday ? t.accent : t.muted, fontSize: 11, fontWeight: '700' }}>{formatDay(d, { weekday: single ? 'long' : 'short' })}</Text>
                      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: isToday ? t.todayBg : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: isToday ? t.todayText : t.text, fontSize: 17, fontWeight: '700' }}>{fromISO(d).getDate()}</Text>
                      </View>
                      <View style={{ height: 4, width: '70%', borderRadius: 2, backgroundColor: band, opacity: di.predicted ? 0.45 : 1, marginTop: 2 }} />
                    </Pressable>
                  );
                })}
              </View>

              {/* All-day row */}
              <View style={{ flexDirection: 'row', height: allDayH, borderBottomWidth: 1, borderBottomColor: line }}>
                {days.map((d) => (
                  <View key={d} style={{ width: colW, padding: 3, gap: 2, borderLeftWidth: 1, borderLeftColor: line }}>
                    {allDay(d)
                      .slice(0, 3)
                      .map((a) => (
                        <Pressable key={a.key} onPress={a.onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 5, height: 18, borderRadius: 5, backgroundColor: a.color + '26' }} accessibilityLabel={a.label}>
                          <Ionicons name={a.icon} size={11} color={a.color} style={{ opacity: a.faded ? 0.6 : 1 }} />
                          <Text style={{ flex: 1, color: t.text, fontSize: 10 }} numberOfLines={1}>
                            {a.label}
                          </Text>
                        </Pressable>
                      ))}
                  </View>
                ))}
              </View>

              {/* Hours */}
              <ScrollView ref={vScroll} style={{ height: gridH }} onScroll={onVScroll} scrollEventThrottle={32} showsVerticalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', paddingBottom: 40 }}>
                  {/* Hour lines, drawn once across all days (cheaper than per column, so zooming stays smooth) */}
                  {Array.from({ length: 24 }, (_, h) => (
                    <View key={h} pointerEvents="none" style={{ position: 'absolute', top: h * HH, left: 0, right: 0, borderTopWidth: 1, borderTopColor: line }} />
                  ))}
                  {days.map(column)}
                </View>
              </ScrollView>
            </View>
          </ScrollView>

          {/* Markers for plans outside the visible hours */}
          {marks.above ? (
            <Pressable onPress={() => jump(marks.aboveY)} style={[marker(t.text), { top: HEADER_H + allDayH + 6 }]} accessibilityLabel="Show earlier plans">
              <Ionicons name="arrow-up" size={13} color={t.bg} />
              <Text style={{ color: t.bg, fontSize: 12, fontWeight: '700' }}>{marks.above} earlier</Text>
            </Pressable>
          ) : null}
          {marks.below ? (
            <Pressable onPress={() => jump(marks.belowY)} style={[marker(t.text), { bottom: 10 }]} accessibilityLabel="Show later plans">
              <Ionicons name="arrow-down" size={13} color={t.bg} />
              <Text style={{ color: t.bg, fontSize: 12, fontWeight: '700' }}>{marks.below} later</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const marker = (bg: string) =>
  ({
    position: 'absolute',
    alignSelf: 'center',
    left: '50%',
    marginLeft: -48,
    width: 96,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: bg,
    opacity: 0.92,
  }) as const;
