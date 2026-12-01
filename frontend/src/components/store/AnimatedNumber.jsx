import React, { useEffect, useRef, useState } from 'react';
import { formatARS } from '../../lib/format';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Muestra un importe en pesos que "corre" suavemente hasta el nuevo valor cuando
 * cambia (ej. al sumar kits). Para lectores de pantalla solo se anuncia el valor
 * final (sr-only); la animación es puramente visual (aria-hidden).
 */
const AnimatedNumber = ({ value, duration = 380, className = '' }) => {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);
  const rafRef = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion() || fromRef.current === value) {
      fromRef.current = value;
      setShown(value);
      return undefined;
    }
    const from = fromRef.current;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      const current = from + (value - from) * eased;
      fromRef.current = current;
      setShown(current);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration]);

  return (
    <span className={className}>
      <span aria-hidden="true" className="tabular-nums">{formatARS(shown)}</span>
      <span className="sr-only">{formatARS(value)}</span>
    </span>
  );
};

export default AnimatedNumber;
