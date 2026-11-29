import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { addDays, formatDay, today } from '../lib/dates';
import { Workout, useStore } from '../state/store';
import { Chip, ChipRow, SectionLabel } from '../ui/components';
import { Field, ModalScreen, isValidDate } from '../ui/Modal';

const TYPES: { v: Workout['type']; label: string }[] = [
  { v: 'cardio', label: 'Cardio' },
  { v: 'strength', label: 'Strength' },
  { v: 'yoga', label: 'Yoga' },
  { v: 'stretching', label: 'Stretching' },
  { v: 'swimming', label: 'Swimming' },
  { v: 'walking', label: 'Walking' },
  { v: 'other', label: 'Other' },
];
const MINUTES = [15, 20, 30, 45, 60, 90];

export default function NewWorkout() {
  const params = useLocalSearchParams<{ date?: string }>();
  const t0 = today();
  const [date, setDate] = useState(params.date ?? t0);
  const [type, setType] = useState<Workout['type']>('cardio');
  const [minutes, setMinutes] = useState(30);
  const [intensity, setIntensity] = useState<Workout['intensity']>('moderate');
  const [note, setNote] = useState('');
  const addWorkout = useStore((s) => s.addWorkout);
  const isPlan = date > t0;

  const save = () => {
    if (!isValidDate(date)) return Alert.alert('Please enter the date as YYYY-MM-DD.');
    addWorkout({ date, type, minutes, intensity, note: note.trim() || undefined, done: !isPlan });
  };

  return (
    <ModalScreen title={isPlan ? 'Plan workout' : 'Log workout'} onSave={save} saveLabel={isPlan ? 'Plan' : 'Save'}>
      <SectionLabel>Type</SectionLabel>
      <ChipRow>
        {TYPES.map((x) => (
          <Chip key={x.v} label={x.label} selected={type === x.v} onPress={() => setType(x.v)} />
        ))}
      </ChipRow>
      <SectionLabel>Duration</SectionLabel>
      <ChipRow>
        {MINUTES.map((m) => (
          <Chip key={m} label={`${m} min`} selected={minutes === m} onPress={() => setMinutes(m)} />
        ))}
      </ChipRow>
      <SectionLabel>Intensity</SectionLabel>
      <ChipRow>
        {(['easy', 'moderate', 'hard'] as const).map((i) => (
          <Chip key={i} label={i[0].toUpperCase() + i.slice(1)} selected={intensity === i} onPress={() => setIntensity(i)} />
        ))}
      </ChipRow>
      <SectionLabel>When</SectionLabel>
      <ChipRow>
        {[-1, 0, 1, 2, 3].map((n) => {
          const d = addDays(t0, n);
          return <Chip key={d} label={n === 0 ? 'Today' : n === -1 ? 'Yesterday' : n === 1 ? 'Tomorrow' : formatDay(d, { weekday: 'short', day: 'numeric' })} selected={date === d} onPress={() => setDate(d)} />;
        })}
      </ChipRow>
      <Field label="Note (optional)" placeholder="e.g. 5 km run, leg day" value={note} onChangeText={setNote} />
    </ModalScreen>
  );
}
