import { useEffect, useState } from 'react';
import { cartTotal, readCart, removeFromCart, setQuantity, type CartItem } from '../lib/cart';
import { formatPrice } from '../lib/format';

export default function CartView() {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(readCart());
    sync();
    window.addEventListener('lotus-cart', sync);
    return () => window.removeEventListener('lotus-cart', sync);
  }, []);

  if (!items.length) {
    return (
      <div className="empty">
        <h1>Корзина пуста</h1>
        <p className="muted">Выберите товар в каталоге — регистрация не нужна.</p>
        <a className="btn btn-primary" href="/">
          В каталог
        </a>
      </div>
    );
  }

  return (
    <div className="stack">
      <h1>Корзина</h1>
      <div className="line-list">
        {items.map((item) => (
          <article className="line" key={item.productId}>
            {item.image ? <img src={item.image} alt="" width="480" height="480" /> : <div className="line-fallback" />}
            <div style={{ minWidth: 0 }}>
              <strong style={{ overflowWrap: 'anywhere' }}>{item.name}</strong>
              <div className="article">{item.article}</div>
              <div>{formatPrice(item.price)} за шт.</div>
            </div>
            <div className="line-actions qty-row">
              <div className="stepper">
                <button type="button" aria-label="Меньше" onClick={() => setQuantity(item.productId, item.quantity - 1)}>
                  −
                </button>
                <input
                  aria-label={`Количество: ${item.name}`}
                  inputMode="numeric"
                  value={item.quantity}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (Number.isInteger(next)) setQuantity(item.productId, Math.min(99, Math.max(0, next)));
                  }}
                />
                <button type="button" aria-label="Больше" onClick={() => setQuantity(item.productId, Math.min(99, item.quantity + 1))}>
                  +
                </button>
              </div>
              <button className="btn btn-ghost btn-small" type="button" onClick={() => removeFromCart(item.productId)}>
                Удалить
              </button>
            </div>
          </article>
        ))}
      </div>
      <div className="panel">
        <div className="total-row">
          <span>Сумма в корзине</span>
          <span>{formatPrice(cartTotal(items))}</span>
        </div>
        <p className="muted">Это цены на момент, когда товар положили в корзину. Если байер успел их изменить, перед заказом нужно подтвердить новую сумму.</p>
        <a className="btn btn-primary" href="/checkout">
          Оформить заказ
        </a>
      </div>
    </div>
  );
}
