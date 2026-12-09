import { getDb } from '../../../../../lib/db';
import { requireUser } from '../../../../../lib/guards';
import { api, json, readBody, readToken, redirect, wantsJson } from '../../../../../lib/http';
import { setPublished } from '../../../../../lib/products';

export const POST = api(async ({ request, cookies, params }) => {
  await requireUser(getDb(), readToken(cookies), ['admin']);
  const id = Number(params.id);
  if (!Number.isInteger(id)) return json({ error: 'Некорректный товар' }, 400);
  const body = await readBody(request);
  const published = body.published === true || body.published === 'true';
  const result = await setPublished(getDb(), id, published);
  if (!result.ok) {
    if (wantsJson(request)) return json(result, 404);
    return redirect('/admin/products');
  }
  if (wantsJson(request)) return json({ ok: true, published: result.product.published });
  return redirect('/admin/products');
});
