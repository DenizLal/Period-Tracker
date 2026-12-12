import { GuideMark } from '../../ui/GuideMark';
import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { View, Text, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import type { ColorValue, TextStyle } from 'react-native';
import { tr } from '../../i18n';
import { useStore } from '../../state/store';
import { useUi } from '../../state/ui';
import type { IconName } from '../../ui/components';
import { useTheme } from '../../ui/theme';

function icon(name: IconName, focusedName: IconName) {
  return function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    const index = ({ sunny: 0, calendar: 7, analytics: 14 } as Record<string, number>)[focusedName];
    return <View><Ionicons name={focused ? focusedName : name} color={color as string} size={size} />
      {index !== undefined && <GuideMark step={index} />}
    </View>;
  };
}

export default function TabsLayout() {
  const t = useTheme();
  const {width} = useWindowDimensions();
  const tabScroll = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const step = useStore(s => s.guide.active ? s.guide.step : -1);
  React.useEffect(() => {
    if (step < 0) return;
    if ([11, 13, 14].includes(step)) tabScroll.current?.scrollToEnd({ animated: false });
    else tabScroll.current?.scrollTo({ x: 0, animated: false });
  }, [step, width]);
  const onboarded = useStore((s) => s.settings.onboarded);
  const tabs = useStore((s) => s.settings.tabs);
  // Re-render all tabs when the date format changes.
  const dateOrder = useStore((s) => s.settings.dateOrder);
  const themeId = useStore((s) => s.settings.theme);
  const lang = useStore((s) => s.settings.language ?? 'en');
  if (!onboarded) return <Redirect href="/onboarding" />;
  const crowded = Object.values(tabs).filter(Boolean).length >= 5;
  const labelStyle: TextStyle = t.font.label
    ? { fontSize: crowded ? 8.5 : 10, fontFamily: t.font.label, letterSpacing: crowded ? 0 : 0.6, textTransform: t.font.labelUpper ? 'uppercase' : 'none', textAlign: 'center' }
    : { fontSize: crowded ? 10 : 11, fontWeight: '600', letterSpacing: crowded ? -0.2 : 0, textAlign: 'center' };

  return (
    <Tabs
      key={`${dateOrder}-${themeId}-${lang}`}
      tabBar={width / (1 + Object.values(tabs).filter(Boolean).length) < 52 ? ({state,descriptors,emitter,navigateToTab,insets}) => (
        <ScrollView ref={tabScroll} horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0, backgroundColor:t.tabBg}} contentContainerStyle={{paddingBottom:insets.bottom}}>
          {state.routes.map((route,i)=>{
            if (route.name !== 'index' && !tabs[route.name as keyof typeof tabs]) return null;
            const options=descriptors[route.key].options;
            const focused=state.index===i, color=focused ? t.tabActive : t.tabInactive;
            return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{selected:focused}} onPress={()=>{
              const event=emitter.emit({type:'tabPress',target:route.key,canPreventDefault:true});
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }} style={{minWidth:68,paddingHorizontal:5,height:54,alignItems:'center',justifyContent:'center'}}>
              {options.tabBarIcon?.({focused,color,size:22})}<Text style={[labelStyle,{color}]}>{options.title}</Text>
            </Pressable>;
          })}
        </ScrollView>
      ) : undefined}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.tabActive,
        tabBarInactiveTintColor: t.tabInactive,
        tabBarStyle: { backgroundColor: t.tabBg, borderTopColor: t.dark ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.06)' },
        // Slightly smaller labels when all six tabs are shown, so "Reminders" fits.
        tabBarLabelStyle: labelStyle,
        tabBarItemStyle: crowded ? { paddingHorizontal: 0 } : undefined,
        // Long names (e.g. "Erinnerungen", "Нагадування") shrink to fit instead of being cut off.
        tabBarLabel: ({ color, children }) => (
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={[labelStyle, { color }]}>
            {children}
          </Text>
        ),
        sceneStyle: { backgroundColor: t.bg },
      }}
    >
      {/* Today is always shown; the others can be switched off in Settings. */}
      <Tabs.Screen
        name="index"
        options={{ title: tr('Today'), tabBarIcon: icon('sunny-outline', 'sunny') }}
        // Tapping Today again jumps back to today.
        listeners={({ navigation }) => ({ tabPress: () => navigation.isFocused() && useUi.getState().resetToday() })}
      />
      <Tabs.Screen
        name="calendar"
        options={{ title: tr('Calendar'), tabBarIcon: icon('calendar-outline', 'calendar'), href: tabs.calendar ? undefined : null }}
        // Tapping Calendar again returns to this month's month view.
        listeners={({ navigation }) => ({ tabPress: () => navigation.isFocused() && useUi.getState().resetCalendar() })}
      />
      <Tabs.Screen name="health" options={{ title: tr('Cycle'), tabBarIcon: icon('water-outline', 'water'), href: tabs.health ? undefined : null }} />
      <Tabs.Screen name="workout" options={{ title: tr('Workout'), tabBarIcon: icon('barbell-outline', 'barbell'), href: tabs.workout ? undefined : null }} />
      <Tabs.Screen name="food" options={{ title: tr('Food'), tabBarIcon: icon('nutrition-outline', 'nutrition'), href: tabs.food ? undefined : null }} />
      <Tabs.Screen name="sleep" options={{ title: tr('Sleep'), tabBarIcon: icon('moon-outline', 'moon'), href: tabs.sleep ? undefined : null }} />
      <Tabs.Screen name="insights" options={{ title: tr('Insights'), tabBarIcon: icon('analytics-outline', 'analytics'), href: tabs.insights ? undefined : null }} />
      <Tabs.Screen name="reminders" options={{ title: tr('Reminders'), tabBarIcon: icon('alarm-outline', 'alarm'), href: tabs.reminders ? undefined : null }} />
    </Tabs>
  );
}
