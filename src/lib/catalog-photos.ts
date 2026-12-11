/** Номер исходного изображения в демо-галерее, начиная с нуля. */
const slots = new Map([
  ['MOUSE-W', 0],
  ['MUG-350', 0],
  ['HUM-300', 0],
  ['BRUSH-12', 0],
  ['TOOL-24', 1],
  ['EAR-MINI', 0],
]);

export function catalogPhotoSlot(article: string) {
  return slots.get(article);
}

export function catalogPhotoUrl(article: string, kind: 'thumb' | 'full') {
  return `/catalog/${article.toLowerCase()}-${kind}.webp`;
}

export function catalogMediaUrl(url: string, article?: string) {
  return article && slots.has(article) ? `${url}?catalog=${encodeURIComponent(article)}` : url;
}
