import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import { track } from '../../lib/analytics';

/**
 * Barra de compra fija para celulares: aparece cuando el botón principal
 * "Comprar ahora" no está a la vista (al entrar, o después de scrollear). Permite
 * cambiar la cantidad y ver el total sin volver arriba: la compra siempre está a un toque.
 */
const StickyBuyBar = ({ targetRef, qty, setQty, max, total, disabled }) => {
  const [visible, setVisible] = useState(false);
  const limit = Math.max(1, Math.min(max || 500, 500));

  useEffect(() => {
    const el = targetRef.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [targetRef]);

  if (!visible || disabled) return null;

  const stepBtn =
    'inline-flex h-10 w-10 items-center justify-center rounded-full text-[#0C3B45] transition-colors active:bg-[#E4DDCD] disabled:opacity-35';

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E1D9CC] bg-white/95 px-3 py-2.5 shadow-[0_-8px_24px_rgba(12,59,69,0.12)] backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-2.5">
        <div className="inline-flex shrink-0 items-center rounded-full border border-[#CFC6B6] bg-white" role="group" aria-label="Cantidad de kits">
          <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label="Restar un kit" className={stepBtn}>
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="w-6 text-center text-base font-bold tabular-nums text-[#0C3B45]" aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty(Math.min(limit, qty + 1))} disabled={qty >= limit} aria-label="Sumar un kit" className={stepBtn}>
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <AnimatedNumber value={total} className="min-w-0 shrink font-bebas text-2xl leading-none text-[#0C3B45]" />
        <Link
          to={`/checkout?qty=${qty}`}
          onClick={() => track('begin_checkout', { value: total, quantity: qty })}
          className="ml-auto inline-flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0C3B45] px-3 text-[15px] font-semibold text-white active:scale-[0.99]"
        >
          Comprar <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};

export default StickyBuyBar;
