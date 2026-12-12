import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CycleMode } from '../lib/cycle';
import { ISODate, addDays, today } from '../lib/dates';
import { requestPermission } from '../lib/notifications';
import type { Goal } from '../lib/tips';
import { LANGS } from '../i18n';
import { TabKey, pillReminder, useStore } from '../state/store';
import { Backdrop, Body, Button, Card, Chip, ChipRow, Row } from '../ui/components';
import { DateField } from '../ui/DateField';
import { GOALS, MODES } from '../ui/options';
import { ThemePicker } from '../ui/ThemePicker';
import { Account } from '../ui/Account';
import { cloudEnabled } from '../state/cloud';
import { DEFAULT_PROFILE, NutritionForm, isProfileValid } from '../ui/NutritionForm';
import { useCardTheme, useTheme } from '../ui/theme';
import type { NutritionProfile } from '../lib/nutrition';


export default function Onboarding() {
  const t = useTheme();
  const ct = useCardTheme();
  const t0 = today();
  const onboarded = useStore((s) => s.settings.onboarded);
  const male = useStore(state => !!state.settings.male);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<CycleMode>('natural');
  const [lastPill, setLastPill] = useState<ISODate | undefined>();
  const [lastPeriod, setLastPeriod] = useState<ISODate | undefined>();
  const [periodDays, setPeriodDays] = useState(5);
  const [tabs, setTabs] = useState<Record<TabKey, boolean>>({ calendar: true, health: !male, workout: true, food: true, reminders: true, sleep: true, insights: true });
  const [goals, setGoals] = useState<Goal[]>([]);
  const [nutrition, setNutrition] = useState<NutritionProfile>({ ...DEFAULT_PROFILE, sex: male ? 'male' : 'female' });
  const [wantsPlan, setWantsPlan] = useState(true);
  const guideDone = useStore((s) => s.guide.done);
  const lang = useStore((s) => s.settings.language);
  const STEPS = (tabs.food ? 5 : 4) - (male ? 2 : 0);
  const page = male && step > 0 ? step + 2 : step;
  function chooseProfile(selected: boolean) {
    useStore.getState().updateSettings({ male: selected });
    setTabs({ ...tabs, health: !selected });
    setNutrition({ ...nutrition, sex: selected ? 'male' : 'female', lutealFlex: false });
    setMode('natural');
    setLastPeriod(undefined);
    setLastPill(undefined);
  }

  const startGuide = () => {
    useStore.getState().startGuide();
    router.replace('/');
  };

  const finish = async () => {
    const st = useStore.getState();
    if (lastPeriod) {
      // Log the last period as medium flow so predictions can start right away.
      for (let i = 0; i < periodDays; i++) {
        const d = addDays(lastPeriod, i);
        // Only fill in past days (and the start day); today onwards is for the user to confirm.
        if (d < t0 || i === 0) st.updateLog(d, { flow: i === 1 ? 'heavy' : i >= periodDays - 1 ? 'light' : 'medium' });
      }
    }
    // On the pill: add a daily pill reminder (editable in the Reminders tab).
    if (mode === 'hormonal' && !st.reminders.some((r) => r.kind === 'pill')) st.addReminder(pillReminder());
    st.updateSettings({
      onboarded: true,
      mode,
      calendarShowCycle: !male,
      periodReminder: !male && st.settings.periodReminder,
      lastPillDate: mode === 'postPill' ? lastPill : undefined,
      tabs,
      goals: goals.length ? goals : ['general'],
      modules: { ...st.settings.modules, pillReminder: mode === 'hormonal' },
      nutrition: tabs.food && wantsPlan && isProfileValid(nutrition) ? nutrition : undefined,
      birthYear: tabs.food && wantsPlan && isProfileValid(nutrition) ? new Date().getFullYear() - nutrition.age : undefined,
    });
    await requestPermission().catch(() => false);
    router.replace('/');
  };

  const dateChips = (value: ISODate | undefined, set: (d: ISODate) => void, offsets: [number, string][]) => (
    <ChipRow>
      {offsets.map(([n, label]) => {
        const d = addDays(t0, -n);
        return <Chip key={n} label={label} selected={value === d} onPress={() => set(d)} />;
      })}
    </ChipRow>
  );

  const pages = [
    // 0. Welcome
    <View key="welcome" style={{ gap: 16 }}>
      {/* Language first, so everything after it is readable */}
      <ChipRow>
        {LANGS.map((l) => (
          <Chip key={l.id} label={l.label} selected={(lang ?? 'en') === l.id} onPress={() => useStore.getState().updateSettings({ language: l.id })} />
        ))}
      </ChipRow>
      <ChipRow>
        <Chip label="Cycle tracking" selected={!male} onPress={() => chooseProfile(false)} />
        <Chip label="Male" selected={male} onPress={() => chooseProfile(true)} />
      </ChipRow>
      {male && <Body>Cycle steps will be skipped.</Body>}
      <Text style={{ color: t.text, fontSize: 34, fontWeight: '800', letterSpacing: -0.5 }}>{guideDone ? "Let's set up your tracker" : 'Welcome to AllTrack'}</Text>
      <Body muted style={{ fontSize: 17, lineHeight: 24 }}>
        {guideDone
          ? 'The practice data is gone. A few quick questions and AllTrack is ready for your own data.'
          : male ? 'Your calendar, workouts, sleep and meals in one place.' : 'Your cycle, calendar, reminders, workouts and food in one calm place, with tips backed by research.'}
      </Body>
      <Card>
        <Row icon="flash-outline" title="Under a minute a day" subtitle="Tap, don't type. The app suggests what to log." />
        <Row icon="school-outline" title="Honest science" subtitle="Every tip shows how strong the evidence is." />
        <Row icon="lock-closed-outline" title="Private" subtitle={cloudEnabled ? "Your diary syncs to encrypted storage in Frankfurt." : "Your data stays on your phone. No ads."} />
      </Card>
      <Account setup />
    </View>,

    // 1. Cycle mode
    <View key="mode" style={{ gap: 16 }}>
      <Text style={{ color: t.text, fontSize: 28, fontWeight: '800' }}>Which describes you?</Text>
      <Card>
        {MODES.map((m) => (
          <Pressable key={m.v} onPress={() => setMode(m.v)}>
            <Row title={m.label} subtitle={m.desc} right={<Ionicons name={mode === m.v ? 'radio-button-on' : 'radio-button-off'} size={22} color={mode === m.v ? ct.accent : ct.muted} />} />
          </Pressable>
        ))}
      </Card>
      {mode === 'postPill' ? (
        <Card>
          <Text style={{ color: ct.text, fontWeight: '700', fontSize: 16 }}>When did you take your last pill?</Text>
          <DateField value={lastPill} onChange={setLastPill} max={t0} min={addDays(t0, -365)} placeholder="Tap to choose on the calendar" startOpen={!lastPill} />
        </Card>
      ) : null}
    </View>,

    // 2. Last period
    <View key="period" style={{ gap: 16 }}>
      <Text style={{ color: t.text, fontSize: 28, fontWeight: '800' }}>When did your last period start?</Text>
      <Body muted>This lets AllTrack start predicting right away. You can skip it.</Body>
      <Card>
        {dateChips(lastPeriod, setLastPeriod, [
          [0, 'Today'],
          [1, 'Yesterday'],
          [3, '3 days ago'],
          [7, 'A week ago'],
          [14, '2 weeks ago'],
          [21, '3 weeks ago'],
        ])}
        <DateField label="Or choose on the calendar" value={lastPeriod} onChange={setLastPeriod} max={t0} min={addDays(t0, -180)} />
        {mode === 'postPill' ? <Chip label="No period since stopping the pill" selected={lastPeriod === undefined} onPress={() => setLastPeriod(undefined)} /> : null}
      </Card>
      {lastPeriod ? (
        <Card>
          <Text style={{ color: ct.text, fontWeight: '700', fontSize: 16 }}>How many days does it usually last?</Text>
          <ChipRow>
            {[3, 4, 5, 6, 7].map((n) => (
              <Chip key={n} label={`${n} days`} selected={periodDays === n} onPress={() => setPeriodDays(n)} />
            ))}
          </ChipRow>
        </Card>
      ) : null}
    </View>,

    // 3. Look, sections & goal
    <View key="tabs" style={{ gap: 16 }}>
      <Text style={{ color: t.text, fontSize: 28, fontWeight: '800' }}>Pick your look</Text>
      <Card>
        <ThemePicker />
      </Card>
      <Text style={{ color: t.text, fontSize: 28, fontWeight: '800' }}>What do you want to use?</Text>
      <Body muted>Only the sections you pick appear on the bottom bar. You can change this any time in Settings.</Body>
      <Card>
        {(
          [
            ['calendar', 'calendar-outline', 'Calendar'],
            ['health', 'water-outline', 'Cycle tracking'],
            ['workout', 'barbell-outline', 'Workouts'],
            ['food', 'nutrition-outline', 'Food & water'],
            ['sleep', 'moon-outline', 'Sleep'],
            ['insights', 'analytics-outline', 'Insights'],
            ['reminders', 'alarm-outline', 'Reminders, pills & supplements'],
          ] as const
        ).filter(([key]) => !male || key !== 'health').map(([k, icon, label]) => (
          <Row key={k} icon={icon} title={label} right={<Switch value={tabs[k]} onValueChange={(v) => setTabs({ ...tabs, [k]: v })} trackColor={{ true: ct.accent }} thumbColor="#fff" />} />
        ))}
      </Card>
      {tabs.workout ? (
        <Card>
          <Text style={{ color: ct.text, fontWeight: '700', fontSize: 16 }}>Your fitness goals</Text>
          <Body muted>Pick as many as you like.</Body>
          <ChipRow>
            {GOALS.map((g) => (
              <Chip key={g.v} label={g.label} selected={goals.includes(g.v)} onPress={() => setGoals(goals.includes(g.v) ? goals.filter((x) => x !== g.v) : [...goals, g.v])} />
            ))}
          </ChipRow>
        </Card>
      ) : null}
    </View>,

    // 4. Calorie & protein plan (only with the Food section)
    <View key="nutrition" style={{ gap: 16 }}>
      <Text style={{ color: t.text, fontSize: 28, fontWeight: '800' }}>Your calorie & protein plan</Text>
      <Body muted>Like in Yazio: tell us your goal and we calculate daily targets. You can change this any time.</Body>
      <ChipRow>
        <Chip label="Yes, make me a plan" selected={wantsPlan} onPress={() => setWantsPlan(true)} />
        <Chip label="Not now, just log food" selected={!wantsPlan} onPress={() => setWantsPlan(false)} />
      </ChipRow>
      {wantsPlan ? <NutritionForm value={nutrition} onChange={setNutrition} /> : null}
    </View>,
  ];

  // Already set up (e.g. opened via an old link): go straight to the app.
  if (onboarded && step === 0) return <Redirect href="/" />;

  const canNext = (page !== 1 || mode !== 'postPill' || !!lastPill) && (page !== 4 || !wantsPlan || isProfileValid(nutrition));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: t.bg }}>
      <Backdrop />
      <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 12 }}>
        {Array.from({ length: STEPS }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? t.accent : t.border }} />
        ))}
      </View>
      <ScrollView key={page} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {pages[page]}
      </ScrollView>
      <View style={{ padding: 20, gap: 10 }}>
        {step === 0 && !guideDone ? (
          <>
            <Button label="Show me how it works (2 min)" icon="play" onPress={startGuide} />
            <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center', marginTop: -4 }}>A short guided tour with practice data. It is deleted afterwards.</Text>
            <Button kind="plain" label="Skip the guide and set up" onPress={() => setStep(1)} />
          </>
        ) : (
          <Button
            label={step === STEPS - 1 ? 'Start using AllTrack' : step === 0 ? 'Set up my tracker' : page === 2 && !lastPeriod ? 'Skip' : 'Continue'}
            onPress={() => (step === STEPS - 1 ? finish() : canNext && setStep(step + 1))}
            style={{ opacity: canNext ? 1 : 0.5 }}
          />
        )}
        {step === 0 && guideDone ? <Button kind="plain" label="Show me the guide again" onPress={startGuide} /> : null}
        {step > 0 ? <Button kind="plain" label="Back" onPress={() => setStep(step - 1)} /> : null}
      </View>
    </SafeAreaView>
  );
}
