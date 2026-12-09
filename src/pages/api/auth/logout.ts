import { api, json, redirect } from '../../../lib/http';
import { SESSION_COOKIE } from '../../../lib/session';

export const POST = api(async ({ request, cookies }) => {
  cookies.delete(SESSION_COOKIE, { path: '/' });
  const accept = request.headers.get('accept') || '';
  if (accept.includes('application/json')) return json({ ok: true });
  return redirect('/');
});
