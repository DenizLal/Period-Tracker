import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import { EventCategory, useStore } from '../state/store';
import { IconName, tap } from './components';
import { useTheme } from './theme';

export const CATEGORY_COLORS = ['#D9546C', '#E0679A', '#E59A3A', '#D4B02C', '#3E9B74', '#2BA3B4', '#4A7BD0', '#5C6BC0', '#8E6BD6', '#8D6E63', '#607D8B', '#2A2226'];
export const CATEGORY_ICONS: IconName[] = [
  'briefcase', 'people', 'cart', 'person', 'medkit', 'home', 'airplane', 'school', 'heart', 'cafe', 'restaurant', 'gift',
  'musical-notes', 'paw', 'car', 'book', 'brush', 'game-controller', 'film', 'leaf', 'wallet', 'call', 'star', 'calendar',
];

/** Looks up a category; unknown or missing ids get a neutral "Event" style. */
export function useCategoryLookup() {
  const categories = useStore((s) => s.settings.categories);
  const t = useTheme();
  return (id?: string): EventCategory => categories.find((c) => c.id === id) ?? { id: '', name: 'Event', icon: 'calendar', color: t.accent };
}

/** Row of category chips with their icon and color, plus "New". */
export function CategoryPicker({ value, onChange, extra }: { value?: string; onChange: (id?: string) => void; extra?: React.ReactNode }) {
  const t = useTheme();
  const categories = useStore((s) => s.settings.categories);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {extra}
      {categories.map((c) => {
        const sel = c.id === value;
        return (
          <Pressable
            key={c.id}
            onPress={() => {
              tap();
              onChange(sel ? undefined : c.id);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: sel ? c.color : c.color + '1F' }}
          >
            <Ionicons name={c.icon as IconName} size={15} color={sel ? '#fff' : c.color} />
            <Text style={{ color: sel ? '#fff' : t.text, fontSize: 14, fontWeight: '600' }}>{c.name}</Text>
          </Pressable>
        );
      })}
      <Pressable onPress={() => router.push('/category')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.muted }}>
        <Ionicons name="add" size={15} color={t.muted} />
        <Text style={{ color: t.muted, fontSize: 14, fontWeight: '600' }}>New category</Text>
      </Pressable>
    </View>
  );
}
