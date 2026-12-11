const catalogArticles = new Set(['MOUSE-W', 'MUG-350', 'HUM-300', 'BRUSH-12', 'TOOL-24', 'EAR-MINI']);

export function hasCatalogPhoto(article: string) {
  return catalogArticles.has(article);
}

export function catalogPhotoUrl(article: string, kind: 'thumb' | 'full') {
  return `/catalog/${article.toLowerCase()}-${kind}.webp`;
}

export function catalogMediaUrl(url: string, article?: string) {
  return article ? `${url}?catalog=${encodeURIComponent(article)}&v=2` : url;
}
