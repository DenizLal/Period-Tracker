import { createHash, timingSafeEqual } from 'node:crypto';
import { next } from '@vercel/functions/middleware';

function digest(value: string) {
  return createHash('sha256').update(value).digest();
}

export default function proxy(request: Request) {
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  const password = process.env.ALLTRACK_PASSWORD;
  if (!password?.trim()) {
    return new Response('Access disabled', { status: 503, headers });
  }

  const credentials = /^Basic (\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
  const expected = Buffer.from('alltrack:' + password, 'utf8').toString('base64');
  if (!credentials || !timingSafeEqual(digest(credentials), digest(expected))) {
    headers.set('WWW-Authenticate', 'Basic realm="AllTrack", charset="UTF-8"');
    return new Response('Sign in to AllTrack', { status: 401, headers });
  }

  const forwarded = new Headers(request.headers);
  forwarded.delete('authorization');
  return next({ headers, request: { headers: forwarded } });
}
