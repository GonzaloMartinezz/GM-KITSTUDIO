import React from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { FAQ_GROUPS } from '../../config/store';
import { track } from '../../lib/analytics';

/**
 * Preguntas frecuentes agrupadas por tema. Cada pregunta es un <details> nativo:
 * cero JavaScript, accesible con teclado y lector de pantalla, y todo el texto queda
 * indexable (además se publica como FAQPage en los datos estructurados de Store.jsx).
 */
const FaqSection = ({ whatsappLink }) => (
  <section aria-labelledby="faq-titulo" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
    <h2 id="faq-titulo" className="font-bebas text-4xl tracking-wide text-[#0C3B45] sm:text-5xl">
      Preguntas frecuentes
    </h2>
    <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#546A7E]">
      Todo lo que necesitás saber antes de comprar. Si te queda una duda, te respondemos por WhatsApp.
    </p>

    <div className="mt-6 grid gap-5 md:grid-cols-2">
      {FAQ_GROUPS.map((group) => (
        <div key={group.id} className="overflow-hidden rounded-2xl border border-[#E1D9CC] bg-white">
          <h3 className="border-b border-[#E1D9CC] bg-[#F7F3EA] px-5 py-3 font-sans text-sm font-bold uppercase tracking-wider text-[#2A5A5F]">
            {group.title}
          </h3>
          <div className="divide-y divide-[#EFE9DD]">
            {group.items.map((item) => (
              <details key={item.q} name={`faq-${group.id}`} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold leading-snug text-[#0C3B45] hover:bg-[#FAF8F3] [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="px-5 pb-5 text-[15px] leading-relaxed text-[#546A7E]">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>

    <div className="mt-5 flex flex-col items-start gap-3 rounded-2xl bg-[#0C3B45] p-5 text-white sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-bebas text-2xl tracking-wide">¿Otra consulta?</p>
        <p className="text-sm text-[#DDF1EF]">Escribinos y te respondemos a la brevedad.</p>
      </div>
      <a
        href={whatsappLink('¡Hola GM Kit Studio! Tengo una consulta sobre el kit quirúrgico.')}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track('contact', { method: 'whatsapp_faq' })}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-base font-semibold text-[#0C3B45] transition-colors hover:bg-[#DDF1EF]"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" /> Consultar por WhatsApp
      </a>
    </div>
  </section>
);

export default FaqSection;
