import { reloadAppAsync } from 'expo';
import { cancelAllScheduledNotificationsAsync } from 'expo-notifications';
import React, { useEffect, useState } from 'react';
import { Alert, AppState, Linking, ScrollView, Share, View } from 'react-native';
import { changedOnServer, flush, resumeSession, unsyncedBackup, useAccount } from '../state/cloud';
import { signIn, signOut } from '../state/transport.native';
import { useStore } from '../state/store';
import { Body, Button, Card, Chip, ChipRow } from './components';
import { Field } from './Modal';
import { Text } from './Text';
import { useTheme } from './theme';

function reload() {
  return reloadAppAsync().catch(() => Alert.alert('Close and reopen AllTrack to refresh.'));
}

async function logout() {
  if (useAccount.getState().status !== 'saved') return Alert.alert('Wait for your diary to sync first.');
  try {
    await signOut();
    useAccount.setState({ name: '', status: 'loading' });
    await cancelAllScheduledNotificationsAsync().catch(() => {});
    await reload();
  } catch {
    Alert.alert('Could not sign out. Try again.');
  }
}

function Login() {
  const theme = useTheme();
  const expected = useAccount(state => state.name);
  const [name, setName] = useState(expected);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      if (!await signIn(name, password, expected)) {
        setMessage('Check your AllTrack username and password.');
        return;
      }
      setPassword('');
      if (expected) await resumeSession();
      else await useStore.persist.rehydrate();
    } catch {
      setMessage('Could not connect. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
    <Text style={{ color: theme.text, fontSize: 36, fontWeight: '700', marginBottom: 18 }}>AllTrack</Text>
    <Card>
      <Body>{expected ? 'Your session expired. Sign in again to continue syncing.' : 'Use your AllTrack website login. Your diary syncs across devices with encrypted storage in Frankfurt.'}</Body>
      <Field label="Username" autoCapitalize="none" autoCorrect={false} autoComplete="username" value={name} editable={!expected} onChangeText={setName} />
      <Field label="Password" secureTextEntry autoComplete="current-password" autoCapitalize="none" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      {!!message && <Body>{message}</Body>}
      <Button label={busy ? 'Signing in…' : 'Sign in'} onPress={submit} />
      <Body muted>Previous phone-only entries stay on this phone. Use sample data during testing.</Body>
    </Card>
  </ScrollView>;
}

export function SyncNotice() {
  const { status, name } = useAccount();
  useEffect(() => {
    if (!name) return;
    const listener = AppState.addEventListener('change', state => {
      if (state === 'inactive' || state === 'background') void flush();
      if (state === 'active') {
        if (useAccount.getState().status === 'error') void flush();
        else void changedOnServer().then(changed => { if (changed) return reload(); }).catch(() => {});
      }
    });
    return () => listener.remove();
  }, [name]);
  useEffect(() => {
    if (status !== 'error') return;
    const retry = setTimeout(() => {
      if (AppState.currentState === 'active' && useAccount.getState().status === 'error') void flush();
    }, 15000);
    return () => clearTimeout(retry);
  }, [status]);
  if (status === 'login') return <Login />;
  if (status === 'saved' || status === 'loading') return null;
  if (status === 'saving') return <Body>Saving…</Body>;
  if (status === 'unavailable') return <View style={{ padding: 24 }}><Card>
    <Body>Could not load your diary. Check your connection.</Body>
    <Button label="Try again" onPress={() => useStore.persist.rehydrate()} />
    <Button kind="plain" label="Switch account" onPress={() => signOut().then(reload)} />
  </Card></View>;
  return <Card style={{ marginTop: 44 }}>
    <Body>{status === 'conflict' ? 'Another device saved changes. Keep a private copy before reloading.' : 'Changes are unsaved. Stay in the app and retry.'}</Body>
    <ChipRow>
      <Chip label="Share JSON copy" onPress={() => Alert.alert('Private diary', 'This includes readable health data. Save it only to a trusted location.', [
        { text: 'Cancel' }, { text: 'Continue', onPress: () => Share.share({ message: unsyncedBackup() }) },
      ])} />
      {status === 'error' && <Chip label="Retry" onPress={flush} />}
      <Chip label="Reload" onPress={() => Alert.alert('Discard unsaved changes?', 'This loads the synced version.', [
        { text: 'Cancel' }, { text: 'Discard', style: 'destructive', onPress: reload },
      ])} />
    </ChipRow>
  </Card>;
}

export function Account({ setup = false }: { setup?: boolean }) {
  const { name, status } = useAccount();
  return <Card>
    <Body>{name} · {status === 'saved' ? 'Synced' : status}</Body>
    {!setup && <Body muted>Weekly backups and exports are available on the website.</Body>}
    <ChipRow>
      {!setup && <Chip label="Open website" onPress={() => Linking.openURL('https://alltrack-hazel.vercel.app/')} />}
      <Chip label="Sign out" onPress={logout} />
    </ChipRow>
  </Card>;
}
