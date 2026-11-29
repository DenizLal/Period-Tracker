import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import React, { useState } from 'react';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, Switch, Text } from 'react-native';
import { deviceCalendarSupported, requestAccess } from '../lib/deviceCalendar';
import { requestPermission } from '../lib/notifications';
import { TabKey, useStore } from '../state/store';
import { Body, Button, Card, Chip, ChipRow, Divider, IconName, Row, SectionLabel } from '../ui/components';
import { Field, ModalScreen } from '../ui/Modal';
import { TimeField, formatTime } from '../ui/TimeField';
import { GOALS, MODES, toggleGoal } from '../ui/options';
import { ThemePicker } from '../ui/ThemePicker';
import { DateField } from '../ui/DateField';
import { useCardTheme, useTheme } from '../ui/theme';
import { addDays, formatNumeric, today } from '../lib/dates';

/** Alert-based confirm on phones; runs directly on web, where Alert has no buttons. */
function confirm(title: string, message: string, label: string, action: () => void) {
  if (Platform.OS === 'web') return action();
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: label, style: 'destructive', onPress: action },
  ]);
}

function Toggle({ icon, title, subtitle, value, onChange }: { icon: IconName; title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return <Row icon={icon} title={title} subtitle={subtitle} right={<Switch value={value} onValueChange={onChange} trackColor={{ true: t.accent }} thumbColor="#fff" />} />;
}

const TAB_ROWS: { key: TabKey; icon: IconName; title: string }[] = [
  { key: 'calendar', icon: 'calendar-outline', title: 'Calendar' },
  { key: 'health', icon: 'water-outline', title: 'Cycle' },
  { key: 'workout', icon: 'barbell-outline', title: 'Workout' },
  { key: 'food', icon: 'nutrition-outline', title: 'Food' },
];

export default function Settings() {
  const t = useTheme();
  const ct = useCardTheme();
  const s = useStore((x) => x.settings);
  const supplements = useStore((x) => x.supplements);
  const categories = useStore((x) => x.settings.categories);
  const { updateSettings, updateModules, setTab, addSupplement, removeSupplement, startGuide, resetAll } = useStore.getState();
  const [suppName, setSuppName] = useState('');
  const [suppTime, setSuppTime] = useState('08:00');

  const withNotifications = async (fn: () => void) => {
    fn();
    await requestPermission();
  };

  return (
    <ModalScreen title="Settings">
      <SectionLabel>Appearance</SectionLabel>
      <Card>
        <Body muted>Choose the look of your app. It changes right away.</Body>
        <ThemePicker />
      </Card>

      <SectionLabel>Bottom bar</SectionLabel>
      <Card>
        <Body muted>{'Choose which sections appear on the bar. "Today" is always there.'}</Body>
        {TAB_ROWS.map((r) => (
          <Toggle key={r.key} icon={r.icon} title={r.title} value={s.tabs[r.key]} onChange={(v) => setTab(r.key, v)} />
        ))}
      </Card>

      <SectionLabel>My cycle</SectionLabel>
      <Card>
        {MODES.map((m) => (
          <Pressable key={m.v} onPress={() => updateSettings({ mode: m.v, modules: { ...s.modules, pillReminder: m.v === 'hormonal' ? true : s.modules.pillReminder } })}>
            <Row
              title={m.label}
              subtitle={m.desc}
              right={<Ionicons name={s.mode === m.v ? 'radio-button-on' : 'radio-button-off'} size={22} color={s.mode === m.v ? ct.accent : ct.muted} />}
            />
          </Pressable>
        ))}
        {s.mode === 'postPill' ? (
          <DateField label="Date of your last pill" value={s.lastPillDate} onChange={(d) => updateSettings({ lastPillDate: d })} max={today()} min={addDays(today(), -365)} />
        ) : null}
        <Field
          label="Birth year (optional, for an age-specific regularity check)"
          defaultValue={s.birthYear?.toString()}
          placeholder="1996"
          keyboardType="number-pad"
          onEndEditing={(e) => {
            const y = parseInt(e.nativeEvent.text, 10);
            updateSettings({ birthYear: y > 1940 && y < 2020 ? y : undefined });
          }}
        />
      </Card>

      <SectionLabel>What I want to track</SectionLabel>
      <Card>
        <Body muted>Switched-off options disappear from the check-in.</Body>
        <Toggle icon="flower-outline" title="Fertile window" subtitle="Estimated fertile days on the calendar" value={s.modules.fertility} onChange={(v) => updateModules({ fertility: v })} />
        <Toggle icon="flask-outline" title="Ovulation (LH) tests" subtitle="Confirms ovulation and sharpens predictions" value={s.modules.lhTests} onChange={(v) => updateModules({ lhTests: v })} />
        <Toggle icon="thermometer-outline" title="Morning temperature" value={s.modules.temperature} onChange={(v) => updateModules({ temperature: v })} />
        <Toggle icon="heart-outline" title="Sex" value={s.modules.sexLog} onChange={(v) => updateModules({ sexLog: v })} />
        {s.mode === 'hormonal' ? <Toggle icon="medical-outline" title="Pill" subtitle={`Daily reminder at ${formatTime(s.pillTime)}`} value={s.modules.pillReminder} onChange={(v) => withNotifications(() => updateModules({ pillReminder: v }))} /> : null}
        <Toggle icon="leaf-outline" title="Supplements" value={s.modules.supplements} onChange={(v) => withNotifications(() => updateModules({ supplements: v }))} />
      </Card>

      {s.modules.supplements ? (
        <>
          <SectionLabel>My supplements</SectionLabel>
          <Card>
            {supplements.map((x) => (
              <Row
                key={x.id}
                icon="leaf-outline"
                iconColor={ct.success}
                title={x.name}
                subtitle={`Reminder at ${formatTime(x.time)}`}
                right={
                  <Pressable onPress={() => removeSupplement(x.id)} hitSlop={8} accessibilityLabel={`Remove ${x.name}`}>
                    <Ionicons name="trash-outline" size={18} color={ct.muted} />
                  </Pressable>
                }
              />
            ))}
            <ChipRow>
              {['Iron', 'Vitamin D', 'Magnesium', 'Omega-3', 'Calcium', 'Folic acid'].map((n) => (
                <Chip key={n} label={n} selected={suppName === n} onPress={() => setSuppName(n)} />
              ))}
            </ChipRow>
            <Field label="Name" value={suppName} onChangeText={setSuppName} placeholder="e.g. Iron" />
            <TimeField label="Reminder time" value={suppTime} onChange={setSuppTime} />
            <Button
              kind="soft"
              icon="add"
              label="Add supplement"
              onPress={() => {
                if (!suppName.trim()) return Alert.alert('Please enter the name of the supplement.');
                addSupplement({ name: suppName.trim(), time: suppTime });
                setSuppName('');
                requestPermission();
              }}
            />
            <Text style={{ color: ct.muted, fontSize: 12 }}>Ask your doctor or pharmacist before starting a new supplement.</Text>
          </Card>
        </>
      ) : null}

      <SectionLabel>Reminders</SectionLabel>
      <Card>
        <Toggle icon="create-outline" title="Daily check-in" subtitle={`Every day at ${formatTime(s.checkInTime)}`} value={s.checkInReminder} onChange={(v) => withNotifications(() => updateSettings({ checkInReminder: v }))} />
        <Toggle icon="water-outline" title="Period coming" subtitle="2 days before your predicted window" value={s.periodReminder} onChange={(v) => withNotifications(() => updateSettings({ periodReminder: v }))} />
        <Divider />
        <TimeField label="Check-in reminder time" value={s.checkInTime} onChange={(v) => updateSettings({ checkInTime: v })} />
        {s.mode === 'hormonal' ? <TimeField label="Pill reminder time" value={s.pillTime} onChange={(v) => updateSettings({ pillTime: v })} /> : null}
      </Card>

      <SectionLabel>Plan categories</SectionLabel>
      <Card>
        <Body muted>Each category has its own icon and color in the calendar. Tap one to change it.</Body>
        {categories.map((c) => (
          <Row
            key={c.id}
            icon={c.icon as IconName}
            iconColor={c.color}
            title={c.name}
            onPress={() => router.push(`/category?id=${c.id}`)}
            right={<Ionicons name="chevron-forward" size={18} color={ct.muted} />}
          />
        ))}
        <Button kind="soft" icon="add" label="New category" onPress={() => router.push('/category')} />
      </Card>

      <SectionLabel>Calendar</SectionLabel>
      <Card>
        <Toggle
          icon="logo-apple"
          title="Sync with phone calendar"
          subtitle="Show Apple Calendar events here and save new events there"
          value={s.syncDeviceCalendar}
          onChange={async (v) => {
            if (!v) return updateSettings({ syncDeviceCalendar: false });
            if (!deviceCalendarSupported) return Alert.alert('Calendar sync works on iPhone and Android.');
            const ok = await requestAccess();
            if (ok) updateSettings({ syncDeviceCalendar: true });
            else Alert.alert('Calendar access was not allowed', 'You can allow it in your phone Settings.');
          }}
        />
      </Card>

      <SectionLabel>Calorie & protein plan</SectionLabel>
      <Card>
        <Row
          icon="flame-outline"
          iconColor={ct.warning}
          title={s.nutrition ? 'Edit my plan' : 'Set up my plan'}
          subtitle={s.nutrition ? 'Goal, weight, activity and daily targets' : 'Daily calorie and protein goals, like in Yazio'}
          onPress={() => router.push('/nutrition-setup')}
          right={<Ionicons name="chevron-forward" size={18} color={ct.muted} />}
        />
      </Card>

      <SectionLabel>Fitness goals</SectionLabel>
      <Card>
        <Body muted>Pick as many as you like. Workout suggestions take turns between them.</Body>
        <ChipRow>
          {GOALS.map((g) => (
            <Chip key={g.v} label={g.label} selected={s.goals.includes(g.v)} onPress={() => updateSettings({ goals: toggleGoal(s.goals, g.v) })} />
          ))}
        </ChipRow>
      </Card>

      <SectionLabel>Date format</SectionLabel>
      <Card>
        <ChipRow>
          <Chip label={`DD.MM.YYYY (${'06.11.2026'})`} selected={s.dateOrder === 'dmy'} onPress={() => updateSettings({ dateOrder: 'dmy' })} />
          <Chip label={`MM/DD/YYYY (${'11/06/2026'})`} selected={s.dateOrder === 'mdy'} onPress={() => updateSettings({ dateOrder: 'mdy' })} />
        </ChipRow>
        <Body muted>{`Set automatically from your phone's region. Today is ${formatNumeric(today())}.`}</Body>
      </Card>

      <SectionLabel>Privacy</SectionLabel>
      <Card>
        <Toggle
          icon="lock-closed-outline"
          title="Face ID lock"
          value={s.faceIdLock}
          onChange={async (v) => {
            if (!v) return updateSettings({ faceIdLock: false });
            const ok = (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
            if (!ok) return Alert.alert('Face ID or a passcode is not set up on this phone.');
            const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn on Face ID lock' });
            if (res.success) updateSettings({ faceIdLock: true });
          }}
        />
        <Body muted>Your data is stored only on this phone. No ads, no tracking. Encrypted cloud backup comes in a later version.</Body>
      </Card>

      <SectionLabel>Help & data</SectionLabel>
      <Card>
        <Button
          kind="soft"
          icon="school-outline"
          label="Replay the guide"
          onPress={() => {
            startGuide();
            router.dismissAll();
          }}
        />
        <Button
          kind="plain"
          icon="trash-outline"
          label="Delete all data"
          onPress={() => confirm('Delete all data?', 'This cannot be undone.', 'Delete', resetAll)}
        />
      </Card>

      <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>
        AllTrack test version 0.1 · General wellness information, not medical advice and not a contraceptive.
      </Text>
    </ModalScreen>
  );
}
