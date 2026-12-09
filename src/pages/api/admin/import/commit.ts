import { getDb } from '../../../../lib/db';
import { commitImport } from '../../../../lib/excel';
import { requireUser } from '../../../../lib/guards';
import { api, asFile, json, readToken } from '../../../../lib/http';

export const POST = api(async ({ request, cookies }) => {
  await requireUser(getDb(), readToken(cookies), ['admin']);
  const form = await request.formData();
  const file = asFile(form.get('file'));
  if (!file || !file.name) return json({ error: 'Выберите файл .xlsx' }, 400);
  if (!file.name.toLowerCase().endsWith('.xlsx')) return json({ error: 'Нужен файл Excel .xlsx' }, 400);
  try {
    const result = await commitImport(getDb(), Buffer.from(await file.arrayBuffer()));
    return json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось импортировать файл';
    return json({ error: message }, 400);
  }
});
