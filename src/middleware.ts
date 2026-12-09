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
function harden(response: Response, pathname: string) {
  // Astro вставляет скрипты островов прямо в страницу, поэтому script-src оставляет unsafe-inline.
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'unsafe-inline'",
    "connect-src 'self' ws: wss:",
  ].join('; ');
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (pathname.startsWith('/_astro') || pathname.startsWith('/media/') || pathname.startsWith('/photos/')) {
    response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  }
  return response;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search } = context.url;
  if (pathname.startsWith('/_astro') || pathname.startsWith('/media/') || pathname.startsWith('/photos/') || pathname === '/favicon.svg') {
    return harden(await next(), pathname);
  }

  const user = await resolveUser(getDb(), context.cookies.get(SESSION_COOKIE)?.value);
  context.locals.user = user;

  const access = authorize(pathname, user);
  if (access.kind === 'login') {
    if (pathname.startsWith('/api/')) return harden(json({ error: 'Требуется вход' }, 401), pathname);
    return harden(context.redirect(`/login?next=${encodeURIComponent(pathname + search)}`), pathname);
  }
  if (access.kind === 'forbidden') {
    if (pathname.startsWith('/api/')) return harden(json({ error: 'Недостаточно прав' }, 403), pathname);
    return harden(context.redirect('/admin?denied=1'), pathname);
  }
  return harden(await next(), pathname);
});
