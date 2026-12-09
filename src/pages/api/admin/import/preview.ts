import { getDb } from '../../../../lib/db';
import { previewImport } from '../../../../lib/excel';
import { requireUser } from '../../../../lib/guards';
import { api, asFile, json, readToken } from '../../../../lib/http';

export const POST = api(async ({ request, cookies }) => {
  await requireUser(getDb(), readToken(cookies), ['admin']);
  const form = await request.formData();
  const file = asFile(form.get('file'));
  if (!file || !file.name) return json({ error: 'Выберите файл .xlsx' }, 400);
  const name = file.name.toLowerCase();
  if (!name.endsWith('.xlsx')) return json({ error: 'Нужен файл Excel .xlsx' }, 400);
  try {
    const preview = await previewImport(getDb(), Buffer.from(await file.arrayBuffer()));
    return json(preview);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось прочитать файл';
    return json({ error: message }, 400);
  }
});
