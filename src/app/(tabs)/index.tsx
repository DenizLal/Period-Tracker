import { GuideMark } from '../../ui/GuideMark';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { dueNight } from '../../lib/sleep';
import { AppState, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ISODate, addDays, diffDays, formatDay, formatRange, monthTitle, startOfMonth, startOfWeek, today as todayISO } from '../../lib/dates';
import { ringModel } from '../../lib/ring';
import { suggestWorkout } from '../../lib/tips';
import { eventTimeLabel, useAgenda } from '../../state/useAgenda';
import { useCycle } from '../../state/useCycle';
import { useStore } from '../../state/store';
import { useUi } from '../../state/ui';
import { MonthGrid, WeekdayHeader } from '../../ui/CalendarParts';
import { CheckIn } from '../../ui/CheckIn';
import { Banner, Body, Button, Card, Divider, Header, IconButton, IconName, Row, Screen, SectionLabel, Stat, Title } from '../../ui/components';
import { CalorieCard } from '../../ui/CalorieCard';
import { CycleRing } from '../../ui/CycleRing';
import { HelpButton, useHelp } from '../../ui/Help';
import { Pager } from '../../ui/Pager';
import { WeekCard, dayLabel } from '../../ui/WeekCard';
import { space, useCardTheme, useTheme } from '../../ui/theme';

export default function Today() {
  const cycle = useCycle();
  const { today } = cycle;
  const [day, setDay] = useState<ISODate>(today);
  const [now, setNow] = useState(() => new Date());
  const pendingNight = useStore(state => state.settings.tabs.sleep && dueNight(state.sessions, now));
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = setInterval(refresh, 60000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    return () => { clearInterval(timer); listener.remove(); };
  }, []);
  const months = useStore((s) => s.settings.tabs.calendar);

  // Tapping the Today tab again jumps back to today.
  useEffect(() => useUi.subscribe((s, p) => s.todayReset !== p.todayReset && setDay(todayISO())), []);

  // A month-sized window, so plans and phone events are not re-fetched on every swipe.
  const base = startOfMonth(day);
  const agenda = useAgenda(addDays(base, -10), addDays(base, 50));

  // The small "How are you today?" bubble scrolls down to the check-in card.
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const pagerY = useRef(0);
  const guideOffsets = useRef<Record<number, number>>({});
  const guideStep = useStore(state => state.guide.active ? state.guide.step : -1);
  useEffect(() => {
    if (guideStep < 0) return;
    useUi.getState().resetToday();
    const frame = requestAnimationFrame(() => {
      const offset = guideOffsets.current[guideStep];
      scroll.current?.scrollTo({ y: offset == null ? 0 : Math.max(0, pagerY.current + offset - 8), animated: false });
    });
    return () => cancelAnimationFrame(frame);
  }, [guideStep]);
  const checkInY = useRef(0);
  const jumpToCheckIn = () => scroll.current?.scrollTo({ y: Math.max(0, pagerY.current + checkInY.current - 8), animated: true });

  return (
    <Screen scrollRef={scroll}>
      <Header
        subtitle={formatDay(day, { weekday: 'long', day: 'numeric', month: 'long', year: day.slice(0, 4) !== today.slice(0, 4) ? 'numeric' : undefined })}
        title={dayLabel(day, today)}
        right={<View><IconButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} /><GuideMark step={15} /></View>}
      />
      {pendingNight && <Card>
        <Body>Good morning! How did you sleep?</Body>
        <Button icon="moon-outline" label="Complete sleep" onPress={() => router.navigate({ pathname: '/sleep', params: { complete: pendingNight.id } })} />
      </Card>}
      <DaySwitcher day={day} today={today} onMove={(n) => setDay((d) => addDays(d, n))} onToday={() => setDay(today)} />
      <View onLayout={(e) => (pagerY.current = e.nativeEvent.layout.y)}>
        <Pager
          onChange={(dir) => setDay((d) => addDays(d, dir))}
          render={(o) => (
            <View style={{ gap: space(4) }}>
              <DayPage
                date={addDays(day, o)}
                cycle={cycle}
                agenda={agenda}
                showMonth={months}
                onJumpToCheckIn={jumpToCheckIn}
                onGuideLayout={o === 0 ? (step, y) => { guideOffsets.current[step] = y; } : undefined}
                onCheckInLayout={o === 0 ? (y) => (checkInY.current = y) : undefined}
              />
            </View>
          )}
        />
      </View>
    </Screen>
  );
}

/** "‹ Swipe for other days ›", or a "Back to today" button when you have moved away. */
function DaySwitcher({ day, today, onMove, onToday }: { day: ISODate; today: ISODate; onMove: (n: -1 | 1) => void; onToday: () => void }) {
  const t = useTheme();
  const away = day !== today;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: -space(2) }}>
      <Pressable onPress={() => onMove(-1)} hitSlop={10} accessibilityLabel="Previous day" style={{ padding: 4 }}>
        <Ionicons name="chevron-back" size={18} color={t.muted} />
      </Pressable>
      <View style={{ flex: 1, alignItems: 'center' }}>
        {away ? (
          <Pressable onPress={onToday} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.accentSoft, paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999 }}>
            <Ionicons name="return-up-back" size={15} color={t.accent} />
            <Text style={{ color: t.accent, fontWeight: '700', fontSize: 13 }}>Back to today</Text>
          </Pressable>
        ) : (
          <Text style={{ color: t.muted, fontSize: 12 }}>Swipe left or right to see other days</Text>
        )}
      </View>
      <Pressable onPress={() => onMove(1)} hitSlop={10} accessibilityLabel="Next day" style={{ padding: 4 }}>
        <GuideMark step={1} /><Ionicons name="chevron-forward" size={18} color={t.muted} />
      </Pressable>
    </View>
  );
}

type Cycle = ReturnType<typeof useCycle>;
type Agenda = ReturnType<typeof useAgenda>;

/** Everything for one day: cycle ring, next 7 days, calories, check-in and plans. */
function DayPage({
  date,
  cycle,
  agenda,
  showMonth,
  onJumpToCheckIn,
  onGuideLayout,
  onCheckInLayout,
}: {
  date: ISODate;
  cycle: Cycle;
  agenda: Agenda;
  showMonth: boolean;
  onJumpToCheckIn: () => void;
  onGuideLayout?: (step: number, y: number) => void;
  onCheckInLayout?: (y: number) => void;
}) {
  const t = useTheme();
  const ct = useCardTheme();
  const help = useHelp();
  const { today, predictions, alerts, backToRegular: btr, regularity } = cycle;
  const settings = useStore((s) => s.settings);
  const workouts = useStore((s) => s.workouts);
  const log = useStore((s) => s.logs[date]);
  const isToday = date === today;
  const isFuture = date > today;
  const dayItems = agenda.byDate(date);
  const label = dayLabel(date, today);
  const info = cycle.info(date);
  const phase = info.phase;

  const next = predictions[0];
  const hormonal = settings.mode === 'hormonal';
  const weekStart = startOfWeek(today);
  const weekWorkouts = workouts.filter((w) => w.done && w.date >= weekStart && w.date <= today);

  const ring = useMemo(() => {
    if (hormonal) return null;
    if (isToday) return ringModel({ today, todayInfo: cycle.todayInfo, info: cycle.info, next, cycleLength: cycle.ctx.cycleLength, showFertile: settings.modules.fertility });
    // Another day: the ring of the cycle that day belongs to, ending where the following period starts.
    const di = cycle.info(date);
    if (!di.cycleDay) return null;
    let nextStart: ISODate | undefined;
    for (let i = 1; i <= 90 && !nextStart; i++) if (cycle.info(addDays(date, i)).cycleDay === 1) nextStart = addDays(date, i);
    return ringModel({ today: date, todayInfo: di, info: cycle.info, next: nextStart ? { likely: nextStart } : undefined, cycleLength: cycle.ctx.cycleLength, showFertile: settings.modules.fertility, now: today });
  }, [hormonal, isToday, today, date, cycle, next, settings.modules.fertility]);

  // Plans in the next 45 days that may land on a period day.
  const headsUp = useMemo(
    () => (isToday ? agenda.items.filter((i) => i.kind === 'event' && i.date > today && cycle.info(i.date).phase === 'period' && cycle.info(i.date).predicted).slice(0, 1) : []),
    [agenda.items, cycle, today, isToday],
  );

  const suggestion = suggestWorkout({ pain: log?.pain, energy: log?.energy, phase, goals: settings.goals, workoutsThisWeek: weekWorkouts.length, dayIndex: diffDays('2026-01-01', date) });
  const loggedExtras = [...(log?.mood ?? []), ...(log?.symptoms ?? [])];

  const nextLine = !isToday
    ? isFuture && info.predicted && info.phase !== 'none'
      ? 'Predicted phase for this day'
      : null
    : !next
      ? null
      : ring && ring.daysToNext !== undefined && ring.daysToNext <= 0
        ? 'Period expected any day now'
        : `Next period in ~${diffDays(today, next.likely)} days · ${formatRange(next.earliest, next.latest)}`;

  return (
    <>
      {/* ---------- Shortcut to the check-in further down ---------- */}
      {!isFuture ? (
        <Pressable
          onPress={onJumpToCheckIn}
          accessibilityRole="button"
          accessibilityLabel={isToday ? 'Go to how are you today' : 'Go to the check-in of this day'}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16, opacity: pressed ? 0.8 : 1 })}
        >
          <GuideMark step={4} /><Ionicons name={loggedExtras.length || log?.energy ? 'checkmark-circle' : 'happy-outline'} size={20} color={loggedExtras.length || log?.energy ? ct.success : ct.accent} />
          <Text style={{ flex: 1, color: ct.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
            {loggedExtras.length ? `Logged: ${loggedExtras.join(', ')}` : isToday ? 'How are you today?' : 'How were you this day?'}
          </Text>
          <Text style={{ color: ct.accent, fontSize: 13, fontWeight: '700' }}>{loggedExtras.length ? 'Edit' : 'Check in'}</Text>
          <Ionicons name="chevron-down" size={16} color={ct.accent} />
        </Pressable>
      ) : null}

      {/* ---------- Cycle ring ---------- */}
      {settings.male ? null : ring ? (
        <Card plain tint={t.phase.period}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: ct.text, fontSize: 17, fontWeight: '800' }}>{isToday ? 'Your cycle' : `Your cycle · ${label}`}</Text>
            <View><GuideMark step={3} /><HelpButton {...help.ring} highlight={isToday && !settings.seenRingHelp} onOpen={() => useStore.getState().updateSettings({ seenRingHelp: true })} /></View>
          </View>
          <View><GuideMark step={2} /><CycleRing model={ring} onPressCenter={() => router.push(`/phase?phase=${ring.days[ring.today - 1]?.phase ?? phase}`)} /></View>
          {nextLine ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Ionicons name={isToday ? 'water' : 'information-circle-outline'} size={16} color={isToday ? t.phase.period : t.muted} />
              <Text style={{ color: isToday ? ct.text : ct.muted, fontSize: 15, fontWeight: '600' }}>{nextLine}</Text>
            </View>
          ) : null}
          {btr && isToday ? (
            <Pressable onPress={() => router.push('/health')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: ct.cardAlt, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14 }}>
              <Ionicons name="trending-up" size={18} color={t.accent} />
              <Text style={{ flex: 1, color: ct.text, fontWeight: '600' }} numberOfLines={1}>
                After the pill: {btr.title}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={t.muted} />
            </Pressable>
          ) : null}
        </Card>
      ) : isToday ? (
        <Card>
          <Title>{hormonal ? 'Hormonal birth control' : btr?.stage === 'waitingFirst' ? 'Waiting for your first period' : 'Start tracking'}</Title>
          <Body muted>
            {hormonal ? 'Cycle phases are hidden because hormonal birth control replaces your natural cycle.' : btr?.body ?? 'Log your period and AllTrack will start predicting.'}
          </Body>
          {!hormonal ? <Button label="My period started today" icon="water" onPress={() => useStore.getState().updateLog(today, { flow: 'medium' })} /> : null}
        </Card>
      ) : null}

      {isToday
        ? alerts
            .filter((a) => a.level === 'warning')
            .map((a) => <Banner key={a.id} level="warning" title={a.title} body={a.body} />)
        : null}
      {headsUp.map((h) => (
        <Banner key={h.id} icon="calendar-outline" title={`Heads-up: ${h.title}`} body={`${formatDay(h.date, { weekday: 'short', day: 'numeric', month: 'short' })} may fall on your period.`} />
      ))}

      {/* ---------- 7 days from this day ---------- */}
      {/* Starts at today and opens on the day you swiped to */}
      <View onLayout={e => onGuideLayout?.(5, e.nativeEvent.layout.y)}>
        <WeekCard key={date} start={today} focus={date} today={today} items={agenda.items} info={cycle.calendarInfo} next={next} showFertile={settings.modules.fertility && !hormonal} showWorkouts={settings.tabs.workout} />
      </View>

      {settings.tabs.food ? <CalorieCard date={date} compact /> : null}

      {/* ---------- Check-in (not for days that have not happened yet) ---------- */}
      {!isFuture ? (
        <View style={{ gap: space(4) }} onLayout={(e) => onCheckInLayout?.(e.nativeEvent.layout.y)}>
          <SectionLabel>{isToday ? 'How are you today?' : `How were you · ${label}`}</SectionLabel>
          <Card>
            <CheckIn date={date} phase={phase} compact />
            {loggedExtras.length ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: ct.cardAlt, padding: 10, borderRadius: 12 }}>
                <Ionicons name="checkmark-circle" size={18} color={ct.success} />
                <Text style={{ flex: 1, color: ct.text, fontSize: 14 }} numberOfLines={2}>
                  Logged: {loggedExtras.join(', ')}
                </Text>
              </View>
            ) : null}
            <Button kind="soft" icon="add-circle-outline" label="Mood, symptoms & more" onPress={() => router.push(`/day/${date}`)} />
            <Text style={{ color: ct.muted, fontSize: 12, textAlign: 'center' }}>Everything you tap is saved immediately.</Text>
          </Card>
        </View>
      ) : null}

      {/* ---------- Plans of this day ---------- */}
      <View onLayout={e => onGuideLayout?.(6, e.nativeEvent.layout.y)}>
        <SectionLabel>{isToday ? "Today's plan" : `Plans · ${label}`}</SectionLabel>
      </View>
      <Card>
        {dayItems.length === 0 ? <Body muted>Nothing planned.</Body> : null}
        {dayItems.map((i) =>
          i.kind === 'event' ? (
            <Row key={i.id} icon={i.icon as IconName} iconColor={i.color} title={i.title} subtitle={`${eventTimeLabel(i)}${i.categoryName ? ` · ${i.categoryName}` : ''}`} />
          ) : (
            <Row
              key={i.id}
              icon={i.icon as IconName}
              iconColor={i.color}
              title={i.title}
              subtitle={`${i.time ? `${eventTimeLabel(i)} · ` : ''}${i.workout.done ? 'Done ✓' : 'Planned'}`}
              right={!i.workout.done && !isFuture ? <Button kind="soft" label="Done" onPress={() => useStore.getState().updateWorkout(i.id, { done: true })} /> : undefined}
            />
          ),
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <QuickAction icon="calendar-outline" label="Event" onPress={() => router.push(`/new-event?date=${date}`)} />
          {settings.tabs.workout ? <QuickAction icon="barbell-outline" label="Workout" onPress={() => router.push(`/new-workout?date=${date}`)} /> : null}
          {settings.tabs.food ? <QuickAction icon="restaurant-outline" label="Meal" onPress={() => router.push(`/new-meal?date=${date}`)} /> : null}
        </View>
      </Card>

      {/* ---------- Suggestion ---------- */}
      {settings.tabs.workout && isToday ? (
        <>
          <SectionLabel>Suggested for you</SectionLabel>
          <Card onPress={() => router.push(`/new-workout?date=${today}`)}>
            <Row icon="sparkles" iconColor={ct.success} title={suggestion.title} subtitle={suggestion.detail} right={<Ionicons name="add-circle" size={26} color={ct.accent} />} />
            <Text style={{ color: ct.muted, fontSize: 12 }}>{log?.energy || log?.pain ? 'Based on how you feel today.' : 'Log your energy and pain for a better match.'}</Text>
          </Card>
        </>
      ) : null}

      {/* ---------- This month ---------- */}
      <Card onPress={showMonth ? () => router.push('/calendar') : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, color: ct.text, fontSize: 17, fontWeight: '800' }}>{monthTitle(date)}</Text>
          <HelpButton {...help.calendar} />
        </View>
        <WeekdayHeader />
        <MonthGrid month={startOfMonth(date)} info={cycle.calendarInfo} today={today} selected={isToday ? undefined : date} size={36} dotsFor={agenda.count} onSelect={(d: ISODate) => router.push(`/day/${d}`)} />
        {!settings.male && !hormonal ? (
          <>
            <Divider />
            <View style={{ flexDirection: 'row' }}>
              <Stat value={regularity.average ? `${regularity.average} d` : `${cycle.ctx.cycleLength} d`} label={regularity.average ? 'Avg cycle' : 'Cycle (default)'} />
              <Stat
                value={regularity.status === 'regular' ? 'Regular' : regularity.status === 'irregular' ? 'Irregular' : `${regularity.cycles}/3`}
                label={regularity.status === 'notEnoughData' ? 'Cycles to assess' : 'Regularity'}
                color={regularity.status === 'irregular' ? ct.warning : regularity.status === 'regular' ? ct.success : undefined}
              />
            </View>
          </>
        ) : null}
      </Card>


      {/* Test version: an easy way to tell the developer what to change */}
      <Pressable onPress={() => router.push('/feedback?page=Today')} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 999, borderWidth: 1, borderColor: t.border, backgroundColor: t.card, opacity: pressed ? 0.8 : 1 })}>
        <Ionicons name="chatbubble-ellipses-outline" size={18} color={ct.accent} />
        <Text style={{ color: ct.accent, fontSize: 15, fontWeight: '700' }}>Send feedback</Text>
      </Pressable>
      <Text style={{ fontSize: 12, color: t.muted, textAlign: 'center' }}>AllTrack gives general information, not medical advice or contraception.</Text>
    </>
  );
}

/** Compact icon-over-label button for the quick-add row. */
function QuickAction({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 14, backgroundColor: t.accentSoft, opacity: pressed ? 0.8 : 1 })}>
      {label === 'Event' && <GuideMark step={6} />}
      <Ionicons name={icon} size={20} color={t.accent} />
      <Text style={{ color: t.accent, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
