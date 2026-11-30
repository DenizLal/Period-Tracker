import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Switch, View } from 'react-native';
import { Text } from '../ui/Text';
import { addDays, formatDay, today } from '../lib/dates';
import { pushEvent, removeFromDevice } from '../state/calendarSync';
import { addMinutes } from '../state/useAgenda';
import { useCycle } from '../state/useCycle';
import { useStore } from '../state/store';
import { CategoryPicker } from '../ui/categories';
import { Banner, Button, Card, Chip, ChipRow, SectionLabel } from '../ui/components';
import { DateField } from '../ui/DateField';
import { Field, ModalScreen } from '../ui/Modal';
import { TimeField } from '../ui/TimeField';
import { useCardTheme, useTheme } from '../ui/theme';

const plusHour = (hhmm: string) => addMinutes(hhmm, 60);

/** Create a plan, or edit one when opened with ?id=. */
export default function NewEvent() {
  const t = useTheme();
  const ct = useCardTheme();
  const params = useLocalSearchParams<{ date?: string; time?: string; id?: string }>();
  const existing = useStore((s) => s.events.find((e) => e.id === params.id));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [date, setDate] = useState(existing?.date ?? params.date ?? today());
  const [allDay, setAllDay] = useState(existing ? !existing.time : false);
  const [time, setTime] = useState(existing?.time ?? params.time ?? '12:00');
  const [endTime, setEndTime] = useState<string | undefined>(existing?.endTime);
  const [categoryId, setCategoryId] = useState<string | undefined>(existing?.categoryId);
  const [note, setNote] = useState(existing?.note ?? '');
  // Select a category right after it was created with "New category".
  const categories = useStore((s) => s.settings.categories);
  const known = useRef(categories.length);
  useEffect(() => {
    if (categories.length > known.current) setCategoryId(categories[categories.length - 1].id);
    known.current = categories.length;
  }, [categories]);
  const { addEvent, updateEvent, removeEvent } = useStore.getState();
  const sync = useStore((s) => s.settings.syncDeviceCalendar);
  const cycle = useCycle();
  const dayPhase = cycle.info(date);

  const save = () => {
    // A plan can be just a category (e.g. "Shopping"); its name becomes the title.
    const catName = categories.find((c) => c.id === categoryId)?.name;
    const data = { title: title.trim() || catName || 'Plan', date, time: allDay ? undefined : time, endTime: !allDay && endTime && endTime > time ? endTime : undefined, categoryId, note: note.trim() || undefined };
    const id = existing ? existing.id : addEvent(data).id;
    if (existing) updateEvent(id, data);
    // Also save (or update) the copy in Apple Calendar when sync is on.
    if (sync) pushEvent(id).catch(() => {});
  };

  const quickDates = [0, 1, 2, 7].map((n) => addDays(today(), n));

  return (
    <ModalScreen title={existing ? 'Edit plan' : 'New plan'} onSave={title.trim() || categoryId ? save : undefined} saveLabel={existing ? 'Save' : 'Add'} saveHint="Add a title or pick a category to save.">
      <Field label="Title (optional if you pick a category)" placeholder="e.g. Dinner with friends" value={title} onChangeText={setTitle} autoFocus={!existing} />
      <SectionLabel>Category</SectionLabel>
      <CategoryPicker
        value={categoryId}
        onChange={setCategoryId}
        extra={
          existing ? null : (
            <Chip label="Workout" icon="barbell" color={t.success} onPress={() => router.replace(`/new-workout?date=${date}${allDay ? '' : `&time=${time}`}`)} />
          )
        }
      />
      <DateField label="Date" value={date} onChange={setDate} />
      <ChipRow>
        {quickDates.map((d, i) => (
          <Chip key={d} label={i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : formatDay(d, { weekday: 'short', day: 'numeric' })} selected={date === d} onPress={() => setDate(d)} />
        ))}
      </ChipRow>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: ct.text, fontSize: 16, fontWeight: '600' }}>All day</Text>
          <Switch value={allDay} onValueChange={setAllDay} trackColor={{ true: ct.accent }} thumbColor="#fff" />
        </View>
        {!allDay ? (
          <>
            <TimeField
              label="Starts"
              value={time}
              onChange={(v) => {
                setTime(v);
                if (endTime && endTime <= v) setEndTime(plusHour(v));
              }}
            />
            <TimeField label="Ends (optional)" value={endTime} placeholder="Add an end time" defaultValue={plusHour(time)} onChange={setEndTime} onClear={() => setEndTime(undefined)} />
            {endTime && endTime <= time ? <Text style={{ color: ct.warning, fontSize: 13 }}>The end time is before the start, so it will be ignored.</Text> : null}
          </>
        ) : null}
      </Card>
      <Field label="Notes (optional)" placeholder="Address, what to bring, …" value={note} onChangeText={setNote} multiline style={{ minHeight: 80, textAlignVertical: 'top' }} />
      {dayPhase.phase === 'period' ? (
        <Banner icon="water-outline" title={dayPhase.predicted ? 'This may be a period day' : 'This is a period day'} body="Plan supplies, comfortable clothes or a lighter schedule if you tend to have cramps." />
      ) : null}
      {existing ? (
        <Button
          kind="plain"
          icon="trash-outline"
          label="Delete plan"
          onPress={() => {
            removeFromDevice(existing.deviceEventId);
            removeEvent(existing.id);
            router.back();
          }}
        />
      ) : (
        <Text style={{ color: t.muted, fontSize: 12 }}>{sync ? 'Also saved to your phone calendar.' : 'Turn on calendar sync in Settings to also save to Apple Calendar.'}</Text>
      )}
    </ModalScreen>
  );
}
