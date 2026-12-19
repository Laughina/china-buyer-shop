import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '../src/lib/db';
import { getOrderByNumber, placeOrder, toPublicOrder } from '../src/lib/orders';
import { POST as createOrder } from '../src/pages/api/orders';
import { callApi, resetDb, postDelivery } from './helpers';

async function mug(price = 790) {
  return getDb().product.create({
    data: {
      article: 'MUG-350',
      slug: 'termokruzhka-350-ml',
      name: 'Термокружка 350 мл',
      description: 'Двойные стенки',
      price,
      published: true,
      searchBlob: 'mug-350 термокружка 350 мл',
    },
  });
}

describe('сценарий защиты: цена и история заказа', () => {
  let delivery: Awaited<ReturnType<typeof postDelivery>>;
  beforeEach(async()=>{ await resetDb(); delivery=await postDelivery(); });

  it('две кружки по 790 дают 1580, после смены цены просит 1780 и не трогает старый заказ', async () => {
    const product = await mug();
    const db = getDb();

    const first = await placeOrder(db, {
      name: 'Анна', delivery,
      contact: 'buyer@example.com',
      items: [{ productId: product.id, quantity: 2, expectedPrice: 790 }],
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.total).toBe(1580);
    expect(first.orderNumber).toMatch(/^LT-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);

    await db.product.update({ where: { id: product.id }, data: { price: 890 } });

    const blocked = await placeOrder(db, {
      name: 'Анна', delivery,
      contact: 'buyer@example.com',
      items: [{ productId: product.id, quantity: 2, expectedPrice: 790 }],
    });
    expect(blocked.ok).toBe(false);
    if (blocked.ok || !('needsConfirmation' in blocked)) throw new Error('ждали подтверждение цены');
    expect(blocked.total).toBe(1780);
    expect(blocked.previousTotal).toBe(1580);
    expect(blocked.lines[0]?.price).toBe(890);
    expect(await db.order.count()).toBe(1);

    const second = await placeOrder(db, {
      name: 'Борис', delivery,
      contact: 'boris@example.com',
      items: [{ productId: product.id, quantity: 2, expectedPrice: blocked.lines[0]!.price }],
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.total).toBe(1780);
    expect(second.orderNumber).not.toBe(first.orderNumber);

    const old = await db.order.findUnique({ where: { number: first.orderNumber }, include: { items: true } });
    expect(old?.total).toBe(1580);
    expect(old?.items[0]?.price).toBe(790);
    expect(old?.items[0]?.lineTotal).toBe(1580);

    const fresh = await db.order.findUnique({ where: { number: second.orderNumber }, include: { items: true } });
    expect(fresh?.items[0]?.price).toBe(890);
    expect(fresh?.total).toBe(1780);
  });

  it('при повторной смене цены снова запрашивает согласие, даже если цена вернулась к исходной', async () => {
    const db = getDb();
    const product = await mug(890);
    const order = (expectedPrice: number) => callApi(createOrder, {
      body: {
        name: 'Анна', delivery,
        contact: '+7 (999) 123-45-67',
        confirmPriceChange: true,
        items: [{ productId: product.id, quantity: 2, expectedPrice }],
      },
    });

    const first = await order(790);
    expect(first.status).toBe(409);
    const quote = await first.json();
    expect(quote.lines[0].price).toBe(890);

    await db.product.update({ where: { id: product.id }, data: { price: 790 } });
    const second = await order(quote.lines[0].price);
    expect(second.status).toBe(409);
    const updated = await second.json();
    expect(updated.previousTotal).toBe(1780);
    expect(updated.total).toBe(1580);
    expect(await db.order.count()).toBe(0);

    const confirmed = await order(updated.lines[0].price);
    expect(confirmed.status).toBe(200);
    expect((await confirmed.json()).total).toBe(1580);
    expect(await db.order.count()).toBe(1);
  });

  it('просит исправить неверный контакт до создания заказа', async () => {
    const product = await mug();
    for (const contact of ['случайный текст', 'anna@', '12345', 'a@bad/domain.ru']) {
      const response = await callApi(createOrder, {
        body: { name: 'Анна', delivery, contact, items: [{ productId: product.id, quantity: 1, expectedPrice: 790 }] },
      });
      expect(response.status).toBe(400);
      expect((await response.json()).error).toMatch(/телефон|почт/);
    }
    expect(await getDb().order.count()).toBe(0);
  });

  it('отклоняет пустое имя, нулевое количество и скрытый товар', async () => {
    const product = await mug();
    const db = getDb();
    const noName = await placeOrder(db, {
      name: ' ',
      contact: 'buyer@example.com',
      items: [{ productId: product.id, quantity: 2, expectedPrice: 790 }],
    });
    expect(noName.ok).toBe(false);

    const badQty = await placeOrder(db, {
      name: 'Анна', delivery,
      contact: 'buyer@example.com',
      items: [{ productId: product.id, quantity: 0, expectedPrice: 790 }],
    });
    expect(badQty.ok).toBe(false);

    await db.product.update({ where: { id: product.id }, data: { published: false } });
    const hidden = await placeOrder(db, {
      name: 'Анна', delivery,
      contact: 'buyer@example.com',
      items: [{ productId: product.id, quantity: 1, expectedPrice: 790 }],
    });
    expect(hidden.ok).toBe(false);
    if (hidden.ok || !('error' in hidden)) throw new Error('ждали ошибку');
    expect(hidden.error).toMatch(/недоступ/);
    expect(await db.order.count()).toBe(0);
  });

  it('проводит тот же сценарий через HTTP и не отдаёт контакт по номеру', async () => {
    const product = await mug();
    const response = await callApi(createOrder, {
      body: {
        name: 'Анна', delivery,
        contact: 'buyer@example.com',
        items: [{ productId: product.id, quantity: 2, expectedPrice: 790 }],
      },
    });
    expect(response.status).toBe(200);
    const created = (await response.json()) as { orderNumber: string; total: number };
    expect(created.total).toBe(1580);

    await getDb().product.update({ where: { id: product.id }, data: { price: 890 } });
    const changed = await callApi(createOrder, {
      body: {
        name: 'Анна', delivery,
        contact: 'buyer@example.com',
        items: [{ productId: product.id, quantity: 2, expectedPrice: 790 }],
      },
    });
    expect(changed.status).toBe(409);
    const quote = (await changed.json()) as { total: number; needsConfirmation: boolean };
    expect(quote.needsConfirmation).toBe(true);
    expect(quote.total).toBe(1780);

    const stored = await getOrderByNumber(getDb(), created.orderNumber);
    expect(stored?.contact).toBe('buyer@example.com');
    const pub = toPublicOrder(stored!);
    expect(pub.total).toBe(1580);
    expect(JSON.stringify(pub)).not.toContain('buyer@example.com');
    expect(pub).not.toHaveProperty('contact');
  });
});
