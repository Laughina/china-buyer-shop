import { getDb } from '../../../../lib/db';
import { requireUser } from '../../../../lib/guards';
import { api, asString, json, readBody, readToken } from '../../../../lib/http';
import { saveProduct, type ProductInput } from '../../../../lib/products';

function readImages(body: Record<string, unknown>): Pick<ProductInput, 'imageIds' | 'coverId'> | { error: string } {
  if (body.imageIds == null) return { imageIds: [], coverId: null };
  if (!Array.isArray(body.imageIds)) return { error: 'Некорректный список фотографий' };
  const imageIds: number[] = [];
  for (const id of body.imageIds) {
    if (typeof id !== 'number' || !Number.isInteger(id)) return { error: 'Некорректный список фотографий' };
    imageIds.push(id);
  }
  if (body.coverId == null || body.coverId === '') return { imageIds, coverId: null };
  if (typeof body.coverId !== 'number' || !Number.isInteger(body.coverId)) return { error: 'Некорректная обложка' };
  return { imageIds, coverId: body.coverId };
}

export const POST = api(async ({ request, cookies }) => {
  const user = await requireUser(getDb(), readToken(cookies), ['admin']);
  const body = await readBody(request);
  const images = readImages(body);
  if ('error' in images) return json({ error: images.error }, 400);
  const result = await saveProduct(getDb(), user.id, {
    article: asString(body.article),
    name: asString(body.name),
    description: asString(body.description),
    category: body.category,
    price: body.price,
    published: body.published === true,
    imageIds: images.imageIds,
    coverId: images.coverId,
  });
  if (!result.ok) return json(result, 400);
  return json(result);
});
