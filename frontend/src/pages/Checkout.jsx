import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Truck, MapPin, UserRound, Banknote, Landmark, CreditCard, Lock, Loader2 } from 'lucide-react';
import QuantityStepper from '../components/store/QuantityStepper';
import AnimatedNumber from '../components/store/AnimatedNumber';
import { useStoreProduct } from '../hooks/useStoreProduct';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { checkoutAPI } from '../lib/api';
import { formatARS, getNextBusinessDays } from '../lib/format';
import { track } from '../lib/analytics';
import { PICKUP_TIMES } from '../config/store';

const CUSTOMER_KEY = 'gm_customer_v1';

const SHIPPING = [
  { id: 'domicilio', icon: Truck, title: 'Envío a domicilio', desc: 'Lo llevamos a tu consultorio o domicilio en Tucumán y NOA.' },
  { id: 'sucursal', icon: MapPin, title: 'Retiro en sucursal', desc: 'Elegís día y horario. Te enviamos la ubicación por WhatsApp.' },
  { id: 'acordar', icon: UserRound, title: 'Acordar con el vendedor', desc: 'Coordinamos la entrega en persona, a tu conveniencia.' },
];

const PAYMENTS = [
  { id: 'mercadopago', icon: CreditCard, title: 'Mercado Pago', desc: 'Tarjetas de débito o crédito, cuotas y dinero en cuenta.', badge: 'Recomendado' },
  { id: 'transferencia', icon: Landmark, title: 'Transferencia / alias', desc: 'Al confirmar te mostramos los datos para transferir.' },
  { id: 'efectivo', icon: Banknote, title: 'Efectivo', desc: 'Pagás al recibir o retirar tu pedido.' },
];

const inputCls =
  'h-12 w-full rounded-xl border border-[#CFC6B6] bg-white px-4 text-base text-[#0F172A] placeholder:text-[#8A9AAB] outline-none transition focus:border-[#0C3B45] focus:ring-2 focus:ring-[#0C3B45]/20 aria-[invalid=true]:border-[#B42318]';

const Field = ({ id, label, optional, error, hint, children }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-sm font-semibold text-[#364B5D]">
      <span>{label}</span>
      {optional && <span className="text-xs font-normal text-[#546A7E]">Opcional</span>}
    </label>
    {children}
    {hint && !error && <p className="mt-1 text-xs text-[#546A7E]">{hint}</p>}
    {error && (
      <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-medium text-[#B42318]">
        {error}
      </p>
    )}
  </div>
);

const ChoiceCard = ({ name, value, checked, onChange, icon: Icon, title, desc, badge }) => (
  <label className="block cursor-pointer">
    <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="peer sr-only" />
    <div className="flex items-start gap-3 rounded-2xl border-2 border-[#E1D9CC] bg-white p-4 transition-colors hover:border-[#88C9C4] peer-checked:border-[#0C3B45] peer-checked:bg-[#F2FAF9] peer-focus-visible:ring-4 peer-focus-visible:ring-[#0C3B45]/25">
      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F2EC] text-[#0C3B45]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-bold text-[#0C3B45]">{title}</span>
          {badge && <span className="rounded-full bg-[#88C9C4]/30 px-2 py-0.5 text-[11px] font-bold text-[#0C3B45]">{badge}</span>}
        </span>
        <span className="mt-0.5 block text-sm leading-snug text-[#546A7E]">{desc}</span>
      </span>
      <span className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 bg-white ${checked ? 'border-[#0C3B45]' : 'border-[#CFC6B6]'}`} aria-hidden="true">
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-[#0C3B45]" />}
      </span>
    </div>
  </label>
);

const readCustomer = () => {
  try {
    return JSON.parse(localStorage.getItem(CUSTOMER_KEY)) || {};
  } catch {
    return {};
  }
};

const Checkout = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { product } = useStoreProduct();
  const { link } = useWhatsApp();

  const saved = useMemo(readCustomer, []);
  const days = useMemo(() => getNextBusinessDays(10), []);

  const known = typeof product.stock === 'number';
  const maxQty = known ? Math.max(1, product.stock) : 500;

  const [qty, setQty] = useState(() => Math.max(1, Math.min(500, parseInt(params.get('qty'), 10) || 1)));
  const [name, setName] = useState(saved.name || '');
  const [phone, setPhone] = useState(saved.phone || '');
  const [email, setEmail] = useState(saved.email || '');
  const [clinic, setClinic] = useState(saved.clinic || '');
  const [shipping, setShipping] = useState('domicilio');
  const [address, setAddress] = useState(saved.address || '');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [payment, setPayment] = useState('mercadopago');
  const [notes, setNotes] = useState('');
  const [website, setWebsite] = useState(''); // honeypot anti-bots
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [slow, setSlow] = useState(false);
  const formRef = useRef(null);

  const total = product.price * qty;

  useEffect(() => {
    if (known && qty > product.stock && product.stock > 0) setQty(product.stock);
  }, [known, product.stock, qty]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    track('begin_checkout', { value: product.price * qty, quantity: qty });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!submitting) return undefined;
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, [submitting]);

  const validate = () => {
    const e = {};
    if (name.trim().length < 2) e.name = 'Ingresá tu nombre y apellido.';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) e.phone = 'Ingresá un teléfono válido con característica (ej: 381 624 2482).';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) e.email = 'El email no parece válido.';
    if (shipping === 'domicilio' && address.trim().length < 5) e.address = 'Ingresá la dirección de entrega.';
    if (shipping === 'sucursal' && (!pickupDate || !pickupTime)) e.pickup = 'Elegí el día y el horario de retiro.';
    if (known && product.stock <= 0) e.qty = 'Por ahora no hay stock disponible.';
    return e;
  };

  const FIELD_ORDER = ['name', 'phone', 'email', 'address', 'pickup'];
  const FIELD_ID = { name: 'f-name', phone: 'f-phone', email: 'f-email', address: 'f-address', pickup: 'f-pickup-date' };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (submitting) return;
    setServerError('');

    const found = validate();
    setErrors(found);
    const firstKey = FIELD_ORDER.find((k) => found[k]);
    if (firstKey) {
      const el = document.getElementById(FIELD_ID[firstKey]);
      el?.focus();
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (found.qty) {
      setServerError(found.qty);
      return;
    }

    setSubmitting(true);
    setSlow(false);
    track('add_payment_info', { value: total, quantity: qty, method: payment });

    try {
      const { data } = await checkoutAPI.create({
        quantity: qty,
        customer: { name, phone, email, clinic },
        shippingMethod: shipping,
        shippingAddress: shipping === 'domicilio' ? address : '',
        pickupDate: shipping === 'sucursal' ? pickupDate : '',
        pickupTime: shipping === 'sucursal' ? pickupTime : '',
        paymentMethod: payment,
        notes,
        website,
      });

      try {
        localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name, phone, email, clinic, address }));
      } catch {
        /* ignorar */
      }

      if (data.paymentMethod === 'mercadopago' && data.init_point) {
        window.location.assign(data.init_point);
        return;
      }

      track('purchase', { value: data.totalAmount, quantity: qty, transaction_id: data.orderNumber, method: data.paymentMethod });
      try {
        sessionStorage.setItem(`gm_tracked_${data.orderId}`, '1');
      } catch {
        /* ignorar */
      }
      navigate(`/pedido/${data.orderId}?token=${data.token}`, { replace: true });
    } catch (err) {
      setSubmitting(false);
      const msg = err?.response?.data?.message;
      setServerError(
        msg ||
          (err?.code === 'ECONNABORTED' || !err?.response
            ? 'No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo, o escribinos por WhatsApp.'
            : 'No pudimos registrar tu pedido. Intentá de nuevo o escribinos por WhatsApp.')
      );
    }
  };

  const ctaLabel = submitting
    ? 'Procesando…'
    : payment === 'mercadopago'
      ? `Pagar ${formatARS(total)} con Mercado Pago`
      : `Confirmar pedido · ${formatARS(total)}`;

  const submitButton = (className) => (
    <button
      type="submit"
      form="checkout-form"
      disabled={submitting}
      className={`${className} h-14 items-center justify-center gap-2 rounded-full bg-[#0C3B45] px-6 text-base font-semibold text-white shadow-lg shadow-[#0C3B45]/20 transition-colors hover:bg-[#124b57] disabled:cursor-wait disabled:opacity-80`}
    >
      {submitting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
      {ctaLabel}
    </button>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <title>Finalizar pedido | GM Kit Studio</title>
      <meta name="robots" content="noindex" />

      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0C3B45] hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a la tienda
      </Link>
      <h1 className="mt-3 font-bebas text-4xl tracking-wide text-[#0C3B45] sm:text-5xl">Finalizar pedido</h1>
      <p className="mt-1 text-sm text-[#546A7E]">Sin crear cuenta. Te lleva 1 minuto.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px] lg:gap-10">
        <form id="checkout-form" ref={formRef} onSubmit={onSubmit} noValidate className="space-y-8">
          {/* Honeypot: invisible para personas */}
          <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
            <label>
              No completar este campo
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>

          <fieldset className="space-y-4">
            <legend className="mb-1 font-bebas text-2xl tracking-wide text-[#0C3B45]">1. Tus datos</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="f-name" label="Nombre y apellido" error={errors.name}>
                <input id="f-name" name="name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'f-name-error' : undefined} className={inputCls} placeholder="Ej: María Pérez" />
              </Field>
              <Field id="f-phone" label="WhatsApp / teléfono" error={errors.phone} hint="Para coordinar la entrega.">
                <input id="f-phone" name="tel" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'f-phone-error' : undefined} className={inputCls} placeholder="381 624 2482" />
              </Field>
              <Field id="f-email" label="Email" optional error={errors.email}>
                <input id="f-email" name="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'f-email-error' : undefined} className={inputCls} placeholder="tu@email.com" />
              </Field>
              <Field id="f-clinic" label="Consultorio o clínica" optional>
                <input id="f-clinic" name="organization" type="text" autoComplete="organization" value={clinic} onChange={(e) => setClinic(e.target.value)} className={inputCls} placeholder="Ej: Consultorio Sur" />
              </Field>
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-1 font-bebas text-2xl tracking-wide text-[#0C3B45]">2. Entrega</legend>
            {SHIPPING.map((opt) => (
              <ChoiceCard key={opt.id} name="shipping" checked={shipping === opt.id} value={opt.id} onChange={setShipping} icon={opt.icon} title={opt.title} desc={opt.desc} />
            ))}

            {shipping === 'domicilio' && (
              <Field id="f-address" label="Dirección de entrega" error={errors.address} hint="Calle, número, localidad y referencias.">
                <input id="f-address" name="address" type="text" autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} aria-invalid={!!errors.address} aria-describedby={errors.address ? 'f-address-error' : undefined} className={inputCls} placeholder="Ej: Av. Mate de Luna 1234, San Miguel de Tucumán" />
              </Field>
            )}

            {shipping === 'sucursal' && (
              <div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="f-pickup-date" label="Día de retiro">
                    <select id="f-pickup-date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} aria-invalid={!!errors.pickup} className={inputCls}>
                      <option value="">Elegí un día</option>
                      {days.map((d) => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                  </Field>
                  <Field id="f-pickup-time" label="Horario">
                    <select id="f-pickup-time" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} aria-invalid={!!errors.pickup} className={inputCls}>
                      <option value="">Elegí un horario</option>
                      {PICKUP_TIMES.map((t) => (
                        <option key={t} value={t}>{t} hs</option>
                      ))}
                    </select>
                  </Field>
                </div>
                {errors.pickup && <p role="alert" className="mt-1 text-sm font-medium text-[#B42318]">{errors.pickup}</p>}
              </div>
            )}
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-1 font-bebas text-2xl tracking-wide text-[#0C3B45]">3. Forma de pago</legend>
            {PAYMENTS.map((opt) => (
              <ChoiceCard key={opt.id} name="payment" checked={payment === opt.id} value={opt.id} onChange={setPayment} icon={opt.icon} title={opt.title} desc={opt.desc} badge={opt.badge} />
            ))}
          </fieldset>

          <Field id="f-notes" label="Notas del pedido" optional>
            <textarea id="f-notes" name="notes" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputCls} h-auto py-3`} placeholder="Ej: necesito factura, horario de entrega preferido…" />
          </Field>

          {serverError && (
            <div role="alert" className="rounded-2xl border border-[#F3B7B1] bg-[#FDECEA] p-4 text-sm font-medium text-[#9B1C1C]">
              {serverError}{' '}
              <a href={link(`¡Hola GM Kit Studio! Tuve un problema al hacer mi pedido de ${qty} kit(s).`)} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                Escribinos por WhatsApp
              </a>
            </div>
          )}

          <div className="lg:hidden">
            {submitButton('flex w-full')}
            {slow && <p className="mt-2 text-center text-sm text-[#546A7E]" aria-live="polite">Estamos preparando tu pedido, puede demorar unos segundos…</p>}
          </div>
        </form>

        <aside className="order-first lg:order-last lg:sticky lg:top-24 lg:self-start" aria-label="Resumen del pedido">
          <div className="rounded-3xl border border-[#E1D9CC] bg-white p-5 shadow-sm">
            <h2 className="font-bebas text-2xl tracking-wide text-[#0C3B45]">Tu pedido</h2>
            <div className="mt-4 flex gap-3">
              <img src="/store/kit-contenido-160.webp" alt="" width="72" height="72" className="h-[72px] w-[72px] rounded-xl border border-[#E1D9CC] object-cover" />
              <div className="min-w-0">
                <p className="text-[15px] font-bold leading-snug text-[#0C3B45]">{product.name}</p>
                <p className="mt-0.5 text-sm text-[#546A7E]">{formatARS(product.price)} por kit</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-[#364B5D]">Cantidad</span>
              <QuantityStepper id="qty-checkout" value={qty} onChange={setQty} max={maxQty} size="sm" />
            </div>

            <dl className="mt-5 space-y-2 border-t border-[#E1D9CC] pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-[#546A7E]">Subtotal ({qty} kit{qty > 1 ? 's' : ''})</dt><dd className="font-semibold text-[#0C3B45]">{formatARS(total)}</dd></div>
              <div className="flex justify-between"><dt className="text-[#546A7E]">Envío</dt><dd className="font-semibold text-[#0C3B45]">A coordinar</dd></div>
              <div className="flex items-baseline justify-between border-t border-[#E1D9CC] pt-3"><dt className="text-base font-bold text-[#0C3B45]">Total</dt><dd className="font-bebas text-3xl text-[#0C3B45]" aria-live="polite"><AnimatedNumber value={total} /></dd></div>
            </dl>

            {submitButton('mt-5 hidden w-full lg:flex')}
            {slow && <p className="mt-2 hidden text-center text-sm text-[#546A7E] lg:block" aria-live="polite">Estamos preparando tu pedido, puede demorar unos segundos…</p>}
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#546A7E]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Tus datos se usan solo para entregar tu pedido.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Checkout;
