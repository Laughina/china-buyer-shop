import { useEffect, useState } from 'react';

type ToastItem = { id: number; text: string };

const listeners = new Set<(items: ToastItem[]) => void>();
let items: ToastItem[] = [];

export function toast(text: string) {
  const id = Date.now() + Math.random();
  items = [...items, { id, text }];
  listeners.forEach((listener) => listener(items));
  window.setTimeout(() => {
    items = items.filter((item) => item.id !== id);
    listeners.forEach((listener) => listener(items));
  }, 3400);
}

export default function Toaster() {
  const [list, setList] = useState<ToastItem[]>([]);

  useEffect(() => {
    listeners.add(setList);
    setList(items);
    return () => {
      listeners.delete(setList);
    };
  }, []);

  return (
    <div className="toasts" aria-live="polite">
      {list.map((item) => (
        <div className="toast" key={item.id}>
          {item.text}
        </div>
      ))}
    </div>
  );
}
