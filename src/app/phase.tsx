import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Text } from '../ui/Text';
import type { Phase } from '../lib/cycle';
import { PHASE_INFO } from '../lib/phases';
import { tipsFor } from '../lib/tips';
import { Body, Card, SectionLabel, TipCard } from '../ui/components';
import { ModalScreen } from '../ui/Modal';
import { useCardTheme, useTheme } from '../ui/theme';

/** Explanation of a cycle phase, opened by tapping the middle of the cycle ring. */
export default function PhaseScreen() {
  const t = useTheme();
  const ct = useCardTheme();
  const { phase = 'follicular' } = useLocalSearchParams<{ phase?: Exclude<Phase, 'none'> }>();
  const info = PHASE_INFO[phase] ?? PHASE_INFO.follicular;
  const bullet = (s: string) => (
    <View key={s} style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.phase[phase], marginTop: 7 }} />
      <Body style={{ flex: 1 }}>{s}</Body>
    </View>
  );
  const tips = [...tipsFor('workout', phase), ...tipsFor('food', phase)].filter((x) => x.phases?.includes(phase)).slice(0, 3);

  return (
    <ModalScreen title={info.name}>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 8 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.phaseSoft[phase], alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: t.phase[phase] }} />
        </View>
        <Text style={{ color: t.text, fontSize: 26, fontWeight: '800' }}>{info.name}</Text>
        <Text style={{ color: t.muted, fontSize: 15 }}>{info.short}</Text>
      </View>
      <Card>
        <Text style={{ color: ct.text, fontSize: 16, fontWeight: '700' }}>What happens</Text>
        <Body>{info.whatHappens}</Body>
      </Card>
      <Card>
        <Text style={{ color: ct.text, fontSize: 16, fontWeight: '700' }}>You may notice</Text>
        {info.youMayNotice.map(bullet)}
        <Text style={{ color: ct.muted, fontSize: 12 }}>Everyone is different. Your own logs will show your patterns over time.</Text>
      </Card>
      <Card>
        <Text style={{ color: ct.text, fontSize: 16, fontWeight: '700' }}>Good to know</Text>
        {info.goodToKnow.map(bullet)}
      </Card>
      {tips.length ? <SectionLabel>From the research</SectionLabel> : null}
      {tips.map((tip) => (
        <TipCard key={tip.id} tip={tip} />
      ))}
    </ModalScreen>
  );
}
