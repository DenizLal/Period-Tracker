import { router } from 'expo-router';
import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInputProps, View } from 'react-native';
import { Text, TextInput } from './Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Backdrop, Button } from './components';
import { radius, useTheme } from './theme';

export function ModalScreen({ title, onSave, saveLabel = 'Save', hideCancel, saveHint, children }: { title: string; onSave?: () => void; saveLabel?: string; hideCancel?: boolean; /** Shown at the bottom while saving isn't possible yet */ saveHint?: string; children: React.ReactNode }) {
  const t = useTheme();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: t.bg }}>
      <Backdrop />
      {/* Extra room so Cancel / Save stay clear of the sheet's rounded corners on iPhone */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 20, paddingBottom: 12 }}>
        {hideCancel ? (
          <View style={{ width: 50 }} />
        ) : (
          <Pressable onPress={close} hitSlop={10}>
            <Text style={{ color: t.accent, fontSize: 17 }}>{onSave ? 'Cancel' : 'Close'}</Text>
          </Pressable>
        )}
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '700' }}>{title}</Text>
        {onSave ? (
          <Pressable
            onPress={() => {
              onSave();
              close();
            }}
            hitSlop={10}
          >
            <Text style={{ color: t.accent, fontSize: 17, fontWeight: '700' }}>{saveLabel}</Text>
          </Pressable>
        ) : (
          <View style={{ width: 50 }} />
        )}
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {children}
          {/* Second save button at the end of the form, so you don't have to reach up */}
          {onSave ? (
            <Button
              label={saveLabel}
              icon={saveLabel === 'Add' ? 'add' : 'checkmark'}
              onPress={() => {
                onSave();
                close();
              }}
            />
          ) : saveHint ? (
            <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>{saveHint}</Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>{label}</Text>
      <TextInput
        placeholderTextColor={t.muted}
        {...props}
        style={[{ backgroundColor: t.card, color: t.text, borderRadius: radius.md, padding: 14, fontSize: 16, borderWidth: 1, borderColor: t.border }, props.style]}
      />
    </View>
  );
}

/** Lightweight date/time inputs that work in Expo Go without extra native modules. */
export function isValidDate(s: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s).getTime());
}
export function isValidTime(s: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}
