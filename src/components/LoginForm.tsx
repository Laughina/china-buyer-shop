import { useState } from 'react';
import { go } from '../lib/go';

export default function LoginForm({ next }: { next: string }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ login, password, next }),
      });
      const data = (await response.json()) as { error?: string; next?: string };
      if (!response.ok) {
        setError(data.error || 'Неверный логин или пароль');
        return;
      }
      await go(data.next || '/admin');
    } catch {
      setError('Нет связи с сервером');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="panel form-grid auth-card" onSubmit={(event) => void submit(event)}>
      <p className="eyebrow">Кабинет</p>
      <h1>Вход для сотрудников</h1>
      <p className="muted">Покупателям учётная запись не нужна — заказ оформляется с витрины.</p>
      {error ? <div className="banner banner-bad">{error}</div> : null}
      <label className="label">
        Логин или почта
        <input className="input" type="text" name="login" autoCapitalize="none" autoComplete="username" value={login} onChange={(event) => setLogin(event.target.value)} required />
      </label>
      <label className="label">
        Пароль
        <input className="input" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
      </label>
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? 'Входим…' : 'Войти'}
      </button>
    </form>
  );
}
