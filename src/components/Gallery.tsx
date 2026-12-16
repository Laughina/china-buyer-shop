import { useState } from 'react';

type Photo = { thumbUrl: string; fullUrl: string; example?: boolean };

export default function Gallery({ images, alt }: { images: Photo[]; alt: string }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];
  if (!current) {
    return <img className="gallery-main" src="/no-photo.svg" alt="Нет фотографии" width="480" height="480" />;
  }

  return (
    <div>
      <img className="gallery-main" src={current.fullUrl} alt={current.example ? `Пример использования — ${alt}` : alt} width="1400" height="1400" fetchPriority="high" decoding="async" />
      {images.length > 1 ? (
        <div className="thumbs">
          {images.map((image, index) => (
            <button
              key={image.fullUrl}
              type="button"
              aria-label={image.example ? 'Пример использования' : `Фото ${index + 1}`}
              aria-current={index === active}
              onClick={() => setActive(index)}
            >
              <img src={image.thumbUrl} alt="" width="480" height="480" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      ) : null}
      {current.example && <p className="muted" role="status">Пример использования. Модель и цвет могут отличаться.</p>}
    </div>
  );
}
