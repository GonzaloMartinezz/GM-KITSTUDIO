import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Mail, MapPin } from 'lucide-react';
import { useWhatsApp } from '../../hooks/useWhatsApp';
import { CONTACT_EMAIL, CITY } from '../../config/store';

const StoreFooter = () => {
  const { number, link } = useWhatsApp();
  const pretty = number.length === 13 ? `+${number.slice(0, 2)} ${number[2]} ${number.slice(3, 6)} ${number.slice(6, 9)}-${number.slice(9)}` : `+${number}`;

  return (
    <footer className="bg-[#0C3B45] text-[#DDF1EF]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-bebas text-3xl leading-none tracking-wide text-white">GM KIT STUDIO</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#DDF1EF]/80">
            Kits quirúrgicos descartables y estériles para consultorios odontológicos en Tucumán y el NOA.
          </p>
        </div>

        <div>
          <h2 className="font-bebas text-xl tracking-wide text-white">Contacto</h2>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li>
              <a href={link('¡Hola GM Kit Studio! Quiero más información sobre el kit quirúrgico.')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-white">
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> WhatsApp {pretty}
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT_EMAIL}?subject=Consulta%20GM%20Kit%20Studio`} className="inline-flex items-center gap-2 break-all hover:text-white">
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" /> {CONTACT_EMAIL}
              </a>
            </li>
            <li className="inline-flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {CITY}
            </li>
          </ul>
        </div>

        <div>
          <h2 className="font-bebas text-xl tracking-wide text-white">Comprar</h2>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li><a href="/#comprar" className="hover:text-white">Ver el kit</a></li>
            <li><Link to="/checkout" className="hover:text-white">Finalizar pedido</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-[#DDF1EF]/70 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} GM Kit Studio. Todos los derechos reservados.</p>
          <Link to="/login" className="hover:text-white">Acceso administrador</Link>
        </div>
      </div>
    </footer>
  );
};

export default StoreFooter;
