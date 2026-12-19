import { getDb } from '../../../../lib/db';
import { requireUser } from '../../../../lib/guards';
import { api, json, readBody, readToken } from '../../../../lib/http';

export const POST = api(async ({ cookies, request }) => {
  const db = getDb();
  await requireUser(db, readToken(cookies), ['admin']);
  const { id, stock, previous } = await readBody(request);
  const valid = (n: unknown): n is number | null => n === null || (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 1000000);
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || !valid(stock) || !valid(previous)) return json({error:'Проверьте количество'},400);
  const result = await db.product.updateMany({where:{id,stock:previous},data:{stock}});
  if (!result.count) return json({error:'Остаток изменился. Обновите страницу.'},409);
  return json({ok:true});
});
