import { getDb } from '../../../../lib/db';
import { requireUser } from '../../../../lib/guards';
import { api, json, readToken, redirect, wantsJson } from '../../../../lib/http';
import { deleteOperator } from '../../../../lib/staff';

export const POST = api(async ({ request, cookies, params }) => {
  await requireUser(getDb(), readToken(cookies), ['admin']);
  const id = Number(params.id);
  if (!Number.isInteger(id)) return json({ error: 'Некорректный сотрудник' }, 400);
  const result = await deleteOperator(getDb(), id);
  if (!result.ok) {
    if (wantsJson(request)) return json(result, 400);
    return redirect(`/admin/staff?error=${encodeURIComponent(result.error)}`);
  }
  if (wantsJson(request)) return json({ ok: true });
  return redirect('/admin/staff?ok=deleted');
});
