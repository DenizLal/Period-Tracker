import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../../ui/Text';
import { addDays, diffDays, formatDay, startOfWeek } from '../../lib/dates';
import { GOAL_LABEL, suggestWorkout, tipsFor } from '../../lib/tips';
import { removeFromDevice } from '../../state/calendarSync';
import { useCycle } from '../../state/useCycle';
import { Workout, useStore } from '../../state/store';
import { workoutIcon, workoutTitle } from '../../lib/workoutTypes';
import { Body, Button, Card, Divider, Empty, Header, IconName, Row, Screen, SectionLabel, Stat } from '../../ui/components';
import { TipsButton } from '../../ui/TipsButton';
import { formatTime } from '../../ui/TimeField';
import { useCardTheme } from '../../ui/theme';

/** "Tue 1 Dec · 18:00 · 5.2 km · 310 kcal" */
function details(w: Workout): string {
  return [
    formatDay(w.date, { weekday: 'short', day: 'numeric', month: 'short' }),
    w.time ? formatTime(w.time) : null,
    w.intensity,
    w.distanceKm ? `${w.distanceKm} km` : null,
    w.kcal ? `${w.kcal} kcal` : null,
    w.exercises?.length ? `${w.exercises.length} exercises` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}


export default function WorkoutScreen() {
  const ct = useCardTheme();
  const male = useStore(state => state.settings.male);
  const { today, todayInfo } = useCycle();
  const workouts = useStore((s) => s.workouts);
  const goals = useStore((s) => s.settings.goals);
  const log = useStore((s) => s.logs[today]);
  const update = useStore((s) => s.updateWorkout);
  const remove = useStore((s) => s.removeWorkout);

  const weekStart = startOfWeek(today);
  const thisWeek = workouts.filter((w) => w.done && w.date >= weekStart && w.date <= addDays(weekStart, 6));
  const minutes = thisWeek.reduce((a, w) => a + w.minutes, 0);
  const planned = workouts.filter((w) => !w.done && w.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const history = workouts.filter((w) => w.done).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
  const s = suggestWorkout({ pain: log?.pain, energy: log?.energy, phase: todayInfo.phase, goals, workoutsThisWeek: thisWeek.length, dayIndex: diffDays('2026-01-01', today) });

  return (
    <Screen>
      <Header subtitle={goals.length === 1 ? `Goal: ${GOAL_LABEL[goals[0]]}` : `${goals.length} goals`} title="Workout" />

      {!workouts.some(w => w.date === today && w.done) && <Button kind="soft" icon={log?.restDay ? 'checkmark-circle' : 'ellipse-outline'} label="Rest day" onPress={() => useStore.getState().updateLog(today, {restDay: !log?.restDay})} />}
      <Card>
        <Row icon="sparkles" iconColor={ct.success} title={`Today: ${s.title}`} subtitle={s.detail} />
        <Text style={{ color: ct.muted, fontSize: 12 }}>{male ? 'Based on your energy and pain today.' : 'Based on your energy and pain today. Feel strong? Go for it, in any phase.'}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button guideStep={9} label="Log workout" icon="add" style={{ flex: 1 }} onPress={() => router.push(`/new-workout?date=${today}`)} />
          <Button kind="soft" label="Plan" icon="calendar-outline" style={{ flex: 1 }} onPress={() => router.push(`/new-workout?date=${addDays(today, 1)}`)} />
        </View>
      </Card>

      <SectionLabel>This week</SectionLabel>
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat value={`${thisWeek.length}`} label="Workouts" />
          <Stat value={`${minutes}`} label="Minutes" />
          <Stat value={`${thisWeek.filter((w) => w.intensity === 'hard').length}`} label="Hard sessions" />
        </View>
        <Text style={{ color: ct.muted, fontSize: 12 }}>WHO recommends 150–300 min of moderate activity per week, plus strength training twice a week.</Text>
      </Card>

      <SectionLabel>Planned</SectionLabel>
      <Card>
        {planned.length === 0 ? <Empty icon="calendar-clear-outline" text="No workouts planned. Planned workouts appear in your calendar and remind you on the day." /> : null}
        {planned.map((w) => (
          <Row
            key={w.id}
            icon={workoutIcon(w.type) as IconName}
            iconColor={ct.success}
            title={workoutTitle(w)}
            subtitle={details(w)}
            onPress={() => router.push(`/new-workout?id=${w.id}`)}
            right={<Button kind="soft" label="Done" onPress={() => update(w.id, { done: true, date: w.date > today ? today : w.date })} />}
          />
        ))}
      </Card>

      <SectionLabel>History</SectionLabel>
      <Card>
        {history.length === 0 ? <Body muted>Your logged workouts will appear here.</Body> : null}
        {history.map((w, i) => (
          <View key={w.id} style={{ gap: 8 }}>
            {i > 0 ? <Divider /> : null}
            <Row
              icon={workoutIcon(w.type) as IconName}
              iconColor={ct.accent}
              title={workoutTitle(w)}
              subtitle={`${details(w)}${w.note ? ` · ${w.note}` : ''}`}
              onPress={() => router.push(`/new-workout?id=${w.id}`)}
              right={
                <Pressable
                  onPress={() => {
                    removeFromDevice(w.deviceEventId);
                    remove(w.id);
                  }}
                  hitSlop={8}
                  accessibilityLabel="Delete workout"
                >
                  <Ionicons name="trash-outline" size={18} color={ct.muted} />
                </Pressable>
              }
            />
          </View>
        ))}
      </Card>

      <TipsButton tips={tipsFor('workout', todayInfo.phase)} title="What the research says" />

      <Card>
        <Row icon="watch-outline" title="Sync from Apple Watch, Garmin, Fitbit" subtitle="Automatic workout import is coming in the next test version." />
      </Card>
    </Screen>
  );
}
