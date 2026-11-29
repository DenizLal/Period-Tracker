import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { GestureDetector, usePinchGesture } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ISODate, addDays, addMonths, formatDay, fromISO, monthTitle, startOfMonth, startOfWeek } from '../../lib/dates';
import { eventTimeLabel, useAgenda } from '../../state/useAgenda';
import { useCycle } from '../../state/useCycle';
import { useStore } from '../../state/store';
import { Legend, MonthGrid, WeekdayHeader } from '../../ui/CalendarParts';
import { Body, Button, Card, Row, tap } from '../../ui/components';
import { HelpButton, useHelp } from '../../ui/Help';
import { PHASE_LABEL, radius, useTheme } from '../../ui/theme';

type View_ = 'year' | 'month' | 'week' | 'day';
const ORDER: View_[] = ['year', 'month', 'week', 'day'];

export default function CalendarScreen() {
  const t = useTheme();
  const cycle = useCycle();
  const help = useHelp();
  const today = cycle.today;
  const [view, setView] = useState<View_>('month');
  const [selected, setSelected] = useState<ISODate>(today);
  const [month, setMonth] = useState<ISODate>(startOfMonth(today));
  const agenda = useAgenda(addMonths(month, -1), addDays(addMonths(month, 2), 7));
  const hideFertile = !useStore((s) => s.settings.modules.fertility);

  // Hide the fertile-window tint when fertility tracking is switched off.
  const info = (d: ISODate) => {
    const i = cycle.info(d);
    return hideFertile && (i.phase === 'fertile' || i.phase === 'ovulation') ? { ...i, phase: 'luteal' as const } : i;
  };

  // Pinch out to zoom in (year → month → week → day), pinch in to zoom out.
  const lastScale = useRef(1);
  const zoom = (dir: 1 | -1) => {
    setView((v) => ORDER[Math.max(0, Math.min(ORDER.length - 1, ORDER.indexOf(v) + dir))]);
    tap();
  };
  const pinch = usePinchGesture({
    runOnJS: true,
    disableReanimated: true,
    onUpdate: (e) => {
      lastScale.current = e.scale;
    },
    onDeactivate: () => {
      if (lastScale.current > 1.2) zoom(1);
      else if (lastScale.current < 0.83) zoom(-1);
      lastScale.current = 1;
    },
  });

  const select = (d: ISODate) => {
    setSelected(d);
    setMonth(startOfMonth(d));
  };
  const step = (dir: 1 | -1) => {
    if (view === 'year') setMonth(addMonths(month, 12 * dir));
    else if (view === 'month') setMonth(addMonths(month, dir));
    else select(addDays(selected, view === 'week' ? 7 * dir : dir));
  };

  const title =
    view === 'year' ? month.slice(0, 4) : view === 'month' ? monthTitle(month) : view === 'week' ? `Week of ${formatDay(startOfWeek(selected))}` : formatDay(selected, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      {/* Header */}
      <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: t.text, fontSize: 28, fontWeight: '700', flex: 1 }} numberOfLines={1}>
            {title}
          </Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Pressable onPress={() => step(-1)} hitSlop={8} style={{ padding: 6 }} accessibilityLabel="Previous">
              <Ionicons name="chevron-back" size={22} color={t.accent} />
            </Pressable>
            <Pressable onPress={() => { select(today); }} hitSlop={8} style={{ padding: 6 }}>
              <Text style={{ color: t.accent, fontWeight: '700', fontSize: 16 }}>Today</Text>
            </Pressable>
            <Pressable onPress={() => step(1)} hitSlop={8} style={{ padding: 6 }} accessibilityLabel="Next">
              <Ionicons name="chevron-forward" size={22} color={t.accent} />
            </Pressable>
          </View>
        </View>
        <View style={{ flexDirection: 'row', backgroundColor: t.cardAlt, borderRadius: radius.sm, padding: 3 }}>
          {ORDER.map((v) => (
            <Pressable key={v} onPress={() => setView(v)} style={{ flex: 1, paddingVertical: 7, borderRadius: 8, backgroundColor: view === v ? t.card : 'transparent', alignItems: 'center' }}>
              <Text style={{ color: view === v ? t.text : t.muted, fontWeight: '700', fontSize: 13, textTransform: 'capitalize' }}>{v}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <GestureDetector gesture={pinch}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }}>
          {view === 'year' ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 }}>
              {Array.from({ length: 12 }, (_, i) => `${month.slice(0, 4)}-${String(i + 1).padStart(2, '0')}-01`).map((m) => (
                <Pressable key={m} style={{ width: '31%' }} onPress={() => { setMonth(m); setView('month'); }}>
                  <Text style={{ color: m.slice(0, 7) === today.slice(0, 7) ? t.accent : t.text, fontWeight: '700', marginBottom: 4 }}>{formatDay(m, { month: 'short' })}</Text>
                  <MonthGrid month={m} info={info} today={today} size={16} />
                </Pressable>
              ))}
            </View>
          ) : null}

          {view === 'month' ? (
            <>
              <Card>
                <WeekdayHeader />
                <MonthGrid month={month} info={info} today={today} selected={selected} dotsFor={agenda.count} onSelect={setSelected} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Legend />
                  </View>
                  <HelpButton {...help.calendar} />
                </View>
              </Card>
              <DayDetail date={selected} info={info} agenda={agenda} />
            </>
          ) : null}

          {view === 'week' ? (
            <Card>
              {Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(selected), i)).map((d) => {
                const di = info(d);
                const items = agenda.byDate(d);
                return (
                  <Pressable key={d} onPress={() => { setSelected(d); setView('day'); }} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8 }}>
                    <View style={{ width: 4, borderRadius: 2, backgroundColor: t.phase[di.phase], opacity: di.predicted ? 0.5 : 1 }} />
                    <View style={{ width: 44 }}>
                      <Text style={{ color: d === today ? t.accent : t.muted, fontSize: 12, fontWeight: '700' }}>{formatDay(d, { weekday: 'short' })}</Text>
                      <Text style={{ color: d === today ? t.accent : t.text, fontSize: 20, fontWeight: '700' }}>{fromISO(d).getDate()}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 2, justifyContent: 'center' }}>
                      {PHASE_LABEL[di.phase] ? <Text style={{ color: t.muted, fontSize: 12 }}>{PHASE_LABEL[di.phase]}{di.predicted ? ' · predicted' : ''}</Text> : null}
                      {items.length === 0 ? <Text style={{ color: t.muted, fontSize: 14 }}>–</Text> : null}
                      {items.map((it) => (
                        <Text key={it.id} style={{ color: t.text, fontSize: 14 }} numberOfLines={1}>
                          {it.kind === 'event' ? `${eventTimeLabel(it)} · ${it.title}` : `💪 ${it.title}`}
                        </Text>
                      ))}
                    </View>
                  </Pressable>
                );
              })}
            </Card>
          ) : null}

          {view === 'day' ? <DayDetail date={selected} info={info} agenda={agenda} expanded /> : null}

          <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>Tip: pinch to zoom between year, month, week and day.</Text>
        </ScrollView>
      </GestureDetector>
    </SafeAreaView>
  );
}

function DayDetail({ date, info, agenda, expanded }: { date: ISODate; info: ReturnType<typeof useCycle>['info']; agenda: ReturnType<typeof useAgenda>; expanded?: boolean }) {
  const t = useTheme();
  const di = info(date);
  const log = useStore((s) => s.logs[date]);
  const removeEvent = useStore((s) => s.removeEvent);
  const items = agenda.byDate(date);
  const logged = log ? [log.flow && `Flow: ${log.flow}`, log.pain ? `Pain ${log.pain}/4` : null, log.energy && `Energy ${log.energy}/5`, ...(log.mood ?? []), ...(log.symptoms ?? [])].filter(Boolean) : [];

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.phase[di.phase] }} />
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', flex: 1 }}>
          {formatDay(date, { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>
      </View>
      {PHASE_LABEL[di.phase] ? (
        <Body muted>
          {di.cycleDay ? `Cycle day ${di.cycleDay} · ` : ''}
          {PHASE_LABEL[di.phase]}
          {di.predicted ? ' (predicted)' : ''}
        </Body>
      ) : null}
      {items.map((i) =>
        i.kind === 'event' ? (
          <Row
            key={i.id}
            icon={i.source === 'device' ? 'logo-apple' : 'time-outline'}
            iconColor={i.color ?? t.accent}
            title={i.title}
            subtitle={`${eventTimeLabel(i)}${i.source === 'device' ? ' · from your calendar' : ''}`}
            right={
              i.source === 'app' ? (
                <Pressable onPress={() => removeEvent(i.id)} hitSlop={8} accessibilityLabel="Delete event">
                  <Ionicons name="trash-outline" size={18} color={t.muted} />
                </Pressable>
              ) : undefined
            }
          />
        ) : (
          <Row key={i.id} icon="barbell-outline" iconColor={t.success} title={i.title} subtitle={i.workout.done ? 'Done ✓' : 'Planned'} />
        ),
      )}
      {logged.length ? <Body muted>Logged: {logged.join(' · ')}</Body> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button kind="soft" icon="add" label="Event" style={{ flex: 1 }} onPress={() => router.push(`/new-event?date=${date}`)} />
        <Button kind="soft" icon="create-outline" label={expanded ? 'Log day' : 'Log'} style={{ flex: 1 }} onPress={() => router.push(`/day/${date}`)} />
      </View>
    </Card>
  );
}
