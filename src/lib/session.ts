import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Db } from './db';

export const SESSION_COOKIE = 'lotus_session';
const WEEK = 60 * 60 * 24 * 7;

export type SessionUser = {
  id: number;
  email: string;
  name: string;
  role: 'admin' | 'operator';
};

type TokenPayload = { id: number; exp: number };

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value) {
    throw new Error('Нет SESSION_SECRET. Выполните npm run setup.');
  }
  return value;
}

/** Кука хранит только id и срок. Роль при каждом запросе читается из базы. */
export function signSession(userId: number, maxAgeSec = WEEK): string {
  const payload: TokenPayload = { id: userId, exp: Date.now() + maxAgeSec * 1000 };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function readSessionId(token: string | undefined | null): number | null {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', secret()).update(body).digest('base64url');
  const actualBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as TokenPayload;
    if (!payload.exp || payload.exp < Date.now() || !Number.isInteger(payload.id)) return null;
    return payload.id;
  } catch {
    return null;
  }
}

export async function resolveUser(db: Db, token: string | undefined | null): Promise<SessionUser | null> {
  const id = readSessionId(token);
  if (!id) return null;
  const user = await db.user.findUnique({ where: { id } });
  if (!user || (user.role !== 'admin' && user.role !== 'operator')) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: WEEK,
  };
}

/** Куда вернуть человека после входа. Чужие адреса отбрасываем. */
export function safeNext(value: string): string {
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/admin';
  if (value.startsWith('/login')) return '/admin';
  return value;
}
