import { useState } from 'react';
import { cartTotal, readCart, removeOrderedItems, type CartItem } from '../lib/cart';
import { contactAction } from '../lib/contact';
import { formatPrice } from '../lib/format';
import { go } from '../lib/go';
import type { QuotedLine } from '../lib/orders';
import { useCart } from './useCart';

type Quote = {
  lines: QuotedLine[];
  total: number;
  previousTotal: number;
};

export default function CheckoutForm() {
  const items = useCart();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [contactTouched, setContactTouched] = useState(false);
  const [error, setError] = useState('');
  const [offered, setOffered] = useState<{ cart: CartItem[]; quote: Quote } | null>(null);
  const [pending, setPending] = useState(false);
  const quote = offered?.cart === items ? offered.quote : null;
  const contactError = contactTouched && !contactAction(contact);

  async function submit() {
    setContactTouched(true);
    if (pending || !contactAction(contact)) return;
    if (readCart() !== items) {
      setError('Корзина изменилась. Проверьте состав и сумму.');
      return;
    }
    const lines = quote
      ? quote.lines.map(({ productId, quantity, price }) => ({ productId, quantity, expectedPrice: price }))
      : items.map(({ productId, quantity, price }) => ({ productId, quantity, expectedPrice: price }));
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, contact, items: lines }),
      });
      const data = (await response.json()) as Quote & { error?: string; orderNumber?: string; needsConfirmation?: boolean };
      if (response.status === 409 && data.needsConfirmation) {
        setOffered({ cart: items, quote: data });
        return;
      }
      if (!response.ok || !data.orderNumber) {
        setError(data.error || 'Не удалось оформить заказ');
        return;
      }
      const receipt = `/order/${encodeURIComponent(data.orderNumber)}?created=1`;
      try {
        removeOrderedItems(items);
      } catch {
        // Номер уже выдан. Откроем заказ и при недоступном хранилище браузера.
      }
      await go(receipt, 'replace').catch(() => window.location.replace(receipt));
    } catch {
      setError('Нет связи с сервером. Попробуйте ещё раз.');
    } finally {
      setPending(false);
    }
  }

  if (pending && !items.length) return <p role="status">Открываем заказ…</p>;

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
          void submit();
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
          <input className="input" name="name" minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="label">
          Телефон или почта
          <input
            className="input"
            name="contact"
            maxLength={120}
            placeholder="+7 999 123-45-67 или name@example.com"
            aria-invalid={contactError || undefined}
            aria-describedby={contactError ? 'contact-error' : undefined}
            onBlur={() => setContactTouched(true)}
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            required
          />
          {contactError && <span className="field-error" id="contact-error">Введите телефон с кодом или почту в формате name@example.com.</span>}
        </label>
        {error ? <div className="banner banner-bad">{error}</div> : null}
        {quote ? (
          <div className="banner banner-warn stack">
            <strong>Цена изменилась. Подтвердите новую сумму.</strong>
            <p className="muted">Проверьте изменения перед оформлением.</p>
            {quote.lines.map((line) => (
              <div key={line.productId}>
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
            <button className="btn btn-primary" type="submit" disabled={pending}>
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
              <div key={line.productId}>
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
