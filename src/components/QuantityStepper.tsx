import { useState } from 'react';
import { MAX_QTY } from '../lib/constants';

export default function QuantityStepper({ value, label, onCommit, max = MAX_QTY }: {
  value: number;
  max?: number;
  label: string;
  onCommit: (quantity: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft !== null && /^\d+$/.test(draft)) {
      const quantity = Math.min(max, Math.max(1, Number(draft)));
      if (quantity !== value) onCommit(quantity);
    }
    setDraft(null);
  }

  return (
    <div className="stepper">
      <button type="button" aria-label="Меньше" disabled={value <= 1} onClick={() => onCommit(value - 1)}>−</button>
      <input
        aria-label={label}
        inputMode="numeric"
        value={draft ?? value}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
      <button type="button" aria-label="Больше" disabled={value >= max} onClick={() => onCommit(value + 1)}>+</button>
    </div>
  );
}
