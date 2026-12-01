export const formatARS = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-AR')}`;

// Próximos N días hábiles (desde mañana) para elegir el día de retiro.
export const getNextBusinessDays = (count = 10) => {
  const days = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);
  while (days.length < count) {
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      let label = cursor.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
      label = label.charAt(0).toUpperCase() + label.slice(1);
      days.push({ value: `${y}-${m}-${d}`, label });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
};

export const formatPickupDate = (iso) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return iso || '';
  const [y, m, d] = iso.split('-').map(Number);
  const label = new Date(y, m - 1, d).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  return label.charAt(0).toUpperCase() + label.slice(1);
};
