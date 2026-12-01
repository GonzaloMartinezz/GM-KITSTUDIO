import React from 'react';
import { Minus, Plus } from 'lucide-react';

const MAX_DEFAULT = 500;

/**
 * Selector de cantidad accesible: botones − / + grandes (fáciles de tocar en
 * el celular) y un campo numérico que también se puede escribir.
 */
const QuantityStepper = ({ value, onChange, max, id = 'qty', size = 'lg' }) => {
  const limit = Math.max(1, Math.min(max || MAX_DEFAULT, MAX_DEFAULT));
  const set = (n) => {
    const v = Math.max(1, Math.min(limit, Number.isFinite(n) ? Math.round(n) : 1));
    onChange(v);
  };
  const btn = size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';

  return (
    <div className="inline-flex items-center rounded-full border border-[#CFC6B6] bg-white" role="group" aria-label="Cantidad de kits">
      <button
        type="button"
        onClick={() => set(value - 1)}
        disabled={value <= 1}
        aria-label="Restar un kit"
        className={`${btn} inline-flex items-center justify-center rounded-full text-[#0C3B45] transition-colors hover:bg-[#F1ECE1] disabled:opacity-35`}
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
        className="w-14 bg-transparent text-center text-lg font-semibold text-[#0C3B45] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => set(value + 1)}
        disabled={value >= limit}
        aria-label="Sumar un kit"
        className={`${btn} inline-flex items-center justify-center rounded-full text-[#0C3B45] transition-colors hover:bg-[#F1ECE1] disabled:opacity-35`}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

export default QuantityStepper;
