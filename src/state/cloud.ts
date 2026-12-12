import { create } from 'zustand';
import { mobile, prepareLoad, prepareSave, requestDiary } from './transport';

export const cloudEnabled = mobile || (process.env.EXPO_PUBLIC_ACCOUNT_SYNC === '1' && typeof window !== 'undefined');
type Status = 'loading' | 'saved' | 'saving' | 'error' | 'conflict' | 'unavailable' | 'login';
export const useAccount = create<{ name: string; status: Status }>(() => ({ name: '', status: 'loading' }));
let revision: string | null = null;
let latest: string | null = null;
let pending: string | null = null;
let saving = false;
let timer: ReturnType<typeof setTimeout>;

export async function accountRequest(action: string, fields: Record<string, unknown> = {}) {
  return requestDiary({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, name: useAccount.getState().name, ...fields }),
    keepalive: !mobile && action === 'save' && JSON.stringify(fields).length < 15000,
  });
}

export function parseDiary(text: string) {
  const diary = JSON.parse(text);
  const state = diary?.state;
  if (diary?.version !== 1 || typeof state?.settings?.onboarded !== 'boolean' || !state.logs ||
      typeof state.logs !== 'object' || Array.isArray(state.logs) ||
      !Object.values(state.logs).every(log => log && typeof log === 'object' && !Array.isArray(log)) ||
      !['events', 'workouts', 'meals', 'reminders', 'todos', 'shopping', 'sessions'].every(key =>
        (key === 'sessions' && state.sessions === undefined) ||
        (Array.isArray(state[key]) && state[key].every((item: unknown) => item && typeof item === 'object' && !Array.isArray(item)))) ||
      Object.keys(state).some(key => !['settings','logs','events','workouts','meals','reminders','todos','shopping','sessions','guide','guideBackup'].includes(key))) {
    throw new Error('Invalid AllTrack diary');
  }
  return diary;
}

export async function flush() {
  clearTimeout(timer);
  if (saving || !pending || ['conflict', 'login'].includes(useAccount.getState().status)) return;
  saving = true;
  useAccount.setState({ status: 'saving' });
  try {
    while (pending) {
      const data: string = pending;
      const response = await accountRequest('save', { data: await prepareSave(useAccount.getState().name, data), revision });
      if (mobile && response.status === 401) {
        useAccount.setState({ status: 'login' });
        return;
      }
      if (response.status === 409) {
        useAccount.setState({ status: 'conflict' });
        return;
      }
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!result.revision) throw new Error();
      revision = result.revision;
      if (pending === data) pending = null;
    }
    useAccount.setState({ status: 'saved' });
  } catch {
    useAccount.setState({ status: 'error' });
  } finally {
    saving = false;
  }
}

export const cloudStorage = {
  async getItem() {
    try {
      const response = await requestDiary({ cache: 'no-store' });
      if (mobile && response.status === 401) {
        useAccount.setState({ status: 'login' });
        throw new Error('Sign in required');
      }
      if (!response.ok) throw new Error();
      const record = await response.json();
      if (!record.name) throw new Error();
      if (record.data !== null) parseDiary(record.data);
      latest = record.data === null ? null : await prepareLoad(record.name, record.data);
      revision = record.revision;
      useAccount.setState({ name: record.name, status: 'saved' });
      return latest;
    } catch (error) {
      if (useAccount.getState().status !== 'login') useAccount.setState({ status: 'unavailable' });
      throw error;
    }
  },
  setItem(_key: string, value: string) {
    if (!useAccount.getState().name) return;
    latest = pending = value;
    if (['conflict', 'login'].includes(useAccount.getState().status)) return;
    useAccount.setState({ status: 'saving' });
    clearTimeout(timer);
    timer = setTimeout(flush, 750);
  },
  removeItem() {
    throw new Error('Use Reset in Settings');
  },
};

export function downloadDiary() {
  if (!latest) return;
  exportDiary(latest, new Date().toISOString().slice(0, 10));
}

export async function weeklyBackups(day = 'list'): Promise<string[]> {
  const response = await fetch('/api/account?backup=' + encodeURIComponent(day), { cache: 'no-store' });
  if (!response.ok) throw new Error();
  const result = await response.json();
  if (result.name !== useAccount.getState().name) throw new Error();
  if (day === 'list') return result.dates;
  exportDiary(result.data, day);
  return [];
}

function exportDiary(text: string, day: string) {
  const diary = parseDiary(text);
  if (diary.state.guide?.active) {
    if (!diary.state.guideBackup) throw new Error('No diary before tour');
    diary.state = diary.state.guideBackup;
  }
  const name = useAccount.getState().name;
  const backup = { format: 'alltrack-1', name, exportedAt: new Date().toISOString(), diary };
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
  link.download = 'AllTrack-' + name + '-' + day + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

export async function restore(text: string, legacy = false) {
  const { name, status } = useAccount.getState();
  if (status !== 'saved') throw new Error();
  const backup = JSON.parse(text);
  if (legacy ? name !== 'alltrack' : backup.format !== 'alltrack-1' || backup.name !== name) throw new Error();
  const data = legacy ? text : JSON.stringify(backup.diary);
  const diary = parseDiary(data);
  if (diary.state.guide?.active || diary.state.guideBackup) throw new Error();
  if (!window.confirm('Replace the synced diary for ' + name + ' with this backup? Download your current diary first to keep a copy.')) return;
  cloudStorage.setItem('', data);
  await flush();
  if (useAccount.getState().status === 'saved') window.location.replace('/');
}

export async function changedOnServer() {
  if (pending || useAccount.getState().status !== 'saved') return false;
  const before = revision;
  const response = await requestDiary({ cache: 'no-store' });
  if (response.status === 401 && !pending) {
    useAccount.setState({ status: 'login' });
    return false;
  }
  if (!response.ok) return false;
  const record = await response.json();
  return !pending && before === revision && record.revision !== revision;
}

export async function resumeSession() {
  useAccount.setState({ status: 'saved' });
  await flush();
}

export function unsyncedBackup() {
  if (!pending) return '';
  return JSON.stringify({ format: 'alltrack-1', name: useAccount.getState().name, exportedAt: new Date().toISOString(), diary: parseDiary(pending) });
}

if (cloudEnabled && !mobile) {
  window.addEventListener('storage', event => {
    if (event.key === 'alltrack-signout') window.location.reload();
  });
  window.addEventListener('online', flush);
  window.addEventListener('beforeunload', event => {
    if (pending) {
      void flush();
      event.preventDefault();
      event.returnValue = true;
    }
  });
  window.addEventListener('pageshow', event => { if (event.persisted && !pending) window.location.reload(); });
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return void flush();
    const current = useAccount.getState();
    if (!current.name) return;
    try {
      const response = await fetch('/api/account', { cache: 'no-store' });
      if (response.status === 401) return window.location.reload();
      if (!response.ok) return;
      const record = await response.json();
      if (record.name !== current.name || (!pending && record.revision !== revision)) window.location.reload();
    } catch {
      return;
    }
  });
}
