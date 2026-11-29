import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { today } from '../lib/dates';
import { Meal, useStore } from '../state/store';
import { Chip, ChipRow, SectionLabel } from '../ui/components';
import { Field, ModalScreen } from '../ui/Modal';

const SLOTS: Meal['slot'][] = ['breakfast', 'lunch', 'dinner', 'snack'];

function defaultSlot(): Meal['slot'] {
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 21 ? 'dinner' : 'snack';
}

export default function NewMeal() {
  const params = useLocalSearchParams<{ date?: string; slot?: Meal['slot'] }>();
  const [slot, setSlot] = useState<Meal['slot']>(params.slot ?? defaultSlot());
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const addMeal = useStore((s) => s.addMeal);
  // Recently logged meals become one-tap suggestions.
  const meals = useStore((s) => s.meals);
  const recent = useMemo(() => [...new Map(meals.slice().reverse().map((m) => [m.name, m])).values()].slice(0, 6), [meals]);

  const save = () => {
    const n = parseInt(kcal, 10);
    addMeal({ date: params.date ?? today(), slot, name: name.trim(), kcal: isNaN(n) ? undefined : n });
  };

  return (
    <ModalScreen title="Log meal" onSave={name.trim() ? save : undefined}>
      <ChipRow>
        {SLOTS.map((s) => (
          <Chip key={s} label={s[0].toUpperCase() + s.slice(1)} selected={slot === s} onPress={() => setSlot(s)} />
        ))}
      </ChipRow>
      <Field label="What did you eat?" placeholder="e.g. Lentil salad" value={name} onChangeText={setName} autoFocus />
      <Field label="Calories (optional)" placeholder="kcal" value={kcal} onChangeText={setKcal} keyboardType="number-pad" />
      {recent.length ? (
        <>
          <SectionLabel>Recent</SectionLabel>
          <ChipRow>
            {recent.map((m) => (
              <Chip
                key={m.id}
                label={m.kcal ? `${m.name} · ${m.kcal}` : m.name}
                onPress={() => {
                  setName(m.name);
                  setKcal(m.kcal ? String(m.kcal) : '');
                }}
              />
            ))}
          </ChipRow>
        </>
      ) : null}
    </ModalScreen>
  );
}
