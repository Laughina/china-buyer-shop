import { getDb } from '../../../../lib/db';
import { requireUser } from '../../../../lib/guards';
import { api, asString, json, readBody, readToken } from '../../../../lib/http';
import { deleteProduct, saveProduct } from '../../../../lib/products';

function readImages(body: Record<string, unknown>) {
  if (!Array.isArray(body.imageIds)) return { error: 'Некорректный список фотографий' as const };
  const imageIds: number[] = [];
  for (const id of body.imageIds) {
    if (typeof id !== 'number' || !Number.isInteger(id)) return { error: 'Некорректный список фотографий' as const };
    imageIds.push(id);
  }
  if (body.coverId == null || body.coverId === '') return { imageIds, coverId: null as number | null };
  if (typeof body.coverId !== 'number' || !Number.isInteger(body.coverId)) return { error: 'Некорректная обложка' as const };
  return { imageIds, coverId: body.coverId };
}

export const PUT = api(async ({ request, cookies, params }) => {
  const user = await requireUser(getDb(), readToken(cookies), ['admin']);
  const id = Number(params.id);
  if (!Number.isInteger(id)) return json({ error: 'Некорректный товар' }, 400);
  const body = await readBody(request);
  const images = readImages(body);
  if ('error' in images) return json({ error: images.error }, 400);
  const result = await saveProduct(
    getDb(),
    user.id,
    {
      article: asString(body.article),
      name: asString(body.name),
      description: asString(body.description),
      category: body.category,
      price: body.price,
      published: body.published === true,
      imageIds: images.imageIds,
      coverId: images.coverId,
    },
    id,
  );
  if (!result.ok) return json(result, result.error === 'Товар не найден' ? 404 : 400);
  return json(result);
});

export const DELETE = api(async ({ cookies, params }) => {
  await requireUser(getDb(), readToken(cookies), ['admin']);
  const id = Number(params.id);
  if (!Number.isInteger(id)) return json({ error: 'Некорректный товар' }, 400);
  const result = await deleteProduct(getDb(), id);
  if (!result.ok) return json(result, 404);
  return json(result);
});
