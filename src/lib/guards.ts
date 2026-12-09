import type { Db } from './db';
import { HttpError } from './http';
import { resolveUser, type SessionUser } from './session';

/** Проверка закрытого запроса. Гость — 401, чужая роль — 403. */
export async function requireUser(
  db: Db,
  token: string | undefined,
  roles?: Array<SessionUser['role']>,
): Promise<SessionUser> {
  const user = await resolveUser(db, token);
  if (!user) throw new HttpError(401, 'Требуется вход');
  if (roles && !roles.includes(user.role)) throw new HttpError(403, 'Недостаточно прав');
  return user;
}
