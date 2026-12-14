import { BlobPreconditionFailedError, get, head, put } from '@vercel/blob';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { backupPrefix, datesFor, validDate } from '../server/backups';
import { account, cookie, derive, lifetime, matches, owner, ticket, username, verifyTicket } from '../server/accounts';

const credentialPath = (name: string) => 'credentials/' + derive('user:' + name).toString('hex') + '.bin';

async function authenticate(name: string, password: string) {
  if (!name || !password) return false;
  if (name === owner) return matches(password, process.env.ALLTRACK_PASSWORD!);
  const record = await get(credentialPath(name), { access: 'private', useCache: false });
  if (!record?.stream) return false;
  return matches(await new Response(record.stream).text(), derive('password:' + name + ':' + password).toString('hex'));
}

const headers = { 'Cache-Control': 'private, no-store' };
const reply = (data: unknown, status = 200) => Response.json(data, { headers, status });

function redirect(value: string, location = '/') {
  return new Response(null, { status: 303, headers: {
    ...headers, Location: location,
    'Set-Cookie': cookie + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + (value ? lifetime : 0),
  } });
}

function encrypt(name: string, text: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', derive('diary:' + name), nonce);
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), body]);
}

function decrypt(name: string, bytes: Buffer) {
  const cipher = createDecipheriv('aes-256-gcm', derive('diary:' + name), bytes.subarray(0, 12));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8');
}

// A compressed GET can return W/"hash" while Blob's write API uses the
// original ETag. Accept existing clients' weak tags but never a wildcard.
function revisionId(value: unknown) {
  if (typeof value !== 'string') return;
  const match = /^(?:(?:W\/)?"([a-zA-Z0-9-]{1,128})"|([a-zA-Z0-9-]{1,128}))$/.exec(value);
  return match?.[1] ?? match?.[2];
}

export default {
  async fetch(request: Request) {
    if (!process.env.ALLTRACK_PASSWORD?.trim() || !process.env.ALLTRACK_SECRET) return reply(null, 503);
    const url = new URL(request.url);
    const mobile = request.headers.get('x-alltrack-client') === 'mobile';
    const origin = request.headers.get('origin');
    if (mobile && origin && origin !== url.origin) return reply(null, 403);
    if (!mobile && request.method !== 'GET' && origin !== url.origin) return reply(null, 403);
    if (request.method === 'POST' && request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
      const form = new URLSearchParams(await request.text());
      const name = username(form.get('name'));
      try {
        if (!await authenticate(name, form.get('password') ?? '')) return mobile ? reply(null, 401) : redirect('', '/?retry=1');
      } catch {
        return reply(null, 503);
      }
      return mobile ? reply({ name, token: ticket(name) }) : redirect(ticket(name));
    }

    const bearer = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
    const name = mobile ? verifyTicket(bearer) : account(request);
    if (!name) return reply(null, 401);
    const path = 'diaries/' + derive('path:' + name).toString('hex') + '.bin';
    try {
      if (request.method === 'GET') {
        const day = url.searchParams.get('backup');
        if (day === 'list') return reply({ name, dates: await datesFor(path) });
        if (day !== null && !validDate(day)) return reply(null, 400);
        const result = await get(day ? backupPrefix(path) + day : path, { access: 'private', useCache: false });
        if (day && !result) return reply(null, 404);
        if (!result) return reply({ name, revision: null, data: null });
        if (!result.stream) return reply(null, 503);
        const bytes = Buffer.from(await new Response(result.stream).arrayBuffer());
        const revision = revisionId(result.blob.etag);
        if (!revision) return reply(null, 503);
        return reply({ name, revision, data: decrypt(name, bytes) });
      }
      if (request.method !== 'POST' || request.headers.get('content-type') !== 'application/json') return reply(null, 400);
      const body = await request.json();
      if (body.name !== name) return reply(null, 403);
      if (body.action === 'logout') return redirect('');
      if (body.action === 'invite') {
        const guest = username(body.guest);
        if (name !== owner || !guest || guest === owner) return reply(null, 403);
        const password = randomBytes(18).toString('base64url');
        await put(credentialPath(guest), derive('password:' + guest + ':' + password).toString('hex'), {
          access: 'private', addRandomSuffix: false, allowOverwrite: false,
        });
        return reply({ name: guest, password });
      }
      if (body.action !== 'save' || typeof body.data !== 'string' || body.data.length > 3000000) return reply(null, 400);
      let ifMatch: string | undefined;
      if (body.revision !== null) {
        const requested = revisionId(body.revision);
        if (!requested) return reply(null, 400);
        const current = await head(path);
        if (revisionId(current.etag) !== requested) return reply(null, 409);
        // Keep the atomic condition even if another device saves after head().
        ifMatch = current.etag;
      }
      const saved = await put(path, encrypt(name, body.data), {
        access: 'private', addRandomSuffix: false, contentType: 'application/octet-stream',
        ...(ifMatch ? { ifMatch } : { allowOverwrite: false }),
      });
      const revision = revisionId(saved.etag);
      return revision ? reply({ revision }) : reply(null, 503);
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError || (error instanceof Error && /already exists/i.test(error.message))) {
        return reply(null, 409);
      }
      return reply(null, 503);
    }
  },
};
