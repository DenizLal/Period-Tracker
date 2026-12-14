import { afterEach, expect, it, vi } from 'vitest';
import { cloudStorage, flush, parseDiary, restore, unsyncedBackup, useAccount } from './cloud';

const state = {
  settings: { onboarded: true }, logs: {}, sessions: [], events: [], workouts: [],
  meals: [], reminders: [], todos: [], shopping: [],
};
const diary = { version: 1, state };
const backup = JSON.stringify({ format: 'alltrack-1', name: 'tester', diary });

afterEach(() => vi.unstubAllGlobals());

it('rejects invalid diaries and backups for a different account', async () => {
  useAccount.setState({ name: 'other', status: 'saved' });
  expect(() => parseDiary(JSON.stringify({ version: 1, state: { ...state, sessions: [null] } }))).toThrow();
  await expect(restore(backup)).rejects.toThrow();
  await expect(restore(JSON.stringify(diary), true)).rejects.toThrow();
});

it('retains the original date and mood through a rejected save and Retry', async () => {
  const revision = 'W/"' + 'a'.repeat(32) + '"';
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ name: 'tester', revision, data: JSON.stringify(diary) }))
    .mockResolvedValueOnce(Response.json(null, { status: 400 }))
    .mockResolvedValueOnce(Response.json({ revision: 'new' }));
  vi.stubGlobal('fetch', request);
  await cloudStorage.getItem();
  const logs = { '2026-03-29': { mood: ['Calm'], symptoms: ['Headache'] } };
  const entry = JSON.stringify({ version: 1, state: { ...state, logs } });
  cloudStorage.setItem('', entry);
  await flush();
  expect(useAccount.getState().status).toBe('error');
  expect(JSON.parse(unsyncedBackup()).diary.state.logs).toEqual(logs);
  await flush();
  expect(JSON.parse(request.mock.calls[2][1].body)).toMatchObject({ revision, data: entry });
  expect(useAccount.getState().status).toBe('saved');
  expect(unsyncedBackup()).toBe('');
});

it('restores a confirmed backup against the current revision and stops on conflict', async () => {
  const replace = vi.fn();
  vi.stubGlobal('window', { confirm: () => true, location: { replace } });
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ name: 'tester', revision: 'one', data: JSON.stringify(diary) }))
    .mockResolvedValueOnce(Response.json({ revision: 'two' }))
    .mockResolvedValueOnce(Response.json(null, { status: 409 }));
  vi.stubGlobal('fetch', request);
  await cloudStorage.getItem();
  await restore(backup);
  expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({
    name: 'tester', action: 'save', revision: 'one', data: JSON.stringify(diary),
  });
  expect(replace).toHaveBeenCalledWith('/');
  cloudStorage.setItem('', JSON.stringify(diary));
  await flush();
  expect(useAccount.getState().status).toBe('conflict');
  await flush();
  expect(request).toHaveBeenCalledTimes(3);
});
