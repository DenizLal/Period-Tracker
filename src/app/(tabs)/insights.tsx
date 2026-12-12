import React, { useMemo, useState } from 'react';
import { Platform, Share, View, Pressable } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { addDays, diffDays, formatNumeric, today } from '../../lib/dates';
import { comparison, observations } from '../../lib/insights';
import { tr } from '../../i18n';
import { useStore } from '../../state/store';
import { Body, Button, Card, Chip, ChipRow, Header, Screen, SectionLabel } from '../../ui/components';
import { DateField } from '../../ui/DateField';
import { useTheme } from '../../ui/theme';

export default function Insights() {
  const store = useStore();
  const t = useTheme();
  const days = useMemo(() => observations(store), [store]);
  const keys = [...new Set([...days.values()].flatMap((r) => [...r.keys()]))].sort();
  const [start, setStart] = useState(addDays(today(), -29));
  const [end, setEnd] = useState(today());
  const [lag, setLag] = useState(0);
  const [a, setA] = useState('Sleep duration'),
    [b, setB] = useState('Energy');
  const [details, expand] = useState(false);
  const [point, select] = useState('');
  const [report, setReport] = useState('');
  const result = comparison(days, a, b, lag, start, end);
  const { pairs } = result;
  const scale = (v: number, low: number, high: number) => (v - low) / (high - low || 1);
  const bounds = (key: 'x' | 'y') =>
    pairs.reduce(([lo, hi], p) => [Math.min(lo, p[key]), Math.max(hi, p[key])], [Infinity, -Infinity]);
  const [xmin, xmax] = bounds('x'),
    [ymin, ymax] = bounds('y');
  const matrixKeys = [...new Set([a, b, ...['Energy', 'Sleep duration', 'Pain', 'Workout minutes'], ...keys])]
    .filter((k) => keys.includes(k))
    .slice(0, 5);
  const matrix = matrixKeys.map((x) =>
    matrixKeys.map((y) => (x === y ? undefined : comparison(days, x, y, lag, start, end))),
  );
  const findings = matrix.flatMap((row, i) =>
    row.flatMap((r, j) => (r?.supported && (lag > 0 || j > i) ? [{ x: matrixKeys[i], y: matrixKeys[j], r }] : [])),
  );
  const series = [...days.entries()]
    .filter(([d, row]) => d >= start && d <= end && row.has(b))
    .sort(([d], [e]) => d.localeCompare(e))
    .map(([d, row]) => ({ date: d, value: row.get(b)! }));
  const values = series.map((s) => s.value);
  const low = Math.min(...values),
    high = Math.max(...values);
  const coords = series.map((s) => ({
    x: 8 + (284 * diffDays(start, s.date)) / Math.max(1, diffDays(start, end)),
    y: 105 - 97 * scale(s.value, low, high),
  }));
  const topics = [
    ['Mood trends', 'Sleep duration', keys.find((k) => k.startsWith('Mood ·'))],
    ['Symptom trends', 'Energy', keys.find((k) => k.startsWith('Symptom ·'))],
    ['Sleep analysis', 'Sleep duration', 'Sleep quality'],
    ['Activity and workouts', 'Workout minutes', 'Energy'],
    ...(store.settings.male ? [] : [['Cycle patterns', 'Bleeding', 'Pain']]),
    ['Lifestyle correlations', 'Water', 'Energy'],
    ['Symptom co-occurrence', ...keys.filter((k) => k.startsWith('Symptom ·')).slice(0, 2)],
    ['Potential triggers', keys.find((k) => k.startsWith('Food ·')), keys.find((k) => k.startsWith('Symptom ·'))],
  ];
  const heading = tr(a) + ' × ' + tr(b);
  const summary = result.supported ? 'ρ = ' + result.rho!.toFixed(2) : tr('Insufficient evidence for an association');
  async function share() {
    const message = [
      'AllTrack',
      heading,
      start + ' — ' + end,
      tr('Lag (days)') + ' ' + lag,
      summary,
      'n = ' + pairs.length,
      tr('Adjusted p-value') + ' ' + result.pAdjusted.toPrecision(2),
      tr('Associations can reflect other factors or reverse causality.'),
      'date,x,date_y,y',
      ...pairs.map((p) => [p.date, p.x, p.target, p.y].join(',')),
    ].join('\n');
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([message], { type: 'text/plain' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'alltrack-report.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else await Share.share({ message });
  }
  return (
    <Screen>
      <Header title="Insights" />
      <SectionLabel>Observation period</SectionLabel>
      <ChipRow>
        {[7, 30, 60, 90, 180, 365].map((n) => (
          <Chip
            key={n}
            label={n + ' d'}
            selected={start === addDays(end, 1 - n)}
            onPress={() => setStart(addDays(end, 1 - n))}
          />
        ))}
      </ChipRow>
      <DateField label="Start" value={start} max={end} onChange={setStart} />
      <DateField label="End" value={end} min={start} max={today()} onChange={setEnd} />
      <ChipRow>
        {topics.map(([title, x, y]) =>
          x && y && keys.includes(x) && keys.includes(y) ? (
            <Chip
              key={title}
              label={title!}
              selected={a === x && b === y}
              onPress={() => {
                setA(x);
                setB(y);
                setLag(title === 'Potential triggers' ? 1 : 0);
                select('');
                expand(true);
              }}
            />
          ) : null,
        )}
      </ChipRow>
      <SectionLabel>Trends</SectionLabel>
      <Card>
        <Body>{b}</Body>
        {series.length ? (
          <>
            <Svg height={115} width="100%" viewBox="0 0 300 115">
              <Polyline points={coords.map((p) => p.x + ',' + p.y).join(' ')} fill="none" stroke={t.accent} />
              {coords.map((p, i) => (
                <Circle
                  key={series[i].date}
                  cx={p.x}
                  cy={p.y}
                  r={3}
                  fill={t.accent}
                  onPress={() => select(series[i].date + ' · ' + series[i].value)}
                />
              ))}
            </Svg>
            <Body>{start + ' — ' + end}</Body>
            <Body>{point}</Body>
            <Body>
              {'n = ' +
                series.length +
                ' · ' +
                tr('Average') +
                ' ' +
                (values.reduce((x, y) => x + y, 0) / values.length).toFixed(1)}
            </Body>
          </>
        ) : (
          <Body>—</Body>
        )}
      </Card>
      <SectionLabel>Personal insights</SectionLabel>
      <Card>
        <Body>{heading}</Body>
        <Body>{summary}</Body>
        <Body>
          {'n = ' +
            pairs.length +
            (pairs.length
              ? ' · ' + formatNumeric(pairs[0].date) + ' — ' + formatNumeric(pairs[pairs.length - 1].target)
              : '')}
        </Body>
      </Card>
      {findings.map(({ x, y, r }) => (
        <Card
          key={x + ' × ' + y}
          onPress={() => {
            setA(x);
            setB(y);
            expand(true);
          }}
        >
          <Body>{tr(x) + ' × ' + tr(y)}</Body>
          <Body>
            {'ρ = ' +
              r.rho!.toFixed(2) +
              ' · n = ' +
              r.pairs.length +
              ' · ' +
              r.pairs[0].date +
              ' — ' +
              r.pairs[r.pairs.length - 1].target}
          </Body>
        </Card>
      ))}
      <Button label="Compare variables" kind="soft" onPress={() => expand(!details)} />
      {details && (
        <Card>
          {[a, b].map((current, i) => (
            <React.Fragment key={i}>
              <Body>{i ? 'Outcome' : 'Exposure'}</Body>
              <ChipRow>
                {keys.map((k) => (
                  <Chip
                    key={k}
                    label={k}
                    selected={current === k}
                    onPress={() => {
                      (i ? setB : setA)(k);
                      select('');
                    }}
                  />
                ))}
              </ChipRow>
            </React.Fragment>
          ))}
          <Body>Lag (days)</Body>
          <ChipRow>
            {[0, 1, 2].map((n) => (
              <Chip key={n} label={String(n)} selected={lag === n} onPress={() => setLag(n)} />
            ))}
          </ChipRow>
          {pairs.length > 0 && (
            <>
              <Body>{heading}</Body>
              <Svg height={145} width="100%" viewBox="0 0 300 145">
                {pairs.map((p) => (
                  <Circle
                    key={p.date}
                    cx={8 + 284 * scale(p.x, xmin, xmax)}
                    cy={137 - 129 * scale(p.y, ymin, ymax)}
                    r={4}
                    fill={t.accent}
                    onPress={() => select(p.date + ' · ' + p.x + ' / ' + p.y)}
                  />
                ))}
              </Svg>
              <Body>{point}</Body>
            </>
          )}
          <Body>Correlation heatmap</Body>
          {matrixKeys.map((x, i) => (
            <View key={x}>
              <Body>{i + 1 + '. ' + tr(x)}</Body>
              <ChipRow>
                {matrix[i].map((r, j) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={tr(x) + ' × ' + tr(matrixKeys[j])}
                    key={j}
                    onPress={() => {
                      setA(x);
                      setB(matrixKeys[j]);
                      select('');
                    }}
                    style={{
                      padding: 8,
                      backgroundColor: r?.supported ? ((r.rho ?? 0) > 0 ? t.success : t.warning) : t.bg,
                    }}
                  >
                    <Body>{j + 1 + ' · ' + (r?.supported ? r.rho!.toFixed(1) : '—')}</Body>
                  </Pressable>
                ))}
              </ChipRow>
            </View>
          ))}
          <Body>Weeks with informative comparisons</Body>
          <Body>{result.weeks}</Body>
          <Body>Adjusted p-value</Body>
          <Body>{result.pAdjusted.toPrecision(2)}</Body>
          <Body>Associations can reflect other factors or reverse causality.</Body>
        </Card>
      )}
      <Button
        label="Export report"
        onPress={() => {
          share().catch(() => setReport('Export failed'));
        }}
      />
      {!!report && <Body>{report}</Body>}
    </Screen>
  );
}
