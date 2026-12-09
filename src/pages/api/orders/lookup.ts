import { getDb } from '../../../lib/db';
import { api, json } from '../../../lib/http';
import { getOrderByNumber, toPublicOrder } from '../../../lib/orders';

/** Публичный поиск заказа по номеру. Контакт в ответ не входит. */
export const GET = api(async ({ url }) => {
  const number = url.searchParams.get('number') ?? '';
  if (!number.trim()) return json({ error: 'Введите номер заказа' }, 400);
  const order = await getOrderByNumber(getDb(), number);
  if (!order) return json({ error: 'Заказ с таким номером не найден' }, 404);
  return json({ order: toPublicOrder(order) });
});
