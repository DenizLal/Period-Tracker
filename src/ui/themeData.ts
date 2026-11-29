import type { Phase } from '../lib/cycle';

export type ThemeId = 'plum' | 'aura' | 'glow' | 'pinkglass' | 'plumglass';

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
const PLUM_PHASE: PhaseColors = { period: '#F2A98A', follicular: '#9CC78D', fertile: '#D2C0F2', ovulation: '#9B78DE', luteal: '#F2D57A', none: 'rgba(251,237,228,.25)' };
const PLUM_FONTS = { head: 'CormorantGaramond_500Medium_Italic', month: 'CormorantGaramond_500Medium', label: 'JosefinSans_400Regular', labelUpper: true, monthLower: true };
const plum: Theme = {
  id: 'plum', name: 'Plum & Cream', dark: true,
  bg: '#83606B', card: '#F7EADF', cardAlt: 'rgba(255,255,255,.14)', text: '#FBEDE4', muted: 'rgba(251,237,228,.66)', border: 'rgba(255,255,255,.0)',
  accent: '#F2B18E', accentSoft: 'rgba(242,177,142,.22)', onAccent: '#5B3F49', chipOn: '#F2B18E', chipOnText: '#5B3F49',
  success: '#C9D3A8', warning: '#F0D58C', warningSoft: 'rgba(232,212,155,.2)',
  phase: PLUM_PHASE, phaseSoft: soft(PLUM_PHASE, '33'), evidence: EVIDENCE_DARK,
  todayBg: '#FBEDE4', todayText: '#5B3F49', tabBg: '#6E4A57', tabActive: '#F2B18E', tabInactive: 'rgba(251,237,228,.6)',
  font: PLUM_FONTS, backdrop: { colors: ['#8C6672', '#77525F'], blobs: [] },
  // The ring sits on a light cream card instead of the dark plum background.
  calendarStyle: 'outline', ringStyle: 'arc', ringCardPlain: false,
};
plum.cardSurface = {
  ...plum, dark: false, text: '#5B3F49', muted: '#9A7E86', cardAlt: 'rgba(91,63,73,.08)', border: 'rgba(91,63,73,.12)',
  accent: '#B9653F', accentSoft: '#F3DACB', onAccent: '#FFFFFF', chipOn: '#E99B74', chipOnText: '#FFFFFF',
  success: '#6E8A55', warning: '#A8741F', warningSoft: '#F4E5C4', evidence: EVIDENCE_LIGHT,
  phase: { ...PLUM_PHASE, period: '#E0805A', follicular: '#5F9A4E', fertile: '#B39AE6', ovulation: '#6A44B4', luteal: '#D7A332' }, todayBg: '#5B3F49', todayText: '#FBEDE4',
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
const AURA_PHASE: PhaseColors = { period: '#DE7C63', follicular: '#6FBF95', fertile: '#BDB5EA', ovulation: '#6E5CC8', luteal: '#E9B95C', none: '#D9D1C7' };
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
const GLOW_PHASE: PhaseColors = { period: '#E88AAE', follicular: '#7FD0A8', fertile: '#C4BAF6', ovulation: '#8466FF', luteal: '#F0B27A', none: '#3A3338' };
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
const PINK_PHASE: PhaseColors = { period: '#B03F56', follicular: '#5E9677', fertile: '#C3A9EA', ovulation: '#6E44A8', luteal: '#E8955A', none: 'rgba(255,255,255,.4)' };
const pinkGlass: Theme = {
  id: 'pinkglass', name: 'Dusty Pink Glass', dark: false,
  // Frostier, lighter glass: whiter cards and a softer pink background.
  bg: '#E9BDBC', card: 'rgba(255,255,255,.5)', cardAlt: 'rgba(255,255,255,.58)', text: '#2E2224', muted: 'rgba(46,34,36,.6)', border: 'rgba(255,255,255,.8)',
  accent: '#8E3F4E', accentSoft: 'rgba(255,255,255,.55)', onAccent: '#FFFFFF', chipOn: '#1F1A1B', chipOnText: '#FFFFFF',
  success: '#5E7F5B', warning: '#8E5A22', warningSoft: 'rgba(255,255,255,.45)',
  phase: PINK_PHASE, phaseSoft: { ...soft(PINK_PHASE, '30'), fertile: 'rgba(255,255,255,.4)' }, evidence: EVIDENCE_LIGHT,
  todayBg: '#1F1A1B', todayText: '#FFFFFF', tabBg: 'rgba(238,204,203,.98)', tabActive: '#1F1A1B', tabInactive: 'rgba(46,34,36,.5)',
  font: { head: 'DMSans_300Light', month: 'DMSans_300Light', label: 'DMSans_500Medium', labelUpper: true },
  backdrop: {
    colors: ['#F2D3D0', '#E0AAAC'],
    blobs: [
      { x: 80, y: 22, r: 22, color: '#FFEEF0', opacity: 0.95 },
      { x: 80, y: 22, r: 34, color: '#F0AAB6', opacity: 0.5 },
      { x: 18, y: 96, r: 45, color: '#FFFFFF', opacity: 0.45 },
    ],
  },
  calendarStyle: 'soft', ringStyle: 'arc',
};

// ───────────── Aura Orbs ─────────────
export const THEMES: Theme[] = [aura, pinkGlass, plum, plumGlass, glow];

/** Used when no (or a removed) look is stored. */
export const DEFAULT_THEME = aura;

export const THEME_DESCRIPTIONS: Record<ThemeId, string> = {
  plum: 'Cozy plum with cream cards and soft peach.',
  plumglass: 'Plum colors with frosted glass and soft glows.',
  aura: 'Warm off-white with blurry sunset glows.',
  glow: 'Night mode with glowing pastel colors.',
  pinkglass: 'Dusty pink with frosted glass cards.',
};

