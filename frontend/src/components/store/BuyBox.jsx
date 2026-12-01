import React from 'react';
import { Link } from 'react-router-dom';
import { Truck, ShieldCheck, CreditCard, RefreshCw, MessageCircle, ArrowRight } from 'lucide-react';
import QuantityStepper from './QuantityStepper';
import AnimatedNumber from './AnimatedNumber';
import { formatARS } from '../../lib/format';
import { TRUST_POINTS } from '../../config/store';
import { track } from '../../lib/analytics';

const ICONS = { truck: Truck, shield: ShieldCheck, card: CreditCard, refresh: RefreshCw };
const QUICK_QTY = [1, 5, 10, 20, 50];

const BuyBox = ({ product, qty, setQty, whatsappLink, ctaRef }) => {
  const stock = product.stock;
  const known = typeof stock === 'number';
  const outOfStock = known ? stock <= 0 : product.inStock === false;
  const total = product.price * qty;
  const quick = QUICK_QTY.filter((n) => !known || n <= stock);
  const atMax = known && stock > 0 && qty >= Math.min(stock, 500);

  return (
    <div className="flex flex-col">
      <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#88C9C4]/25 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#0C3B45]">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Bioseguridad odontológica
      </p>

      <h1 className="mt-3 font-bebas text-[2.6rem] leading-[0.95] tracking-wide text-[#0C3B45] sm:text-6xl">
        {product.name}
      </h1>

      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#546A7E]">{product.description}</p>

      <div className="mt-5 flex flex-wrap items-end gap-x-3 gap-y-1">
        <p className="font-bebas text-5xl leading-none text-[#0C3B45]">{formatARS(product.price)}</p>
        <p className="pb-1 text-sm font-medium text-[#546A7E]">por kit · 8 insumos incluidos</p>
      </div>

      {outOfStock ? (
        <p className="mt-3 inline-flex w-fit rounded-lg bg-[#FDECEA] px-3 py-1.5 text-sm font-semibold text-[#9B1C1C]">
          Sin stock por ahora
        </p>
      ) : product.lowStock ? (
        <p className="mt-3 inline-flex w-fit rounded-lg bg-[#FFF4DB] px-3 py-1.5 text-sm font-semibold text-[#8A5A00]">
          ¡Últimas unidades! Quedan {stock}
        </p>
      ) : (
        <p className="mt-3 inline-flex w-fit items-center gap-2 text-sm font-semibold text-[#146C43]">
          <span className="h-2 w-2 rounded-full bg-[#1FA45B]" aria-hidden="true" /> Disponible, entrega inmediata
        </p>
      )}

      {/* Cantidad */}
      <div className="mt-6">
        <label htmlFor="qty" className="text-sm font-semibold text-[#364B5D]">Cantidad de kits</label>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <QuantityStepper id="qty" value={qty} onChange={setQty} max={known ? stock : undefined} />
          <div className="flex flex-wrap gap-2" aria-label="Cantidades rápidas">
            {quick.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQty(n)}
                aria-pressed={qty === n}
                className={`h-10 min-w-10 rounded-full border px-3 text-sm font-semibold transition-colors ${
                  qty === n
                    ? 'border-[#0C3B45] bg-[#0C3B45] text-white'
                    : 'border-[#CFC6B6] bg-white text-[#0C3B45] hover:border-[#0C3B45]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Total en vivo: se actualiza (con animación) al cambiar la cantidad */}
        <div className="mt-4 flex items-end justify-between gap-4 rounded-2xl border border-[#E1D9CC] bg-white px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#546A7E]">
              Total · {qty} kit{qty > 1 ? 's' : ''}
            </p>
            <p className="mt-0.5 text-sm text-[#546A7E]">
              {qty} × {formatARS(product.price)} <span className="text-[#8A9AA8]">· envío a coordinar</span>
            </p>
          </div>
          <AnimatedNumber value={total} className="font-bebas text-4xl leading-none text-[#0C3B45] sm:text-5xl" />
        </div>
        <p className="mt-1 text-sm font-medium text-[#8A5A00]" aria-live="polite">
          {atMax
            ? qty >= stock
              ? `Es el máximo disponible ahora (${stock} kits).`
              : 'Máximo por pedido: 500 kits. Para más, escribinos por WhatsApp.'
            : ''}
        </p>
      </div>

      {/* Acciones */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row" ref={ctaRef}>
        {outOfStock ? (
          <a
            href={whatsappLink('¡Hola GM Kit Studio! Quiero que me avisen cuando haya stock del kit quirúrgico.')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-[#0C3B45] px-6 text-lg font-semibold text-white hover:bg-[#124b57]"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" /> Avisarme cuando haya stock
          </a>
        ) : (
          <Link
            to={`/checkout?qty=${qty}`}
            onClick={() => track('begin_checkout', { value: total, quantity: qty })}
            className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-[#0C3B45] px-6 text-lg font-semibold text-white shadow-lg shadow-[#0C3B45]/20 transition-colors hover:bg-[#124b57] active:scale-[0.99]"
          >
            Comprar ahora <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        )}
        <a
          href={whatsappLink(`¡Hola GM Kit Studio! Quiero consultar por ${qty} kit${qty > 1 ? 's' : ''} quirúrgico${qty > 1 ? 's' : ''}.`)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('contact', { method: 'whatsapp_buybox' })}
          className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-[#0C3B45]/25 bg-white px-6 text-base font-semibold text-[#0C3B45] transition-colors hover:border-[#0C3B45]"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" /> Consultar
        </a>
      </div>

      <ul className="mt-6 grid gap-2.5 rounded-2xl border border-[#E1D9CC] bg-white p-4 sm:grid-cols-2">
        {TRUST_POINTS.map(({ icon, text }) => {
          const Icon = ICONS[icon];
          return (
            <li key={text} className="flex items-center gap-2.5 text-sm font-medium text-[#364B5D]">
              <Icon className="h-5 w-5 shrink-0 text-[#0C3B45]" aria-hidden="true" /> {text}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default BuyBox;
