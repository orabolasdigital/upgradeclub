import React, { useState, useEffect } from 'react';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { Button } from '../components/ui/Button';
import { 
    MapPin, 
    ClipboardText, 
    BeerBottle, 
    ShieldCheck, 
    Drop, 
    Wind, 
    Heartbeat as Activity, 
    Link as LinkIcon, 
    GridFour, 
    Armchair, 
    FilmStrip as Clapperboard, 
    PlayCircle, 
    Camera, 
    X,
    Image as ImageIcon,
    VideoCamera,
    FacebookLogo,
    InstagramLogo,
    TwitterLogo,
    CalendarBlank,
    CaretLeft,
    CaretRight,
    Flame
} from '@phosphor-icons/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { GalleryCategory, GalleryItem } from '../components/admin/AdminGalleryConfig';
import { OFFICIAL_GALLERY_CATEGORIES, resolveOfficialGalleryCategories } from '../data/officialGallery';
import { SEO } from '../components/seo/SEO';

const LinkPreview = ({ url, title }: { url: string, title: string }) => {
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  // Use iframes immediately for known platforms to get the playable player
  if (url.includes('xvideos.com')) {
     const match = url.match(/video\.([^/]+)/);
     if (match && match[1]) {
        return (
          <iframe src={`https://www.xvideos.com/embedframe/${match[1]}`} className="w-full h-full" frameBorder={0} scrolling="no" allowFullScreen />
        );
     }
  }

  if (url.includes('twitter.com') || url.includes('x.com')) {
      const match = url.match(/status\/(\d+)/);
      if (match && match[1]) {
         return (
           <div className="w-full h-full relative overflow-y-auto overflow-x-hidden bg-black custom-scrollbar">
              <iframe src={`https://platform.twitter.com/embed/Tweet.html?id=${match[1]}&theme=dark`} className="w-full h-full border-none" frameBorder={0} scrolling="no" />
           </div>
         );
      }
  }
  
  if (url.includes('instagram.com/p/')) {
       return (
           <div className="w-full h-full relative overflow-y-auto bg-black custom-scrollbar">
              <iframe src={`${url}${url.endsWith('/') ? '' : '/'}embed/captioned`} className="w-full h-full border-none" frameBorder={0} scrolling="yes" allowTransparency />
           </div>
       );
  }

  useEffect(() => {
    // Only use microlink for other URLs (e.g. Facebook)
    let isMounted = true;
    fetch(`https://api.microlink.io?url=${encodeURIComponent(url)}`)
      .then(res => res.json())
      .then(data => {
         if (!isMounted) return;
         if (data.status === 'success' && data.data?.image?.url) {
            setImgUrl(data.data.image.url);
         } else {
            setError(true);
         }
      })
      .catch(() => {
         if (isMounted) setError(true);
      });
      return () => { isMounted = false };
  }, [url]);

  if (imgUrl && !error) {
     return <img src={imgUrl} alt={title} className="w-full h-full object-cover group-hover:scale-105 group-hover:brightness-110 transition-all duration-500" />;
  }

  return (
    <div className="flex flex-col items-center justify-center opacity-50 p-6 text-center group-hover:opacity-100 transition-opacity w-full h-full">
       <LinkIcon size={48} className="text-white drop-shadow-md transition-all duration-300" />
    </div>
  );
};

export function Gallery() {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [locationBanner, setLocationBanner] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<any>({});

  const allImages = React.useMemo(() => {
    return categories.flatMap(cat => cat.items.filter(i => i.image && !i.link));
  }, [categories]);

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchConfig = async () => {
      try {
        const docRef = doc(db, 'settings', 'gallery_config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
           setConfig(docSnap.data());
           setCategories(resolveOfficialGalleryCategories(docSnap.data().categories));
        } else {
           setCategories(OFFICIAL_GALLERY_CATEGORIES);
        }
        try {
          const bannersSnap = await getDoc(doc(db, 'settings', 'page_banners'));
          if (bannersSnap.exists() && bannersSnap.data().galeria) {
            setLocationBanner(bannersSnap.data().galeria);
          } else if (docSnap.exists() && docSnap.data().locationBanner) {
            setLocationBanner(docSnap.data().locationBanner);
          }
        } catch {
          if (docSnap.exists() && docSnap.data().locationBanner) {
            setLocationBanner(docSnap.data().locationBanner);
          }
        }
      } catch (error) {
        console.error("Erro ao carregar galeria:", error);
        setCategories(OFFICIAL_GALLERY_CATEGORIES);
      }
      setLoading(false);
    };
    fetchConfig();
  }, []);

  const getIconForCategory = (title: string) => {
    const t = title.toLowerCase();
    if (t.includes('dark') || t.includes('play')) return <Flame size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('entrada')) return <MapPin size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('recepção')) return <ClipboardText size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('bar')) return <BeerBottle size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('vestiário')) return <ShieldCheck size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('banho') || t.includes('piss') || t.includes('mictório') || t.includes('pis') || t.includes('corredor') || t.includes('piso')) return <Drop size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('fumódromo')) return <Wind size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('hard')) return <Activity size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('sling')) return <LinkIcon size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('grid') || t.includes('gride') || t.includes('gaiola')) return <GridFour size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('lounge') || t.includes('loja') || t.includes('privê')) return <Armchair size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('x vídeos') || t.includes('xvideos') || t.includes('produções')) return <VideoCamera size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('facebook')) return <FacebookLogo size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('instagram')) return <InstagramLogo size={32} weight="duotone" className="text-[#d10a0a]" />;
    if (t.includes('twitter') || t.includes(' do x ') || t.includes(' x e ')) return <TwitterLogo size={32} weight="fill" className="text-[#d10a0a]" />;
    
    return <Camera size={32} weight="duotone" className="text-[#d10a0a]" />;
  };

  const handleItemClick = (item: GalleryItem) => {
    if (item.link) {
      window.open(item.link, '_blank');
    } else if (item.image) {
      const idx = allImages.findIndex(i => i.image === item.image);
      if (idx !== -1) setLightboxIndex(idx);
    }
  };

  if (loading) {
    return (
        <div className="w-full flex-grow flex items-center justify-center bg-rg-black text-[#d10a0a] font-alfa text-xl uppercase animate-pulse pt-32 pb-32">
            Carregando Galeria...
        </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col items-center bg-rg-black font-barlow text-white">
      <SEO 
         title={config.seoTitle || "Galeria"} 
         description={config.seoDescription || "Conheça os 400m² de estrutura do Upgrade Club: Dark / Play Ground com 4 slings e equipamentos BDSM, Lounge, Fumódromo, Vestiário e Bar."} 
         keywords={config.seoKeywords}
         image={config.seoImage}
         ogTitle={config.ogTitle}
         noindex={config?.seoNoindex || false}
         ogDescription={config.ogDescription}
      />
      {/* Grid de Seções */}
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 min-h-[50vh]">
         <PromoBannerRenderer page="galeria" position="top" />
         {categories.length === 0 && (
             <div className="text-center text-gray-500 font-oswald uppercase tracking-widest text-lg py-20">
                 Nenhuma imagem disponível na galeria no momento. O administrador precisa acessar o Painel de Controle e SALVAR a galeria pela primeira vez.
             </div>
         )}
         
         {(() => {
            const filtered = categories.filter(cat => cat.items.length > 0);

            const renderLocacoesBanner = () => {
              return null;
              if (locationBanner && locationBanner.enabled === false) return null;
              const bTitle = locationBanner?.title || 'Locação para produções e conteúdos.';
              const bText = locationBanner?.text || 'O cenário perfeito para criadores de conteúdo. Atmosfera underground autêntica, liberdade total e privacidade para as suas gravações.';
              const bButton = locationBanner?.buttonText || 'FAÇA SUA RESERVA';
              const bLink = locationBanner?.buttonLink || '/locacao';
              const bImg = locationBanner?.bgImage || locationBanner?.image || "https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg";

              return (
              <section className="w-full mb-16 md:mb-24 mt-8">
                <div 
                  className="relative group overflow-hidden border border-[#d10a0a]/20 bg-gradient-to-b from-[#151515] to-[#0a0a0a] hover:border-[#d10a0a]/60 transition-all duration-700 cursor-pointer shadow-[0_10px_40px_rgba(0,0,0,0.8)] hover:shadow-[0_0_60px_rgba(209, 10, 10,0.15)] flex flex-col items-center justify-center p-6 md:p-8 min-h-[140px]"
                  onClick={() => window.location.href = bLink}
                >
                  <img src={bImg} alt="Background" className="absolute inset-0 w-full h-full object-cover opacity-30 group-hover:opacity-40 transition-opacity duration-700" />
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#d10a0a]/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#d10a0a]/10 via-[#111]/10 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-1000 scale-150 group-hover:scale-100 pointer-events-none"></div>

                  <div className="relative z-10 flex flex-col lg:flex-row items-center gap-6 lg:gap-12 w-full max-w-6xl justify-between">

                    <div className="flex-grow flex flex-col text-center lg:text-left gap-3 md:gap-4">
                       <div className="flex items-center justify-center lg:justify-start gap-4">
                         <div className="flex-shrink-0 relative">
                            <div className="absolute inset-0 bg-[#d10a0a]/20 blur-xl rounded-full scale-150 group-hover:bg-[#d10a0a]/40 transition-colors duration-700"></div>
                            <VideoCamera 
                              size={44} 
                              weight="duotone" 
                              className="relative text-[#d10a0a] drop-shadow-[0_0_10px_rgba(209, 10, 10,0.6)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-700 ease-out" 
                            />
                         </div>
                         <h2 className="text-2xl md:text-3xl font-oswald uppercase text-[#d10a0a] drop-shadow-lg tracking-wider transition-colors duration-500" style={{ textShadow: '0 4px 10px rgba(0,0,0,0.8)' }}>
                            {bTitle}
                         </h2>
                       </div>
                       <p className="text-xs md:text-sm text-gray-300 font-barlow leading-relaxed uppercase tracking-widest max-w-3xl">
                          {bText}
                       </p>
                    </div>

                    <div className="flex-shrink-0 origin-center group-hover:scale-105 transition-transform duration-500 mt-4 lg:mt-0">
                       <button className="pointer-events-none bg-[#d10a0a] text-white font-oswald font-medium px-6 py-4 md:px-10 md:py-5 text-sm md:text-lg tracking-widest shadow-[0_0_30px_rgba(209,10,10,0.4)] rounded-none transition-all uppercase whitespace-nowrap group-hover:bg-[#b00808] group-hover:shadow-[0_0_30px_rgba(209,10,10,0.6)]">
                          {bButton}
                       </button>
                    </div>
                  </div>
                </div>
              </section>
            )};

            return (
               <>
                 {filtered.map((section, idx) => {
                   const isLounge = section.title.toLowerCase().includes('lounge') && filtered.findIndex(c => c.title.toLowerCase().includes('lounge')) === idx;
                   return (
                   <React.Fragment key={idx}>
                     <section className="mb-16 md:mb-24 w-full">
                       <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-4 border-b border-[#d10a0a]/20 pb-4 mb-8">
                         <div className="hidden md:block">
                           {getIconForCategory(section.title)}
                         </div>
                         <h2 className="text-[#d10a0a] text-3xl font-oswald font-bold tracking-wide uppercase text-center md:text-left">{section.title}</h2>
                       </div>
                       
                       {(() => {
                          const lowerTitle = section.title.toLowerCase();
                          const isCarousel = /rg|vídeos|video|twitter|instagram|facebook|x/i.test(lowerTitle);
                          
                          const containerClass = isCarousel 
                            ? `flex overflow-x-auto snap-x snap-mandatory md:grid ${lowerTitle.includes('twitter') || lowerTitle.includes('instagram') || lowerTitle.includes('facebook') ? 'md:grid-cols-5' : 'md:grid-cols-3'} gap-2 md:gap-4 w-full hide-scrollbar pb-4`
                            : `grid grid-cols-2 ${lowerTitle.includes('twitter') || lowerTitle.includes('instagram') || lowerTitle.includes('facebook') ? 'md:grid-cols-5' : 'md:grid-cols-3'} gap-2 md:gap-4 w-full pb-4`;

                          return (
                            <div className={containerClass}>
                              {section.items.map((item, i) => {
                                const isEmbed = item.link && (item.link.includes('xvideos.com') || item.link.includes('twitter.com') || item.link.includes('x.com') || item.link.includes('instagram.com'));
                                let aspectClass = "aspect-video"; // default for images and xvideos
                                if (item.link) {
                                   if (item.link.includes('twitter.com') || item.link.includes('x.com')) aspectClass = "aspect-square";
                                   if (item.link.includes('instagram.com')) aspectClass = "aspect-[4/5]";
                                }

                                return (
                                <div key={i} onClick={() => !isEmbed && handleItemClick(item)} className={`relative ${isCarousel ? 'shrink-0 w-[85vw] md:w-full snap-center' : 'w-full'} ${aspectClass} rounded-none overflow-hidden bg-[#111] border border-white/10 transition-all flex items-center justify-center ${isEmbed ? '' : 'group cursor-pointer hover:border-[#d10a0a] hover:shadow-[0_0_15px_rgba(209, 10, 10,0.3)]'}`}>
                                {item.image ? (
                                    <img src={item.image} alt={item.label} className="w-full h-full object-cover group-hover:scale-105 group-hover:brightness-110 transition-all duration-500" />
                                ) : item.link ? (
                                    <LinkPreview url={item.link} title={item.label} />
                                ) : (
                                    <div className="flex flex-col items-center justify-center opacity-50 p-6 text-center group-hover:opacity-100 transition-opacity">
                                        {getIconForCategory(section.title)}
                                        <span className="mt-4 font-oswald text-xs uppercase tracking-widest text-white">Sem Imagem</span>
                                    </div>
                                )}
                                
                                {!isEmbed && (
                                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-4 flex items-end opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                    <span className="font-oswald text-xs md:text-sm uppercase tracking-widest font-bold text-white shadow-black drop-shadow-md">
                                      {item.label}
                                    </span>
                                  </div>
                                )}

                                {!isEmbed && item.link && (
                                    <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity flex items-center justify-center">
                                        <LinkIcon size={48} className="text-white drop-shadow-md translate-y-4 group-hover:translate-y-0 transition-all duration-300" />
                                    </div>
                                )}
                            </div>
                          )})}
                            </div>
                          );
                       })()}
                     </section>
                     {isLounge && renderLocacoesBanner()}
                   </React.Fragment>
                 )})}
                 
                 {!filtered.some(cat => cat.title.toLowerCase().includes('lounge')) && renderLocacoesBanner()}
                <PromoBannerRenderer page="galeria" position="bottom" />
               </>
            );
         })()}
      </div>

      {/* Lightbox Modal */}
      {lightboxIndex !== null && (
        <div className="fixed inset-0 z-[100000] bg-black/90 flex flex-col items-center justify-center p-4 backdrop-blur-sm" onClick={() => setLightboxIndex(null)}>
           
           <div className="fixed top-20 left-0 right-0 flex justify-center z-[100001]">
              <div className="bg-black/50 backdrop-blur-md px-6 py-3 rounded-full flex gap-4 border border-white/10 shadow-lg cursor-pointer hover:bg-black/80 transition-colors" onClick={() => setLightboxIndex(null)}>
                 <button className="text-white hover:text-[#d10a0a] transition-colors flex items-center gap-2 uppercase tracking-widest font-oswald text-sm">
                    <X size={20} weight="bold" /> FECHAR
                 </button>
              </div>
           </div>

           <button 
              className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-[#d10a0a] p-4 hidden md:block cursor-pointer z-[100002]" 
              onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex - 1 + allImages.length) % allImages.length); }}
           >
             <CaretLeft size={48} />
           </button>

           <img src={allImages[lightboxIndex]?.image} alt={allImages[lightboxIndex]?.label || "Ampliada"} className="max-w-[95vw] max-h-[85vh] object-contain shadow-[0_0_50px_rgba(0,0,0,0.8)] animate-[fadeUpConsent_0.4s_ease]" onClick={(e) => e.stopPropagation()} />

           <button 
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-[#d10a0a] p-4 hidden md:block cursor-pointer z-[100002]" 
              onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex + 1) % allImages.length); }}
           >
             <CaretRight size={48} />
           </button>
        </div>
      )}

    </div>
  );
}
