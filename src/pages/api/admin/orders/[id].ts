import { getDb } from '../../../../lib/db';
import { requireUser } from '../../../../lib/guards';
import { api, asString, json, readToken, redirect } from '../../../../lib/http';
import { setOrderStatus } from '../../../../lib/orders';

export const POST = api(async ({ request, cookies, params }) => {
  await requireUser(getDb(), readToken(cookies), ['admin', 'operator']);
  const id = Number(params.id);
  if (!Number.isInteger(id)) return json({ error: 'Некорректный заказ' }, 400);

  const type = request.headers.get('content-type') || '';
  let status = '';
  if (type.includes('application/json')) {
    const body: unknown = await request.json();
    status = asString(body && typeof body === 'object' ? (body as { status?: unknown }).status : '');
  } else {
    const form = await request.formData();
    status = asString(form.get('status'));
  }

  const result = await setOrderStatus(getDb(), id, status);
  if (!result.ok) {
    if (type.includes('application/json')) return json(result, result.error === 'Заказ не найден' ? 404 : 400);
    return redirect(`/admin/orders/${id}?error=${encodeURIComponent(result.error)}`);
  }
  if (type.includes('application/json')) return json({ ok: true, status: result.order.status });
  return redirect(`/admin/orders/${id}?saved=1`);
});
