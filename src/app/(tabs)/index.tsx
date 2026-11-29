import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ISODate, addDays, diffDays, formatDay, formatRange, monthTitle, startOfMonth, startOfWeek } from '../../lib/dates';
import { suggestWorkout, tipOfTheDay } from '../../lib/tips';
import { useAgenda } from '../../state/useAgenda';
import { useCycle } from '../../state/useCycle';
import { useStore } from '../../state/store';
import { MonthGrid, WeekStrip, WeekdayHeader } from '../../ui/CalendarParts';
import { CheckIn } from '../../ui/CheckIn';
import { Banner, Body, Button, Card, Divider, Header, IconButton, Row, Screen, SectionLabel, Stat, TipCard, Title } from '../../ui/components';
import { PHASE_HINT, PHASE_LABEL, useTheme } from '../../ui/theme';

export default function Today() {
  const t = useTheme();
  const cycle = useCycle();
  const { today, todayInfo, predictions, alerts, backToRegular: btr, regularity } = cycle;
  const settings = useStore((s) => s.settings);
  const workouts = useStore((s) => s.workouts);
  const log = useStore((s) => s.logs[today]);
  const meals = useStore((s) => s.meals);
  const weekStart = startOfWeek(today);
  const agenda = useAgenda(weekStart, addDays(today, 45));
  const todayItems = agenda.byDate(today);

  const next = predictions[0];
  const phase = todayInfo.phase;
  const weekWorkouts = workouts.filter((w) => w.done && w.date >= weekStart && w.date <= today);
  const kcalToday = meals.filter((m) => m.date === today).reduce((a, m) => a + (m.kcal ?? 0), 0);

  // Plans in the next 45 days that may land on a period day.
  const headsUp = useMemo(
    () => agenda.items.filter((i) => i.kind === 'event' && i.date > today && cycle.info(i.date).phase === 'period' && cycle.info(i.date).predicted).slice(0, 2),
    [agenda.items, cycle, today],
  );

  const suggestion = suggestWorkout({ pain: log?.pain, energy: log?.energy, phase, goals: settings.goals, workoutsThisWeek: weekWorkouts.length, dayIndex: diffDays('2026-01-01', today) });
  const tip = tipOfTheDay(phase, diffDays('2026-01-01', today), settings.mode === 'postPill');
  const hormonal = settings.mode === 'hormonal';

  let heroTitle: string;
  let heroSub: string;
  if (hormonal) {
    heroTitle = 'Hormonal birth control';
    heroSub = 'Phase tips are hidden because the pill replaces your natural cycle.';
  } else if (!todayInfo.cycleDay && !next) {
    heroTitle = btr?.stage === 'waitingFirst' ? 'Waiting for your first period' : 'Start tracking';
    heroSub = 'Log a bleeding day and AllTrack will start predicting.';
  } else if (phase === 'period' && !todayInfo.predicted) {
    heroTitle = `Period · day ${todayInfo.cycleDay}`;
    heroSub = PHASE_HINT.period;
  } else {
    heroTitle = todayInfo.cycleDay ? `Cycle day ${todayInfo.cycleDay}` : 'Your cycle';
    heroSub = PHASE_LABEL[phase] ? `${PHASE_LABEL[phase]}${todayInfo.predicted ? ' (estimated)' : ''}. ${PHASE_HINT[phase]}` : '';
  }
  const heroColor = hormonal ? t.phase.none : t.phase[phase];

  return (
    <Screen>
      <Header
        subtitle={formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}
        title="Today"
        right={<IconButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} />}
      />

      {settings.sampleData ? (
        <Card style={{ backgroundColor: t.warningSoft, borderColor: 'transparent' }}>
          <Row icon="flask-outline" iconColor={t.warning} title="You're looking at example data" subtitle="Everything here is made up so you can explore the app." />
          <Button label="Start with my own data" onPress={() => useStore.getState().resetAll()} />
        </Card>
      ) : null}

      {/* ---------- Cycle summary ---------- */}
      <Card style={{ backgroundColor: hormonal ? t.card : t.phaseSoft[phase] || t.card, borderColor: 'transparent' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: heroColor }} />
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }}>{heroTitle}</Text>
        </View>
        {heroSub ? <Body>{heroSub}</Body> : null}
        {next && !hormonal ? (
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
            <Stat value={formatRange(next.earliest, next.latest)} label="Next period (likely)" color={t.phase.period} />
            <Stat value={diffDays(today, next.likely) <= 0 ? 'Any day' : `~${diffDays(today, next.likely)} days`} label={`${next.confidence} confidence`} />
          </View>
        ) : null}
        {btr ? (
          <Pressable onPress={() => router.push('/health')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.card, padding: 12, borderRadius: 14 }}>
            <Ionicons name="trending-up" size={18} color={t.accent} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontWeight: '700' }}>Back to regular: {btr.title}</Text>
              <Text style={{ color: t.muted, fontSize: 13 }} numberOfLines={2}>
                {btr.body}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={t.muted} />
          </Pressable>
        ) : null}
        {!todayInfo.cycleDay && !hormonal ? <Button label="Log period today" icon="water" onPress={() => useStore.getState().updateLog(today, { flow: 'medium' })} /> : null}
      </Card>

      {alerts
        .filter((a) => a.level === 'warning')
        .map((a) => (
          <Banner key={a.id} level="warning" title={a.title} body={a.body} />
        ))}
      {headsUp.map((h) => (
        <Banner key={h.id} icon="airplane-outline" title={`Heads-up: ${h.title}`} body={`${formatDay(h.date, { weekday: 'short', day: 'numeric', month: 'short' })} may fall on your period. Plan supplies or a lighter schedule.`} />
      ))}

      {/* ---------- This week ---------- */}
      <SectionLabel>This week</SectionLabel>
      <Card>
        <WeekStrip anchor={today} info={cycle.info} today={today} dotsFor={agenda.count} onSelect={(d) => router.push(`/day/${d}`)} />
        <Divider />
        <View style={{ flexDirection: 'row' }}>
          {settings.tabs.workout ? <Stat value={`${weekWorkouts.length}`} label="Workouts done" /> : null}
          <Stat value={`${agenda.items.filter((i) => i.kind === 'event' && i.date >= weekStart && i.date <= addDays(weekStart, 6)).length}`} label="Plans this week" />
          {settings.tabs.food ? <Stat value={kcalToday ? `${kcalToday}` : '–'} label="kcal today" /> : null}
        </View>
      </Card>

      {/* ---------- Today's check-in ---------- */}
      <SectionLabel right={<Text onPress={() => router.push(`/day/${today}`)} style={{ color: t.accent, fontWeight: '700' }}>All options ›</Text>}>How are you today?</SectionLabel>
      <Card>
        <CheckIn date={today} phase={phase} compact />
      </Card>

      {/* ---------- Agenda ---------- */}
      <SectionLabel right={<Text onPress={() => router.push(`/new-event?date=${today}`)} style={{ color: t.accent, fontWeight: '700' }}>+ Add</Text>}>{"Today's plan"}</SectionLabel>
      <Card>
        {todayItems.length === 0 ? <Body muted>Nothing planned. Enjoy a calm day.</Body> : null}
        {todayItems.map((i) =>
          i.kind === 'event' ? (
            <Row key={i.id} icon="time-outline" iconColor={i.color ?? t.accent} title={i.title} subtitle={i.time ?? 'All day'} />
          ) : (
            <Row
              key={i.id}
              icon="barbell-outline"
              iconColor={t.success}
              title={`Workout: ${i.title}`}
              subtitle={i.workout.done ? 'Done ✓' : 'Planned'}
              right={!i.workout.done ? <Button kind="soft" label="Done" onPress={() => useStore.getState().updateWorkout(i.id, { done: true })} /> : undefined}
            />
          ),
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <QuickAction icon="calendar-outline" label="Event" onPress={() => router.push(`/new-event?date=${today}`)} />
          {settings.tabs.workout ? <QuickAction icon="barbell-outline" label="Workout" onPress={() => router.push(`/new-workout?date=${today}`)} /> : null}
          {settings.tabs.food ? <QuickAction icon="restaurant-outline" label="Meal" onPress={() => router.push(`/new-meal?date=${today}`)} /> : null}
          <QuickAction icon="water-outline" label="Symptoms" onPress={() => router.push(`/day/${today}`)} />
        </View>
      </Card>

      {/* ---------- Suggestions ---------- */}
      {settings.tabs.workout ? (
        <>
          <SectionLabel>Suggested for you</SectionLabel>
          <Card onPress={() => router.push(`/new-workout?date=${today}`)}>
            <Row icon="sparkles" iconColor={t.success} title={suggestion.title} subtitle={suggestion.detail} right={<Ionicons name="add-circle" size={26} color={t.accent} />} />
            <Text style={{ color: t.muted, fontSize: 12 }}>Based on how you feel today{log?.energy || log?.pain ? '' : ' (log energy and pain for a better match)'}. No workout is off-limits in any phase.</Text>
          </Card>
        </>
      ) : null}

      {/* ---------- This month ---------- */}
      <SectionLabel>{monthTitle(today)}</SectionLabel>
      <Card onPress={settings.tabs.calendar ? () => router.push('/calendar') : undefined}>
        <WeekdayHeader />
        <MonthGrid month={startOfMonth(today)} info={cycle.info} today={today} size={36} dotsFor={agenda.count} onSelect={(d: ISODate) => router.push(`/day/${d}`)} />
        {!hormonal ? (
          <>
            <Divider />
            <View style={{ flexDirection: 'row' }}>
              <Stat value={regularity.average ? `${regularity.average} d` : `${cycle.ctx.cycleLength} d`} label={regularity.average ? 'Avg cycle' : 'Cycle (default)'} />
              <Stat
                value={regularity.status === 'regular' ? 'Regular' : regularity.status === 'irregular' ? 'Irregular' : `${regularity.cycles}/3`}
                label={regularity.status === 'notEnoughData' ? 'Cycles to assess' : 'Regularity'}
                color={regularity.status === 'irregular' ? t.warning : regularity.status === 'regular' ? t.success : undefined}
              />
            </View>
          </>
        ) : null}
      </Card>

      <SectionLabel>Tip of the day</SectionLabel>
      <TipCard tip={tip} />

      <Title style={{ fontSize: 12, color: t.muted, fontWeight: '500', textAlign: 'center' }}>AllTrack gives general information, not medical advice or contraception.</Title>
    </Screen>
  );
}

/** Compact icon-over-label button for the quick-add row. */
function QuickAction({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 14, backgroundColor: t.accentSoft, opacity: pressed ? 0.8 : 1 })}>
      <Ionicons name={icon} size={20} color={t.accent} />
      <Text style={{ color: t.accent, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
