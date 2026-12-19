import { Check, Copy } from 'lucide-react';
import { useRef, useState } from 'react';

export default function ArticleCode({ article }: { article: string }) {
  const code = useRef<HTMLSpanElement>(null);
  const [message, setMessage] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(article);
    } catch {
      // На HTTP браузер может разрешать копирование только выделенного текста.
      const selection = window.getSelection();
      if (!selection || !code.current) return setMessage('Скопируйте артикул вручную');
      const range = document.createRange();
      range.selectNodeContents(code.current);
      selection.removeAllRanges();
      selection.addRange(range);
      try {
        if (!document.execCommand('copy')) throw new Error();
        selection.removeAllRanges();
      } catch {
        return setMessage('Выберите «Копировать»');
      }
    }
    setMessage('Скопировано');
  }

  return (
    <div className="sku sku-copy">
      <span>Артикул: <span ref={code}>{article}</span></span>
      <button type="button" aria-label="Скопировать артикул" title="Скопировать артикул" onClick={copy}>
        {message === 'Скопировано' ? <Check size={17} /> : <Copy size={17} />}
      </button>
      <span role="status">{message}</span>
    </div>
  );
}
