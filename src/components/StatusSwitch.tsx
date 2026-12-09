import { useState } from 'react';
import { statusLabel } from '../lib/format';
import { toast } from './Toaster';

const STATUSES = [
  { id: 'new', label: 'Новый' },
  { id: 'progress', label: 'В работе' },
  { id: 'done', label: 'Выполнен' },
];

export default function StatusSwitch({ orderId, initial }: { orderId: number; initial: string }) {
  const [status, setStatus] = useState(initial);
  const [pending, setPending] = useState(false);

  async function change(next: string) {
    if (next === status || pending) return;
    setPending(true);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast(data.error || 'Не удалось сменить статус');
        return;
      }
      setStatus(next);
      toast(`Статус: ${statusLabel(next)}`);
    } catch {
      toast('Нет связи с сервером');
    } finally {
      setPending(false);
    }
  }

  const badge = status === 'new' ? 'badge badge-amber' : status === 'progress' ? 'badge badge-sea' : 'badge badge-moss';

  return (
    <div className="stack">
      <span className={badge}>{statusLabel(status)}</span>
    <div className="actions" aria-label="Статус заказа">
      {STATUSES.map((item) => (
        <button
          key={item.id}
          className={status === item.id ? 'btn btn-primary' : 'btn btn-ghost'}
          type="button"
          disabled={pending}
          onClick={() => void change(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
    </div>
  );
}
