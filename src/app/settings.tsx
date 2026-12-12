import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { alert } from '../ui/alert';
import React, { useState } from 'react';
import { router } from 'expo-router';
import { Platform, Pressable, Switch } from 'react-native';
import { Text } from '../ui/Text';
import { requestPermission } from '../lib/notifications';
import { LANGS } from '../i18n';
import { TabKey, pillReminder, useStore } from '../state/store';
import { Body, Button, Card, Chip, ChipRow, Divider, IconName, Row, SectionLabel } from '../ui/components';
import { Field, ModalScreen } from '../ui/Modal';
import { TimeField, formatTime } from '../ui/TimeField';
import { GOALS, MODES, toggleGoal } from '../ui/options';
import { ThemePicker } from '../ui/ThemePicker';
import { Account } from '../ui/Account';
import { cloudEnabled } from '../state/cloud';
import { CalendarSyncSettings } from '../ui/CalendarSyncSettings';
import { DateField } from '../ui/DateField';
import { THEMES, useCardTheme, useTheme } from '../ui/theme';
import { addDays, formatNumeric, today } from '../lib/dates';

/** Alert-based confirm on phones; runs directly on web, where Alert has no buttons. */
function confirm(title: string, message: string, label: string, action: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(title + '\n' + message)) action();
    return;
  }
  alert(title, message, [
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
  { key: 'sleep', icon: 'moon-outline', title: 'Sleep' },
  { key: 'insights', icon: 'analytics-outline', title: 'Insights' },
  { key: 'reminders', icon: 'alarm-outline', title: 'Reminders' },
];

export default function Settings() {
  const t = useTheme();
  const ct = useCardTheme();
  const s = useStore((x) => x.settings);
  const reminders = useStore((x) => x.reminders);
  const categories = useStore((x) => x.settings.categories);
  const { updateSettings, updateModules, setTab, startGuide, resetAll } = useStore.getState();
  const [looksOpen, setLooksOpen] = useState(false);
  const openReminders = () => {
    router.back();
    router.navigate('/reminders');
  };

  const withNotifications = async (fn: () => void) => {
    fn();
    await requestPermission();
  };

  return (
    <ModalScreen title="Settings">
      <Account />
      {/* Appearance: folded away until you tap it */}
      <Card>
        <Row
          icon="color-palette-outline"
          title="Appearance"
          subtitle={`Color style: ${THEMES.find((x) => x.id === s.theme)?.name ?? 'Soft Aura'}`}
          onPress={() => setLooksOpen(!looksOpen)}
          right={<Ionicons name={looksOpen ? 'chevron-up' : 'chevron-down'} size={18} color={ct.muted} />}
        />
        {looksOpen ? (
          <>
            <Body muted>Choose the color style of your app. It changes right away.</Body>
            <ThemePicker />
          </>
        ) : null}
      </Card>

      <SectionLabel>Language</SectionLabel>
      <Card>
        <ChipRow>
          {LANGS.map((l) => (
            <Chip key={l.id} label={l.label} selected={(s.language ?? 'en') === l.id} onPress={() => updateSettings({ language: l.id })} />
          ))}
        </ChipRow>
      </Card>

      <SectionLabel>Help</SectionLabel>
      <Card>
        <Row
          icon="book-outline"
          iconColor={ct.accent}
          title="How AllTrack works"
          subtitle="What every page, color and symbol means"
          onPress={() => router.push('/help')}
          right={<Ionicons name="chevron-forward" size={18} color={ct.muted} />}
        />
        <Row
          icon="chatbubble-ellipses-outline"
          iconColor={ct.accent}
          title="Send feedback"
          subtitle="Tell the developer what to change or add"
          onPress={() => router.push('/feedback')}
          right={<Ionicons name="chevron-forward" size={18} color={ct.muted} />}
        />
        <Row
          icon="school-outline"
          iconColor={ct.accent}
          title="Replay the guided tour"
          subtitle="Try everything again with practice data"
          onPress={() => {
            startGuide();
            router.dismissAll();
          }}
          right={<Ionicons name="chevron-forward" size={18} color={ct.muted} />}
        />
      </Card>

      <Card>
        <Toggle icon="person-outline" title="Male" subtitle="Skip cycle steps and hide cycle tracking" value={!!s.male}
          onChange={male => updateSettings({ male, tabs: { ...s.tabs, health: !male }, calendarShowCycle: !male, periodReminder: false })} />
      </Card>
      <SectionLabel>Bottom bar</SectionLabel>
      <Card>
        <Body muted>{'Choose which sections appear on the bar. "Today" is always there.'}</Body>
        {TAB_ROWS.filter(row => !s.male || row.key !== 'health').map((r) => (
          <Toggle key={r.key} icon={r.icon} title={r.title} value={s.tabs[r.key]} onChange={(v) => setTab(r.key, v)} />
        ))}
      </Card>

      {!s.male && <>
      <SectionLabel>My cycle</SectionLabel>
      <Card>
        {MODES.map((m) => (
          <Pressable
            key={m.v}
            onPress={() => {
              updateSettings({ mode: m.v });
              // On the pill: add a daily pill reminder if there is none yet.
              if (m.v === 'hormonal' && !reminders.some((r) => r.kind === 'pill')) useStore.getState().addReminder(pillReminder(s.pillTime));
            }}
          >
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
          keyboardType="numbers-and-punctuation" returnKeyType="done"
          onEndEditing={(e) => {
            const y = parseInt(e.nativeEvent.text, 10);
            updateSettings({ birthYear: y > 1940 && y < 2020 ? y : undefined });
          }}
        />
      </Card>

      </>}
      <SectionLabel>What I want to track</SectionLabel>
      <Card>
        <Body muted>Switched-off options disappear from the check-in.</Body>
        {!s.male && <>
        <Toggle icon="flower-outline" title="Fertile window" subtitle="Estimated fertile days on the calendar" value={s.modules.fertility} onChange={(v) => updateModules({ fertility: v })} />
        <Toggle icon="flask-outline" title="Ovulation (LH) tests" subtitle="Confirms ovulation and sharpens predictions" value={s.modules.lhTests} onChange={(v) => updateModules({ lhTests: v })} />
        </>}
        <Toggle icon="thermometer-outline" title="Morning temperature" value={s.modules.temperature} onChange={(v) => updateModules({ temperature: v })} />
        <Toggle icon="heart-outline" title="Sex" value={s.modules.sexLog} onChange={(v) => updateModules({ sexLog: v })} />
      </Card>

      <SectionLabel>Reminders</SectionLabel>
      <Card>
        <Toggle icon="create-outline" title="Daily check-in" subtitle={`Every day at ${formatTime(s.checkInTime)}`} value={s.checkInReminder} onChange={(v) => withNotifications(() => updateSettings({ checkInReminder: v }))} />
        {!s.male && <Toggle icon="water-outline" title="Period coming" subtitle="2 days before your predicted window" value={s.periodReminder} onChange={(v) => withNotifications(() => updateSettings({ periodReminder: v }))} />}
        <Divider />
        <TimeField label="Check-in reminder time" value={s.checkInTime} onChange={(v) => updateSettings({ checkInTime: v })} />
        <Divider />
        <Row
          icon="alarm-outline"
          iconColor={ct.accent}
          title="Pills, supplements & other reminders"
          subtitle={reminders.length ? `${reminders.length} set up · in the Reminders tab` : 'Set them up in the Reminders tab'}
          onPress={openReminders}
          right={<Ionicons name="chevron-forward" size={18} color={ct.muted} />}
        />
        <Toggle
          icon="calendar-outline"
          title="Show reminders in Calendar"
          subtitle="Off: reminders only appear in the Reminders tab"
          value={!!s.calendarShowReminders}
          onChange={(v) => updateSettings({ calendarShowReminders: v })}
        />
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

      <SectionLabel>Apple Calendar sync</SectionLabel>
      <CalendarSyncSettings />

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
            if (!ok) return alert('Face ID or a passcode is not set up on this phone.');
            const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn on Face ID lock' });
            if (res.success) updateSettings({ faceIdLock: true });
          }}
        />
        <Body muted>{cloudEnabled ? 'Your diary syncs to encrypted storage in Frankfurt. Exported files contain readable personal data. Keep them private.' : 'Your data is stored only on this phone. No ads, no tracking. Encrypted cloud backup comes in a later version.'}</Body>
      </Card>

      <SectionLabel>Data</SectionLabel>
      <Card>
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
