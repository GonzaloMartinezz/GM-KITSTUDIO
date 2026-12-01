import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Inbox, Phone, Mail, MessageCircle, MapPin, CalendarClock, CreditCard, StickyNote,
  RefreshCw, CheckCheck, Building2, User, Package,
} from 'lucide-react';
import { api, ordersAPI } from '../../lib/api';
import { getSeenAt, markOrdersSeen } from '../../hooks/useNewOrders';

const fmtMoney = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-AR')}`;

const STATUSES = [
  { id: 'pendiente', label: 'Pendiente', pill: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'confirmado', label: 'Confirmado', pill: 'bg-sky-50 text-sky-700 border-sky-200' },
  { id: 'pagado', label: 'Pagado', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'enviado', label: 'Enviado', pill: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'entregado', label: 'Entregado', pill: 'bg-slate-100 text-slate-700 border-slate-200' },
  { id: 'cancelado', label: 'Cancelado', pill: 'bg-red-50 text-red-700 border-red-200' },
];
const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s]));

const FILTERS = [
  { id: 'curso', label: 'En curso', match: (s) => !['entregado', 'cancelado'].includes(s) },
  { id: 'pendientes', label: 'Pendientes', match: (s) => ['pendiente', 'confirmado'].includes(s) },
  { id: 'pagado', label: 'Pagados', match: (s) => s === 'pagado' },
  { id: 'enviado', label: 'Enviados', match: (s) => s === 'enviado' },
  { id: 'entregado', label: 'Entregados', match: (s) => s === 'entregado' },
  { id: 'cancelado', label: 'Cancelados', match: (s) => s === 'cancelado' },
  { id: 'todos', label: 'Todos', match: () => true },
];

const PAYMENT_LABELS = {
  mercadopago: 'Mercado Pago',
  transferencia: 'Transferencia',
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
};

const MP_STATUS_LABELS = {
  approved: 'Acreditado',
  in_process: 'En proceso',
  pending: 'Pendiente',
  rejected: 'Rechazado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
  charged_back: 'Contracargo',
};

const SHIPPING_LABELS = {
  domicilio: 'Envío a domicilio',
  sucursal: 'Retiro',
  acordar: 'Entrega a coordinar',
};

const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });

const fmtPickupDate = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('/') : iso || '');

const timeAgo = (iso) => {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'recién';
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} d`;
};

// Link a WhatsApp solo cuando el número se puede normalizar con certeza.
const whatsappLink = (phone) => {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('54')) {
    if (!d.startsWith('549') && d.length === 12) d = `549${d.slice(2)}`;
  } else {
    d = d.replace(/^0/, '');
    if (d.length === 10) d = `549${d}`;
    else return null;
  }
  return d.length >= 12 && d.length <= 13 ? `https://wa.me/${d}` : null;
};

const Field = ({ icon: Icon, label, children }) => (
  <div className="flex items-start gap-2.5 min-w-0">
    <Icon size={15} className="mt-0.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
    <div className="min-w-0">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#94A3B8]">{label}</div>
      <div className="text-sm font-semibold text-[#0F172A] wrap-break-word">{children}</div>
    </div>
  </div>
);

const OrderCard = ({ order, isNew, busy, onStatusChange }) => {
  const items = order.items || [];
  const kits = items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
  const name = order.customerName || order.user?.name || 'Cliente';
  const phone = order.customerPhone || order.user?.phone || '';
  const email = order.customerEmail || order.user?.email || '';
  const clinic = order.customerClinic || order.user?.clinicName || '';
  const wa = whatsappLink(phone);
  const status = STATUS_BY_ID[order.status] || STATUS_BY_ID.pendiente;
  const mpStatus = order.payment?.status;
  const notes = (order.notes || '').trim();

  return (
    <article
      className={`rounded-2xl border bg-white p-4 shadow-xs sm:p-5 ${isNew ? 'border-[#10B981] ring-2 ring-[#10B981]/20' : 'border-[#E5E7EB]'}`}
      aria-label={`Pedido ${order.orderNumber}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A]">{order.orderNumber}</h2>
            {isNew && (
              <span className="rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Nuevo</span>
            )}
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${status.pill}`}>{status.label}</span>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {fmtDateTime(order.createdAt)} · {timeAgo(order.createdAt)}
          </p>
        </div>
        <div className="text-right">
          <div className="text-xl font-extrabold text-[#0C3B45]">{fmtMoney(order.totalAmount)}</div>
          <div className="text-xs text-[#64748B]">{kits} kit{kits === 1 ? '' : 's'}</div>
        </div>
      </header>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field icon={User} label="Cliente">{name}</Field>
        <Field icon={Building2} label="Clínica / consultorio">{clinic || '—'}</Field>
        <Field icon={Phone} label="Teléfono">
          {phone ? (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="underline-offset-2 hover:underline">{phone}</a>
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-[#047857] hover:underline">
                  <MessageCircle size={13} aria-hidden="true" /> WhatsApp
                </a>
              )}
            </span>
          ) : '—'}
        </Field>
        <Field icon={Mail} label="Email">
          {email ? <a href={`mailto:${email}`} className="underline-offset-2 hover:underline">{email}</a> : '—'}
        </Field>
        <Field icon={Package} label="Pedido">
          {items.length === 0 ? '—' : (
            <ul className="space-y-0.5">
              {items.map((i, idx) => (
                <li key={idx}>
                  {i.quantity} × {i.productName || i.product?.name || 'Producto'}
                  <span className="font-medium text-[#64748B]"> · {fmtMoney(i.priceAtPurchase)} c/u</span>
                </li>
              ))}
            </ul>
          )}
        </Field>
        <Field icon={CreditCard} label="Pago">
          {PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod || '—'}
          {order.paymentMethod === 'mercadopago' && (
            <span className="font-medium text-[#64748B]"> · {MP_STATUS_LABELS[mpStatus] || 'Sin pagar todavía'}</span>
          )}
        </Field>
        <Field icon={order.shippingMethod === 'sucursal' ? CalendarClock : MapPin} label="Entrega">
          {SHIPPING_LABELS[order.shippingMethod] || 'A coordinar'}
          {order.shippingMethod === 'domicilio' && (
            <div className="font-medium text-[#475569]">{order.shippingAddress || 'Sin dirección cargada'}</div>
          )}
          {order.shippingMethod === 'sucursal' && (
            <div className="font-medium text-[#475569]">
              {[fmtPickupDate(order.pickupDate), order.pickupTime && `${order.pickupTime} hs`].filter(Boolean).join(' a las ') || 'Sin día/horario'}
            </div>
          )}
        </Field>
        {notes && (
          <div className="sm:col-span-2">
            <Field icon={StickyNote} label="Notas del cliente">
              <span className="whitespace-pre-wrap font-medium">{notes}</span>
            </Field>
          </div>
        )}
      </div>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
          Estado
          <select
            value={order.status}
            disabled={busy}
            onChange={(e) => onStatusChange(order, e.target.value)}
            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#0F172A] disabled:opacity-50"
          >
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>
        {busy && <span className="text-xs text-[#64748B]">Guardando…</span>}
      </footer>
    </article>
  );
};

const AdminPedidos = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('curso');
  const [busyId, setBusyId] = useState(null);
  const [seenAt, setSeenAt] = useState(() => getSeenAt());
  const mounted = useRef(true);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await ordersAPI.list({ limit: 100 });
      if (!mounted.current) return;
      setOrders(data.orders || []);
      setError('');
    } catch (err) {
      if (!mounted.current) return;
      setError(err?.response?.data?.message || 'No pudimos cargar los pedidos. Reintentá en unos segundos.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load(true);
    }, 45000);
    return () => {
      mounted.current = false;
      clearInterval(timer);
      // Al salir de la pantalla, lo que se vio ya no cuenta como "nuevo".
      markOrdersSeen();
    };
  }, [load]);

  const changeStatus = async (order, status) => {
    if (status === order.status) return;
    if (status === 'cancelado' && !window.confirm(`¿Cancelar el pedido ${order.orderNumber}? Los kits vuelven al stock.`)) return;
    setBusyId(order._id);
    try {
      const { data } = await api.patch(`/orders/${order._id}/status`, { status });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? { ...o, ...data } : o)));
      setError('');
    } catch (err) {
      setError(err?.response?.data?.message || 'No se pudo cambiar el estado del pedido.');
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, orders.filter((o) => f.match(o.status)).length])),
    [orders]
  );
  const visible = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter) || FILTERS[0];
    return orders.filter((o) => f.match(o.status));
  }, [orders, filter]);

  const isNew = (o) => o.status !== 'cancelado' && new Date(o.createdAt).getTime() > seenAt;
  const newCount = orders.filter(isNew).length;

  const markAllSeen = () => {
    const now = Date.now();
    markOrdersSeen(now);
    setSeenAt(now);
  };

  return (
    <div className="flex min-h-full w-full flex-col pb-12 font-geist">
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            <Inbox size={26} className="text-[#0C3B45]" aria-hidden="true" /> Pedidos
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Todo lo que carga el cliente al comprar: contacto, entrega, pago y notas. Se actualiza solo cada 45 segundos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {newCount > 0 && (
            <button
              type="button"
              onClick={markAllSeen}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#10B981]/40 bg-[#ECFDF5] px-4 py-2.5 text-sm font-bold text-[#047857] transition-colors hover:bg-[#D1FAE5]"
            >
              <CheckCheck size={16} aria-hidden="true" /> Marcar {newCount} como visto{newCount === 1 ? '' : 's'}
            </button>
          )}
          <button
            type="button"
            onClick={() => load()}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-bold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden="true" /> Actualizar
          </button>
        </div>
      </div>

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filtrar pedidos por estado">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              filter === f.id ? 'border-[#0C3B45] bg-[#0C3B45] text-white' : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]'
            }`}
          >
            {f.label} <span className="opacity-70">({counts[f.id] ?? 0})</span>
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>
      )}

      {loading && orders.length === 0 ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0C3B45] border-t-transparent" />
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center">
          <Inbox size={32} className="mx-auto mb-3 text-[#94A3B8]" aria-hidden="true" />
          <p className="font-bold text-[#0F172A]">No hay pedidos en esta vista</p>
          <p className="mt-1 text-sm text-[#64748B]">Cuando alguien compre en la tienda, el pedido aparece acá con todos sus datos.</p>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {visible.map((order) => (
            <OrderCard
              key={order._id}
              order={order}
              isNew={isNew(order)}
              busy={busyId === order._id}
              onStatusChange={changeStatus}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminPedidos;
