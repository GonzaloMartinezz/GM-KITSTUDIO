import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useWhatsApp } from '../../hooks/useWhatsApp';
import { track } from '../../lib/analytics';

const StoreHeader = () => {
  const { link } = useWhatsApp();

  return (
    <>
      <div className="bg-[#0C3B45] text-[#DDF1EF] text-center text-xs sm:text-[13px] font-medium px-4 py-2">
        <span className="sm:hidden">Envíos en Tucumán y NOA · Sin crear cuenta</span>
        <span className="hidden sm:inline">Envíos en Tucumán y NOA · Pagá con Mercado Pago, transferencia o efectivo · Sin crear cuenta</span>
      </div>
      <header className="sticky top-0 z-40 border-b border-[#E1D9CC] bg-white/95 backdrop-blur supports-backdrop-filter:bg-white/85">
        <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5" aria-label="GM Kit Studio, ir al inicio">
            <img src="/images/LOGOia.png" alt="" width="36" height="36" className="h-9 w-9 rounded-lg object-contain" />
            <span className="font-bebas text-2xl leading-none tracking-wide text-[#0C3B45]">GM KIT STUDIO</span>
          </Link>

          <a
            href={link('¡Hola GM Kit Studio! Quiero hacer una consulta sobre el kit quirúrgico.')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('contact', { method: 'whatsapp_header' })}
            className="inline-flex items-center gap-2 rounded-full border border-[#0C3B45]/20 bg-white px-3.5 py-2 text-sm font-semibold text-[#0C3B45] transition-colors hover:bg-[#0C3B45] hover:text-white"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Consultar por WhatsApp</span>
            <span className="sm:hidden">WhatsApp</span>
          </a>
        </div>
      </header>
    </>
  );
};

export default StoreHeader;
