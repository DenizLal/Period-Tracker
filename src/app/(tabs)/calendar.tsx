import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { GestureDetector, usePinchGesture } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ISODate, addDays, addMonths, formatDay, monthTitle, startOfMonth, startOfWeek } from '../../lib/dates';
import { AgendaItem, eventTimeLabel, useAgenda } from '../../state/useAgenda';
import { useCycle } from '../../state/useCycle';
import { useStore } from '../../state/store';
import { Legend, MonthGrid, WeekdayHeader } from '../../ui/CalendarParts';
import { Backdrop, Body, Button, Card, IconName, Row, headFont, tap } from '../../ui/components';
import { TimeGrid } from '../../ui/TimeGrid';
import { HelpButton, useHelp } from '../../ui/Help';
import { PHASE_LABEL, radius, useCardTheme, useTheme } from '../../ui/theme';

type View_ = 'year' | 'month' | 'week' | 'day';
const ORDER: View_[] = ['year', 'month', 'week', 'day'];

export default function CalendarScreen() {
  const t = useTheme();
  const cycle = useCycle();
  const ct = useCardTheme();
  const help = useHelp();
  const today = cycle.today;
  const [view, setView] = useState<View_>('month');
  const [selected, setSelected] = useState<ISODate>(today);
  const [month, setMonth] = useState<ISODate>(startOfMonth(today));
  const agenda = useAgenda(addMonths(month, -1), addDays(addMonths(month, 2), 7));
  const hideFertile = !useStore((s) => s.settings.modules.fertility);
  const logs = useStore((s) => s.logs);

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
      <Backdrop />
      {/* Header */}
      <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[{ color: t.text, fontSize: t.font.month ? 34 : 28, flex: 1, textTransform: t.font.monthLower && view === 'month' ? 'lowercase' : 'none' }, headFont(t, 'month')]} numberOfLines={1}>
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
              <Text style={{ color: view === v ? ct.text : t.muted, fontWeight: '700', fontSize: 13, textTransform: 'capitalize' }}>{v}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <GestureDetector gesture={pinch}>
        {view === 'week' || view === 'day' ? (
          <View style={{ flex: 1, paddingTop: 10 }}>
            <TimeGrid
              days={view === 'day' ? [selected] : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(selected), i))}
              items={agenda.items}
              info={info}
              logs={logs}
              today={today}
              showFertile={!hideFertile}
              onPressItem={openItem}
              onPressSlot={(d, h) => router.push(`/new-event?date=${d}&time=${String(h).padStart(2, '0')}:00`)}
              onPressDay={(d) => {
                if (view === 'week') {
                  setSelected(d);
                  setView('day');
                } else router.push(`/day/${d}`);
              }}
            />
          </View>
        ) : (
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
            ) : (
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
                <DayDetail date={selected} info={info} agenda={agenda} onPressItem={openItem} />
              </>
            )}
            <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>Tip: pinch to zoom between year, month, week and day.</Text>
          </ScrollView>
        )}
      </GestureDetector>
    </SafeAreaView>
  );
}

/** Opens a plan or workout for editing. Phone-calendar events are edited in the Calendar app. */
function openItem(i: AgendaItem) {
  if (i.kind === 'workout') router.push(`/new-workout?id=${i.id}`);
  else if (i.source === 'app') router.push(`/new-event?id=${i.id}`);
  else Alert.alert(i.title, `${eventTimeLabel(i)}\nThis event is from your phone calendar. Edit it in the Calendar app.`);
}

function DayDetail({ date, info, agenda, onPressItem }: { date: ISODate; info: ReturnType<typeof useCycle>['info']; agenda: ReturnType<typeof useAgenda>; onPressItem: (i: AgendaItem) => void }) {
  const t = useCardTheme();
  const di = info(date);
  const log = useStore((s) => s.logs[date]);
  const meals = useStore((s) => s.meals);
  const items = agenda.byDate(date);
  const kcal = meals.filter((m) => m.date === date).reduce((a, m) => a + (m.kcal ?? 0), 0);
  const logged = log
    ? [log.flow && `Bleeding: ${log.flow}`, log.pain ? `Pain ${log.pain}/4` : null, log.energy && `Energy ${log.energy}/5`, ...(log.mood ?? []), ...(log.symptoms ?? [])].filter(Boolean)
    : [];

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: t.phase[di.phase] }} />
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', flex: 1 }}>{formatDay(date, { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
      </View>
      {PHASE_LABEL[di.phase] ? (
        <Body muted>
          {di.cycleDay ? `Cycle day ${di.cycleDay} · ` : ''}
          {PHASE_LABEL[di.phase]}
          {di.predicted ? ' (predicted)' : ''}
        </Body>
      ) : null}
      {items.length === 0 ? <Body muted>Nothing planned.</Body> : null}
      {items.map((i) => (
        <Row
          key={i.id}
          icon={(i.kind === 'workout' && i.workout.done ? 'checkmark-circle' : i.icon) as IconName}
          iconColor={i.color}
          title={i.title}
          subtitle={[eventTimeLabel(i), i.kind === 'event' ? i.categoryName ?? (i.source === 'device' ? 'Phone calendar' : undefined) : i.workout.done ? 'Done' : 'Planned'].filter(Boolean).join(' · ')}
          onPress={() => onPressItem(i)}
          right={<Ionicons name="chevron-forward" size={16} color={t.muted} />}
        />
      ))}
      {logged.length ? <Row icon="happy-outline" iconColor={t.accent} title="Logged" subtitle={logged.join(' · ')} onPress={() => router.push(`/day/${date}`)} /> : null}
      {kcal ? <Row icon="restaurant-outline" iconColor={t.warning} title={`${kcal} kcal eaten`} onPress={() => router.push('/food')} /> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button kind="soft" icon="add" label="Plan" style={{ flex: 1 }} onPress={() => router.push(`/new-event?date=${date}`)} />
        <Button kind="soft" icon="create-outline" label="Log day" style={{ flex: 1 }} onPress={() => router.push(`/day/${date}`)} />
      </View>
    </Card>
  );
}
