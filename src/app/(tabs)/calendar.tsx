import { GuideMark } from '../../ui/GuideMark';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { alert } from '../../ui/alert';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../ui/Text';
import { GestureDetector, usePinchGesture } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DayInfo } from '../../lib/cycle';
import { ISODate, addDays, addMonths, formatDay, monthTitle, startOfMonth } from '../../lib/dates';
import { AgendaItem, eventTimeLabel, useAgenda } from '../../state/useAgenda';
import { useCycle } from '../../state/useCycle';
import { useStore } from '../../state/store';
import { useUi } from '../../state/ui';
import { Legend, MonthGrid, WeekdayHeader } from '../../ui/CalendarParts';
import { Backdrop, Body, Button, Card, IconButton, IconName, Row, headFont, tap } from '../../ui/components';
import { HelpButton, useHelp } from '../../ui/Help';
import { Pager } from '../../ui/Pager';
import { TimeGrid } from '../../ui/TimeGrid';
import { PHASE_LABEL, radius, useCardTheme, useTheme } from '../../ui/theme';

type View_ = 'year' | 'month' | 'week' | 'day';
const ORDER: View_[] = ['year', 'month', 'week', 'day'];
const MIN_HOUR = 24;
const MAX_HOUR = 132;

export default function CalendarScreen() {
  const t = useTheme();
  const cycle = useCycle();
  const ct = useCardTheme();
  const help = useHelp();
  const today = cycle.today;
  const [view, setView] = useState<View_>('month');
  const [selected, setSelected] = useState<ISODate>(today);
  const [month, setMonth] = useState<ISODate>(startOfMonth(today));
  // First day visible in the week/day grid (for the title), and a key to re-centre it.
  const [gridDay, setGridDay] = useState<ISODate>(today);
  const [gridKey, setGridKey] = useState(0);
  const [hourH, setHourH] = useState(48);
  const male = useStore(state => state.settings.male);
  const showCycle = useStore((s) => !male && (s.settings.calendarShowCycle ?? true));
  const hideFertile = !useStore((s) => s.settings.modules.fertility);
  const logs = useStore((s) => s.logs);
  // During the tour the guide sits at the bottom; lift the + button above it.
  const guideOn = useStore((s) => s.guide.active);

  const goTo = (d: ISODate, v?: View_) => {
    setSelected(d);
    setMonth(startOfMonth(d));
    setGridDay(d);
    setGridKey((k) => k + 1);
    if (v) setView(v);
  };

  // Calendar tab tapped again: back to the month view of today.
  useEffect(
    () =>
      useUi.subscribe((s, prev) => {
        if (s.calendarReset === prev.calendarReset) return;
        setView('month');
        setSelected(today);
        setMonth(startOfMonth(today));
        setGridDay(today);
      }),
    [today],
  );

  const base = view === 'week' || view === 'day' ? gridDay : month;
  const agenda = useAgenda(addDays(base, -40), addDays(base, 70));

  // Cycle colours can be switched off here; fertile days hide when fertility tracking is off.
  const info = (d: ISODate): DayInfo => {
    if (!showCycle) return { phase: 'none', predicted: false };
    const i = cycle.calendarInfo(d);
    return hideFertile && (i.phase === 'fertile' || i.phase === 'ovulation') ? { ...i, phase: 'luteal' } : i;
  };

  // Pinch: in year/month it switches views; in week/day it zooms the hours.
  const pinchBase = useRef(48);
  const lastScale = useRef(1);
  const zoomingHours = view === 'week' || view === 'day';
  // While pinching between views the page follows your fingers, then the new view fades in.
  const [scale] = useState(() => new Animated.Value(1));
  const [fade] = useState(() => new Animated.Value(1));
  const native = Platform.OS !== 'web';
  const animateIn = (dir: 1 | -1) => {
    scale.setValue(dir > 0 ? 0.92 : 1.08);
    fade.setValue(0.15);
    Animated.parallel([
      Animated.timing(scale, { toValue: 1, duration: 230, useNativeDriver: native }),
      Animated.timing(fade, { toValue: 1, duration: 230, useNativeDriver: native }),
    ]).start();
  };
  const changeView = (v: View_) => {
    if (v === view) return;
    setView(v);
    animateIn(ORDER.indexOf(v) > ORDER.indexOf(view) ? 1 : -1);
  };
  // Hour zoom: at most one redraw per frame.
  const pendingHour = useRef<number | null>(null);
  const flushHour = () => {
    if (pendingHour.current !== null) setHourH(pendingHour.current);
    pendingHour.current = null;
  };
  const pinch = usePinchGesture({
    runOnJS: true,
    disableReanimated: true,
    onActivate: () => {
      pinchBase.current = hourH;
    },
    onUpdate: (e) => {
      lastScale.current = e.scale;
      if (zoomingHours) {
        const next = Math.round(Math.max(MIN_HOUR, Math.min(MAX_HOUR, pinchBase.current * e.scale)) / 2) * 2;
        if (pendingHour.current === null) requestAnimationFrame(flushHour);
        pendingHour.current = next;
      } else {
        scale.setValue(Math.max(0.88, Math.min(1.12, 1 + (e.scale - 1) * 0.45)));
      }
    },
    onDeactivate: () => {
      if (!zoomingHours) {
        const i = ORDER.indexOf(view);
        if (lastScale.current > 1.15 && i < ORDER.length - 1) changeView(ORDER[i + 1]);
        else if (lastScale.current < 0.87 && i > 0) changeView(ORDER[i - 1]);
        else Animated.spring(scale, { toValue: 1, useNativeDriver: native, speed: 20, bounciness: 4 }).start();
        tap();
      }
      lastScale.current = 1;
    },
  });

  // "November" in the current year, "November 2027" otherwise, so the title fits next to the buttons.
  const monthName = (d: ISODate) => (d.slice(0, 4) === today.slice(0, 4) ? formatDay(d, { month: 'long' }) : monthTitle(d));
  const title =
    view === 'year'
      ? month.slice(0, 4)
      : view === 'month'
        ? monthName(month)
        : view === 'week'
          ? monthName(gridDay)
          : formatDay(gridDay, { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <Backdrop />
      {/* Header */}
      <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <Text style={[{ color: t.text, fontSize: t.font.month ? 32 : 26, flex: 1, textTransform: t.font.monthLower && view !== 'day' ? 'lowercase' : 'none' }, headFont(t, 'month')]} numberOfLines={1} adjustsFontSizeToFit>
            {title}
          </Text>
          {view === 'year' ? (
            <>
              <Pressable onPress={() => setMonth(addMonths(month, -12))} hitSlop={8} style={{ padding: 6 }} accessibilityLabel="Previous year">
                <Ionicons name="chevron-back" size={22} color={t.accent} />
              </Pressable>
              <Pressable onPress={() => setMonth(addMonths(month, 12))} hitSlop={8} style={{ padding: 6 }} accessibilityLabel="Next year">
                <Ionicons name="chevron-forward" size={22} color={t.accent} />
              </Pressable>
            </>
          ) : null}
          <Pressable onPress={() => goTo(today)} hitSlop={8} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: t.cardAlt }}>
            <Text style={{ color: t.accent, fontWeight: '700', fontSize: 14 }}>Today</Text>
          </Pressable>
          {!male && (
          <Pressable
            onPress={() => useStore.getState().updateSettings({ calendarShowCycle: !showCycle })}
            accessibilityLabel={showCycle ? 'Hide cycle in calendar' : 'Show cycle in calendar'}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: showCycle ? t.phase.period : t.cardAlt }}
          >
            <Ionicons name={showCycle ? 'water' : 'water-outline'} size={14} color={showCycle ? '#fff' : t.muted} />
            <Text style={{ color: showCycle ? '#fff' : t.muted, fontWeight: '700', fontSize: 12 }}>Cycle {showCycle ? 'on' : 'off'}</Text>
          </Pressable>)}
        </View>
        <View style={{ flexDirection: 'row', backgroundColor: t.cardAlt, borderRadius: radius.sm, padding: 3 }}>
          {ORDER.map((v) => (
            <Pressable
              key={v}
              onPress={() => {
                if (v === view) return;
                if (v === 'week' || v === 'day') {
                  goTo(view === 'month' ? selected : gridDay, v);
                  animateIn(ORDER.indexOf(v) > ORDER.indexOf(view) ? 1 : -1);
                } else changeView(v);
              }}
              style={{ flex: 1, paddingVertical: 7, borderRadius: 8, backgroundColor: view === v ? t.card : 'transparent', alignItems: 'center' }}
            >
              {v === 'week' && <GuideMark step={8} />}
              <Text style={{ color: view === v ? ct.text : t.muted, fontWeight: '700', fontSize: 13, textTransform: 'capitalize' }}>{v}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <GestureDetector gesture={pinch}>
        <Animated.View style={{ flex: 1, opacity: fade, transform: [{ scale }] }}>
        {view === 'week' || view === 'day' ? (
          <View style={{ flex: 1, paddingTop: 8 }}>
            <TimeGrid
              key={`${view}-${gridKey}`}
              anchor={gridDay}
              mode={view}
              items={agenda.items}
              info={info}
              logs={logs}
              today={today}
              showFertile={!hideFertile}
              showCycle={showCycle}
              hourHeight={hourH}
              onVisibleChange={setGridDay}
              onPressItem={openItem}
              onPressSlot={(d, h) => router.push(`/new-event?date=${d}&time=${String(h).padStart(2, '0')}:00`)}
              onPressDay={(d) => (view === 'week' ? goTo(d, 'day') : router.push(`/day/${d}`))}
            />
            {/* Zoom the hours (pinch works too) */}
            <View style={{ position: 'absolute', left: 8, bottom: 14, flexDirection: 'row', gap: 6 }}>
              <IconButton icon="remove" label="Hours closer together" onPress={() => setHourH((h) => Math.max(MIN_HOUR, h - 16))} />
              <IconButton icon="add" label="Hours further apart" onPress={() => setHourH((h) => Math.min(MAX_HOUR, h + 16))} />
            </View>
          </View>
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 96 }}>
            {view === 'year' ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 }}>
                {Array.from({ length: 12 }, (_, i) => `${month.slice(0, 4)}-${String(i + 1).padStart(2, '0')}-01`).map((m) => (
                  <Pressable key={m} style={{ width: '31%' }} onPress={() => { setMonth(m); changeView('month'); }}>
                    <Text style={{ color: m.slice(0, 7) === today.slice(0, 7) ? t.accent : t.text, fontWeight: '700', marginBottom: 4 }}>{formatDay(m, { month: 'short' })}</Text>
                    <MonthGrid month={m} info={info} today={today} size={16} />
                  </Pressable>
                ))}
              </View>
            ) : (
              <>
                <Card>
                  <WeekdayHeader />
                  {/* Swipe left/right for the previous or next month */}
                  <Pager
                    render={(o) => <MonthGrid month={addMonths(month, o)} info={info} today={today} selected={selected} dotsFor={agenda.count} onSelect={setSelected} />}
                    onChange={(dir) => setMonth(addMonths(month, dir))}
                  />
                  {showCycle ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ flex: 1 }}>
                        <Legend />
                      </View>
                      <HelpButton {...help.calendar} />
                    </View>
                  ) : null}
                </Card>
                <DayDetail date={selected} info={info} agenda={agenda} onPressItem={openItem} />
              </>
            )}
            <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>Swipe sideways to change the month. Pinch to switch views.</Text>
          </ScrollView>
        )}
        </Animated.View>
      </GestureDetector>
      {/* Add a plan from any view */}
      <Pressable
        onPress={() => router.push(`/new-event?date=${view === 'week' || view === 'day' ? gridDay : selected}`)}
        accessibilityLabel="Add a plan"
        style={({ pressed }) => ({ position: 'absolute', right: 18, bottom: guideOn ? 76 : 18, width: 56, height: 56, borderRadius: 28, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 })}
      >
        <Ionicons name="add" size={30} color={t.onAccent} />
      </Pressable>
    </SafeAreaView>
  );
}

/** Opens a plan or workout for editing. Phone-calendar events are edited in the Calendar app. */
function openItem(i: AgendaItem) {
  if (i.kind === 'workout') router.push(`/new-workout?id=${i.id}`);
  else if (i.source === 'app') router.push(`/new-event?id=${i.id}`);
  else if (i.source === 'reminder') router.push(`/new-reminder?id=${i.reminderId}`);
  else alert(i.title, `${eventTimeLabel(i)}\nThis event is from your phone calendar. Edit it in the Calendar app.`);
}

function DayDetail({ date, info, agenda, onPressItem }: { date: ISODate; info: ReturnType<typeof useCycle>['info']; agenda: ReturnType<typeof useAgenda>; onPressItem: (i: AgendaItem) => void }) {
  const t = useCardTheme();
  const hasSleep = useStore(s => s.sessions.some(entry => entry.date === date));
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
      {di.phase === 'period' && di.predicted ? <Body muted>Predicted period · unconfirmed</Body> : PHASE_LABEL[di.phase] ? (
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
      {hasSleep && <Row icon="moon-outline" title="Sleep" onPress={() => router.push('/sleep')} />}
      {kcal ? <Row icon="restaurant-outline" iconColor={t.warning} title={`${kcal} kcal eaten`} onPress={() => router.push('/food')} /> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button kind="soft" icon="add" label="Plan" style={{ flex: 1 }} onPress={() => router.push(`/new-event?date=${date}`)} />
        <Button kind="soft" icon="create-outline" label="Log day" style={{ flex: 1 }} onPress={() => router.push(`/day/${date}`)} />
      </View>
    </Card>
  );
}
