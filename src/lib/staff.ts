import { getDb } from './db';
import { hashPassword } from './passwords';

const validLogin = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const select = { id: true, name: true, email: true, role: true } as const;

export async function createStaff(input: Record<string, unknown>) {
  const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const { role = 'operator' } = input;
  if (role !== 'admin' && role !== 'operator') return { error: 'Неизвестная роль' };
  if (name.length < 2 || name.length > 80) return { error: 'Укажите имя от 2 до 80 символов' };
  if (!validLogin.test(email) || email.length > 120) return { error: 'Проверьте почту сотрудника' };
  if (password.length < 8 || password.length > 72 || !password.trim()) return { error: 'Пароль должен содержать от 8 до 72 символов' };
  try {
    const user = await getDb().user.create({
      data: { name, email, passwordHash: hashPassword(password), role },
      select,
    });
    return { user };
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'P2002') return { error: 'Такая почта уже занята' };
    throw error;
  }
}

export async function changeStaff(actorId: number, id: number, role: unknown, remove = false) {
  if (!Number.isSafeInteger(id) || id < 1) return { error: 'Некорректный сотрудник' };
  if (id === actorId) return { error: 'Нельзя изменить собственный доступ' };
  if (!remove && role !== 'admin' && role !== 'operator') return { error: 'Неизвестная роль' };
  const where = { id, email: { not: 'admin@example.com' } };
  const result = remove
    ? await getDb().user.deleteMany({ where: { ...where, role: 'operator' } })
    : await getDb().user.updateMany({ where, data: { role: role as string } });
  if (!result.count) return { error: 'Проверьте роль сотрудника и обновите список' };
  return { ok: true };
}
