import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Check, Plus, MapPin, Info, TwitterLogo, WhatsappLogo, FacebookLogo, CopySimple, ShareNetwork, InstagramLogo, UsersThree } from '@phosphor-icons/react';
import { SEO } from '../components/seo/SEO';
import { useTranslation } from '../contexts/LanguageContext';
import { sanitizeImageUrl } from '../utils/imageUtils';
import { BRAND_LOGOS } from '../data/assets';
import {
  Interativo,
  getInterativoPhotoUrl,
  getInterativoSocialDisplay,
  parseFetichesHashtags,
  makeEventInterativoDocId,
  MAX_INTERATIVOS_PER_EVENT,
} from '../utils/interativos';
import {
  OFFICIAL_EVENTS,
  OFFICIAL_EVENT_GRADIENT,
  OFFICIAL_EVENT_TINT_GRADIENT,
  getInterativosWindowForDay,
  getOfficialEventColor,
} from '../data/officialSchedule';

interface Event {
  id: string;
  title: string;
  description?: string;
  date?: string;
  specificDate?: string;
  frequencyType?: string;
  time?: string;
  startTime?: string;
  endTime?: string;
  theme?: string;
  color?: string;
  emoji?: string;
  highlight?: string;
  audience?: string;
  estimatedAudience?: string | number;
  hashtags?: string;
  tags?: string | string[];
  dateTags?: Record<string, string>;
  dateImages?: Record<string, string>;
  editionTag?: string;
  socialShareImage?: string;
  infoFrequencia?: string;
  publico?: string;
  priceAdvance?: number;
  priceDoor?: number;
  promo?: string;
  dressCode?: string;
  imageUrl?: string;
  createdAt: number;
}

import { CheckoutModal } from '../components/CheckoutModal';
import { Button } from '../components/ui/Button';

// Help parse custom event URLs: /agenda/evento/slug-dia-dd-mm-yyyy
const parseSlug = (slugStr?: string) => {
  if (!slugStr) return null;
  
  // Try matching the new standard format: {titleSlug}{dow}{YYYYMMDD}
  // e.g. allleathersexta20260619
  const mNew = slugStr.match(/^(.*?)(segunda|terca|quarta|quinta|sexta|sabado|domingo)?(\d{8})$/i);
  if (mNew) {
    const titleSlug = mNew[1];
    const dateStr = mNew[3]; // e.g. "20260619"
    const year = dateStr.slice(0, 4);
    const month = dateStr.slice(4, 6);
    const day = dateStr.slice(6, 8);
    return {
      date: `${year}-${month}-${day}`,
      titleSlug: titleSlug
    };
  }

  // Fallback to match the old format: {titleSlug}-{dow}-{DD}-{MM}-{YYYY}
  // e.g. all-leather-sexta-19-06-2026
  const mOld = slugStr.match(/^(.*?)-((?:segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?)-(\d{1,2})-(\d{1,2})-(\d{4})$/i);
  if (mOld) {
    const day = mOld[3].padStart(2, '0');
    const month = mOld[4].padStart(2, '0');
    const year = mOld[5];
    return {
      date: `${year}-${month}-${day}`,
      titleSlug: mOld[1]
    };
  }

  return null;
};

export function EventDetails() {
  const { slug, id } = useParams<{ slug?: string; id?: string }>();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);

  const slugInfo = useMemo(() => {
    return parseSlug(slug);
  }, [slug]);

  const passedDate = slugInfo?.date || searchParams.get('date');

  const [rawEvent, setRawEvent] = useState<Event | null>(null);
  const { translateDoc, t } = useTranslation();
  const event = rawEvent ? translateDoc(rawEvent, ['title', 'description', 'highlight', 'infoFrequencia', 'dressCode']) : null;

  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [socialProof, setSocialProof] = useState<number>(0);
  const [countdown, setCountdown] = useState<string>('');
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const shareUrl = typeof window !== 'undefined' ? window.location.href.split('#')[0] : `https://upgradeclub.com.br/agenda/evento/${slug || id}`;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: event?.title || 'Upgrade Club',
          text: `🔥 Confira ${event?.title} no Upgrade Club!`,
          url: shareUrl
        });
      } catch (err) {}
    } else {
      handleCopyLink();
    }
  };
  const [adminFee, setAdminFee] = useState<number>(3);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [eventConfig, setEventConfig] = useState<any>(null);
  const [linkedInterativos, setLinkedInterativos] = useState<Interativo[]>([]);


  useEffect(() => {
    async function fetchEvent() {
      if (!id && !slug) return;
      try {
        let docSnap: any = null;
        let resolvedId = id || (!slugInfo ? slug : (slugInfo ? null : slug)); // If we don't have slugInfo, assume slug IS the ID.

        if (resolvedId) {
          const docRef = doc(db, 'events', resolvedId);
          docSnap = await getDoc(docRef).catch(() => null);
        }
        
        // If not found by ID, try searching by titleSlug if slugInfo exists
        if ((!docSnap || !docSnap.exists()) && slugInfo) {
          try {
            const { collection, getDocs } = await import('firebase/firestore');
            const snap = await getDocs(collection(db, 'events'));
            const targetClean = slugInfo.titleSlug.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
            
            for (const d of snap.docs) {
              const data = d.data();
              const titleClean = (data.title || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
              if (titleClean === targetClean) {
                docSnap = d;
                resolvedId = d.id;
                break;
              }
            }
          } catch (e) {
             console.warn("Failed to fetch events from Firestore for title match:", e);
          }
        }

        const [configRes, eventConfigSnap] = await Promise.all([
          fetch('/api/public/checkout-config').catch(() => null),
          getDoc(doc(db, 'settings', 'event_details')).catch(() => null)
        ]);
        
        if (configRes && configRes.ok) {
           const { adminFeePercentage } = await configRes.json();
           setAdminFee(parseFloat(adminFeePercentage) || 3);
        }

        if (eventConfigSnap && eventConfigSnap.exists()) {
           const data = eventConfigSnap.data();
           setEventConfig({
             includedList: data.includedList || 'Armário individual com chave\nChuveiros e duchas higiênicas\nPreservativos e gel lubrificante',
             notIncludedList: data.notIncludedList || 'Aluguel de Toalha e Chinelo\nBebidas e Combos no Bar\nAcessórios e produtos na loja',
             structureList: data.structureList || '400m² com ambientes amplos, arejados e climatizados\nBar completo, Lounge com TVs e Fumódromo\nLabirinto Cruising (Darkroom) com Camão e Pissing Zone\n4 Slings e Equipamentos BDSM\nVestiário com Armários Individuais\nChuveiros e Duchas Higiênicas',
             noticesList: data.noticesList || 'As datas podem ser ajustadas conforme pontos facultativos e feriados.\nDependendo da movimentação, o clube pode fechar ou abrir mais cedo.',
             restrictionsList: data.restrictionsList || 'Exclusivamente para homens gays/bi maiores de 18 anos.\nÉ expressamente proibido o porte de celulares ou dispositivos eletrônicos (exceto recepção; guarde no armário).\nDress Code LIVRE: cueca, sunga, jockstrap, roupas de fetiche, acessórios, roupa convencional ou pelado.',
             ticketBlockTitle: data.ticketBlockTitle || 'Entrada Antecipada',
             ticketBlockText: data.ticketBlockText || 'Tipo de ingresso',
             ticketRulesList: data.ticketRulesList || 'Compra antecipada com desconto\nIngresso não é reembolsável\nVálido exclusivamente na data do evento\nUso pessoal e intransferível',
             ticketAuxText: data.ticketAuxText || ''
           });
        } else {
           setEventConfig({
             includedList: 'Armário individual com chave\nChuveiros e duchas higiênicas\nPreservativos e gel lubrificante',
             notIncludedList: 'Aluguel de Toalha e Chinelo\nBebidas e Combos no Bar\nAcessórios e produtos na loja',
             structureList: '400m² com ambientes amplos, arejados e climatizados\nBar completo, Lounge com TVs e Fumódromo\nLabirinto Cruising (Darkroom) com Camão e Pissing Zone\n4 Slings e Equipamentos BDSM\nVestiário com Armários Individuais\nChuveiros e Duchas Higiênicas',
             noticesList: 'As datas podem ser ajustadas conforme pontos facultativos e feriados.\nDependendo da movimentação, o clube pode fechar ou abrir mais cedo.',
             restrictionsList: 'Exclusivamente para homens gays/bi maiores de 18 anos.\nÉ expressamente proibido o porte de celulares ou dispositivos eletrônicos (exceto recepção; guarde no armário).\nDress Code LIVRE: cueca, sunga, jockstrap, roupas de fetiche, acessórios, roupa convencional ou pelado.',
             ticketBlockTitle: 'Entrada Antecipada',
             ticketBlockText: 'Tipo de ingresso',
             ticketRulesList: 'Compra antecipada com desconto\nIngresso não é reembolsável\nVálido exclusivamente na data do evento\nUso pessoal e intransferível',
             ticketAuxText: ''
           });
        }

        let foundEvent: Event | null = null;
        
        if (docSnap && docSnap.exists()) {
          foundEvent = { id: docSnap.id, ...docSnap.data() } as Event;
        }

        // Fallback para a programação oficial se o evento ainda não estiver salvo no Firestore
        if (!foundEvent) {
          const cleanStr = (s: string) =>
            (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

          const targetById = resolvedId ? OFFICIAL_EVENTS.find((ev) => ev.id === resolvedId) : null;
          const targetBySlug = !targetById && slugInfo
            ? OFFICIAL_EVENTS.find((ev) => cleanStr(ev.title) === cleanStr(slugInfo.titleSlug))
            : null;
          const matchedOfficial = targetById || targetBySlug;
          if (matchedOfficial) {
            foundEvent = {
              ...matchedOfficial,
              createdAt: Date.now(),
            } as unknown as Event;
          }
        }

        if (foundEvent) {
          const ev = foundEvent;
          const eventOverrideDateStr = passedDate || ev.specificDate || ev.date || new Date().toISOString().split('T')[0];
          try {
            const dateObj = new Date(eventOverrideDateStr + "T12:00:00");
            const year = dateObj.getFullYear();
            const month = dateObj.getMonth() + 1; // 1-based format
            const day = dateObj.getDate();

            const dateStrPadded = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
            const dateStrNoPad = `${year}-${month}-${day}`;
            const mdPadded = `${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
            const mdNoPad = `${month}-${day}`;

            // Fetch linked interativos for this event occurrence
            try {
              const linkDocId = makeEventInterativoDocId(ev.id, dateStrPadded);
              const linkSnap = await getDoc(doc(db, 'event_interativos', linkDocId)).catch(() => null);
              if (linkSnap && linkSnap.exists()) {
                const linkData = linkSnap.data() as any;
                const ids: string[] = Array.isArray(linkData.interativoIds)
                  ? linkData.interativoIds.slice(0, MAX_INTERATIVOS_PER_EVENT)
                  : [];
                if (ids.length > 0) {
                  const personSnaps = await Promise.all(
                    ids.map((pid) => getDoc(doc(db, 'interativos', pid)).catch(() => null))
                  );
                  const resolvedPeople = personSnaps
                    .filter((s): s is any => Boolean(s && s.exists()))
                    .map((s) => ({ id: s.id, ...(s.data() as any) } as Interativo))
                    .filter((p) => p.ativo !== false);
                  setLinkedInterativos(resolvedPeople);
                } else {
                  setLinkedInterativos([]);
                }
              } else {
                setLinkedInterativos([]);
              }
            } catch (intErr) {
              console.warn('Não foi possível carregar interativos vinculados ao evento:', intErr);
              setLinkedInterativos([]);
            }

            // 1. Specific image for date (dateImages)
            let dateSpecificImg = undefined;
            if (ev.dateImages && typeof ev.dateImages === 'object') {
              dateSpecificImg = ev.dateImages[dateStrPadded] || 
                                ev.dateImages[dateStrNoPad] || 
                                ev.dateImages[mdPadded] || 
                                ev.dateImages[mdNoPad];
            }

            if (dateSpecificImg && typeof dateSpecificImg === 'string' && dateSpecificImg.trim()) {
              ev.imageUrl = sanitizeImageUrl(dateSpecificImg.trim());
            } else {
              // 2. Resolve Tag
              const w = window as any;
              let tag = '';
              if (ev.dateTags && typeof ev.dateTags === 'object') {
                tag = ev.dateTags[dateStrPadded] || 
                      ev.dateTags[dateStrNoPad] || 
                      ev.dateTags[mdPadded] || 
                      ev.dateTags[mdNoPad] || '';
              }
              if (!tag && ev.editionTag) tag = String(ev.editionTag);
              if (!tag && Array.isArray(ev.tags) && ev.tags.length > 0) tag = ev.tags.join(' ');
              if (!tag && typeof ev.tags === 'string') tag = ev.tags;
              if (!tag && w.EDITION_TAGS) {
                tag = w.EDITION_TAGS[mdNoPad] || w.EDITION_TAGS[mdPadded] || '';
              }

              // 3. Tag-to-Image mapping
              let tagImg = '';
              if (tag) {
                const tagLower = tag.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                if (tagLower.includes('malhado') || tagLower.includes('hardplay') || tagLower.includes('musculo') || tagLower.includes('fit')) {
                  tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                } else if (tagLower.includes('executivo') || tagLower.includes('hunter')) {
                  tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                } else if (tagLower.includes('gang')) {
                  tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                } else if (tagLower.includes('blind')) {
                  tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                } else if (tagLower.includes('feet') || tagLower.includes('pes') || tagLower.includes('foot') || tagLower.includes('piss')) {
                  if ((ev.title || '').toLowerCase().includes('piss')) {
                    tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                  }
                } else if (tagLower.includes('leather')) {
                  tagImg = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                }
              }

              const baseImg = tagImg || ev.imageUrl || ev.socialShareImage;
              ev.imageUrl = sanitizeImageUrl(baseImg);
            }
          } catch (err) {}

          setRawEvent(ev);

          // Calcular Prova Social
          let configDays = {0:30,1:30,2:30,3:30,4:30,5:45,6:60} as Record<number, number>;
          try {
             const w = window as any;
             if (w.HOME_CONFIG?.socialProofConfig) {
                 configDays = w.HOME_CONFIG.socialProofConfig;
             } else {
                 const cfgSnap = await getDoc(doc(db, 'settings', 'home_config'));
                 if (cfgSnap.exists() && cfgSnap.data().socialProofConfig) {
                     configDays = cfgSnap.data().socialProofConfig;
                 }
             }
          } catch(e) {}

          const now = new Date();
          const targetDateStr = passedDate || ev.specificDate || ev.date || now.toISOString().split('T')[0];
          const targetTimeStr = ev.startTime || ev.time || '18:00';
          const targetStr = `${targetDateStr}T${targetTimeStr.replace(/H/i, ':').substring(0, 5)}`;
          const fullDateStr = targetStr.split(':').length === 2 ? `${targetStr}:00` : targetStr;
          const targetDate = new Date(fullDateStr);
          if (!isNaN(targetDate.getTime())) {
             const dayOfWeek = targetDate.getDay();
             const targetTime = targetDate.getTime();
             const rawAud = ev.estimatedAudience;
             const maxAt = (rawAud && !isNaN(Number(rawAud)) && Number(rawAud) > 0)
                ? Number(rawAud)
                : (configDays[dayOfWeek] !== undefined ? configDays[dayOfWeek] : 30);

             // REGRA OFICIAL DE PROVA SOCIAL:
             // Ativa apenas 3 dias antes do evento (3 * 24h = 72h antes) e até 5h após o início do evento
             const startProof = targetTime - (3 * 86400000);
             const endProof = targetTime + 18000000;

             if (now.getTime() < startProof || now.getTime() > endProof) {
                 // Fora do período de 3 dias: tag inativa (não exibe)
                 setSocialProof(0);
             } else {
                 // Dentro dos 3 dias: cálculo proporcional progressivo até o início do evento
                 const basePct = 0.60;
                 if (now.getTime() >= targetTime) {
                     setSocialProof(maxAt);
                 } else {
                     const progress = Math.min(1, Math.max(0, (now.getTime() - startProof) / (targetTime - startProof)));
                     const at = Math.floor(maxAt * (basePct + ((1 - basePct) * Math.pow(progress, 1.2))));
                     setSocialProof(Math.min(maxAt, Math.max(Math.floor(maxAt * basePct), at)));
                 }
             }
          }
        }
      } catch (e: any) {
        console.error("Eventos não carregados do Firestore:", e);
        setErrorObj(e && e.message ? e.message : "Eventos não carregados do Firestore");
      } finally {
        setLoading(false);
      }
    }
    fetchEvent();
  }, [id, slugInfo, passedDate]);

  useEffect(() => {
    if (!event) return;

    const getTargetDate = (ev: any) => {
      if (passedDate) return passedDate;
      if (ev.specificDate) return ev.specificDate;
      if (ev.date) return ev.date;
      if (Array.isArray(ev.selectedDates) && ev.selectedDates.length > 0) {
         // Sort dates and find the first one that is >= today
         const today = new Date().toISOString().split('T')[0];
         const sorted = [...ev.selectedDates].sort();
         const upcoming = sorted.find(d => d >= today);
         if (upcoming) return upcoming;
         return sorted[0];
      }
      return new Date().toISOString().split('T')[0];
    };

    const targetDateStr = getTargetDate(event);
    const targetTimeStr = event.startTime || event.time || '18:00';
    const targetStr = `${targetDateStr}T${targetTimeStr.replace(/H/i, ':').substring(0, 5)}`;
    const fullDateStr = targetStr.split(':').length === 2 ? `${targetStr}:00` : targetStr;
    const targetDate = new Date(fullDateStr);

    if (isNaN(targetDate.getTime())) return;

    const intervalId = setInterval(() => {
      const now = new Date();
      const difference = targetDate.getTime() - now.getTime();

      if (difference <= 0) {
        setHasStarted(true);
        setCountdown('O EVENTO COMEÇOU');
        clearInterval(intervalId);
      } else {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((difference / 1000 / 60) % 60);
        const seconds = Math.floor((difference / 1000) % 60);

        const pad = (n: number) => n.toString().padStart(2, '0');
        setCountdown(`FALTAM ${pad(days)} DIAS ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
      }
    }, 1000);

    return () => clearInterval(intervalId);
  }, [event, passedDate]);

  const handleCheckout = async () => {
    const rawPrice = event?.priceAdvance;
    const numPrice = Number(String(rawPrice ?? '').replace(/[^\d.,]/g, '').replace(',', '.'));
    if (!event || isNaN(numPrice) || numPrice <= 0) {
       alert("Preço antecipado não definido para este evento.");
       return;
    }
    
    setIsCheckoutModalOpen(true);
  };

  const handleCheckoutClose = useCallback(() => setIsCheckoutModalOpen(false), []);
  const checkoutItemData = useMemo(() => {
    const basePrice = parseFloat(event?.priceAdvance?.toString().replace(/[^\d.,]/g, '').replace(',', '.') || '0');
    const taxValue = basePrice * (adminFee / 100);
    const getTargetDate = (ev: any) => {
      if (passedDate) return passedDate;
      if (ev?.specificDate) return ev.specificDate;
      if (ev?.date) return ev.date;
      if (ev && Array.isArray(ev.selectedDates) && ev.selectedDates.length > 0) {
         const today = new Date().toISOString().split('T')[0];
         const sorted = [...ev.selectedDates].sort();
         const upcoming = sorted.find(d => d >= today);
         if (upcoming) return upcoming;
         return sorted[0];
      }
      return new Date().toISOString().split('T')[0];
    };
    
    const targetDateStr = getTargetDate(event);
    return {
      title: `Antecipado: ${event?.title}`,
      price: basePrice + taxValue,
      quantity: 1,
      basePrice,
      taxValue,
      eventDate: targetDateStr
    };
  }, [event?.title, event?.priceAdvance, adminFee, passedDate, event?.specificDate, event?.date]);

  const scrollToCheckout = () => {
    const el = document.getElementById('checkout-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading) {
    return <div className="min-h-screen bg-black flex items-center justify-center text-[#d10a0a] font-alfa text-xl uppercase animate-pulse">Carregando evento...</div>;
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white">
        <h1 className="font-oswald text-4xl text-[#d10a0a] mb-4">EVENTO NÃO ENCONTRADO</h1>
        {errorObj && (
           <div className="bg-red-500/10 border border-red-500 text-red-500 font-oswald text-center p-4 mb-8">
              Atenção: {errorObj}
           </div>
        )}
        <Link to="/agenda" className="font-oswald text-gray-400 hover:text-white uppercase tracking-widest border border-gray-600 px-6 py-2">Voltar à Agenda</Link>
      </div>
    );
  }

  const getWeekdayText = () => {
    const dStr = passedDate || event.date || new Date().toISOString().split('T')[0];
    const dateObj = new Date(dStr + "T12:00:00");
    const day = dateObj.getDay();
    const weekNum = Math.ceil(dateObj.getDate() / 7);
    const titleL = event.title?.toLowerCase() || '';
    const isScatRaw = titleL.includes('scat raw') || titleL.includes('pig rush');
    
    if (event.frequencyType === 'semanal') {
       if (day === 0) return 'Todo Domingo';
       if (day === 1) return 'Toda Segunda-Feira';
       if (day === 2) return 'Toda Terça-Feira';
       if (day === 3) return 'Toda Quarta-Feira';
       if (day === 4) return 'Toda Quinta-Feira';
       if (day === 5) return 'Toda Sexta-Feira';
       if (day === 6) return 'Todo Sábado';
    }
    if (event.frequencyType === 'mensal') {
       if (isScatRaw && day === 6 && weekNum === 4) {
           return 'Todo 4º Sábado Bimestral';
       }
       if (day === 5) return `Toda ${weekNum}ª Sexta do Mês`;
       if (day === 6) return `Todo ${weekNum}º Sábado do Mês`;
       if (day === 0) return `Todo ${weekNum}º Domingo do Mês`;
       const diasW = ["Domingo", "Segunda-Feira", "Terça-Feira", "Quarta-Feira", "Quinta-Feira", "Sexta-Feira", "Sábado"];
       return `Toda ${weekNum}ª ${diasW[day]}`;
    }
    return '';
  };
  const daySpecificTag = (event.dateTags && passedDate && event.dateTags[passedDate]);
  const activeTag = daySpecificTag || event.tags;
  const frequencyText = daySpecificTag || event.infoFrequencia || activeTag || getWeekdayText();

  const getFullDateText = () => {
    const dStr = passedDate || event?.date || new Date().toISOString().split('T')[0];
    try {
      const dateObj = new Date(dStr + "T12:00:00");
      if (isNaN(dateObj.getTime())) return '';
      
      const weekday = dateObj.toLocaleDateString('pt-BR', { weekday: 'long' });
      const day = dateObj.getDate();
      const month = dateObj.toLocaleDateString('pt-BR', { month: 'long' });
      const year = dateObj.getFullYear();
      
      const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
      
      return `${capitalizedWeekday}, ${day} de ${month} de ${year}`;
    } catch (e) {
      return '';
    }
  };

  const getTargetDate = (ev: any) => {
      if (passedDate) return passedDate;
      if (ev?.specificDate) return ev.specificDate;
      if (ev?.date) return ev.date;
      if (ev && Array.isArray(ev.selectedDates) && ev.selectedDates.length > 0) {
         const today = new Date().toISOString().split('T')[0];
         const sorted = [...ev.selectedDates].sort();
         const upcoming = sorted.find(d => d >= today);
         if (upcoming) return upcoming;
         return sorted[0];
      }
      return new Date().toISOString().split('T')[0];
  };

  const targetDateStrForSeo = getTargetDate(event);
  const targetTimeStrForSeo = event.startTime || event.time || '18:00';
  const targetEndDateForSeo = event.endTime || '23:59';

  const eventJsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    "name": event.title,
    "startDate": `${targetDateStrForSeo}T${targetTimeStrForSeo}:00`,
    "endDate": `${targetDateStrForSeo}T${targetEndDateForSeo}:00`,
    "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
    "eventStatus": "https://schema.org/EventScheduled",
    "location": {
      "@type": "Place",
      "name": "Upgrade Club",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "R. Santa Isabel, 198, Vila Buarque",
        "addressLocality": "São Paulo",
        "postalCode": "01221-010",
        "addressRegion": "SP",
        "addressCountry": "BR"
      }
    },
    "image": [
      event.imageUrl || BRAND_LOGOS.squareColor
    ],
    "description": event.description || `Evento ${event.title} no Upgrade Club`,
    "offers": {
      "@type": "Offer",
      "url": window.location.href,
      "price": event.priceAdvance || 50,
      "priceCurrency": "BRL",
      "availability": "https://schema.org/InStock",
      "validFrom": new Date().toISOString()
    },
    "organizer": {
      "@type": "Organization",
      "name": "Upgrade Club",
      "url": "https://upgradeclub.com.br"
    }
  };

  
  const getEventScheduleFormatted = () => {
    let start = (event?.startTime || '').trim();
    let end = (event?.endTime || '').trim();

    if (!start && event?.time) {
      const timeMatch = event.time.match(/(\d{1,2}(?::\d{2}|h)?)/gi);
      if (timeMatch && timeMatch.length >= 1) {
        start = timeMatch[0];
        if (!end && timeMatch.length >= 2) {
          end = timeMatch[1];
        }
      }
    }

    start = start || '18:00';
    end = end || '23:00';

    const formatTimeItem = (t: string) => {
      const clean = t.toLowerCase().replace('h', '').trim();
      if (!clean.includes(':')) {
        return `${clean.padStart(2, '0')}:00`;
      }
      const [h, m] = clean.split(':');
      return `${h.padStart(2, '0')}:${(m || '00').padEnd(2, '0')}`;
    };

    return `${formatTimeItem(start)} às ${formatTimeItem(end)}`;
  };

  const rawEventImg = sanitizeImageUrl((passedDate && (event as any).dateImages?.[passedDate]) || (event as any).socialShareImage || event.imageUrl);
  const resolvedEventImage = rawEventImg 
    ? (rawEventImg.startsWith('http') ? rawEventImg : (typeof window !== 'undefined' ? `${window.location.origin}${rawEventImg.startsWith('/') ? '' : '/'}${rawEventImg}` : `https://upgradeclub.com.br${rawEventImg.startsWith('/') ? '' : '/'}${rawEventImg}`))
    : BRAND_LOGOS.squareColor;

  const resolvedEventColor = getOfficialEventColor(
    (event as any).dayOfWeek,
    passedDate || event.specificDate || event.date || null,
    event.color
  );

  return (
    <div className="min-h-screen w-full bg-[#030303] text-white overflow-x-hidden -mt-20 md:mt-0 pt-0 md:pt-0">
      <SEO 
         title={(event as any).socialShareTitle || event.title} 
         description={(event as any).socialShareDesc || event.description || `Confira o evento ${event.title} no Upgrade Club. ${frequencyText}`}
         image={resolvedEventImage}
         jsonLd={eventJsonLd}
         noindex={(event as any).seoNoindex || false}
      />
      {/* Top Header Navigation Element */}
      <div className="absolute top-0 left-0 w-full p-6 z-50 flex justify-between items-center pointer-events-none hidden md:flex">
         <Link to="/agenda" className="pointer-events-auto inline-flex items-center gap-2 font-oswald text-white/50 hover:text-white uppercase tracking-widest text-sm transition-colors drop-shadow-md">
           <i className="ph ph-arrow-left"></i> VOLTAR PARA AGENDA
         </Link>
      </div>

      {/* Banner Hero */}
      <section className="relative w-full h-auto min-h-[420px] md:min-h-[520px] flex flex-col items-center justify-center pt-[92px] pb-8 md:pt-24 md:pb-12 px-4 overflow-hidden shadow-[0_10px_60px_rgba(0,0,0,1)]">
        <style>{`
           .animated-particles {
             background-image: radial-gradient(white 1px, transparent 1px);
             background-size: 50px 50px;
             animation: particlesMove 20s linear infinite;
             opacity: 0.1;
           }
           @keyframes particlesMove {
             0% { background-position: 0 0; }
             100% { background-position: 100px 100px; }
           }
        `}</style>

        {/* Background Layer (Static) */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Base Image */}
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-[1.05]"
            style={{ backgroundImage: `url(${resolvedEventImage})`}}
          ></div>
          
          {/* Tint Red-to-Blue Gradient */}
          <div className="absolute inset-0 mix-blend-multiply opacity-75" style={{ background: 'linear-gradient(135deg, #d10a0a 0%, #1c1a8f 100%)' }}></div>
          <div className="absolute inset-0 mix-blend-color opacity-40" style={{ background: OFFICIAL_EVENT_TINT_GRADIENT }}></div>

          {/* Black Gradient on top to ensure seamless transition (escurecida por um degradê preto e finalização degradê para preto) */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-black/80 to-black/30"></div>
        </div>

        {/* Animated Particles */}
        <div className="absolute inset-0 animated-particles pointer-events-none"></div>

        <div className="relative z-10 w-full max-w-[800px] mx-auto flex flex-col items-center">
          {/* Top Tags */}
          <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-8 w-full justify-center">
            {socialProof > 0 && (
              <div className="flex items-center gap-3 bg-[#000000]/80 border border-white/10 backdrop-blur-md px-4 py-2 font-oswald text-white text-[11px] md:text-[13px] uppercase tracking-widest">
                <span className="w-2.5 h-2.5 rounded-full bg-[#39b54a] animate-pulse"></span>
                <span>{socialProof} INTERESSADOS</span>
              </div>
            )}
            <div className={`flex items-center gap-3 bg-[#000000]/80 border border-white/10 backdrop-blur-md px-4 py-2 font-oswald text-[11px] md:text-[13px] uppercase tracking-widest ${hasStarted ? 'text-gray-400' : 'text-white'}`}>
               <span
                 className={`w-2.5 h-2.5 rounded-full ${hasStarted ? 'bg-gray-400' : 'animate-pulse'}`}
                 style={!hasStarted ? { background: OFFICIAL_EVENT_GRADIENT } : undefined}
               ></span>
               <span>{hasStarted ? (countdown === 'ENCERRADO' ? 'ENCERRADO' : 'EVENTO EM ANDAMENTO') : countdown || 'CARREGANDO TEMPO...'}</span>
            </div>
          </div>

          {/* Event Title with Impact */}
          <div className="w-full text-center mb-6">
            <h1 
              className="inline-block font-alfa text-4xl md:text-6xl lg:text-[5rem] uppercase tracking-tighter leading-[1] hover:scale-105 transition-transform duration-700 ease-in-out cursor-default" 
              style={{ color: resolvedEventColor }}
              title={event.title}
            >
              {event.emoji ? `${event.emoji} ` : ''}{event.title}
            </h1>
          </div>

          {/* Subtitle / Details com horário aumentado e tag de frequência destacada */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-4 mb-8 bg-black/75 backdrop-blur-md border border-white/15 py-3.5 px-6 rounded-lg">
            <div className="flex flex-wrap items-center justify-center gap-2 text-white font-oswald uppercase tracking-wider">
              <i className="ph ph-clock text-xl md:text-2xl shrink-0" style={{ color: '#d10a0a' }}></i>
              <span className="font-bold text-white text-base md:text-xl">
                {getEventScheduleFormatted()}
              </span>
              <span className="text-white/40 text-sm md:text-base mx-1 hidden sm:inline">•</span>
              <span className="text-gray-300 text-sm md:text-base normal-case tracking-normal">
                Entrada até 1 hora antes de fechar
              </span>
            </div>

            <span className="hidden md:inline text-white/30 text-lg">|</span>

            {/* Tag destacada com a frequência */}
            <div 
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs md:text-sm font-oswald uppercase font-bold tracking-widest border"
              style={{
                background: 'linear-gradient(135deg, rgba(209, 10, 10, 0.25) 0%, rgba(28, 26, 143, 0.35) 100%)',
                borderColor: '#3b4cff',
                color: '#ffffff',
              }}
            >
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: OFFICIAL_EVENT_GRADIENT }}></span>
              <span>{frequencyText || new Date(passedDate || event.date || new Date()).toLocaleDateString('pt-BR', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>

          <Button 
            onClick={scrollToCheckout}
            variant="outline"
            fullWidth
            size="lg"
            className="max-w-[400px] border-2 border-[#d10a0a] text-[#d10a0a] hover:!bg-[#d10a0a] hover:!text-white py-5 text-lg font-bold shadow-md transition-all"
            icon={<i className="ph ph-ticket text-xl group-hover:rotate-12 transition-transform"></i>}
          >
             COMPRAR AGORA
          </Button>
        </div>
      </section>

      {/* Main Content Sections */}
      <section className="w-full max-w-[1000px] mx-auto px-4 py-4 md:py-6 flex flex-col gap-6 md:gap-10 relative z-20 mt-2 md:mt-4">
        
{/* Row 1: Included & Separated */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Incluso */}
          <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden group hover:border-[#d10a0a]/30 transition-colors shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
               <Check size={28} weight="bold" className="text-[#d10a0a]" />
               <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Incluso no Valor</h3>
            </div>
            <ul className="flex flex-col gap-4 font-barlow text-gray-300 text-base md:text-lg">
              {eventConfig?.includedList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
                <li key={idx} className="flex items-start gap-3"><Check size={20} className="text-[#d10a0a] shrink-0 mt-0.5" /> {item}</li>
              ))}
            </ul>
          </div>
          
          {/* Pago à Parte */}
          <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden group hover:border-[#d10a0a]/30 transition-colors shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
               <Plus size={28} weight="bold" className="text-[#d10a0a]" />
               <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Pago à parte</h3>
            </div>
            <ul className="flex flex-col gap-4 font-barlow text-gray-300 text-base md:text-lg">
              {eventConfig?.notIncludedList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
                <li key={idx} className="flex items-start gap-3"><Plus size={20} className="text-[#d10a0a] shrink-0 mt-0.5" /> {item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Interativos Convidados & Horário Oficial dos Interativos */}
        {(() => {
          const refDateStr = passedDate || event.specificDate || event.date || '';
          const refDow = refDateStr
            ? new Date(`${refDateStr}T12:00:00`).getDay()
            : Number((event as any).dayOfWeek ?? 6);
          const interativosWin = getInterativosWindowForDay(refDow);
          const scheduleText =
            (event as any).interativosSchedule ||
            interativosWin.label ||
            ((refDow === 5 || refDow === 6) ? '00h30 às 02h' : '20h30 às 22h');
          const expectedCount =
            (event as any).interativosCount ||
            interativosWin.count ||
            (refDow === 1 ? 2 : 3);

          return (
            <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <UsersThree size={28} weight="bold" className="text-[#d10a0a]" />
                  <div>
                    <h3 className="font-alfa text-xl md:text-2xl text-[#3b4cff] uppercase tracking-wider leading-none">
                      Interativos da Noite
                    </h3>
                    <p className="font-oswald text-xs uppercase tracking-widest text-gray-400 mt-1">
                      UpgradeBoys em ação durante o evento
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#d10a0a]/20 border border-[#d10a0a]/60 text-[#ff4d4d] font-oswald text-xs font-bold uppercase tracking-widest">
                    ★ {expectedCount} Interativos • {scheduleText}
                  </span>
                  {linkedInterativos.length > 0 && (
                    <span className="font-oswald text-xs uppercase tracking-widest text-gray-300 px-2.5 py-1 rounded-[6px] bg-white/5 border border-white/10">
                      {linkedInterativos.length === 1 ? '1 confirmado' : `${linkedInterativos.length} confirmados`}
                    </span>
                  )}
                </div>
              </div>

              <div className="mb-6 p-4 rounded-[10px] bg-[#02040a] border border-[#d10a0a]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="font-barlow text-sm md:text-base text-gray-200 leading-relaxed">
                  <strong className="font-oswald uppercase tracking-wider text-[#ff4d4d] mr-2">
                    Horário dos Interativos:
                  </strong>
                  Nesta edição os interativos atuam das <strong className="text-white">{scheduleText}</strong>
                  {' '}(Sexta e Sábado: 00h30 às 02h • Domingo e Segunda: 20h30 às 22h).
                </div>
                <Link
                  to="/interativos"
                  className="shrink-0 px-4 py-2 rounded-[8px] border border-[#3b4cff] text-white hover:bg-[#3b4cff] font-oswald text-xs font-bold uppercase tracking-widest transition-colors text-center"
                >
                  Ver Casting Completo →
                </Link>
              </div>

              {linkedInterativos.length > 0 && (
                <div className={`grid grid-cols-1 ${linkedInterativos.length > 1 ? 'md:grid-cols-2' : ''} gap-6`}>
                  {linkedInterativos.map((person) => {
                const social = getInterativoSocialDisplay(person);
                const hashtags = parseFetichesHashtags(person.fetichesHashtags);
                const accent = resolvedEventColor;
                return (
                  <div
                    key={person.id}
                    className="bg-[#0d0d0d] border border-white/10 hover:border-white/25 transition-colors flex flex-col sm:flex-row overflow-hidden"
                  >
                    {/* Foto */}
                    <div
                      className="w-full sm:w-40 md:w-44 h-64 sm:h-auto shrink-0 bg-black relative overflow-hidden border-b sm:border-b-0 sm:border-r"
                      style={{ borderColor: `${accent}55` }}
                    >
                      <img
                        src={getInterativoPhotoUrl(person)}
                        alt={person.apelido || person.nome}
                        onError={(e) => {
                          e.currentTarget.src = BRAND_LOGOS.squareColor;
                        }}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>

                    {/* Ficha Técnica */}
                    <div className="p-5 flex flex-col flex-1 gap-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4
                            className="font-alfa text-xl md:text-2xl uppercase tracking-wide leading-tight"
                            style={{ color: accent }}
                          >
                            {person.apelido || person.nome}
                          </h4>
                          {social.handle && (
                            social.url ? (
                              <a
                                href={social.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 mt-1 font-oswald text-xs md:text-sm uppercase tracking-wider text-white hover:text-[#d10a0a] transition-colors"
                              >
                                {social.platform === 'twitter' ? (
                                  <TwitterLogo size={16} weight="fill" style={{ color: accent }} />
                                ) : (
                                  <InstagramLogo size={16} weight="fill" style={{ color: accent }} />
                                )}
                                <span>{social.handle}</span>
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 mt-1 font-oswald text-xs md:text-sm uppercase tracking-wider text-gray-300">
                                {social.handle}
                              </span>
                            )
                          )}
                        </div>

                        {person.posicao && (
                          <span
                            className="px-2.5 py-1 font-oswald text-[10px] md:text-[11px] font-bold uppercase tracking-widest border"
                            style={{
                              backgroundColor: `${accent}18`,
                              borderColor: `${accent}66`,
                              color: '#ffffff',
                            }}
                          >
                            {person.posicao}
                          </span>
                        )}
                      </div>

                      {(person.altura || person.peso) && (
                        <div className="flex flex-wrap items-center gap-4 text-xs font-oswald uppercase tracking-widest text-gray-400 border-y border-white/5 py-2">
                          {person.altura && (
                            <span>
                              Altura: <strong className="text-white ml-1">{person.altura}</strong>
                            </span>
                          )}
                          {person.peso && (
                            <span>
                              Peso: <strong className="text-white ml-1">{person.peso}</strong>
                            </span>
                          )}
                        </div>
                      )}

                      {person.miniBio && (
                        <p className="font-barlow text-gray-300 text-sm md:text-base leading-relaxed">
                          {person.miniBio}
                        </p>
                      )}

                      {hashtags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-auto pt-2">
                          {hashtags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 font-oswald text-[11px] uppercase tracking-wider border"
                              style={{
                                backgroundColor: `${accent}15`,
                                borderColor: `${accent}40`,
                                color: accent,
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
                </div>
              )}
            </div>
          );
        })()}

        {/* Checkout Section CTA */}
        <div id="checkout-section" className="bg-black border border-[#d10a0a] p-4 md:p-8 flex flex-col relative shadow-[0_0_30px_rgba(209, 10, 10,0.15)] scroll-m-24 mt-2 md:mt-4 mb-4">
          
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-8 h-full">
            
            <div className="flex flex-col gap-2 w-full md:w-3/5">
              <span className="font-barlow text-gray-400 italic text-sm text-center md:text-left">{eventConfig?.ticketBlockText || 'Tipo de ingresso'}</span>
              <h2 className="font-oswald text-2xl md:text-4xl text-[#d10a0a] font-bold uppercase tracking-wide text-center md:text-left">{eventConfig?.ticketBlockTitle || 'Entrada Antecipada'}</h2>
              <ul className="text-gray-300 font-barlow text-sm md:text-base mt-2 md:mt-3 flex flex-col gap-1.5 md:gap-2 italic w-full text-center md:text-left">
                {eventConfig?.ticketRulesList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((rule: string, rIdx: number) => (
                  <li key={rIdx}>• {rule}</li>
                ))}
              </ul>
              {eventConfig?.ticketAuxText && (
                <p className="text-gray-400 font-barlow text-xs md:text-sm mt-2.5 italic text-center md:text-left">
                  {eventConfig.ticketAuxText}
                </p>
              )}
            </div>

            <div className="flex flex-col items-center md:items-end justify-center w-full md:w-2/5 gap-3 border-t border-[#d10a0a]/30 pt-6 md:border-t-0 md:pt-0 mt-4 md:mt-0">
               <span className="font-barlow text-gray-400 italic text-sm w-full text-center md:text-right hidden md:block">Preço</span>
               <div className="flex items-center md:items-end justify-center md:justify-end gap-2 flex-wrap w-full mb-6 md:mb-4">
                  <span className="font-oswald text-2xl md:text-4xl text-[#d10a0a] font-bold">R$ {Number(event.priceAdvance || 0).toFixed(2).replace('.', ',')}</span>
                  <span className="font-barlow text-gray-400 text-xs md:text-lg pb-0.5 md:pb-1">+ taxa R$ {(Number(event.priceAdvance || 0) * (adminFee / 100)).toFixed(2).replace('.', ',')}</span>
               </div>
               
               <Button 
                 variant="primary"
                 fullWidth
                 size="lg"
                 className="py-4 text-xl shadow-lg"
                 disabled={checkoutLoading}
                 onClick={handleCheckout}
               >
                 {checkoutLoading ? 'Processando...' : 'COMPRAR AGORA'}
               </Button>
            </div>
          </div>
        </div>

        {/* Structure */}
        <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-2xl">
          <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
             <i className="ph ph-buildings text-3xl text-[#d10a0a]"></i>
             <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Estrutura do Clube</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 font-barlow text-gray-200 text-base md:text-lg">
             {eventConfig?.structureList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
               <div key={idx} className="flex items-center gap-3 bg-white/5 p-3 rounded-sm"><span className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#d10a0a]"></span> {item}</div>
             ))}
          </div>
        </div>

        {/* Buttons: Members & Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
           {/* Members Button */}
           <Link to="/promocoes" className="w-full flex items-center justify-center gap-3 border border-[#d10a0a]/30 hover:border-[#d10a0a] bg-[#d10a0a]/5 hover:bg-[#d10a0a] text-[#d10a0a] hover:text-white font-alfa py-5 uppercase tracking-widest transition-all duration-300 shadow-lg">
              <i className="ph ph-star text-2xl"></i> Vantagens de Membros
           </Link>
           {/* Rules Button */}
           <Link to="/regras" className="w-full flex items-center justify-center gap-3 border border-[#d10a0a]/30 hover:border-[#d10a0a] bg-[#d10a0a]/5 hover:bg-[#d10a0a] text-[#d10a0a] hover:text-white font-alfa py-5 uppercase tracking-widest transition-all duration-300 shadow-lg">
              <i className="ph ph-scroll text-2xl"></i> Ler Regras do Clube
           </Link>
        </div>

        {/* Social Share Box */}
        <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-2xl mt-2 group hover:border-[#d10a0a]/30 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-white/5 pb-4">
             <div className="flex items-center gap-3">
                <ShareNetwork size={28} weight="bold" className="text-[#d10a0a]" />
                <div>
                   <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Compartilhar Evento</h3>
                   <p className="font-barlow text-gray-400 text-sm">Convide seus amigos e parceiros para curtir este evento no Upgrade Club.</p>
                </div>
             </div>
             {copied && (
               <span className="inline-flex items-center gap-2 bg-[#39b54a]/20 border border-[#39b54a] text-[#39b54a] font-oswald text-xs uppercase px-3 py-1.5 rounded-sm tracking-widest animate-pulse">
                 <Check size={16} weight="bold" /> Link Copiado!
               </span>
             )}
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
             {/* WhatsApp */}
             <a
               href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`🔥 Confira ${event.title} no Upgrade Club!\n${shareUrl}`)}`}
               target="_blank"
               rel="noopener noreferrer"
               className="flex items-center justify-center gap-2.5 bg-[#25D366]/10 hover:bg-[#25D366] text-[#25D366] hover:text-black border border-[#25D366]/30 hover:border-[#25D366] p-3.5 rounded-sm font-oswald uppercase tracking-wider text-sm transition-all duration-300 font-semibold shadow-md"
             >
                <WhatsappLogo size={22} weight="fill" />
                <span>WhatsApp</span>
             </a>

             {/* Facebook */}
             <a
               href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
               target="_blank"
               rel="noopener noreferrer"
               className="flex items-center justify-center gap-2.5 bg-[#1877F2]/10 hover:bg-[#1877F2] text-[#1877F2] hover:text-white border border-[#1877F2]/30 hover:border-[#1877F2] p-3.5 rounded-sm font-oswald uppercase tracking-wider text-sm transition-all duration-300 font-semibold shadow-md"
             >
                <FacebookLogo size={22} weight="fill" />
                <span>Facebook</span>
             </a>

             {/* Twitter / X */}
             <a
               href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`🔥 ${event.title} no Upgrade Club`)}`}
               target="_blank"
               rel="noopener noreferrer"
               className="flex items-center justify-center gap-2.5 bg-white/5 hover:bg-white text-white hover:text-black border border-white/20 hover:border-white p-3.5 rounded-sm font-oswald uppercase tracking-wider text-sm transition-all duration-300 font-semibold shadow-md"
             >
                <TwitterLogo size={22} weight="fill" />
                <span>Twitter / X</span>
             </a>

             {/* Copiar Link */}
             <button
               onClick={handleCopyLink}
               className="flex items-center justify-center gap-2.5 bg-[#d10a0a]/10 hover:bg-[#d10a0a] text-[#d10a0a] hover:text-white border border-[#d10a0a]/30 hover:border-[#d10a0a] p-3.5 rounded-sm font-oswald uppercase tracking-wider text-sm transition-all duration-300 font-semibold shadow-md"
             >
                <CopySimple size={22} weight="bold" />
                <span>{copied ? 'Copiado!' : 'Copiar Link'}</span>
             </button>
          </div>
        </div>

        {/* Location & Notices Container */}
        <div className="flex flex-col gap-6 mt-4">
          {/* Location */}
          <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-2xl">
            <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
               <MapPin size={28} weight="bold" className="text-[#d10a0a]" />
               <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Onde Estamos</h3>
            </div>
            <div className="grid grid-cols-1 font-barlow text-gray-200 text-base md:text-lg">
               <div className="flex items-center gap-3 bg-white/5 p-3 rounded-sm">
                  <span className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#3b4cff]"></span> 
                  <span><strong className="text-white">R. Santa Isabel, 198</strong>, Vila Buarque, São Paulo, SP, 01221-010</span>
               </div>
            </div>
          </div>

          {/* Notices */}
          <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-2xl">
            <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
               <Info size={28} weight="bold" className="text-[#3b4cff]" />
               <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Avisos Importantes</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 font-barlow text-gray-200 text-base md:text-lg">
               {eventConfig?.noticesList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
                 <div key={idx} className="flex items-center gap-3 bg-white/5 p-3 rounded-sm"><span className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#d10a0a]"></span> {item}</div>
               ))}
            </div>
          </div>
        </div>

        {/* Restrictions */}
        <div className="bg-[#080808] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-2xl mt-2">
          <div className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
             <i className="ph ph-warning-circle text-3xl text-[#d10a0a]"></i>
             <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wider">Restrições do Clube</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-barlow text-gray-200 text-base md:text-lg">
             {eventConfig?.restrictionsList?.split(/\\n|\n/).map((i: string) => i.trim()).filter(Boolean).map((item: string, idx: number) => (
               <div key={idx} className="flex items-start gap-4 bg-white/5 p-4 rounded-sm hover:bg-white/10 transition-colors">
                  <span className="w-1.5 h-1.5 shrink-0 mt-2 rounded-full bg-[#d10a0a] shadow-[0_0_8px_rgba(209, 10, 10,0.8)]"></span> 
                  <p dangerouslySetInnerHTML={{ __html: item.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>') }}></p>
               </div>
             ))}
          </div>
        </div>

        {/* Modals & Popups */}
        <CheckoutModal 
          isOpen={isCheckoutModalOpen} 
          onClose={handleCheckoutClose} 
          itemData={checkoutItemData} 
        />
        
      </section>
    </div>
  );
}

export default EventDetails;
