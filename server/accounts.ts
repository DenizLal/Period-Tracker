import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const owner = 'alltrack';
export const cookie = '__Host-alltrack';
export const lifetime = 7 * 86400;

export function derive(context: string) {
  const secret = process.env.ALLTRACK_SECRET;
  if (!secret) throw new Error('Missing account configuration');
  return createHmac('sha256', secret).update(context).digest();
}

export function username(value: unknown) {
  if (typeof value !== 'string') return '';
  const name = value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9_-]{2,31}$/.test(name) ? name : '';
}

export function matches(left: string, right: string) {
  const hash = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(left), hash(right));
}

export function ticket(name: string, expires = Date.now() + lifetime * 1000) {
  const payload = name + '.' + expires;
  return payload + '.' + derive('session:' + payload + ':' + (name === owner ? process.env.ALLTRACK_PASSWORD : '')).toString('base64url');
}

export function account(request: Request) {
  const value = request.headers.get('cookie')?.split(/;\s*/).find(part => part.startsWith(cookie + '='))?.slice(cookie.length + 1);
  return verifyTicket(value);
}

export function verifyTicket(value?: string) {
  if (!value) return '';
  const [name, expiration] = value.split('.');
  const expires = Number(expiration);
  return username(name) && expires > Date.now() && matches(ticket(name, expires), value) ? name : '';
}
