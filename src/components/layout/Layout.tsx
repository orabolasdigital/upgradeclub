import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { WhatsAppWidget } from '../WhatsAppWidget';
import { Headset } from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'motion/react';
import { useThemeConfig } from '../../contexts/ThemeContext';
import { CookieConsent } from '../CookieConsent';
import { ContentProtection } from '../ContentProtection';
import { resolveHorizontalWhiteLogo } from '../../data/assets';

interface LayoutProps {
  children: React.ReactNode;
}

const getTransitionVariants = (type: string) => {
  switch (type) {
    case 'horizontal':
      return {
        initial: { opacity: 0, x: 50 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -50 }
      };
    case 'vertical':
      return {
        initial: { opacity: 0, y: 50 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -50 }
      };
    case 'crossfade':
    case 'out-in':
    default:
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 }
      };
  }
};

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isPainelSubdomain = typeof window !== 'undefined' && (
    window.location.hostname === 'painel.upgradeclub.com.br' || 
    window.location.search.includes('subdomain=painel') ||
    (typeof localStorage !== 'undefined' && localStorage.getItem('simulate_subdomain') === 'painel')
  );

  const isPDV = location.pathname.startsWith('/pdv');
  const isAdmin = location.pathname.startsWith('/painel') || isPainelSubdomain;
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
    return typeof window !== 'undefined' && sessionStorage.getItem('adminAuth') === 'true';
  });
  const [hasActiveDrawer, setHasActiveDrawer] = useState(false);
  const { theme } = useThemeConfig();
  const transitionType = theme?.animations?.transition || 'none';

  useEffect(() => {
    const updateAuth = () => {
      setIsAdminAuthenticated(typeof window !== 'undefined' && sessionStorage.getItem('adminAuth') === 'true');
    };

    updateAuth();
    window.addEventListener('adminAuthChange', updateAuth);
    window.addEventListener('storage', updateAuth);

    return () => {
      window.removeEventListener('adminAuthChange', updateAuth);
      window.removeEventListener('storage', updateAuth);
    };
  }, [location.pathname]);

  useEffect(() => {
    const checkDrawer = () => {
      // Check for presence of active slide-in drawers or fixed popup overlays
      const overlayNodes = document.body.querySelectorAll('.fixed.inset-0');
      let hasOverlay = false;
      overlayNodes.forEach(node => {
         const className = typeof node.className === 'string' ? node.className : (node.getAttribute('class') || '');
         // Check if it's a backdrop overlay for a lateral menu/popup
         if (className.includes('bg-black/60') || className.includes('bg-black/70') || className.includes('backdrop-blur')) {
            // Also ensure it is actually visible/in the DOM acting as an overlay (usually z-40 or above)
            if (className.includes('z-40') || className.includes('z-50') || className.includes('z-[150]')) {
               hasOverlay = true;
            }
         }
      });
      setHasActiveDrawer(hasOverlay);
    };

    // Initial check
    checkDrawer();

    const observer = new MutationObserver(() => {
      checkDrawer();
    });

    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
    };
  }, []);

  const closePopup = () => {
    document.getElementById('lojaPopup')?.classList.remove('active');
  };

  const closePrivateModal = () => {
    document.getElementById('private-modal')?.classList.remove('active');
  };

  const w = window as any;
  const logoUrl = resolveHorizontalWhiteLogo(
    typeof w !== 'undefined' && w.HOME_CONFIG ? w.HOME_CONFIG.footerLogo : null
  );

    const bgType = theme?.background?.type || 'dark';
    const bgValue = theme?.background?.value || '';

    return (
    <div 
      className={`flex flex-col min-h-screen relative ${(isPDV || isPainelSubdomain) ? 'bg-[var(--theme-bg-primary,#000000)]' : 'pt-20 bg-[var(--theme-bg-primary,#000000)]'}`}
      style={(bgType === 'color' && bgValue) ? { backgroundColor: bgValue } : { backgroundColor: 'var(--theme-bg-primary, #000000)' }}
    >
      {/* Defs SVG globais para ícones com degradê azul -> vermelho */}
      <svg width="0" height="0" aria-hidden="true" className="absolute pointer-events-none opacity-0 overflow-hidden">
        <defs>
          <linearGradient id="rg-global-icon-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f66ff" />
            <stop offset="52%" stopColor="#9b1240" />
            <stop offset="100%" stopColor="#e61919" />
          </linearGradient>
          <linearGradient id="rg-global-icon-grad-24" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="24">
            <stop offset="0%" stopColor="#4f66ff" />
            <stop offset="52%" stopColor="#9b1240" />
            <stop offset="100%" stopColor="#e61919" />
          </linearGradient>
          <linearGradient id="rg-global-icon-grad-256" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="256" y2="256">
            <stop offset="0%" stopColor="#4f66ff" />
            <stop offset="52%" stopColor="#9b1240" />
            <stop offset="100%" stopColor="#e61919" />
          </linearGradient>
        </defs>
      </svg>
      <ContentProtection />

      {/* Plano de Fundo Dinâmico */}
      {!isPDV && bgType === 'image' && bgValue && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <img src={bgValue} alt="" className="w-full h-full object-cover opacity-30" referrerPolicy="no-referrer" />
          <div className="absolute inset-0 bg-black/70" />
        </div>
      )}
      {!isPDV && bgType === 'video' && bgValue && (
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <video src={bgValue} autoPlay loop muted playsInline className="w-full h-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-black/70" />
        </div>
      )}

      {/* Popups globais */}
      <div id="lojaPopup" className="popup-overlay" onClick={closePopup}>
          <div className="popup-content" onClick={(e) => e.stopPropagation()}>
              <button className="popup-close" onClick={closePopup} aria-label="Fechar popup">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"></path></svg>
              </button>
              <h3 className="font-alfa text-[#3b4cff] text-2xl mt-4">Em Breve!</h3>
              <p className="mt-4 font-barlow text-gray-300 text-lg">Nós vamos inaugurar a nossa loja oficial muito em breve. Aguarde as novidades!</p>
          </div>
      </div>
      
      <div id="private-modal" className="popup-overlay" onClick={closePrivateModal}>
          <div className="popup-content" onClick={(e) => e.stopPropagation()}>
              <button className="popup-close" onClick={closePrivateModal} aria-label="Fechar popup">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"></path></svg>
              </button>
              <h3 className="font-alfa text-[#3b4cff] text-2xl mb-4 uppercase tracking-tighter mt-4">Grupo Privado</h3>
              <p className="font-barlow text-white text-lg mb-8 italic leading-relaxed">Para entrar nestes grupos é necessário realizar o seu cadastro presencialmente no Clube. O acesso é restrito e validado.</p>
          </div>
      </div>

      {!isPDV && !isPainelSubdomain && <Header />}
      
      <main className="flex-grow flex flex-col relative z-20 overflow-x-hidden pb-20 md:pb-0">
        {transitionType === 'none' ? (
          children
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={getTransitionVariants(transitionType).initial}
              animate={getTransitionVariants(transitionType).animate}
              exit={getTransitionVariants(transitionType).exit}
              transition={{ duration: 0.3 }}
              className="flex-grow flex flex-col w-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        )}
        {isAdmin && isAdminAuthenticated && !hasActiveDrawer && (
           <>
             <a href="https://wa.me/5511980295452?text=Olá, desejo solicitar suporte para o sistema." target="_blank" rel="noopener noreferrer" className="hidden md:flex fixed top-1/2 -translate-y-1/2 right-0 bg-black border-2 border-r-0 border-[#3b4cff] text-white hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] transition-all duration-300 z-[100] items-center justify-end p-3 gap-3 overflow-hidden group max-w-[52px] hover:max-w-[200px] rounded-l-lg shadow-[0_0_15px_rgba(59,76,255,0.3)]">
                <span className="font-barlow tracking-widest uppercase font-bold text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300">SUPORTE</span>
                <Headset size={24} weight="duotone" className="shrink-0" />
             </a>
             <div className="md:hidden fixed bottom-0 left-0 right-0 z-[100] bg-[#0a0a0a] pb-4 pt-1 flex justify-center">
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#3b4cff] via-[#9b1240] to-[#d10a0a] bg-[length:200%_100%] animate-[gradient_2s_linear_infinite]"></div>
                <div className="px-4 w-full mt-2">
                  <a 
                    href="https://wa.me/5511980295452?text=Olá, desejo solicitar suporte para o sistema." target="_blank" rel="noopener noreferrer"
                    className="w-full bg-black border border-[#3b4cff]/40 text-white font-barlow font-bold text-sm uppercase tracking-[0.1em] py-3 flex items-center justify-center gap-2 rounded-md shadow-[0_0_15px_rgba(209,10,10,0.2)]"
                  >
                    <Headset size={20} weight="fill" />
                    SUPORTE
                  </a>
                </div>
             </div>
           </>
        )}
        {isPDV && location.pathname !== '/pdv/espelho' && !hasActiveDrawer && (
           <a href="https://wa.me/5511980295452?text=Olá, desejo solicitar suporte para o PDV." target="_blank" rel="noopener noreferrer" className="fixed top-1/2 -translate-y-1/2 right-0 bg-black border-2 border-r-0 border-[#3b4cff] text-white hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] transition-all duration-300 z-50 flex items-center justify-end p-3 gap-3 overflow-hidden group max-w-[52px] hover:max-w-[200px] rounded-l-lg shadow-[0_0_15px_rgba(59,76,255,0.3)]">
              <span className="font-barlow tracking-widest uppercase font-bold text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300">SUPORTE</span>
              <Headset size={24} weight="duotone" className="shrink-0" />
           </a>
        )}
      </main>
      
      {!isPDV && !isPainelSubdomain && <Footer />}
      {!isPDV && !isAdmin && <WhatsAppWidget />}
      {!isPDV && !isPainelSubdomain && <CookieConsent />}
    </div>
  );
}
