import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '../src/lib/db';
import { listPublished, resolveStorefrontProduct, saveProduct } from '../src/lib/products';
import { resetDb } from './helpers';

describe('витрина', () => {
  beforeEach(resetDb);

  it('сохраняет выбранную категорию, сохраняет старую при частичном обновлении и проверяет неизвестную', async () => {
    const db = getDb();
    const input = {
      article: 'CUP-1', name: 'Чайная пара', description: '', price: 250,
      published: true, imageIds: [], coverId: null,
    };
    const created = await saveProduct(db, 1, { ...input, category: 'Кухня' });
    if (!created.ok) throw new Error(created.error);
    const id = created.product.id;
    await saveProduct(db, 1, input, id);
    const found = await listPublished(db, { page: 1, pageSize: 8, q: '', category: 'Кухня' });
    expect(found.items.map((item) => item.id)).toEqual([id]);
    expect(await saveProduct(db, 1, { ...input, category: 'Ошибка' }, id)).toMatchObject({
      ok: false, fields: { category: expect.any(String) },
    });
    expect(await saveProduct(db, 1, { ...input, category: 'Дом' }, id)).toMatchObject({ ok: true });
    const moved = await listPublished(db, { page: 1, pageSize: 8, q: 'Дом', category: 'Дом' });
    expect(moved.items.map((item) => item.id)).toEqual([id]);
  });

  it('отдаёт страницу каталога без скрытых товаров', async () => {
    const db = getDb();
    for (let index = 1; index <= 10; index += 1) {
      await db.product.create({
        data: {
          article: `A-${index}`,
          slug: `tovar-${index}`,
          name: `Товар ${index}`,
          description: '',
          price: 100 + index,
          published: true,
          searchBlob: `a-${index} товар ${index}`,
        },
      });
    }
    await db.product.create({
      data: {
        article: 'DRAFT-1',
        slug: 'skrytyj',
        name: 'Скрытый проектор',
        description: 'нельзя видеть',
        price: 5000,
        published: false,
        searchBlob: 'draft-1 скрытый проектор',
      },
    });

    const page = await listPublished(db, { page: 1, pageSize: 8, q: '' });
    expect(page.total).toBe(10);
    expect(page.pages).toBe(2);
    expect(page.items).toHaveLength(8);
    expect(page.items.some((item) => item.name.includes('Скрытый'))).toBe(false);

    const next = await listPublished(db, { page: 2, pageSize: 8, q: '' });
    expect(next.items).toHaveLength(2);

    const found = await listPublished(db, { page: 1, pageSize: 8, q: 'Товар 3' });
    expect(found.total).toBe(1);
    expect(found.items[0]?.article).toBe('A-3');
  });

  it('скрытую карточку открывает только администратор', async () => {
    const db = getDb();
    await db.product.create({
      data: {
        article: 'DRAFT-1',
        slug: 'skrytyj',
        name: 'Скрытый проектор',
        description: '',
        price: 10,
        published: false,
        searchBlob: 'draft-1 скрытый проектор',
      },
    });

    expect((await resolveStorefrontProduct(db, 'skrytyj', null)).product).toBeNull();
    expect((await resolveStorefrontProduct(db, 'skrytyj', { role: 'operator' })).product).toBeNull();
    const adminView = await resolveStorefrontProduct(db, 'skrytyj', { role: 'admin' });
    expect(adminView.hiddenPreview).toBe(true);
    expect(adminView.product?.name).toBe('Скрытый проектор');
  });
});
