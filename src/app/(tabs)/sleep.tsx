import React, { useState } from 'react';
import { addDays, formatNumeric, today } from '../../lib/dates';
import { bedtimeStats, durations, milestones, SleepSession, timestamp, validSession } from '../../lib/sleep';
import { uid, useStore } from '../../state/store';
import { Body, Button, Card, Chip, ChipRow, Header, Screen, SectionLabel } from '../../ui/components';
import { TimeField } from '../../ui/TimeField';
import { DateField } from '../../ui/DateField';
import { TextInput } from '../../ui/Text';
import { useTheme } from '../../ui/theme';

const labels = {
  bed: 'Bedtime',
  asleep: 'Fell asleep',
  wake: 'Woke up',
  rise: 'Out of bed',
  dreams: 'Dreams and nightmares',
  symptoms: 'Sleep symptoms',
  notes: 'Notes',
};
const blank = (): SleepSession => ({ id: uid(), date: today(), nap: false, source: 'manual', awakenings: [] });

export default function Sleep() {
  const t = useTheme();
  const { sessions, saveSession, deleteSession, settings, updateSettings } = useStore();
  const [entry, edit] = useState<SleepSession | null>(null);
  const [offsets, setOffsets] = useState(false);
  const [awake, setAwake] = useState('');
  const [error, setError] = useState(false);
  const [pendingDelete, confirmDelete] = useState<string>();
  const [days, setDays] = useState(7);
  const start = addDays(today(), 1 - days);
  const history = sessions.slice().sort((a, b) => b.date.localeCompare(a.date));
  const recent = history.filter((s) => s.date >= start && s.date <= today());
  const bedtime = bedtimeStats(recent);
  const previous = bedtimeStats(history.filter((s) => s.date < start && s.date >= addDays(start, -days)));
  const totals = new Map<string, number>();
  for (const s of recent) {
    const n = durations(s).sleep;
    if (n !== undefined) totals.set(s.date, (totals.get(s.date) ?? 0) + n);
  }
  for (const s of recent) if (durations(s).sleep === undefined) totals.delete(s.date);
  function open(s: SleepSession) {
    edit({ ...s });
    setAwake(s.awakenings.join(', '));
    setError(false);
  }
  function save() {
    if (!entry) return;
    const s = { ...entry, awakenings: awake.trim() ? awake.split(',').map((x) => (x.trim() ? Number(x) : NaN)) : [] };
    for (const k of milestones) {
      if (s[k] && !(s[k] = timestamp(s[k]!))) {
        setError(true);
        return;
      }
    }
    const overlaps = sessions.some(
      (other) =>
        other.id !== s.id &&
        s.asleep &&
        s.wake &&
        other.asleep &&
        other.wake &&
        Date.parse(s.asleep) < Date.parse(other.wake) &&
        Date.parse(other.asleep) < Date.parse(s.wake),
    );
    if (overlaps || !validSession(s)) {
      setError(true);
      return;
    }
    saveSession(s);
    edit(null);
  }
  function field(label: string, value: string, change: (v: string) => void, placeholder?: string) {
    return (
      <React.Fragment key={label}>
        <Body>{label}</Body>
        <TextInput
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor={t.muted}
          style={{ color: t.text, borderBottomWidth: 1, borderColor: t.border, padding: 8 }}
          value={value}
          onChangeText={change}
        />
      </React.Fragment>
    );
  }
  return (
    <Screen>
      <Header title="Sleep" />
      {entry ? (
        <Card>
          <DateField label="Log date" value={entry.date} onChange={(date) => edit({ ...entry, date })} />
          <Chip label="Nap" selected={entry.nap} onPress={() => edit({ ...entry, nap: !entry.nap })} />
          <Chip label="UTC offsets" selected={offsets} onPress={() => setOffsets(!offsets)} />
          {milestones.map((k) => {
            if (offsets)
              return field(labels[k], entry[k] ?? '', (v) => edit({ ...entry, [k]: v }), entry.date + ' HH:MM±HH:MM');
            const value = entry[k];
            const date =
              value?.slice(0, 10) ||
              (!entry.nap && (k === 'bed' || k === 'asleep') ? addDays(entry.date, -1) : entry.date);
            return (
              <React.Fragment key={k}>
                <TimeField
                  label={labels[k]}
                  value={value?.slice(11, 16)}
                  defaultValue={k === 'bed' || k === 'asleep' ? '22:00' : '07:00'}
                  onClear={() => edit({ ...entry, [k]: undefined })}
                  onChange={(time) => edit({ ...entry, [k]: date + 'T' + time })}
                />
                {value && (
                  <DateField value={date} onChange={(d) => edit({ ...entry, [k]: d + 'T' + value.slice(11, 16) })} />
                )}
              </React.Fragment>
            );
          })}
          {field('Minutes per awakening', awake, setAwake, '5, 10')}
          {(['quality', 'energy'] as const).map((k) => (
            <React.Fragment key={k}>
              <Body>{k === 'quality' ? 'Sleep quality' : 'Morning energy'}</Body>
              <ChipRow>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Chip
                    key={n}
                    label={String(n)}
                    selected={entry[k] === n}
                    onPress={() => edit({ ...entry, [k]: entry[k] === n ? undefined : n })}
                  />
                ))}
              </ChipRow>
            </React.Fragment>
          ))}
          {(['dreams', 'symptoms', 'notes'] as const).map((k) =>
            field(labels[k], entry[k] ?? '', (v) => edit({ ...entry, [k]: v })),
          )}
          {error && <Body>Check the dates, time order and awakening durations.</Body>}
          <Button label="Save" onPress={save} />
          <Button kind="plain" label="Cancel" onPress={() => edit(null)} />
        </Card>
      ) : (
        <Button label="Log sleep" icon="moon-outline" onPress={() => open(blank())} />
      )}
      <SectionLabel>Sleep goal</SectionLabel>
      <ChipRow>
        {[6, 7, 8, 9, 10].map((n) => (
          <Chip
            key={n}
            label={n + ' h'}
            selected={(settings.sleepGoal ?? 8) === n}
            onPress={() => updateSettings({ sleepGoal: n })}
          />
        ))}
      </ChipRow>
      <SectionLabel>Sleep analysis</SectionLabel>
      <ChipRow>
        {[7, 30, 365].map((n) => (
          <Chip key={n} label={String(n) + ' d'} selected={days === n} onPress={() => setDays(n)} />
        ))}
      </ChipRow>
      <Card>
        <Body>Average daily sleep</Body>
        <Body>
          {totals.size
            ? (Array.from(totals.values()).reduce((a, b) => a + b, 0) / totals.size / 60).toFixed(1) + ' h'
            : '—'}
        </Body>
      </Card>
      <Card>
        <Body>Average bedtime</Body>
        <Body>{bedtime?.clock ?? '—'}</Body>
        <Body>Previous period</Body>
        <Body>{previous?.clock ?? '—'}</Body>
        <Body>Bedtime variability</Body>
        <Body>{bedtime?.spread ?? '—'} min</Body>
      </Card>
      <SectionLabel>History</SectionLabel>
      {history.map((s) => (
        <Card key={s.id}>
          <Body>{formatNumeric(s.date)}</Body>
          <Body>{s.nap ? 'Nap' : 'Sleep'}</Body>
          <Body>{labels.bed}</Body>
          <Body>{s.bed ?? '—'}</Body>
          <Body>Sleep duration</Body>
          <Body>{durations(s).sleep ?? '—'} min</Body>
          <Body>Time in bed</Body>
          <Body>{durations(s).bed ?? '—'} min</Body>
          <ChipRow>
            <Chip label="Edit" onPress={() => open(s)} />
            <Chip
              label={pendingDelete === s.id ? 'Confirm deletion' : 'Delete'}
              onPress={() => {
                if (pendingDelete === s.id) {
                  deleteSession(s.id);
                  confirmDelete(undefined);
                } else confirmDelete(s.id);
              }}
            />
          </ChipRow>
        </Card>
      ))}
    </Screen>
  );
}
