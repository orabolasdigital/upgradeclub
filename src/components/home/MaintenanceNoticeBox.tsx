import React from 'react';
import { Link } from 'react-router-dom';

export interface MaintenanceNoticeBoxProps {
  theme?: 'amber' | 'red';
  badgeDate?: string;
  badgeStatus?: string;
  title?: string;
  subtitle?: string;
  highlightWord?: string;
  showStarOutline?: boolean;
  message?: string;
  bgImage?: string;
  returnBadge?: string;
  agendaButtonText?: string;
  whatsappButtonText?: string;
  whatsappNumber?: string;
  agendaUrl?: string;
  footerLine1?: string;
  footerLine2?: string;
}

export function MaintenanceNoticeBox({
  theme = 'amber',
  badgeDate = 'COMUNICADO • 20/09',
  badgeStatus = 'CLUBE FECHADO HOJE',
  title = 'FECHADO PARA',
  subtitle,
  highlightWord,
  showStarOutline = false,
  message = 'Hoje o clube estará fechado e retornaremos a todo vapor a partir de quarta-feira com os horários normais.',
  bgImage,
  returnBadge = 'RETORNO QUARTA-FEIRA',
  agendaButtonText = 'VER AGENDA DA SEMANA →',
  whatsappButtonText = 'DÚVIDAS NO WHATSAPP',
  whatsappNumber = '+5511963517102',
  agendaUrl = '/agenda',
  footerLine1 = 'PROGRAMAÇÃO NORMAL RETORNA QUARTA-FEIRA',
  footerLine2 = 'AGUARDAMOS VOCÊ A TODO VAPOR!'
}: MaintenanceNoticeBoxProps) {
  const cleanWhatsappNumber = whatsappNumber.replace(/\D/g, '');
  const isRed = theme === 'red';

  return (
    <div className="w-full max-w-3xl flex flex-col items-center justify-center my-auto relative z-10 py-4 sm:py-6">
      {/* Imagem de Fundo do Box Opcional com Filtro */}
      {bgImage && (
        <div className="absolute -inset-10 sm:-inset-16 md:-inset-24 z-0 overflow-hidden pointer-events-none rounded-none">
          <img 
            src={bgImage} 
            alt="" 
            className="w-full h-full object-cover opacity-25 filter contrast-125 brightness-90" 
          />
          <div 
            className={`absolute inset-0 ${
              isRed 
                ? 'bg-gradient-to-b from-red-950/85 via-black/85 to-[#080808]/95' 
                : 'bg-gradient-to-b from-amber-950/85 via-black/85 to-[#080808]/95'
            }`} 
          />
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[0.5px]" />
        </div>
      )}

      {/* Linha decorativa no topo - Estática com Cor Fixa */}
      <div 
        className={`absolute -top-8 sm:-top-12 md:-top-16 left-0 right-0 h-1.5 z-10 ${
          isRed 
            ? 'bg-gradient-to-r from-red-700 via-red-500 to-red-700 shadow-[0_0_15px_rgba(239,68,68,0.5)]' 
            : 'bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600 shadow-[0_0_15px_rgba(245,158,11,0.5)]'
        }`}
        style={{ animation: 'none' }}
      />
      
      {/* Ícone de Atenção/Alerta Estático com Cor Fixa (Sem Pulsar) */}
      <div 
        className={`w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center text-3xl md:text-4xl mb-6 relative z-10 ${
          isRed
            ? 'bg-red-600/20 border-2 border-red-600 text-red-500 shadow-[0_0_20px_rgba(220,38,38,0.4)]'
            : 'bg-amber-500/20 border-2 border-amber-500 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.4)]'
        }`}
        style={{ animation: 'none' }}
      >
        <i className="ph ph-warning" style={{ animation: 'none' }}></i>
      </div>

      {/* Badges */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-4 relative z-10">
        {badgeDate && (
          <span 
            className={`font-oswald text-xs md:text-sm uppercase font-bold px-3.5 py-1 tracking-wider ${
              isRed ? 'bg-red-600 text-white shadow-[0_0_15px_rgba(220,38,38,0.4)]' : 'bg-amber-500 text-black'
            }`}
          >
            {badgeDate}
          </span>
        )}
        {badgeStatus && (
          <span 
            className={`font-oswald text-xs md:text-sm uppercase tracking-widest font-semibold border px-3 py-1 ${
              isRed 
                ? 'text-red-400 border-red-500/40 bg-red-500/10' 
                : 'text-amber-400 border-amber-500/40 bg-amber-500/10'
            }`}
          >
            {badgeStatus}
          </span>
        )}
      </div>

      {/* Título Principal */}
      <div className="flex flex-col items-center justify-center gap-2 mb-2 text-center relative z-10">
        <h2 className="font-alfa text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-white uppercase leading-[0.95] tracking-tight drop-shadow-md">
          {title} {highlightWord && (
            <span className={isRed ? 'text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.6)]' : 'text-amber-400'}>
              {highlightWord}
            </span>
          )}
        </h2>

        {/* Subtítulo na mesma fonte primária font-alfa */}
        {subtitle && (
          <h3 className={`font-alfa text-2xl sm:text-3xl md:text-4xl lg:text-5xl uppercase leading-[0.95] tracking-tight drop-shadow-md ${
            isRed ? 'text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.6)]' : 'text-amber-400'
          }`}>
            {subtitle}
          </h3>
        )}
      </div>

      {/* Estrela em outline vermelho pulsante */}
      {showStarOutline && (
        <div className="flex items-center justify-center my-3 sm:my-4 relative z-10">
          <svg 
            className="w-12 h-12 md:w-16 md:h-16 text-red-500 drop-shadow-[0_0_25px_rgba(239,68,68,0.85)] animate-pulse" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </div>
      )}

      {/* Mensagem Principal */}
      {message && (
        <p className="font-barlow text-gray-200 text-base sm:text-lg md:text-xl leading-relaxed max-w-2xl mb-8 mt-2 text-center relative z-10">
          {message}
        </p>
      )}

      {/* Botões de Ação */}
      <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto relative z-10">
        <Link 
          to={agendaUrl} 
          className={`w-full sm:w-auto font-oswald font-bold text-base md:text-lg uppercase tracking-widest px-8 py-4 transition-all flex items-center justify-center gap-2 cursor-pointer ${
            isRed
              ? 'bg-red-600 hover:bg-red-500 text-white shadow-[0_0_25px_rgba(220,38,38,0.45)]'
              : 'bg-[#d10a0a] hover:bg-red-600 text-white shadow-[0_0_25px_rgba(209,10,10,0.35)]'
          }`}
        >
          {agendaButtonText}
        </Link>
        <a 
          href={`https://wa.me/${cleanWhatsappNumber}`} 
          target="_blank" 
          rel="noopener noreferrer"
          className={`w-full sm:w-auto font-oswald text-sm md:text-base uppercase tracking-widest px-6 py-4 border border-white/20 text-gray-300 hover:text-white transition-all bg-white/5 hover:bg-white/10 flex items-center justify-center gap-2 cursor-pointer ${
            isRed ? 'hover:border-red-500' : 'hover:border-amber-400'
          }`}
        >
          <i className="ph ph-whatsapp-logo text-lg text-green-400"></i> {whatsappButtonText}
        </a>
      </div>

      {/* Rodapé institucional */}
      {(footerLine1 || footerLine2) && (
        <div className="mt-8 pt-6 border-t border-white/10 w-full flex flex-col sm:flex-row items-center justify-center gap-3 font-oswald text-[10px] md:text-xs text-gray-400 uppercase tracking-widest relative z-10">
          {footerLine1 && <span>{footerLine1}</span>}
          {footerLine1 && footerLine2 && <span className="hidden sm:inline">•</span>}
          {footerLine2 && <span>{footerLine2}</span>}
        </div>
      )}
    </div>
  );
}
