import { LogOut } from 'lucide-react';
import { go } from '../lib/go';

export default function LogoutButton() {
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', headers: { accept: 'application/json' } });
    await go('/');
  }

  return (
    <button className="btn btn-ghost btn-small" type="button" onClick={() => void logout()}>
      <LogOut size={16} aria-hidden="true" />
      Выйти
    </button>
  );
}
