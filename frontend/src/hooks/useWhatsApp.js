import { useCallback } from 'react';
import { useSettings } from '../context/SettingsContext';
import { WHATSAPP_FALLBACK } from '../config/store';

/**
 * Link de WhatsApp. Usa el número cargado en el panel (Configuración) si es
 * válido; si todavía tiene el valor de ejemplo, usa el número de respaldo.
 */
export const useWhatsApp = () => {
  const { settings } = useSettings();
  const raw = String(settings?.whatsappNumber || '').replace(/\D/g, '');
  const looksReal = !/x/i.test(String(settings?.whatsappNumber || '')) && raw.length >= 10 && raw.length <= 15;
  const number = looksReal ? raw : WHATSAPP_FALLBACK;

  const link = useCallback(
    (message) => `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`,
    [number]
  );

  return { number, link };
};
