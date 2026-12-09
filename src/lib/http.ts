import { SESSION_COOKIE } from './session';

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

export function redirect(location: string, status = 303): Response {
  return new Response(null, { status, headers: { location } });
}

export type CookieJar = {
  get(name: string): { value: string } | undefined;
  set(
    name: string,
    value: string,
    options?: {
      httpOnly?: boolean;
      sameSite?: 'lax' | 'strict' | 'none';
      path?: string;
      maxAge?: number;
    },
  ): void;
  delete(name: string, options?: { path?: string }): void;
};

export type ApiCtx = {
  request: Request;
  cookies: CookieJar;
  params: Record<string, string | undefined>;
  url: URL;
};

export function api(handler: (ctx: ApiCtx) => Promise<Response>) {
  return async (ctx: ApiCtx) => {
    try {
      return await handler(ctx);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: 'Внутренняя ошибка сервера' }, 500);
    }
  };
}

export function readToken(cookies: CookieJar): string | undefined {
  return cookies.get(SESSION_COOKIE)?.value;
}

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) {
    const data: unknown = await request.json();
    if (data && typeof data === 'object' && !Array.isArray(data)) return data as Record<string, unknown>;
    return {};
  }
  if (type.includes('application/x-www-form-urlencoded') || type.includes('multipart/form-data')) {
    const form = await request.formData();
    const out: Record<string, unknown> = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === 'string') out[key] = value;
    }
    return out;
  }
  return {};
}

export function asString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value == null) return '';
  return String(value);
}

export function wantsJson(request: Request): boolean {
  return (request.headers.get('content-type') || '').includes('application/json');
}

/** Файл из multipart. Не опираемся на instanceof: у адаптера бывает свой класс File. */
export function asFile(value: FormDataEntryValue | null): File | null {
  if (!value || typeof value === 'string') return null;
  if (typeof value.arrayBuffer !== 'function' || typeof value.size !== 'number') return null;
  return value;
}
