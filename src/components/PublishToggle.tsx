import { useState } from 'react';
import { toast } from './Toaster';

export default function PublishToggle({ id, initial }: { id: number; initial: boolean }) {
  const [published, setPublished] = useState(initial);
  const [pending, setPending] = useState(false);

  async function toggle() {
    setPending(true);
    const next = !published;
    try {
      const response = await fetch(`/api/admin/products/${id}/visibility`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ published: next }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast(data.error || 'Не удалось изменить видимость');
        return;
      }
      setPublished(next);
      toast(next ? 'Товар на витрине' : 'Товар скрыт');
    } catch {
      toast('Нет связи с сервером');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="actions">
      <span className={published ? 'badge badge-moss' : 'badge badge-hidden'}>{published ? 'На витрине' : 'Скрыт'}</span>
      <button className="btn btn-ghost btn-small" type="button" disabled={pending} onClick={() => void toggle()}>
        {published ? 'Скрыть' : 'Опубликовать'}
      </button>
    </div>
  );
}
