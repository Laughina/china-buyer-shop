import { useSyncExternalStore } from 'react';
import { EMPTY_CART, readCart, subscribeCart } from '../lib/cart';

export function useCart() {
  return useSyncExternalStore(subscribeCart, readCart, () => EMPTY_CART);
}
