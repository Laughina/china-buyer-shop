import sharp from 'sharp';
import { expect, it } from 'vitest';
import { drawProduct } from '../prisma/artwork';
import { catalogExample, catalogFileKey } from '../src/lib/catalog-photos';
import { newFileKey, publicVariant, processUpload, removeImageFiles, saveVariants } from '../src/lib/images';
import { visiblePhotos } from '../src/lib/legacy-photos';

it('скрывает старые иллюстрации и сохраняет загруженные фотографии', async () => {
  const keys = [newFileKey(), newFileKey(), newFileKey()];
  try {
    for (const [index, key] of keys.slice(0, 2).entries()) {
      await saveVariants(key, await processUpload(await drawProduct('TOOL-24', 'box', index)));
    }
    const legacy = keys.slice(0, 2).map((fileKey) => ({ fileKey }));
    expect(await visiblePhotos('TOOL-24', legacy)).toHaveLength(1);
    expect(await visiblePhotos('FAN-USB', legacy)).toEqual([{ fileKey: 'catalog-FAN-USB' }]);
    expect(await visiblePhotos('PROJ-POCKET', legacy)).toEqual([]);

    const upload = { fileKey: keys[2]! };
    const png = await sharp({ create: { width: 100, height: 100, channels: 3, background: '#777' } }).png().toBuffer();
    await saveVariants(upload.fileKey, await processUpload(png));
    expect(await visiblePhotos('FAN-USB', [...legacy, upload])).toEqual([upload]);
    expect(await visiblePhotos('FAN-USB', [{ fileKey: newFileKey() }])).toEqual([]);
  } finally {
    keys.forEach(removeImageFiles);
  }
});

it('для обложек и дополнительных примеров есть обе версии WebP', async () => {
  const articles = ['PB-20K', 'GAN-65', 'KEY-MINI', 'PAD-XL', 'HOLD-CAR', 'ORG-CBL',
    'BAG-20', 'SLEEVE-14', 'FAN-USB', 'LAMP-01', 'MOON-L', 'LED-5M',
    'SCALE-5', 'ICE-6', 'FOOD-3', 'BOTTLE-750', 'MASS-G', 'MIRROR-LED'];
  let examples = 0;
  for (const article of articles) {
    const fileKey = catalogFileKey(article);
    expect(await visiblePhotos(article, [{ fileKey }])).toEqual([{ fileKey }]);
    const pairs = [[publicVariant(fileKey, 'thumb'), publicVariant(fileKey, 'full')]];
    const example = catalogExample(fileKey);
    if (example) {
      examples++;
      pairs.push([example.thumbUrl, example.fullUrl]);
    }
    for (const [thumb, full] of pairs) {
      expect(await sharp('public' + thumb).metadata()).toMatchObject({ format: 'webp', width: 480, height: 480 });
      expect(await sharp('public' + full).metadata()).toMatchObject({ format: 'webp', width: 1100, height: 1100 });
    }
  }
  expect(examples).toBe(5);
  expect(catalogExample(newFileKey())).toBeNull();
});
