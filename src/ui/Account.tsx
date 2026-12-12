import React, { useState } from 'react';
import { accountRequest, cloudEnabled, downloadDiary, flush, restore, useAccount, weeklyBackups } from '../state/cloud';
import { Body, Button, Card, Chip, ChipRow } from './components';
import { Field } from './Modal';
import { Text } from './Text';
import { useTheme } from './theme';

export function SyncNotice() {
  const status = useAccount(state => state.status);
  if (!cloudEnabled || status === 'saved' || status === 'loading') return null;
  if (status === 'saving') return <Body>Saving…</Body>;
  return <Card>
    <Body>{status === 'conflict' ? 'Another device saved changes. Export this copy before reloading.' : 'Sync unavailable. Check your connection.'}</Body>
    <ChipRow>
      {status !== 'unavailable' && <Chip label="Export backup" onPress={downloadDiary} />}
      {status === 'error' && <Chip label="Retry" onPress={flush} />}
      <Chip label="Reload" onPress={() => window.location.reload()} />
    </ChipRow>
  </Card>;
}

export function Account({ setup = false }: { setup?: boolean }) {
  const { name, status } = useAccount();
  const [guest, setGuest] = useState('');
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  const [dates, setDates] = useState<string[] | null>(null);
  const theme = useTheme();
  if (!cloudEnabled || !name) return null;

  async function invite() {
    try {
      const response = await accountRequest('invite', { guest });
      if (response.status === 409) return setMessage('Username taken. Choose a new one.');
      if (!response.ok) throw new Error();
      const result = await response.json();
      setMessage('Username: ' + result.name + '\nPassword: ' + result.password + '\nSave these now. The password is shown only once.');
    } catch {
      setMessage('Choose 3–32 letters, digits, underscores or hyphens.');
    }
  }
  async function logout() {
    if (status !== 'saved') return setMessage('Finish syncing before signing out.');
    try {
      const response = await accountRequest('logout');
      if (response.redirected || response.ok || response.status === 401) {
        localStorage.setItem('alltrack-signout', String(Date.now()));
        return window.location.replace('/');
      }
      setMessage('Sign out failed. Try again.');
    } catch {
      setMessage('Sign out failed. Try again.');
    }
  }
  function upload() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (file) await file.text().then(text => restore(text)).catch(() => setMessage('Check the backup file and username.'));
    };
    input.click();
  }
  const old = name === 'alltrack' ? localStorage.getItem('alltrack-v3') : null;
  return <Card>
    <Body>{name} · {status === 'saved' ? 'Synced' : status}</Body>
    <ChipRow>
      {!setup && <Chip label="Export backup" onPress={downloadDiary} />}
      <Chip label="Restore backup" onPress={upload} />
      <Chip label="Weekly backups" onPress={() => dates ? setDates(null) : weeklyBackups().then(setDates).catch(() => setMessage('Could not load backups. Try again.'))} />
      <Chip label="Sign out" onPress={logout} />
    </ChipRow>
    {dates && <>
      <Body>{dates.length ? 'Download a saved diary. Use Restore backup to replace your current diary with the file.' : 'No backups yet. Synced diaries are backed up on Mondays.'}</Body>
      <ChipRow>{dates.map(day => <Chip key={day} label={day} onPress={() => weeklyBackups(day).catch(() => setMessage('Could not download this backup.'))} />)}</ChipRow>
    </>}
    {old && <Button kind="soft" label="Import previous device data" onPress={() => restore(old, true).catch(() => setMessage('Check the backup file and username.'))} />}
    {name === 'alltrack' && <>
      <Button kind="plain" label="Invite a tester" onPress={() => {setOpen(!open); setMessage('');}} />
      {open && <>
        <Body>Choose a new username for each tester. Share their password privately.</Body>
        <Field label="Username" autoCapitalize="none" value={guest} onChangeText={value => { setGuest(value); setMessage(''); }} />
        <Button label="Show sign-in details" onPress={invite} />
      </>}
    </>}
    {!!message && <Text selectable style={{color:theme.text}}>{message}</Text>}
  </Card>;
}
