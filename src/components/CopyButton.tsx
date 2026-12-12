import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

export default function CopyButton({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return (
    <span className="copy-control">
      <button type="button" className="btn btn-ghost btn-small" onClick={copy}>
        {status === 'copied' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        <span aria-live="polite">{status === 'copied' ? 'Скопировано' : label}</span>
      </button>
      {status === 'manual' && <input className="input" aria-label="Текст для копирования" readOnly value={value}
        ref={(input) => { input?.focus(); input?.select(); }} />}
    </span>
  );
}
