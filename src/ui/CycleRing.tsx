import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Text, useLang } from './Text';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { addDays, formatDay } from '../lib/dates';
import { orbColors } from '../lib/orbColors';
import { PHASE_INFO } from '../lib/phases';
import type { RingModel } from '../lib/ring';
import { tr } from '../i18n';
import { headFont, labelFont } from './components';
import { useTheme } from './theme';

const SIZE = 304;
/** Clean sans-serif for the small numbers and dates around the ring. */
const SVG_FONT = Platform.select({ ios: 'Helvetica Neue', android: 'sans-serif', default: 'system-ui, -apple-system, Helvetica, Arial, sans-serif' });
const C = SIZE / 2;
const R = 104;
const STROKE = 18;

const polar = (deg: number, r = R) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};

function arc(from: number, to: number) {
  const a = polar(from);
  const b = polar(to);
  return `M ${a.x} ${a.y} A ${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;
}

/**
 * The cycle as a ring: one segment per day, colored by phase. Past days are
 * solid, upcoming days faded. Today is a marker with the day number; the
 * middle shows the phase and opens an explanation when tapped.
 */
export function CycleRing({ model, onPressCenter }: { model: RingModel; onPressCenter: () => void }) {
  const t = useTheme();
  const orbs = t.ringStyle === 'orbs';
  const step = 360 / model.total;
  const gap = Math.min(1.6, step * 0.25);
  const todayDay = model.days.find((d) => d.isToday) ?? model.days[model.days.length - 1];
  const info = PHASE_INFO[todayDay.phase === 'none' ? 'luteal' : todayDay.phase];
  // Size the phase name by its length in the chosen language ("Lutealphase", "Лютеїнова" …).
  const phaseName = tr(info.name, useLang());
  const marker = polar((todayDay.day - 0.5) * step);
  // Today's calendar date sits just outside the ring, next to the marker.
  const todayAngle = (todayDay.day - 0.5) * step;
  const dateLabel = polar(todayAngle, R + STROKE / 2 + 22);
  // The expected start of the next period, outside the ring just before the top.
  const nextStart = addDays(model.start, model.total);
  const periodLabel = polar(-16, R + STROKE / 2 + 18);
  const showPeriodLabel = todayAngle < 320;
  // Cycle-day numbers around the outside: 1 and every 7 days, leaving room for the date labels.
  const labels = [1, 7, 14, 21, 28, 35].filter((d) => (d === 1 || model.total - d >= 4) && Math.abs(d - todayDay.day) > 2 && !(d === 1 && todayDay.day <= 3));

  return (
    <View style={{ width: SIZE, height: SIZE, alignSelf: 'center' }}>
      <Svg width={SIZE} height={SIZE}>
        <Defs>
          <RadialGradient id="ringGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={orbs ? '#FFF4E6' : t.phase[todayDay.phase]} stopOpacity={orbs ? 1 : 0.45} />
            <Stop offset="0.45" stopColor={orbs ? orbColors(todayDay.date, todayDay.phase)[0] : t.phase[todayDay.phase]} stopOpacity={orbs ? 0.55 : 0.18} />
            <Stop offset="1" stopColor={t.phase[todayDay.phase]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <G>
          {t.ringGlow ? <Circle cx={C} cy={C} r={R - 6} fill="url(#ringGlow)" /> : null}
          {orbs
            ? model.days.map((d, i) => {
                if (d.isToday) return null;
                const p = polar((i + 0.5) * step);
                const [a, b, c] = orbColors(d.date, d.phase);
                const op = d.past ? 0.9 : 0.4;
                return (
                  <G key={d.date} opacity={op}>
                    <Circle cx={p.x} cy={p.y} r={8.5} fill={b} />
                    <Circle cx={p.x - 2} cy={p.y - 2} r={6} fill={a} opacity={0.85} />
                    <Circle cx={p.x + 3} cy={p.y + 3} r={4} fill={c} opacity={0.7} />
                  </G>
                );
              })
            : model.days.map((d, i) => (
                <Path
                  key={d.date}
                  d={arc(i * step + gap / 2, (i + 1) * step - gap / 2)}
                  stroke={t.phase[d.phase]}
                  strokeOpacity={d.past || d.isToday ? 1 : 0.35}
                  strokeWidth={STROKE}
                  strokeLinecap="butt"
                  fill="none"
                />
              ))}
          {labels.map((n) => {
            const p = polar((n - 0.5) * step, R + STROKE / 2 + 12);
            return (
              <SvgText fontFamily={SVG_FONT} key={n} x={p.x} y={p.y + 4} fontSize={11} fontWeight="600" fill={t.muted} textAnchor="middle">
                {n}
              </SvgText>
            );
          })}
          {/* Next period starts where the ring closes, at the top. */}
          <Circle cx={C} cy={C - R + STROKE / 2 + 9} r={4.5} fill={t.phase.period} />
          {orbs ? (
            <Circle cx={marker.x} cy={marker.y} r={17} fill={orbColors(todayDay.date, todayDay.phase)[0]} stroke="#FFFFFF" strokeWidth={3} />
          ) : (
            <Circle cx={marker.x} cy={marker.y} r={16} fill={t.todayBg} stroke={t.phase[todayDay.phase]} strokeWidth={4} />
          )}
          {/* Tiny calendar dates outside the ring, so cycle day and date are never mixed up */}
          <SvgText fontFamily={SVG_FONT} x={dateLabel.x} y={dateLabel.y + 3.5} fontSize={10} fontWeight="700" fill={t.text} textAnchor="middle">
            {formatDay(todayDay.date, { day: 'numeric', month: 'short' })}
          </SvgText>
          {showPeriodLabel ? (
            <SvgText fontFamily={SVG_FONT} x={periodLabel.x} y={periodLabel.y + 3.5} fontSize={10} fontWeight="700" fill={t.phase.period} textAnchor="middle">
              {`~${formatDay(nextStart, { day: 'numeric', month: 'short' })}`}
            </SvgText>
          ) : null}
          <SvgText fontFamily={SVG_FONT} x={marker.x} y={marker.y + 5} fontSize={14} fontWeight="800" fill={orbs ? '#FFFFFF' : t.todayText} textAnchor="middle">
            {todayDay.day}
          </SvgText>
        </G>
      </Svg>
      <Pressable
        onPress={onPressCenter}
        accessibilityRole="button"
        accessibilityLabel={`Day ${todayDay.day}, ${info.name} phase. Tap for an explanation.`}
        style={({ pressed }) => ({ position: 'absolute', left: C - 66, top: C - 66, width: 132, height: 132, borderRadius: 66, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
      >
        <Text style={[{ color: t.muted, fontSize: 11 }, labelFont(t)]}>CYCLE DAY {todayDay.day}</Text>
        <Text
          style={[{ color: orbs || t.calendarStyle === 'soft' ? t.text : t.phase[todayDay.phase], fontSize: (phaseName.length > 12 ? 15 : phaseName.length > 9 ? 17 : phaseName.length > 7 ? 20 : 24) + (t.font.head ? 4 : 0), textAlign: 'center', maxWidth: 124 }, headFont(t), !t.font.head && { fontWeight: '800' }]}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          numberOfLines={1}
        >
          {info.name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 4 }}>
          <Text style={{ color: t.accent, fontSize: 13, fontWeight: '700' }}>{"What's happening"}</Text>
          <Ionicons name="chevron-forward" size={13} color={t.accent} />
        </View>
      </Pressable>
    </View>
  );
}
