/**
 * Analítica opcional y liviana. No carga NADA hasta que definas los IDs en
 * Vercel (Environment Variables):
 *   VITE_GA_ID          → Google Analytics 4 (ej: G-XXXXXXXXXX)
 *   VITE_META_PIXEL_ID  → Pixel de Meta (Instagram/Facebook Ads)
 * Los scripts se cargan recién cuando el navegador está inactivo, para no
 * frenar la carga de la tienda.
 */
const GA_ID = import.meta.env.VITE_GA_ID;
const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID;

let started = false;

const loadScript = (src) => {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
};

const start = () => {
  if (started || typeof window === 'undefined') return;
  started = true;

  if (GA_ID) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
  }

  if (PIXEL_ID) {
    /* eslint-disable */
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
  }
};

export const initAnalytics = () => {
  if (!GA_ID && !PIXEL_ID) return;
  const run = () => start();
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2000);
};

const META_EVENT = {
  view_item: 'ViewContent',
  begin_checkout: 'InitiateCheckout',
  add_payment_info: 'AddPaymentInfo',
  purchase: 'Purchase',
  contact: 'Contact',
};

/**
 * Registra un evento de la tienda. Nombres estándar de GA4:
 * view_item, begin_checkout, add_payment_info, purchase, contact.
 * params: { value, currency, quantity, transaction_id, method }
 */
export const track = (event, params = {}) => {
  try {
    const value = Number(params.value) || undefined;
    if (window.gtag) {
      window.gtag('event', event, {
        currency: 'ARS',
        ...params,
        ...(params.quantity ? { items: [{ item_id: 'GM-KIT-001', item_name: 'Kit Odontológico Completo', quantity: params.quantity, price: value && params.quantity ? value / params.quantity : undefined }] } : {}),
      });
    }
    if (window.fbq && META_EVENT[event]) {
      window.fbq('track', META_EVENT[event], {
        currency: 'ARS',
        ...(value ? { value } : {}),
        ...(params.quantity ? { num_items: params.quantity, content_type: 'product' } : {}),
      });
    }
  } catch {
    /* la analítica nunca debe romper la tienda */
  }
};
