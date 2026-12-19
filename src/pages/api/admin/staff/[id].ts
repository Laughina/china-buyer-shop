import { getDb } from '../../../../lib/db';
import { requireUser } from '../../../../lib/guards';
import { api, json, readBody, readToken } from '../../../../lib/http';
import { changeStaff } from '../../../../lib/staff';

export const PATCH = api(async ({ cookies, params, request }) => {
  const actor = await requireUser(getDb(), readToken(cookies), ['admin']);
  const input = await readBody(request);
  const result = await changeStaff(actor.id, Number(params.id), input.role);
  return json(result, result.error ? 400 : 200);
});

export const POST = api(async ({ params, cookies }) => {
  const actor = await requireUser(getDb(), readToken(cookies), ['admin']);
  const result = await changeStaff(actor.id, Number(params.id), undefined, true);
  return json(result, result.error ? 400 : 200);
});
