import { getDb } from '../../../../lib/db';
import { requireUser } from '../../../../lib/guards';
import { api, asString, json, readBody, readToken, redirect, wantsJson } from '../../../../lib/http';
import { createOperator } from '../../../../lib/staff';

export const POST = api(async ({ request, cookies }) => {
  await requireUser(getDb(), readToken(cookies), ['admin']);
  const body = await readBody(request);
  const result = await createOperator(getDb(), {
    name: asString(body.name),
    email: asString(body.email),
    password: asString(body.password),
  });
  if (!result.ok) {
    if (wantsJson(request)) return json(result, 400);
    return redirect(`/admin/staff?error=${encodeURIComponent(result.error)}`);
  }
  if (wantsJson(request)) return json({ ok: true, user: result.user });
  return redirect('/admin/staff?ok=1');
});
