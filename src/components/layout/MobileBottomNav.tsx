import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { House, CalendarBlank, Ticket, Wine, WhatsappLogo } from '@phosphor-icons/react';

export function MobileBottomNav() {
  const location = useLocation();
  const currentPath = location.pathname;

  // Ocultar em páginas de operação interna, checkout ou espelhamento
  if (
    currentPath.startsWith('/pdv') || 
    currentPath.startsWith('/painel') || 
    currentPath === '/checkout' ||
    currentPath === '/pdv/espelho'
  ) {
    return null;
  }

  const navItems = [
    { label: 'Início', path: '/', icon: House },
    { label: 'Agenda', path: '/agenda', icon: CalendarBlank },
    { label: 'Ingressos', path: '/voucher', icon: Ticket },
    { label: 'Cardápio', path: '/cardapio', icon: Wine },
  ];

  return (
    <nav 
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-black/90 backdrop-blur-xl border-t border-white/10 px-2 py-1.5 pb-safe select-none shadow-[0_-8px_25px_rgba(0,0,0,0.8)]"
      aria-label="Navegação rápida móvel"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = currentPath === item.path || (item.path !== '/' && currentPath.startsWith(item.path));
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center py-1 px-3 min-w-[56px] min-h-[48px] rounded-xl transition-all duration-200 active:scale-[0.92] ${
                isActive 
                  ? 'text-[#d10a0a]' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <div className="relative">
                <Icon 
                  size={22} 
                  weight={isActive ? 'fill' : 'regular'} 
                  className={`transition-transform duration-200 ${isActive ? 'scale-110 drop-shadow-[0_0_8px_rgba(209, 10, 10,0.5)]' : ''}`}
                />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-[#d10a0a] rounded-full shadow-[0_0_4px_#d10a0a]"></span>
                )}
              </div>
              <span className={`text-[10px] font-oswald uppercase tracking-wider mt-1 transition-colors ${
                isActive ? 'font-bold text-[#d10a0a]' : 'text-gray-400'
              }`}>
                {item.label}
              </span>
            </Link>
          );
        })}

        {/* Botão de Ação Rápida WhatsApp */}
        <a
          href="https://wa.me/5511963517102?text=Ol%C3%A1%2C%20gostaria%20de%20informa%C3%A7%C3%B5es%20sobre%20o%20Upgrade%20Club"
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center py-1 px-3 min-w-[56px] min-h-[48px] rounded-xl text-gray-400 hover:text-[#25D366] active:scale-[0.92] transition-all duration-200"
          aria-label="Contato direto no WhatsApp"
        >
          <div className="relative">
            <WhatsappLogo size={22} weight="fill" className="text-[#25D366] drop-shadow-[0_0_6px_rgba(37,211,102,0.4)]" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-[#25D366] rounded-full border border-black animate-pulse"></span>
          </div>
          <span className="text-[10px] font-oswald uppercase tracking-wider mt-1 text-gray-400">
            Contato
          </span>
        </a>
      </div>
    </nav>
  );
}
