const STATUS_LABEL: Record<string, string> = {
  new: 'Новый',
  progress: 'В работе',
  done: 'Выполнен',
};

export function formatPrice(value: number): string {
  const formatted = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(value);
  return `${formatted}\u00A0₽`;
}

export function formatDate(value: Date | string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function statusLabel(status: string): string {
  return STATUS_LABEL[status] ?? status;
}

const plurals = new Intl.PluralRules('ru');

export function productCountLabel(count: number): string {
  const form = plurals.select(count);
  return `${count} ${form === 'one' ? 'товар' : form === 'few' ? 'товара' : 'товаров'}`;
}

/** Склонение для фразы «N новый заказ». */
export function newOrdersPhrase(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} новый заказ`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} новых заказа`;
  return `${count} новых заказов`;
}

export function roleLabel(role: string): string {
  if (role === 'admin') return 'администратор';
  if (role === 'operator') return 'оператор';
  return role;
}

export function pageFromQuery(value: string | null | undefined): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 10_000) return 1;
  return n;
}
