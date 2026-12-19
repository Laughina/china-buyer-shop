/**
 * Правила доступа, общие для middleware и тестов.
 * Страницы кабинета и /api/admin закрыты. Остальной сайт открыт.
 */

const ADMIN_ONLY = [
  '/admin/products',
  '/admin/import',
  '/admin/delivery',
  '/api/admin/delivery',
  '/admin/staff',
  '/api/admin/products',
  '/api/admin/uploads',
  '/api/admin/import',
  '/api/admin/staff',
];

export type Access = { kind: 'allow' } | { kind: 'login' } | { kind: 'forbidden' };

export function isClosedPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin');
}

function isAdminOnly(pathname: string): boolean {
  return ADMIN_ONLY.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function authorize(pathname: string, user: { role: string } | null): Access {
  if (!isClosedPath(pathname)) return { kind: 'allow' };
  if (!user) return { kind: 'login' };
  if (user.role !== 'admin' && isAdminOnly(pathname)) return { kind: 'forbidden' };
  return { kind: 'allow' };
}
