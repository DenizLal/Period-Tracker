import { GuideMark } from '../../ui/GuideMark';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ISODate, addMonths, formatDay, monthTitle, startOfMonth } from '../../lib/dates';
import { Occurrence, Reminder, ReminderKind, occurrences, scheduleLabel } from '../../lib/reminders';
import { useStore } from '../../state/store';
import { useCycle } from '../../state/useCycle';
import { MonthGrid, WeekdayHeader } from '../../ui/CalendarParts';
import { Body, Button, Card, Chip, ChipRow, Header, IconButton, Row, Screen, SectionLabel } from '../../ui/components';
import { Checklist } from '../../ui/Checklist';
import { Pager } from '../../ui/Pager';
import { reminderLook } from '../../ui/reminderLook';
import { formatTime } from '../../ui/TimeField';
import { useCardTheme } from '../../ui/theme';
import { dayLabel } from '../../ui/WeekCard';

type Filter = 'all' | ReminderKind;
const FILTERS: { v: Filter; label: string }[] = [
  { v: 'all', label: 'All' },
  { v: 'pill', label: 'Pills' },
  { v: 'supplement', label: 'Supplements' },
  { v: 'other', label: 'Other' },
];

const SUGGESTIONS: { title: string; kind: ReminderKind }[] = [
  { title: 'Vitamin D', kind: 'supplement' },
  { title: 'Iron', kind: 'supplement' },
  { title: 'Magnesium', kind: 'supplement' },
  { title: 'Omega-3', kind: 'supplement' },
  { title: 'Folic acid', kind: 'supplement' },
  { title: 'Birth control pill', kind: 'pill' },
  { title: 'Drink water', kind: 'other' },
];

/**
 * Pills, supplements and other reminders: what is due today with a tick
 * for each, all reminders, and a calendar that only shows reminders.
 */
export default function Reminders() {
  const { today } = useCycle();
  const all = useStore((s) => s.reminders);
  const showInCalendar = useStore((s) => !!s.settings.calendarShowReminders);
  const [mode, setMode] = useState<'list' | 'calendar'>('list');
  const [filter, setFilter] = useState<Filter>('all');
  const [month, setMonth] = useState(startOfMonth(today));
  const [selected, setSelected] = useState<ISODate>(today);
  const ct = useCardTheme();

  const list = filter === 'all' ? all : all.filter((r) => r.kind === filter);
  const add = (q = '') => router.push(`/new-reminder${q}`);

  return (
    <Screen>
      <Header
        subtitle="Pills, supplements & more"
        title="Reminders"
        right={<View><GuideMark step={11} /><IconButton icon="add" label="New reminder" onPress={() => add(filter === 'all' ? '' : `?kind=${filter}`)} /></View>}
      />

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['list', 'calendar'] as const).map((m) => (
          <Chip key={m} label={m === 'list' ? 'List' : 'Calendar'} icon={m === 'list' ? 'list' : 'calendar-outline'} selected={mode === m} onPress={() => setMode(m)} />
        ))}
      </View>
      <ChipRow>
        {FILTERS.map((f) => (
          <Chip key={f.v} label={f.label} selected={filter === f.v} onPress={() => setFilter(f.v)} />
        ))}
      </ChipRow>

      {mode === 'list' ? (
        <>
          <SectionLabel>{`Today · ${formatDay(today, { weekday: 'short', day: 'numeric', month: 'short' })}`}</SectionLabel>
          <DueList reminders={list} date={today} today={today} />

          <SectionLabel>All reminders</SectionLabel>
          <Card>
            {list.length === 0 ? <Body muted>No reminders yet. Tap one of these to start, or + for your own.</Body> : null}
            {list.map((r) => (
              <ReminderRow key={r.id} r={r} />
            ))}
            {list.length === 0 ? (
              <ChipRow>
                {SUGGESTIONS.filter((x) => filter === 'all' || x.kind === filter).map((x) => (
                  <Chip key={x.title} label={x.title} icon="add" onPress={() => add(`?kind=${x.kind}&title=${encodeURIComponent(x.title)}`)} />
                ))}
              </ChipRow>
            ) : null}
            <Button kind="soft" icon="add" label="New reminder" onPress={() => add(filter === 'all' ? '' : `?kind=${filter}`)} />
          </Card>
        </>
      ) : (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Pressable onPress={() => setMonth(addMonths(month, -1))} hitSlop={10} accessibilityLabel="Previous month">
                <Ionicons name="chevron-back" size={18} color={ct.muted} />
              </Pressable>
              <Text style={{ flex: 1, textAlign: 'center', color: ct.text, fontSize: 17, fontWeight: '800' }}>{monthTitle(month)}</Text>
              <Pressable onPress={() => setMonth(addMonths(month, 1))} hitSlop={10} accessibilityLabel="Next month">
                <Ionicons name="chevron-forward" size={18} color={ct.muted} />
              </Pressable>
            </View>
            <WeekdayHeader />
            <Pager
              render={(o) => (
                <MonthGrid
                  month={addMonths(month, o)}
                  info={() => ({ phase: 'none', predicted: false })}
                  today={today}
                  selected={selected}
                  onSelect={setSelected}
                  dotsFor={(d) => occurrences(list, d).length}
                />
              )}
              onChange={(dir) => setMonth(addMonths(month, dir))}
            />
            <Text style={{ color: ct.muted, fontSize: 12, textAlign: 'center' }}>Dots show how many reminders are due. Swipe for other months.</Text>
          </Card>
          <SectionLabel>{dayLabel(selected, today)}</SectionLabel>
          <DueList reminders={list} date={selected} today={today} />
        </>
      )}

      <SectionLabel>To-do</SectionLabel>
      <Checklist list="todos" placeholder="Add a to-do and press Enter" />

      <Card>
        <Row
          icon="calendar-outline"
          title="Show reminders in Calendar"
          subtitle={showInCalendar ? 'They also appear in your Calendar tab' : 'Off: they only appear here'}
          right={<Switch value={showInCalendar} onValueChange={(v) => useStore.getState().updateSettings({ calendarShowReminders: v })} trackColor={{ true: ct.accent }} thumbColor="#fff" />}
        />
      </Card>
      <Text style={{ color: ct.muted, fontSize: 12, textAlign: 'center' }}>Ask your doctor or pharmacist before starting a new medicine or supplement.</Text>
    </Screen>
  );
}

/** What is due on a date, with a tick to mark each time as taken/done. */
function DueList({ reminders, date, today }: { reminders: Reminder[]; date: ISODate; today: ISODate }) {
  const ct = useCardTheme();
  const due = occurrences(reminders, date);
  const toggle = useStore((s) => s.toggleReminderDone);
  const future = date > today;
  return (
    <Card>
      {due.length === 0 ? <Body muted>Nothing due on this day.</Body> : null}
      {due.map((o: Occurrence) => {
        const look = reminderLook(o.reminder.kind, ct);
        return (
          <View key={o.key + o.reminder.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              onPress={() => toggle(o.reminder.id, date, o.time)}
              disabled={future}
              hitSlop={8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: o.done, disabled: future }}
              accessibilityLabel={`${o.reminder.title} at ${formatTime(o.time)}`}
            >
              <Ionicons name={o.done ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={o.done ? ct.success : future ? ct.border : ct.muted} />
            </Pressable>
            <Pressable onPress={() => router.push(`/new-reminder?id=${o.reminder.id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name={look.icon} size={18} color={look.color} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: ct.text, fontSize: 16, fontWeight: '600', textDecorationLine: o.done ? 'line-through' : 'none', opacity: o.done ? 0.6 : 1 }} numberOfLines={1}>
                  {o.reminder.title}
                </Text>
                {o.reminder.note ? <Text style={{ color: ct.muted, fontSize: 13 }}>{o.reminder.note}</Text> : null}
              </View>
              <Text style={{ color: ct.muted, fontSize: 14, fontWeight: '600' }}>{formatTime(o.time)}</Text>
            </Pressable>
          </View>
        );
      })}
      {future && due.length ? <Text style={{ color: ct.muted, fontSize: 12 }}>You can tick these off on the day.</Text> : null}
    </Card>
  );
}

function ReminderRow({ r }: { r: Reminder }) {
  const ct = useCardTheme();
  const look = reminderLook(r.kind, ct);
  return (
    <Row
      icon={look.icon}
      iconColor={look.color}
      title={r.title}
      subtitle={`${scheduleLabel(r, formatTime)}${r.notify ? '' : ' · no notification'}`}
      onPress={() => router.push(`/new-reminder?id=${r.id}`)}
      right={<Ionicons name="chevron-forward" size={18} color={ct.muted} />}
    />
  );
}
