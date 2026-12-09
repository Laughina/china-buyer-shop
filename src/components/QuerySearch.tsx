import { Search } from 'lucide-react';
import { useState } from 'react';
import { go } from '../lib/go';

export default function QuerySearch({
  action,
  query,
  placeholder,
  label,
  hidden,
}: {
  action: string;
  query: string;
  placeholder: string;
  label: string;
  hidden?: Record<string, string>;
}) {
  const [value, setValue] = useState(query);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, item] of Object.entries(hidden ?? {})) {
      if (item) params.set(key, item);
    }
    if (value.trim()) params.set('q', value.trim());
    const search = params.toString();
    void go(search ? `${action}?${search}` : action);
  }

  return (
    <form className="search" onSubmit={submit}>
      <label className="label search-label">
        {label}
        <span className="search-field">
          <Search size={18} aria-hidden="true" />
          <input className="input" type="search" value={value} placeholder={placeholder} onChange={(event) => setValue(event.target.value)} />
        </span>
      </label>
      <button className="btn btn-primary" type="submit">
        Найти
      </button>
    </form>
  );
}
