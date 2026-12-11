import RemoveCartItem from './RemoveCartItem';
import { ShoppingBag, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cartCount, cartTotal, readCart, type CartItem } from '../lib/cart';
import { formatPrice } from '../lib/format';

function focusable(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')];
}

function CartDrawer({ items, onClose }: { items: CartItem[]; onClose: () => void }) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    focusable(panel ?? document.body)[0]?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const nodes = focusable(panel);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="drawer-root" data-cart-drawer="true" onClick={onClose}>
      <aside
        ref={panelRef}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Корзина"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="drawer-head">
          <h2>Корзина</h2>
          <button className="icon-button" type="button" aria-label="Закрыть" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {items.length === 0 ? (
          <p className="muted">Пока пусто. Выберите товар в каталоге.</p>
        ) : (
          <div className="drawer-items">
            {items.map((item) => (
              <div className="drawer-line" key={item.productId}>
                {item.image ? <img src={item.image} alt="" width="72" height="72" /> : <img className="line-fallback" src="/no-photo.svg" alt="Нет фото" width="72" height="72" />}
                <div className="drawer-details">
                  <strong>{item.name}</strong>
                  <div className="muted">
                    {item.quantity} × {formatPrice(item.price)}
                  </div>
                </div>
                <RemoveCartItem item={item} />
              </div>
            ))}
            <div className="drawer-summary">
              <div className="total-row">
                <span>Итого</span>
                <span>{formatPrice(cartTotal(items))}</span>
              </div>
              <a className="btn btn-primary" href="/checkout" onClick={onClose}>
                Оформить заказ
              </a>
              <a className="drawer-cart-link" href="/cart" onClick={onClose}>
                Открыть корзину
              </a>
            </div>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}

export default function CartLink() {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Шапка sticky и с backdrop-filter, поэтому панель рисуется порталом в body,
    // а не внутри header: иначе position:fixed обрезается высотой шапки.
    const closeOnSwap = () => setOpen(false);
    document.addEventListener('astro:before-swap', closeOnSwap);
    const sync = () => {
      const next = readCart();
      setItems(next);
      setCount(cartCount(next));
    };
    sync();
    window.addEventListener('lotus-cart', sync);
    window.addEventListener('storage', sync);
    return () => {
      document.removeEventListener('astro:before-swap', closeOnSwap);
      window.removeEventListener('lotus-cart', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <>
      <button className="cart-button" type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
        <ShoppingBag size={18} aria-hidden="true" />
        Корзина
        {count > 0 ? <span className="badge-count">{count}</span> : null}
      </button>
      {mounted && open ? <CartDrawer items={items} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
