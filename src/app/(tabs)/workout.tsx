import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { addDays, formatDay, startOfWeek } from '../../lib/dates';
import { suggestWorkout, tipsFor } from '../../lib/tips';
import { useCycle } from '../../state/useCycle';
import { Workout, useStore } from '../../state/store';
import { Body, Button, Card, Divider, Empty, Header, Row, Screen, SectionLabel, Stat, TipCard } from '../../ui/components';
import { useTheme } from '../../ui/theme';

export const WORKOUT_ICON: Record<Workout['type'], React.ComponentProps<typeof Ionicons>['name']> = {
  cardio: 'heart-outline',
  strength: 'barbell-outline',
  yoga: 'flower-outline',
  stretching: 'body-outline',
  swimming: 'water-outline',
  walking: 'walk-outline',
  other: 'fitness-outline',
};

const GOAL_LABEL = { loseFat: 'Goal: lose fat & get fitter', buildMuscle: 'Goal: build muscle', endurance: 'Goal: endurance', general: 'Goal: general fitness' };

export default function WorkoutScreen() {
  const t = useTheme();
  const { today, todayInfo } = useCycle();
  const workouts = useStore((s) => s.workouts);
  const goal = useStore((s) => s.settings.goal);
  const log = useStore((s) => s.logs[today]);
  const update = useStore((s) => s.updateWorkout);
  const remove = useStore((s) => s.removeWorkout);

  const weekStart = startOfWeek(today);
  const thisWeek = workouts.filter((w) => w.done && w.date >= weekStart && w.date <= addDays(weekStart, 6));
  const minutes = thisWeek.reduce((a, w) => a + w.minutes, 0);
  const planned = workouts.filter((w) => !w.done && w.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const history = workouts.filter((w) => w.done).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
  const s = suggestWorkout({ pain: log?.pain, energy: log?.energy, phase: todayInfo.phase, goal, workoutsThisWeek: thisWeek.length });

  return (
    <Screen>
      <Header subtitle={GOAL_LABEL[goal]} title="Workout" />

      <Card>
        <Row icon="sparkles" iconColor={t.success} title={`Today: ${s.title}`} subtitle={s.detail} />
        <Text style={{ color: t.muted, fontSize: 12 }}>Based on your energy and pain today. Feel strong? Go for it, in any phase.</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button label="Log workout" icon="add" style={{ flex: 1 }} onPress={() => router.push(`/new-workout?date=${today}`)} />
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
        <Text style={{ color: t.muted, fontSize: 12 }}>WHO recommends 150–300 min of moderate activity per week, plus strength training twice a week.</Text>
      </Card>

      <SectionLabel>Planned</SectionLabel>
      <Card>
        {planned.length === 0 ? <Empty icon="calendar-clear-outline" text="No workouts planned. Planned workouts appear in your calendar and remind you on the day." /> : null}
        {planned.map((w) => (
          <Row
            key={w.id}
            icon={WORKOUT_ICON[w.type]}
            iconColor={t.success}
            title={`${w.minutes} min ${w.type}`}
            subtitle={`${formatDay(w.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${w.intensity}`}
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
              icon={WORKOUT_ICON[w.type]}
              iconColor={t.accent}
              title={`${w.minutes} min ${w.type}`}
              subtitle={`${formatDay(w.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${w.intensity}${w.note ? ` · ${w.note}` : ''}`}
              right={
                <Pressable onPress={() => remove(w.id)} hitSlop={8} accessibilityLabel="Delete workout">
                  <Ionicons name="trash-outline" size={18} color={t.muted} />
                </Pressable>
              }
            />
          </View>
        ))}
      </Card>

      <SectionLabel>What the research says</SectionLabel>
      {tipsFor('workout', todayInfo.phase)
        .slice(0, 3)
        .map((tip) => (
          <TipCard key={tip.id} tip={tip} />
        ))}

      <Card>
        <Row icon="watch-outline" title="Sync from Apple Watch, Garmin, Fitbit" subtitle="Automatic workout import is coming in the next test version." />
      </Card>
    </Screen>
  );
}
