import { useState } from 'react';
import { addToCart } from '../lib/cart';
import { formatPrice } from '../lib/format';

type Product = {
  id: number;
  article: string;
  name: string;
  price: number;
  image: string | null;
};

export default function AddToCart({ product, compact = false }: { product: Product; compact?: boolean }) {
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);

  function add() {
    addToCart({
      productId: product.id,
      article: product.article,
      name: product.name,
      price: product.price,
      quantity: compact ? 1 : qty,
      image: product.image,
    });
    setDone(true);
  }

  if (compact) {
    return (
      <button className="btn btn-primary btn-small" type="button" onClick={add}>
        В корзину
      </button>
    );
  }

  return (
    <div className="stack">
      <div className="qty-row">
        <div className="stepper">
          <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label="Меньше">
            −
          </button>
          <input
            aria-label="Количество"
            inputMode="numeric"
            value={qty}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isInteger(next)) setQty(Math.min(99, Math.max(1, next)));
            }}
          />
          <button type="button" onClick={() => setQty((value) => Math.min(99, value + 1))} aria-label="Больше">
            +
          </button>
        </div>
        <button className="btn btn-primary" type="button" onClick={add}>
          В корзину · {formatPrice(product.price * qty)}
        </button>
      </div>
      {done ? (
        <p className="muted">
          Добавлено. <a href="/cart">Перейти в корзину</a>
        </p>
      ) : (
        <p className="muted">Цена на этой странице — {formatPrice(product.price)}. Итог пересчитает сервер.</p>
      )}
    </div>
  );
}
