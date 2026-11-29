import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GuideMetrics, guideMetrics, useStore } from '../state/store';
import { tap } from './components';
import { radius, useTheme } from './theme';

type Metrics = GuideMetrics;
type Step = {
  title: string;
  body: string;
  /** Screen to open when the step starts */
  route?: string;
  /** Something the user should try; the step is ✓ once it happened */
  task?: { label: string; done: (now: Metrics, start: Metrics) => boolean };
};

export const GUIDE_STEPS: Step[] = [
  {
    title: 'Welcome to the tour 👋',
    body: 'We filled the app with practice data so you can try everything. It is all made up and will be deleted at the end.',
    route: '/',
  },
  {
    title: 'Your cycle ring',
    body: 'Each segment is one day of your cycle, and the circle with a number is today (the tiny date next to it is the calendar date). Tap the middle to read about this phase, and "?" for what the colors mean. Swipe left or right to see other days.',
    route: '/',
  },
  {
    title: 'Log how you feel',
    body: 'Scroll down to "How are you today?" and tap a mood. Every tap is saved right away, with no save button needed.',
    route: '/',
    task: { label: 'Tap a mood', done: (n, s) => n.moods > s.moods },
  },
  {
    title: 'Plan something',
    body: 'In "Today\'s plan", tap Event. Give it a name, pick a category (each has its own icon and color) and a time, then tap Add.',
    route: '/',
    task: { label: 'Add a plan', done: (n, s) => n.events > s.events },
  },
  {
    title: 'Your week at a glance',
    body: 'Switch to "Week": every column is a day, every row an hour. Swipe sideways for more days, pinch or use + and − to zoom the hours. Tap a block to edit it, an empty hour or the round + to plan something.',
    route: '/calendar',
  },
  {
    title: 'Track a workout',
    body: 'Tap "Log workout", pick a type and duration, and save. Open "More details" for exact time, distance, calories or sets and reps.',
    route: '/workout',
    task: { label: 'Log a workout', done: (n, s) => n.workouts > s.workouts },
  },
  {
    title: 'Calories & protein',
    body: 'At the top is your daily plan: eaten, burned and what is left, like in Yazio. Tap + next to a meal and log what you ate.',
    route: '/food',
    task: { label: 'Log a meal', done: (n, s) => n.meals > s.meals },
  },
  {
    title: 'Pills & supplements',
    body: 'Add reminders that repeat every day or only on the days you choose, and tick them off when taken. They stay on this page unless you switch on "Show reminders in Calendar".',
    route: '/reminders',
  },
  {
    title: 'Your cycle in detail',
    body: 'Here you log your period with one tap, see a calendar with just your cycle, your next periods as ranges and how regular your cycle is.',
    route: '/health',
  },
  {
    title: 'Make it yours',
    body: 'Tap the gear on the Today screen for Settings: pick one of 7 looks for the app, choose which tabs you see, create categories with your own colors, set reminders and your calorie plan.',
    route: '/',
  },
  {
    title: "You're ready! 🎉",
    body: 'Next, the practice data is deleted and you set up AllTrack with your own data. You can replay this guide any time in Settings.',
  },
];


/** Floating step-by-step guide shown during the first-launch tour. */
export function GuideOverlay() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const guide = useStore((s) => s.guide);
  // Minimizing applies to the current step only; the next step opens the panel again.
  const minimized = !!guide.minimized;
  const setMinimized = (v: boolean) => useStore.getState().setGuideMinimized(v);
  const step = GUIDE_STEPS[guide.step] ?? GUIDE_STEPS[0];
  // ✓ once the user did the step's task since the step began.
  const done = useStore((s) => (step.task ? step.task.done(guideMetrics(s), s.guide.baseline ?? guideMetrics(s)) : true));
  const last = guide.step === GUIDE_STEPS.length - 1;

  // When a step starts, open its screen.
  useEffect(() => {
    if (!guide.active) return;
    if (step.route) router.navigate(step.route as never);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guide.active, guide.step]);

  if (!guide.active) return null;
  // Over pop-up screens, shrink to a small pill so it doesn't cover the form.
  const onTab = ['/', '/calendar', '/health', '/workout', '/food', '/reminders'].includes(pathname);
  const small = minimized || !onTab;

  const go = (n: number) => {
    tap();
    useStore.getState().setGuideStep(n);
  };
  const finish = () => {
    useStore.getState().finishGuide();
    router.replace('/onboarding');
  };

  if (small) {
    return (
      <Pressable
        onPress={() => setMinimized(false)}
        style={{ position: 'absolute', right: 12, bottom: insets.bottom + (onTab ? 64 : 12), flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.text, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999 }}
        accessibilityLabel="Open the guide"
      >
        <Ionicons name="chevron-up" size={16} color={t.bg} />
        <Text style={{ color: t.bg, fontWeight: '700', fontSize: 13 }}>
          Show guide {guide.step + 1}/{GUIDE_STEPS.length}
          {step.task && !done ? `: ${step.task.label}` : ''}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={{ position: 'absolute', left: 10, right: 10, bottom: insets.bottom + 58, backgroundColor: t.text, borderRadius: radius.lg, paddingHorizontal: 16, paddingBottom: 16, gap: 10, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
      {/* Handle: tap to fold the guide down and see the screen behind it */}
      <Pressable onPress={() => setMinimized(true)} accessibilityLabel="Hide the guide" style={{ alignItems: 'center', paddingTop: 8, gap: 2 }}>
        <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: t.bg, opacity: 0.45 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ color: t.bg, opacity: 0.7, fontSize: 11, fontWeight: '700' }}>Hide</Text>
          <Ionicons name="chevron-down" size={13} color={t.bg} style={{ opacity: 0.7 }} />
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: t.bg, opacity: 0.7, fontSize: 12, fontWeight: '700' }}>
          GUIDE {guide.step + 1} / {GUIDE_STEPS.length}
        </Text>
        <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: t.bg + '33' }}>
          <View style={{ width: `${((guide.step + 1) / GUIDE_STEPS.length) * 100}%`, height: 3, borderRadius: 2, backgroundColor: t.accent }} />
        </View>
      </View>
      <Text style={{ color: t.bg, fontSize: 18, fontWeight: '800' }}>{step.title}</Text>
      <Text style={{ color: t.bg, fontSize: 14, lineHeight: 20, opacity: 0.9 }}>{step.body}</Text>
      {step.task ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={done ? '#5CC196' : t.bg} />
          <Text style={{ color: t.bg, fontWeight: '700' }}>{done ? 'Nice, done!' : `Try it: ${step.task.label}`}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {guide.step > 0 ? (
          <Pressable onPress={() => go(guide.step - 1)} style={{ paddingVertical: 10, paddingHorizontal: 12 }}>
            <Text style={{ color: t.bg, fontWeight: '700' }}>Back</Text>
          </Pressable>
        ) : (
          <Pressable onPress={finish} style={{ paddingVertical: 10, paddingHorizontal: 12 }}>
            <Text style={{ color: t.bg, opacity: 0.7, fontWeight: '700' }}>Skip tour</Text>
          </Pressable>
        )}
        <View style={{ flex: 1 }} />
        {step.task && !done ? (
          <Pressable onPress={() => go(guide.step + 1)} style={{ paddingVertical: 10, paddingHorizontal: 12 }}>
            <Text style={{ color: t.bg, opacity: 0.7, fontWeight: '700' }}>Skip step</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={() => (last ? finish() : go(guide.step + 1))}
          style={{ backgroundColor: t.accent, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 12, opacity: step.task && !done ? 0.5 : 1 }}
          disabled={!!step.task && !done}
        >
          <Text style={{ color: '#fff', fontWeight: '800' }}>{last ? 'Finish & set up' : 'Next'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
