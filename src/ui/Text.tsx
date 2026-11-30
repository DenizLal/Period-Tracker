/**
 * Drop-in replacements for React Native's Text and TextInput that show the
 * text in the chosen app language (see src/i18n).
 */
import React from 'react';
import { Text as RNText, TextInput as RNTextInput, TextProps } from 'react-native';
import { Lang, tr } from '../i18n';
import { useStore } from '../state/store';

export function useLang(): Lang {
  return useStore((s) => s.settings.language ?? 'en');
}

function translateChildren(children: React.ReactNode, lang: Lang): React.ReactNode {
  if (lang === 'en') return children;
  if (typeof children === 'string') return tr(children, lang);
  if (Array.isArray(children)) {
    // Only plain text and numbers: try the whole sentence first.
    if (children.every((c) => typeof c === 'string' || typeof c === 'number' || c == null || c === false)) {
      const joined = children.filter((c) => c != null && c !== false).join('');
      const whole = tr(joined, lang);
      if (whole !== joined) return whole;
    }
    return children.map((c) => (typeof c === 'string' ? tr(c, lang) : c));
  }
  return children;
}

export function Text(props: TextProps) {
  const lang = useLang();
  return <RNText {...props}>{translateChildren(props.children, lang)}</RNText>;
}

export function TextInput(props: React.ComponentProps<typeof RNTextInput>) {
  const lang = useLang();
  return <RNTextInput {...props} placeholder={props.placeholder ? tr(props.placeholder, lang) : props.placeholder} />;
}
