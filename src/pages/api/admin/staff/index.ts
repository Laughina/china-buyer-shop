import { getDb } from '../../../../lib/db';
import { requireUser } from '../../../../lib/guards';
import { api, json, readBody, readToken } from '../../../../lib/http';
import { createStaff } from '../../../../lib/staff';

export const POST = api(async ({ request, cookies }) => {
  await requireUser(getDb(), readToken(cookies), ['admin']);
  const result = await createStaff(await readBody(request));
  return json(result, result.error ? 400 : 200);
});
