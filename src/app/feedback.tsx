import Constants from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Share } from 'react-native';
import { Text } from '../ui/Text';
import { today } from '../lib/dates';
import { useStore } from '../state/store';
import { Card, Chip, ChipRow, SectionLabel } from '../ui/components';
import { Field, ModalScreen } from '../ui/Modal';
import { THEMES, useCardTheme, useTheme } from '../ui/theme';

const TYPES = ['💡 Idea', '🐞 Something is broken', '😕 Confusing', '❤️ I like this'];
const PAGES = ['Today', 'Calendar', 'Cycle', 'Workout', 'Food', 'Reminders', 'Settings', 'Other'];
const PRIORITY = ['Nice to have', 'Important', 'Must have'];

/**
 * Feedback for the developer. It is sent with the phone's share sheet
 * (WhatsApp, iMessage, email …) in a fixed format, so many messages can be
 * collected and turned into a to-do list later.
 */
export default function Feedback() {
  const t = useTheme();
  const ct = useCardTheme();
  const params = useLocalSearchParams<{ page?: string }>();
  const settings = useStore((s) => s.settings);
  const [type, setType] = useState(TYPES[0]);
  const [page, setPage] = useState(params.page && PAGES.includes(params.page) ? params.page : 'Other');
  const [priority, setPriority] = useState(PRIORITY[0]);
  const [text, setText] = useState('');
  const [name, setName] = useState(settings.feedbackName ?? '');
  const [fallback, setFallback] = useState<string | null>(null);

  const message = () =>
    [
      '📝 AllTrack feedback',
      `From: ${name.trim() || 'anonymous'}`,
      `Type: ${type.replace(/^\S+ /, '')}`,
      `Page: ${page}`,
      `Priority: ${priority}`,
      '---',
      text.trim(),
      '---',
      `App ${Constants.expoConfig?.version ?? ''} · ${Platform.OS} ${Platform.Version ?? ''} · ${THEMES.find((x) => x.id === settings.theme)?.name ?? ''} · ${today()}`,
    ].join('\n');

  const send = async () => {
    useStore.getState().updateSettings({ feedbackName: name.trim() || undefined });
    const msg = message();
    try {
      const res = await Share.share({ message: msg });
      if (res.action !== Share.dismissedAction) {
        setText('');
        router.back();
      }
    } catch {
      // No share sheet (e.g. in a web browser): show the text so it can be copied.
      setFallback(msg);
    }
  };

  return (
    <ModalScreen title="Send feedback">
      <Text style={{ color: t.muted, fontSize: 15, lineHeight: 21 }}>
        Tell me what you would like to change, what is confusing or what you love. After tapping Send, choose WhatsApp, Messages or Mail and send it to me. Screenshots are welcome too!
      </Text>

      <SectionLabel>What kind?</SectionLabel>
      <ChipRow>
        {TYPES.map((x) => (
          <Chip key={x} label={x} selected={type === x} onPress={() => setType(x)} />
        ))}
      </ChipRow>

      <SectionLabel>Which page?</SectionLabel>
      <ChipRow>
        {PAGES.map((x) => (
          <Chip key={x} label={x} selected={page === x} onPress={() => setPage(x)} />
        ))}
      </ChipRow>

      <SectionLabel>How important is it to you?</SectionLabel>
      <ChipRow>
        {PRIORITY.map((x) => (
          <Chip key={x} label={x} selected={priority === x} onPress={() => setPriority(x)} />
        ))}
      </ChipRow>

      <Field
        label="Your feedback"
        placeholder="e.g. I'd like to see my water intake on the Today page."
        value={text}
        onChangeText={setText}
        multiline
        autoFocus
        style={{ minHeight: 120, textAlignVertical: 'top' }}
      />
      <Field label="Your name (optional)" placeholder="So I know who it's from" value={name} onChangeText={setName} returnKeyType="done" />

      {text.trim() ? (
        <Card onPress={send}>
          <Text style={{ color: ct.accent, fontSize: 17, fontWeight: '800', textAlign: 'center' }}>Send feedback ›</Text>
        </Card>
      ) : (
        <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>Write a few words to send your feedback.</Text>
      )}

      {fallback ? (
        <Card>
          <Text style={{ color: ct.text, fontWeight: '700' }}>Copy this text and send it to me:</Text>
          <Text selectable style={{ color: ct.text, fontSize: 13 }}>
            {fallback}
          </Text>
        </Card>
      ) : null}
    </ModalScreen>
  );
}
