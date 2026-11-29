import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import type { Phase } from '../lib/cycle';
import { useStore } from '../state/store';
import { THEMES, Theme, ThemeId, classicDark, classicLight } from './themeData';

export { THEMES, THEME_DESCRIPTIONS } from './themeData';
export type { Theme, ThemeId } from './themeData';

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
