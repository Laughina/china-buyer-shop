import { beforeEach, expect, it } from 'vitest';
import { POST as create } from '../src/pages/api/admin/staff/index';
import { PATCH as change, POST as remove } from '../src/pages/api/admin/staff/[id]';
import { callApi, createUser, resetDb, sessionFor } from './helpers';

beforeEach(resetDb);

it('проверяет роль при каждом запросе и защищает владельца', async () => {
  const owner = await createUser('admin', 'admin@example.com');
  const cookie = sessionFor(owner.id);
  const body = { name: 'Лена', email: 'lena@example.com', password: 'pass-test', role: 'operator' };
  const response = await callApi(create, { cookie, body });
  const { user } = await response.json();
  expect(user.role).toBe('operator');
  expect(user.passwordHash).toBeUndefined();
  expect((await callApi(create, { cookie, body })).status).toBe(400);
  const params = { id: String(user.id) };
  const other = sessionFor(user.id);
  const promote = { params, method: 'PATCH', body: { role: 'admin' } };
  expect((await callApi(change, { ...promote, cookie: other })).status).toBe(403);
  expect((await callApi(change, { ...promote, cookie })).status).toBe(200);
  expect((await callApi(remove, { params, cookie })).status).toBe(400);
  const demote = { ...promote, body: { role: 'operator' } };
  expect((await callApi(change, { ...demote, cookie: other })).status).toBe(400);
  expect((await callApi(change, { ...demote, cookie: other, params: { id: String(owner.id) } })).status).toBe(400);
  expect((await callApi(change, { ...demote, cookie })).status).toBe(200);
  expect((await callApi(change, { ...promote, cookie: other })).status).toBe(403);
  expect((await callApi(remove, { params, cookie })).status).toBe(200);
  expect((await callApi(create, { cookie: other, body })).status).toBe(401);
});
