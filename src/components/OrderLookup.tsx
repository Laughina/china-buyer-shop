import DeliverySummary from './DeliverySummary';
import { useState } from 'react';
import { formatDate, formatPrice, statusLabel } from '../lib/format';

type PublicOrder = {
  number: string;
  status: string;
  total: number;
  createdAt: string;
  customerName: string;
  deliveryMethod:string|null;
  officeAddress:string|null;
  deliveryFee:number;
  priorityFee:number;
  items: Array<{ name: string; quantity: number; price: number; lineTotal: number }>;
};

export default function OrderLookup({ initialNumber = '' }: { initialNumber?: string }) {
  const [number, setNumber] = useState(initialNumber);
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const response = await fetch(`/api/orders/lookup?number=${encodeURIComponent(number.trim())}`, {
        headers: { accept: 'application/json' },
      });
      const data = (await response.json()) as { error?: string; order?: PublicOrder };
      if (!response.ok || !data.order) {
        setOrder(null);
        setError(data.error || 'Заказ не найден');
        return;
      }
      setOrder(data.order);
      const url = new URL(window.location.href);
      url.searchParams.set('number', data.order.number);
      window.history.replaceState({}, '', url);
    } catch {
      setError('Нет связи с сервером');
    } finally {
      setPending(false);
    }
  }

  const badge =
    order?.status === 'new' ? 'badge badge-amber' : order?.status === 'progress' ? 'badge badge-sea' : 'badge badge-moss';

  return (
    <div className="stack">
      <form className="search" onSubmit={(event) => void submit(event)}>
        <label className="label" style={{ flex: '1 1 12rem' }}>
          Номер заказа
          <input className="input" value={number} placeholder="LT-K7M2Q9PX" autoComplete="off" onChange={(event) => setNumber(event.target.value)} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? 'Ищем…' : 'Проверить'}
        </button>
      </form>
      {error ? <div className="banner banner-bad">{error}</div> : null}
      {order ? (
        <article className="panel stack">
          <div className="actions">
            <h2 style={{ margin: 0 }}>Заказ {order.number}</h2>
            <span className={badge}>{statusLabel(order.status)}</span>
          </div>
          <p className="muted">
            {formatDate(order.createdAt)} · {order.customerName}
          </p>
        <DeliverySummary order={order} />
          {order.items.map((item) => (
            <div key={`${item.name}-${item.price}`}>
              <strong>{item.name}</strong>
              <div className="muted">
                {item.quantity} × {formatPrice(item.price)} = {formatPrice(item.lineTotal)}
              </div>
            </div>
          ))}
          <div className="total-row">
            <span>Итого</span>
            <span>{formatPrice(order.total)}</span>
          </div>
          <p className="muted">Сумма зафиксирована на момент покупки. Контакт виден только в кабинете.</p>
        </article>
      ) : null}
    </div>
  );
}
