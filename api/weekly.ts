import { matches } from '../server/accounts';
import { backupAll } from '../server/backups';

export default {
  async fetch(request: Request) {
    const secret = process.env.CRON_SECRET;
    const headers = { 'Cache-Control': 'private, no-store' };
    if (request.method !== 'GET' || !secret || !matches(request.headers.get('authorization') ?? '', 'Bearer ' + secret)) {
      return new Response(null, { status: 401, headers });
    }
    try {
      const result = await backupAll(new Date());
      return Response.json(result, { status: result.failed ? 503 : 200, headers });
    } catch {
      return new Response(null, { status: 503, headers });
    }
  },
};
