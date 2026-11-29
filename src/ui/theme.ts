import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import type { Phase } from '../lib/cycle';
import { useStore } from '../state/store';

export type ThemeId = 'classic' | 'plum' | 'aura' | 'glow' | 'pinkglass' | 'orbs' | 'plumglass';

type PhaseColors = Record<Phase, string>;

export type Theme = {
  id: ThemeId;
  name: string;
  /** Light text on a dark background (status bar etc.) */
  dark: boolean;
  bg: string;
  card: string;
  cardAlt: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  /** Selected chip background and text */
  chipOn: string;
  chipOnText: string;
  success: string;
  warning: string;
  warningSoft: string;
  phase: PhaseColors;
  phaseSoft: PhaseColors;
  evidence: { strong: string; moderate: string; weak: string; myth: string };
  todayBg: string;
  todayText: string;
  tabBg: string;
  tabActive: string;
  tabInactive: string;
  font: { head?: string; month?: string; label?: string; labelUpper?: boolean; monthLower?: boolean };
  /** Soft background: a vertical gradient plus blurred colour glows (x, y, r in % of the screen). */
  backdrop?: { colors: [string, string]; blobs: { x: number; y: number; r: number; color: string; opacity: number }[] };
  calendarStyle: 'filled' | 'outline' | 'soft' | 'glass' | 'orbs';
  ringStyle: 'arc' | 'orbs';
  /** Soft glow behind the middle of the cycle ring */
  ringGlow?: boolean;
  /** Draw the cycle ring without a card behind it */
  ringCardPlain?: boolean;
  /** Cards get a gentle coloured glow (Dark Glow) */
  cardGlow?: boolean;
  /** Colours used inside cards when they differ from the screen (e.g. cream cards on plum) */
  cardSurface?: Theme;
};

const EVIDENCE_LIGHT = { strong: '#3E9B74', moderate: '#C9A21C', weak: '#D9822B', myth: '#C94A4A' };
const EVIDENCE_DARK = { strong: '#5CC196', moderate: '#E0C04A', weak: '#EE9C4E', myth: '#E86A6A' };

const soft = (c: PhaseColors, alpha: string): PhaseColors => ({
  period: c.period + alpha,
  follicular: c.follicular + alpha,
  fertile: c.fertile + alpha,
  ovulation: c.ovulation + alpha,
  luteal: c.luteal + alpha,
  none: 'transparent',
});

// ───────────── Classic (light & dark follow the phone) ─────────────
const classicLight: Theme = {
  id: 'classic', name: 'Classic', dark: false,
  bg: '#FAF7F5', card: '#FFFFFF', cardAlt: '#F4EFEC', text: '#2A2226', muted: '#8C8085', border: '#ECE4E0',
  accent: '#D9546C', accentSoft: '#FBE3E7', onAccent: '#FFFFFF', chipOn: '#D9546C', chipOnText: '#FFFFFF',
  success: '#3E9B74', warning: '#C9821C', warningSoft: '#FBEFD9',
  phase: { period: '#E35D74', follicular: '#7DBF9E', fertile: '#A893E0', ovulation: '#8467D8', luteal: '#E9A55A', none: '#CFC6C3' },
  phaseSoft: { period: '#FBE1E6', follicular: '#E3F2EA', fertile: '#EEE8FA', ovulation: '#E4DCF7', luteal: '#FBEBD8', none: 'transparent' },
  evidence: EVIDENCE_LIGHT, todayBg: '#D9546C', todayText: '#FFFFFF',
  tabBg: '#FFFFFF', tabActive: '#D9546C', tabInactive: '#8C8085',
  font: {}, calendarStyle: 'filled', ringStyle: 'arc',
};
const classicDark: Theme = {
  ...classicLight, dark: true,
  bg: '#141012', card: '#1F191C', cardAlt: '#2A2226', text: '#F5EEF0', muted: '#A3969B', border: '#33292D',
  accent: '#EE6F86', accentSoft: '#3D2229', chipOn: '#EE6F86', success: '#5CC196', warning: '#E6A443', warningSoft: '#3A2D17',
  phase: { period: '#EE6F86', follicular: '#79C7A0', fertile: '#B3A0EC', ovulation: '#9B82EA', luteal: '#EDB06B', none: '#4A3F43' },
  phaseSoft: { period: '#432129', follicular: '#1E3329', fertile: '#2B2540', ovulation: '#332A4E', luteal: '#3C2D1C', none: 'transparent' },
  evidence: EVIDENCE_DARK, todayBg: '#EE6F86', tabBg: '#1F191C', tabActive: '#EE6F86', tabInactive: '#A3969B',
};

// ───────────── Plum & Cream ─────────────
const PLUM_PHASE: PhaseColors = { period: '#F2B18E', follicular: '#B8C29A', fertile: '#E8D49B', ovulation: '#C9B35E', luteal: '#E7C7CF', none: 'rgba(251,237,228,.25)' };
const PLUM_FONTS = { head: 'CormorantGaramond_500Medium_Italic', month: 'CormorantGaramond_500Medium', label: 'JosefinSans_400Regular', labelUpper: true, monthLower: true };
const plum: Theme = {
  id: 'plum', name: 'Plum & Cream', dark: true,
  bg: '#83606B', card: '#F7EADF', cardAlt: 'rgba(255,255,255,.14)', text: '#FBEDE4', muted: 'rgba(251,237,228,.66)', border: 'rgba(255,255,255,.0)',
  accent: '#F2B18E', accentSoft: 'rgba(242,177,142,.22)', onAccent: '#5B3F49', chipOn: '#F2B18E', chipOnText: '#5B3F49',
  success: '#C9D3A8', warning: '#F0D58C', warningSoft: 'rgba(232,212,155,.2)',
  phase: PLUM_PHASE, phaseSoft: soft(PLUM_PHASE, '33'), evidence: EVIDENCE_DARK,
  todayBg: '#FBEDE4', todayText: '#5B3F49', tabBg: '#6E4A57', tabActive: '#F2B18E', tabInactive: 'rgba(251,237,228,.6)',
  font: PLUM_FONTS, backdrop: { colors: ['#8C6672', '#77525F'], blobs: [] },
  calendarStyle: 'outline', ringStyle: 'arc', ringCardPlain: true,
};
plum.cardSurface = {
  ...plum, dark: false, text: '#5B3F49', muted: '#9A7E86', cardAlt: 'rgba(91,63,73,.08)', border: 'rgba(91,63,73,.12)',
  accent: '#B9653F', accentSoft: '#F3DACB', onAccent: '#FFFFFF', chipOn: '#E99B74', chipOnText: '#FFFFFF',
  success: '#6E8A55', warning: '#A8741F', warningSoft: '#F4E5C4', evidence: EVIDENCE_LIGHT,
  phase: { ...PLUM_PHASE, period: '#E39069', luteal: '#C995A3', fertile: '#D4B866' }, todayBg: '#5B3F49', todayText: '#FBEDE4',
};

// ───────────── Plum Glass ─────────────
const plumGlass: Theme = {
  ...plum, id: 'plumglass', name: 'Plum Glass',
  card: 'rgba(255,243,234,.15)', cardAlt: 'rgba(255,243,234,.14)', border: 'rgba(255,255,255,.3)',
  accentSoft: 'rgba(242,177,142,.25)', todayBg: 'rgba(255,243,234,.92)',
  backdrop: {
    colors: ['#9A6E7B', '#6A4655'],
    blobs: [
      { x: 88, y: 10, r: 38, color: '#F2B18E', opacity: 0.6 },
      { x: 6, y: 42, r: 36, color: '#B8C29A', opacity: 0.45 },
      { x: 92, y: 66, r: 32, color: '#E8D49B', opacity: 0.38 },
      { x: 18, y: 94, r: 40, color: '#E7C7CF', opacity: 0.45 },
    ],
  },
  calendarStyle: 'glass', ringCardPlain: false, ringGlow: true, cardSurface: undefined,
};

// ───────────── Soft Aura ─────────────
const AURA_PHASE: PhaseColors = { period: '#DE7C63', follicular: '#EBC07A', fertile: '#B2ACDF', ovulation: '#8E86D0', luteal: '#8FB0DC', none: '#D9D1C7' };
const aura: Theme = {
  id: 'aura', name: 'Soft Aura', dark: false,
  bg: '#F1ECE4', card: 'rgba(255,255,255,.55)', cardAlt: 'rgba(255,255,255,.65)', text: '#2B2826', muted: '#8A8178', border: 'rgba(255,255,255,.8)',
  accent: '#C9654B', accentSoft: 'rgba(222,124,99,.14)', onAccent: '#FFFFFF', chipOn: '#2B2826', chipOnText: '#F1ECE4',
  success: '#5E8FBF', warning: '#C08A2E', warningSoft: 'rgba(235,192,122,.25)',
  phase: AURA_PHASE, phaseSoft: soft(AURA_PHASE, '40'), evidence: EVIDENCE_LIGHT,
  todayBg: '#2B2826', todayText: '#F1ECE4', tabBg: 'rgba(244,240,233,.97)', tabActive: '#2B2826', tabInactive: '#9A9188',
  font: { head: 'DMSans_300Light', month: 'DMSans_300Light', label: 'SpaceMono_400Regular', labelUpper: true },
  backdrop: {
    colors: ['#F1ECE4', '#F1ECE4'],
    blobs: [
      { x: 25, y: 5, r: 42, color: '#EC8C5F', opacity: 0.5 },
      { x: 90, y: 14, r: 36, color: '#AAA0E1', opacity: 0.55 },
      { x: 6, y: 58, r: 32, color: '#F0C46E', opacity: 0.35 },
      { x: 94, y: 84, r: 38, color: '#82A5D7', opacity: 0.35 },
    ],
  },
  calendarStyle: 'soft', ringStyle: 'arc', ringGlow: true,
};

// ───────────── Dark Glow ─────────────
const GLOW_PHASE: PhaseColors = { period: '#D98BA9', follicular: '#9CC3AE', fertile: '#A9A2E3', ovulation: '#CFC9FF', luteal: '#E6B58F', none: '#3A3338' };
const glow: Theme = {
  id: 'glow', name: 'Dark Glow', dark: true,
  bg: '#0C0B0D', card: 'rgba(255,255,255,.06)', cardAlt: 'rgba(255,255,255,.09)', text: '#F2ECEE', muted: 'rgba(242,236,238,.55)', border: 'rgba(255,255,255,.09)',
  accent: '#E7A6C0', accentSoft: 'rgba(231,166,192,.16)', onAccent: '#1A1416', chipOn: '#EAD7DF', chipOnText: '#1A1416',
  success: '#9CC3AE', warning: '#E6B58F', warningSoft: 'rgba(230,181,143,.14)',
  phase: GLOW_PHASE, phaseSoft: soft(GLOW_PHASE, '2E'), evidence: EVIDENCE_DARK,
  todayBg: '#F2ECEE', todayText: '#0C0B0D', tabBg: '#0F0E10', tabActive: '#F2ECEE', tabInactive: 'rgba(242,236,238,.45)',
  font: { head: 'DMSans_300Light', month: 'DMSans_300Light', label: 'SpaceMono_400Regular', labelUpper: true },
  backdrop: { colors: ['#0C0B0D', '#0C0B0D'], blobs: [{ x: 50, y: 0, r: 60, color: '#A05F87', opacity: 0.32 }] },
  calendarStyle: 'soft', ringStyle: 'arc', ringGlow: true, cardGlow: true,
};

// ───────────── Dusty Pink Glass ─────────────
const PINK_PHASE: PhaseColors = { period: '#B85C6B', follicular: '#F4E3DE', fertile: '#C9A7C7', ovulation: '#9E7AA0', luteal: '#FFFFFF', none: 'rgba(255,255,255,.4)' };
const pinkGlass: Theme = {
  id: 'pinkglass', name: 'Dusty Pink Glass', dark: false,
  bg: '#E2AEAF', card: 'rgba(255,255,255,.32)', cardAlt: 'rgba(255,255,255,.42)', text: '#2E2224', muted: 'rgba(46,34,36,.6)', border: 'rgba(255,255,255,.6)',
  accent: '#8E3F4E', accentSoft: 'rgba(255,255,255,.45)', onAccent: '#FFFFFF', chipOn: '#1F1A1B', chipOnText: '#FFFFFF',
  success: '#5E7F5B', warning: '#8E5A22', warningSoft: 'rgba(255,255,255,.45)',
  phase: PINK_PHASE, phaseSoft: { ...soft(PINK_PHASE, '30'), fertile: 'rgba(255,255,255,.4)' }, evidence: EVIDENCE_LIGHT,
  todayBg: '#1F1A1B', todayText: '#FFFFFF', tabBg: 'rgba(238,204,203,.98)', tabActive: '#1F1A1B', tabInactive: 'rgba(46,34,36,.5)',
  font: { head: 'DMSans_300Light', month: 'DMSans_300Light', label: 'DMSans_500Medium', labelUpper: true },
  backdrop: {
    colors: ['#EBC6C3', '#D69A9D'],
    blobs: [
      { x: 80, y: 22, r: 22, color: '#FFE4E6', opacity: 0.95 },
      { x: 80, y: 22, r: 34, color: '#EC9AA8', opacity: 0.6 },
      { x: 18, y: 96, r: 45, color: '#FFFFFF', opacity: 0.3 },
    ],
  },
  calendarStyle: 'soft', ringStyle: 'arc',
};

// ───────────── Aura Orbs ─────────────
const ORBS_PHASE: PhaseColors = { period: '#FF4D6D', follicular: '#06B6D4', fertile: '#8B5CF6', ovulation: '#C026D3', luteal: '#FB8500', none: '#D8D0C6' };
const orbs: Theme = {
  id: 'orbs', name: 'Aura Orbs', dark: false,
  bg: '#F7F3EC', card: 'rgba(255,255,255,.82)', cardAlt: '#F3EEE7', text: '#2D2A33', muted: '#8E8794', border: 'rgba(255,255,255,.95)',
  accent: '#D6336C', accentSoft: '#FBE3EA', onAccent: '#FFFFFF', chipOn: '#2D2A33', chipOnText: '#FFFFFF',
  success: '#0E9AA7', warning: '#D9600A', warningSoft: '#FFF0E0',
  phase: ORBS_PHASE, phaseSoft: soft(ORBS_PHASE, '26'), evidence: EVIDENCE_LIGHT,
  todayBg: '#2D2A33', todayText: '#FFFFFF', tabBg: 'rgba(248,244,238,.98)', tabActive: '#2D2A33', tabInactive: '#A39DA8',
  font: { head: 'InstrumentSerif_400Regular', month: 'InstrumentSerif_400Regular', label: 'DMSans_500Medium', labelUpper: true },
  backdrop: {
    colors: ['#F7F3EC', '#F7F3EC'],
    blobs: [
      { x: 85, y: 10, r: 36, color: '#8B5CF6', opacity: 0.16 },
      { x: 10, y: 88, r: 34, color: '#FF9F1C', opacity: 0.14 },
    ],
  },
  calendarStyle: 'orbs', ringStyle: 'orbs', ringGlow: true,
};

export const THEMES: Theme[] = [classicLight, plum, plumGlass, aura, glow, pinkGlass, orbs];

export const THEME_DESCRIPTIONS: Record<ThemeId, string> = {
  classic: 'Clean and simple. Follows your phone’s light or dark mode.',
  plum: 'Cozy plum with cream cards and soft peach.',
  plumglass: 'Plum colors with frosted glass and soft glows.',
  aura: 'Warm off-white with blurry sunset glows.',
  glow: 'Night mode with glowing pastel colors.',
  pinkglass: 'Dusty pink with frosted glass cards.',
  orbs: 'Vibrant, colorful orbs for every day.',
};

export function resolveTheme(id: ThemeId | undefined, scheme: 'light' | 'dark' | null | undefined): Theme {
  if (!id || id === 'classic') return scheme === 'dark' ? classicDark : classicLight;
  return THEMES.find((t) => t.id === id) ?? classicLight;
}

/** True inside a card, so text uses the card's colours (matters for cream cards on plum). */
export const CardSurfaceContext = createContext(false);

export function useTheme(): Theme {
  const id = useStore((s) => s.settings.theme);
  const scheme = useColorScheme();
  const onCard = useContext(CardSurfaceContext);
  const t = resolveTheme(id, scheme);
  return onCard && t.cardSurface ? t.cardSurface : t;
}

/** Colours for content inside a card, for components that draw their own card. */
export function useCardTheme(): Theme {
  const t = useScreenTheme();
  return t.cardSurface ?? t;
}

/** The screen-level theme, even inside a card. */
export function useScreenTheme(): Theme {
  const id = useStore((s) => s.settings.theme);
  return resolveTheme(id, useColorScheme());
}

export const PHASE_LABEL: Record<Phase, string> = {
  period: 'Period',
  follicular: 'Follicular phase',
  fertile: 'Fertile window',
  ovulation: 'Ovulation (estimate)',
  luteal: 'Luteal phase',
  none: '',
};

export const PHASE_HINT: Record<Phase, string> = {
  period: 'Be kind to yourself. Iron-rich food and gentle movement can help.',
  follicular: 'Energy often rises in this phase. A good time for new goals.',
  fertile: 'Estimated fertile days. Not a form of birth control.',
  ovulation: 'Estimated ovulation day.',
  luteal: 'Hunger and body temperature rise slightly. PMS may show up late in this phase.',
  none: '',
};

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 };
export const space = (n: number) => n * 4;
