import { useColorScheme } from 'react-native';
import type { Phase } from '../lib/cycle';

/** Clean, minimal and warm: soft neutrals with a rose accent. */
const light = {
  bg: '#FAF7F5',
  card: '#FFFFFF',
  cardAlt: '#F4EFEC',
  text: '#2A2226',
  muted: '#8C8085',
  border: '#ECE4E0',
  accent: '#D9546C',
  accentSoft: '#FBE3E7',
  onAccent: '#FFFFFF',
  success: '#3E9B74',
  warning: '#C9821C',
  warningSoft: '#FBEFD9',
  phase: {
    period: '#E35D74',
    follicular: '#7DBF9E',
    fertile: '#A893E0',
    ovulation: '#8467D8',
    luteal: '#E9A55A',
    none: '#CFC6C3',
  } as Record<Phase, string>,
  phaseSoft: {
    period: '#FBE1E6',
    follicular: '#E3F2EA',
    fertile: '#EEE8FA',
    ovulation: '#E4DCF7',
    luteal: '#FBEBD8',
    none: 'transparent',
  } as Record<Phase, string>,
  evidence: { strong: '#3E9B74', moderate: '#C9A21C', weak: '#D9822B', myth: '#C94A4A' },
};

const dark: typeof light = {
  bg: '#141012',
  card: '#1F191C',
  cardAlt: '#2A2226',
  text: '#F5EEF0',
  muted: '#A3969B',
  border: '#33292D',
  accent: '#EE6F86',
  accentSoft: '#3D2229',
  onAccent: '#FFFFFF',
  success: '#5CC196',
  warning: '#E6A443',
  warningSoft: '#3A2D17',
  phase: {
    period: '#EE6F86',
    follicular: '#79C7A0',
    fertile: '#B3A0EC',
    ovulation: '#9B82EA',
    luteal: '#EDB06B',
    none: '#4A3F43',
  },
  phaseSoft: {
    period: '#432129',
    follicular: '#1E3329',
    fertile: '#2B2540',
    ovulation: '#332A4E',
    luteal: '#3C2D1C',
    none: 'transparent',
  },
  evidence: { strong: '#5CC196', moderate: '#E0C04A', weak: '#EE9C4E', myth: '#E86A6A' },
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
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
