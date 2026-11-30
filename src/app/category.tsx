import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { alert } from '../ui/alert';
import React, { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Text } from '../ui/Text';
import { uid, useStore } from '../state/store';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../ui/categories';
import { Button, Card, IconName, SectionLabel } from '../ui/components';
import { Field, ModalScreen } from '../ui/Modal';
import { useTheme } from '../ui/theme';


/** Create or edit a plan category: name, icon and color. */
export default function CategoryScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.settings.categories.find((c) => c.id === id));
  const saveCategory = useStore((s) => s.saveCategory);
  const removeCategory = useStore((s) => s.removeCategory);
  const [name, setName] = useState(existing?.name ?? '');
  const [icon, setIcon] = useState<string>(existing?.icon ?? 'star');
  const [color, setColor] = useState(existing?.color ?? CATEGORY_COLORS[6]);

  const save = () => saveCategory({ id: existing?.id ?? `c-${uid()}`, name: name.trim(), icon, color });

  return (
    <ModalScreen title={existing ? 'Edit category' : 'New category'} onSave={name.trim() ? save : undefined}>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 6 }}>
        <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon as IconName} size={32} color={color} />
        </View>
        <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>{name.trim() || 'Category name'}</Text>
      </View>
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Gym, Book club, Kids" autoFocus={!existing} maxLength={24} />

      <SectionLabel>Color</SectionLabel>
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
          {CATEGORY_COLORS.map((c) => (
            <Pressable key={c} onPress={() => setColor(c)} accessibilityLabel={`Color ${c}`} accessibilityState={{ selected: c === color }} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c, alignItems: 'center', justifyContent: 'center', borderWidth: c === color ? 3 : 0, borderColor: t.card }}>
              {c === color ? <Ionicons name="checkmark" size={20} color="#fff" /> : null}
            </Pressable>
          ))}
        </View>
      </Card>

      <SectionLabel>Icon</SectionLabel>
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
          {CATEGORY_ICONS.map((i) => (
            <Pressable key={i} onPress={() => setIcon(i)} accessibilityLabel={`Icon ${i}`} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: i === icon ? color + '33' : t.cardAlt }}>
              <Ionicons name={i} size={22} color={i === icon ? color : t.muted} />
            </Pressable>
          ))}
        </View>
      </Card>

      {existing ? (
        <Button
          kind="plain"
          icon="trash-outline"
          label="Delete category"
          onPress={() => {
            const del = () => {
              removeCategory(existing.id);
              router.back();
            };
            if (Platform.OS === 'web') return del();
            alert('Delete this category?', 'Plans in it are kept, just without a category.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: del },
            ]);
          }}
        />
      ) : null}
    </ModalScreen>
  );
}
