import { Trash2 } from 'lucide-react';
import { removeFromCart, type CartItem } from '../lib/cart';

export default function RemoveCartItem({ item }: { item: CartItem }) {
  const label = `Удалить из корзины: ${item.name}`;
  return (
    <button className="icon-button remove-item" type="button" aria-label={label} title={label} onClick={() => removeFromCart(item.productId)}>
      <Trash2 size={18} aria-hidden="true" />
    </button>
  );
}
