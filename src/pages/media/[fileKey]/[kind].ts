import fs from 'node:fs';
import { hasCatalogPhoto, catalogPhotoUrl } from '../../../lib/catalog-photos';
import { thumbnailType } from '../../../lib/legacy-photos';
import { isSafeFileKey, variantPath } from '../../../lib/images';

/** Отдаёт готовую миниатюру или карточку. Имя файла — случайный ключ, не путь пользователя. */
export async function GET({ params, url }: { params: Record<string, string | undefined>; url: URL }) {
  const fileKey = params.fileKey ?? '';
  const kind = params.kind === 'thumb' || params.kind === 'full' ? params.kind : null;
  if (!kind || !isSafeFileKey(fileKey)) {
    return new Response('Не найдено', { status: 404 });
  }
  try {
    const article = url.searchParams.get('catalog') ?? '';
    const type = await thumbnailType(fileKey);
    if (type !== 'photo') {
      const replacement = type === 'artwork' && hasCatalogPhoto(article)
        ? catalogPhotoUrl(article, kind)
        : '/no-photo.svg';
      return new Response(null, { status: 302, headers: { location: replacement } });
    }
    const data = await fs.promises.readFile(variantPath(fileKey, kind));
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
