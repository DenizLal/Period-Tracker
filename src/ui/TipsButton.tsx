import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from './Text';
import type { Tip } from '../lib/tips';
import { TipCard } from './components';
import { radius, useTheme } from './theme';

/** One small line ("💡 3 tips for this phase ›") that opens all tips in a pop-up. */
export function TipsButton({ tips, title = 'Tips for this phase' }: { tips: Tip[]; title?: string }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  if (!tips.length) return null;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.card, borderWidth: 1, borderColor: t.border, borderRadius: radius.lg, paddingVertical: 12, paddingHorizontal: 16, opacity: pressed ? 0.8 : 1 })}
      >
        <Ionicons name="bulb-outline" size={18} color={t.warning} />
        <Text style={{ flex: 1, color: t.text, fontSize: 15, fontWeight: '600' }}>
          {tips.length} {tips.length === 1 ? 'tip' : 'tips'} for this phase
        </Text>
        <Ionicons name="chevron-forward" size={16} color={t.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: t.bg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '85%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 }}>
              <Text style={{ flex: 1, color: t.text, fontSize: 20, fontWeight: '800' }}>{title}</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityLabel="Close">
                <Ionicons name="close-circle" size={28} color={t.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
              {tips.map((tip) => (
                <TipCard key={tip.id} tip={tip} />
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
