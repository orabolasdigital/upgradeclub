import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { VideoCamera } from '@phosphor-icons/react';

interface PageBannerConfig {
  enabled: boolean;
  title: string;
  text: string;
  icon: string;
  bgImage: string;
  borderColor: string;
  buttonText: string;
  buttonLink: string;
  position?: 'top' | 'bottom' | 'middle';
}

interface PromoBannerRendererProps {
  page: string;
  position: 'top' | 'bottom' | 'middle';
}

export function PromoBannerRenderer({ page, position }: PromoBannerRendererProps) {
  const [banner, setBanner] = useState<PageBannerConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBanner() {
      try {
        const docRef = doc(db, 'settings', 'page_banners');
        const snap = await getDoc(docRef);
        let config: PageBannerConfig | null = null;
        
        if (snap.exists() && snap.data()[page]) {
          config = snap.data()[page] as PageBannerConfig;
        } else if (page === 'toys') {
          config = {
            enabled: true,
            title: 'Tradicional Bazar Leather',
            text: 'Venda, troca e garimpo de peças exclusivas, vestuários fetiche e acessórios de couro em nosso clube. Ocorre toda 3ª sexta-feira do mês no evento All Leather.',
            icon: '🖤',
            bgImage: '',
            borderColor: '#d10a0a',
            buttonText: 'VER AGENDA COMPLETA',
            buttonLink: '/agenda',
            position: 'top'
          };
        }
        
        setBanner(config);
      } catch (e) {
        console.error('Erro ao carregar banner para página ' + page, e);
      } finally {
        setLoading(false);
      }
    }
    loadBanner();
  }, [page]);

  if (loading || !banner || !banner.enabled) return null;
  
  // Se a posição configurada for 'middle', exibe preferencialmente no slot bottom se middle não existir
  const isMatch = banner.position === position || 
    (banner.position === 'middle' && position === 'bottom') ||
    (!banner.position && position === 'top');
  if (!isMatch) return null;

  const bImg = banner.bgImage || "";

  const borderColor = banner.borderColor || 'rgba(209, 10, 10, 0.2)';

  return (
    <section className="w-full mb-16 md:mb-24 mt-8">
      <div 
        className="relative group overflow-hidden border bg-gradient-to-b from-[#151515] to-[#0a0a0a] transition-all duration-700 cursor-pointer shadow-[0_10px_40px_rgba(0,0,0,0.8)] hover:shadow-[0_0_60px_rgba(209, 10, 10,0.15)] flex flex-col items-center justify-center p-6 md:p-8 min-h-[140px]"
        style={{ borderColor: borderColor }}
        onClick={() => {
          if (banner.buttonLink) {
            window.location.href = banner.buttonLink;
          }
        }}
      >
        {bImg && (
          <img src={bImg} alt="Background" className="absolute inset-0 w-full h-full object-cover opacity-30 group-hover:opacity-40 transition-opacity duration-700" />
        )}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-500/10 via-[#111]/10 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-1000 scale-150 group-hover:scale-100 pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6 lg:gap-12 w-full max-w-6xl justify-between">

          <div className="flex-grow flex flex-col text-center lg:text-left gap-3 md:gap-4">
             <div className="flex items-center justify-center lg:justify-start gap-4">
               <div className="flex-shrink-0 relative">
                  <div className="absolute inset-0 bg-red-600/20 blur-xl rounded-full scale-150 group-hover:bg-indigo-500/40 transition-colors duration-700"></div>
                  
                  {banner.icon && banner.icon.includes('ph') ? (
                    <i className={`${banner.icon} relative text-4xl text-indigo-500 drop-shadow-[0_0_10px_rgba(209, 10, 10,0.6)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-700 ease-out`} />
                  ) : banner.icon && banner.icon.length <= 2 ? (
                     <span className="relative text-3xl md:text-4xl select-none filter drop-shadow-[0_0_8px_rgba(209, 10, 10,0.6)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-700 ease-out inline-block">
                        {banner.icon}
                     </span>
                  ) : (
                    <VideoCamera 
                      size={44} 
                      weight="duotone" 
                      className="relative text-[#d10a0a] drop-shadow-[0_0_10px_rgba(209, 10, 10,0.6)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-700 ease-out" 
                    />
                  )}
               </div>
               <h2 className="text-2xl md:text-3xl font-oswald uppercase text-[#d10a0a] drop-shadow-lg tracking-wider transition-colors duration-500" style={{ textShadow: '0 4px 10px rgba(0,0,0,0.8)' }}>
                  {banner.title}
               </h2>
             </div>
             <p className="text-xs md:text-sm text-gray-300 font-barlow leading-relaxed uppercase tracking-widest max-w-3xl">
                {banner.text}
             </p>
          </div>

          {banner.buttonText && (
          <div className="flex-shrink-0 origin-center group-hover:scale-105 transition-transform duration-500 mt-4 lg:mt-0">
             <button className="pointer-events-none bg-red-600 text-white font-oswald font-medium px-6 py-4 md:px-10 md:py-5 text-sm md:text-lg tracking-widest shadow-[0_0_30px_rgba(255,0,0,0.4)] rounded-none transition-all uppercase whitespace-nowrap group-hover:bg-[#b00808] group-hover:shadow-[0_0_30px_rgba(209,10,10,0.6)]">
                {banner.buttonText}
             </button>
          </div>
          )}
        </div>
      </div>
    </section>
  );
}
