import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { catalogArticle, catalogFileKey, hasCatalogPhoto } from './catalog-photos';
import { variantPath } from './images';
import thumbnailHashes from './legacy-thumbnail-hashes.json';

// Шаблоны старого seed сохранялись с такими же случайными именами, как загрузки байера.
// Сверяем размер и SHA-256 миниатюры, чтобы отличить их от настоящих фотографий.
const fingerprints: Record<string, string[]> = thumbnailHashes;

export async function thumbnailType(fileKey: string) {
  if (catalogArticle(fileKey)) return 'photo';
  const path = variantPath(fileKey, 'thumb');
  try {
    const matches = fingerprints[(await stat(path)).size];
    if (matches) {
      const digest = createHash('sha256').update(await readFile(path)).digest('hex');
      if (matches.includes(digest)) return 'artwork';
    }
    return 'photo';
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 'missing';
    throw error;
  }
}

export async function visiblePhotos<T extends { fileKey: string }>(article: string, images: T[]) {
  const kinds = await Promise.all(images.map((image) => thumbnailType(image.fileKey)));
  const photos = images.filter((_, index) => kinds[index] === 'photo');
  // В старой базе одна запись ведёт на согласованное фото из публичного каталога.
  if (!photos.length && hasCatalogPhoto(article)) {
    const old = images[kinds.indexOf('artwork')];
    if (old) return [{ ...old, fileKey: catalogFileKey(article) }];
  }
  return photos;
}
