import type { Db } from './db';
import { hashPassword } from './passwords';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Администратор заводит только оператора. Роль из запроса не принимается. */
export async function createOperator(db: Db, input: { name: string; email: string; password: string }) {
  const name = input.name.trim().replace(/\s+/g, ' ');
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  if (name.length < 2 || name.length > 80) return { ok: false as const, error: 'Укажите имя сотрудника' };
  if (!EMAIL.test(email) || email.length > 120) return { ok: false as const, error: 'Укажите почту' };
  if (password.length < 6 || password.length > 72) return { ok: false as const, error: 'Пароль — от 6 символов' };
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return { ok: false as const, error: 'Такая почта уже есть' };
  const user = await db.user.create({
    data: { name, email, passwordHash: hashPassword(password), role: 'operator' },
  });
  return { ok: true as const, user: { id: user.id, email: user.email, name: user.name, role: user.role } };
}

export async function deleteOperator(db: Db, id: number) {
  const user = await db.user.findUnique({ where: { id } });
  if (!user) return { ok: false as const, error: 'Сотрудник не найден' };
  if (user.role !== 'operator') return { ok: false as const, error: 'Администратора удалить нельзя' };
  await db.user.delete({ where: { id } });
  return { ok: true as const };
}
