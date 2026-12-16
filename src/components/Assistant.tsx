import { MessageCircle, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../lib/format';
import type { Reply } from '../lib/assistant';
import '../styles/assistant.css';

export default function Assistant() {
  const panel = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [messages, setMessages] = useState<(Reply & { mine?: boolean })[]>([]);
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState('');

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, busy]);

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    const previous = messages.findLast(m => m.items)?.items?.map(p => p.id);
    setMessages(list => [...list.slice(-18), { text: question, mine: true }]);
    setBusy(true);
    setValue('');
    try {
      const result = await fetch('/api/assistant', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, previous }), signal: AbortSignal.timeout(18000),
      });
      if (result.status === 429) {
        setMessages(list => [...list, { text: 'Много вопросов подряд. Попробуйте через минуту.' }]);
        return;
      }
      if (!result.ok) throw new Error();
      const reply: Reply = await result.json();
      setMessages(list => [...list, reply]);
    } catch {
      setMessages(list => [...list, { text: 'Не удалось получить ответ. Проверьте соединение и попробуйте ещё раз.' }]);
      setValue(current => current || question);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button className="lotus-launch" aria-label="Открыть чат Лотоса" aria-haspopup="dialog"
      onClick={() => { panel.current?.showModal(); input.current?.focus(); }}>
      <MessageCircle size={27} aria-hidden="true" />
    </button>
    <dialog className="lotus-chat" ref={panel} aria-label="Помощник Лотоса"
      onClick={e => { if (e.target === panel.current) panel.current.close(); }}>
      <section>
        <header><MessageCircle size={22} />Помощник Лотоса
          <button aria-label="Закрыть чат" onClick={() => panel.current?.close()}><X size={21} /></button>
        </header>
        <div className="lotus-log" ref={log} role="log" aria-live="polite">
          <p>Здравствуйте! Помогу выбрать товар или разобраться с заказом. Что вас интересует?</p>
          {!messages.length && ['Товары до 1 000 ₽', 'Как оформить заказ?', 'Как узнать статус?'].map(q =>
            <button key={q} onClick={() => ask(q)}>{q}</button>)}
          {messages.map((m,i) => <div key={i} className={m.mine ? 'mine' : ''}>
            <p>{m.text}</p>
            {m.items?.map(p => <a key={p.id} href={'/product/' + encodeURIComponent(p.slug)} onClick={() => panel.current?.close()}>
              <strong>{p.name} · {formatPrice(p.price)}</strong>
              <small>{p.description}</small>
            </a>)}
            {m.link && <a href={m.link} onClick={() => panel.current?.close()}>{m.label} →</a>}
          </div>)}
          {busy && <p>Проверяю…</p>}
        </div>
        <footer>
          <small>Вопрос может обрабатываться DeepSeek. Не пишите личные данные.</small>
          <form onSubmit={e => { e.preventDefault(); ask(value); }}>
            <input ref={input} placeholder="Спросите о товаре…" aria-label="Ваш вопрос" maxLength={500}
              autoComplete="off" value={value} onChange={e => setValue(e.target.value)} />
            <button aria-label="Отправить" disabled={busy || !value.trim()}><Send size={19} /></button>
          </form>
        </footer>
      </section>
    </dialog>
  </>;
}
