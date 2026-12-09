import { defineMiddleware } from 'astro:middleware';
import { authorize } from './lib/access';
import { getDb } from './lib/db';
import { json } from './lib/http';
import { resolveUser, SESSION_COOKIE } from './lib/session';

/**
 * Закрытые адреса проверяются до страницы и до API-обработчика.
 * Гость: страница уходит на /login, запрос API получает 401.
 * Оператор не управляет товарами, импортом и сотрудниками.
 * В куке только id, роль каждый раз читается из таблицы User.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search } = context.url;
  if (pathname.startsWith('/_astro') || pathname.startsWith('/media/') || pathname === '/favicon.svg') {
    const response = await next();
    if (pathname.startsWith('/_astro') || pathname.startsWith('/media/')) {
      response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    }
    return response;
  }

  const user = await resolveUser(getDb(), context.cookies.get(SESSION_COOKIE)?.value);
  context.locals.user = user;

  const access = authorize(pathname, user);
  if (access.kind === 'login') {
    if (pathname.startsWith('/api/')) return json({ error: 'Требуется вход' }, 401);
    return context.redirect(`/login?next=${encodeURIComponent(pathname + search)}`);
  }
  if (access.kind === 'forbidden') {
    if (pathname.startsWith('/api/')) return json({ error: 'Недостаточно прав' }, 403);
    return context.redirect('/admin?denied=1');
  }
  return next();
});
