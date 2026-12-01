import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle, MessageCircle, Copy, Check, Loader2 } from 'lucide-react';
import { checkoutAPI } from '../lib/api';
import { useSettings } from '../context/SettingsContext';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { formatARS, formatPickupDate } from '../lib/format';
import { track } from '../lib/analytics';

const PAID = ['pagado', 'confirmado', 'enviado', 'entregado'];
const SHIPPING_LABEL = { domicilio: 'Envío a domicilio', sucursal: 'Retiro en sucursal', acordar: 'A coordinar con el vendedor' };
const PAYMENT_LABEL = { mercadopago: 'Mercado Pago', transferencia: 'Transferencia', efectivo: 'Efectivo' };

const COPY_TEXT = {
  success: { icon: CheckCircle2, tone: 'text-[#146C43]', bg: 'bg-[#E6F6EC]' },
  pending: { icon: Clock, tone: 'text-[#8A5A00]', bg: 'bg-[#FFF4DB]' },
  failure: { icon: XCircle, tone: 'text-[#9B1C1C]', bg: 'bg-[#FDECEA]' },
};

const CopyButton = ({ value, label }) => {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch {
      /* sin portapapeles: el dato igual está visible */
    }
  };
  return (
    <button type="button" onClick={copy} aria-label={`Copiar ${label}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#CFC6B6] bg-white px-3 text-xs font-semibold text-[#0C3B45] hover:border-[#0C3B45]">
      {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
      {done ? 'Copiado' : 'Copiar'}
    </button>
  );
};

/**
 * Pantalla de confirmación / resultado. Se usa para:
 *  - /pedido/:id?token=...            (efectivo y transferencia, o ver el pedido)
 *  - /pago/exito|pendiente|error?order=...&token=...  (vuelta de Mercado Pago)
 * No requiere cuenta: el token del pedido alcanza.
 */
const OrderStatus = () => {
  const { id: idParam, result } = useParams();
  const [search] = useSearchParams();
  const { settings } = useSettings();
  const { link } = useWhatsApp();

  const orderId = idParam || search.get('order') || '';
  const token = search.get('token') || '';

  const [order, setOrder] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | missing
  const tries = useRef(0);

  const load = useCallback(async () => {
    if (!orderId || !token) {
      setState('missing');
      return null;
    }
    try {
      const { data } = await checkoutAPI.getOrder(orderId, token);
      setOrder(data);
      setState('ready');
      return data;
    } catch {
      setState('missing');
      return null;
    }
  }, [orderId, token]);

  useEffect(() => {
    let timer;
    let cancelled = false;
    const run = async () => {
      const data = await load();
      if (cancelled || !data) return;
      // Mercado Pago puede avisar unos segundos después de la vuelta del pago.
      if (data.paymentMethod === 'mercadopago' && data.status === 'pendiente' && result === 'exito' && tries.current < 10) {
        tries.current += 1;
        timer = setTimeout(run, 3000);
      }
    };
    run();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [load, result]);

  // Registra la compra en analítica una sola vez por pedido (pagos aprobados).
  useEffect(() => {
    if (!order || !PAID.includes(order.status)) return;
    const key = `gm_tracked_${order.orderId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* ignorar */
    }
    track('purchase', { value: order.totalAmount, quantity: order.items?.[0]?.quantity, transaction_id: order.orderNumber, method: order.paymentMethod });
  }, [order]);

  if (state === 'loading') {
    return (
      <div className="mx-auto flex max-w-xl items-center justify-center gap-3 px-4 py-24 text-[#546A7E]" role="status">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Cargando tu pedido…
      </div>
    );
  }

  if (state === 'missing' || !order) {
    const failed = result === 'error';
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <title>Tu pedido | GM Kit Studio</title>
        <meta name="robots" content="noindex" />
        <h1 className="font-bebas text-4xl tracking-wide text-[#0C3B45]">{failed ? 'El pago no se completó' : '¡Gracias por tu compra!'}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#546A7E]">
          {failed
            ? 'No pudimos acreditar el pago. Podés volver a intentarlo o elegir otro método de pago.'
            : 'No pudimos mostrar el detalle de tu pedido desde este enlace, pero si pagaste, ya lo estamos procesando. Escribinos por WhatsApp para confirmar el estado.'}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/checkout" className="inline-flex h-12 items-center justify-center rounded-full bg-[#0C3B45] px-6 font-semibold text-white hover:bg-[#124b57]">
            {failed ? 'Volver a intentar' : 'Volver a la tienda'}
          </Link>
          <a href={link('¡Hola GM Kit Studio! Quiero confirmar el estado de mi pedido.')} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#0C3B45]/25 bg-white px-6 font-semibold text-[#0C3B45]">
            <MessageCircle className="h-5 w-5" aria-hidden="true" /> WhatsApp
          </a>
        </div>
      </div>
    );
  }

  const qty = order.items?.reduce((s, i) => s + i.quantity, 0) || 0;
  const isMp = order.paymentMethod === 'mercadopago';
  const isPaid = PAID.includes(order.status);
  const isCancelled = order.status === 'cancelado';
  const mpFailed = isMp && !isPaid && result === 'error';

  let view;
  if (isCancelled || mpFailed) {
    view = { kind: 'failure', title: 'El pago no se completó', text: 'No pudimos acreditar el pago. Podés volver a intentarlo o elegir otro método de pago.' };
  } else if (isPaid) {
    view = { kind: 'success', title: isMp ? '¡Pago aprobado!' : '¡Pago recibido!', text: 'Ya estamos preparando tu pedido. Te escribimos por WhatsApp para coordinar la entrega.' };
  } else if (isMp) {
    view = { kind: 'pending', title: 'Estamos confirmando tu pago', text: 'Mercado Pago nos avisa en unos segundos. Esta pantalla se actualiza sola; si ya pagaste, quedate tranquilo: tu pedido está registrado.' };
  } else if (order.paymentMethod === 'transferencia') {
    view = { kind: 'pending', title: '¡Pedido recibido!', text: 'Para confirmarlo, hacé la transferencia y mandanos el comprobante por WhatsApp.' };
  } else {
    view = { kind: 'success', title: '¡Pedido recibido!', text: 'Pagás en efectivo al recibir o retirar. Te escribimos por WhatsApp para coordinar la entrega.' };
  }

  const tone = COPY_TEXT[view.kind];
  const Icon = tone.icon;
  const wa = link(`¡Hola GM Kit Studio! Hice el pedido ${order.orderNumber} (${qty} kit${qty > 1 ? 's' : ''}, ${formatARS(order.totalAmount)}).${order.paymentMethod === 'transferencia' && !isPaid ? ' Te paso el comprobante de la transferencia.' : ''}`);
  const bank = { alias: settings?.bankAlias, holder: settings?.bankHolder, cbu: settings?.bankCbu };
  const showBank = order.paymentMethod === 'transferencia' && !isPaid && !isCancelled;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <title>{`${view.title} | GM Kit Studio`}</title>
      <meta name="robots" content="noindex" />

      <div className={`rounded-3xl ${tone.bg} p-6 text-center sm:p-8`} role="status" aria-live="polite">
        <Icon className={`mx-auto h-12 w-12 ${tone.tone}`} aria-hidden="true" />
        <h1 className="mt-3 font-bebas text-4xl tracking-wide text-[#0C3B45] sm:text-5xl">{view.title}</h1>
        <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-[#364B5D]">{view.text}</p>
        <p className="mt-3 text-sm font-semibold text-[#0C3B45]">Pedido {order.orderNumber}</p>
      </div>

      {showBank && (
        <section aria-labelledby="bank-title" className="mt-5 rounded-3xl border border-[#E1D9CC] bg-white p-5 sm:p-6">
          <h2 id="bank-title" className="font-bebas text-2xl tracking-wide text-[#0C3B45]">Datos para transferir</h2>
          {bank.alias || bank.cbu ? (
            <dl className="mt-3 space-y-3 text-sm">
              {bank.alias && (
                <div className="flex items-center justify-between gap-3"><div><dt className="text-[#546A7E]">Alias</dt><dd className="text-base font-bold text-[#0C3B45]">{bank.alias}</dd></div><CopyButton value={bank.alias} label="alias" /></div>
              )}
              {bank.cbu && (
                <div className="flex items-center justify-between gap-3"><div><dt className="text-[#546A7E]">CBU / CVU</dt><dd className="break-all text-base font-bold text-[#0C3B45]">{bank.cbu}</dd></div><CopyButton value={bank.cbu} label="CBU" /></div>
              )}
              {bank.holder && <div><dt className="text-[#546A7E]">Titular</dt><dd className="font-semibold text-[#0C3B45]">{bank.holder}</dd></div>}
              <div className="flex items-center justify-between gap-3 border-t border-[#E1D9CC] pt-3"><div><dt className="text-[#546A7E]">Monto a transferir</dt><dd className="font-bebas text-3xl text-[#0C3B45]">{formatARS(order.totalAmount)}</dd></div></div>
            </dl>
          ) : (
            <p className="mt-2 text-[15px] leading-relaxed text-[#546A7E]">Escribinos por WhatsApp y te pasamos el alias y el CBU para transferir <strong className="text-[#0C3B45]">{formatARS(order.totalAmount)}</strong>.</p>
          )}
        </section>
      )}

      <section aria-labelledby="detail-title" className="mt-5 rounded-3xl border border-[#E1D9CC] bg-white p-5 sm:p-6">
        <h2 id="detail-title" className="font-bebas text-2xl tracking-wide text-[#0C3B45]">Detalle</h2>
        <ul className="mt-3 divide-y divide-[#E1D9CC] text-sm">
          {order.items.map((it) => (
            <li key={it.productName} className="flex justify-between gap-3 py-2"><span>{it.quantity} × {it.productName}</span><span className="font-semibold text-[#0C3B45]">{formatARS(it.priceAtPurchase * it.quantity)}</span></li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 border-t border-[#E1D9CC] pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-[#546A7E]">Entrega</dt><dd className="text-right font-medium text-[#0C3B45]">{SHIPPING_LABEL[order.shippingMethod] || 'A coordinar'}</dd></div>
          {order.shippingMethod === 'sucursal' && order.pickupDate && (
            <div className="flex justify-between"><dt className="text-[#546A7E]">Retiro</dt><dd className="text-right font-medium text-[#0C3B45]">{formatPickupDate(order.pickupDate)} · {order.pickupTime} hs</dd></div>
          )}
          <div className="flex justify-between"><dt className="text-[#546A7E]">Pago</dt><dd className="font-medium text-[#0C3B45]">{PAYMENT_LABEL[order.paymentMethod] || order.paymentMethod}</dd></div>
          <div className="flex items-baseline justify-between border-t border-[#E1D9CC] pt-2"><dt className="font-bold text-[#0C3B45]">Total</dt><dd className="font-bebas text-3xl text-[#0C3B45]">{formatARS(order.totalAmount)}</dd></div>
        </dl>
      </section>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {view.kind === 'failure' ? (
          <Link to={`/checkout?qty=${qty || 1}`} className="inline-flex h-14 flex-1 items-center justify-center rounded-full bg-[#0C3B45] px-6 text-base font-semibold text-white hover:bg-[#124b57]">Volver a intentar</Link>
        ) : (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-[#0C3B45] px-6 text-base font-semibold text-white hover:bg-[#124b57]">
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            {order.paymentMethod === 'transferencia' && !isPaid ? 'Enviar comprobante por WhatsApp' : 'Escribinos por WhatsApp'}
          </a>
        )}
        <Link to="/" className="inline-flex h-14 items-center justify-center rounded-full border border-[#0C3B45]/25 bg-white px-6 text-base font-semibold text-[#0C3B45]">Volver a la tienda</Link>
      </div>
    </div>
  );
};

export default OrderStatus;
