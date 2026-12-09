import { ShoppingBag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cartCount, cartTotal, readCart, removeFromCart, type CartItem } from '../lib/cart';
import { formatPrice } from '../lib/format';

export default function CartLink() {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const sync = () => {
      const next = readCart();
      setItems(next);
      setCount(cartCount(next));
    };
    sync();
    window.addEventListener('lotus-cart', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('lotus-cart', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <>
      <button className="cart-button" type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <ShoppingBag size={18} aria-hidden="true" />
        Корзина
        {count > 0 ? <span className="badge-count">{count}</span> : null}
      </button>
      {open ? (
        <div className="drawer-root" role="presentation" onClick={() => setOpen(false)}>
          <aside className="drawer" role="dialog" aria-label="Корзина" onClick={(event) => event.stopPropagation()}>
            <div className="drawer-head">
              <h2>Корзина</h2>
              <button className="icon-button" type="button" aria-label="Закрыть" onClick={() => setOpen(false)}>
                <X size={18} />
              </button>
            </div>
            {items.length === 0 ? (
              <p className="muted">Пока пусто. Выберите товар в каталоге.</p>
            ) : (
              <div className="stack">
                {items.map((item) => (
                  <div className="drawer-line" key={item.productId}>
                    {item.image ? <img src={item.image} alt="" width="72" height="72" /> : <div className="line-fallback" />}
                    <div>
                      <strong>{item.name}</strong>
                      <div className="muted">
                        {item.quantity} × {formatPrice(item.price)}
                      </div>
                      <button className="text-button" type="button" onClick={() => removeFromCart(item.productId)}>
                        Удалить
                      </button>
                    </div>
                  </div>
                ))}
                <div className="total-row">
                  <span>Сумма</span>
                  <span>{formatPrice(cartTotal(items))}</span>
                </div>
                <a className="btn btn-primary" href="/checkout" onClick={() => setOpen(false)}>
                  Оформить
                </a>
                <a className="btn btn-ghost" href="/cart" onClick={() => setOpen(false)}>
                  Открыть корзину
                </a>
              </div>
            )}
          </aside>
        </div>
      ) : null}
    </>
  );
}
