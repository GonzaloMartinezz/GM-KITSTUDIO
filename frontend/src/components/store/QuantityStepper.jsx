import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

const MAX_DEFAULT = 500;
const HOLD_DELAY = 380; // ms antes de empezar a repetir
const HOLD_START = 130; // ms entre pasos al empezar a repetir
const HOLD_MIN = 40; //    ms entre pasos como mínimo (acelera mientras se mantiene)

/**
 * Selector de cantidad: botones − / + grandes (fáciles de tocar en el celular),
 * campo numérico editable y "mantener apretado" para subir o bajar rápido
 * (acelera solo). Con teclado funcionan Enter/Espacio en los botones y ↑/↓ en el campo.
 */
const QuantityStepper = ({ value, onChange, max, id = 'qty', size = 'lg' }) => {
  const limit = Math.max(1, Math.min(max || MAX_DEFAULT, MAX_DEFAULT));
  const valueRef = useRef(value);
  const limitRef = useRef(limit);
  const timerRef = useRef(0);
  const [bump, setBump] = useState(false);

  valueRef.current = value;
  limitRef.current = limit;

  const set = useCallback(
    (n) => {
      const v = Math.max(1, Math.min(limitRef.current, Number.isFinite(n) ? Math.round(n) : 1));
      if (v !== valueRef.current) {
        valueRef.current = v;
        onChange(v);
      }
    },
    [onChange],
  );

  const stopHold = useCallback(() => {
    clearTimeout(timerRef.current);
    timerRef.current = 0;
  }, []);

  const startHold = useCallback(
    (dir) => {
      stopHold();
      set(valueRef.current + dir);
      let interval = HOLD_START;
      const step = () => {
        const next = valueRef.current + dir;
        if (next < 1 || next > limitRef.current) return stopHold();
        set(next);
        interval = Math.max(HOLD_MIN, interval * 0.88);
        timerRef.current = setTimeout(step, interval);
        return undefined;
      };
      timerRef.current = setTimeout(step, HOLD_DELAY);
    },
    [set, stopHold],
  );

  useEffect(() => stopHold, [stopHold]);

  // Pequeño "rebote" del número cada vez que cambia.
  useEffect(() => {
    setBump(true);
    const t = setTimeout(() => setBump(false), 140);
    return () => clearTimeout(t);
  }, [value]);

  const btn = size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  const holdProps = (dir) => ({
    onPointerDown: (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      startHold(dir);
    },
    onPointerUp: stopHold,
    onPointerLeave: stopHold,
    onPointerCancel: stopHold,
    onContextMenu: (e) => e.preventDefault(),
    // Enter / Espacio (detail 0): el puntero ya se maneja en onPointerDown.
    onClick: (e) => {
      if (e.detail === 0) set(valueRef.current + dir);
    },
  });

  return (
    <div className="inline-flex touch-manipulation select-none items-center rounded-full border border-[#CFC6B6] bg-white" role="group" aria-label="Cantidad de kits">
      <button
        type="button"
        {...holdProps(-1)}
        disabled={value <= 1}
        aria-label="Restar un kit"
        className={`${btn} inline-flex items-center justify-center rounded-full text-[#0C3B45] transition-colors hover:bg-[#F1ECE1] active:bg-[#E4DDCD] disabled:opacity-35`}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min="1"
        max={limit}
        value={value}
        onChange={(e) => set(parseInt(e.target.value, 10))}
        onFocus={(e) => e.target.select()}
        aria-label="Cantidad de kits"
        className={`w-14 bg-transparent text-center text-lg font-semibold text-[#0C3B45] outline-none transition-transform duration-150 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${bump ? 'scale-125' : 'scale-100'}`}
      />
      <button
        type="button"
        {...holdProps(1)}
        disabled={value >= limit}
        aria-label="Sumar un kit"
        className={`${btn} inline-flex items-center justify-center rounded-full text-[#0C3B45] transition-colors hover:bg-[#F1ECE1] active:bg-[#E4DDCD] disabled:opacity-35`}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

export default QuantityStepper;
