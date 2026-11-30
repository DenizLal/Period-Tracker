import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Text';
import { useStore } from '../state/store';
import { Button, Card, SectionLabel } from '../ui/components';
import { GUIDE_STEPS } from '../ui/GuideOverlay';
import { ModalScreen } from '../ui/Modal';
import { PHASE_LABEL, useCardTheme } from '../ui/theme';

/** "How AllTrack works": the tour's explanations to look up any time, without practice data. */
export default function Help() {
  const t = useCardTheme();
  const [open, setOpen] = useState<number | null>(null);
  const topics = GUIDE_STEPS.slice(1, -1);
  const phases = ['period', 'follicular', 'fertile', 'ovulation', 'luteal'] as const;

  return (
    <ModalScreen title="How AllTrack works">
      <SectionLabel>Cycle colors</SectionLabel>
      <Card>
        {phases.map((p) => (
          <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: t.phase[p] }} />
            <Text style={{ color: t.text, fontSize: 15 }}>{PHASE_LABEL[p]}</Text>
          </View>
        ))}
        <Text style={{ color: t.muted, fontSize: 13 }}>Solid = logged or already happened. Faded or dashed = predicted. Fertile window and ovulation are estimates, not birth control.</Text>
      </Card>

      <SectionLabel>Topics</SectionLabel>
      {topics.map((s, i) => (
        <Card key={s.title}>
          <Pressable onPress={() => setOpen(open === i ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: open === i }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ flex: 1, color: t.text, fontSize: 16, fontWeight: '700' }}>{s.title}</Text>
            <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={18} color={t.muted} />
          </Pressable>
          {open === i ? (
            <>
              <Text style={{ color: t.muted, fontSize: 15, lineHeight: 21 }}>{s.body}</Text>
              {s.route ? (
                <Pressable
                  onPress={() => {
                    router.dismissAll();
                    router.navigate(s.route as never);
                  }}
                >
                  <Text style={{ color: t.accent, fontWeight: '700' }}>Go there ›</Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </Card>
      ))}

      <Button
        kind="soft"
        icon="school-outline"
        label="Replay the guided tour"
        onPress={() => {
          useStore.getState().startGuide();
          router.dismissAll();
        }}
      />
    </ModalScreen>
  );
}
