import fs from 'node:fs';
import { drawProduct } from '../../../../prisma/artwork';
import { catalogPhotoSlot, catalogPhotoUrl } from '../../../lib/catalog-photos';
import { isSafeFileKey, processUpload, variantPath } from '../../../lib/images';

// Сверяем только с точной старой иллюстрацией. Загруженные байером фото имеют приоритет.
const legacySamples = new Map<string, ReturnType<typeof processUpload>>();
const legacyKinds: Record<string, string> = { 'EAR-MINI': 'buds', 'MUG-350': 'cup', 'HUM-300': 'bottle' };

async function matchesSeedArtwork(article: string, kind: 'thumb' | 'full', data: Buffer) {
  const index = catalogPhotoSlot(article);
  if (index === undefined) return false;
  let sample = legacySamples.get(article);
  if (!sample) {
    sample = drawProduct(article, legacyKinds[article] ?? 'box', index).then(processUpload);
    legacySamples.set(article, sample);
  }
  return data.equals((await sample)[kind]);
}

/** Отдаёт готовую миниатюру или карточку. Имя файла — случайный ключ, не путь пользователя. */
export async function GET({ params, url }: { params: Record<string, string | undefined>; url: URL }) {
  const fileKey = params.fileKey ?? '';
  const kind = params.kind === 'thumb' || params.kind === 'full' ? params.kind : null;
  if (!kind || !isSafeFileKey(fileKey)) {
    return new Response('Не найдено', { status: 404 });
  }
  try {
    const data = await fs.promises.readFile(variantPath(fileKey, kind));
    const article = url.searchParams.get('catalog');
    if (article && await matchesSeedArtwork(article, kind, data)) {
      return new Response(null, { status: 302, headers: { location: catalogPhotoUrl(article, kind) } });
    }
    return new Response(new Uint8Array(data), {
      headers: {
        'content-type': 'image/webp',
        'cache-control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Не найдено', { status: 404 });
  }
}
