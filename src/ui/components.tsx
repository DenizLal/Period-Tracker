import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useContext } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleProp, StyleSheet, TextStyle, View, ViewStyle } from 'react-native';
import { Text } from './Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Tip } from '../lib/tips';
import { GuideMark } from './GuideMark';
import { useStore } from '../state/store';
import { EVIDENCE_LABEL } from '../lib/tips';
import Svg, { Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { CardSurfaceContext, Theme, radius, space, useCardTheme, useScreenTheme, useTheme } from './theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

/** The theme's background: a soft gradient with blurred colour glows. */
export function Backdrop() {
  const t = useScreenTheme();
  if (!t.backdrop) return null;
  const { colors, blobs } = t.backdrop;
  const id = `bd-${t.id}`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`${id}-bg`} x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor={colors[0]} />
            <Stop offset="1" stopColor={colors[1]} />
          </LinearGradient>
          {blobs.map((b, i) => (
            <RadialGradient key={i} id={`${id}-${i}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={b.color} stopOpacity={b.opacity} />
              <Stop offset="1" stopColor={b.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${id}-bg)`} />
        {blobs.map((b, i) => (
          <Ellipse key={i} cx={b.x} cy={b.y} rx={b.r} ry={b.r * 0.6} fill={`url(#${id}-${i})`} />
        ))}
      </Svg>
    </View>
  );
}

/** Font style for big headings in the current theme. */
export function headFont(t: Theme, kind: 'head' | 'month' = 'head'): TextStyle {
  const family = kind === 'month' ? t.font.month : t.font.head;
  return family ? { fontFamily: family, fontWeight: 'normal' } : { fontWeight: '700' };
}

/** Font style for small labels (eyebrows, section titles). */
export function labelFont(t: Theme): TextStyle {
  return t.font.label ? { fontFamily: t.font.label, fontWeight: 'normal', letterSpacing: 1.6 } : { fontWeight: '700', letterSpacing: 0.8 };
}

export function Screen({ children, scroll = true, edges = ['top'], scrollRef }: { children: React.ReactNode; scroll?: boolean; edges?: ('top' | 'bottom')[]; scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>> }) {
  const t = useTheme();
  // While the guide panel is open, leave room so the last items can scroll above it.
  const guideOpen = useStore((s) => s.guide.active && !s.guide.minimized);
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: t.bg }}>
      <Backdrop />
      {scroll ? (
        <ScrollView ref={scrollRef} contentContainerStyle={{ padding: space(4), paddingBottom: guideOpen ? 340 : space(12), gap: space(4) }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </SafeAreaView>
  );
}

export function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: space(2) }}>
      <View style={{ flex: 1 }}>
        {subtitle ? <Text style={[{ color: t.muted, fontSize: 13, textTransform: 'uppercase' }, labelFont(t)]}>{subtitle}</Text> : null}
        <Text style={[{ color: t.text, fontSize: t.font.head ? 40 : 32, letterSpacing: -0.5 }, headFont(t)]}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

/**
 * A card. Inside it, text uses the card's colours (e.g. dark text on cream
 * cards in Plum & Cream). `tint` adds a soft coloured glow in themes that use
 * it (Dark Glow); `plain` drops the card background where the theme asks for it.
 */
export function Card({ children, style, onPress, tint, plain }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; tint?: string; plain?: boolean }) {
  const t = useScreenTheme();
  const isPlain = plain && t.ringCardPlain;
  const base: ViewStyle = isPlain
    ? { borderRadius: radius.lg, padding: space(2), gap: space(3) }
    : { backgroundColor: t.card, borderRadius: radius.lg, padding: space(4), gap: space(3), borderWidth: 1, borderColor: t.border, overflow: 'hidden' };
  const glow =
    tint && t.cardGlow && !isPlain ? (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id={`glow-${tint.replace(/[^a-zA-Z0-9]/g, "")}`} cx="15%" cy="0%" r="95%">
              <Stop offset="0" stopColor={tint} stopOpacity={0.55} />
              <Stop offset="1" stopColor={tint} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#glow-${tint.replace(/[^a-zA-Z0-9]/g, "")})`} />
        </Svg>
      </View>
    ) : null;
  const content = (
    <CardSurfaceContext.Provider value={!isPlain}>
      {glow}
      {children}
    </CardSurfaceContext.Provider>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [base, style, pressed && { opacity: 0.85 }]}>
        {content}
      </Pressable>
    );
  }
  return <View style={[base, style]}>{content}</View>;
}

export function Title({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[{ color: t.text, fontSize: 17, fontWeight: '700' }, style]}>{children}</Text>;
}

export function Body({ children, muted, style, numberOfLines }: { children: React.ReactNode; muted?: boolean; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const t = useTheme();
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: muted ? t.muted : t.text, fontSize: 15, lineHeight: 21 }, style]}>
      {children}
    </Text>
  );
}

export function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space(2), marginBottom: -space(1) }}>
      <Text style={[{ color: t.muted, fontSize: 12, textTransform: 'uppercase' }, labelFont(t)]}>{children}</Text>
      {right}
    </View>
  );
}

export function Chip({ label, selected, onPress, color, icon }: { label: string; selected?: boolean; onPress?: () => void; color?: string; icon?: IconName }) {
  const t = useTheme();
  const c = color ?? t.chipOn;
  const onText = color ? '#fff' : t.chipOnText;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        backgroundColor: selected ? c : t.cardAlt,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {icon ? <Ionicons name={icon} size={15} color={selected ? onText : t.muted} /> : null}
      <Text style={{ color: selected ? onText : t.text, fontSize: 14, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

export function Button({ guideStep, label, onPress, kind = 'primary', icon, style }: { guideStep?: number; label: string; onPress: () => void; kind?: 'primary' | 'soft' | 'plain'; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.accent : kind === 'soft' ? t.accentSoft : 'transparent';
  const fg = kind === 'primary' ? t.onAccent : t.accent;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      style={({ pressed }) => [
        { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 13, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: bg, opacity: pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {guideStep !== undefined && <GuideMark step={guideStep} />}
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: fg, fontSize: 16, fontWeight: '700', flexShrink: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label }: { icon: IconName; onPress: () => void; label: string }) {
  const t = useTheme();
  // The button is a small card, so its icon uses the card's text colour.
  const onCard = useContext(CardSurfaceContext);
  const ct = useCardTheme();
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={10} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: onCard ? t.cardAlt : t.card, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: t.border, opacity: pressed ? 0.7 : 1 })}>
      <Ionicons name={icon} size={20} color={onCard ? t.text : ct.text} />
    </Pressable>
  );
}

export function Row({ icon, iconColor, title, subtitle, right, onPress }: { icon?: IconName; iconColor?: string; title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void }) {
  const t = useTheme();
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}>
      {icon ? (
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: (iconColor ?? t.accent) + '22', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={18} color={iconColor ?? t.accent} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>{title}</Text>
        {subtitle ? <Text style={{ color: t.muted, fontSize: 13, marginTop: 1 }}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.border }} />;
}

export function EvidenceBadge({ evidence }: { evidence: Tip['evidence'] }) {
  const t = useTheme();
  const c = t.evidence[evidence];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: c + '22' }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c }} />
      <Text style={{ color: c, fontSize: 12, fontWeight: '700' }}>{EVIDENCE_LABEL[evidence]}</Text>
    </View>
  );
}

export function TipCard({ tip }: { tip: Tip }) {
  const t = useCardTheme();
  return (
    <Card>
      <EvidenceBadge evidence={tip.evidence} />
      <Title>{tip.title}</Title>
      <Body muted>{tip.body}</Body>
      <Pressable onPress={() => Linking.openURL(tip.source.url)} hitSlop={6}>
        <Text style={{ color: t.accent, fontSize: 13, fontWeight: '600' }}>Source: {tip.source.label} ›</Text>
      </Pressable>
    </Card>
  );
}

export function Banner({ title, body, level = 'info', icon }: { title: string; body: string; level?: 'info' | 'warning'; icon?: IconName }) {
  const t = useTheme();
  const c = level === 'warning' ? t.warning : t.accent;
  const bg = level === 'warning' ? t.warningSoft : t.accentSoft;
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: space(4), borderRadius: radius.lg, backgroundColor: bg }}>
      <Ionicons name={icon ?? (level === 'warning' ? 'alert-circle' : 'information-circle')} size={22} color={c} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: t.text, fontSize: 14, lineHeight: 20, opacity: 0.85 }}>{body}</Text>
      </View>
    </View>
  );
}

export function Stat({ value, label, color }: { value: string; label: string; color?: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ color: color ?? t.text, fontSize: 22, fontWeight: '700' }}>{value}</Text>
      <Text style={{ color: t.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingVertical: space(4) }}>
      <Ionicons name={icon} size={28} color={t.muted} />
      <Text style={{ color: t.muted, fontSize: 14, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}
