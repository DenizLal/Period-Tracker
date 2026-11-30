import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text, TextInput } from '../ui/Text';
import { addDays, formatDay, today } from '../lib/dates';
import { toMinutes } from '../lib/timeGrid';
import { addMinutes } from '../state/useAgenda';
import { estimateBurned } from '../lib/nutrition';
import { WORKOUT_TYPE_INFO, workoutIcon, workoutLabel } from '../lib/workoutTypes';
import { pushWorkout, removeFromDevice } from '../state/calendarSync';
import { Exercise, WORKOUT_TYPES, Workout, useStore } from '../state/store';
import { Button, Card, Chip, ChipRow, IconName, SectionLabel } from '../ui/components';
import { DateField } from '../ui/DateField';
import { Field, ModalScreen } from '../ui/Modal';
import { TimeField } from '../ui/TimeField';
import { radius, useCardTheme, useTheme } from '../ui/theme';

const MINUTES = [15, 20, 30, 45, 60, 90];
const num = (s: string) => {
  const n = parseFloat(s.replace(',', '.'));
  return isNaN(n) ? undefined : n;
};

/** Log or plan a workout, or edit one when opened with ?id=. */
export default function NewWorkout() {
  const t = useTheme();
  const ct = useCardTheme();
  const params = useLocalSearchParams<{ date?: string; time?: string; id?: string }>();
  const existing = useStore((s) => s.workouts.find((w) => w.id === params.id));
  const customTypes = useStore((s) => s.settings.customWorkoutTypes);
  const t0 = today();

  const [date, setDate] = useState(existing?.date ?? params.date ?? t0);
  const [time, setTime] = useState<string | undefined>(existing?.time ?? params.time);
  const [type, setType] = useState<string>(existing?.type ?? 'cardio');
  const [otherName, setOtherName] = useState('');
  const [typingOther, setTypingOther] = useState(false);
  const [minutes, setMinutes] = useState(existing?.minutes ?? 30);
  const [exact, setExact] = useState(existing ? !MINUTES.includes(existing.minutes) : false);
  // Optional finish time. When start and finish are both set, the duration follows from them.
  const [endTime, setEndTime] = useState<string | undefined>(existing?.time ? addMinutes(existing.time, existing.minutes) : undefined);
  const setRange = (start: string | undefined, end: string | undefined) => {
    setTime(start);
    setEndTime(end);
    if (start && end && end > start) {
      const m = toMinutes(end) - toMinutes(start);
      setMinutes(m);
      setExact(!MINUTES.includes(m));
    }
  };
  const [intensity, setIntensity] = useState<Workout['intensity']>(existing?.intensity ?? 'moderate');
  const [details, setDetails] = useState(!!(existing?.distanceKm || existing?.kcal || existing?.avgHeartRate || existing?.effort || existing?.exercises?.length));
  const [distance, setDistance] = useState(existing?.distanceKm?.toString() ?? '');
  const [kcal, setKcal] = useState(existing?.kcal?.toString() ?? '');
  const [hr, setHr] = useState(existing?.avgHeartRate?.toString() ?? '');
  const [effort, setEffort] = useState<number | undefined>(existing?.effort);
  const [exercises, setExercises] = useState<Exercise[]>(existing?.exercises ?? []);
  const [note, setNote] = useState(existing?.note ?? '');
  const isPlan = date > t0;

  const save = () => {
    let finalType = type;
    if (typingOther && otherName.trim()) {
      // Remember the user's own workout type so it's one tap next time.
      finalType = otherName.trim().replace(/^./, (c) => c.toUpperCase());
      const s = useStore.getState();
      if (!s.settings.customWorkoutTypes.includes(finalType) && !WORKOUT_TYPE_INFO[finalType.toLowerCase()]) {
        s.updateSettings({ customWorkoutTypes: [...s.settings.customWorkoutTypes, finalType] });
      }
    }
    const data: Omit<Workout, 'id'> = {
      date,
      time,
      type: finalType,
      minutes,
      intensity,
      done: existing ? existing.done && !isPlan : !isPlan,
      note: note.trim() || undefined,
      distanceKm: details ? num(distance) : undefined,
      kcal: details ? num(kcal) : undefined,
      avgHeartRate: details ? num(hr) : undefined,
      effort: details ? effort : undefined,
      exercises: details && exercises.length ? exercises.filter((e) => e.name.trim()) : undefined,
    };
    const id = existing ? existing.id : useStore.getState().addWorkout(data).id;
    if (existing) useStore.getState().updateWorkout(id, data);
    // Copy to Apple Calendar when "Also save workouts" is on.
    pushWorkout(id).catch(() => {});
  };

  const typeChip = (key: string, label: string, icon: string) => (
    <Chip
      key={key}
      label={label}
      icon={icon as IconName}
      selected={!typingOther && type === key}
      onPress={() => {
        setTypingOther(false);
        setType(key);
      }}
    />
  );

  const smallInput = (label: string, value: string, set: (v: string) => void, unit: string) => (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={{ color: t.muted, fontSize: 12, fontWeight: '700' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.cardAlt, borderRadius: radius.sm, paddingHorizontal: 10 }}>
        <TextInput value={value} onChangeText={set} keyboardType="numbers-and-punctuation" returnKeyType="done" placeholder="–" placeholderTextColor={t.muted} style={{ flex: 1, color: t.text, fontSize: 16, paddingVertical: 10 }} />
        <Text style={{ color: t.muted, fontSize: 13 }}>{unit}</Text>
      </View>
    </View>
  );

  return (
    <ModalScreen title={existing ? 'Edit workout' : isPlan ? 'Plan workout' : 'Log workout'} onSave={!typingOther || otherName.trim() ? save : undefined} saveLabel={existing ? 'Save' : isPlan ? 'Plan' : 'Save'}>
      <SectionLabel>Type</SectionLabel>
      <ChipRow>
        {WORKOUT_TYPES.map((k) => typeChip(k, workoutLabel(k), workoutIcon(k)))}
        {customTypes.map((k) => typeChip(k, k, 'fitness'))}
        {existing && !WORKOUT_TYPE_INFO[existing.type] && !customTypes.includes(existing.type) ? typeChip(existing.type, existing.type, 'fitness') : null}
        <Chip label="Other…" icon="create-outline" selected={typingOther} onPress={() => setTypingOther(true)} />
      </ChipRow>
      {typingOther ? <Field label="What kind of workout?" placeholder="e.g. Bouldering, Tennis, Spinning" value={otherName} onChangeText={setOtherName} autoFocus maxLength={24} /> : null}
      {typingOther ? <Text style={{ color: t.muted, fontSize: 12, marginTop: -8 }}>It will be saved as a new type, so you only need to type it once.</Text> : null}

      <SectionLabel>Duration</SectionLabel>
      <ChipRow>
        {MINUTES.map((m) => (
          <Chip
            key={m}
            label={`${m} min`}
            selected={!exact && minutes === m}
            onPress={() => {
              setExact(false);
              setMinutes(m);
            }}
          />
        ))}
        <Chip label="Exact time" icon="stopwatch-outline" selected={exact} onPress={() => setExact(true)} />
      </ChipRow>
      {exact ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {smallInput('Hours', String(Math.floor(minutes / 60)), (v) => setMinutes((num(v) ?? 0) * 60 + (minutes % 60)), 'h')}
          {smallInput('Minutes', String(minutes % 60), (v) => setMinutes(Math.floor(minutes / 60) * 60 + Math.min(59, num(v) ?? 0)), 'min')}
        </View>
      ) : null}

      <SectionLabel>Intensity</SectionLabel>
      <ChipRow>
        {(['easy', 'moderate', 'hard'] as const).map((i) => (
          <Chip key={i} label={i[0].toUpperCase() + i.slice(1)} selected={intensity === i} onPress={() => setIntensity(i)} />
        ))}
      </ChipRow>

      <SectionLabel>When</SectionLabel>
      <ChipRow>
        {[-1, 0, 1, 2].map((n) => {
          const d = addDays(t0, n);
          return <Chip key={d} label={n === 0 ? 'Today' : n === -1 ? 'Yesterday' : n === 1 ? 'Tomorrow' : formatDay(d, { weekday: 'short', day: 'numeric' })} selected={date === d} onPress={() => setDate(d)} />;
        })}
      </ChipRow>
      <DateField label="Or pick a date" value={date} onChange={setDate} />
      <TimeField label="Starts (optional, shows it in the calendar)" value={time} placeholder="Add a start time" defaultValue="18:00" onChange={(v) => setRange(v, endTime && endTime > v ? endTime : undefined)} onClear={() => setRange(undefined, undefined)} />
      {time ? (
        <TimeField label="Ends (optional)" value={endTime} placeholder="Add a finish time" defaultValue={addMinutes(time, minutes)} onChange={(v) => setRange(time, v)} onClear={() => setEndTime(undefined)} />
      ) : null}
      {time && endTime && endTime <= time ? <Text style={{ color: t.warning, fontSize: 13 }}>The finish time is before the start.</Text> : null}

      <Pressable onPress={() => setDetails(!details)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
        <Ionicons name={details ? 'chevron-down' : 'chevron-forward'} size={18} color={t.accent} />
        <Text style={{ color: t.accent, fontSize: 16, fontWeight: '700' }}>More details (optional)</Text>
      </Pressable>
      {details ? (
        <Card>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {smallInput('Distance', distance, setDistance, 'km')}
            {smallInput('Calories', kcal, setKcal, 'kcal')}
            {smallInput('Avg heart rate', hr, setHr, 'bpm')}
          </View>
          {!kcal ? <Text style={{ color: ct.muted, fontSize: 12 }}>Leave calories empty and we estimate about {estimateBurned(typingOther ? 'other' : type, minutes, intensity)} kcal.</Text> : null}
          <Text style={{ color: ct.muted, fontSize: 12, fontWeight: '700' }}>How hard did it feel? (1 = very easy, 10 = max)</Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <Pressable key={n} onPress={() => setEffort(effort === n ? undefined : n)} style={{ flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center', backgroundColor: effort === n ? ct.accent : ct.cardAlt }}>
                <Text style={{ color: effort === n ? '#fff' : ct.text, fontWeight: '700' }}>{n}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ color: ct.muted, fontSize: 12, fontWeight: '700', marginTop: 6 }}>Exercises (sets × reps × weight)</Text>
          {exercises.map((ex, i) => {
            const update = (patch: Partial<Exercise>) => setExercises(exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)));
            return (
              <View key={i} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <TextInput value={ex.name} onChangeText={(v) => update({ name: v })} placeholder="Exercise, e.g. Squats" placeholderTextColor={ct.muted} style={{ flex: 1, color: ct.text, fontSize: 15, backgroundColor: ct.cardAlt, borderRadius: radius.sm, padding: 10 }} />
                  <Pressable onPress={() => setExercises(exercises.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel="Remove exercise">
                    <Ionicons name="close-circle" size={22} color={ct.muted} />
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {smallInput('Sets', ex.sets?.toString() ?? '', (v) => update({ sets: num(v) }), '')}
                  {smallInput('Reps', ex.reps?.toString() ?? '', (v) => update({ reps: num(v) }), '')}
                  {smallInput('Weight', ex.kg?.toString() ?? '', (v) => update({ kg: num(v) }), 'kg')}
                </View>
              </View>
            );
          })}
          <Button kind="soft" icon="add" label="Add exercise" onPress={() => setExercises([...exercises, { name: '' }])} />
        </Card>
      ) : null}

      <Field label="Note (optional)" placeholder="How did it go?" value={note} onChangeText={setNote} />

      {existing ? (
        <Button
          kind="plain"
          icon="trash-outline"
          label="Delete workout"
          onPress={() => {
            removeFromDevice(existing.deviceEventId);
            useStore.getState().removeWorkout(existing.id);
            router.back();
          }}
        />
      ) : null}
    </ModalScreen>
  );
}
