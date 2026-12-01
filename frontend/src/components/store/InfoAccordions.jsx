import React from 'react';
import { ChevronDown } from 'lucide-react';
import { INFO_BLOCKS } from '../../config/store';

/**
 * Información extendida con <details> nativo: cero JavaScript, accesible con
 * teclado y lector de pantalla, y todo el contenido queda indexable por Google.
 */
const InfoAccordions = () => (
  <section aria-labelledby="info-titulo" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
    <h2 id="info-titulo" className="font-bebas text-4xl tracking-wide text-[#0C3B45] sm:text-5xl">
      Todo lo que necesitás saber
    </h2>

    <div className="mt-6 divide-y divide-[#E1D9CC] overflow-hidden rounded-2xl border border-[#E1D9CC] bg-white">
      {INFO_BLOCKS.map((block, i) => (
        <details key={block.id} name="info" open={i === 0} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-base font-bold text-[#0C3B45] hover:bg-[#FAF8F3] [&::-webkit-details-marker]:hidden">
            {block.title}
            <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="space-y-2 px-5 pb-5 text-[15px] leading-relaxed text-[#546A7E]">
            {block.body.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </details>
      ))}
    </div>
  </section>
);

export default InfoAccordions;
