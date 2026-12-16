import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { catalogArticle, catalogMediaUrl, catalogPhotoUrl } from './catalog-photos';
import sharp from 'sharp';
import { MAX_IMAGE_BYTES } from './constants';

export class ImageError extends Error {}

export function uploadDir(): string {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads');
}

export function newFileKey(): string {
  return randomBytes(16).toString('hex');
}

export function publicVariant(fileKey: string, kind: 'thumb' | 'full', article?: string): string {
  const builtIn = catalogArticle(fileKey);
  if (builtIn) return catalogPhotoUrl(builtIn, kind);
  return catalogMediaUrl(`/media/${fileKey}/${kind}`, article);
}

export function variantPath(fileKey: string, kind: 'thumb' | 'full'): string {
  return path.join(uploadDir(), `${fileKey}-${kind}.webp`);
}

/**
 * Сервер не верит расширению и заголовку браузера.
 * Сначала смотрит сигнатуру файла, потом просит sharp реально его декодировать.
 */
export function sniffImage(buffer: Buffer): 'jpeg' | 'png' | 'webp' | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export async function processUpload(buffer: Buffer): Promise<{ thumb: Buffer; full: Buffer }> {
  if (buffer.length > MAX_IMAGE_BYTES) throw new ImageError('Файл больше 5 МБ');
  if (buffer.length === 0) throw new ImageError('Файл пустой');
  if (!sniffImage(buffer)) {
    throw new ImageError('Файл не является изображением JPG, PNG или WebP');
  }

  try {
    const meta = await sharp(buffer, { limitInputPixels: 40_000_000, failOn: 'error' }).metadata();
    if (!meta.width || !meta.height) throw new ImageError('Не удалось прочитать изображение');
    if (meta.format !== 'jpeg' && meta.format !== 'png' && meta.format !== 'webp') {
      throw new ImageError('Допустимы только JPG, PNG и WebP');
    }
  } catch (error) {
    if (error instanceof ImageError) throw error;
    throw new ImageError('Не удалось прочитать изображение. Файл повреждён или это не картинка.');
  }

  // Каталог берёт квадратную миниатюру, карточка — уменьшенный оригинал.
  const thumb = await sharp(buffer)
    .rotate()
    .resize(480, 480, { fit: 'cover', position: 'centre' })
    .webp({ quality: 78 })
    .toBuffer();
  const full = await sharp(buffer)
    .rotate()
    .resize(1100, 1100, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 70 })
    .toBuffer();
  return { thumb, full };
}

export async function saveVariants(fileKey: string, files: { thumb: Buffer; full: Buffer }): Promise<void> {
  const dir = uploadDir();
  fs.mkdirSync(dir, { recursive: true });
  await fs.promises.writeFile(variantPath(fileKey, 'thumb'), files.thumb);
  await fs.promises.writeFile(variantPath(fileKey, 'full'), files.full);
}

export function removeImageFiles(fileKey: string): void {
  if (catalogArticle(fileKey)) return;
  for (const kind of ['thumb', 'full'] as const) {
    fs.rmSync(variantPath(fileKey, kind), { force: true });
  }
}

const SAFE_KEY = /^[a-f0-9]{32}$/;

export function isSafeFileKey(value: string): boolean {
  return SAFE_KEY.test(value);
}
