import { Heart } from 'lucide-react';
import { useState } from 'react';
import { toast } from './Toaster';

export default function Favorite({ id, active, filtered }: { id: number; active: boolean; filtered?: boolean }) {
  const [saved, setSaved] = useState(active);
  function toggle() {
    const ids = new Set((document.cookie.split('; ').find(s => s.startsWith('lotus_saved='))?.split('=')[1] || '').split('.').filter(Boolean));
    const key = String(id);
    if (ids.has(key)) ids.delete(key);
    else if (ids.size >= 150) return toast('В избранном уже 150 товаров');
    else ids.add(key);
    document.cookie = 'lotus_saved=' + [...ids].join('.') + '; Path=/; Max-Age=31536000; SameSite=Lax';
    setSaved(ids.has(key));
    if (filtered && !ids.has(key)) location.reload();
    else toast(ids.has(key) ? 'Добавлено в избранное' : 'Удалено из избранного');
  }
  return <button className="save-item" type="button" onClick={toggle} aria-pressed={saved}
    aria-label={saved ? 'Убрать из избранного' : 'Добавить в избранное'}><Heart size={20} fill={saved ? 'currentColor' : 'none'} /></button>;
}
