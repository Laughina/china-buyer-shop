import { resolveDelivery } from './delivery';
import { randomBytes } from 'node:crypto';
import type { Order, OrderItem, Prisma } from '@prisma/client';
import { MAX_QTY, ORDER_STATUSES, PRICE_MAX, type OrderStatus } from './constants';
import { contactAction } from './contact';
import type { Db } from './db';

export type CartLineInput = {
  productId: number;
  quantity: number;
  expectedPrice: number;
};

export type QuotedLine = {
  productId: number;
  article: string;
  name: string;
  quantity: number;
  expectedPrice: number;
  price: number;
  lineTotal: number;
  changed: boolean;
};

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; total: number; id: number }
  | { ok: false; needsConfirmation: true; lines: QuotedLine[]; total: number; previousTotal: number }
  | { ok: false; error: string };

type MergedLine = { productId: number; quantity: number; expectedPrice: number };

const ORDER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Случайный номер вроде LT-K7M2Q9PX: по нему нельзя перебрать чужие заказы. */
export function makeOrderNumber(): string {
  const bytes = randomBytes(8);
  let body = '';
  for (let index = 0; index < 8; index += 1) {
    body += ORDER_ALPHABET[bytes[index]! % ORDER_ALPHABET.length];
  }
  return `LT-${body}`;
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

/**
 * Считает заказ по текущим ценам таблицы Product.
 * expectedPrice — последняя цена, которую покупатель подтвердил для этой позиции.
 * Любое расхождение возвращает новый расчёт без создания заказа.
 * В OrderItem.price пишется цена каталога, а не число из браузера.
 */
export async function placeOrder(
  db: Db,
  input: { delivery?: unknown; name: string; contact: string; items: CartLineInput[] },
): Promise<PlaceOrderResult> {
  const name = input.name.trim().replace(/\s+/g, ' ');
  const contact = input.contact.trim();
  if (name.length < 2 || name.length > 80) return { ok: false, error: 'Укажите имя (от 2 до 80 символов)' };
  if (!contactAction(contact)) return { ok: false, error: 'Укажите номер телефона или адрес электронной почты' };

  const merged = mergeLines(input.items);
  if (!merged.ok) return merged;

  return db.$transaction(async (tx) => {
    const current = await quote(tx, merged.lines);
    if (!current.ok) return current;
    const delivery = await resolveDelivery(tx,input.delivery);
    if ('error' in delivery) return {ok:false as const,error:delivery.error!};
    const total = current.total + delivery.deliveryFee + delivery.priorityFee;
    if (current.changed) {
      return {
        ok: false as const,
        needsConfirmation: true as const,
        lines: current.lines,
        total,
        previousTotal: current.previousTotal + delivery.deliveryFee + delivery.priorityFee,
      };
    }

    // SQLite сериализует записи в этой транзакции. NULL означает поставку под заказ.
    for (const line of current.lines) {
      await tx.product.updateMany({
        where: { id: line.productId, stock: { not: null } },
        data: { stock: { decrement: line.quantity } },
      });
    }
    const order = await tx.order.create({
      data: {
        number: makeOrderNumber(),
        customerName: name,
        contact,
        status: 'new',
        total,
        ...delivery,
        items: {
          create: current.lines.map((line) => ({
            productId: line.productId,
            article: line.article,
            name: line.name,
            price: line.price,
            quantity: line.quantity,
            lineTotal: line.lineTotal,
          })),
        },
      },
    });
    return { ok: true as const, orderNumber: order.number, total: order.total, id: order.id };
  });
}

function mergeLines(items: CartLineInput[]): { ok: true; lines: MergedLine[] } | { ok: false; error: string } {
  if (!Array.isArray(items) || items.length === 0) return { ok: false, error: 'Корзина пуста' };
  if (items.length > 30) return { ok: false, error: 'В одном заказе не больше 30 позиций' };
  const map = new Map<number, MergedLine>();
  for (const item of items) {
    if (!Number.isInteger(item.productId) || item.productId < 1) return { ok: false, error: 'Некорректный товар' };
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QTY) {
      return { ok: false, error: `Количество — целое число от 1 до ${MAX_QTY}` };
    }
    if (!Number.isInteger(item.expectedPrice) || item.expectedPrice < 0 || item.expectedPrice > PRICE_MAX) {
      return { ok: false, error: 'Некорректная цена в корзине' };
    }
    const prev = map.get(item.productId);
    if (!prev) {
      map.set(item.productId, { productId: item.productId, quantity: item.quantity, expectedPrice: item.expectedPrice });
      continue;
    }
    if (prev.expectedPrice !== item.expectedPrice) return { ok: false, error: 'У одного товара указаны разные цены' };
    const quantity = prev.quantity + item.quantity;
    if (quantity > MAX_QTY) return { ok: false, error: `Количество — целое число от 1 до ${MAX_QTY}` };
    prev.quantity = quantity;
  }
  return { ok: true, lines: [...map.values()] };
}

async function quote(
  db: Db | Prisma.TransactionClient,
  items: MergedLine[],
): Promise<{ ok: true; lines: QuotedLine[]; total: number; previousTotal: number; changed: boolean } | { ok: false; error: string }> {
  const ids = items.map((item) => item.productId);
  const products = await db.product.findMany({ where: { id: { in: ids } } });
  const byId = new Map(products.map((product) => [product.id, product]));
  const lines: QuotedLine[] = [];
  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product || !product.published) {
      return { ok: false, error: 'Один из товаров больше недоступен. Уберите его из корзины.' };
    }
    if (product.stock !== null && product.stock < item.quantity) {
      return { ok: false, error: `«${product.name}» — осталось ${product.stock} шт. Измените количество в корзине.` };
    }
    lines.push({
      productId: product.id,
      article: product.article,
      name: product.name,
      quantity: item.quantity,
      expectedPrice: item.expectedPrice,
      price: product.price,
      lineTotal: product.price * item.quantity,
      changed: product.price !== item.expectedPrice,
    });
  }
  const total = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const previousTotal = lines.reduce((sum, line) => sum + line.expectedPrice * line.quantity, 0);
  return { ok: true, lines, total, previousTotal, changed: lines.some((line) => line.changed) };
}

export async function listOrders(db: Db, opts: { page: number; pageSize: number; status?: string; q?: string }) {
  const page = opts.page > 0 ? opts.page : 1;
  const query = opts.q?.trim().toUpperCase();
  const where = {
    ...(opts.status && isOrderStatus(opts.status) ? { status: opts.status } : {}),
    ...(query ? { number: { contains: query } } : {}),
  };
  const total = await db.order.count({ where });
  const pages = Math.max(1, Math.ceil(total / opts.pageSize));
  const orders = await db.order.findMany({
    where,
    orderBy: { id: 'desc' },
    skip: (page - 1) * opts.pageSize,
    take: opts.pageSize,
    include: { items: { orderBy: { id: 'asc' } } },
  });
  return { orders, total, page, pages };
}

export function countNewOrders(db: Db) {
  return db.order.count({ where: { status: 'new' } });
}

export async function setOrderStatus(db: Db, id: number, status: string) {
  if (!isOrderStatus(status)) return { ok: false as const, error: 'Неизвестный статус' };
  const existing = await db.order.findUnique({ where: { id } });
  if (!existing) return { ok: false as const, error: 'Заказ не найден' };
  const order = await db.order.update({ where: { id }, data: { status } });
  return { ok: true as const, order };
}

export async function getOrderById(db: Db, id: number) {
  return db.order.findUnique({ where: { id }, include: { items: { orderBy: { id: 'asc' } } } });
}

export async function getOrderByNumber(db: Db, number: string) {
  const normalized = number.trim().toUpperCase();
  if (!/^LT-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/.test(normalized)) return null;
  return db.order.findUnique({ where: { number: normalized }, include: { items: { orderBy: { id: 'asc' } } } });
}

/** Публичная карточка заказа: без телефона и почты. Контакт виден только в кабинете. */
export function toPublicOrder(order: Order & { items: OrderItem[] }) {
  return {
    number: order.number,
    status: order.status,
    total: order.total,
    createdAt: order.createdAt,
    customerName: order.customerName,
    deliveryMethod: order.deliveryMethod,
    deliveryFee: order.deliveryFee,
    priorityFee: order.priorityFee,
    officeAddress: order.deliveryMethod === 'post' ? order.deliveryAddress : null,
    items: order.items.map((item) => ({
      name: item.name,
      article: item.article,
      price: item.price,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
  };
}
