import { getDb } from '../../../lib/db';
import { requireUser } from '../../../lib/guards';
import { api, asFile, json, readToken } from '../../../lib/http';
import { ImageError, newFileKey, processUpload, publicVariant, removeImageFiles, saveVariants } from '../../../lib/images';
import { MAX_IMAGE_BYTES } from '../../../lib/constants';

export const POST = api(async ({ request, cookies }) => {
  const user = await requireUser(getDb(), readToken(cookies), ['admin']);
  const form = await request.formData();
  const file = asFile(form.get('file'));
  if (!file || !file.name) return json({ error: 'Файл не передан' }, 400);
  if (file.size > MAX_IMAGE_BYTES) return json({ error: 'Файл больше 5 МБ' }, 400);

  const fileKey = newFileKey();
  try {
    const processed = await processUpload(Buffer.from(await file.arrayBuffer()));
    await saveVariants(fileKey, processed);
    const image = await getDb().productImage.create({
      data: { fileKey, uploadedBy: user.id, isCover: false, sortOrder: 0 },
    });
    return json({
      id: image.id,
      thumbUrl: publicVariant(fileKey, 'thumb'),
      fullUrl: publicVariant(fileKey, 'full'),
      isCover: false,
    });
  } catch (error) {
    removeImageFiles(fileKey);
    if (error instanceof ImageError) return json({ error: error.message }, 400);
    throw error;
  }
});
