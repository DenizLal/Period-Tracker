import { copy, del, list } from '@vercel/blob';

export const backupPrefix = (path: string) => 'weekly/' + path.slice('diaries/'.length) + '/';
export const validDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date);

async function paths(prefix: string) {
  const result: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor });
    result.push(...page.blobs.map(blob => blob.pathname));
    cursor = page.cursor;
  } while (cursor);
  return result;
}

export async function datesFor(path: string) {
  const prefix = backupPrefix(path);
  return (await paths(prefix)).map(key => key.slice(prefix.length)).filter(validDate).sort().reverse();
}

async function snapshot(path: string, date: string) {
  const prefix = backupPrefix(path);
  const dates = await datesFor(path);
  if (!dates.includes(date)) {
    await copy(path, prefix + date, { access: 'private', addRandomSuffix: false, allowOverwrite: false });
    dates.push(date);
  }
  const expired = dates.sort().reverse().slice(4);
  if (expired.length) await del(expired.map(day => prefix + day));
}

export async function backupAll(now: Date) {
  const date = now.toISOString().slice(0, 10);
  const diaries = (await paths('diaries/')).filter(path => /^diaries\/[a-f0-9]{64}\.bin$/.test(path));
  const results = await Promise.allSettled(diaries.map(path => snapshot(path, date)));
  const failed = results.filter(result => result.status === 'rejected').length;
  return { date, total: diaries.length, failed };
}
