import { useState } from 'react';
import { roleLabel } from '../lib/format';
import { toast } from './Toaster';

type Person = { id: number; name: string; email: string; role: string };

export default function StaffPanel({ initial }: { initial: Person[] }) {
  const [people, setPeople] = useState(initial);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = (await response.json()) as { error?: string; user?: Person };
      if (!response.ok || !data.user) {
        setError(data.error || 'Не удалось создать оператора');
        return;
      }
      setPeople((list) => [...list, data.user as Person]);
      setName('');
      setEmail('');
      setPassword('');
      toast('Оператор создан');
    } catch {
      setError('Нет связи с сервером');
    } finally {
      setPending(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Удалить оператора?')) return;
    const response = await fetch(`/api/admin/staff/${id}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: '{}',
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      toast(data.error || 'Не удалось удалить');
      return;
    }
    setPeople((list) => list.filter((person) => person.id !== id));
    toast('Оператор удалён');
  }

  return (
    <div className="split">
      <section className="stack">
        <h1>Сотрудники</h1>
        {people.map((person) => (
          <article className="panel" key={person.id}>
            <strong>{person.name}</strong>
            <div style={{ overflowWrap: 'anywhere' }}>{person.email}</div>
            <div className="actions" style={{ marginTop: '0.6rem' }}>
              <span className="badge">{roleLabel(person.role)}</span>
              {person.role === 'operator' ? (
                <button className="btn btn-danger btn-small" type="button" onClick={() => void remove(person.id)}>
                  Удалить
                </button>
              ) : null}
            </div>
          </article>
        ))}
      </section>
      <form className="panel form-grid" onSubmit={(event) => void create(event)}>
        <h2>Новый оператор</h2>
        <p className="muted">Видит заказы и меняет статусы. Каталог и цены закрыты на сервере.</p>
        {error ? <div className="banner banner-bad">{error}</div> : null}
        <label className="label">
          Имя
          <input className="input" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="label">
          Почта
          <input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label className="label">
          Пароль
          <input className="input" type="text" minLength={6} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? 'Создаём…' : 'Создать оператора'}
        </button>
      </form>
    </div>
  );
}
