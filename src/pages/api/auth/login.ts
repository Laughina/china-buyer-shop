import { getDb } from '../../../lib/db';
import { api, asString, json, readBody, redirect, wantsJson } from '../../../lib/http';
import { verifyPassword } from '../../../lib/passwords';
import { safeNext, SESSION_COOKIE, sessionCookieOptions, signSession } from '../../../lib/session';

export const POST = api(async ({ request, cookies }) => {
  const body = await readBody(request);
  const login = asString(body.login ?? body.email).trim().toLowerCase();
  const email = login === 'admin' ? 'admin@example.com' : login;
  const password = asString(body.password);
  const next = safeNext(asString(body.next) || '/admin');
  const user = email ? await getDb().user.findUnique({ where: { email } }) : null;
  if (!user || (login === 'admin' && user.role !== 'admin') || !verifyPassword(password, user.passwordHash)) {
    if (wantsJson(request)) return json({ error: 'Неверный логин или пароль' }, 401);
    return redirect(`/login?error=1&next=${encodeURIComponent(next)}`);
  }
  cookies.set(SESSION_COOKIE, signSession(user.id), sessionCookieOptions());
  if (wantsJson(request)) return json({ ok: true, role: user.role, name: user.name, next });
  return redirect(next);
});
