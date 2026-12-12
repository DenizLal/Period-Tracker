import React from 'react';
import { Switch, View } from 'react-native';
import { Text, TextInput } from './Text';
import { ACTIVITY, Activity, NutritionProfile, WeightGoal, computePlan, weeklyLoss } from '../lib/nutrition';
import { Body, Card, Chip, ChipRow, Row } from './components';
import { radius, useCardTheme, useTheme } from './theme';

export const DEFAULT_PROFILE: NutritionProfile = { sex: 'female', age: 30, heightCm: 168, weightKg: 65, activity: 'light', goal: 'maintain', pace: 0.5, addExercise: true, lutealFlex: false };

const GOALS: { v: WeightGoal; label: string }[] = [
  { v: 'lose', label: 'Lose weight' },
  { v: 'maintain', label: 'Keep my weight' },
  { v: 'gain', label: 'Gain weight / muscle' },
];

function NumberInput({ label, value, unit, onChange }: { label: string; value?: number; unit: string; onChange: (n: number | undefined) => void }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={{ color: t.muted, fontSize: 12, fontWeight: '700' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.cardAlt, borderRadius: radius.sm, paddingHorizontal: 12 }}>
        <TextInput
          defaultValue={value?.toString()}
          onChangeText={(v) => {
            const n = parseFloat(v.replace(',', '.'));
            onChange(isNaN(n) ? undefined : n);
          }}
          keyboardType="numbers-and-punctuation" returnKeyType="done"
          placeholder="–"
          placeholderTextColor={t.muted}
          style={{ flex: 1, color: t.text, fontSize: 17, fontWeight: '600', paddingVertical: 11 }}
        />
        <Text style={{ color: t.muted }}>{unit}</Text>
      </View>
    </View>
  );
}

/** Questions for the calorie & protein plan, with a live preview of the result. */
export function NutritionForm({ value, onChange }: { value: NutritionProfile; onChange: (p: NutritionProfile) => void }) {
  const t = useCardTheme();
  const st = useTheme();
  const set = (patch: Partial<NutritionProfile>) => onChange({ ...value, ...patch });
  const valid = isProfileValid(value);
  const plan = valid ? computePlan(value) : undefined;
  const [custom, setCustom] = React.useState(value.goal === 'lose' && ![0.25, 0.5, 0.75].includes(value.pace));
  const [input, setInput] = React.useState(String(value.pace));
  const paces = value.goal === 'gain' ? [0.25, 0.5] : [0.25, 0.5, 0.75];

  return (
    <View style={{ gap: 14 }}>
      <Card>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>Your goal</Text>
        <ChipRow>
          {GOALS.map((g) => (
            <Chip key={g.v} label={g.label} selected={value.goal === g.v} onPress={() => {
              if (value.goal === g.v) return;
              setCustom(false);
              set({ goal: g.v, pace: 0.5 });
            }} />
          ))}
        </ChipRow>
        {value.goal !== 'maintain' ? (
          <>
            <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>How fast?</Text>
            <ChipRow>
              {paces.map((p) => (
                <Chip key={p} label={`${p.toString().replace('.', ',')} kg / week${p === 0.5 ? ' (recommended)' : ''}`} selected={!custom && value.pace === p} onPress={() => { setCustom(false); set({ pace: p }); }} />
              ))}
              {value.goal === 'lose' && <Chip label="Custom" selected={custom} onPress={() => {
                if (!custom) setInput(String(value.pace));
                setCustom(true);
              }} />}
            </ChipRow>
            {custom && value.goal === 'lose' && <>
              <Body>Weekly weight loss (kg)</Body>
              <TextInput accessibilityLabel="Weekly weight loss (kg)" keyboardType="decimal-pad"
                style={{ backgroundColor: t.cardAlt, color: t.text, padding: 12, borderRadius: radius.sm, fontSize: 17 }}
                value={input} onChangeText={text => { setInput(text); set({ pace: weeklyLoss(text) }); }} />
              {!value.pace && <Body>Enter more than 0 and up to 1 kg per week.</Body>}
            </>}
          </>
        ) : null}
      </Card>

      <Card>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>About you</Text>
        <ChipRow>
          <Chip label="Female" selected={value.sex === 'female'} onPress={() => set({ sex: 'female' })} />
          <Chip label="Male" selected={value.sex === 'male'} onPress={() => set({ sex: 'male' })} />
        </ChipRow>
        <Text style={{ color: t.muted, fontSize: 12 }}>Used only for the calorie formula, which differs by body.</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <NumberInput label="Age" value={value.age} unit="yrs" onChange={(n) => set({ age: n ?? 0 })} />
          <NumberInput label="Height" value={value.heightCm} unit="cm" onChange={(n) => set({ heightCm: n ?? 0 })} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <NumberInput label="Weight" value={value.weightKg} unit="kg" onChange={(n) => set({ weightKg: n ?? 0 })} />
          {value.goal !== 'maintain' ? <NumberInput label="Goal weight (optional)" value={value.targetWeightKg} unit="kg" onChange={(n) => set({ targetWeightKg: n })} /> : <View style={{ flex: 1 }} />}
        </View>
      </Card>

      <Card>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>How active are you?</Text>
        <ChipRow>
          {(Object.keys(ACTIVITY) as Activity[]).map((a) => (
            <Chip key={a} label={ACTIVITY[a].label} selected={value.activity === a} onPress={() => set({ activity: a })} />
          ))}
        </ChipRow>
        <Text style={{ color: t.muted, fontSize: 13 }}>{ACTIVITY[value.activity].desc}</Text>
      </Card>

      <Card>
        <Row title="Add workout calories" subtitle="Calories burned in workouts are added to your budget for that day" right={<Switch value={value.addExercise} onValueChange={(v) => set({ addExercise: v })} trackColor={{ true: t.accent }} thumbColor="#fff" />} />
        {value.sex !== 'male' && <Row
          title="A little extra before my period"
          subtitle="+100 kcal in the luteal phase, when hunger and resting energy use are slightly higher"
          right={<Switch value={value.lutealFlex} onValueChange={(v) => set({ lutealFlex: v })} trackColor={{ true: t.accent }} thumbColor="#fff" />}
        />}
      </Card>

      {plan ? (
        <Card style={{ backgroundColor: t.accentSoft, borderColor: 'transparent' }}>
          <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Your daily plan</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Text style={{ color: t.accent, fontSize: 34, fontWeight: '800' }}>{plan.kcal}</Text>
            <Text style={{ color: t.text, fontSize: 16 }}>kcal per day</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              ['Protein', plan.protein],
              ['Carbs', plan.carbs],
              ['Fat', plan.fat],
            ].map(([l, g]) => (
              <View key={l} style={{ flex: 1, backgroundColor: t.card, borderRadius: 12, padding: 10 }}>
                <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>{g} g</Text>
                <Text style={{ color: t.muted, fontSize: 12 }}>{l}</Text>
              </View>
            ))}
          </View>
          <Text style={{ color: t.muted, fontSize: 12 }}>
            Your body uses about {plan.tdee} kcal a day ({plan.bmr} at rest). Calculated with the Mifflin–St Jeor formula. Protein supports muscle while you train.
          </Text>
          {plan.warning ? <Body style={{ color: t.warning, fontWeight: '600' }}>{plan.warning}</Body> : null}
        </Card>
      ) : (
        <Body muted>Enter your age, height and weight to see your plan.</Body>
      )}
      <Text style={{ color: st.muted, fontSize: 12 }}>
        These are estimates to guide you, not medical advice. If you are pregnant, breastfeeding, have a medical condition or a history of eating disorders, please ask a doctor or dietitian first.
      </Text>
    </View>
  );
}

export function isProfileValid(p: NutritionProfile) {
  return (p.goal !== 'lose' || (p.pace > 0 && p.pace <= 1)) && p.age >= 14 && p.age <= 100 && p.heightCm >= 120 && p.heightCm <= 230 && p.weightKg >= 30 && p.weightKg <= 300;
}
