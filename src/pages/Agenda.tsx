import React, { useState, useEffect, useRef } from 'react';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { CaretLeft, CaretRight, Info, CalendarBlank } from '@phosphor-icons/react';
import { Button } from '../components/ui/Button';
import { motion } from 'motion/react';
import { collection, query, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useNavigate } from 'react-router-dom';
import { SEO } from '../components/seo/SEO';
import { useTranslation } from '../contexts/LanguageContext';
import { sanitizeImageUrl } from '../utils/imageUtils';
import {
  resolveEventsWithOfficialFallback,
  OFFICIAL_EVENT_GRADIENT,
  OFFICIAL_EVENT_TINT_GRADIENT,
} from '../data/officialSchedule';
import { BRAND_LOGOS } from '../data/assets';

const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export function Agenda() {
  const navigate = useNavigate();
  const dragRef = useRef(false);
  const [currentDate, setCurrentDate] = useState(new Date(2026, 3, 1));
  const [chunks, setChunks] = useState<any[][]>([]);
  const [currentChunk, setCurrentChunk] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [rawFirebaseEvents, setRawFirebaseEvents] = useState<any[]>([]);
  const { translateList, t } = useTranslation();
  const firebaseEvents = translateList(rawFirebaseEvents, ['title', 'description', 'highlight', 'infoFrequencia', 'dressCode']);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [config, setConfig] = useState<any>({});

  useEffect(() => {
    async function fetchEvents() {
      try {
        const docRef = doc(db, 'settings', 'event_details');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setConfig(docSnap.data());
        }

        const q = query(collection(db, 'events'));
        const querySnapshot = await getDocs(q);
        const fetched = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setRawFirebaseEvents(resolveEventsWithOfficialFallback(fetched));
        setErrorObj(null);
      } catch (e: any) {
        console.error("Eventos não carregados do Firestore:", e);
        setErrorObj(null);
        setRawFirebaseEvents(resolveEventsWithOfficialFallback([]));
      } finally {
        setLoading(false);
      }
    }
    fetchEvents();
  }, []);

  useEffect(() => {
    const now = new Date();
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));

    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();

  const getEventForDate = (date: Date) => {
    // Treat date as local noon to avoid timezone issues. The Agenda components create dt like:
    // dt = new Date(actualY, actualM, d, 12, 0, 0)
    
    // YYYY-MM-DD
    const pad = (n: number) => n.toString().padStart(2, '0');
    const dStr = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    
    const dayOfWeek = date.getDay().toString(); // 0-6
    const weekOfMonth = Math.ceil(date.getDate() / 7).toString(); // 1-5
    
    let filteredEvents = firebaseEvents;
    if (searchTerm.trim() !== '') {
        const term = searchTerm.toLowerCase();
        filteredEvents = firebaseEvents.filter(e => 
           (e.title && e.title.toLowerCase().includes(term)) ||
           (e.hashtags && e.hashtags.toLowerCase().includes(term)) ||
           (e.tags && e.tags.toLowerCase().includes(term)) ||
           (e.theme && e.theme.toLowerCase().includes(term))
        );
    }
    
    // Recesso oficial de Fim de Ano: 24/12/2026 até 01/01/2027 sem eventos
    if (dStr >= '2026-12-24' && dStr <= '2027-01-01') {
        return null;
    }

    // Priority 1: Data Específica (especial)
    const exactMatch = filteredEvents.find(e => e.frequencyType === 'especial' && e.specificDate === dStr);
    
    // Priority 2: selectedDates explicitly matches
    const explicitDateMatch = exactMatch ? null : filteredEvents.find(e => {
       if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) {
           return e.selectedDates.includes(dStr);
       }
       return false;
    });

    // Fallback: Check if it's the old format (e.date === dStr)
    const oldMatch = (exactMatch || explicitDateMatch) ? null : filteredEvents.find(e => e.date === dStr);

    // Fallback recorrente (semanal / mensal) APENAS para eventos SEM selectedDates preenchido
    const recurrenceMatch = (exactMatch || explicitDateMatch || oldMatch) ? null : filteredEvents.find(e => {
        if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) {
            return false;
        }
        if (e.frequencyType === 'mensal') {
            const weekArr = Array.isArray(e.weekOfMonth) ? e.weekOfMonth.map(String) : [String(e.weekOfMonth)];
            return String(e.dayOfWeek) === String(dayOfWeek) && weekArr.includes(String(weekOfMonth));
        }
        if (e.frequencyType === 'semanal') {
            return String(e.dayOfWeek) === String(dayOfWeek);
        }
        return false;
    });

    const match = exactMatch || explicitDateMatch || oldMatch || recurrenceMatch;
    if (match) {
        const enriched = { ...match };
        
        const year = date.getFullYear();
        const month = date.getMonth();
        const day = date.getDate();

        const pad = (n: number) => n.toString().padStart(2, '0');
        const mStr = pad(month + 1);
        const dStrPad = pad(day);
        const dateStrPadded = `${year}-${mStr}-${dStrPad}`;
        const dateStrNoPad = `${year}-${month + 1}-${day}`;
        const mdPadded = `${mStr}-${dStrPad}`;
        const mdNoPad = `${month + 1}-${day}`;

        // 1. Specific image for date (dateImages)
        let dateSpecificImg = undefined;
        if (enriched.dateImages && typeof enriched.dateImages === 'object') {
            dateSpecificImg = enriched.dateImages[dateStrPadded] || 
                              enriched.dateImages[dateStrNoPad] || 
                              enriched.dateImages[mdPadded] || 
                              enriched.dateImages[mdNoPad];
        }

        if (dateSpecificImg && typeof dateSpecificImg === 'string' && dateSpecificImg.trim()) {
            enriched.imageUrl = sanitizeImageUrl(dateSpecificImg.trim());
            enriched.img = enriched.imageUrl;
            enriched.image = enriched.imageUrl;
        } else {
            // 2. Resolve Tag
            let editionTag = '';
            if (enriched.dateTags && typeof enriched.dateTags === 'object') {
                editionTag = enriched.dateTags[dateStrPadded] || 
                             enriched.dateTags[dateStrNoPad] || 
                             enriched.dateTags[mdPadded] || 
                             enriched.dateTags[mdNoPad] || '';
            }
            if (!editionTag && enriched.editionTag) editionTag = String(enriched.editionTag);
            if (!editionTag && Array.isArray(enriched.tags) && enriched.tags.length > 0) editionTag = enriched.tags.join(' ');
            if (!editionTag && typeof enriched.tags === 'string') editionTag = enriched.tags;
            if (!editionTag && (window as any).EDITION_TAGS) {
                editionTag = (window as any).EDITION_TAGS[mdNoPad] || (window as any).EDITION_TAGS[mdPadded] || '';
            }

            // 3. Tag-to-Image mapping (thematic editions)
            let tagImg = '';
            if (editionTag) {
                const tagLower = editionTag.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                if (tagLower.includes('malhado') || tagLower.includes('hardplay') || tagLower.includes('musculo') || tagLower.includes('fit')) {
                    tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                } else if (tagLower.includes('executivo') || tagLower.includes('hunter')) {
                    tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                } else if (tagLower.includes('gang')) {
                    tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                } else if (tagLower.includes('blind')) {
                    tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                } else if (tagLower.includes('feet') || tagLower.includes('pes') || tagLower.includes('foot') || tagLower.includes('piss')) {
                    if ((enriched.title || '').toLowerCase().includes('piss')) {
                        tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                    }
                } else if (tagLower.includes('leather')) {
                    tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                }
            }

            const baseImg = tagImg || enriched.imageUrl || enriched.socialShareImage || enriched.img || enriched.image;
            enriched.imageUrl = sanitizeImageUrl(baseImg);
            enriched.img = enriched.imageUrl;
            enriched.image = enriched.imageUrl;
        }

        return enriched;
    }

    return null;
  };

  useEffect(() => {
    if (isMobile) {
      if(loading) return;
      const evs: any[] = [];
      const today = new Date();
      today.setHours(0,0,0,0);

      for (let m = currentMonth; m <= currentMonth + 2; m++) {
        let actualM = m % 12;
        let actualY = currentYear + Math.floor(m / 12);
        
        const daysInM = new Date(actualY, actualM + 1, 0).getDate();
        for (let d = 1; d <= daysInM; d++) {
          const dt = new Date(actualY, actualM, d, 12, 0, 0); // adjust time to avoid timezone offset issues
          
          if (dt >= today) {
             const ev = getEventForDate(dt);
             if (ev) evs.push({...ev, _date: dt});
          }
        }
      }

      // Group by chunks of 5 events instead of by week
      const evsWithActualEvents = evs.filter((item: any) => {
         const dt = new Date(item._date.getFullYear(), item._date.getMonth(), item._date.getDate(), 12, 0, 0);
         return getEventForDate(dt) != null;
      });

      // Sort chronologically
      evsWithActualEvents.sort((a: any, b: any) => {
          const dA = new Date(a._date.getFullYear(), a._date.getMonth(), a._date.getDate(), 0, 0, 0).getTime();
          const dB = new Date(b._date.getFullYear(), b._date.getMonth(), b._date.getDate(), 0, 0, 0).getTime();
          return dA - dB;
      });

      // Show past events at the end or keep them chronological? The previous logic sorted today first, then future, then past. Let's keep that logic for sorting before chunking if desired, or simpler: just chronological.
      // Retaining original sort logic from renderMobileChunks:
      evsWithActualEvents.sort((a: any, b: any) => {
          const dA = new Date(a._date.getFullYear(), a._date.getMonth(), a._date.getDate(), 0, 0, 0).getTime();
          const dB = new Date(b._date.getFullYear(), b._date.getMonth(), b._date.getDate(), 0, 0, 0).getTime();
          const t = today.getTime();
          
          const isAToday = dA === t;
          const isBToday = dB === t;
          if (isAToday) return -1;
          if (isBToday) return 1;

          const isAPast = dA < t;
          const isBPast = dB < t;
          
          if (isAPast && !isBPast) return 1; // past goes to bottom
          if (!isAPast && isBPast) return -1;

          return dA - dB; // sort chronologically otherwise
      });

      const ch = [];
      for (let i = 0; i < evsWithActualEvents.length; i += 5) {
          ch.push(evsWithActualEvents.slice(i, i + 5));
      }

      setChunks(ch);
      setCurrentChunk(0);
    }
  }, [isMobile, currentMonth, currentYear, firebaseEvents, loading]);

  const changeMonth = (dir: number) => {
    if (isMobile) {
      const next = currentChunk + dir;
      if (next >= 0 && next < chunks.length) {
        setCurrentChunk(next);
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
    } else {
      const newD = new Date(currentDate);
      newD.setMonth(newD.getMonth() + dir);
      setCurrentDate(newD);
    }
  };

  const renderCell = (dateObj: Date | null, key: string) => {
    if (!dateObj) {
       return <div key={key} className="p-2 md:p-3 md:min-h-[175px] lg:min-h-[190px] xl:min-h-[205px] bg-[#02040a]/40 border border-white/5 rounded-[12px]"></div>;
    }

    const currentYear = dateObj.getFullYear();
    const currentMonth = dateObj.getMonth();
    const day = dateObj.getDate();

    const dt = new Date(currentYear, currentMonth, day, 12, 0, 0);
    const ev = getEventForDate(dt);
    
    const today = new Date();
    today.setHours(0,0,0,0);
    const dtMidnight = new Date(currentYear, currentMonth, day, 0, 0, 0);
    const isPast = dtMidnight < today;
    const isToday = dtMidnight.getTime() === today.getTime();

    let wrapperClass = ev
      ? "calendar-cell p-[1.5px] flex flex-col justify-between group relative overflow-hidden transition-all agenda-day-card"
      : "calendar-cell p-0 flex flex-col justify-between group relative overflow-hidden bg-[#02040a]/60 border border-white/10 rounded-[12px] transition-all no-neon";

    if (!isMobile) {
      wrapperClass += " md:min-h-[175px] lg:min-h-[190px] xl:min-h-[205px]";
    }

    if (isPast && ev) {
      wrapperClass += " agenda-day-past";
    }

    if (isToday) {
       wrapperClass += " scale-[1.015] z-10";
    }

    if (isMobile) {
       wrapperClass += " h-[280px] object-cover mb-4";
    }

    const wrapperStyle: React.CSSProperties | undefined = ev
      ? undefined
      : { borderColor: 'rgba(59, 76, 255, 0.14)' };

    const cellContent = ev ? (
      <div className="relative w-full h-full flex flex-col justify-between overflow-hidden rounded-[12px] bg-[#02040a]">
        <div className="absolute inset-0 z-0 overflow-hidden">
           <img 
             src={sanitizeImageUrl(ev.imageUrl)} 
             alt={ev.title}
             onError={(e) => {
               const fallback = ev.socialShareImage || BRAND_LOGOS.squareColor;
               if (e.currentTarget.src !== fallback) {
                 e.currentTarget.src = fallback;
               }
             }}
             className="w-full h-full object-cover filter grayscale brightness-50 group-hover:grayscale-0 group-hover:brightness-75 transition-all duration-500"
           />
           <div className="absolute inset-0 opacity-35 group-hover:opacity-55 mix-blend-color" style={{ background: OFFICIAL_EVENT_TINT_GRADIENT }}></div>
           <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(209, 10, 10, 0.18) 0%, rgba(28, 26, 143, 0.22) 38%, rgba(0, 0, 0, 0.88) 100%)' }}></div>
        </div>
        
        {isPast && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60">
             <span className="text-white/40 px-3 py-1 text-[10px] md:text-xs font-barlow uppercase tracking-wider">Encerrado</span>
          </div>
        )}

        <div className="absolute top-0 left-0 w-full p-2 z-10 flex flex-col gap-1 items-start">
          {(dt.getDay() === 5 || dt.getDay() === 6) && (
            <span className="bg-[#1c1a8f]/90 text-white border border-[#3b4cff]/70 text-[8px] md:text-[9px] px-1.5 py-0.5 uppercase font-oswald font-bold tracking-widest whitespace-nowrap rounded-[4px]">
              MADRUGADA UP
            </span>
          )}
          {(() => {
            let activeTag = null;
            const pad = (n: number) => n.toString().padStart(2, '0');
            const dStr = `${currentYear}-${pad(currentMonth + 1)}-${pad(day)}`;
            
            if (ev.dateTags) {
               activeTag = ev.dateTags[dStr] || ev.dateTags[`${dStr}`];
               if (!activeTag) {
                   // Fallback for missing zero paddings just in case
                   const dStr2 = `${currentYear}-${currentMonth + 1}-${day}`;
                   activeTag = ev.dateTags[dStr2];
               }
               if (typeof activeTag === 'string') activeTag = activeTag.trim();
               if (activeTag === '') activeTag = null;
            }
            
            if (activeTag) {
               const tagLabel = Array.isArray(activeTag) ? activeTag.join(', ') : activeTag;
               return (
                 <span className="bg-black/70 text-white border text-[9px] md:text-[10px] px-2 py-0.5 uppercase font-oswald tracking-widest truncate max-w-full whitespace-nowrap rounded-[4px]" style={{ borderColor: '#d10a0a' }}>
                   {tagLabel}
                 </span>
               );
            }
            return null;
          })()}
        </div>

        <div className="absolute top-2 right-2 flex flex-col items-end z-10">
           {isToday ? (
             <div className="w-10 h-10 md:w-9 md:h-9 rounded-full flex items-center justify-center" style={{ background: OFFICIAL_EVENT_GRADIENT }}>
               <span className="text-[20px] md:text-[18px] font-bold leading-none text-white">{day}</span>
             </div>
           ) : (
             <div className="relative flex items-center justify-center text-white mr-1 mt-1">
                <span className="relative z-10 text-[32px] md:text-[24px] font-bold opacity-90">{day}</span>
             </div>
           )}
        </div>

        <div className="relative z-10 flex flex-col items-center justify-end h-full p-2.5 md:p-3.5 pb-2.5 text-center w-full mt-auto bg-gradient-to-t from-black/95 via-black/45 to-transparent">
           <h4 className="font-oswald text-[22px] md:text-[17px] lg:text-[19px] font-bold uppercase leading-tight mb-2 max-w-[96%] truncate whitespace-nowrap text-[#3b4cff]">{ev.emoji ? `${ev.emoji} ` : ''}{ev.title}</h4>
           {!isPast && (
              <div
                className="w-full mt-1 py-1.5 md:py-1.5 px-2.5 font-oswald uppercase tracking-[0.16em] text-[11px] md:text-[10px] font-medium transition-all duration-300 rounded-[8px] border flex items-center justify-center gap-1.5 group/btn"
                style={{ background: 'rgba(2, 4, 10, 0.78)', borderColor: 'rgba(59, 76, 255, 0.45)' }}
              >
                 <span className="text-gray-200 group-hover/btn:text-white transition-colors pointer-events-none">Saiba Mais</span>
                 <span className="text-[#d10a0a] group-hover/btn:text-white transition-all duration-300 transform group-hover/btn:translate-x-1 pointer-events-none text-[12px] leading-none">&rarr;</span>
              </div>
           )}
        </div>
      </div>
    ) : (
      <div className="flex flex-col items-center justify-center w-full h-full p-2 text-[#444] opacity-55 relative pointer-events-none">
        <div className="absolute top-2 left-2.5 font-oswald text-xs text-gray-500">{dtMidnight.getDate()}</div>
        <CalendarBlank size={22} weight="light" className="mb-1 text-gray-600" />
        <span className="hidden md:block font-oswald text-[9px] uppercase tracking-widest text-gray-600">Fechado</span>
      </div>
    );

    const pad = (n: number) => n.toString().padStart(2, '0');
    const dStr = `${currentYear}-${pad(currentMonth + 1)}-${pad(day)}`;

    const handleEventClick = (e: React.MouseEvent) => {
        if (dragRef.current) return;
        if (ev && !isPast) {
            const weekDays = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
            const d = new Date(currentYear, currentMonth, day);
            const dow = weekDays[d.getDay()];
            const yearStr = currentYear.toString();
            const monthStr = pad(currentMonth+1);
            const dayStr = pad(day);
            const cleanTitle = ev.title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
            const slug = `${cleanTitle}${dow}${yearStr}${monthStr}${dayStr}`;
            navigate(`/agenda/evento/${slug}`);
        }
    };

    if (ev && !isPast) {
       return (
           <div 
               key={key} 
               onClick={handleEventClick}
               className={wrapperClass + ' cursor-pointer'} 
               style={wrapperStyle}
           >
               {cellContent}
           </div>
       );
    }

    return (
       <div 
           key={key} 
           className={wrapperClass} 
           style={wrapperStyle}
       >
           {cellContent}
       </div>
    );
  };

  const handleDragEnd = (event: any, info: any) => {
    if (info.offset.x < -50) changeMonth(1); 
    if (info.offset.x > 50) changeMonth(-1); 
  };

  const renderMobileChunks = () => {
     if (loading) return <div className="text-center py-20 text-[#d10a0a] font-oswald animate-pulse">CARREGANDO...</div>;
     const ch = chunks[currentChunk];
     if (!ch || ch.length === 0) return <div className="text-center py-20 text-rg-muted">Nenhum evento neste período.</div>;
     
     return (
       <motion.div 
         drag="x" 
         dragConstraints={{ left: 0, right: 0 }} 
         dragElastic={0.2}
         onDragStart={() => dragRef.current = true}
         onDragEnd={(e, info) => {
             setTimeout(() => { dragRef.current = false; }, 50);
             handleDragEnd(e, info);
         }}
         className="flex flex-col gap-4 touch-pan-y"
       >
         <div className="text-center text-xs text-gray-500 mb-2 mt-2 font-oswald uppercase flex items-center justify-center gap-2">
           <CaretLeft size={12} /> Deslize para navegar pelos eventos <CaretRight size={12} />
         </div>
         {ch.map((ev: any, i: number) => (
           renderCell(ev._date, `mc-${currentChunk}-${i}`)
         ))}
       </motion.div>
     );
  };

  const renderGrid = () => {
    if (loading) {
       return <div className="text-center py-20 text-[#3b4cff] font-oswald w-full flex items-center justify-center animate-pulse">CARREGANDO AGENDA...</div>;
    }
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    // Semana começa no DOMINGO (0): DOM, SEG, TER, QUA, QUI, SEX, SÁB
    const leadingEmptyDays = firstDay;

    const cells = [];
    for (let i = 0; i < leadingEmptyDays; i++) {
       cells.push(renderCell(null, `empty-${currentMonth}-${i}`));
    }
    for (let d = 1; d <= daysInMonth; d++) {
       cells.push(renderCell(new Date(currentYear, currentMonth, d), `day-${currentMonth}-${d}`));
    }

    const desktopWeekdays = [
      { label: 'DOM', isOpen: true },
      { label: 'SEG', isOpen: true },
      { label: 'TER', isOpen: false },
      { label: 'QUA', isOpen: false },
      { label: 'QUI', isOpen: false },
      { label: 'SEX', isOpen: true },
      { label: 'SÁB', isOpen: true },
    ];

    return (
       <div className="grid grid-cols-7 w-full neon-box bg-[#02040a] p-2.5 md:p-3.5 gap-2 md:gap-2.5">
         {desktopWeekdays.map((wk) => (
           <div
             key={wk.label}
             className={`text-center font-oswald py-3 text-sm md:text-base font-bold uppercase tracking-widest border-b ${
               wk.isOpen
                 ? 'text-[#3b4cff] border-[#d10a0a]/40'
                 : 'text-gray-500 border-white/10'
             }`}
           >
             {wk.label}
           </div>
         ))}
         {cells}
       </div>
    );
  };

  const mobileDateLabel = isMobile && chunks[currentChunk]?.length > 0 
    ? (chunks[currentChunk][0] as any)._date 
    : currentDate;

  const titleStr = `${t(MONTH_NAMES[mobileDateLabel.getMonth()])} ${mobileDateLabel.getFullYear()}`;

  const fadeUpVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.175, 0.885, 0.32, 1.275] } }
  };

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
         title={config.seoTitle || "Agenda"} 
         description={config.seoDescription || "Confira a agenda completa de eventos e festas do Upgrade Club."}
         keywords={config.seoKeywords}
         image={config.seoImage}
         ogTitle={config.ogTitle}
         noindex={config?.seoNoindex || false}
         ogDescription={config.ogDescription}
      />
      
      <div className="w-full max-w-7xl md:max-w-[1680px] mx-auto px-4 lg:px-10 py-10 md:py-16 flex flex-col items-center gap-8 min-h-screen">
         <PromoBannerRenderer page="agenda" position="top" />
         {/* Controls and Title */}
         <div className="flex justify-between items-center w-full relative z-30">
            <button onClick={() => changeMonth(-1)} className="flex items-center justify-center p-3 md:px-4 md:py-2.5 neon-btn-outline cursor-pointer">
               <CaretLeft className="w-6 h-6 md:w-5 md:h-5" />
            </button>

            <div className="flex flex-col items-center flex-grow overflow-hidden">
               <h2 className="text-[#3b4cff] uppercase font-alfa tracking-wider m-0 text-center leading-none text-[28px] md:text-4xl whitespace-nowrap">
                 {titleStr}
               </h2>
            </div>

            <button onClick={() => changeMonth(1)} className="flex items-center justify-center p-3 md:px-4 md:py-2.5 neon-btn-outline cursor-pointer">
               <CaretRight className="w-6 h-6 md:w-5 md:h-5" />
            </button>
         </div>

         {/* Content */}
         <div className="w-full pointer-events-auto py-2 md:py-6 relative z-10">
           {errorObj && (
              <div className="bg-red-500/10 border border-red-500 text-red-500 font-oswald text-center p-4 mb-8">
                 {errorObj}
              </div>
           )}
           {isMobile ? renderMobileChunks() : renderGrid()}
            <PromoBannerRenderer page="agenda" position="bottom" />
         </div>
      </div>
    </div>
  );
}
