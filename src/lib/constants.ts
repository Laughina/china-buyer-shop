/** Сколько карточек каталог отдаёт за один запрос к базе. */
export const CATALOG_PAGE_SIZE = 8;

/** Порция списка заказов и товаров в кабинете. */
export const ADMIN_PAGE_SIZE = 8;

/** Лимит одного файла фото, байты. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const MAX_IMAGES_PER_PRODUCT = 8;

export const MAX_QTY = 99;

export const PRICE_MAX = 10_000_000;

export const ORDER_STATUSES = ['new', 'progress', 'done'] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
