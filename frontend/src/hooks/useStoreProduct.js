import { useEffect, useState } from 'react';
import { checkoutAPI } from '../lib/api';
import { FALLBACK_PRODUCT } from '../config/store';

const CACHE_KEY = 'gm_store_product_v1';

const readCache = () => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return { ...FALLBACK_PRODUCT, ...JSON.parse(raw) };
  } catch {
    /* sin caché: usamos el respaldo */
  }
  return FALLBACK_PRODUCT;
};

/**
 * Producto de la tienda. Arranca con el último dato conocido (o el de
 * respaldo) para pintar al instante, y se actualiza con el precio/stock real.
 */
export const useStoreProduct = () => {
  const [product, setProduct] = useState(readCache);
  const [synced, setSynced] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    checkoutAPI
      .product()
      .then(({ data }) => {
        if (cancelled) return;
        setProduct((prev) => ({ ...prev, ...data }));
        setSynced(true);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        } catch {
          /* ignorar */
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { product, synced, failed };
};
