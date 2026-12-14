import { afterEach, expect, it, vi } from 'vitest';
import api from '../api/account';
import { ticket } from './accounts';

const blob = vi.hoisted(() => ({ put: vi.fn(), head: vi.fn(), get: vi.fn() }));
vi.mock('@vercel/blob', () => ({ ...blob, BlobPreconditionFailedError: class extends Error {} }));
afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });

function request(revision?: string | null) {
  vi.stubEnv('ALLTRACK_PASSWORD', 'example');
  vi.stubEnv('ALLTRACK_SECRET', 'testing');
  return api.fetch(new Request('https://example.test/api/account', {
    headers: { 'x-alltrack-client': 'mobile', authorization: 'Bearer ' + ticket('alltrack'), 'content-type': 'application/json' },
    ...(revision === undefined ? {} : { method: 'POST', body: JSON.stringify({
      action: 'save', name: 'alltrack', revision, data: JSON.stringify({ mood: ['Calm'] }),
    }) }),
  }));
}

it('round trips a phone save after a compressed GET and accepts pre-fix Retry', async () => {
  const hash = 'a'.repeat(32);
  blob.put.mockResolvedValue({ etag: '"' + hash + '"' });
  expect(await (await request(null)).json()).toEqual({ revision: hash });
  expect(blob.put.mock.calls[0][2]).toMatchObject({ allowOverwrite: false });
  const weak = 'W/"' + hash + '"';
  blob.get.mockResolvedValue({ blob: { etag: weak }, stream: new Response(blob.put.mock.calls[0][1]).body });
  const loaded = await (await request()).json();
  expect(loaded.revision).toBe(hash);
  expect(JSON.parse(loaded.data)).toEqual({ mood: ['Calm'] });
  blob.head.mockResolvedValue({ etag: '"' + hash + '"' });
  expect((await request(weak)).status).toBe(200);
  expect(blob.put.mock.calls[1][2]).toMatchObject({ ifMatch: '"' + hash + '"' });
  expect((await request(loaded.revision)).status).toBe(200);
  blob.head.mockResolvedValue({ etag: 'newer' });
  expect((await request(weak)).status).toBe(409);
  expect(blob.put).toHaveBeenCalledTimes(3);
});

it('rejects invalid versions without attempting an overwrite', async () => {
  for (const tag of ['*', '', 'W/invalid', 'W/"bad"\r\n', 'W/"a", "b"']) {
    expect((await request(tag)).status).toBe(400);
  }
  expect(blob.put).not.toHaveBeenCalled();
});
