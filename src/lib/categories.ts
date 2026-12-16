export const CATEGORIES = ['Электроника', 'Дом', 'Кухня', 'Аксессуары', 'Инструменты', 'Красота'] as const;

// Витринная подборка объединяет товары из нескольких основных категорий.
export const PC_ARTICLES = ['MOUSE-W', 'KEY-MINI', 'PAD-XL', 'HUB-4', 'SOUND-USB', 'MIC-USB', 'FLASH-32', 'ORG-CBL'];

export type Category = (typeof CATEGORIES)[number];

export function catalogQuery(category: string, search: string, page = 1): string {
  const params = new URLSearchParams();
  if (category) params.set('cat', category);
  if (search.trim()) params.set('q', search.trim());
  if (page > 1) params.set('page', String(page));
  return params.size ? `?${params}` : '';
}
