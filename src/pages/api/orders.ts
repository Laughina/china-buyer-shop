import { getDb } from '../../lib/db';
import { api, asString, json, readBody } from '../../lib/http';
import { placeOrder, type CartLineInput } from '../../lib/orders';

export const POST = api(async ({ request }) => {
  const body = await readBody(request);
  const rawItems = Array.isArray(body.items) ? body.items : [];
  const items: CartLineInput[] = rawItems.map((item) => {
    if (!item || typeof item !== 'object') return { productId: 0, quantity: 0, expectedPrice: 0 };
    const row = item as Record<string, unknown>;
    return {
      productId: typeof row.productId === 'number' ? row.productId : Number(row.productId),
      quantity: typeof row.quantity === 'number' ? row.quantity : Number(row.quantity),
      expectedPrice: typeof row.expectedPrice === 'number' ? row.expectedPrice : Number(row.expectedPrice),
    };
  });

  const result = await placeOrder(getDb(), {
    name: asString(body.name),
    contact: asString(body.contact),
    confirmPriceChange: body.confirmPriceChange === true,
    items,
  });

  if (!result.ok && 'needsConfirmation' in result) return json(result, 409);
  if (!result.ok) return json(result, 400);
  return json(result);
});
