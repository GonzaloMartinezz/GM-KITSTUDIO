import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { formatARS } from '../../lib/format';
import { track } from '../../lib/analytics';

/**
 * Barra de compra fija para celulares: aparece cuando el botón principal
 * "Comprar ahora" no está a la vista (al entrar, o después de scrollear), así la
 * compra siempre está a un toque.
 */
const StickyBuyBar = ({ targetRef, qty, total, disabled }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [targetRef]);

  if (!visible || disabled) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E1D9CC] bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(12,59,69,0.12)] backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-3">
        <div className="min-w-0 leading-tight">
          <p className="text-xs font-medium text-[#546A7E]">{qty} kit{qty > 1 ? 's' : ''}</p>
          <p className="font-bebas text-2xl text-[#0C3B45]">{formatARS(total)}</p>
        </div>
        <Link
          to={`/checkout?qty=${qty}`}
          onClick={() => track('begin_checkout', { value: total, quantity: qty })}
          className="ml-auto inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#0C3B45] px-5 text-base font-semibold text-white active:scale-[0.99]"
        >
          Comprar ahora <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};

export default StickyBuyBar;
