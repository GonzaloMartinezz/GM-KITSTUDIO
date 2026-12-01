import React, { useEffect, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import { GALLERY, VIDEO } from '../../config/store';
import { track } from '../../lib/analytics';

/**
 * Video en una ventana (<dialog> nativo: foco atrapado, Esc para cerrar, fondo
 * oscuro). El reproductor de YouTube recién se carga cuando el cliente toca "Ver
 * video", así no pesa en la primera pantalla.
 */
const VideoDialog = ({ open, onClose }) => {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-label={VIDEO.title}
      className="m-auto w-fit max-w-[94vw] overflow-visible rounded-2xl bg-transparent p-0 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar video"
            className="absolute -top-12 right-0 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0C3B45] shadow-lg transition-transform hover:scale-105"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="overflow-hidden rounded-2xl bg-black shadow-2xl" style={{ aspectRatio: '9 / 16', height: 'min(78vh, 640px)' }}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${VIDEO.id}?autoplay=1&rel=0&playsinline=1&modestbranding=1&loop=1&playlist=${VIDEO.id}`}
              title={VIDEO.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        </div>
      )}
    </dialog>
  );
};

const Gallery = () => {
  const [active, setActive] = useState(0);
  const [videoOpen, setVideoOpen] = useState(false);
  const current = GALLERY[active];

  const openVideo = () => {
    setVideoOpen(true);
    track('video_play', { video_id: VIDEO.id });
  };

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
        <button
          type="button"
          onClick={openVideo}
          className="absolute bottom-3 left-3 inline-flex h-11 items-center gap-2 rounded-full bg-[#0C3B45]/95 pl-2 pr-4 text-sm font-semibold text-white shadow-lg backdrop-blur transition-colors hover:bg-[#124b57]"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#88C9C4] text-[#0C3B45]">
            <Play className="h-3.5 w-3.5 translate-x-px fill-current" aria-hidden="true" />
          </span>
          Ver video
        </button>
      </div>

      <ul className="mt-3 grid grid-cols-5 gap-2 sm:gap-2.5" aria-label="Fotos y video del producto">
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
        <li>
          <button
            type="button"
            onClick={openVideo}
            aria-label="Ver video del kit"
            className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-transparent bg-[#0C3B45] text-white transition-colors hover:border-[#88C9C4]"
          >
            <Play className="h-5 w-5 fill-current text-[#88C9C4]" aria-hidden="true" />
            <span className="text-[11px] font-bold uppercase tracking-wide">Video</span>
          </button>
        </li>
      </ul>

      <VideoDialog open={videoOpen} onClose={() => setVideoOpen(false)} />
    </div>
  );
};

export default Gallery;
