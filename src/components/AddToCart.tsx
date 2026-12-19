import { useState } from 'react';
import { addToCart, setQuantity } from '../lib/cart';
import { MAX_QTY } from '../lib/constants';
import { formatPrice } from '../lib/format';
import QuantityStepper from './QuantityStepper';
import { useCart } from './useCart';

type Product = {
  id: number;
  article: string;
  name: string;
  price: number;
  stock?: number | null;
  image: string | null;
};

export default function AddToCart({ product, compact = false }: { product: Product; compact?: boolean }) {
  const [qty, setQty] = useState(1);
  const items = useCart();
  const inCart = items.find((item) => item.productId === product.id)?.quantity ?? 0;

  const limit = Math.min(product.stock ?? MAX_QTY, MAX_QTY);
  if (!limit) return null;
  function add() {
    if (!compact) setQty(1);
    addToCart({
      productId: product.id,
      article: product.article,
      name: product.name,
      price: product.price,
      quantity: compact ? 1 : qty,
      image: product.image,
    });
  }

  if (compact) {
    return inCart > 0 ? (
      <div className="card-quantity">
        <button type="button" aria-label={`Уменьшить количество: ${product.name}`} onClick={() => setQuantity(product.id, inCart - 1)}>−</button>
        <span aria-live="polite">В корзине · {inCart}</span>
        <button type="button" aria-label={`Добавить ещё: ${product.name}`} disabled={inCart >= limit} onClick={add}>+</button>
      </div>
    ) : (
      <button className="btn btn-primary btn-small" type="button" onClick={add}>В корзину</button>
    );
  }

  return (
    <div className="stack">
      <div className="qty-row">
        <QuantityStepper label="Количество" max={Math.max(1,limit-inCart)} value={qty} onCommit={setQty} />
        <button className="btn btn-primary" disabled={inCart + qty > limit} type="button" onClick={add}>
          В корзину · {formatPrice(product.price * qty)}
        </button>
      </div>
      {inCart > 0 && <p className="muted" aria-live="polite">В корзине · {inCart}. <a href="/cart">Перейти в корзину</a></p>}
    </div>
  );
}
