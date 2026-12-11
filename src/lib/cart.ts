import { catalogMediaUrl } from './catalog-photos';

export type CartItem = {
  productId: number;
  article: string;
  name: string;
  price: number;
  quantity: number;
  image: string | null;
};

const KEY = 'lotus-cart';

function validItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as CartItem;
  return (
    Number.isInteger(item.productId) &&
    typeof item.article === 'string' &&
    typeof item.name === 'string' &&
    Number.isInteger(item.price) &&
    item.price >= 0 &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= 99 &&
    (item.image === null || typeof item.image === 'string')
  );
}

export function readCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(validItem).slice(0, 30).map((item) => {
      const mediaPath = item.image?.split('?')[0];
      if (mediaPath && /^\/media\/[a-f0-9]{32}\/thumb$/.test(mediaPath)) {
        return { ...item, image: catalogMediaUrl(mediaPath, item.article) };
      }
      return item;
    });
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]): void {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('lotus-cart'));
}

export function addToCart(item: CartItem): void {
  const cart = readCart();
  const index = cart.findIndex((line) => line.productId === item.productId);
  if (index >= 0) {
    const current = cart[index];
    if (!current) return;
    cart[index] = { ...item, quantity: Math.min(99, current.quantity + item.quantity) };
  } else {
    cart.push({ ...item, quantity: Math.min(99, item.quantity) });
  }
  writeCart(cart);
}

export function setQuantity(productId: number, quantity: number): void {
  const cart = readCart()
    .map((item) => (item.productId === productId ? { ...item, quantity } : item))
    .filter((item) => item.quantity > 0);
  writeCart(cart);
}

export function removeFromCart(productId: number): void {
  writeCart(readCart().filter((item) => item.productId !== productId));
}

export function clearCart(): void {
  writeCart([]);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
