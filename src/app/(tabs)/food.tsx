import { GuideMark } from '../../ui/GuideMark';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../ui/Text';
import { tipsFor } from '../../lib/tips';
import { useCycle } from '../../state/useCycle';
import { Meal, useStore } from '../../state/store';
import { CalorieCard } from '../../ui/CalorieCard';
import { Checklist } from '../../ui/Checklist';
import { Body, Button, Card, Header, IconButton, Row, Screen, SectionLabel } from '../../ui/components';
import { TipsButton } from '../../ui/TipsButton';
import { useCardTheme, useTheme } from '../../ui/theme';

const SLOTS: { key: Meal['slot']; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { key: 'breakfast', label: 'Breakfast', icon: 'cafe-outline' },
  { key: 'lunch', label: 'Lunch', icon: 'restaurant-outline' },
  { key: 'dinner', label: 'Dinner', icon: 'moon-outline' },
  { key: 'snack', label: 'Snacks', icon: 'ice-cream-outline' },
];

export default function Food() {
  const t = useTheme();
  const ct = useCardTheme();
  const scroll = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const guiding = useStore(s => s.guide.active && s.guide.step === 10);
  const male = useStore(state => state.settings.male);
  const { today, todayInfo } = useCycle();
  const meals = useStore((s) => s.meals).filter((m) => m.date === today);
  const water = useStore((s) => s.logs[today]?.water ?? 0);
  const updateLog = useStore((s) => s.updateLog);
  const removeMeal = useStore((s) => s.removeMeal);

  return (
    <Screen scrollRef={scroll}>
      <Header subtitle="Today" title="Food" />

      <CalorieCard date={today} />

      <Card>
        <Row icon="water-outline" iconColor={t.phase.fertile} title={`Water: ${water * 250} ml`} subtitle="One block = one glass (250 ml)" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconButton icon="remove" label="Less water" onPress={() => updateLog(today, { water: Math.max(0, water - 1) })} />
          <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: 8 }, (_, i) => (
              <View key={i} style={{ flex: 1, height: 22, borderRadius: 6, backgroundColor: i < water ? t.phase.fertile : ct.cardAlt }} />
            ))}
          </View>
          <IconButton icon="add" label="More water" onPress={() => updateLog(today, { water: water + 1 })} />
        </View>
      </Card>

      {SLOTS.map((slot) => {
        const items = meals.filter((m) => m.slot === slot.key);
        return (
          <View key={slot.key} onLayout={guiding && slot.key === 'breakfast' ? event => {
            scroll.current?.scrollTo({ y: event.nativeEvent.layout.y - 16, animated: false });
          } : undefined}>
          <Card>
            <Row
              icon={slot.icon}
              title={slot.label}
              subtitle={items.length ? `${items.reduce((a, m) => a + (m.kcal ?? 0), 0)} kcal` : 'Nothing logged'}
              right={
                <Pressable onPress={() => router.push(`/new-meal?date=${today}&slot=${slot.key}`)} hitSlop={8} accessibilityLabel={`Add ${slot.label}`}>
                  <GuideMark step={10} /><Ionicons name="add-circle" size={28} color={ct.accent} />
                </Pressable>
              }
            />
            {items.map((m) => (
              <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 46 }}>
                <View style={{ flex: 1 }}>
                  <Body>{m.name}</Body>
                  {m.protein || m.carbs || m.fat ? (
                    <Text style={{ color: ct.muted, fontSize: 12 }}>
                      P {m.protein ?? 0} g · C {m.carbs ?? 0} g · F {m.fat ?? 0} g
                    </Text>
                  ) : null}
                </View>
                <Text style={{ color: ct.muted, marginRight: 10 }}>{m.kcal ? `${m.kcal} kcal` : ''}</Text>
                <Pressable onPress={() => removeMeal(m.id)} hitSlop={8} accessibilityLabel="Delete meal">
                  <Ionicons name="close-circle-outline" size={18} color={ct.muted} />
                </Pressable>
              </View>
            ))}
          </Card>
          </View>
        );
      })}

      <SectionLabel>Shopping list</SectionLabel>
      <Checklist list="shopping" placeholder="Add an item and press Enter" suggestions={['Spinach', 'Lentils', 'Eggs', 'Greek yogurt', 'Oats', 'Salmon', 'Bananas', 'Nuts']} />

      {!male && <TipsButton tips={tipsFor('food', todayInfo.phase)} title="Food tips for this phase" />}

      <Card>
        <Row icon="barcode-outline" title="Barcode scanner, food database & recipes" subtitle="The full food tracker (like Yazio) is planned for a later version." />
        <Button kind="soft" label="Log a meal" icon="add" onPress={() => router.push(`/new-meal?date=${today}`)} />
      </Card>
    </Screen>
  );
}
