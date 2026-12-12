import { expect, it } from 'vitest';
import { attachDeviceData, splitDeviceData } from './deviceData';

it('shares events without granting another phone calendar access or reusing its identifiers', () => {
  const state = {
    settings: { syncDeviceCalendar: true, deviceCalendarId: 'private', faceIdLock: true, language: 'en' },
    events: [{ id: 'one', title: 'Meeting', deviceEventId: 'private' }], workouts: [],
  };
  const original = JSON.stringify({ state: { ...state, guideBackup: state }, version: 1 });
  const { diary, device } = splitDeviceData(original);
  expect(diary).not.toContain('private');
  expect(JSON.parse(attachDeviceData(diary, device))).toEqual(JSON.parse(original));
  const other = JSON.parse(attachDeviceData(original, null)).state;
  expect(other.settings).toEqual({ language: 'en' });
  expect(other.events[0]).toEqual({ id: 'one', title: 'Meeting' });
});
