import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Text, TextInput } from 'react-native';
import { ISODate, formatDay } from '../../lib/dates';
import { useCycle } from '../../state/useCycle';
import { useStore } from '../../state/store';
import { CheckIn } from '../../ui/CheckIn';
import { Body, Card } from '../../ui/components';
import { ModalScreen } from '../../ui/Modal';
import { PHASE_LABEL, radius, useTheme } from '../../ui/theme';

export default function DayLog() {
  const t = useTheme();
  const { date } = useLocalSearchParams<{ date: ISODate }>();
  const cycle = useCycle();
  const info = cycle.info(date);
  const note = useStore((s) => s.logs[date]?.note);
  const updateLog = useStore((s) => s.updateLog);

  return (
    <ModalScreen title={formatDay(date, { weekday: 'short', day: 'numeric', month: 'short' })}>
      {PHASE_LABEL[info.phase] ? (
        <Body muted>
          {info.cycleDay ? `Cycle day ${info.cycleDay} · ` : ''}
          {PHASE_LABEL[info.phase]}
          {info.predicted ? ' (predicted)' : ''}
        </Body>
      ) : null}
      <Card>
        <CheckIn date={date} phase={info.phase} />
      </Card>
      <Card>
        <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>Note</Text>
        <TextInput
          multiline
          placeholder="Anything else? (optional)"
          placeholderTextColor={t.muted}
          defaultValue={note}
          onEndEditing={(e) => updateLog(date, { note: e.nativeEvent.text || undefined })}
          style={{ minHeight: 70, color: t.text, fontSize: 15, backgroundColor: t.cardAlt, borderRadius: radius.sm, padding: 12, textAlignVertical: 'top' }}
        />
      </Card>
      <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>Changes are saved automatically.</Text>
    </ModalScreen>
  );
}
