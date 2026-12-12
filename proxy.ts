import { account } from './server/accounts';
import { next } from '@vercel/functions/middleware';

const login = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>AllTrack · Sign in</title>
<style>
body{margin:0;display:grid;min-height:100svh;place-items:center;background:linear-gradient(145deg,#fae2e8,#eee6fb 70%,#ffe8db);color:#472d46;font:16px system-ui}
form{background:#fffc;border-radius:26px;padding:32px;width:min(76vw,340px);box-shadow:0 12px 50px #583a5714}
h1{font:italic 48px Georgia;margin:0 0 18px}label{font-weight:600;font-size:14px}
input,button{box-sizing:border-box;width:100%;padding:14px;border:1px solid #e6d9e3;border-radius:14px;font:inherit;margin:7px 0 20px}
button{background:#71385e;color:white;font-weight:600;margin-bottom:0}p{font-size:14px;line-height:1.5}
</style></head><body><form method="post" action="/api/account">
<h1>AllTrack</h1><p>Test version. Your diary syncs across devices. The server encrypts entries before storage in Frankfurt. Use sample data during testing.</p>
<label for="name">Username</label><input id="name" name="name" autocomplete="username" autocapitalize="none" required>
<label for="password">Password</label><input id="password" type="password" name="password" autocomplete="current-password" required>
<button>Sign in</button></form></body></html>`;

export default function proxy(request: Request) {
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  });
  const password = process.env.ALLTRACK_PASSWORD;
  if (!password?.trim() || !process.env.ALLTRACK_SECRET) {
    return new Response('Access disabled', { status: 503, headers });
  }

  const url = new URL(request.url);
  if (url.pathname === '/api/weekly') return next({ headers });
  if (url.pathname !== '/api/account' && !account(request)) {
    headers.set('Content-Type', 'text/html; charset=utf-8');
    headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    const message = url.searchParams.has('retry') ? '<p role="alert">Check your username and password.</p>' : '';
    return new Response(login.replace('</h1>', '</h1>' + message), { status: 401, headers });
  }

  const forwarded = new Headers(request.headers);
  forwarded.delete('authorization');
  return next({ headers, request: { headers: forwarded } });
}
