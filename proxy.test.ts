import { afterEach, expect, it, vi } from 'vitest';
import proxy from './proxy';

afterEach(() => {
  vi.unstubAllEnvs();
});

it.each(['/', '/sleep', '/_expo/static/js/web/entry.js', '/assets/icon.png'])('protects %s', (path) => {
  const url = 'https://example.test' + path;
  vi.stubEnv('ALLTRACK_PASSWORD', undefined);
  expect(proxy(new Request(url)).status).toBe(503);
  vi.stubEnv('ALLTRACK_PASSWORD', 'test:ä');
  for (const authorization of ['', 'Basic ???', 'Basic ' + btoa('alltrack:wrong')]) {
    const response = proxy(new Request(url, { headers: { authorization } }));
    expect(response.status).toBe(401);
    expect(response.headers.get('WWW-Authenticate')).toContain('Basic');
  }
  const authorization = 'Basic ' + Buffer.from('alltrack:test:ä').toString('base64');
  const response = proxy(new Request(url, { headers: { authorization } }));
  expect(response.headers.get('x-middleware-next')).toBe('1');
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(response.headers.has('x-middleware-request-authorization')).toBe(false);
});
