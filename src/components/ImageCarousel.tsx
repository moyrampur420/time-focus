import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  images: string[];
  alt: string;
  intervalMs?: number;
  className?: string;
  emptyLabel?: string;
  showNav?: boolean;
}

export function ImageCarousel({
  images,
  alt,
  intervalMs = 3000,
  className = '',
  emptyLabel = 'No reward image',
  showNav = true,
}: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [images.length]);

  useEffect(() => {
    if (images.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % images.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [images.length, intervalMs, index]);

  const prev = () => {
    setIndex((i) => (i - 1 + images.length) % images.length);
  };

  const next = () => {
    setIndex((i) => (i + 1) % images.length);
  };

  if (images.length === 0) {
    return <div className="reward-poster-empty">{emptyLabel}</div>;
  }

  return (
    <div className={`carousel-wrap ${className}`}>
      {showNav && images.length > 1 && (
        <div className="carousel-nav">
          <button
            type="button"
            className="carousel-arrow"
            onClick={prev}
            aria-label="Previous image"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>
          <span className="carousel-count">
            {index + 1} / {images.length}
          </span>
          <button
            type="button"
            className="carousel-arrow"
            onClick={next}
            aria-label="Next image"
          >
            <ChevronRight size={20} strokeWidth={2.5} />
          </button>
        </div>
      )}

      <div className="image-carousel">
        {images.map((src, i) => (
          <img
            key={`${i}-${src.slice(0, 24)}`}
            src={src}
            alt={`${alt} ${i + 1}`}
            className={`carousel-slide ${i === index ? 'active' : ''}`}
          />
        ))}
        {images.length > 1 && (
          <div className="carousel-dots">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`carousel-dot ${i === index ? 'active' : ''}`}
                aria-label={`Show image ${i + 1}`}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
