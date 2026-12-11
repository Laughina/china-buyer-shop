import sharp from 'sharp';
import { expect, it } from 'vitest';
import { drawProduct } from '../prisma/artwork';
import { newFileKey, processUpload, removeImageFiles, saveVariants } from '../src/lib/images';
import { visiblePhotos } from '../src/lib/legacy-photos';

it('скрывает старые иллюстрации и сохраняет загруженные фотографии', async () => {
  const keys = [newFileKey(), newFileKey(), newFileKey()];
  try {
    for (const [index, key] of keys.slice(0, 2).entries()) {
      await saveVariants(key, await processUpload(await drawProduct('TOOL-24', 'box', index)));
    }
    const legacy = keys.slice(0, 2).map((fileKey) => ({ fileKey }));
    expect(await visiblePhotos('TOOL-24', legacy)).toHaveLength(1);
    expect(await visiblePhotos('FAN-USB', legacy)).toEqual([]);

    const upload = { fileKey: keys[2]! };
    const png = await sharp({ create: { width: 100, height: 100, channels: 3, background: '#777' } }).png().toBuffer();
    await saveVariants(upload.fileKey, await processUpload(png));
    expect(await visiblePhotos('FAN-USB', [...legacy, upload])).toEqual([upload]);
    expect(await visiblePhotos('FAN-USB', [{ fileKey: newFileKey() }])).toEqual([]);
  } finally {
    keys.forEach(removeImageFiles);
  }
});
