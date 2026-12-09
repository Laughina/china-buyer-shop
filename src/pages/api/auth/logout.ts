import { api, redirect } from '../../../lib/http';
import { SESSION_COOKIE } from '../../../lib/session';

export const POST = api(async ({ cookies }) => {
  cookies.delete(SESSION_COOKIE, { path: '/' });
  return redirect('/');
});
