import { useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { today } from '../lib/dates';
import { Meal, useStore } from '../state/store';
import { View } from 'react-native';
import { Text } from '../ui/Text';
import { Chip, ChipRow, SectionLabel } from '../ui/components';
import { useTheme } from '../ui/theme';
import { Field, ModalScreen } from '../ui/Modal';

const SLOTS: Meal['slot'][] = ['breakfast', 'lunch', 'dinner', 'snack'];

function defaultSlot(): Meal['slot'] {
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 21 ? 'dinner' : 'snack';
}

export default function NewMeal() {
  const t = useTheme();
  const params = useLocalSearchParams<{ date?: string; slot?: Meal['slot'] }>();
  const [slot, setSlot] = useState<Meal['slot']>(params.slot ?? defaultSlot());
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const addMeal = useStore((s) => s.addMeal);
  // Recently logged meals become one-tap suggestions.
  const meals = useStore((s) => s.meals);
  const recent = useMemo(() => [...new Map(meals.slice().reverse().map((m) => [m.name, m])).values()].slice(0, 6), [meals]);

  const save = () => {
    const n = (v: string) => {
      const x = parseFloat(v.replace(',', '.'));
      return isNaN(x) ? undefined : Math.round(x);
    };
    addMeal({ date: params.date ?? today(), slot, name: name.trim(), kcal: n(kcal), protein: n(protein), carbs: n(carbs), fat: n(fat) });
  };

  return (
    <ModalScreen title="Log meal" onSave={name.trim() ? save : undefined}>
      <ChipRow>
        {SLOTS.map((s) => (
          <Chip key={s} label={s[0].toUpperCase() + s.slice(1)} selected={slot === s} onPress={() => setSlot(s)} />
        ))}
      </ChipRow>
      <Field label="What did you eat?" placeholder="e.g. Lentil salad" value={name} onChangeText={setName} autoFocus />
      <Field label="Calories" placeholder="kcal" value={kcal} onChangeText={setKcal} keyboardType="numbers-and-punctuation" returnKeyType="done" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field label="Protein (g)" placeholder="–" value={protein} onChangeText={setProtein} keyboardType="numbers-and-punctuation" returnKeyType="done" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Carbs (g)" placeholder="–" value={carbs} onChangeText={setCarbs} keyboardType="numbers-and-punctuation" returnKeyType="done" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Fat (g)" placeholder="–" value={fat} onChangeText={setFat} keyboardType="numbers-and-punctuation" returnKeyType="done" />
        </View>
      </View>
      <Text style={{ color: t.muted, fontSize: 12, marginTop: -8 }}>Optional. You will find these values on the food label.</Text>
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
                  setProtein(m.protein ? String(m.protein) : '');
                  setCarbs(m.carbs ? String(m.carbs) : '');
                  setFat(m.fat ? String(m.fat) : '');
                }}
              />
            ))}
          </ChipRow>
        </>
      ) : null}
    </ModalScreen>
  );
}
