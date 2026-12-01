/**
 * Aviso de pedidos por email al dueño del negocio.
 *
 * Usa la API HTTP de Resend (https://resend.com): funciona en Render gratis
 * (que bloquea el SMTP saliente) y no necesita instalar ninguna dependencia.
 *
 * Variables de entorno (se cargan en el panel de Render, nunca en el código):
 *   RESEND_API_KEY       API key de Resend (empieza con "re_"). Sin ella no se envía nada.
 *   ORDER_NOTIFY_EMAIL   A dónde llegan los avisos. Acepta varios separados por coma.
 *                        Si no está, usa ADMIN_EMAIL.
 *   ORDER_EMAIL_FROM     Remitente. Por defecto "GM Kit Studio <onboarding@resend.dev>"
 *                        (con ese remitente de prueba, Resend solo entrega al email con
 *                        el que se creó la cuenta de Resend).
 *
 * El aviso NUNCA bloquea ni rompe la compra: se dispara "en segundo plano" y
 * cualquier error se registra en el log y se ignora.
 */

const PAYMENT_LABELS = {
  mercadopago: 'Mercado Pago',
  transferencia: 'Transferencia bancaria',
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
};

const SHIPPING_LABELS = {
  domicilio: 'Envío a domicilio',
  sucursal: 'Retiro',
  acordar: 'Entrega a coordinar con el cliente',
};

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const money = (n) => `$${String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

const fmtDateTime = (date) => {
  try {
    return new Date(date).toLocaleString('es-AR', {
      timeZone: 'America/Argentina/Tucuman',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return String(date || '');
  }
};

const fmtPickupDate = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('/') : iso || '');

// Link directo a WhatsApp del cliente (solo si el número se puede normalizar con certeza).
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

const getAdminUrl = () => {
  const first = (process.env.CLIENT_URL || '').split(',').map((u) => u.trim()).filter(Boolean)[0];
  return `${(first || 'http://localhost:5173').replace(/\/+$/, '')}/admin/pedidos`;
};

const paymentStateLabel = (order, event) => {
  if (event === 'paid') return 'Pagado — Mercado Pago acreditó el pago';
  switch (order.paymentMethod) {
    case 'mercadopago':
      return 'Pendiente — el cliente todavía no completó el pago en Mercado Pago';
    case 'transferencia':
      return 'Pendiente — esperar la transferencia del cliente';
    case 'efectivo':
      return 'Pendiente — se cobra en efectivo';
    default:
      return 'Pendiente';
  }
};

const deliveryLines = (order) => {
  const method = SHIPPING_LABELS[order.shippingMethod] || 'A coordinar';
  if (order.shippingMethod === 'domicilio') {
    return { label: method, detail: order.shippingAddress || 'Sin dirección cargada' };
  }
  if (order.shippingMethod === 'sucursal') {
    const when = [fmtPickupDate(order.pickupDate), order.pickupTime && `${order.pickupTime} hs`].filter(Boolean).join(' a las ');
    return { label: method, detail: when || 'Sin día/horario cargado' };
  }
  return { label: method, detail: '' };
};

const buildOrderEmail = (order, event = 'created') => {
  const paid = event === 'paid';
  const items = order.items || [];
  const kits = items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
  const total = money(order.totalAmount);
  const when = fmtDateTime(order.createdAt);
  const wa = whatsappLink(order.customerPhone);
  const delivery = deliveryLines(order);
  const adminUrl = getAdminUrl();
  const payMethod = PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod || '—';
  const payState = paymentStateLabel(order, event);
  const notes = (order.notes || '').trim();

  const subject = paid
    ? `Pago acreditado — Pedido ${order.orderNumber} · ${total}`
    : `Nuevo pedido ${order.orderNumber} · ${kits} kit${kits === 1 ? '' : 's'} · ${total}`;

  // ---- Texto plano ----
  const text = [
    paid ? `PAGO ACREDITADO — Pedido ${order.orderNumber}` : `NUEVO PEDIDO ${order.orderNumber}`,
    `Fecha: ${when}`,
    '',
    'CLIENTE',
    `Nombre: ${order.customerName || '—'}`,
    order.customerClinic ? `Clínica / consultorio: ${order.customerClinic}` : null,
    `Teléfono: ${order.customerPhone || '—'}${wa ? ` (WhatsApp: ${wa})` : ''}`,
    order.customerEmail ? `Email: ${order.customerEmail}` : null,
    '',
    'PEDIDO',
    ...items.map((i) => `- ${i.productName || 'Producto'} × ${i.quantity} a ${money(i.priceAtPurchase)} = ${money((i.priceAtPurchase || 0) * (i.quantity || 0))}`),
    `TOTAL: ${total}`,
    '',
    'PAGO',
    `Método: ${payMethod}`,
    `Estado: ${payState}`,
    '',
    'ENTREGA',
    delivery.label + (delivery.detail ? `: ${delivery.detail}` : ''),
    notes ? '' : null,
    notes ? 'NOTAS DEL CLIENTE' : null,
    notes ? notes : null,
    '',
    `Ver en el panel: ${adminUrl}`,
  ].filter((l) => l !== null).join('\n');

  // ---- HTML ----
  const row = (label, valueHtml) =>
    valueHtml
      ? `<tr><td style="padding:6px 14px 6px 0;color:#64748B;font-size:13px;vertical-align:top;white-space:nowrap">${esc(label)}</td><td style="padding:6px 0;color:#0F172A;font-size:14px;font-weight:600;word-break:break-word">${valueHtml}</td></tr>`
      : '';

  const section = (title, rowsHtml) =>
    `<div style="margin-top:22px"><div style="font-size:11px;letter-spacing:.08em;font-weight:700;color:#0C3B45;text-transform:uppercase;border-bottom:1px solid #E2E8F0;padding-bottom:6px;margin-bottom:6px">${esc(title)}</div><table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse">${rowsHtml}</table></div>`;

  const itemsHtml = items
    .map((i) => {
      const sub = money((i.priceAtPurchase || 0) * (i.quantity || 0));
      return `<tr><td style="padding:8px 0;font-size:14px;color:#0F172A;font-weight:600">${esc(i.productName || 'Producto')}<div style="font-weight:400;color:#64748B;font-size:12px">${esc(i.quantity)} × ${esc(money(i.priceAtPurchase))}</div></td><td style="padding:8px 0;font-size:14px;color:#0F172A;font-weight:700;text-align:right;white-space:nowrap">${esc(sub)}</td></tr>`;
    })
    .join('');

  const html = `<!doctype html><html lang="es"><body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:20px 12px">
  <div style="background:${paid ? '#047857' : '#0C3B45'};color:#fff;border-radius:14px 14px 0 0;padding:20px 22px">
    <div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.8">${paid ? 'Pago acreditado' : 'Nuevo pedido'}</div>
    <div style="font-size:26px;font-weight:800;margin-top:2px">${esc(order.orderNumber)} · ${esc(total)}</div>
    <div style="font-size:13px;opacity:.85;margin-top:2px">${esc(when)} · ${esc(kits)} kit${kits === 1 ? '' : 's'}</div>
  </div>
  <div style="background:#fff;border-radius:0 0 14px 14px;padding:6px 22px 24px;border:1px solid #E2E8F0;border-top:0">
    ${section(
      'Cliente',
      row('Nombre', esc(order.customerName || '—')) +
        row('Clínica', order.customerClinic ? esc(order.customerClinic) : '') +
        row('Teléfono', `${esc(order.customerPhone || '—')}${wa ? ` &nbsp;<a href="${esc(wa)}" style="color:#0C3B45;font-weight:700">Abrir WhatsApp</a>` : ''}`) +
        row('Email', order.customerEmail ? `<a href="mailto:${esc(order.customerEmail)}" style="color:#0C3B45">${esc(order.customerEmail)}</a>` : '')
    )}
    <div style="margin-top:22px"><div style="font-size:11px;letter-spacing:.08em;font-weight:700;color:#0C3B45;text-transform:uppercase;border-bottom:1px solid #E2E8F0;padding-bottom:6px">Pedido</div>
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse">${itemsHtml}
        <tr><td style="padding:10px 0 0;border-top:1px solid #E2E8F0;font-size:15px;font-weight:800;color:#0F172A">Total</td><td style="padding:10px 0 0;border-top:1px solid #E2E8F0;font-size:18px;font-weight:800;color:#0C3B45;text-align:right">${esc(total)}</td></tr>
      </table></div>
    ${section('Pago', row('Método', esc(payMethod)) + row('Estado', esc(payState)))}
    ${section('Entrega', row('Modalidad', esc(delivery.label)) + row(order.shippingMethod === 'sucursal' ? 'Día y horario' : 'Dirección', delivery.detail ? esc(delivery.detail) : ''))}
    ${notes ? section('Notas del cliente', `<tr><td style="padding:6px 0;font-size:14px;color:#0F172A;white-space:pre-wrap;word-break:break-word">${esc(notes)}</td></tr>`) : ''}
    <div style="margin-top:26px;text-align:center"><a href="${esc(adminUrl)}" style="display:inline-block;background:#0C3B45;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px">Abrir en el panel</a></div>
  </div>
  <div style="text-align:center;color:#94A3B8;font-size:11px;margin-top:12px">GM Kit Studio · aviso automático de la tienda</div>
</div></body></html>`;

  return { subject, html, text };
};

let warnedNotConfigured = false;

const sendOrderEmail = async (order, { event = 'created' } = {}) => {
  const apiKey = process.env.RESEND_API_KEY;
  const to = (process.env.ORDER_NOTIFY_EMAIL || process.env.ADMIN_EMAIL || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);

  if (!apiKey || to.length === 0) {
    if (!warnedNotConfigured) {
      warnedNotConfigured = true;
      console.warn('⚠️  Aviso de pedidos por email desactivado: falta RESEND_API_KEY o ORDER_NOTIFY_EMAIL.');
    }
    return { sent: false, reason: 'not_configured' };
  }

  const { subject, html, text } = buildOrderEmail(order, event);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ORDER_EMAIL_FROM || 'GM Kit Studio <onboarding@resend.dev>',
        to,
        subject,
        html,
        text,
        ...(order.customerEmail ? { reply_to: order.customerEmail } : {}),
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.error(`❌ Resend rechazó el aviso del pedido ${order.orderNumber} (${res.status}): ${detail.slice(0, 300)}`);
      return { sent: false, reason: `http_${res.status}` };
    }
    return { sent: true };
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Dispara el aviso sin esperar y sin lanzar nunca una excepción.
 * event: 'created' (pedido nuevo) | 'paid' (Mercado Pago acreditó el pago)
 */
const notifyOrder = (order, opts) => {
  try {
    sendOrderEmail(order, opts).catch((err) => {
      console.error(`❌ No se pudo enviar el aviso del pedido ${order?.orderNumber}:`, err?.message || err);
    });
  } catch (err) {
    console.error('❌ Error preparando el aviso de pedido:', err?.message || err);
  }
};

module.exports = { notifyOrder, sendOrderEmail, buildOrderEmail };
