import { getDb } from '../../../../lib/db';
import { buildTemplate } from '../../../../lib/excel';
import { requireUser } from '../../../../lib/guards';
import { api, readToken } from '../../../../lib/http';

export const GET = api(async ({ cookies }) => {
  await requireUser(getDb(), readToken(cookies), ['admin']);
  const file = await buildTemplate();
  return new Response(new Uint8Array(file), {
    headers: {
      'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'content-disposition': 'attachment; filename="lotus-products.xlsx"',
    },
  });
});
