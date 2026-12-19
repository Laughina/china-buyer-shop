import { confirmAction } from '../lib/confirm';
import { useState, type FormEvent } from 'react';
import { Trash2, UserPlus } from 'lucide-react';

type Person = { id: number; name: string; email: string; role: string };
const endpoint = '/api/admin/staff';
const roles = <><option value="operator">Оператор</option><option value="admin">Администратор</option></>;
const field = 'w-full min-w-0 rounded-xl border border-line bg-white px-3 py-2.5 text-base font-normal text-ink';
const card = 'min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6';

export default function StaffPanel({ initial, currentId }: { initial: Person[]; currentId: number }) {
  const [people, setPeople] = useState(initial);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function save(path: string, method: string, body: object, success: string, apply: (data: { user: Person }) => void) {
    setPending(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(endpoint + path, {
        method, headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) return setError(data.error || 'Не удалось сохранить изменения');
      apply(data);
      setMessage(success);
    } catch {
      setError('Не удалось проверить результат. Обновите страницу.');
    } finally {
      setPending(false);
    }
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = Object.fromEntries(new FormData(form));
    void save('', 'POST', input, 'Сотрудник добавлен', ({ user }) => {
      setPeople(list => [...list, user]);
      form.reset();
    });
  }

  async function change(person: Person, role: string) {
    const title = role === 'admin' ? 'Администратор' : 'Оператор';
    if (!await confirmAction(`Назначить роль «${title}» сотруднику ${person.name}?`)) return;
    void save('/' + person.id, 'PATCH', { role }, 'Роль изменена', () => {
      setPeople(list => list.map(item => item.id === person.id ? { ...item, role } : item));
    });
  }

  async function remove(person: Person) {
    if (!await confirmAction(`Удалить сотрудника ${person.name} и закрыть доступ к кабинету?`)) return;
    void save('/' + person.id, 'POST', {}, 'Сотрудник удалён', () => {
      setPeople(list => list.filter(item => item.id !== person.id));
    });
  }

  return (
    <section className="grid min-w-0 gap-5 pt-3">
      <h1 className="font-display text-3xl font-semibold">Сотрудники</h1>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={card}>
          <h2 className="font-display text-xl font-semibold">Команда · {people.length}</h2>
          <p className="mt-2 mb-4 text-sm leading-relaxed text-muted">Оператор видит заказы и меняет их статусы. Администратор также управляет каталогом, импортом и сотрудниками.</p>
          {people.map(person => (
            <article key={person.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4 last:pb-0">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <strong>{person.name}{person.id === currentId && ' · Вы'}</strong>
                <div className="mt-1 text-sm text-muted">{person.email}</div>
              </div>
              {person.id === currentId || person.email === 'admin@example.com' ? (
                <span className="rounded-full bg-moss/10 px-3 py-2 text-sm text-moss">Администратор</span>
              ) : (
                <div className="flex max-w-full items-center gap-2">
                  <select className={field} disabled={pending} aria-label={'Роль сотрудника ' + person.name}
                    value={person.role} onChange={event => change(person, event.target.value)}>{roles}</select>
                  {person.role === 'operator' && (
                    <button className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-red-50 text-red-700 hover:bg-red-100"
                      type="button" disabled={pending} aria-label={'Удалить сотрудника ' + person.name} title="Удалить сотрудника"
                      onClick={() => remove(person)}><Trash2 size={18} /></button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
        <form className={card} onSubmit={create}>
          <h2 className="font-display text-xl font-semibold">Новый сотрудник</h2>
          <fieldset disabled={pending} className="mt-5 grid min-w-0 gap-4 text-sm font-medium">
            <label className="grid gap-1.5">Имя
              <input className={field} name="name" minLength={2} maxLength={80} required />
            </label>
            <label className="grid gap-1.5">Почта для входа
              <input className={field} name="email" type="email" maxLength={120} autoComplete="off" required />
            </label>
            <label className="grid gap-1.5">Пароль
              <input className={field} name="password" type="password" minLength={8} maxLength={72} placeholder="От 8 символов" autoComplete="new-password" required />
            </label>
            <label className="grid gap-1.5">Роль
              <select className={field} name="role" defaultValue="operator">{roles}</select>
            </label>
            <button type="submit" className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-white hover:brightness-90 disabled:opacity-60">
              <UserPlus size={18} /> Добавить сотрудника
            </button>
          </fieldset>
        </form>
      </div>
      {(error || message) && <div role={error ? 'alert' : 'status'} className={'sticky bottom-4 z-10 rounded-xl px-4 py-3 text-white shadow-lg ' + (error ? 'bg-red-800' : 'bg-moss')}>{error || message}</div>}
    </section>
  );
}
