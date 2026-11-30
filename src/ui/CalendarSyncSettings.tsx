import { Ionicons } from '@expo/vector-icons';
import { alert } from './alert';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Switch, View } from 'react-native';
import { Text } from './Text';
import { DeviceCalendar, deviceCalendarSupported, listCalendars, requestAccess } from '../lib/deviceCalendar';
import { exportAll } from '../state/calendarSync';
import { useStore } from '../state/store';
import { Body, Button, Card, Divider, Row } from './components';
import { useCardTheme } from './theme';

const say = (title: string, msg?: string) => (Platform.OS === 'web' ? undefined : alert(title, msg));

/**
 * Apple Calendar sync: connect, pick which phone calendars show up in
 * AllTrack, where AllTrack saves its plans, and whether workouts go there too.
 */
export function CalendarSyncSettings() {
  const t = useCardTheme();
  const s = useStore((x) => x.settings);
  const update = useStore((x) => x.updateSettings);
  const [calendars, setCalendars] = useState<DeviceCalendar[]>([]);
  const [busy, setBusy] = useState(false);
  const on = s.syncDeviceCalendar;
  const hidden = s.hiddenDeviceCalendars ?? [];

  useEffect(() => {
    if (!on) return;
    let alive = true;
    listCalendars()
      .then((c) => alive && setCalendars(c))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [on]);

  const connect = async () => {
    if (!deviceCalendarSupported) return say('Calendar sync works in the app on your iPhone.');
    const ok = await requestAccess();
    if (!ok) return say('Calendar access was not allowed', 'Allow it in iPhone Settings › AllTrack › Calendars, then try again.');
    update({ syncDeviceCalendar: true });
    const n = await exportAll();
    say('Apple Calendar connected', n ? `${n} of your plans were copied to Apple Calendar.` : 'Your Apple Calendar events now show up in AllTrack, and new plans are saved there too.');
  };

  if (!on) {
    return (
      <Card>
        <Row icon="logo-apple" title="Apple Calendar" subtitle="Not connected" />
        <Body muted>
          Connect to see your Apple Calendar events (iCloud, Google, work …) in AllTrack, and to have everything you plan in AllTrack appear in Apple Calendar. Changes on either side are kept in step.
        </Body>
        <Button icon="sync" label="Connect Apple Calendar" onPress={connect} />
      </Card>
    );
  }

  const writable = calendars.filter((c) => c.writable);
  const target = s.deviceCalendarId && writable.some((c) => c.id === s.deviceCalendarId) ? s.deviceCalendarId : undefined;
  const toggleShown = (id: string) => update({ hiddenDeviceCalendars: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id] });

  return (
    <Card>
      <Row
        icon="logo-apple"
        title="Apple Calendar"
        subtitle="Connected · syncing both ways"
        right={<Switch value onValueChange={() => update({ syncDeviceCalendar: false })} trackColor={{ true: t.accent }} thumbColor="#fff" />}
      />
      <Divider />
      <Text style={{ color: t.text, fontSize: 15, fontWeight: '800' }}>Show in AllTrack</Text>
      {calendars.length === 0 ? <Body muted>No calendars found on this phone.</Body> : null}
      {calendars.map((c) => (
        <Pressable key={c.id} onPress={() => toggleShown(c.id)} accessibilityRole="checkbox" accessibilityState={{ checked: !hidden.includes(c.id) }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 2 }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.color ?? t.muted }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 15 }}>{c.title}</Text>
            {c.source ? <Text style={{ color: t.muted, fontSize: 12 }}>{c.source}</Text> : null}
          </View>
          <Ionicons name={hidden.includes(c.id) ? 'square-outline' : 'checkbox'} size={22} color={hidden.includes(c.id) ? t.muted : t.accent} />
        </Pressable>
      ))}
      <Divider />
      <Text style={{ color: t.text, fontSize: 15, fontWeight: '800' }}>Save AllTrack plans to</Text>
      <Pressable onPress={() => update({ deviceCalendarId: undefined })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name={!target ? 'radio-button-on' : 'radio-button-off'} size={20} color={!target ? t.accent : t.muted} />
        <Text style={{ color: t.text, fontSize: 15 }}>My default calendar</Text>
      </Pressable>
      {writable.map((c) => (
        <Pressable key={c.id} onPress={() => update({ deviceCalendarId: c.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name={target === c.id ? 'radio-button-on' : 'radio-button-off'} size={20} color={target === c.id ? t.accent : t.muted} />
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.color ?? t.muted }} />
          <Text style={{ color: t.text, fontSize: 15, flex: 1 }}>{c.title}</Text>
        </Pressable>
      ))}
      <Divider />
      <Row
        icon="barbell-outline"
        title="Also save workouts"
        subtitle="Planned and done workouts appear in Apple Calendar"
        right={<Switch value={!!s.syncWorkoutsToDevice} onValueChange={(v) => update({ syncWorkoutsToDevice: v })} trackColor={{ true: t.accent }} thumbColor="#fff" />}
      />
      <Button
        kind="soft"
        icon="cloud-upload-outline"
        label={busy ? 'Copying …' : 'Copy everything to Apple Calendar now'}
        onPress={async () => {
          if (busy) return;
          setBusy(true);
          const n = await exportAll().catch(() => 0);
          setBusy(false);
          say(n ? `${n} items copied` : 'Everything is already in Apple Calendar');
        }}
      />
      <Text style={{ color: t.muted, fontSize: 12 }}>
        New and edited plans are saved to Apple Calendar automatically. If you change a plan in Apple Calendar, AllTrack takes over the change the next time you open it. Deleting a plan here also deletes it there.
      </Text>
    </Card>
  );
}
