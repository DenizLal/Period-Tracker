import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { addDays, formatDay, today } from '../lib/dates';
import { createEvent, defaultCalendarId } from '../lib/deviceCalendar';
import { useCycle } from '../state/useCycle';
import { useStore } from '../state/store';
import { Banner, Card, Chip, ChipRow } from '../ui/components';
import { DateField } from '../ui/DateField';
import { Field, ModalScreen, isValidDate, isValidTime } from '../ui/Modal';
import { useTheme } from '../ui/theme';

export default function NewEvent() {
  const t = useTheme();
  const params = useLocalSearchParams<{ date?: string }>();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(params.date ?? today());
  const [allDay, setAllDay] = useState(false);
  const [time, setTime] = useState('12:00');
  const addEvent = useStore((s) => s.addEvent);
  const updateEvent = useStore((s) => s.updateEvent);
  const sync = useStore((s) => s.settings.syncDeviceCalendar);
  const cycle = useCycle();
  const dayPhase = isValidDate(date) ? cycle.info(date) : undefined;

  const save = () => {
    if (!title.trim() || !isValidDate(date) || (!allDay && !isValidTime(time))) {
      Alert.alert('Please check the title and the time (for example 18:30).');
      return;
    }
    const ev = addEvent({ title: title.trim(), date, time: allDay ? undefined : time });
    if (sync) {
      // Also write it to the phone's calendar so it shows up in Apple Calendar.
      defaultCalendarId()
        .then((id) => (id ? createEvent(id, ev) : undefined))
        .then((deviceEventId) => deviceEventId && updateEvent(ev.id, { deviceEventId }))
        .catch(() => {});
    }
  };

  const quickDates = [0, 1, 2, 7].map((n) => addDays(today(), n));

  return (
    <ModalScreen title="New event" onSave={title.trim() ? save : undefined} saveLabel="Add">
      <Field label="Title" placeholder="e.g. Dinner with friends" value={title} onChangeText={setTitle} autoFocus />
      <DateField label="Date" value={date} onChange={setDate} />
      <ChipRow>
        {quickDates.map((d, i) => (
          <Chip key={d} label={i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : formatDay(d, { weekday: 'short', day: 'numeric' })} selected={date === d} onPress={() => setDate(d)} />
        ))}
      </ChipRow>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>All day</Text>
          <Switch value={allDay} onValueChange={setAllDay} trackColor={{ true: t.accent }} thumbColor="#fff" />
        </View>
        {!allDay ? <Field label="Time (HH:MM)" value={time} onChangeText={setTime} keyboardType="numbers-and-punctuation" /> : null}
      </Card>
      {dayPhase?.phase === 'period' ? (
        <Banner
          icon="water-outline"
          title={dayPhase.predicted ? 'This may be a period day' : 'This is a period day'}
          body="Plan supplies, comfortable clothes or a lighter schedule if you tend to have cramps."
        />
      ) : null}
      <Text style={{ color: t.muted, fontSize: 12 }}>{sync ? 'Also saved to your phone calendar.' : 'Turn on calendar sync in Settings to also save to Apple Calendar.'}</Text>
    </ModalScreen>
  );
}
