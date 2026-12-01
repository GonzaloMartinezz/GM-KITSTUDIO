import React from 'react';
import { ABOUT } from '../../config/store';

/** "Sobre nosotros" corto, justo antes del footer. */
const AboutStrip = () => (
  <section aria-labelledby="about-titulo" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
    <div className="grid gap-6 rounded-3xl border border-[#E1D9CC] bg-white p-6 sm:p-8 md:grid-cols-[1.3fr_1fr] md:items-center md:gap-10">
      <div>
        <h2 id="about-titulo" className="font-bebas text-3xl tracking-wide text-[#0C3B45] sm:text-4xl">{ABOUT.title}</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-[#546A7E]">{ABOUT.text}</p>
      </div>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:grid-cols-1">
        {ABOUT.facts.map((f) => (
          <div key={f.label} className="rounded-2xl bg-[#F4F2EC] px-4 py-3">
            <dt className="text-[11px] font-bold uppercase tracking-widest text-[#546A7E]">{f.label}</dt>
            <dd className="mt-0.5 font-bebas text-xl leading-tight text-[#0C3B45]">{f.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

export default AboutStrip;
