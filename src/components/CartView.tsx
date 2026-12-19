import RemoveCartItem from './RemoveCartItem';
import QuantityStepper from './QuantityStepper';
import { useCart } from './useCart';
import { cartTotal, setQuantity } from '../lib/cart';
import { formatPrice } from '../lib/format';

export default function CartView() {
  const items = useCart();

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
            {item.image ? <img src={item.image} alt="" width="480" height="480" /> : <img className="line-fallback" src="/no-photo.svg" alt="Нет фото" width="72" height="72" />}
            <div style={{ minWidth: 0 }}>
              <strong style={{ overflowWrap: 'anywhere' }}>{item.name}</strong>
              <div className="sku">Артикул: {item.article}</div>
              <div>{formatPrice(item.price)} за шт.</div>
            </div>
            <div className="line-actions qty-row">
              <QuantityStepper
                label={`Количество: ${item.name}`}
                value={item.quantity}
                onCommit={(quantity) => setQuantity(item.productId, quantity)}
              />
              <RemoveCartItem item={item} />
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
