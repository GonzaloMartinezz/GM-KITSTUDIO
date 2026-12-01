import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';

/**
 * "Pedidos nuevos" del panel: cuenta los pedidos creados después de la última vez
 * que el administrador los marcó como vistos. La marca se guarda en este
 * navegador (localStorage); si nunca se marcó, se miran los últimos 7 días.
 */
const KEY = 'gm_orders_seen_at';
const DEFAULT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const SEEN_EVENT = 'gm:orders-seen';

export const getSeenAt = () => {
  try {
    const v = Number(localStorage.getItem(KEY));
    if (v > 0) return v;
  } catch {
    /* sin localStorage: usamos la ventana por defecto */
  }
  return Date.now() - DEFAULT_WINDOW_MS;
};

export const markOrdersSeen = (ts = Date.now()) => {
  try {
    localStorage.setItem(KEY, String(ts));
  } catch {
    /* ignorar */
  }
  window.dispatchEvent(new Event(SEEN_EVENT));
};

export const useNewOrdersCount = (intervalMs = 60000) => {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/orders/new-count', { params: { since: getSeenAt() } });
      setCount(Number(data?.count) || 0);
    } catch {
      /* si falla (sesión vencida, servidor dormido) simplemente no mostramos aviso */
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, intervalMs);
    const onVisible = () => {
      if (!document.hidden) refresh();
    };
    window.addEventListener(SEEN_EVENT, refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SEEN_EVENT, refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh, intervalMs]);

  return count;
};
