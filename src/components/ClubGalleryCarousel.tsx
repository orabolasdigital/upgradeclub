import React, { useState, useEffect, useRef } from 'react';
import { CaretLeft, CaretRight, Images, ArrowSquareOut } from '@phosphor-icons/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link } from 'react-router-dom';
import { OFFICIAL_GALLERY_CATEGORIES, resolveOfficialGalleryCategories } from '../data/officialGallery';

interface GallerySlide {
  image: string;
  title: string;
  category: string;
}

const FALLBACK_CLUB_IMAGES: GallerySlide[] = OFFICIAL_GALLERY_CATEGORIES.flatMap((cat) =>
  cat.items
    .filter((item) => item.image && !item.link)
    .map((item) => ({
      image: item.image,
      title: item.label || cat.title,
      category: cat.title,
    }))
);

export function ClubGalleryCarousel() {
  const [slides, setSlides] = useState<GallerySlide[]>(FALLBACK_CLUB_IMAGES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const thumbnailScrollRef = useRef<HTMLDivElement>(null);

  // Carregar imagens oficiais da Galeria via Firestore
  useEffect(() => {
    let isMounted = true;
    async function fetchGalleryImages() {
      try {
        const docRef = doc(db, 'settings', 'gallery_config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && isMounted) {
          const data = docSnap.data();
          const resolvedCategories = resolveOfficialGalleryCategories(data.categories);

          const items: GallerySlide[] = resolvedCategories.flatMap((cat: any) =>
            (cat.items || [])
              .filter((i: any) => i.image && !i.link)
              .map((i: any) => ({
                image: i.image,
                title: i.label || i.title || cat.title || 'Estrutura Upgrade Club',
                category: cat.title || 'Espaço'
              }))
          );

          if (items.length > 0) {
            setSlides(items);
          }
        }
      } catch (err) {
        console.warn("Usando fotos padrão da galeria para o carrossel:", err);
      }
    }
    fetchGalleryImages();
    return () => { isMounted = false; };
  }, []);

  // Avanço automático a cada 5 segundos quando não estiver com o mouse em cima
  useEffect(() => {
    if (isHovered || slides.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isHovered, slides.length]);

  // Centralizar o thumbnail ativo no scroll horizontal
  useEffect(() => {
    if (!thumbnailScrollRef.current) return;
    const activeThumb = thumbnailScrollRef.current.children[currentIndex] as HTMLElement | undefined;
    if (activeThumb) {
      activeThumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [currentIndex]);

  const handlePrev = () => {
    setCurrentIndex(prev => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex(prev => (prev + 1) % slides.length);
  };

  // Suporte a swipe no mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 50) {
      handleNext();
    } else if (diff < -50) {
      handlePrev();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  if (slides.length === 0) return null;

  const current = slides[currentIndex];

  return (
    <div 
      className="w-full my-10 rounded-2xl bg-[#090909] border border-[#d10a0a]/30 shadow-[0_4px_30px_rgba(209, 10, 10,0.18)] overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Cabeçalho do Carrossel */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-black/60">
        <div className="flex items-center gap-2">
          <Images size={22} className="text-[#d10a0a]" weight="duotone" />
          <span className="font-alfa text-base sm:text-lg text-white uppercase tracking-wide">
            Fotos Oficiais da Estrutura
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-oswald text-xs uppercase tracking-widest text-gray-400 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
            {currentIndex + 1} de {slides.length} fotos
          </span>
          <Link 
            to="/galeria" 
            className="flex items-center gap-1.5 text-xs font-oswald uppercase tracking-wider text-[#d10a0a] hover:text-white transition-colors"
          >
            <span>Galeria Completa</span>
            <ArrowSquareOut size={14} />
          </Link>
        </div>
      </div>

      {/* Slide Principal */}
      <div 
        className="relative w-full aspect-[16/9] sm:aspect-[21/10] bg-black flex items-center justify-center overflow-hidden select-none cursor-pointer group"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleNext}
      >
        <img 
          src={current.image} 
          alt={current.title} 
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* Gradiente Inferior e Superior para Legibilidade */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent pointer-events-none" />

        {/* Rótulo e Título da Foto */}
        <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 pointer-events-none flex flex-col gap-1.5">
          <span className="inline-block w-fit font-oswald text-xs uppercase tracking-widest px-2.5 py-1 rounded bg-[#d10a0a] text-white font-bold">
            {current.category}
          </span>
          <h3 className="font-alfa text-xl sm:text-2xl text-white uppercase tracking-tight drop-shadow-md">
            {current.title}
          </h3>
        </div>

        {/* Botão Anterior */}
        <button 
          type="button"
          onClick={(e) => { e.stopPropagation(); handlePrev(); }}
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/70 hover:bg-[#d10a0a] text-white hover:text-white border border-white/20 hover:border-[#d10a0a] flex items-center justify-center transition-all duration-200 shadow-lg active:scale-95"
          title="Foto anterior"
        >
          <CaretLeft size={22} weight="bold" />
        </button>

        {/* Botão Próximo */}
        <button 
          type="button"
          onClick={(e) => { e.stopPropagation(); handleNext(); }}
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/70 hover:bg-[#d10a0a] text-white hover:text-white border border-white/20 hover:border-[#d10a0a] flex items-center justify-center transition-all duration-200 shadow-lg active:scale-95"
          title="Próxima foto"
        >
          <CaretRight size={22} weight="bold" />
        </button>
      </div>

      {/* Faixa de Miniaturas (Thumbnails Strip) */}
      <div 
        ref={thumbnailScrollRef}
        className="flex items-center gap-2 p-3 overflow-x-auto bg-[#050505] border-t border-white/10 custom-scrollbar scroll-smooth"
      >
        {slides.map((slide, idx) => {
          const isActive = idx === currentIndex;
          return (
            <button
              key={`${slide.image}-${idx}`}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`relative flex-shrink-0 w-16 h-12 sm:w-20 sm:h-14 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                isActive 
                  ? 'border-[#d10a0a] shadow-[0_0_12px_#d10a0a] scale-105 opacity-100' 
                  : 'border-white/10 opacity-50 hover:opacity-100 hover:border-white/40'
              }`}
              title={slide.title}
            >
              <img 
                src={slide.image} 
                alt={slide.title} 
                className="w-full h-full object-cover" 
                loading="lazy"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
