import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { Text } from '../../ui/Text';
import { FIGO_MAX, FIGO_MIN, averagePeriodLength, cycleLengths, naturalPeriods } from '../../lib/cycle';
import { diffDays, formatDay, formatRange } from '../../lib/dates';
import { tipsFor } from '../../lib/tips';
import { useCycle } from '../../state/useCycle';
import { useStore } from '../../state/store';
import { CycleCalendar } from '../../ui/CycleCalendar';
import { Banner, Body, Button, Card, Divider, Header, Row, Screen, SectionLabel, Stat, Title } from '../../ui/components';
import { TipsButton } from '../../ui/TipsButton';
import { useCardTheme, useTheme } from '../../ui/theme';

export default function Health() {
  const t = useTheme();
  const ct = useCardTheme();
  const cycle = useCycle();
  const { input, today, todayInfo, predictions, regularity, backToRegular: btr, alerts } = cycle;
  const settings = useStore((s) => s.settings);
  const updateLog = useStore((s) => s.updateLog);
  const periods = naturalPeriods(input);
  const lengths = cycleLengths(periods);
  const onPeriod = todayInfo.phase === 'period' && !todayInfo.predicted;
  const hormonal = settings.mode === 'hormonal';

  return (
    <Screen>
      <Header subtitle={hormonal ? 'Birth control mode' : todayInfo.cycleDay ? `Cycle day ${todayInfo.cycleDay}` : 'Cycle'} title="Cycle" />

      <Card>
        <Title>{onPeriod ? 'Your period is on' : 'Log bleeding'}</Title>
        <Body muted>{onPeriod ? 'Tap a flow level each day. When there is no more bleeding, simply stop logging.' : 'Tap when your period starts. AllTrack works out the rest.'}</Body>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {onPeriod ? (
            <Button label="Log flow" icon="water" guideStep={12} style={{ flex: 1 }} onPress={() => router.push(`/day/${today}`)} />
          ) : (
            <Button label="Period started today" icon="water" guideStep={12} style={{ flex: 1 }} onPress={() => updateLog(today, { flow: 'medium' })} />
          )}
        </View>
        <Text style={{ color: ct.muted, fontSize: 12 }}>For another day, tap it in your cycle calendar below.</Text>
      </Card>

      {!hormonal ? (
        <>
          <SectionLabel>Cycle calendar</SectionLabel>
          <CycleCalendar today={today} info={cycle.calendarInfo} />
        </>
      ) : null}

      {btr ? (
        <>
          <SectionLabel>Back to regular</SectionLabel>
          <Card>
            <Title>{btr.title}</Title>
            <Body muted>{btr.body}</Body>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i < btr.cyclesSincePill ? ct.accent : ct.cardAlt }} />
              ))}
            </View>
            <View style={{ flexDirection: 'row' }}>
              <Stat value={`${btr.cyclesSincePill}`} label="Cycles since pill" />
              <Stat value={`${btr.daysSincePill}`} label="Days since last pill" />
            </View>
            <Text style={{ color: ct.muted, fontSize: 12 }}>Most cycles settle within a few months. You can get pregnant from the first cycle on.</Text>
          </Card>
        </>
      ) : null}

      {alerts.map((a) => (
        <Banner key={a.id} level={a.level} title={a.title} body={a.body} />
      ))}

      {!hormonal ? (
        <>
          <SectionLabel>Coming up</SectionLabel>
          <Card>
            {predictions.length === 0 ? <Body muted>Log your first period to see predictions.</Body> : null}
            {predictions.map((p, i) => (
              <Row
                key={p.likely}
                icon={i === 0 ? 'water' : 'water-outline'}
                iconColor={t.phase.period}
                title={formatRange(p.earliest, p.latest)}
                subtitle={`${i === 0 ? 'Next period' : `In ~${diffDays(today, p.likely)} days`} · ${p.confidence} confidence${p.basedOnOvulation ? ' · from confirmed ovulation' : ''}`}
              />
            ))}
            {predictions.length ? <Text style={{ color: ct.muted, fontSize: 12 }}>Shown as a range because cycles naturally vary. The range narrows as you log more cycles.</Text> : null}
          </Card>

          <SectionLabel>Your cycle</SectionLabel>
          <Card>
            <View style={{ flexDirection: 'row' }}>
              <Stat value={lengths.length ? `${cycle.ctx.cycleLength} d` : '–'} label="Avg cycle" />
              <Stat value={periods.length ? `${averagePeriodLength(periods)} d` : '–'} label="Avg period" />
              <Stat
                value={regularity.status === 'regular' ? 'Regular' : regularity.status === 'irregular' ? 'Irregular' : '–'}
                label={regularity.status === 'notEnoughData' ? `${regularity.cycles}/3 cycles logged` : `Varies ${regularity.spread} d`}
                color={regularity.status === 'irregular' ? ct.warning : regularity.status === 'regular' ? ct.success : undefined}
              />
            </View>
            <Divider />
            <Text style={{ color: ct.muted, fontSize: 13, fontWeight: '700' }}>Cycle lengths</Text>
            {lengths.length === 0 ? <Body muted>Appears after your second logged period.</Body> : null}
            {lengths.slice(-8).map((l, i, arr) => {
              const start = periods[periods.length - arr.length - 1 + i].start;
              const normal = l >= FIGO_MIN && l <= FIGO_MAX;
              return (
                <View key={start} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ color: ct.muted, fontSize: 12, width: 52 }}>{formatDay(start)}</Text>
                  <View style={{ flex: 1, height: 10, backgroundColor: ct.cardAlt, borderRadius: 5 }}>
                    <View style={{ width: `${Math.min(100, (l / 50) * 100)}%`, height: 10, borderRadius: 5, backgroundColor: normal ? ct.success : ct.warning }} />
                  </View>
                  <Text style={{ color: ct.text, fontSize: 13, fontWeight: '700', width: 36, textAlign: 'right' }}>{l} d</Text>
                </View>
              );
            })}
            <Text style={{ color: ct.muted, fontSize: 12 }}>
              Normal: {FIGO_MIN}–{FIGO_MAX} days, varying up to {regularity.limit} days between your shortest and longest cycle (FIGO).
              {!settings.birthYear ? ' Add your birth year in Settings for an age-specific check.' : ''}
            </Text>
          </Card>
        </>
      ) : null}

      <SectionLabel>Watch & health data</SectionLabel>
      <Card>
        <Row icon="watch-outline" title="Apple Health, Garmin & Fitbit" subtitle="Sleep, heart rate, temperature and workouts. Coming in the next test version." />
      </Card>

      <TipsButton tips={tipsFor('body', todayInfo.phase, { postPill: settings.mode === 'postPill' })} title="Good to know" />
      <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>Not a contraceptive. All predictions are estimates.</Text>
    </Screen>
  );
}
