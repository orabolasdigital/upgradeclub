import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Cookie, Gear, Check, X } from '@phosphor-icons/react';

interface CookiePreferences {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
}

const STORAGE_KEY = 'rg_cookie_consent_v1';

export function CookieConsent() {
  const [isOpen, setIsOpen] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>({
    necessary: true,
    analytics: true,
    marketing: true,
    timestamp: ''
  });

  useEffect(() => {
    const handleOpen = () => {
      setShowPreferences(true);
      setIsOpen(true);
    };
    window.addEventListener('openCookiePreferences', handleOpen);

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        // Exibir banner se ainda não consentiu
        const timer = setTimeout(() => setIsOpen(true), 1200);
        return () => {
          clearTimeout(timer);
          window.removeEventListener('openCookiePreferences', handleOpen);
        };
      } else {
        const parsed = JSON.parse(saved);
        setPreferences(parsed);
      }
    } catch {
      setIsOpen(true);
    }

    return () => {
      window.removeEventListener('openCookiePreferences', handleOpen);
    };
  }, []);

  const saveAndClose = (prefs: CookiePreferences) => {
    const updated = {
      ...prefs,
      necessary: true, // Sempre obrigatório
      timestamp: new Date().toISOString()
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Erro ao salvar preferências de cookies:', e);
    }
    setPreferences(updated);
    setIsOpen(false);
    setShowPreferences(false);

    // Se o usuário rejeitou marketing/analíticos, podemos desativar flags se necessário
    if (!updated.analytics) {
      (window as any)['ga-disable-G-HHK9D0PYE0'] = true;
    }
  };

  const handleAcceptAll = () => {
    saveAndClose({
      necessary: true,
      analytics: true,
      marketing: true,
      timestamp: ''
    });
  };

  const handleRejectNonEssential = () => {
    saveAndClose({
      necessary: true,
      analytics: false,
      marketing: false,
      timestamp: ''
    });
  };

  const handleSaveCustom = () => {
    saveAndClose(preferences);
  };

  return (
    <>
      {/* Botão flutuante discreto para reabrir configurações de privacidade */}
      {!isOpen && (
        <button
          onClick={() => {
            setShowPreferences(true);
            setIsOpen(true);
          }}
          className="fixed bottom-4 left-4 z-40 bg-black/80 hover:bg-[#d10a0a] text-gray-400 hover:text-white border border-white/10 hover:border-[#d10a0a] p-2.5 rounded-full backdrop-blur-md shadow-lg transition-all duration-300 group"
          title="Preferências de Cookies e Privacidade (LGPD)"
          aria-label="Configurações de Cookies"
        >
          <Cookie size={20} weight="fill" className="transition-transform group-hover:rotate-45" />
        </button>
      )}

      {/* Banner Principal / Modal */}
      {isOpen && (
        <div className="fixed inset-x-0 bottom-0 z-[1001] md:z-50 p-3 md:p-6 flex justify-center pointer-events-none animate-in fade-in slide-in-from-bottom-6 duration-300">
          <div className="w-full max-w-4xl bg-[#0a0a0a]/95 border border-[#d10a0a]/40 rounded-xl p-5 md:p-6 shadow-[0_10px_40px_rgba(0,0,0,0.8),0_0_20px_rgba(209, 10, 10,0.15)] backdrop-blur-md text-white pointer-events-auto max-h-[92vh] overflow-y-auto">
            
            {!showPreferences ? (
              // Visão Resumida (Banner)
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
                <div className="flex items-start gap-4 flex-1">
                  <div className="w-10 h-10 rounded-lg bg-[#d10a0a]/10 border border-[#d10a0a]/30 flex items-center justify-center text-[#d10a0a] shrink-0 mt-0.5">
                    <ShieldCheck size={24} weight="duotone" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-oswald uppercase tracking-wider text-base md:text-lg text-white flex items-center gap-2">
                      Sua Privacidade e Cookies (LGPD)
                    </h4>
                    <p className="text-xs md:text-sm text-gray-300 font-barlow leading-relaxed">
                      Utilizamos cookies e tecnologias similares para garantir o funcionamento seguro do site, personalizar conteúdos, analisar o tráfego e melhorar a sua experiência no <strong>Upgrade Club</strong>, em total conformidade com a <strong>LGPD (Lei Geral de Proteção de Dados)</strong>.
                    </p>
                    <div className="flex items-center gap-3 pt-1">
                      <Link 
                        to="/privacidade" 
                        className="text-xs text-[#d10a0a] hover:underline font-barlow uppercase tracking-wider font-semibold"
                        onClick={() => setIsOpen(false)}
                      >
                        Política de Privacidade
                      </Link>
                      <span className="text-white/20">•</span>
                      <Link 
                        to="/politicas" 
                        className="text-xs text-[#d10a0a] hover:underline font-barlow uppercase tracking-wider font-semibold"
                        onClick={() => setIsOpen(false)}
                      >
                        Termos e Condições
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full md:w-auto shrink-0 justify-end pt-2 md:pt-0">
                  <button
                    onClick={() => setShowPreferences(true)}
                    className="w-full sm:w-auto px-4 py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 text-xs font-oswald uppercase tracking-widest rounded transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Gear size={16} />
                    Personalizar
                  </button>
                  <button
                    onClick={handleRejectNonEssential}
                    className="w-full sm:w-auto px-4 py-2.5 bg-black/60 hover:bg-white/10 text-gray-400 hover:text-white border border-white/15 text-xs font-oswald uppercase tracking-widest rounded transition-colors"
                  >
                    Apenas Necessários
                  </button>
                  <button
                    onClick={handleAcceptAll}
                    className="w-full sm:w-auto px-6 py-2.5 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-xs uppercase tracking-widest rounded transition-all shadow-[0_0_15px_rgba(209,10,10,0.3)] hover:scale-105"
                  >
                    Aceitar Todos
                  </button>
                </div>
              </div>
            ) : (
              // Visão Detalhada (Modal de Preferências)
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Cookie size={22} className="text-[#d10a0a]" weight="fill" />
                    <h3 className="font-oswald uppercase tracking-wider text-lg text-white">
                      Preferências de Privacidade e Cookies
                    </h3>
                  </div>
                  <button 
                    onClick={() => setShowPreferences(false)}
                    className="text-gray-400 hover:text-white p-1"
                    aria-label="Voltar"
                  >
                    <X size={20} />
                  </button>
                </div>

                <p className="text-xs text-gray-400 font-barlow leading-relaxed">
                  Você pode personalizar quais categorias de cookies deseja habilitar. Os cookies estritamente necessários não podem ser desativados, pois garantem a segurança e a navegação básica no clube.
                </p>

                <div className="space-y-3">
                  {/* Categoria 1: Necessários */}
                  <div className="bg-white/5 border border-white/10 rounded-lg p-3.5 flex items-start justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-oswald uppercase text-white font-bold tracking-wider">
                          Cookies Estritamente Necessários
                        </span>
                        <span className="text-[10px] bg-[#d10a0a]/20 text-[#d10a0a] border border-[#d10a0a]/30 px-1.5 py-0.5 rounded font-mono uppercase font-bold">
                          Sempre Ativo
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 font-barlow">
                        Indispensáveis para autenticação de membros, login seguro, carrinho de ingressos, proteção contra fraudes e carregamento do sistema.
                      </p>
                    </div>
                    <div className="w-10 h-6 bg-[#d10a0a] rounded-full flex items-center justify-end px-1 cursor-not-allowed opacity-75">
                      <div className="w-4 h-4 bg-black rounded-full flex items-center justify-center">
                        <Check size={10} weight="bold" className="text-[#d10a0a]" />
                      </div>
                    </div>
                  </div>

                  {/* Categoria 2: Analíticos */}
                  <div className="bg-white/5 border border-white/10 rounded-lg p-3.5 flex items-start justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      <span className="text-sm font-oswald uppercase text-white font-bold tracking-wider">
                        Cookies Analíticos e de Desempenho
                      </span>
                      <p className="text-xs text-gray-400 font-barlow">
                        Permitem contabilizar visitas, fontes de tráfego e padrões de navegação (Google Analytics) para aprimorar a estabilidade e performance do site.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreferences(prev => ({ ...prev, analytics: !prev.analytics }))}
                      className={`w-10 h-6 rounded-full transition-colors relative flex items-center px-1 shrink-0 ${
                        preferences.analytics ? 'bg-[#d10a0a] justify-end' : 'bg-white/20 justify-start'
                      }`}
                      aria-label="Alternar cookies analíticos"
                    >
                      <div className="w-4 h-4 bg-black rounded-full"></div>
                    </button>
                  </div>

                  {/* Categoria 3: Marketing */}
                  <div className="bg-white/5 border border-white/10 rounded-lg p-3.5 flex items-start justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      <span className="text-sm font-oswald uppercase text-white font-bold tracking-wider">
                        Cookies de Marketing e Redes Sociais
                      </span>
                      <p className="text-xs text-gray-400 font-barlow">
                        Utilizados para medir a eficácia de campanhas de eventos no Meta Pixel e Google Ads, garantindo anúncios e convites relevantes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreferences(prev => ({ ...prev, marketing: !prev.marketing }))}
                      className={`w-10 h-6 rounded-full transition-colors relative flex items-center px-1 shrink-0 ${
                        preferences.marketing ? 'bg-[#d10a0a] justify-end' : 'bg-white/20 justify-start'
                      }`}
                      aria-label="Alternar cookies de marketing"
                    >
                      <div className="w-4 h-4 bg-black rounded-full"></div>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <button
                    onClick={handleRejectNonEssential}
                    className="w-full sm:w-auto text-xs text-gray-400 hover:text-white font-oswald uppercase tracking-wider py-2"
                  >
                    Rejeitar Não Essenciais
                  </button>

                  <div className="flex items-center gap-2.5 w-full sm:w-auto">
                    <button
                      onClick={handleSaveCustom}
                      className="flex-1 sm:flex-none px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white font-oswald text-xs uppercase tracking-widest rounded transition-colors"
                    >
                      Salvar Minhas Escolhas
                    </button>
                    <button
                      onClick={handleAcceptAll}
                      className="flex-1 sm:flex-none px-6 py-2.5 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-xs uppercase tracking-widest rounded transition-all shadow-[0_0_15px_rgba(209,10,10,0.3)]"
                    >
                      Aceitar Todos
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </>
  );
}
