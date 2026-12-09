import { useState } from 'react';
import { formatPrice } from '../lib/format';

type Row = {
  row: number;
  article: string;
  name: string;
  price: number | null;
  errors: string[];
  action: 'create' | 'update' | 'error';
};

type Preview = { rows: Row[]; valid: number; invalid: number };
type CommitResult = { created: number; updated: number; failed: { row: number; message: string }[] };

const ACTION: Record<Row['action'], string> = {
  create: 'Создать',
  update: 'Обновить',
  error: 'Ошибка',
};

export default function ImportPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<CommitResult | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function send(url: string) {
    if (!file) return;
    setPending(true);
    setError('');
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch(url, { method: 'POST', body });
      const data = (await response.json()) as Preview & CommitResult & { error?: string };
      if (!response.ok) {
        setError(data.error || 'Не удалось прочитать файл');
        return data;
      }
      return data;
    } catch {
      setError('Нет связи с сервером');
      return null;
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack">
      <div className="panel stack">
        <h1>Импорт из Excel</h1>
        <p className="muted">
          Шаблон: артикул, название, цена, описание и ссылки на фото. Сначала предпросмотр, запись — только по кнопке.
          Новый артикул создаёт товар, существующий обновляет цену и текст.
        </p>
        <a className="btn btn-ghost" href="/api/admin/import/template">
          Скачать шаблон
        </a>
        <label className="label">
          Файл .xlsx
          <input
            className="input"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setPreview(null);
              setResult(null);
              setError('');
            }}
          />
        </label>
        <button
          className="btn btn-primary"
          type="button"
          disabled={!file || pending}
          onClick={() => {
            void send('/api/admin/import/preview').then((data) => {
              if (data && 'rows' in data) setPreview(data);
            });
          }}
        >
          {pending ? 'Читаем…' : 'Показать предпросмотр'}
        </button>
        {error ? <div className="banner banner-bad">{error}</div> : null}
      </div>

      {preview ? (
        <div className="panel stack">
          <h2>
            Предпросмотр: {preview.valid} корректных, {preview.invalid} с ошибкой
          </h2>
          <div className="stack">
            {preview.rows.map((row) => (
              <article className="banner" key={row.row}>
                <div className="actions">
                  <strong>Строка {row.row}</strong>
                  <span className={row.action === 'error' ? 'badge badge-hidden' : 'badge badge-moss'}>{ACTION[row.action]}</span>
                </div>
                <div style={{ overflowWrap: 'anywhere' }}>
                  {row.article || '—'} · {row.name || 'без названия'}
                  {row.price != null ? ` · ${formatPrice(row.price)}` : ''}
                </div>
                {row.errors.length ? <div className="bad">{row.errors.join('; ')}</div> : null}
              </article>
            ))}
          </div>
          <button
            className="btn btn-primary"
            type="button"
            disabled={pending || preview.valid === 0}
            onClick={() => {
              void send('/api/admin/import/commit').then((data) => {
                if (data && 'created' in data) setResult(data);
              });
            }}
          >
            Импортировать корректные строки ({preview.valid})
          </button>
        </div>
      ) : null}

      {result ? (
        <div className="banner banner-ok stack">
          <strong>
            Создано: {result.created}. Обновлено: {result.updated}.
          </strong>
          {result.failed.length ? (
            <div>
              {result.failed.map((item) => (
                <div key={`${item.row}-${item.message}`}>
                  Строка {item.row}: {item.message}
                </div>
              ))}
            </div>
          ) : (
            <div>Ошибок при записи нет.</div>
          )}
          <a href="/admin/products">Открыть товары</a>
        </div>
      ) : null}
    </div>
  );
}
