import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '../src/lib/db';
import { POST as login } from '../src/pages/api/auth/login';
import { POST as createProduct } from '../src/pages/api/admin/products/index';
import { POST as setStatus } from '../src/pages/api/admin/orders/[id]';
import { POST as createStaff } from '../src/pages/api/admin/staff/index';
import { callApi, createUser, resetDb, sessionFor } from './helpers';

describe('вход и закрытые запросы', () => {
  beforeEach(resetDb);

  it('не пускает гостя к товарам и заказам', async () => {
    const products = await callApi(createProduct, {
      body: { article: 'X-1', name: 'Тест', description: '', price: 100, published: true, imageIds: [] },
    });
    expect(products.status).toBe(401);

    const status = await callApi(setStatus, {
      url: 'http://localhost/api/admin/orders/1',
      body: { status: 'progress' },
      params: { id: '1' },
    });
    expect(status.status).toBe(401);
  });

  it('оператор меняет статус и получает отказ на товар и сотрудников', async () => {
    const admin = await createUser('admin');
    const operator = await createUser('operator');
    const product = await getDb().product.create({
      data: {
        article: 'MUG-350',
        slug: 'mug',
        name: 'Термокружка 350 мл',
        description: '',
        price: 790,
        published: true,
        searchBlob: 'mug',
      },
    });
    const order = await getDb().order.create({
      data: {
        number: 'LT-0008',
        customerName: 'Анна',
        contact: 'anna@example.com',
        status: 'new',
        total: 790,
        items: { create: [{ productId: product.id, article: 'MUG-350', name: product.name, price: 790, quantity: 1, lineTotal: 790 }] },
      },
    });

    const denied = await callApi(createProduct, {
      cookie: sessionFor(operator.id),
      body: { article: 'NO-1', name: 'Чужой товар', description: '', price: 10, published: true, imageIds: [] },
    });
    expect(denied.status).toBe(403);

    const staff = await callApi(createStaff, {
      cookie: sessionFor(operator.id),
      body: { name: 'Новый', email: 'new@example.com', password: 'secret-pass' },
    });
    expect(staff.status).toBe(403);

    const changed = await callApi(setStatus, {
      cookie: sessionFor(operator.id),
      url: `http://localhost/api/admin/orders/${order.id}`,
      params: { id: String(order.id) },
      body: { status: 'done' },
    });
    expect(changed.status).toBe(200);
    const stored = await getDb().order.findUnique({ where: { id: order.id } });
    expect(stored?.status).toBe('done');
    expect(stored?.contact).toBe('anna@example.com');

    const adminStillWorks = await callApi(createProduct, {
      cookie: sessionFor(admin.id),
      body: { article: 'OK-1', name: 'Лампа', description: 'Свет', price: 500, published: false, imageIds: [] },
    });
    expect(adminStillWorks.status).toBe(200);
  });

  it('логин отвечает одинаково на чужую почту и неверный пароль', async () => {
    await createUser('admin', 'admin@example.com');
    const alias = await callApi(login, { body: { login: 'admin', password: 'secret-pass' } });
    expect(alias.status).toBe(200);
    const wrong = await callApi(login, { body: { email: 'admin', password: 'nope' } });
    expect(wrong.status).toBe(401);
    const missing = await callApi(login, { body: { email: 'nobody@example.com', password: 'nope' } });
    expect(missing.status).toBe(401);
    const ok = await callApi(login, { body: { email: 'admin@example.com', password: 'secret-pass' } });
    expect(ok.status).toBe(200);
  });
});
