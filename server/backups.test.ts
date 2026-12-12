import { afterEach, expect, it, vi } from 'vitest';
import { copy, del, list } from '@vercel/blob';
import weekly from '../api/weekly';
import { backupAll, backupPrefix, datesFor } from './backups';

const blobs = new Map<string, string>();
vi.mock('@vercel/blob', () => ({
  list: vi.fn(async ({ prefix, cursor }) => {
    const keys = [...blobs.keys()].filter(key => key.startsWith(prefix)).sort();
    const offset = Number(cursor ?? 0);
    return {
      blobs: keys.slice(offset, offset + 5).map(pathname => ({ pathname })),
      cursor: offset + 5 < keys.length ? String(offset + 5) : undefined,
    };
  }),
  copy: vi.fn(async (source, target) => {
    if (blobs.has(target)) throw new Error();
    blobs.set(target, blobs.get(source)!);
  }),
  del: vi.fn(async (keys: string[]) => keys.forEach(key => blobs.delete(key))),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  blobs.clear();
});

it('denies access without cron credentials', async () => {
  vi.stubEnv('CRON_SECRET', 'secret');
  expect((await weekly.fetch(new Request('https://example.test/api/weekly'))).status).toBe(401);
  expect(list).not.toHaveBeenCalled();
});

it('keeps four separate complete copies, preserves failed accounts and safely retries', async () => {
  const paths = Array.from({ length: 15 }, (_, index) => 'diaries/' + index.toString(16).padStart(64, '0') + '.bin');
  paths.forEach(path => blobs.set(path, 'encrypted history ' + path));
  blobs.set('credentials/user.bin', 'credential');
  for (const date of ['02', '09', '16', '23']) {
    expect(await backupAll(new Date('2026-11-' + date))).toMatchObject({ total: 15, failed: 0 });
  }
  expect(del).not.toHaveBeenCalled();
  vi.mocked(copy).mockRejectedValueOnce(new Error());
  const monday = new Date('2026-11-30');
  expect((await backupAll(monday)).failed).toBe(1);
  expect(await datesFor(paths[0])).toContain('2026-11-02');
  blobs.set(paths[1], 'later edit');
  expect((await backupAll(monday)).failed).toBe(0);
  for (const path of paths) {
    expect(await datesFor(path)).toEqual(['2026-11-30', '2026-11-23', '2026-11-16', '2026-11-09']);
    expect(blobs.get(backupPrefix(path) + '2026-11-30')).toBe('encrypted history ' + path);
  }
  expect(blobs.size).toBe(76);
});
