const catalogArticles = new Set([
  'MOUSE-W', 'MUG-350', 'HUM-300', 'BRUSH-12', 'TOOL-24', 'EAR-MINI',
  'PB-20K', 'GAN-65', 'KEY-MINI', 'PAD-XL', 'HOLD-CAR', 'ORG-CBL',
  'BAG-20', 'SLEEVE-14', 'FAN-USB', 'LAMP-01', 'MOON-L', 'LED-5M',
  'SCALE-5', 'ICE-6', 'FOOD-3', 'BOTTLE-750', 'MASS-G', 'MIRROR-LED',
  'CLOCK-RED', 'HAIR-OVAL', 'METER-D', 'PRESS-STEEL', 'FLASH-32', 'HUB-4', 'MIC-USB', 'SOUND-USB',
]);
const examples = new Set(['PAD-XL', 'FAN-USB', 'MOON-L', 'SCALE-5', 'FOOD-3']);

// Встроенные фото не копируем в папку загрузок байера.
export function catalogFileKey(article: string) {
  return `catalog-${article}`;
}

export function catalogArticle(fileKey: string) {
  if (!fileKey.startsWith('catalog-')) return null;
  const article = fileKey.slice('catalog-'.length);
  return hasCatalogPhoto(article) ? article : null;
}

export function catalogExample(fileKey: string) {
  const article = catalogArticle(fileKey);
  if (!article || !examples.has(article)) return null;
  const stem = `/catalog/${article.toLowerCase()}-example`;
  return { thumbUrl: `${stem}-thumb.webp`, fullUrl: `${stem}-full.webp`, example: true };
}

export function hasCatalogPhoto(article: string) {
  return catalogArticles.has(article);
}

export function catalogPhotoUrl(article: string, kind: 'thumb' | 'full') {
  return `/catalog/${article.toLowerCase()}-${kind}.webp`;
}

export function catalogMediaUrl(url: string, article?: string) {
  return article ? `${url}?catalog=${encodeURIComponent(article)}&v=3` : url;
}
