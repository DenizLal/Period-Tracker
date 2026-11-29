import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { addDays, formatDay, today } from '../lib/dates';
import { createEvent, defaultCalendarId } from '../lib/deviceCalendar';
import { useCycle } from '../state/useCycle';
import { useStore } from '../state/store';
import { Banner, Card, Chip, ChipRow } from '../ui/components';
import { DateField } from '../ui/DateField';
import { Field, ModalScreen } from '../ui/Modal';
import { TimeField } from '../ui/TimeField';
import { useTheme } from '../ui/theme';

/** One hour after a "HH:MM" time, capped at 23:55. */
function plusHour(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h >= 23 ? '23:55' : `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export default function NewEvent() {
  const t = useTheme();
  const params = useLocalSearchParams<{ date?: string }>();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(params.date ?? today());
  const [allDay, setAllDay] = useState(false);
  const [time, setTime] = useState('12:00');
  const [endTime, setEndTime] = useState<string | undefined>();
  const addEvent = useStore((s) => s.addEvent);
  const updateEvent = useStore((s) => s.updateEvent);
  const sync = useStore((s) => s.settings.syncDeviceCalendar);
  const cycle = useCycle();
  const dayPhase = cycle.info(date);

  const save = () => {
    const end = !allDay && endTime && endTime > time ? endTime : undefined;
    const ev = addEvent({ title: title.trim(), date, time: allDay ? undefined : time, endTime: end });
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
            {endTime && endTime <= time ? <Text style={{ color: t.warning, fontSize: 13 }}>The end time is before the start, so it will be ignored.</Text> : null}
          </>
        ) : null}
      </Card>
      {dayPhase.phase === 'period' ? (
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
