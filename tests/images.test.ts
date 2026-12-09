import sharp from 'sharp';
import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES } from '../src/lib/constants';
import { getDb } from '../src/lib/db';
import { processUpload, sniffImage } from '../src/lib/images';
import { POST as upload } from '../src/pages/api/admin/uploads';
import { callApi, createUser, resetDb, sessionFor } from './helpers';

describe('проверка фотографий', () => {
  beforeEach(resetDb);

  it('принимает настоящий PNG и отвергает текст с расширением jpg', async () => {
    const png = await sharp({
      create: { width: 24, height: 24, channels: 3, background: '#c0362c' },
    })
      .png()
      .toBuffer();
    expect(sniffImage(png)).toBe('png');
    const processed = await processUpload(png);
    expect(processed.thumb.length).toBeGreaterThan(50);
    expect(processed.full.subarray(0, 4).toString('ascii')).toBe('RIFF');

    const fake = Buffer.from('это не картинка, просто текст');
    expect(sniffImage(fake)).toBeNull();
    await expect(processUpload(fake)).rejects.toThrow(/не является изображением/);

    const admin = await createUser('admin');
    const bad = new FormData();
    bad.append('file', new File([fake], 'photo.jpg', { type: 'image/jpeg' }));
    const rejected = await callApi(upload, { cookie: sessionFor(admin.id), form: bad });
    expect(rejected.status).toBe(400);
    const body = (await rejected.json()) as { error: string };
    expect(body.error).toMatch(/не является изображением/);
    expect(await getDb().productImage.count()).toBe(0);

    const good = new FormData();
    good.append('file', new File([new Uint8Array(png)], 'mug.png', { type: 'image/png' }));
    const accepted = await callApi(upload, { cookie: sessionFor(admin.id), form: good });
    expect(accepted.status).toBe(200);
    expect(await getDb().productImage.count()).toBe(1);
  });

  it('ограничивает размер файла', async () => {
    const admin = await createUser('admin');
    const huge = new Uint8Array(MAX_IMAGE_BYTES + 1);
    const form = new FormData();
    form.append('file', new File([huge], 'big.png', { type: 'image/png' }));
    const response = await callApi(upload, { cookie: sessionFor(admin.id), form });
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: string };
    expect(body.error).toMatch(/5 МБ/);
  });
});
