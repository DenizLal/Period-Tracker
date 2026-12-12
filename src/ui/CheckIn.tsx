import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput } from './Text';
import type { Phase } from '../lib/cycle';
import type { ISODate } from '../lib/dates';
import type { Flow } from '../lib/periods';
import { occurrences } from '../lib/reminders';
import { useStore } from '../state/store';
import { Chip, ChipRow, IconName } from './components';
import { useTheme } from './theme';
import { formatTime } from './TimeField';

const FLOWS: { value: Flow; label: string }[] = [
  { value: 'spotting', label: 'Spotting' },
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' },
];
/** "+ Add your own" chip that turns into a small text box. */
function AddOwn({ placeholder, onAdd }: { placeholder: string; onAdd: (v: string) => void }) {
  const t = useTheme();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  if (!editing) return <Chip label="Add your own" icon="add" onPress={() => setEditing(true)} color={t.muted} />;
  const submit = () => {
    const v = text.trim().replace(/^./, (c) => c.toUpperCase());
    if (v) onAdd(v);
    setText('');
    setEditing(false);
  };
  return (
    <TextInput
      autoFocus
      value={text}
      onChangeText={setText}
      onSubmitEditing={submit}
      onBlur={submit}
      placeholder={placeholder}
      placeholderTextColor={t.muted}
      returnKeyType="done"
      maxLength={30}
      style={{ minWidth: 150, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: t.accent, color: t.text, fontSize: 14 }}
    />
  );
}

const PAIN = ['None', 'Mild', 'Moderate', 'Strong', 'Severe'];
const ENERGY: { v: number; label: string; icon: IconName }[] = [
  { v: 1, label: 'Exhausted', icon: 'battery-dead' },
  { v: 2, label: 'Low', icon: 'battery-half' },
  { v: 3, label: 'OK', icon: 'battery-half' },
  { v: 4, label: 'Good', icon: 'battery-full' },
  { v: 5, label: 'Great', icon: 'flash' },
];
export const MOODS = [
  'Happy', 'Calm', 'Content', 'Confident', 'Motivated', 'Energetic', 'Hyper-focused', 'Creative', 'Social',
  'Sensitive', 'Emotional', 'Impatient', 'Irritable', 'Distracted', 'Restless', 'Anxious', 'Stressed', 'Overwhelmed',
  'Sad', 'Lonely', 'Unmotivated', 'Foggy',
];
export const SYMPTOMS = [
  'Cramps', 'Bloating', 'Headache', 'Migraine', 'Cravings', 'Acne', 'Tender breasts', 'Backache', 'Joint pain',
  'Nausea', 'Dizziness', 'Fatigue', 'Poor sleep', 'Constipation', 'Diarrhea', 'Hot flashes', 'Chills', 'Low libido',
];

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>{label}</Text>
      {children}
    </View>
  );
}

/**
 * Tap-only check-in. The order adapts: during a period, flow and pain come
 * first; otherwise energy and mood. `compact` shows just the essentials.
 */
export function CheckIn({ date, phase, compact }: { date: ISODate; phase?: Phase; compact?: boolean }) {
  const t = useTheme();
  const log = useStore((s) => s.logs[date]) ?? {};
  const modules = useStore((s) => s.settings.modules);
  const reminders = useStore((s) => s.reminders);
  const toggleDone = useStore((s) => s.toggleReminderDone);
  const updateLog = useStore((s) => s.updateLog);
  const toggle = useStore((s) => s.toggleInList);
  const updateSettings = useStore((s) => s.updateSettings);
  const customMoods = useStore((s) => s.settings.customMoods);
  const customSymptoms = useStore((s) => s.settings.customSymptoms);

  const flow = (
    <Group key="flow" label="Bleeding">
      <ChipRow>
        <Chip label="None" selected={!!log.noBleeding && !log.flow} onPress={() => updateLog(date, { flow: undefined, noBleeding: !log.noBleeding })} color={t.muted} />
        {FLOWS.map((f) => (
          <Chip key={f.value} label={f.label} selected={log.flow === f.value} color={t.phase.period} onPress={() => updateLog(date, { noBleeding: undefined, flow: log.flow === f.value ? undefined : f.value })} />
        ))}
      </ChipRow>
    </Group>
  );
  const pain = (
    <Group key="pain" label="Pain / cramps">
      <ChipRow>
        {PAIN.map((p, i) => (
          <Chip key={p} label={p} selected={(log.pain ?? -1) === i} onPress={() => updateLog(date, { pain: log.pain === i ? undefined : i })} />
        ))}
      </ChipRow>
    </Group>
  );
  const energy = (
    <Group key="energy" label="Energy">
      <ChipRow>
        {ENERGY.map((e) => (
          <Chip key={e.v} label={e.label} icon={e.icon} selected={log.energy === e.v} onPress={() => updateLog(date, { energy: log.energy === e.v ? undefined : e.v })} />
        ))}
      </ChipRow>
    </Group>
  );
  const mood = (
    <Group key="mood" label="Mood">
      <ChipRow>
        {(compact ? [...MOODS.slice(0, 8), ...(log.mood ?? []).filter((m) => !MOODS.slice(0, 8).includes(m))] : [...MOODS, ...customMoods]).map((m) => (
          <Chip key={m} label={m} selected={log.mood?.includes(m)} onPress={() => toggle(date, 'mood', m)} />
        ))}
        {compact ? <Chip label="More moods" icon="ellipsis-horizontal" color={t.muted} onPress={() => router.push(`/day/${date}`)} /> : null}
        {compact ? null : <AddOwn
          placeholder="Your own mood"
          onAdd={(v) => {
            if (!customMoods.includes(v) && !MOODS.includes(v)) updateSettings({ customMoods: [...customMoods, v] });
            if (!log.mood?.includes(v)) toggle(date, 'mood', v);
          }}
        />}
      </ChipRow>
    </Group>
  );
  const symptoms = (
    <Group key="symptoms" label="Symptoms">
      <ChipRow>
        <Chip label="Symptom-free day" selected={log.symptomFree} onPress={() => updateLog(date,{ symptoms: [], symptomFree: !log.symptomFree })} />
        {[...SYMPTOMS, ...customSymptoms].map((m) => (
          <Chip key={m} label={m} selected={log.symptoms?.includes(m)} onPress={() => toggle(date, 'symptoms', m)} />
        ))}
        <AddOwn
          placeholder="Your own symptom"
          onAdd={(v) => {
            if (!customSymptoms.includes(v) && !SYMPTOMS.includes(v)) updateSettings({ customSymptoms: [...customSymptoms, v] });
            if (!log.symptoms?.includes(v)) toggle(date, 'symptoms', v);
          }}
        />
      </ChipRow>
    </Group>
  );

  const male = useStore(state => state.settings.male);
  const onPeriod = phase === 'period' || !!log.flow;
  const ordered = male ? [energy, mood, symptoms, pain] : onPeriod ? [flow, pain, energy, mood, symptoms] : [energy, mood, flow, symptoms, pain];
  const groups = compact ? ordered.slice(0, 3) : ordered;

  const extras: React.ReactNode[] = [];
  if (!compact) {
    // Pills and supplements due this day (set up in the Reminders tab).
    const due = occurrences(
      reminders.filter((r) => r.kind !== 'other'),
      date,
    );
    if (due.length) {
      extras.push(
        <Group key="meds" label="Pills & supplements">
          <ChipRow>
            {due.map((o) => (
              <Chip
                key={o.reminder.id + o.time}
                label={`${o.done ? '✓ ' : ''}${o.reminder.title}${o.reminder.times.length > 1 ? ` ${formatTime(o.time)}` : ''}`}
                selected={o.done}
                color={t.success}
                onPress={() => toggleDone(o.reminder.id, date, o.time)}
              />
            ))}
          </ChipRow>
        </Group>,
      );
    }
    if (!male && modules.lhTests) {
      extras.push(
        <Group key="lh" label="Ovulation (LH) test">
          <ChipRow>
            <Chip label="Positive" selected={log.lh === 'positive'} color={t.phase.ovulation} onPress={() => updateLog(date, { lh: log.lh === 'positive' ? undefined : 'positive' })} />
            <Chip label="Negative" selected={log.lh === 'negative'} color={t.muted} onPress={() => updateLog(date, { lh: log.lh === 'negative' ? undefined : 'negative' })} />
          </ChipRow>
        </Group>,
      );
    }
    if (modules.temperature) {
      extras.push(
        <Group key="temp" label="Morning temperature (°C)">
          <TextInput
            keyboardType="numbers-and-punctuation" returnKeyType="done"
            placeholder="36.5"
            placeholderTextColor={t.muted}
            defaultValue={log.temperature?.toString()}
            onEndEditing={(e) => {
              const v = parseFloat(e.nativeEvent.text.replace(',', '.'));
              updateLog(date, { temperature: isNaN(v) ? undefined : v });
            }}
            style={{ backgroundColor: t.cardAlt, color: t.text, borderRadius: 12, padding: 12, fontSize: 16, width: 120 }}
          />
        </Group>,
      );
    }
    if (modules.sexLog) {
      extras.push(
        <Group key="sex" label="Sex">
          <ChipRow>
            <Chip label="Protected" selected={log.sex === 'protected'} onPress={() => updateLog(date, { sex: log.sex === 'protected' ? undefined : 'protected' })} />
            <Chip label="Unprotected" selected={log.sex === 'unprotected'} onPress={() => updateLog(date, { sex: log.sex === 'unprotected' ? undefined : 'unprotected' })} />
          </ChipRow>
        </Group>,
      );
    }
  }

  return <View style={{ gap: 16 }}>{[...groups, ...extras]}</View>;
}
