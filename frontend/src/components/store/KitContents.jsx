import React from 'react';
import { Check, Layers, FlaskConical, BadgeCheck } from 'lucide-react';
import { KIT_ITEMS, KIT_PIECES, KIT_SUPPLIES, FEATURES } from '../../config/store';

const FEATURE_ICONS = { layers: Layers, flask: FlaskConical, badge: BadgeCheck };

/**
 * Qué trae el kit: una tarjeta por insumo (cantidad, qué es y para qué sirve) y,
 * si el cliente elige más de un kit, cuántas unidades recibe de cada cosa.
 */
const KitContents = ({ qty = 1 }) => {
  const multi = qty > 1;

  return (
    <section aria-labelledby="incluye-titulo" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id="incluye-titulo" className="font-bebas text-4xl tracking-wide text-[#0C3B45] sm:text-5xl">
            ¿Qué incluye el kit?
          </h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#546A7E]">
            Todo lo necesario para un procedimiento, envasado bajo normas de esterilidad y listo para usar.
          </p>
        </div>
        <p
          className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${multi ? 'bg-[#0C3B45] text-white' : 'bg-[#88C9C4]/25 text-[#0C3B45]'}`}
          aria-live="polite"
        >
          {multi ? `Con ${qty} kits recibís ${KIT_PIECES * qty} piezas` : `${KIT_PIECES} piezas por kit`}
        </p>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {KIT_ITEMS.map((item) => (
          <li key={item.name} className="flex flex-col overflow-hidden rounded-2xl border border-[#E1D9CC] bg-white transition-shadow hover:shadow-md">
            <img
              src={item.img}
              alt={item.name}
              width="480"
              height="480"
              loading="lazy"
              decoding="async"
              className="aspect-square w-full object-cover"
            />
            <div className="flex flex-1 flex-col p-3 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-sans text-sm font-bold leading-snug text-[#0C3B45] sm:text-[15px]">{item.name}</h3>
                <span className="shrink-0 whitespace-nowrap rounded-md bg-[#0C3B45] px-2 py-0.5 text-[11px] font-bold text-[#88C9C4]">{item.qty}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#546A7E] sm:text-[13px]">{item.desc}</p>
              <p className="mt-2 flex items-start gap-1.5 border-t border-[#EFE9DD] pt-2 text-xs font-medium leading-snug text-[#2A5A5F] sm:text-[13px]">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1FA45B]" aria-hidden="true" />
                {item.use}
              </p>
              {multi && (
                <p className="mt-auto pt-2 text-xs font-bold text-[#0C3B45]">
                  En tu pedido: {item.per * qty} u.
                </p>
              )}
            </div>
          </li>
        ))}
        <li className="flex flex-col justify-center rounded-2xl bg-[#0C3B45] p-4 text-white sm:p-5">
          <p className="font-bebas text-4xl leading-none text-[#88C9C4]">{KIT_SUPPLIES} insumos</p>
          <p className="mt-1 font-bebas text-2xl leading-none text-white">{KIT_PIECES} piezas</p>
          <p className="mt-3 text-sm leading-relaxed text-[#DDF1EF]">
            Un kit por procedimiento, esterilizado y sellado.
          </p>
        </li>
      </ul>

      <ul className="mt-4 grid gap-3 sm:grid-cols-3" aria-label="Características del kit">
        {FEATURES.map(({ icon, title, text }) => {
          const Icon = FEATURE_ICONS[icon];
          return (
            <li key={title} className="flex items-start gap-3 rounded-2xl border border-[#E1D9CC] bg-white p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#88C9C4]/25 text-[#0C3B45]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[15px] font-bold leading-snug text-[#0C3B45]">{title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-[#546A7E]">{text}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default KitContents;
