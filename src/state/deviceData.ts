const fields = ['syncDeviceCalendar', 'deviceCalendarId', 'hiddenDeviceCalendars', 'syncWorkoutsToDevice', 'faceIdLock'];

function separate(value: string) {
  const diary = JSON.parse(value);
  const local: Record<string, unknown> = {};
  for (const section of ['state', 'guideBackup']) {
    const state = section === 'state' ? diary.state : diary.state.guideBackup;
    if (!state) continue;
    for (const key of fields) {
      local[section + '.' + key] = state.settings[key];
      delete state.settings[key];
    }
    for (const collection of ['events', 'workouts']) {
      for (const item of state[collection]) {
        local[section + '.' + collection + '.' + item.id] = item.deviceEventId;
        delete item.deviceEventId;
      }
    }
  }
  return { diary, local };
}

export function splitDeviceData(value: string) {
  const { diary, local } = separate(value);
  return { diary: JSON.stringify(diary), device: JSON.stringify(local) };
}

export function attachDeviceData(value: string, device: string | null) {
  const { diary } = separate(value);
  const local = JSON.parse(device ?? '{}');
  for (const section of ['state', 'guideBackup']) {
    const state = section === 'state' ? diary.state : diary.state.guideBackup;
    if (!state) continue;
    for (const key of fields) {
      const saved = local[section + '.' + key];
      if (saved !== undefined) state.settings[key] = saved;
    }
    for (const collection of ['events', 'workouts']) {
      for (const item of state[collection]) {
        item.deviceEventId = local[section + '.' + collection + '.' + item.id];
      }
    }
  }
  return JSON.stringify(diary);
}
