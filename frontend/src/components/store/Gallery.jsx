import React, { useState } from 'react';
import { GALLERY } from '../../config/store';

const Gallery = () => {
  const [active, setActive] = useState(0);
  const current = GALLERY[active];

  return (
    <div>
      <div className="relative aspect-[6/5] w-full overflow-hidden sm:aspect-square rounded-3xl border border-[#E1D9CC] bg-white shadow-sm">
        <img
          key={current.id}
          src={current.src640}
          srcSet={`${current.src640} 640w, ${current.src960} 960w`}
          sizes="(min-width: 1024px) 540px, 100vw"
          alt={current.alt}
          width="960"
          height="960"
          decoding="async"
          fetchPriority={active === 0 ? 'high' : 'auto'}
          className="h-full w-full object-cover"
        />
      </div>

      <ul
        className="mt-3 grid gap-2 sm:gap-2.5"
        style={{ gridTemplateColumns: `repeat(${GALLERY.length}, minmax(0, 1fr))` }}
        aria-label="Fotos del producto"
      >
        {GALLERY.map((photo, i) => (
          <li key={photo.id}>
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Ver foto: ${photo.label}`}
              aria-pressed={i === active}
              className={`block w-full overflow-hidden rounded-xl border-2 bg-white transition-colors ${
                i === active ? 'border-[#0C3B45]' : 'border-transparent hover:border-[#88C9C4]'
              }`}
            >
              <img
                src={photo.src640.replace('-640', '-160')}
                alt=""
                width="160"
                height="160"
                decoding="async"
                className="aspect-square w-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Gallery;
