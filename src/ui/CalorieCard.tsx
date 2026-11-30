import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import Svg, { Circle } from 'react-native-svg';
import type { ISODate } from '../lib/dates';
import { useNutritionDay } from '../state/useNutrition';
import { Button, Card } from './components';
import { useCardTheme } from './theme';

const SIZE = 132;
const STROKE = 11;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

function Bar({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const t = useCardTheme();
  const pct = goal ? Math.min(1, value / goal) : 0;
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={{ color: t.text, fontSize: 13, fontWeight: '700' }}>{label}</Text>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: t.cardAlt }}>
        <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: color }} />
      </View>
      <Text style={{ color: t.muted, fontSize: 12 }}>
        {Math.round(value)} / {goal} g
      </Text>
    </View>
  );
}

/** Calories eaten vs. today's goal, plus macros, like Yazio. */
export function CalorieCard({ date, compact }: { date: ISODate; compact?: boolean }) {
  const t = useCardTheme();
  const n = useNutritionDay(date);

  if (!n.plan || n.target === undefined || n.remaining === undefined) {
    return (
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: t.warningSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="flame" size={22} color={t.warning} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>Your calorie & protein plan</Text>
            <Text style={{ color: t.muted, fontSize: 13 }}>Answer a few questions to get daily goals.{n.eaten.kcal ? ` ${n.eaten.kcal} kcal logged today.` : ''}</Text>
          </View>
        </View>
        <Button label="Set up my plan" icon="sparkles" onPress={() => router.push('/nutrition-setup')} />
      </Card>
    );
  }

  const over = n.remaining < 0;
  const pct = Math.min(1, n.eaten.kcal / n.target);
  return (
    <Card tint={t.success} onPress={compact ? () => router.push('/food') : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>{n.eaten.kcal}</Text>
          <Text style={{ color: t.muted, fontSize: 12, fontWeight: '600' }}>Eaten</Text>
        </View>
        <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={t.cardAlt} strokeWidth={STROKE} fill="none" />
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={over ? t.warning : t.success} strokeWidth={STROKE} fill="none" strokeLinecap="round" strokeDasharray={`${CIRC * pct} ${CIRC}`} />
          </Svg>
          <Text style={{ color: over ? t.warning : t.text, fontSize: 26, fontWeight: '800' }}>{Math.abs(n.remaining)}</Text>
          <Text style={{ color: t.muted, fontSize: 12, fontWeight: '600' }}>{over ? 'kcal over' : 'kcal left'}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>{n.burned}</Text>
          <Text style={{ color: t.muted, fontSize: 12, fontWeight: '600' }}>Burned</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Bar label="Carbs" value={n.eaten.carbs} goal={n.plan.carbs} color="#E59A3A" />
        <Bar label="Protein" value={n.eaten.protein} goal={n.plan.protein} color={t.accent} />
        <Bar label="Fat" value={n.eaten.fat} goal={n.plan.fat} color="#4A7BD0" />
      </View>
      <Pressable onPress={() => router.push('/nutrition-setup')} hitSlop={6} style={{ flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
        <Text style={{ color: t.muted, fontSize: 12 }}>
          Goal today: {n.target} kcal{n.lutealBonus ? ' (incl. +100 before your period)' : ''} ·{' '}
        </Text>
        <Text style={{ color: t.accent, fontSize: 12, fontWeight: '700' }}>Edit plan</Text>
      </Pressable>
    </Card>
  );
}
