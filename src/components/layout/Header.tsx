import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  Compass,
  Images,
  CalendarCheck,
  Key,
  BookOpenText,
  ShieldCheck,
  ShoppingBagOpen,
  Ticket,
  UserCircle,
  SignOut,
  Gear,
  Martini,
  HandHeart,
  X,
} from '@phosphor-icons/react';
import { auth, db } from '../../lib/firebase';
import { resolveHorizontalWhiteLogo } from '../../data/assets';

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<any>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const [visibility, setVisibility] = useState<any>(null);

  useEffect(() => {
    async function loadConfig() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'home_config'));
        if (snap.exists()) {
          setConfig(snap.data());
        }
      } catch (e) {
        console.error("Erro ao carregar header config:", e);
      }
    }
    
    async function loadVisibility() {
      try {
        const visSnap = await getDoc(doc(db, 'system_settings', 'page_visibility'));
        if (visSnap.exists()) {
          setVisibility(visSnap.data());
        } else {
          setVisibility({
            Home: true,
            Sobre: true,
            Galeria: true,
            Agenda: true,
            Locacao: true,
            Guias: true,
            Regras: true,
            Cardapio: true,
            Loja: true,
            Massagem: false,
            Barbearia: false,
            Voucher: true,
            Membro: true,
            Politicas: true,
            Privacidade: true,
          });
        }
      } catch (e) {
        console.error("Erro ao carregar visibilidade:", e);
      }
    }

    loadConfig();
    loadVisibility();

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      unsub();
    };
  }, []);

  const logoUrl = resolveHorizontalWhiteLogo(config?.footerLogo);

  const toggleMenu = () => setMobileMenuOpen(!mobileMenuOpen);

  const isRouteActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const renderMembrosLink = (isMobile = false) => {
    if (user) {
      const firstName = user.displayName 
        ? user.displayName.split(' ')[0] 
        : (user.email ? user.email.split('@')[0] : 'Membro');
      const photo = user.photoURL;

      if (isMobile) {
        return (
          <div className="flex flex-col gap-1 w-full items-start">
            <Link 
              to="/membros" 
              className="nav-item text-left justify-start w-full flex items-center gap-3 py-2.5 px-3 rounded-lg bg-white/5 hover:bg-white/10" 
              onClick={toggleMenu}
            >
              {photo ? (
                <img 
                  src={photo} 
                  alt={firstName} 
                  className="w-7 h-7 rounded-full object-cover border border-[#3b4cff]/60 shadow-sm" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <UserCircle size={22} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
              )}
              <span className="font-oswald text-base tracking-wide text-white">{firstName}</span>
            </Link>
            <button 
              onClick={() => {
                signOut(auth);
                toggleMenu();
                navigate('/');
              }} 
              className="text-xs font-oswald text-gray-400 hover:text-[#d10a0a] uppercase transition-colors px-3 py-2 flex items-center gap-2 min-h-[40px]"
            >
              <SignOut size={16} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
              <span>Sair da Conta</span>
            </button>
          </div>
        );
      }

      return (
        <div className="flex items-center gap-2 font-oswald text-sm">
          <Link 
            to="/membros" 
            className={`nav-item flex items-center gap-2 ${isRouteActive('/membros') ? 'active' : ''}`} 
          >
            {photo ? (
              <img 
                src={photo} 
                alt={firstName} 
                className="w-5 h-5 rounded-full object-cover border border-[#3b4cff]/50 shadow-sm" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <UserCircle size={19} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
            )}
            <span>{firstName}</span>
          </Link>
          <span className="text-gray-600">|</span>
          <button 
            onClick={() => {
              signOut(auth);
              navigate('/');
            }} 
            className="text-xs font-oswald text-gray-400 hover:text-[#d10a0a] uppercase transition-colors px-1.5 py-1 flex items-center gap-1"
            title="Sair da Conta"
          >
            <SignOut size={15} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
            <span>Sair</span>
          </button>
        </div>
      );
    }

    return (
      <Link 
        to="/membros" 
        className={
          isMobile 
            ? "nav-item neon-btn-outline text-right justify-end w-full flex items-center gap-2 px-3.5 py-2" 
            : "nav-item neon-btn-outline flex items-center gap-2 px-4 py-2"
        } 
        onClick={isMobile ? toggleMenu : undefined}
      >
        <UserCircle size={17} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
        <span className="font-oswald font-bold tracking-wider uppercase text-xs text-white">Membros</span>
      </Link>
    );
  };

  const isProductionMainDomain = typeof window !== 'undefined' && (
    window.location.hostname === 'upgradeclub.com.br' || window.location.hostname === 'upgradeclub.com.br'
  );

  return (
    <>
      {/* Definição de gradiente azul -> vermelho compartilhado pelos ícones do cabeçalho */}
      <svg width="0" height="0" className="absolute pointer-events-none opacity-0" aria-hidden="true">
        <defs>
          <linearGradient id="rg-header-icon-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f66ff" />
            <stop offset="55%" stopColor="#b02260" />
            <stop offset="100%" stopColor="#e61919" />
          </linearGradient>
        </defs>
      </svg>

      <header className={`rg-header ${isScrolled ? 'scrolled' : ''}`} id="main-header">
          <Link to="/" className="rg-logo flex items-center shrink-0" aria-label="Upgrade Club Início">
              <img src={logoUrl} alt="Upgrade Club Logo" className="h-10 md:h-12 w-auto object-contain" decoding="async" fetchPriority="high" />
          </Link>

          <nav className="rg-nav-desktop">
              {(!visibility || visibility.Sobre) && (
                <Link to="/sobre" className={`nav-item ${isRouteActive('/sobre') ? 'active' : ''}`}>
                    <Compass size={17} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
                    <span>Sobre</span>
                </Link>
              )}
              {(!visibility || visibility.Galeria) && (
                <Link to="/galeria" className={`nav-item ${isRouteActive('/galeria') ? 'active' : ''}`}>
                    <Images size={17} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
                    <span>Galeria</span>
                </Link>
              )}
              {(!visibility || visibility.Agenda) && (
                <Link to="/agenda" className={`nav-item ${isRouteActive('/agenda') ? 'active' : ''}`}>
                    <CalendarCheck size={17} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
                    <span>Agenda</span>
                </Link>
              )}
              {(!visibility || visibility.Locacao) && (
                <Link to="/locacao" className={`nav-item ${isRouteActive('/locacao') ? 'active' : ''}`}>
                    <Key size={17} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
                    <span>Locação</span>
                </Link>
              )}
              {(!visibility || visibility.Guias) && (
                <Link to="/guias" className={`nav-item ${isRouteActive('/guias') ? 'active' : ''}`}>
                    <BookOpenText size={17} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
                    <span>Guias</span>
                </Link>
              )}
              {(!visibility || visibility.Regras) && (
                <Link to="/regras" className={`nav-item ${isRouteActive('/regras') ? 'active' : ''}`}>
                    <ShieldCheck size={17} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
                    <span>Regras</span>
                </Link>
              )}
              {(!visibility || visibility.Loja) && (
                <Link to="/loja" className={`nav-item ${isRouteActive('/loja') ? 'active' : ''}`}>
                    <ShoppingBagOpen size={17} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
                    <span>Loja</span>
                </Link>
              )}
              {(!visibility || visibility.Promocoes !== false) && (
                <Link to="/promocoes" className={`nav-item ${isRouteActive('/promocoes') ? 'active' : ''}`}>
                    <Ticket size={17} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} />
                    <span className="text-white">Promoções</span>
                </Link>
              )}
          </nav>

          <div className="flex items-center gap-4 shrink-0">
              <div className="hidden lg:flex items-center gap-3">
                  {renderMembrosLink(false)}

                  {isProductionMainDomain ? (
                    <a 
                      href="https://painel.upgradeclub.com.br/" 
                      className="nav-item flex items-center justify-center p-2 text-gray-400 hover:text-white transition-colors" 
                      title="Painel de Controle" 
                      aria-label="Painel de Controle"
                    >
                      <Gear size={19} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="!w-[19px] !h-[19px]" />
                    </a>
                  ) : (
                    <Link 
                      to="/painel" 
                      className="nav-item flex items-center justify-center p-2 text-gray-400 hover:text-white transition-colors" 
                      title="Painel de Controle" 
                      aria-label="Painel de Controle"
                    >
                      <Gear size={19} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="!w-[19px] !h-[19px]" />
                    </Link>
                  )}
              </div>

              <div className={`menu-toggle ${mobileMenuOpen ? 'active' : ''}`} id="mobile-toggle" onClick={toggleMenu}>
                  <span></span><span></span><span></span>
              </div>
          </div>
      </header>

      <nav className={`rg-nav-mobile ${mobileMenuOpen ? 'active' : ''}`} id="mobile-menu">
          <button 
            onClick={toggleMenu} 
            className="absolute top-5 right-5 text-gray-400 hover:text-[#d10a0a] transition-colors p-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg active:scale-95"
            aria-label="Fechar menu"
          >
              <X size={24} weight="bold" />
          </button>
          
          <div className="flex flex-col gap-2 mt-12 w-full px-2 items-start">
              {renderMembrosLink(true)}
              
              <hr className="border-white/10 w-full my-2" />
              
              {(!visibility || visibility.Sobre) && (
                <Link to="/sobre" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <Compass size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span>Sobre o Clube</span>
                </Link>
              )}
              {(!visibility || visibility.Galeria) && (
                <Link to="/galeria" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <Images size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span>Galeria</span>
                </Link>
              )}
              {(!visibility || visibility.Agenda) && (
                <Link to="/agenda" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <CalendarCheck size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span>Agenda de Festas</span>
                </Link>
              )}
              {(!visibility || visibility.Locacao) && (
                <Link to="/locacao" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <Key size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span>Locação</span>
                </Link>
              )}
              {(!visibility || visibility.Massagem) && (
                <Link to="/massagem" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <HandHeart size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span>Massagem</span>
                </Link>
              )}
              {(!visibility || visibility.Guias) && (
                <Link to="/guias" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <BookOpenText size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span>Guias &amp; Blog</span>
                </Link>
              )}
              {(!visibility || visibility.Regras) && (
                <Link to="/regras" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <ShieldCheck size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span>Regras da Casa</span>
                </Link>
              )}
              {(!visibility || visibility.Cardapio) && (
                <Link to="/cardapio" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <Martini size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span>Cardápio do Bar</span>
                </Link>
              )}
              {(!visibility || visibility.Loja) && (
                <Link to="/loja" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <ShoppingBagOpen size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span>Loja Oficial</span>
                </Link>
              )}
              {(!visibility || visibility.Promocoes !== false) && (
                <Link to="/promocoes" className="nav-item text-left justify-start w-full flex items-center gap-3.5" onClick={toggleMenu}>
                    <Ticket size={20} weight="duotone" style={{ fill: 'url(#rg-header-icon-grad)' }} className="shrink-0" />
                    <span className="text-white font-bold">Promoções Vigentes</span>
                </Link>
              )}
          </div>
      </nav>
    </>
  );
}
