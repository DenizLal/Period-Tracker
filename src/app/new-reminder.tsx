import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Switch, View } from 'react-native';
import { Text } from '../ui/Text';
import { addMinutes } from '../state/useAgenda';
import { today } from '../lib/dates';
import { KIND_DEFAULT_TITLE, KIND_LABEL, ReminderKind, Repeat, WEEKDAY_SHORT, WEEK_ORDER } from '../lib/reminders';
import { requestPermission } from '../lib/notifications';
import { useStore } from '../state/store';
import { Button, Card, Chip, ChipRow, SectionLabel } from '../ui/components';
import { DateField } from '../ui/DateField';
import { Field, ModalScreen } from '../ui/Modal';
import { reminderLook } from '../ui/reminderLook';
import { TimeField } from '../ui/TimeField';
import { useCardTheme, useTheme } from '../ui/theme';

const QUICK: Record<ReminderKind, string[]> = {
  pill: ['Birth control pill', 'Thyroid', 'Antibiotic', 'Painkiller', 'Allergy'],
  supplement: ['Vitamin D', 'Iron', 'Magnesium', 'Omega-3', 'Folic acid', 'Calcium', 'Zinc', 'B12'],
  other: ['Drink water', 'Stretch', 'Skincare', 'Bedtime'],
};

/** Create a reminder, or edit one when opened with ?id=. */
export default function NewReminder() {
  const t = useTheme();
  const ct = useCardTheme();
  const params = useLocalSearchParams<{ id?: string; kind?: ReminderKind; title?: string }>();
  const existing = useStore((s) => s.reminders.find((r) => r.id === params.id));
  const [kind, setKind] = useState<ReminderKind>(existing?.kind ?? params.kind ?? 'supplement');
  const [title, setTitle] = useState(existing?.title ?? params.title ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? 'daily');
  const [weekdays, setWeekdays] = useState<number[]>(existing?.weekdays ?? [1, 3, 5]);
  const [start, setStart] = useState(existing?.start ?? today());
  const [times, setTimes] = useState<string[]>(existing?.times ?? [kind === 'pill' ? '09:00' : '08:00']);
  const [notify, setNotify] = useState(existing?.notify ?? true);
  const { addReminder, updateReminder, removeReminder } = useStore.getState();

  const valid = repeat !== 'weekdays' || weekdays.length > 0;
  const save = () => {
    const data = {
      // Like plans, the kind alone is enough: "Supplement" at 08:00.
      title: title.trim() || KIND_DEFAULT_TITLE[kind],
      kind,
      note: note.trim() || undefined,
      repeat,
      weekdays: repeat === 'weekdays' ? weekdays : undefined,
      every: repeat === 'interval' ? 2 : undefined,
      start,
      times: [...new Set(times)].sort(),
      notify,
    };
    if (existing) updateReminder(existing.id, data);
    else addReminder(data);
    if (notify) requestPermission().catch(() => {});
  };

  const setTime = (i: number, v: string) => setTimes(times.map((x, j) => (j === i ? v : x)));
  const toggleDay = (d: number) => setWeekdays(weekdays.includes(d) ? weekdays.filter((x) => x !== d) : [...weekdays, d]);

  return (
    <ModalScreen title={existing ? 'Edit reminder' : 'New reminder'} onSave={valid ? save : undefined} saveLabel={existing ? 'Save' : 'Add'}>
      <SectionLabel>What kind?</SectionLabel>
      <ChipRow>
        {(Object.keys(KIND_LABEL) as ReminderKind[]).map((k) => {
          const look = reminderLook(k, t);
          return <Chip key={k} label={KIND_LABEL[k]} icon={look.icon} color={look.color} selected={kind === k} onPress={() => setKind(k)} />;
        })}
      </ChipRow>

      <Field label={`Name (optional, otherwise "${KIND_DEFAULT_TITLE[kind]}")`} placeholder={QUICK[kind][0]} value={title} onChangeText={setTitle} returnKeyType="done" />
      <ChipRow>
        {QUICK[kind].map((q) => (
          <Chip key={q} label={q} selected={title === q} onPress={() => setTitle(q)} />
        ))}
      </ChipRow>
      <Field label="Amount or note (optional)" placeholder="e.g. 1 capsule with breakfast" value={note} onChangeText={setNote} returnKeyType="done" />

      <SectionLabel>How often?</SectionLabel>
      <ChipRow>
        <Chip label="Every day" selected={repeat === 'daily'} onPress={() => setRepeat('daily')} />
        <Chip label="Every other day" selected={repeat === 'interval'} onPress={() => setRepeat('interval')} />
        <Chip label="Some days" selected={repeat === 'weekdays'} onPress={() => setRepeat('weekdays')} />
        <Chip label="Once" selected={repeat === 'once'} onPress={() => setRepeat('once')} />
      </ChipRow>
      {repeat === 'weekdays' ? (
        <Card>
          <Text style={{ color: ct.muted, fontSize: 13, fontWeight: '700' }}>On these days</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {WEEK_ORDER.map((d) => {
              const on = weekdays.includes(d);
              return <Chip key={d} label={WEEKDAY_SHORT[d].slice(0, 2)} selected={on} onPress={() => toggleDay(d)} />;
            })}
          </View>
          <ChipRow>
            <Chip label="Weekdays" onPress={() => setWeekdays([1, 2, 3, 4, 5])} />
            <Chip label="Weekend" onPress={() => setWeekdays([0, 6])} />
            <Chip label="Mon · Wed · Fri" onPress={() => setWeekdays([1, 3, 5])} />
          </ChipRow>
          {!valid ? <Text style={{ color: ct.warning, fontSize: 13 }}>Pick at least one day.</Text> : null}
        </Card>
      ) : null}
      <DateField label={repeat === 'once' ? 'Date' : repeat === 'interval' ? 'First day (then every other day)' : 'Starting'} value={start} onChange={setStart} />

      <SectionLabel>{times.length > 1 ? 'Times' : 'Time'}</SectionLabel>
      <Card>
        {times.map((x, i) => (
          <TimeField key={i} label={times.length > 1 ? `Time ${i + 1}` : undefined} value={x} onChange={(v) => setTime(i, v)} onClear={times.length > 1 ? () => setTimes(times.filter((_, j) => j !== i)) : undefined} />
        ))}
        <Button kind="soft" icon="add" label="Add another time" onPress={() => setTimes([...times, addMinutes(times[times.length - 1] ?? '08:00', 240)])} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: ct.text, fontSize: 16, fontWeight: '600' }}>Notification on my phone</Text>
          <Switch value={notify} onValueChange={setNotify} trackColor={{ true: ct.accent }} thumbColor="#fff" />
        </View>
      </Card>

      {existing ? (
        <Button
          kind="plain"
          icon="trash-outline"
          label="Delete reminder"
          onPress={() => {
            removeReminder(existing.id);
            router.back();
          }}
        />
      ) : null}
    </ModalScreen>
  );
}
