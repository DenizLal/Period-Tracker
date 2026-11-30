import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text, TextInput } from './Text';
import { ListKey, useStore } from '../state/store';
import { Card, Chip, ChipRow } from './components';
import { useCardTheme } from './theme';

/**
 * A simple tick-off list (to-do or shopping): type and press Enter to add,
 * tap the circle to tick, the × to remove, "Clear ticked" to tidy up.
 */
export function Checklist({ list, placeholder, suggestions = [] }: { list: ListKey; placeholder: string; suggestions?: string[] }) {
  const t = useCardTheme();
  const items = useStore((s) => s[list]);
  const { addListItem, toggleListItem, removeListItem, clearDone } = useStore.getState();
  const [text, setText] = useState('');
  const open = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);
  const add = (v = text) => {
    const title = v.trim();
    if (title) addListItem(list, title.replace(/^./, (c) => c.toUpperCase()));
    setText('');
  };
  const unused = suggestions.filter((s) => !items.some((i) => i.title.toLowerCase() === s.toLowerCase())).slice(0, 6);

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.cardAlt, borderRadius: 12, paddingHorizontal: 12 }}>
        <Ionicons name="add" size={20} color={t.accent} />
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => add()}
          placeholder={placeholder}
          placeholderTextColor={t.muted}
          returnKeyType="done"
          submitBehavior="submit"
          style={{ flex: 1, color: t.text, fontSize: 16, paddingVertical: 12 }}
        />
        {text.trim() ? (
          <Pressable onPress={() => add()} hitSlop={8} accessibilityLabel="Add">
            <Text style={{ color: t.accent, fontWeight: '700', fontSize: 15 }}>Add</Text>
          </Pressable>
        ) : null}
      </View>
      {unused.length ? (
        <ChipRow>
          {unused.map((s) => (
            <Chip key={s} label={s} icon="add" onPress={() => add(s)} />
          ))}
        </ChipRow>
      ) : null}
      {items.length === 0 ? <Text style={{ color: t.muted, fontSize: 14 }}>Nothing on the list yet.</Text> : null}
      {[...open, ...done].map((i) => (
        <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable onPress={() => toggleListItem(list, i.id)} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: i.done }} accessibilityLabel={i.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <Ionicons name={i.done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={i.done ? t.success : t.muted} />
            <Text style={{ flex: 1, color: t.text, fontSize: 16, textDecorationLine: i.done ? 'line-through' : 'none', opacity: i.done ? 0.55 : 1 }}>{i.title}</Text>
          </Pressable>
          <Pressable onPress={() => removeListItem(list, i.id)} hitSlop={8} accessibilityLabel={`Remove ${i.title}`}>
            <Ionicons name="close" size={18} color={t.muted} />
          </Pressable>
        </View>
      ))}
      {done.length ? (
        <Pressable onPress={() => clearDone(list)} style={{ alignSelf: 'flex-start' }}>
          <Text style={{ color: t.accent, fontWeight: '700', fontSize: 13 }}>Clear ticked ({done.length})</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}
