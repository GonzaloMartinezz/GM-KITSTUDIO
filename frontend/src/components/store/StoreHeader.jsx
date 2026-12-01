import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, LayoutDashboard, LogOut, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWhatsApp } from '../../hooks/useWhatsApp';
import { track } from '../../lib/analytics';

/**
 * Barra solo para el administrador con sesión iniciada (como la de Shopify):
 * acceso directo al panel y cierre de sesión. Los clientes nunca la ven.
 */
const AdminBar = () => {
  const { isAdmin, logout } = useAuth();
  if (!isAdmin) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-[#EBCB7A] bg-[#FFF4DB] px-4 py-1.5 text-xs font-medium text-[#6B4500] sm:text-[13px]">
      <span>Estás viendo la tienda como administrador</span>
      <Link to="/admin" className="inline-flex items-center gap-1.5 font-bold underline-offset-2 hover:underline">
        <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" /> Ir al panel
      </Link>
      <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 font-bold underline-offset-2 hover:underline">
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Cerrar sesión
      </button>
    </div>
  );
};

/**
 * Acceso al panel — es solo para el dueño del negocio (los clientes compran sin
 * cuenta). Se oculta cuando el administrador ya tiene la sesión iniciada: en ese
 * caso aparece la barra amarilla de arriba.
 */
const AdminLoginButton = () => {
  const { isAdmin } = useAuth();
  if (isAdmin) return null;
  return (
    <Link
      to="/login"
      aria-label="Iniciar sesión (solo administrador)"
      title="Iniciar sesión (solo administrador)"
      className="inline-flex h-10 items-center gap-2 rounded-full border border-transparent px-3 text-sm font-semibold text-[#0C3B45]/75 transition-colors hover:border-[#0C3B45]/20 hover:bg-[#0C3B45]/5 hover:text-[#0C3B45]"
    >
      <LogIn className="h-4 w-4" aria-hidden="true" />
      <span className="hidden sm:inline">Ingresar</span>
    </Link>
  );
};

const StoreHeader = () => {
  const { link } = useWhatsApp();

  return (
    <>
      <AdminBar />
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

          <div className="flex items-center gap-1.5 sm:gap-2">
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
          <AdminLoginButton />
          </div>
        </div>
      </header>
    </>
  );
};

export default StoreHeader;
