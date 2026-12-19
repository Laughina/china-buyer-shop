import { getDb } from '../src/lib/db';
import type { ApiCtx, CookieJar } from '../src/lib/http';
import { hashPassword } from '../src/lib/passwords';
import { SESSION_COOKIE, signSession } from '../src/lib/session';

export async function resetDb() {
  const db = getDb();
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.postOffice.deleteMany();
  await db.deliverySettings.deleteMany();
  await db.productImage.deleteMany();
  await db.product.deleteMany();
  await db.user.deleteMany();
  try {
    await db.$executeRawUnsafe('DELETE FROM sqlite_sequence');
  } catch {
    // База ещё без автоинкремента.
  }
}

export async function createUser(role: 'admin' | 'operator', email = `${role}@example.com`) {
  return getDb().user.create({
    data: {
      email,
      name: role === 'admin' ? 'Админ' : 'Оператор',
      role,
      passwordHash: hashPassword('secret-pass'),
    },
  });
}

export function sessionFor(userId: number) {
  return signSession(userId);
}

export function mockCookies(initial: Record<string, string> = {}): CookieJar & { jar: Record<string, string> } {
  const jar = { ...initial };
  return {
    jar,
    get(name: string) {
      return jar[name] ? { value: jar[name] } : undefined;
    },
    set(name: string, value: string) {
      jar[name] = value;
    },
    delete(name: string) {
      delete jar[name];
    },
  };
}

export function callApi(
  handler: (ctx: ApiCtx) => Promise<Response>,
  init: {
    method?: string;
    url?: string;
    body?: unknown;
    form?: FormData;
    cookie?: string;
    params?: Record<string, string | undefined>;
  } = {},
) {
  const headers = new Headers();
  let body: BodyInit | undefined;
  if (init.form) {
    body = init.form;
  } else if (init.body !== undefined) {
    headers.set('content-type', 'application/json');
    body = JSON.stringify(init.body);
  }
  const url = init.url ?? 'http://localhost/api';
  const request = new Request(url, { method: init.method ?? 'POST', headers, body });
  const cookies = mockCookies(init.cookie ? { [SESSION_COOKIE]: init.cookie } : {});
  return handler({
    request,
    cookies,
    params: init.params ?? {},
    url: new URL(url),
  });
}

export async function postDelivery() {
  const office=await getDb().postOffice.create({data:{code:'677000',address:'Якутск, тестовая 1',phone:'80000000000',hours:'9–18',lat:62,lng:129}});
  return {method:'post',id:office.id,revision:office.revision,expectedFee:0,expectedPriority:0};
}
