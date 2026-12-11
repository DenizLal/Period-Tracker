import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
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
    body: 'We filled the app with practice data so you can try everything safely. It is all made up and is deleted at the end. Use "Hide" to fold this panel down whenever it is in the way.',
    route: '/',
  },
  {
    title: 'Today, day by day',
    body: 'Today shows one day at a time. Swipe left or right for yesterday, tomorrow or any other day, with its calories, check-in and plans. "Back to today" (or tapping Today in the bottom bar) brings you back.',
    route: '/',
  },
  {
    title: 'Your cycle ring',
    body: 'Each segment is one day of your cycle, starting at the top. The circle with a number is today, with the calendar date outside it. The red date at the top is when your next period is expected. Solid = already happened, faded = predicted.',
    route: '/',
  },
  {
    title: 'Colors & the "?"',
    body: 'Red = period, green = follicular phase, light purple = fertile window, dark purple = ovulation, yellow/orange = luteal phase. Tap the middle of the ring to read what happens in your body now. Every "?" in the app explains the symbols next to it.',
    route: '/',
  },
  {
    title: 'Log how you feel',
    body: 'Tap the small "How are you today?" bubble at the top, then tap a mood. Every tap is saved right away, with no save button needed. "Mood, symptoms & more" has the full list.',
    route: '/',
    task: { label: 'Tap a mood', done: (n, s) => n.moods > s.moods },
  },
  {
    title: 'Your next 7 days',
    body: 'Small icons under each date show plans, workouts and period days. Tap a date to see just that day\'s plans. Swipe the card sideways to go week by week.',
    route: '/',
  },
  {
    title: 'Plan something',
    body: 'In the day\'s plan, tap Event. A title is optional: picking a category (each has its own icon and color) is enough. Add a time, an end time and notes, then tap Add at the top or bottom.',
    route: '/',
    task: { label: 'Add a plan', done: (n, s) => n.events > s.events },
  },
  {
    title: 'The calendar',
    body: 'Switch between Year, Month, Week and Day at the top, or pinch. Swipe sideways for other months. "Cycle on/off" hides your cycle colors. The round + adds a plan on any view. Tap Calendar in the bar again to get back to this month.',
    route: '/calendar',
  },
  {
    title: 'Week view',
    body: 'Tap "Week": every column is a day, every row an hour. Swipe sideways for more days. Pinch or use − and + to zoom the hours. "↑ 2 earlier" means plans are above; tap it to jump there. Tap an empty hour to plan something at that time.',
    route: '/calendar',
  },
  {
    title: 'Track a workout',
    body: 'Tap "Log workout", pick a type and duration, and save. Add a start and end time, or open "More details" for distance, calories or sets and reps. Not in the list? Choose "Other…" and type your own.',
    route: '/workout',
    task: { label: 'Log a workout', done: (n, s) => n.workouts > s.workouts },
  },
  {
    title: 'Calories, protein & shopping',
    body: 'At the top is your daily plan: eaten, burned and what is left. Tap + next to a meal to log it. Further down is your shopping list (type and press Enter), and "tips for this phase" with research-backed food tips.',
    route: '/food',
    task: { label: 'Log a meal', done: (n, s) => n.meals > s.meals },
  },
  {
    title: 'Reminders & to-dos',
    body: 'Pills, supplements and anything else: every day, every other day, only on chosen days, or once, at one or more times. Tick them off when taken. Below is your to-do list. Reminders only show in the Calendar if you switch that on.',
    route: '/reminders',
  },
  {
    title: 'Your cycle in detail',
    body: 'Log your period with one tap. The cycle calendar shows only your cycle; tap a day to log it. Below are your next periods as ranges, how regular your cycle is, and tips for this phase.',
    route: '/health',
  },
  { title: 'Sleep', body: 'Record sleep on the wake-up date. Include the date for each time.', route: '/sleep' },
  { title: 'Insights', body: 'Compare logged observations over time. Associations can have other explanations.', route: '/insights' },
  {
    title: 'Make it yours',
    body: 'Tap the gear on Today for Settings: Appearance (5 color styles), which tabs you see, your own categories, reminders, Apple Calendar sync and Face ID. "How AllTrack works" in Settings explains everything again any time.',
    route: '/',
  },
  {
    title: "You're ready! 🎉",
    body: 'Next, the practice data is deleted and you set up AllTrack with your own data. You can replay this tour any time in Settings. Something to change? "Send feedback" at the bottom of Today or in Settings goes straight to the developer.',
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
