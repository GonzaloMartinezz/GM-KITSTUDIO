import React from 'react';
import { KIT_ITEMS } from '../../config/store';

const KitContents = () => (
  <section aria-labelledby="incluye-titulo" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
    <h2 id="incluye-titulo" className="font-bebas text-4xl tracking-wide text-[#0C3B45] sm:text-5xl">
      ¿Qué incluye el kit?
    </h2>
    <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#546A7E]">
      Todo lo necesario para un procedimiento, envasado bajo normas de esterilidad y listo para usar.
    </p>

    <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
      {KIT_ITEMS.map((item) => (
        <li key={item.name} className="overflow-hidden rounded-2xl border border-[#E1D9CC] bg-white">
          <img
            src={item.img}
            alt={item.name}
            width="480"
            height="480"
            loading="lazy"
            decoding="async"
            className="aspect-square w-full object-cover"
          />
          <div className="p-3 sm:p-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-sans text-sm font-bold leading-snug text-[#0C3B45] sm:text-[15px]">{item.name}</h3>
              <span className="shrink-0 whitespace-nowrap rounded-md bg-[#0C3B45] px-2 py-0.5 text-[11px] font-bold text-[#88C9C4]">{item.qty}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#546A7E] sm:text-[13px]">{item.desc}</p>
          </div>
        </li>
      ))}
      <li className="flex flex-col justify-center rounded-2xl bg-[#0C3B45] p-4 text-white sm:p-5">
        <p className="font-bebas text-4xl leading-none text-[#88C9C4]">8 insumos</p>
        <p className="mt-2 text-sm leading-relaxed text-[#DDF1EF]">
          Esterilizados por óxido de etileno, en tela SMS 45 g tricapa.
        </p>
      </li>
    </ul>
  </section>
);

export default KitContents;
