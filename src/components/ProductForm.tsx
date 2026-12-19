import { confirmAction } from '../lib/confirm';
import { useState } from 'react';
import { CATEGORIES } from '../lib/categories';
import { go } from '../lib/go';
import { toast } from './Toaster';

type ImageItem = { id: number; thumbUrl: string };

type UploadRow = {
  key: string;
  name: string;
  state: 'uploading' | 'done' | 'error';
  message?: string;
};

type Initial = {
  article: string;
  category: string;
  name: string;
  description: string;
  price: string;
  published: boolean;
  images: ImageItem[];
  coverId: number | null;
};

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Поля держатся в состоянии React. Если сервер отклонил цену или файл,
 * введённый текст и уже принятые фото не сбрасываются.
 * Каждый файл уходит отдельным запросом, поэтому у него свой статус.
 */
export default function ProductForm({
  mode,
  productId,
  initial,
}: {
  mode: 'create' | 'edit';
  productId?: number;
  initial: Initial;
}) {
  const [article, setArticle] = useState(initial.article);
  const [category, setCategory] = useState(initial.category);
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [price, setPrice] = useState(initial.price);
  const [published, setPublished] = useState(initial.published);
  const [images, setImages] = useState<ImageItem[]>(initial.images);
  const [coverId, setCoverId] = useState<number | null>(initial.coverId);
  const [rows, setRows] = useState<UploadRow[]>([]);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const uploading = rows.some((row) => row.state === 'uploading');

  async function uploadOne(file: File) {
    const key = `${file.name}-${file.size}-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`;
    setRows((prev) => [...prev, { key, name: file.name, state: 'uploading' }]);
    if (file.size > MAX_BYTES) {
      setRows((prev) => prev.map((row) => (row.key === key ? { ...row, state: 'error', message: 'Файл больше 5 МБ' } : row)));
      return;
    }
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch('/api/admin/uploads', { method: 'POST', body });
      const data = (await response.json()) as { error?: string; id?: number; thumbUrl?: string };
      if (!response.ok || !data.id || !data.thumbUrl) {
        setRows((prev) =>
          prev.map((row) => (row.key === key ? { ...row, state: 'error', message: data.error || 'Ошибка загрузки' } : row)),
        );
        return;
      }
      setRows((prev) => prev.map((row) => (row.key === key ? { ...row, state: 'done', message: 'Загружено' } : row)));
      setImages((prev) => [...prev, { id: data.id as number, thumbUrl: data.thumbUrl as string }]);
      setCoverId((current) => current ?? (data.id as number));
    } catch {
      setRows((prev) =>
        prev.map((row) => (row.key === key ? { ...row, state: 'error', message: 'Нет связи с сервером' } : row)),
      );
    }
  }

  function onFiles(list: FileList | null) {
    if (!list?.length) return;
    void Promise.all([...list].map((file) => uploadOne(file)));
  }

  function removeImage(id: number) {
    setImages((prev) => {
      const rest = prev.filter((image) => image.id !== id);
      setCoverId((current) => (current === id ? (rest[0]?.id ?? null) : current));
      return rest;
    });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setFields({});
    try {
      const response = await fetch(mode === 'create' ? '/api/admin/products' : `/api/admin/products/${productId}`, {
        method: mode === 'create' ? 'POST' : 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          article,
          category,
          name,
          description,
          price,
          published,
          imageIds: images.map((image) => image.id),
          coverId,
        }),
      });
      const data = (await response.json()) as { error?: string; fields?: Record<string, string>; product?: { id?: number } };
      if (!response.ok) {
        setError(data.error || 'Не удалось сохранить');
        setFields(data.fields ?? {});
        return;
      }
      toast('Карточка сохранена');
      const slug = (data as { product?: { id?: number } }).product?.id;
      if (mode === 'create' && slug) await go(`/admin/products/${slug}`);
      else await go('/admin/products');
    } catch {
      setError('Нет связи с сервером');
    } finally {
      setSaving(false);
    }
  }

  async function destroy() {
    if (!productId) return;
    if (!await confirmAction('Удалить товар? В старых заказах название и цена сохранятся.')) return;
    const response = await fetch(`/api/admin/products/${productId}`, { method: 'DELETE' });
    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setError(data.error || 'Не удалось удалить');
      return;
    }
    toast('Товар удалён');
    await go('/admin/products');
  }

  return (
    <form className="panel form-grid" onSubmit={(event) => void save(event)}>
      <h1>{mode === 'create' ? 'Новый товар' : 'Карточка товара'}</h1>
      <div className="two">
        <label className="label">
          Артикул
          <input className="input" value={article} onChange={(event) => setArticle(event.target.value)} required />
          {fields.article ? <span className="field-error">{fields.article}</span> : null}
        </label>
        <label className="label">
          Цена, ₽
          <input className="input" inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value)} required />
          {fields.price ? <span className="field-error">{fields.price}</span> : null}
        </label>
      </div>
      <label className="label">
        Название
        <input className="input" value={name} onChange={(event) => setName(event.target.value)} required />
        {fields.name ? <span className="field-error">{fields.name}</span> : null}
      </label>
      <label className="label">
        Категория
        <select className="input" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">Без категории</option>
          {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        {fields.category && <span className="field-error">{fields.category}</span>}
      </label>
      <label className="label">
        Описание
        <textarea className="textarea" value={description} onChange={(event) => setDescription(event.target.value)} />
        {fields.description ? <span className="field-error">{fields.description}</span> : null}
      </label>
      <label className="check">
        <input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} />
        <span>Опубликовать на витрине. Скрытый товар не виден покупателям и его нельзя заказать.</span>
      </label>

      <section className="stack">
        <h2>Фотографии</h2>
        <p className="muted">JPG, PNG или WebP, до 5 МБ. Можно выбрать несколько сразу. Обложка показывается в каталоге.</p>
        <div
          className="drop"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            onFiles(event.dataTransfer.files);
          }}
        >
          <strong>Перетащите фото сюда</strong>
          <p className="muted">или выберите файлы. JPG, PNG, WebP, до 5 МБ, можно несколько сразу.</p>
          <label className="btn btn-ghost">
            Выбрать файлы
            <input
              className="visually-hidden"
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              multiple
              onChange={(event) => {
                onFiles(event.target.files);
                event.target.value = '';
              }}
            />
          </label>
        </div>
        {rows.length ? (
          <div>
            {rows.map((row) => (
              <div className="upload-row" key={row.key}>
                <span style={{ overflowWrap: 'anywhere' }}>{row.name}</span>
                {row.state === 'uploading' ? <span>Загрузка…</span> : null}
                {row.state === 'done' ? <span className="ok">{row.message}</span> : null}
                {row.state === 'error' ? <span className="bad">{row.message}</span> : null}
              </div>
            ))}
          </div>
        ) : null}
        {images.length ? (
          <div className="photo-grid">
            {images.map((image) => (
              <div className="photo-tile" key={image.id}>
                <img src={image.thumbUrl} alt="" width="480" height="480" />
                {coverId === image.id ? <span className="badge badge-moss">Обложка</span> : <span className="badge">Фото</span>}
                {coverId === image.id ? null : (
                  <button className="btn btn-ghost btn-small" type="button" onClick={() => setCoverId(image.id)}>
                    Сделать обложкой
                  </button>
                )}
                <button className="btn btn-danger btn-small" type="button" onClick={() => removeImage(image.id)}>
                  Удалить
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">Пока нет фотографий. Товар можно сохранить и без них.</p>
        )}
      </section>

      {error ? <div className="banner banner-bad">{error}</div> : null}
      <div className="actions">
        <button className="btn btn-primary" type="submit" disabled={saving || uploading}>
          {saving ? 'Сохраняем…' : uploading ? 'Ждём фото…' : 'Сохранить'}
        </button>
        <a className="btn btn-ghost" href="/admin/products">
          К списку
        </a>
        {mode === 'edit' ? (
          <button className="btn btn-danger" type="button" onClick={() => void destroy()}>
            Удалить товар
          </button>
        ) : null}
      </div>
    </form>
  );
}
