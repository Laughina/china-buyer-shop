import { useEffect, useState } from 'react';
import { cartCount, readCart } from '../lib/cart';

/** Счётчик корзины живёт в браузере: сервер корзину гостя не хранит. */
export default function CartLink() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(cartCount(readCart()));
    sync();
    window.addEventListener('lotus-cart', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('lotus-cart', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <a href="/cart">
      Корзина
      {count > 0 ? <span className="badge-count">{count}</span> : null}
    </a>
  );
}
