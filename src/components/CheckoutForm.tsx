import { useEffect, useState } from 'react';
import { cartTotal, clearCart, readCart, type CartItem } from '../lib/cart';
import { formatPrice } from '../lib/format';

type QuoteLine = {
  name: string;
  quantity: number;
  expectedPrice: number;
  price: number;
  lineTotal: number;
  changed: boolean;
};

type Quote = {
  lines: QuoteLine[];
  total: number;
  previousTotal: number;
};

export default function CheckoutForm() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [error, setError] = useState('');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<{ number: string; total: number } | null>(null);

  useEffect(() => {
    setItems(readCart());
  }, []);

  async function submit(confirmPriceChange: boolean) {
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name,
          contact,
          confirmPriceChange,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            expectedPrice: item.price,
          })),
        }),
      });
      const data = (await response.json()) as Quote & { error?: string; orderNumber?: string; needsConfirmation?: boolean };
      if (response.status === 409 && data.needsConfirmation) {
        setQuote(data);
        return;
      }
      if (!response.ok || !data.orderNumber) {
        setError(data.error || 'Не удалось оформить заказ');
        return;
      }
      clearCart();
      setDone({ number: data.orderNumber, total: data.total ?? quote?.total ?? cartTotal(items) });
      setItems([]);
    } catch {
      setError('Нет связи с сервером. Попробуйте ещё раз.');
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="panel stack success-panel">
        <p className="eyebrow">Заказ принят</p>
        <h1>Номер {done.number}</h1>
        <p className="price">{formatPrice(done.total)}</p>
        <p className="muted">Сохраните номер. По нему можно проверить статус без регистрации. Телефон и почта на этой странице не показываются.</p>
        <div className="actions">
          <a className="btn btn-primary" href={`/order/${encodeURIComponent(done.number)}`}>
            Открыть заказ
          </a>
          <a className="btn btn-ghost" href="/">
            В каталог
          </a>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="empty">
        <h1>Корзина пуста</h1>
        <a className="btn btn-primary" href="/">
          В каталог
        </a>
      </div>
    );
  }

  return (
    <div className="split">
      <form
        className="panel form-grid"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(false);
        }}
      >
        <ol className="steps">
          <li className="done">Корзина</li>
          <li className={quote ? 'done' : 'current'}>Контакты</li>
          <li className={quote ? 'current' : ''}>Подтверждение</li>
        </ol>
        <h1>Оформление</h1>
        <p className="muted">Без регистрации и без онлайн-оплаты. Байер свяжется по контакту.</p>
        <label className="label">
          Имя
          <input className="input" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="label">
          Телефон или почта
          <input
            className="input"
            name="contact"
            autoComplete="email"
            placeholder="buyer@example.com"
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            required
          />
        </label>
        {error ? <div className="banner banner-bad">{error}</div> : null}
        {quote ? (
          <div className="banner banner-warn stack">
            <strong>Цена изменилась. Подтвердите новую сумму.</strong>
            <p className="muted">Сервер взял актуальные цены из каталога. Пока вы не подтвердите, заказ не создаётся.</p>
            {quote.lines.map((line) => (
              <div key={line.name}>
                {line.name} × {line.quantity}
                {line.changed ? (
                  <>
                    {' '}
                    — было {formatPrice(line.expectedPrice)}, стало {formatPrice(line.price)}
                  </>
                ) : (
                  <> — {formatPrice(line.price)}</>
                )}
              </div>
            ))}
            <div>
              Было {formatPrice(quote.previousTotal)}, к подтверждению <strong>{formatPrice(quote.total)}</strong>
            </div>
            <button className="btn btn-primary" type="button" disabled={pending} onClick={() => void submit(true)}>
              {pending ? 'Отправляем…' : `Подтвердить ${formatPrice(quote.total)}`}
            </button>
          </div>
        ) : (
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? 'Проверяем цены…' : `Заказать на ${formatPrice(cartTotal(items))}`}
          </button>
        )}
      </form>
      <aside className="panel stack">
        <h2>{quote ? 'Сумма по каталогу' : 'Состав'}</h2>
        {quote
          ? quote.lines.map((line) => (
              <div key={`${line.name}-${line.price}`}>
                <strong>{line.name}</strong>
                <div className="muted">
                  {line.quantity} × {formatPrice(line.price)}
                  {line.changed ? ` вместо ${formatPrice(line.expectedPrice)}` : ''}
                </div>
              </div>
            ))
          : items.map((item) => (
              <div key={item.productId}>
                <strong>{item.name}</strong>
                <div className="muted">
                  {item.quantity} × {formatPrice(item.price)}
                </div>
              </div>
            ))}
        <div className="total-row">
          <span>{quote ? 'К подтверждению' : 'В корзине'}</span>
          <span>{formatPrice(quote ? quote.total : cartTotal(items))}</span>
        </div>
        <a href="/cart">Изменить корзину</a>
      </aside>
    </div>
  );
}
