import { afterEach, expect, it, vi } from 'vitest';
import proxy from './proxy';
import { cookie, ticket } from './server/accounts';
import api from './api/account';

vi.mock('@vercel/blob', () => {
  const credentials = new Map<string, string>();
  return {
    BlobPreconditionFailedError: class extends Error {},
    put: async (path: string, value: string) => {
      if (credentials.has(path)) throw new Error('Already exists');
      credentials.set(path, value);
    },
    get: async (path: string) => ({ stream: new Response(credentials.get(path)).body }),
  };
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it('keeps bearer authentication separate from browser sessions', async () => {
  vi.stubEnv('ALLTRACK_PASSWORD', 'example');
  vi.stubEnv('ALLTRACK_SECRET', 'testing');
  const url = 'https://example.test/api/account';
  const mobile = { 'x-alltrack-client': 'mobile' };
  const body = new URLSearchParams({ name: 'alltrack', password: 'example' });
  const login = await api.fetch(new Request(url, { method: 'POST', headers: mobile, body }));
  expect(login.headers.has('set-cookie')).toBe(false);
  const { token } = await login.json();
  expect(verifyMobile(token)).toBe(true);
  async function check(headers: Record<string, string>) {
    const result = await api.fetch(new Request(url, {
      method: 'POST', headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'save', name: 'other' }),
    }));
    return result.status;
  }
  function verifyMobile(value: string) {
    return typeof value === 'string' && value.startsWith('alltrack.');
  }
  expect(await check({ ...mobile, cookie: cookie + '=' + token })).toBe(401);
  expect(await check({ ...mobile, authorization: 'Bearer invalid' })).toBe(401);
  expect(await check({ ...mobile, authorization: 'Bearer ' + token })).toBe(403);
  expect((await api.fetch(new Request(url, { method: 'POST', headers: { ...mobile, origin: 'https://other.test' }, body }))).status).toBe(403);
  expect((await api.fetch(new Request(url, { method: 'POST', body }))).status).toBe(403);
});

it.each(['/', '/sleep', '/_expo/static/js/web/entry.js', '/assets/icon.png'])('protects %s', (path) => {
  const url = 'https://example.test' + path;
  vi.stubEnv('ALLTRACK_PASSWORD', undefined);
  expect(proxy(new Request(url)).status).toBe(503);
  vi.stubEnv('ALLTRACK_PASSWORD', 'test:ä');
  vi.stubEnv('ALLTRACK_SECRET', 'testing');
  for (const token of ['', 'invalid', ticket('alltrack', 1), ticket('alltrack') + 'x']) {
    const response = proxy(new Request(url, { headers: { cookie: cookie + '=' + token } }));
    expect(response.status).toBe(401);
    expect(response.headers.get('content-type')).toContain('text/html');
  }
  const response = proxy(new Request(url, { headers: { cookie: cookie + '=' + ticket('alltrack') } }));
  expect(response.headers.get('x-middleware-next')).toBe('1');
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(response.headers.has('x-middleware-request-authorization')).toBe(false);
});

it('limits invites to the owner and binds writes to the authenticated user', async () => {
  vi.stubEnv('ALLTRACK_PASSWORD', 'example');
  vi.stubEnv('ALLTRACK_SECRET', 'testing');
  const origin = 'https://example.test';
  const url = origin + '/api/account';
  const request = (name: string, action: string, user = name) => api.fetch(new Request(url, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', cookie: cookie + '=' + ticket(name) },
    body: JSON.stringify({ action, name: user, guest: 'guest' }),
  }));
  expect((await api.fetch(new Request(url))).status).toBe(401);
  expect((await request('guest', 'invite')).status).toBe(403);
  expect((await request('guest', 'save', 'alltrack')).status).toBe(403);
  const invite = await (await request('alltrack', 'invite')).json();
  expect((await request('alltrack', 'invite')).status).toBe(409);
  const login = await api.fetch(new Request(url, { method: 'POST', headers: { origin }, body: new URLSearchParams(invite) }));
  expect(login.headers.get('set-cookie')).toContain('guest.');
  expect(login.headers.get('set-cookie')).toContain('HttpOnly');
  expect((await request('guest', 'logout')).headers.get('set-cookie')).toContain('Max-Age=0');
});
