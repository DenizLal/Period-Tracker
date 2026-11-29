import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Tip } from '../lib/tips';
import { EVIDENCE_LABEL } from '../lib/tips';
import { radius, space, useTheme } from './theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

export function Screen({ children, scroll = true, edges = ['top'] }: { children: React.ReactNode; scroll?: boolean; edges?: ('top' | 'bottom')[] }) {
  const t = useTheme();
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: t.bg }}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ padding: space(4), paddingBottom: space(12), gap: space(4) }} keyboardShouldPersistTaps="handled">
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
        {subtitle ? <Text style={{ color: t.muted, fontSize: 14, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 }}>{subtitle}</Text> : null}
        <Text style={{ color: t.text, fontSize: 32, fontWeight: '700', letterSpacing: -0.5 }}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const t = useTheme();
  const base: ViewStyle = { backgroundColor: t.card, borderRadius: radius.lg, padding: space(4), gap: space(3), borderWidth: StyleSheet.hairlineWidth, borderColor: t.border };
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [base, style, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[base, style]}>{children}</View>;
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
      <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 }}>{children}</Text>
      {right}
    </View>
  );
}

export function Chip({ label, selected, onPress, color, icon }: { label: string; selected?: boolean; onPress?: () => void; color?: string; icon?: IconName }) {
  const t = useTheme();
  const c = color ?? t.accent;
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
      {icon ? <Ionicons name={icon} size={15} color={selected ? '#fff' : t.muted} /> : null}
      <Text style={{ color: selected ? '#fff' : t.text, fontSize: 14, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

export function Button({ label, onPress, kind = 'primary', icon, style }: { label: string; onPress: () => void; kind?: 'primary' | 'soft' | 'plain'; icon?: IconName; style?: StyleProp<ViewStyle> }) {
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
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: fg, fontSize: 16, fontWeight: '700', flexShrink: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label }: { icon: IconName; onPress: () => void; label: string }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={10} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: t.border, opacity: pressed ? 0.7 : 1 })}>
      <Ionicons name={icon} size={20} color={t.text} />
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
  const t = useTheme();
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
