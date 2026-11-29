import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ISODate, addDays, diffDays, formatDay, formatRange, monthTitle, startOfMonth, startOfWeek } from '../../lib/dates';
import { ringModel } from '../../lib/ring';
import { suggestWorkout, tipOfTheDay } from '../../lib/tips';
import { eventTimeLabel, useAgenda } from '../../state/useAgenda';
import { useCycle } from '../../state/useCycle';
import { useStore } from '../../state/store';
import { MonthGrid, WeekdayHeader } from '../../ui/CalendarParts';
import { CheckIn } from '../../ui/CheckIn';
import { Banner, Body, Button, Card, Divider, Header, IconButton, Row, Screen, SectionLabel, Stat, TipCard, Title } from '../../ui/components';
import { CycleRing } from '../../ui/CycleRing';
import { HelpButton, useHelp } from '../../ui/Help';
import { WeekCard } from '../../ui/WeekCard';
import { useTheme } from '../../ui/theme';

export default function Today() {
  const t = useTheme();
  const help = useHelp();
  const cycle = useCycle();
  const { today, todayInfo, predictions, alerts, backToRegular: btr, regularity } = cycle;
  const settings = useStore((s) => s.settings);
  const workouts = useStore((s) => s.workouts);
  const log = useStore((s) => s.logs[today]);
  const agenda = useAgenda(addDays(today, -7), addDays(today, 45));
  const todayItems = agenda.byDate(today);

  const next = predictions[0];
  const phase = todayInfo.phase;
  const hormonal = settings.mode === 'hormonal';
  const weekStart = startOfWeek(today);
  const weekWorkouts = workouts.filter((w) => w.done && w.date >= weekStart && w.date <= today);

  const ring = useMemo(
    () => (hormonal ? null : ringModel({ today, todayInfo, info: cycle.info, next, cycleLength: cycle.ctx.cycleLength, showFertile: settings.modules.fertility })),
    [hormonal, today, todayInfo, cycle, next, settings.modules.fertility],
  );

  // Plans in the next 45 days that may land on a period day.
  const headsUp = useMemo(
    () => agenda.items.filter((i) => i.kind === 'event' && i.date > today && cycle.info(i.date).phase === 'period' && cycle.info(i.date).predicted).slice(0, 1),
    [agenda.items, cycle, today],
  );

  const suggestion = suggestWorkout({ pain: log?.pain, energy: log?.energy, phase, goals: settings.goals, workoutsThisWeek: weekWorkouts.length, dayIndex: diffDays('2026-01-01', today) });
  const tip = tipOfTheDay(phase, diffDays('2026-01-01', today), settings.mode === 'postPill');
  const loggedExtras = [...(log?.mood ?? []), ...(log?.symptoms ?? [])];

  const nextLine = !next
    ? null
    : ring && ring.daysToNext !== undefined && ring.daysToNext <= 0
      ? 'Period expected any day now'
      : `Next period in ~${diffDays(today, next.likely)} days · ${formatRange(next.earliest, next.latest)}`;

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

      {/* ---------- Cycle ring ---------- */}
      {ring ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: '800' }}>Your cycle</Text>
            <HelpButton {...help.ring} />
          </View>
          <CycleRing model={ring} onPressCenter={() => router.push(`/phase?phase=${ring.days[ring.today - 1]?.phase ?? phase}`)} />
          {nextLine ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Ionicons name="water" size={16} color={t.phase.period} />
              <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>{nextLine}</Text>
            </View>
          ) : null}
          {btr ? (
            <Pressable onPress={() => router.push('/health')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.cardAlt, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14 }}>
              <Ionicons name="trending-up" size={18} color={t.accent} />
              <Text style={{ flex: 1, color: t.text, fontWeight: '600' }} numberOfLines={1}>
                After the pill: {btr.title}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={t.muted} />
            </Pressable>
          ) : null}
        </Card>
      ) : (
        <Card>
          <Title>{hormonal ? 'Hormonal birth control' : btr?.stage === 'waitingFirst' ? 'Waiting for your first period' : 'Start tracking'}</Title>
          <Body muted>
            {hormonal ? 'Cycle phases are hidden because hormonal birth control replaces your natural cycle.' : btr?.body ?? 'Log your period and AllTrack will start predicting.'}
          </Body>
          {!hormonal ? <Button label="My period started today" icon="water" onPress={() => useStore.getState().updateLog(today, { flow: 'medium' })} /> : null}
        </Card>
      )}

      {alerts
        .filter((a) => a.level === 'warning')
        .map((a) => (
          <Banner key={a.id} level="warning" title={a.title} body={a.body} />
        ))}
      {headsUp.map((h) => (
        <Banner key={h.id} icon="calendar-outline" title={`Heads-up: ${h.title}`} body={`${formatDay(h.date, { weekday: 'short', day: 'numeric', month: 'short' })} may fall on your period.`} />
      ))}

      {/* ---------- Next 7 days ---------- */}
      <WeekCard today={today} items={agenda.items} info={cycle.info} next={next} showFertile={settings.modules.fertility && !hormonal} showWorkouts={settings.tabs.workout} />

      {/* ---------- Today's check-in ---------- */}
      <SectionLabel>How are you today?</SectionLabel>
      <Card>
        <CheckIn date={today} phase={phase} compact />
        {loggedExtras.length ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.cardAlt, padding: 10, borderRadius: 12 }}>
            <Ionicons name="checkmark-circle" size={18} color={t.success} />
            <Text style={{ flex: 1, color: t.text, fontSize: 14 }} numberOfLines={2}>
              Logged: {loggedExtras.join(', ')}
            </Text>
          </View>
        ) : null}
        <Button kind="soft" icon="add-circle-outline" label="Mood, symptoms & more" onPress={() => router.push(`/day/${today}`)} />
        <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>Everything you tap is saved immediately.</Text>
      </Card>

      {/* ---------- Today's plan ---------- */}
      <SectionLabel>{"Today's plan"}</SectionLabel>
      <Card>
        {todayItems.length === 0 ? <Body muted>Nothing planned today.</Body> : null}
        {todayItems.map((i) =>
          i.kind === 'event' ? (
            <Row key={i.id} icon="calendar" iconColor={i.color ?? t.accent} title={i.title} subtitle={eventTimeLabel(i)} />
          ) : (
            <Row
              key={i.id}
              icon="barbell"
              iconColor={t.success}
              title={i.title}
              subtitle={i.workout.done ? 'Done ✓' : 'Planned'}
              right={!i.workout.done ? <Button kind="soft" label="Done" onPress={() => useStore.getState().updateWorkout(i.id, { done: true })} /> : undefined}
            />
          ),
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <QuickAction icon="calendar-outline" label="Event" onPress={() => router.push(`/new-event?date=${today}`)} />
          {settings.tabs.workout ? <QuickAction icon="barbell-outline" label="Workout" onPress={() => router.push(`/new-workout?date=${today}`)} /> : null}
          {settings.tabs.food ? <QuickAction icon="restaurant-outline" label="Meal" onPress={() => router.push(`/new-meal?date=${today}`)} /> : null}
        </View>
      </Card>

      {/* ---------- Suggestion ---------- */}
      {settings.tabs.workout ? (
        <>
          <SectionLabel>Suggested for you</SectionLabel>
          <Card onPress={() => router.push(`/new-workout?date=${today}`)}>
            <Row icon="sparkles" iconColor={t.success} title={suggestion.title} subtitle={suggestion.detail} right={<Ionicons name="add-circle" size={26} color={t.accent} />} />
            <Text style={{ color: t.muted, fontSize: 12 }}>{log?.energy || log?.pain ? 'Based on how you feel today.' : 'Log your energy and pain for a better match.'}</Text>
          </Card>
        </>
      ) : null}

      {/* ---------- This month ---------- */}
      <Card onPress={settings.tabs.calendar ? () => router.push('/calendar') : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: '800' }}>{monthTitle(today)}</Text>
          <HelpButton {...help.calendar} />
        </View>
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

      <Text style={{ fontSize: 12, color: t.muted, textAlign: 'center' }}>AllTrack gives general information, not medical advice or contraception.</Text>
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
