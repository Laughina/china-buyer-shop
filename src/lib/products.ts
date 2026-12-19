import type { Prisma, PrismaClient } from '@prisma/client';
import { CATEGORIES, PC_ARTICLES } from './categories';
import { MAX_IMAGES_PER_PRODUCT, PRICE_MAX } from './constants';
import type { Db } from './db';
import { visiblePhotos } from './legacy-photos';
import { removeImageFiles } from './images';
import { normalizeSearch, searchNeedle, slugify } from './text';

type Writer = PrismaClient | Prisma.TransactionClient;

export type ProductInput = {
  article: string;
  name: string;
  description: string;
  category?: unknown;
  price: unknown;
  published: boolean;
  imageIds: number[];
  coverId: number | null;
};

export type ProductWriteResult =
  | { ok: true; product: { id: number; slug: string } }
  | { ok: false; error: string; fields?: Record<string, string> };

const ARTICLE = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,39}$/u;

export function parsePrice(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

function validateFields(input: { article: string; name: string; description: string; price: number }) {
  const errors: Record<string, string> = {};
  const article = input.article.trim();
  const name = input.name.trim().replace(/\s+/g, ' ');
  const description = input.description.trim();
  if (!ARTICLE.test(article)) {
    errors.article = 'Артикул: 1–40 символов, без пробелов';
  }
  if (name.length < 2 || name.length > 160) {
    errors.name = 'Название — от 2 до 160 символов';
  }
  if (description.length > 5000) {
    errors.description = 'Описание длиннее 5000 символов';
  }
  if (!Number.isInteger(input.price) || input.price < 1 || input.price > PRICE_MAX) {
    errors.price = 'Цена — целое число рублей, от 1';
  }
  return { errors, article, name, description, price: input.price };
}

export async function allocateSlug(db: Writer, name: string): Promise<string> {
  const base = slugify(name) || 'tovar';
  let slug = base;
  let n = 2;
  while (await db.product.findUnique({ where: { slug } })) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

async function assertImages(db: Writer, imageIds: number[], userId: number, productId?: number) {
  if (imageIds.length > MAX_IMAGES_PER_PRODUCT) {
    return { error: `К товару можно прикрепить не больше ${MAX_IMAGES_PER_PRODUCT} фотографий` };
  }
  const unique = [...new Set(imageIds)];
  if (unique.length !== imageIds.length) return { error: 'Фотография указана дважды' };
  if (!unique.length) return { error: null };
  const images = await db.productImage.findMany({ where: { id: { in: unique } } });
  if (images.length !== unique.length) return { error: 'Некоторые фотографии не найдены' };
  for (const image of images) {
    const onThisProduct = productId != null && image.productId === productId;
    const stagedByUser = image.productId == null && image.uploadedBy === userId;
    if (!onThisProduct && !stagedByUser) return { error: 'Нельзя прикрепить чужую фотографию' };
  }
  return { error: null };
}

/** Возвращает ключи файлов, которые можно стереть с диска после успешной транзакции. */
async function syncImages(db: Writer, productId: number, imageIds: number[], coverId: number | null) {
  const current = await db.productImage.findMany({ where: { productId } });
  const keep = new Set(imageIds);
  const removed = current.filter((image) => !keep.has(image.id));
  if (removed.length) {
    await db.productImage.deleteMany({ where: { id: { in: removed.map((image) => image.id) } } });
  }
  const cover = coverId != null && imageIds.includes(coverId) ? coverId : (imageIds[0] ?? null);
  for (let index = 0; index < imageIds.length; index += 1) {
    await db.productImage.update({
      where: { id: imageIds[index] },
      data: {
        productId,
        isCover: imageIds[index] === cover,
        sortOrder: index,
        uploadedBy: null,
      },
    });
  }
  return removed.map((image) => image.fileKey);
}

export async function saveProduct(db: Db, userId: number, input: ProductInput, productId?: number): Promise<ProductWriteResult> {
  const price = parsePrice(input.price);
  const validated = validateFields({
    article: input.article,
    name: input.name,
    description: input.description,
    price: price ?? Number.NaN,
  });
  const category = typeof input.category === 'string' ? input.category.trim() : undefined;
  if (input.category !== undefined && category !== '' && !CATEGORIES.some((name) => name === category)) {
    validated.errors.category = 'Выберите категорию из списка';
  }
  if (Object.keys(validated.errors).length) {
    return { ok: false, error: 'Проверьте поля формы', fields: validated.errors };
  }

  const owned = await assertImages(db, input.imageIds, userId, productId);
  if (owned.error) return { ok: false, error: owned.error };

  const clash = await db.product.findUnique({ where: { article: validated.article } });
  if (clash && clash.id !== productId) {
    return { ok: false, error: 'Товар с таким артикулом уже есть', fields: { article: 'Артикул уже занят' } };
  }

  const removedKeys: string[] = [];

  const saved = await db.$transaction(async (tx) => {
    const existing = productId === undefined ? null : await tx.product.findUnique({ where: { id: productId } });
    if (productId !== undefined && !existing) return null;
    const savedCategory = category ?? existing?.category ?? '';
    const data = {
      article: validated.article,
      name: validated.name,
      description: validated.description,
      category: savedCategory,
      price: validated.price,
      published: input.published,
      searchBlob: normalizeSearch(`${validated.article} ${validated.name} ${savedCategory}`),
    };
    const product = existing
      ? await tx.product.update({ where: { id: existing.id }, data })
      : await tx.product.create({ data: { ...data, slug: await allocateSlug(tx, validated.name) } });
    removedKeys.push(...(await syncImages(tx, product.id, input.imageIds, input.coverId)));
    return product;
  });

  if (!saved) return { ok: false, error: 'Товар не найден' };
  for (const fileKey of removedKeys) removeImageFiles(fileKey);
  return { ok: true, product: { id: saved.id, slug: saved.slug } };
}

export async function setPublished(db: Db, id: number, published: boolean) {
  const existing = await db.product.findUnique({ where: { id } });
  if (!existing) return { ok: false as const, error: 'Товар не найден' };
  const product = await db.product.update({ where: { id }, data: { published } });
  return { ok: true as const, product };
}

export async function deleteProduct(db: Db, id: number) {
  const images = await db.productImage.findMany({ where: { productId: id } });
  const existing = await db.product.findUnique({ where: { id } });
  if (!existing) return { ok: false as const, error: 'Товар не найден' };
  await db.product.delete({ where: { id } });
  for (const image of images) removeImageFiles(image.fileKey);
  return { ok: true as const };
}

const orderedImages = {
  images: { orderBy: [{ isCover: 'desc' as const }, { sortOrder: 'asc' as const }] },
};

async function withVisiblePhotos(product: Prisma.ProductGetPayload<{ include: typeof orderedImages }>) {
  const images = await visiblePhotos(product.article, product.images);
  return { ...product, images };
}

export async function listPublished(db: Db, opts: { favorites?: number[]; sort?: string; page: number; pageSize: number; q: string; category?: string }) {
  const page = opts.page > 0 ? opts.page : 1;
  const q = searchNeedle(opts.q);
  const pcSearch = /^(для )?(пк|pc|компьютер[а]?)$/.test(q);
  const category = (opts.category ?? '').trim();
  const where = {
    published: true,
    ...(opts.favorites ? { id: { in: opts.favorites } } : {}),
    ...(category && category !== 'Для ПК' ? { category } : {}),
    ...(category === 'Для ПК' || pcSearch ? { article: { in: PC_ARTICLES } } : {}),
    ...(q && !pcSearch ? { searchBlob: { contains: q } } : {}),
  };
  const total = await db.product.count({ where });
  const pages = Math.max(1, Math.ceil(total / opts.pageSize));
  const items = await db.product.findMany({
    where,
    orderBy: opts.sort === 'popular' ? [{ orderItems: { _count: 'desc' } }, { id: 'desc' }]
      : opts.sort === 'asc' || opts.sort === 'desc' ? [{ price: opts.sort }, { id: 'desc' }] : { id: 'desc' },
    skip: (page - 1) * opts.pageSize,
    take: opts.pageSize,
    include: orderedImages,
  });
  return { items: await Promise.all(items.map(withVisiblePhotos)), total, page, pages, q };
}

export async function listAdminProducts(
  db: Db,
  opts: { page: number; pageSize: number; q: string; filter: 'all' | 'published' | 'hidden' },
) {
  const page = opts.page > 0 ? opts.page : 1;
  const q = searchNeedle(opts.q);
  const where = {
    ...(opts.filter === 'published' ? { published: true } : {}),
    ...(opts.filter === 'hidden' ? { published: false } : {}),
    ...(q ? { searchBlob: { contains: q } } : {}),
  };
  const total = await db.product.count({ where });
  const pages = Math.max(1, Math.ceil(total / opts.pageSize));
  const items = await db.product.findMany({
    where,
    orderBy: { id: 'desc' },
    skip: (page - 1) * opts.pageSize,
    take: opts.pageSize,
    include: orderedImages,
  });
  return { items: await Promise.all(items.map(withVisiblePhotos)), total, page, pages, q };
}

export async function getPublicProduct(db: Db, slug: string) {
  const product = await db.product.findUnique({
    where: { slug },
    include: orderedImages,
  });
  if (!product?.published) return null;
  return withVisiblePhotos(product);
}

export async function getProductForStaff(db: Db, slug: string) {
  const product = await db.product.findUnique({ where: { slug }, include: orderedImages });
  return product ? withVisiblePhotos(product) : null;
}

/**
 * Покупатель и оператор видят только опубликованный товар.
 * Администратор может открыть скрытую карточку, чтобы проверить её до публикации.
 */
export async function resolveStorefrontProduct(
  db: Db,
  slug: string,
  user: { role: string } | null,
) {
  const published = await getPublicProduct(db, slug);
  if (published) return { product: published, hiddenPreview: false };
  if (user?.role === 'admin') {
    const draft = await getProductForStaff(db, slug);
    if (draft) return { product: draft, hiddenPreview: !draft.published };
  }
  return { product: null, hiddenPreview: false };
}

export async function getProductById(db: Db, id: number) {
  const product = await db.product.findUnique({
    where: { id },
    include: { images: { orderBy: { sortOrder: 'asc' } } },
  });
  return product ? withVisiblePhotos(product) : null;
}
