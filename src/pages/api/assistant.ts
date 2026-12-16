import type { APIRoute } from 'astro';
import { answer } from '../../lib/assistant';
import { getDb } from '../../lib/db';
import { json } from '../../lib/http';

const hits = new Map<string, number>();
let reset = 0;
let total = 0;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const headers = request.headers;
  const origin = headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== headers.get('host') ||
      !['same-origin', null].includes(headers.get('sec-fetch-site'))) return json({}, 403);
  if (headers.get('content-type')?.split(';')[0] !== 'application/json') return json({}, 415);
  const length = Number(headers.get('content-length'));
  if (!length || length > 4096) return json({}, 413);
  if (Date.now() >= reset) {
    hits.clear();
    total = 0;
    reset = Date.now() + 60000;
  }
  const count = hits.get(clientAddress) ?? 0;
  if (count >= 12 || total >= 60) return json({}, 429);
  hits.set(clientAddress, count + 1);
  total++;
  const data = await request.json().catch(() => null);
  const question = typeof data?.question === 'string' ? data.question.trim() : '';
  if (!question || question.length > 500) return json({}, 400);
  const rows = await getDb().product.findMany({
    where: { published: true }, orderBy: { id: 'desc' }, take: 100,
    select: { id: true, name: true, slug: true, description: true, category: true, article: true, price: true },
  });
  const catalog = rows.map(p => ({ ...p, description: p.description.slice(0, 350) }));
  return json(await answer(question, data.previous, catalog, {
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    token: process.env.CLOUDFLARE_API_TOKEN,
  }));
};
