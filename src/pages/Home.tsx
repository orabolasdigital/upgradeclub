import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { runHomeLogic } from '../lib/homeLogic2';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';
import { useTranslation } from '../contexts/LanguageContext';
import { sanitizeImageUrl } from '../utils/imageUtils';
import { BRAND_LOGOS, LINKS } from '../data/assets';
import { DEFAULT_CLIPPING_ITEMS, isLegacyRgClippingList } from '../data/defaultClipping';
import { OFFICIAL_TESTIMONIALS, isLegacyTestimonialsList } from '../data/officialTestimonials';
import { MaintenanceNoticeBox } from '../components/home/MaintenanceNoticeBox';
import {
  Interativo,
  EventInterativoLink,
  resolveLinkedInterativos,
  getInterativoPhotoUrl,
  getInterativoSocialDisplay,
  formatDateYMD,
} from '../utils/interativos';
import {
  OFFICIAL_OPERATION_DAYS,
  getInterativosWindowForDay,
  resolveEventsWithOfficialFallback,
} from '../data/officialSchedule';

export function Home() {
  const [config, setConfig] = useState<any>(null);
  const [internalGuides, setInternalGuides] = useState<any[]>([]);
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [interativosList, setInterativosList] = useState<Interativo[]>([]);
  const [eventInterativosList, setEventInterativosList] = useState<EventInterativoLink[]>([]);
  const [clippingDocs, setClippingDocs] = useState<any[]>([]);
  const [depoimentosDocs, setDepoimentosDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorObj, setErrorObj] = useState<string | null>(null);
  const [bannerData, setBannerData] = useState<any>(null);

  const bannerInterativos = useMemo<Interativo[]>(() => {
    if (!bannerData) return [];
    if (Array.isArray(bannerData.linkedInterativos) && bannerData.linkedInterativos.length > 0) {
      return bannerData.linkedInterativos;
    }
    const rawEventId = bannerData.rawEvent?.id || bannerData.id;
    let dateYMD = bannerData.resolvedDateYMD;
    if (!dateYMD && bannerData.y !== undefined && bannerData.m !== undefined && bannerData.d !== undefined) {
      dateYMD = formatDateYMD(new Date(bannerData.y, bannerData.m, bannerData.d, 12, 0, 0));
    }
    return resolveLinkedInterativos(rawEventId, dateYMD, eventInterativosList, interativosList);
  }, [bannerData, interativosList, eventInterativosList]);

  const isMaintenanceDay = useMemo(() => {
    // REGRA: O banner de Recado/Comunicado só é exibido quando ATIVADO EXPLICITAMENTE no Painel (Balcão PDV > Configurações > Recado ou Home).
    const mCfg = config?.maintenanceNotice;
    if (!mCfg?.enabled) {
      return false;
    }

    const nowMs = Date.now();

    // 1. Verificação de janela explícita de início e fim (startAt / endAt)
    if (mCfg.startAt) {
      const startMs = new Date(mCfg.startAt).getTime();
      if (!isNaN(startMs) && nowMs < startMs) {
        return false;
      }
    }
    if (mCfg.endAt) {
      const endMs = new Date(mCfg.endAt).getTime();
      if (!isNaN(endMs)) {
        if (nowMs > endMs) return false;
        if (mCfg.mode === 'period' || mCfg.mode === 'always' || !mCfg.mode) return true;
      }
    }

    // 2. Fallback por duração em horas a partir da ativação
    if (mCfg.activatedAt && mCfg.durationHours) {
      const actTime = new Date(mCfg.activatedAt).getTime();
      const durationMs = Number(mCfg.durationHours) * 60 * 60 * 1000;
      if (!isNaN(actTime) && durationMs > 0 && nowMs - actTime > durationMs) {
        return false;
      }
    }

    if (mCfg.mode === 'always' || mCfg.mode === 'period') return true;

    const now = new Date();
    let spDay = '';
    let spFull = '';
    let dayOfWeek = now.getDay();
    try {
      const spDateParts = new Intl.DateTimeFormat('pt-BR', { 
        timeZone: 'America/Sao_Paulo', 
        day: '2-digit', 
        month: '2-digit'
      }).formatToParts(now);
      const dayPart = spDateParts.find(p => p.type === 'day')?.value;
      const monthPart = spDateParts.find(p => p.type === 'month')?.value;
      if (dayPart && monthPart) spDay = `${dayPart}/${monthPart}`;
      spFull = now.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

      const spDowStr = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short' }).format(now);
      const dowMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      if (dowMap[spDowStr] !== undefined) dayOfWeek = dowMap[spDowStr];
    } catch (_) {
      spDay = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}`;
      dayOfWeek = now.getDay();
    }

    const localYMD = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const datesList: string[] = Array.isArray(mCfg.dates) 
      ? mCfg.dates 
      : typeof mCfg.dates === 'string' 
        ? mCfg.dates.split(',').map((s: string) => s.trim()).filter(Boolean) 
        : [];

    if (datesList.some((d: string) => d && (d === spDay || d === spFull || d === localYMD))) {
      return true;
    }

    if (mCfg.mode === 'days_of_week' && Array.isArray(mCfg.daysOfWeek) && mCfg.daysOfWeek.includes(dayOfWeek)) {
      return true;
    }

    return false;
  }, [config]);

  const maintenanceProps = useMemo(() => {
    const mCfg = config?.maintenanceNotice || {};
    const now = new Date();
    let spDay = '';
    try {
      const spDateParts = new Intl.DateTimeFormat('pt-BR', { 
        timeZone: 'America/Sao_Paulo', 
        day: '2-digit', 
        month: '2-digit'
      }).formatToParts(now);
      const dayPart = spDateParts.find(p => p.type === 'day')?.value;
      const monthPart = spDateParts.find(p => p.type === 'month')?.value;
      if (dayPart && monthPart) spDay = `${dayPart}/${monthPart}`;
    } catch (_) {
      spDay = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    return {
      theme: mCfg.theme || 'amber',
      badgeDate: mCfg.badgeDate !== undefined && String(mCfg.badgeDate).trim() !== '' ? mCfg.badgeDate : `COMUNICADO • ${spDay}`,
      badgeStatus: mCfg.badgeStatus !== undefined ? mCfg.badgeStatus : 'AVISO ESPECIAL',
      title: mCfg.title || 'COMUNICADO',
      subtitle: mCfg.subtitle || '',
      highlightWord: mCfg.highlightWord !== undefined ? mCfg.highlightWord : '',
      showStarOutline: mCfg.showStarOutline ?? false,
      message: mCfg.message || '',
      bgImage: mCfg.bgImage || '',
      returnBadge: mCfg.returnBadge || 'RETORNO EM BREVE',
      agendaButtonText: mCfg.agendaButtonText !== undefined ? mCfg.agendaButtonText : 'VER PRÓXIMA AGENDA →',
      whatsappButtonText: mCfg.whatsappButtonText !== undefined ? mCfg.whatsappButtonText : 'CANAL / WHATSAPP OFICIAL',
      whatsappNumber: mCfg.whatsappNumber || '+5511963517102',
      whatsappUrl: mCfg.whatsappUrl || '',
      agendaUrl: mCfg.agendaUrl || '/agenda',
      showAgendaButton: mCfg.showAgendaButton !== false,
      showWhatsappButton: mCfg.showWhatsappButton !== false,
      footerLine1: mCfg.footerLine1 !== undefined ? mCfg.footerLine1 : 'PROGRAMAÇÃO NORMAL RETORNA EM BREVE',
      footerLine2: mCfg.footerLine2 !== undefined ? mCfg.footerLine2 : 'ACOMPANHE A RETOMADA NOS GRUPOS OFICIAIS DE WHATSAPP'
    };
  }, [config]);

  const { translateList, t } = useTranslation();

  useEffect(() => {
    async function loadDynamic() {
      const w = window as any;

      const defineGetEventFunction = (cfg: any) => {
          w.getEventForDate = function(day: number, month: number, year: number) {
             const pad = (n: number) => n.toString().padStart(2,'0');
             const filterDate = `${year}-${pad(month+1)}-${pad(day)}`;
             
             const dateObj = new Date(year, month, day, 12, 0, 0);
             const dayOfWeek = dateObj.getDay().toString();
             const weekOfMonth = Math.ceil(dateObj.getDate() / 7).toString();
             
             let possibleEvents = w.RAW_EVENTS || [];
             if (cfg?.mainEventCategory && cfg.mainEventCategory !== 'todos') {
                  possibleEvents = possibleEvents.filter((e:any) => e.category?.toLowerCase() === cfg.mainEventCategory.toLowerCase() || e.frequencyType);
             }
             
             let selected = possibleEvents.find((e:any) => e.frequencyType === 'especial' && e.specificDate === filterDate);
             
             // PRIORITY 2: Events that EXPLICITLY selected this date
             if (!selected) {
                 selected = possibleEvents.find((e:any) => {
                     if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) {
                         return e.selectedDates.includes(filterDate);
                     }
                     return false;
                 });
             }

             // PRIORITY 3: General recurring events (também usado como fallback para meses além de selectedDates)
             if (!selected) {
                 selected = possibleEvents.find((e:any) => {
                     if (e.frequencyType !== 'mensal') return false;
                     if (String(e.dayOfWeek) !== dayOfWeek) return false;
                     return Array.isArray(e.weekOfMonth)
                       ? e.weekOfMonth.map(String).includes(weekOfMonth)
                       : String(e.weekOfMonth) === weekOfMonth;
                 });
             }
             if (!selected) {
                 selected = possibleEvents.find((e:any) => {
                     if (e.frequencyType !== 'semanal') return false;
                     return String(e.dayOfWeek) === dayOfWeek;
                 });
             }

             if (!selected) return null;

             const interativosWin = getInterativosWindowForDay(dateObj.getDay());
             
             return {
                 id: selected.id,
                 title: selected.title,
                 y: year, m: month, d: day,
                 freq: selected.category || 'EVENTO',
                 entry: selected.startTime || selected.time || '21:00',
                 color: selected.color || '#d10a0a',
                 price: `R$${selected.priceAdvance || 50} | R$${selected.priceDoor || 60}`,
                 time: `${selected.startTime || (dateObj.getDay() === 5 || dateObj.getDay() === 6 ? '21:00' : '16:00')} às ${selected.endTime || (dateObj.getDay() === 5 || dateObj.getDay() === 6 ? '05:00' : '23:00')}`,
                 startTime: selected.startTime || (dateObj.getDay() === 5 || dateObj.getDay() === 6 ? '21:00' : '16:00'),
                 endTime: selected.endTime || (dateObj.getDay() === 5 || dateObj.getDay() === 6 ? '05:00' : '23:00'),
                 emoji: selected.emoji || '🔥',
                 infoFrequencia: selected.infoFrequencia || '',
                 priceAdvance: selected.priceAdvance || 50,
                 priceDoor: selected.priceDoor || 60,
                 estimatedAudience: selected.estimatedAudience || '',
                 hashtags: selected.hashtags || '',
                 interativosCount: selected.interativosCount || interativosWin.count,
                 interativosSchedule: selected.interativosSchedule || interativosWin.label,
                 img: (() => {
                      const yearStr = year.toString();
                      const monthStr = String(month + 1).padStart(2, '0');
                      const dayStr = String(day).padStart(2, '0');
                      const dateStrPadded = `${yearStr}-${monthStr}-${dayStr}`;
                      const dateStrNoPad = `${yearStr}-${month + 1}-${day}`;
                      const mdPadded = `${monthStr}-${dayStr}`;
                      const mdNoPad = `${month + 1}-${day}`;

                       // 1. Imagem específica por data configurada no evento (dateImages)
                       if (selected.dateImages && typeof selected.dateImages === 'object') {
                           const specificImg = selected.dateImages[dateStrPadded] || 
                                               selected.dateImages[dateStrNoPad] || 
                                               selected.dateImages[mdPadded] || 
                                               selected.dateImages[mdNoPad];
                           if (specificImg && typeof specificImg === 'string' && specificImg.trim()) {
                               return sanitizeImageUrl(specificImg.trim());
                           }
                       }

                       // 2. IMAGEM CADASTRADA NO EVENTO NO PAINEL DE CONTROLE (imageUrl, image, img, socialShareImage)
                       const configuredImg = selected.imageUrl || selected.image || selected.img || selected.socialShareImage;
                       if (configuredImg && typeof configuredImg === 'string' && configuredImg.trim()) {
                           return sanitizeImageUrl(configuredImg.trim());
                       }

                       // 3. Fallback: Tag temática apenas se não houver imagem cadastrada
                       let tag = '';
                       if (selected.dateTags && typeof selected.dateTags === 'object') {
                           tag = selected.dateTags[dateStrPadded] || 
                                 selected.dateTags[dateStrNoPad] || 
                                 selected.dateTags[mdPadded] || 
                                 selected.dateTags[mdNoPad] || '';
                       }
                       if (!tag && selected.editionTag) tag = String(selected.editionTag);
                       if (!tag && Array.isArray(selected.tags) && selected.tags.length > 0) tag = selected.tags.join(' ');
                       if (!tag && typeof selected.tags === 'string') tag = selected.tags;
                       if (!tag && w.EDITION_TAGS) {
                           tag = w.EDITION_TAGS[mdNoPad] || w.EDITION_TAGS[mdPadded] || '';
                       }

                       if (tag) {
                           const tagLower = tag.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                           if (tagLower.includes('malhado') || tagLower.includes('hardplay') || tagLower.includes('musculo') || tagLower.includes('fit')) {
                               return 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                           }
                           if (tagLower.includes('executivo')) {
                               return 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                           }
                           if (tagLower.includes('gang')) {
                               return 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                           }
                           if (tagLower.includes('blind')) {
                               return 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                           }
                           if (tagLower.includes('feet') || tagLower.includes('pes') || tagLower.includes('foot') || tagLower.includes('piss')) {
                               if ((selected.title || '').toLowerCase().includes('piss')) {
                                   return 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                               }
                           }
                           if (tagLower.includes('leather')) {
                               return 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                           }
                           if (tagLower.includes('urso') || tagLower.includes('bear') || tagLower.includes('truck')) {
                               return 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
                           }
                       }

                       return BRAND_LOGOS.squareColor;
                  })(),
                 highlight: selected.highlight,
                 audience: selected.audience || selected.publico,
                 desafio: selected.desafio || selected.challenge,
                 desc: selected.description || selected.desc,
                 promo: selected.promo,
                 dateTags: selected.dateTags,
                 tags: selected.tags,
                 rawEvent: selected
             };
          };
      };

      try {
          // fetch config
          const cSnap = await getDoc(doc(db, 'settings', 'home_config'));
          let cfg = cSnap.exists() ? (cSnap.data() as any) : null;

          // Radar com dados fixos oficiais conforme proporção da tabela do cliente (recálculo dinâmico desativado)

          setConfig(cfg);

          // fetch events, guides, interativos, event_interativos, clipping and depoimentos in parallel
          const [snap, gSnap, intSnap, linkSnap, clipSnap, depSnap] = await Promise.all([
            getDocs(collection(db, 'events')),
            getDocs(collection(db, 'guides')),
            getDocs(collection(db, 'interativos')).catch(() => null),
            getDocs(collection(db, 'event_interativos')).catch(() => null),
            getDocs(collection(db, 'clipping')).catch(() => null),
            getDocs(collection(db, 'depoimentos')).catch(() => null),
          ]);

          const rawDbEvents = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          const dbEvents = resolveEventsWithOfficialFallback(rawDbEvents);

          const dbGuides = gSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(d => d.id !== '_init').sort((a: any, b: any) => {
              const timeA = new Date(a.dataPublicacaoOriginal || a.createdAt).getTime();
              const timeB = new Date(b.dataPublicacaoOriginal || b.createdAt).getTime();
              return timeB - timeA;
          });

          const dbInterativos: Interativo[] = intSnap
            ? intSnap.docs
                .map(d => ({ id: d.id, ...(d.data() as any) } as Interativo))
                .filter(d => d.id !== '_init')
            : [];

          const dbEventInterativos: EventInterativoLink[] = linkSnap
            ? linkSnap.docs
                .map(d => ({ id: d.id, ...(d.data() as any) } as EventInterativoLink))
                .filter(d => d.id !== '_init')
            : [];

          const dbClipping: any[] = clipSnap
            ? clipSnap.docs
                .filter(d => d.id !== '_init' && d.id !== '_schema_init')
                .map(d => ({ id: d.id, ...(d.data() as any) }))
                .filter(d => d.status !== 'Inativo' && Boolean(d.title))
                .sort((a, b) => (Number(a.order ?? 999) - Number(b.order ?? 999)))
            : [];

          const dbDepoimentos: any[] = depSnap
            ? depSnap.docs
                .filter(d => d.id !== '_init' && d.id !== '_schema_init')
                .map(d => ({ id: d.id, ...(d.data() as any) }))
                .filter(d => d.status !== 'Inativo' && Boolean(d.text))
                .sort((a, b) => (Number(a.order ?? 999) - Number(b.order ?? 999)))
            : [];

          const translatedEvents = translateList(dbEvents, ['title', 'description', 'highlight', 'desafio', 'promo', 'infoFrequencia', 'dressCode']);
          const translatedGuides = translateList(dbGuides, ['title', 'excerpt', 'category']);

          w.RAW_EVENTS = translatedEvents;
          w.HOME_CONFIG = cfg;
          w.RAW_GUIDES = translatedGuides;
          w.RAW_INTERATIVOS = dbInterativos;
          w.RAW_EVENT_INTERATIVOS = dbEventInterativos;

          setInternalGuides(translatedGuides);
          setEventsList(translatedEvents);
          setInterativosList(dbInterativos);
          setEventInterativosList(dbEventInterativos);
          setClippingDocs(dbClipping);
          setDepoimentosDocs(dbDepoimentos);

          defineGetEventFunction(cfg);
          runHomeLogic();

          const today = new Date();
          let targetDate = new Date(today);
          let ev = null;
          let diasAvanco = 0;
          while (diasAvanco < 7) {
              ev = w.getEventForDate?.(targetDate.getDate(), targetDate.getMonth(), targetDate.getFullYear());
              if (ev) break;
              targetDate.setDate(targetDate.getDate() + 1);
              diasAvanco++;
          }
          if (ev) {
              setBannerData(ev);
          }

          w.setHomeBannerData = (data: any) => {
              if (data) setBannerData(data);
          };

          if (w.appLogicStart) {
              w.appLogicStart();
          }          // Force trigger UI updates from config
          if (cfg && cfg.radarText) {
              const rTag = document.getElementById('live-status-tag');
              if (rTag && rTag.innerText === 'ESTAMOS NOS PREPARANDO') {
                  w.radarCustomPrepare = cfg.radarText;
                  w.radarCustomMaint = cfg.maintenanceText;
              }
          }
      } catch (e: any) {
          console.error("Eventos não carregados do Firestore:", e);
          setErrorObj((e && e.message) ? e.message : "Eventos não carregados do Firestore");
      } finally {
          setLoading(false);
      }
    }
    loadDynamic();
  }, []);

  const scrollCarousel = (id: string, dir: number) => {
      const w = window as any;
      if(w.scrollCarousel) w.scrollCarousel(id, dir);
  }

  const renderIcon = (item: any, className: string) => {
      let ic = getAutoIcon(item);
      if (ic && (ic.startsWith('http') || ic.startsWith('data:'))) {
          return <img src={ic} alt={item.title} className={`${className.replace(/text-\S+/g, '')} w-[42px] h-[42px] md:w-[50px] md:h-[50px] object-contain`} />;
      }
      if (ic === 'pig' || ic === 'piggy-bank') {
          return <i className={`ph ph-piggy-bank ${className}`}></i>;
      }
      if (ic === 'fist' || ic === 'hand-fist') {
          return <i className={`ph ph-hand-fist ${className}`}></i>;
      }
      if (ic === 'poop' || ic === 'toilet') {
          return <i className={`ph ph-toilet ${className}`}></i>;
      }
      if (ic === 'chat' || ic === 'chat-circle-dots' || ic === 'chats') {
          return <i className={`ph ph-chat-circle-dots ${className}`}></i>;
      }
      if (ic === 'calendar' || ic === 'calendar-blank') {
          return <i className={`ph ph-calendar-blank ${className}`}></i>;
      }
      if (ic === 'whatsapp' || ic === 'whatsapp-logo') {
          return <i className={`ph ph-whatsapp-logo ${className}`}></i>;
      }
      if (ic === 'facebook' || ic === 'facebook-logo') {
          return <i className={`ph ph-facebook-logo ${className}`}></i>;
      }
      return <i className={`ph ph-${ic} ${className}`}></i>;
  };

  // Se loading ainda for true, renderiza a casca
  const rawGridLinks = config?.linksGrid || [
     {id: 'promocoes', title: 'Promoções', link: '/promocoes', icon: 'star', badge: 'Replay'},
     {id: 'agenda', title: 'Agenda', link: '/agenda', icon: 'calendar'},
     {id: 'interativos', title: 'Interativos', link: '/interativos', icon: 'users-three'},
     {id: 'galeria', title: 'Galeria', link: '/galeria', icon: 'image'},
     {id: 'guias', title: 'Guias', link: '/guias', icon: 'book'},
     {id: 'regras', title: 'Regras', link: '/regras', icon: 'shield'},
     {id: 'locacao', title: 'Locação', link: '/locacao', icon: 'booking'},
     {id: 'loja', title: 'Loja', link: '/loja', icon: 'shopping-cart'},
     {id: 'cardapio', title: 'Cardápio', link: '/cardapio', icon: 'book-open'},
     {id: 'grupo-whatsapp', title: 'Grupo WhatsApp', link: '#grupo-whatsapp', icon: 'whatsapp'}
  ];

  // Normaliza links rápidos: remove Primeira Vez / Voucher Consuma, Combos e Toys/Acessórios, remove tag de Loja, ajusta Galeria e garante Interativos
  const normalizedGridLinks = rawGridLinks
     .filter((item: any) => {
       const t = (item.title || '').trim().toLowerCase();
       const l = (item.link || '').trim().toLowerCase();
       return (
         l !== '/voucher' &&
         l !== '/combos' &&
         l !== '/toys' &&
         l !== '/acessorios' &&
         !t.includes('voucher consuma') &&
         t !== 'primeira vez' &&
         t !== 'combos' &&
         t !== 'toys' &&
         t !== 'acessórios' &&
         t !== 'acessorios'
       );
     })
     .map((item: any) => {
       const t = (item.title || '').trim().toLowerCase();
       const l = (item.link || '').trim().toLowerCase();
       if (t === 'membros') {
         return {
           ...item,
           title: 'Promoções',
           link: '/promocoes',
           icon: item.icon || 'star'
         };
       }
       if (t === 'loja' || l === '/loja') {
         return {
           ...item,
           title: 'Loja',
           link: '/loja',
           icon: item.icon || 'shopping-cart',
           badge: ''
         };
       }
       if (l === '/galeria' || t === 'galeria de fotos') {
         return {
           ...item,
           title: 'Galeria',
           link: '/galeria',
           icon: item.icon || 'image'
         };
       }
       return item;
     });

  const hasGaleriaLink = normalizedGridLinks.some((item: any) => {
    const t = (item.title || '').trim().toLowerCase();
    const l = (item.link || '').trim().toLowerCase();
    return l === '/galeria' || t.includes('galeria');
  });

  const withGaleriaLinks = hasGaleriaLink
    ? normalizedGridLinks
    : [
        ...normalizedGridLinks.slice(0, 2),
        { id: 'galeria', title: 'Galeria', link: '/galeria', icon: 'image' },
        ...normalizedGridLinks.slice(2),
      ];

  const hasInterativosLink = withGaleriaLinks.some((item: any) => {
    const t = (item.title || '').trim().toLowerCase();
    const l = (item.link || '').trim().toLowerCase();
    return l === '/interativos' || t.includes('interativ');
  });

  const withInterativosLinks = hasInterativosLink
    ? withGaleriaLinks
    : [
        ...withGaleriaLinks.slice(0, 2),
        { id: 'interativos', title: 'Interativos', link: '/interativos', icon: 'users-three' },
        ...withGaleriaLinks.slice(2),
      ];

  const hasGrupoWhatsappLink = withInterativosLinks.some((item: any) => {
    const t = (item.title || '').trim().toLowerCase();
    const id = (item.id || '').trim().toLowerCase();
    return id === 'grupo-whatsapp' || t.includes('grupo whatsapp');
  });

  const gridLinks = (() => {
    if (hasGrupoWhatsappLink) return withInterativosLinks;
    const cardapioIdx = withInterativosLinks.findIndex((item: any) => {
      const t = (item.title || '').trim().toLowerCase();
      const l = (item.link || '').trim().toLowerCase();
      return l === '/cardapio' || t.includes('cardápio') || t.includes('cardapio');
    });
    const wpButton = { id: 'grupo-whatsapp', title: 'Grupo WhatsApp', link: '#grupo-whatsapp', icon: 'whatsapp' };
    if (cardapioIdx === -1) {
      return [...withInterativosLinks, wpButton];
    }
    return [
      ...withInterativosLinks.slice(0, cardapioIdx + 1),
      wpButton,
      ...withInterativosLinks.slice(cardapioIdx + 1),
    ];
  })();

  function getAutoIcon(item: any) {
      if (item.icon) {
          if (item.icon.startsWith('http') || item.icon.startsWith('data:')) {
              return item.icon;
          }
          const map: Record<string, string> = {
              'info': 'info',
              'book': 'book',
              'book-open': 'book-open',
              'calendar': 'calendar-blank',
              'drink': 'martini',
              'shop': 'bag',
              'bag': 'bag',
              'shopping-cart': 'shopping-cart',
              'ticket': 'ticket',
              'shield': 'shield',
              'image': 'image',
              'key': 'key',
              'beer-bottle': 'beer-bottle',
              'fire': 'fire',
              'mask': 'mask-happy',
              'booking': 'calendar-plus',
              'star': 'star',
              'users': 'users',
              'users-three': 'users-three',
              'chat': 'chat-circle-dots',
              'pin': 'map-pin',
              'whatsapp': 'whatsapp-logo',
              'pig': 'piggy-bank',
              'fist': 'hand-fist',
              'poop': 'toilet',
              'facebook': 'facebook-logo'
          };
          if (map[item.icon]) return map[item.icon];
          return item.icon;
      }
      
      const t = (item.title || '').toLowerCase();
      if(t.includes('interativ')) return 'users-three';
      if(t.includes('voucher') || t.includes('primeira')) return 'ticket';
      if(t.includes('promo')) return 'star';
      if(t.includes('guias')) return 'compass';
      if(t.includes('agenda')) return 'calendar-blank';
      if(t.includes('card')) return 'martini';
      if(t.includes('combo')) return 'beer-bottle';
      if(t.includes('loja')) return 'bag';
      if(t.includes('galeria')) return 'image';
      if(t.includes('regras')) return 'shield-check';
      if(t.includes('membros')) return 'users';
      if(t.includes('loca')) return 'key';
      if(t.includes('sobre')) return 'info';
      if(t.includes('acess') || t.includes('toy')) return 'fire';
      return 'arrow-right';
  }

  const dayStrToInt = (str: string) => {
    const d = str.toUpperCase();
    if(d.includes('DOMINGO')) return 0;
    if(d.includes('SEGUNDA')) return 1;
    if(d.includes('TERÇA') || d.includes('TERCA')) return 2;
    if(d.includes('QUARTA')) return 3;
    if(d.includes('QUINTA')) return 4;
    if(d.includes('SEXTA')) return 5;
    if(d.includes('SÁBADO') || d.includes('SABADO')) return 6;
    return -1;
  };

  const getUpcomingEventPromoForDay = (dayStr: string) => {
     const wNum = dayStrToInt(dayStr);
     if (wNum === -1) return '';
     const now = new Date();
     const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
     const upcoming = eventsList.filter((e:any) => e.date && e.date >= todayStr).sort((a:any, b:any) => a.date.localeCompare(b.date));
     const nextEvent = upcoming.find((e: any) => {
        const d = new Date(e.date + 'T12:00:00'); // parse safely at noon
        return d.getDay() === wNum;
     });
     return nextEvent?.promo || '';
  };

  const DAY_ORDER_FRIDAY_FIRST = [5, 6, 0, 1, 2, 3, 4];

  const opDaysEnriched = (
      Array.isArray(config?.operationDays) && config.operationDays.length > 0
          ? config.operationDays
          : OFFICIAL_OPERATION_DAYS
  ).map((op: any) => {
      const dayInt = dayStrToInt(op.day);
      const dbPromo = getUpcomingEventPromoForDay(op.day);
      const interativosWin = getInterativosWindowForDay(dayInt);
      const defaultOp = OFFICIAL_OPERATION_DAYS.find((d) => d.dayInt === dayInt);
      return {
          ...op,
          dayInt,
          entryLimitText: op.entryLimitText || defaultOp?.entryLimitText || 'ENTRADA PERMITIDA ATÉ 1 HORA ANTES DO FECHAMENTO',
          interativosHours: op.interativosHours || defaultOp?.interativosHours || interativosWin.label,
          interativosCount: op.interativosCount || defaultOp?.interativosCount || interativosWin.count,
          resolvedPromo: dbPromo && dbPromo.trim() !== '' ? dbPromo : op.promo,
      };
  }).sort((a: any, b: any) => {
      const idxA = DAY_ORDER_FRIDAY_FIRST.indexOf(a.dayInt);
      const idxB = DAY_ORDER_FRIDAY_FIRST.indexOf(b.dayInt);
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

  useEffect(() => {
    if (!loading && opDaysEnriched.length > 0) {
      setTimeout(() => {
        const gradeScroll = document.getElementById('gradeScroll');
        if (gradeScroll && window.innerWidth < 1024) {
          const currentDay = new Date().getDay();
          const targetCard = gradeScroll.querySelector(`[data-dia="${currentDay}"]`) as HTMLElement;
          if (targetCard) {
            const scrollLeft = targetCard.offsetLeft - gradeScroll.offsetLeft - (gradeScroll.clientWidth / 2) + (targetCard.clientWidth / 2);
            gradeScroll.scrollTo({ left: scrollLeft, behavior: 'smooth' });
          }
        }
      }, 500);
    }
  }, [loading, opDaysEnriched]);

  const TARGET_HERO_VIDEO = 'https://video.wixstatic.com/video/02c8e0_c5b2cfc594184e6389af84e8bf882ba3/720p/mp4/file.mp4';

  const hasValidDepoimentosCollection =
    depoimentosDocs.length > 0 && !isLegacyTestimonialsList(depoimentosDocs);

  const hasValidConfigTestimonials =
    Array.isArray(config?.testimonials) &&
    config.testimonials.length > 0 &&
    !isLegacyTestimonialsList(config.testimonials);

  const baseTestimonials = hasValidDepoimentosCollection
    ? depoimentosDocs
    : hasValidConfigTestimonials
    ? config.testimonials
    : OFFICIAL_TESTIMONIALS;

  const testimonials = (() => {
    if (baseTestimonials.length >= 8) return baseTestimonials.slice(0, 8);
    const existingNames = new Set(baseTestimonials.map((t: any) => String(t?.name || '').trim().toLowerCase()));
    const extras = OFFICIAL_TESTIMONIALS.filter((t) => !existingNames.has(t.name.trim().toLowerCase()));
    return [...baseTestimonials, ...extras].slice(0, 8);
  })();

  const resolvedTestimonialsTitle =
    !config?.testimonialsTitle ||
    config.testimonialsTitle.trim().toUpperCase() === 'DEPOIMENTOS DOS CLIENTES'
      ? 'DEPOIMENTOS'
      : config.testimonialsTitle;

  let isVideo = true;
  let bannerUrl = TARGET_HERO_VIDEO;
  
  if (config?.bannerUrl && typeof config.bannerUrl === 'string' && config.bannerUrl.trim()) {
      const url = config.bannerUrl.trim();
      if (
        !url.includes('e0732cc281a84af88a08c690e311f1ea') &&
        !url.includes('c90f85f3ee824087b9ceecf8f898c700') &&
        !url.includes('02c8e0_e033922eeb3a4982a6e0c02b02f3adcb')
      ) {
          bannerUrl = url;
          isVideo = url.endsWith('.mp4') || url.includes('.mp4') || url.includes('video') || (config?.bannerVideo === true);
      }
  }

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "Upgrade Club",
    "image": BRAND_LOGOS.squareColor,
    "@id": "https://upgradesexclub.com.br",
    "url": "https://upgradesexclub.com.br",
    "telephone": "+551154691960",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "R. Santa Isabel, 198, Vila Buarque",
      "addressLocality": "São Paulo",
      "addressRegion": "SP",
      "postalCode": "01221-010",
      "addressCountry": "BR"
    }
  };

  return (
    <div className="w-full flex flex-col items-center overflow-x-hidden bg-black text-white relative">
        <SEO 
          title={config?.seoTitle || "Início"} 
          description={config?.seoDescription || "Upgrade Club, O Clube dos seus fetiches. Agenda, ingressos, locais, loja e comunidades."} 
          keywords={config?.seoKeywords}
          image={config?.seoImage}
          ogTitle={config?.ogTitle}
          noindex={config?.seoNoindex || false}
         ogDescription={config?.ogDescription}
          jsonLd={homeJsonLd} 
        />
        
        {errorObj && (
           <div className="w-full bg-red-500/10 border-b border-red-500 text-red-500 font-oswald text-center px-4 py-8 relative z-50">
              <span className="text-xl uppercase tracking-widest block font-bold mb-2">Atenção</span>
              {errorObj}
           </div>
        )}

        {/* VIDEO/PHOTO BACKGROUND IF SET IN ADMIN OR DEFAULT */}
        {isVideo ? (
            <div className="absolute top-0 left-0 w-full h-[100vh] min-h-[800px] z-[1]">
                <video
                  ref={(el) => {
                    if (el) {
                      el.defaultMuted = true;
                      el.muted = true;
                      el.volume = 0;
                    }
                  }}
                  src={bannerUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  className="w-full h-full object-cover opacity-50"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/40 via-black/80 to-black"></div>
            </div>
        ) : (
            <div className="absolute top-0 left-0 w-full h-[100vh] min-h-[800px] z-[1]" style={{ backgroundImage: `url(${bannerUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
                <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/40 via-black/80 to-black"></div>
            </div>
        )}

        {/* RADAR DE LOTAÇÃO - 100% oculto quando houver comunicado no evento do dia ou em loading */}
        {!isMaintenanceDay && !loading && (
        <div 
            id="radar-section" 
            className="w-full pt-32 pb-16 flex flex-col items-center bg-transparent relative z-10 text-center px-4"
            style={isMaintenanceDay || loading ? { display: 'none' } : {}}
        >
            <div className="flex flex-col md:flex-row items-center justify-center text-[#3b4cff]" style={{fontFamily: 'var(--font-alfa)'}}>
                <div className="flex items-center">
                    <span id="time-display" className="font-alfa text-5xl md:text-[5.5rem] tracking-[0.04em] leading-none text-[#3b4cff]" style={{ fontFamily: 'var(--font-alfa, "VarsityRegular", serif)' }}>00:00</span> 
                    <span className="text-2xl md:text-5xl mx-3 md:mx-5 text-[#3b4cff]/80 mt-1">•</span> 
                </div>
                <div id="live-status-tag" className="border border-[#d10a0a] px-6 py-2 md:px-8 md:py-2.5 text-xs md:text-lg lg:text-xl rounded-full font-oswald uppercase text-white transition-colors duration-300 bg-transparent flex items-center justify-center mt-4 md:mt-0" style={{marginTop: '0.2rem', letterSpacing: '2px'}}>
                   {config?.radarText || 'ESTAMOS NOS PREPARANDO'}
                </div>
            </div>
            
            <div id="date-display" className="text-[#d10a0a] font-barlow text-[13px] md:text-[15px] uppercase tracking-[0.25em] mt-4 md:mt-5 font-bold">
                Carregando data...
            </div>
            
            <div id="main-content-radar" className="w-full max-w-2xl mx-auto flex flex-col items-center mt-10 md:mt-16" style={{ minHeight: '260px' }}>
                {/* INJETADO VIA JS */}
            </div>
        </div>
        )}

        {/* EVENTO DO DIA BANNER */}
        <div className={`w-full flex justify-center px-4 md:px-8 relative z-20 ${isMaintenanceDay ? 'pt-32 pb-16' : 'py-10'}`} style={{ background: 'transparent' }}>
            <div 
                className={`w-full max-w-[1400px] rounded-[14px] overflow-hidden relative ${
                    isMaintenanceDay 
                        ? (maintenanceProps.theme === 'red'
                            ? 'bg-gradient-to-b from-[#140404] via-[#090202] to-[#02040a] border-2 border-red-600/80 flex flex-col items-center text-center p-8 sm:p-12 md:p-16 min-h-[420px] md:min-h-[460px] justify-center'
                            : maintenanceProps.theme === 'blue'
                              ? 'bg-gradient-to-b from-[#06091a] via-[#030610] to-[#000000] border-2 border-[#3b4cff]/80 flex flex-col items-center text-center p-8 sm:p-12 md:p-16 min-h-[420px] md:min-h-[460px] justify-center'
                              : 'bg-gradient-to-b from-[#120d05] via-[#0a0804] to-[#040404] border-2 border-amber-500/80 flex flex-col items-center text-center p-8 sm:p-12 md:p-16 min-h-[420px] md:min-h-[460px] justify-center')
                        : 'flex flex-col md:flex-row bg-[#02040a] border border-transparent group evento-pulse-anim'
                }`} 
                id="eventoPrincipal"
            >
                {isMaintenanceDay ? (
                    <MaintenanceNoticeBox {...maintenanceProps} />
                ) : (
                    <>
                      {/* Imagem */}
                <div 
                   className="absolute inset-0 md:inset-y-0 md:left-0 md:w-[45%] overflow-hidden bg-black image-reveal-container cursor-crosshair z-0"
                   onMouseMove={(e) => {
                       const rect = e.currentTarget.getBoundingClientRect();
                       const x = ((e.clientX - rect.left) / rect.width) * 100;
                       const y = ((e.clientY - rect.top) / rect.height) * 100;
                       e.currentTarget.style.setProperty('--mouse-tx', `${x}%`);
                       e.currentTarget.style.setProperty('--mouse-ty', `${y}%`);
                   }}
                >
                    <img 
                      id="imgEvento" 
                      src={bannerData?.img || bannerData?.rawEvent?.imageUrl || "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg"} 
                      onError={(e) => { 
                        const fallback = bannerData?.rawEvent?.imageUrl || "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg";
                        if (e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }} 
                      alt={bannerData?.title || "Evento Destaque Base"} 
                      className="w-full h-full object-cover brightness-[0.92] contrast-[1.05] saturate-[0.65] transition-all duration-[700ms] ease-out group-hover:scale-105" 
                    />
                    
                    {/* Efeito idêntico aos cards de eventos fetichistas: color overlay na cor do evento + gradiente suave na cor do evento para acentuar e disfarçar sem escurecer excessivamente */}
                    <div className="absolute inset-0 pointer-events-none mix-blend-color opacity-55 transition-colors duration-500" style={{ backgroundColor: 'var(--evento-cor-atual, #d10a0a)' }}></div>
                    <div className="absolute inset-0 pointer-events-none transition-colors duration-500" style={{ background: 'linear-gradient(to bottom, color-mix(in srgb, var(--evento-cor-atual, #d10a0a) 20%, transparent) 0%, rgba(2,4,10,0.78) 100%)' }}></div>

                    {/* Revelação ao passar o mouse com lanterna na cor do evento */}
                    <div className="absolute inset-0 pointer-events-none transition-transform duration-[800ms] ease-out group-hover:scale-105 flashlight-mask hidden md:block">
                         <img 
                           id="imgEventoReveal" 
                           src={bannerData?.img || bannerData?.rawEvent?.imageUrl || "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg"} 
                           onError={(e) => { 
                             const fallback = bannerData?.rawEvent?.imageUrl || "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg";
                             if (e.currentTarget.src !== fallback) {
                               e.currentTarget.src = fallback;
                             }
                           }} 
                           alt={bannerData?.title || "Evento Destaque Reveal"} 
                           className="w-full h-full object-cover saturate-[1.25] brightness-105 contrast-105" 
                         />
                         <div className="absolute inset-0 opacity-20 mix-blend-color pointer-events-none" style={{ backgroundColor: 'var(--evento-cor-atual, #d10a0a)' }}></div>
                    </div>

                    {/* Feixe de luz luminoso na cor do evento */}
                    <div className="absolute inset-0 pointer-events-none flashlight-glow hidden md:block z-10"></div>

                    {/* BLOCO EDIÇÃO ESPECIAL ALINHADO À PARTE SUPERIOR DIREITA DA IMAGEM */}
                    <div 
                        id="bannerSpecialEditionWrapper" 
                        className="absolute top-6 right-5 sm:right-6 md:top-10 md:right-8 flex flex-col items-end justify-start text-right z-20 pointer-events-none max-w-[85%]"
                        style={{ display: 'none' }}
                    >
                        <span 
                            id="bannerEditionBadge" 
                            className="font-oswald text-[10px] md:text-[11px] font-bold tracking-[0.25em] uppercase px-2.5 py-0.5 mb-1.5 shadow-md inline-block border rounded-[6px]"
                            style={{
                                backgroundColor: 'transparent',
                                color: 'var(--evento-cor-atual, #ff3838)',
                                borderColor: 'var(--evento-cor-atual, #d10a0a)'
                            }}
                        >
                            EDIÇÃO
                        </span>
                        <div 
                            id="bannerSpecialEditionText" 
                            className="font-alfa text-lg sm:text-xl md:text-2xl lg:text-3xl uppercase tracking-wider leading-none text-right text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]"
                            style={{ color: '#ffffff' }}
                        >
                        </div>
                    </div>

                    {/* INTERATIVOS CONVIDADOS SOBREPOSTOS À IMAGEM DO EVENTO */}
                    {bannerInterativos.length > 0 && (
                        <div
                            id="bannerInterativosOverlay"
                            className="absolute inset-0 z-20 pointer-events-none flex items-end justify-center overflow-hidden"
                        >
                            {/* Halo de luzes atrás da silhueta */}
                            <div
                                className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[78%] h-[62%] rounded-full blur-3xl opacity-35 pointer-events-none"
                                style={{
                                    background: 'radial-gradient(circle, var(--evento-cor-atual, #d10a0a) 0%, rgba(28,26,143,0.45) 55%, transparent 80%)',
                                }}
                            />
                            <div className="relative w-full h-full flex items-end justify-center">
                                {bannerInterativos.slice(0, 2).map((person, idx) => {
                                    const photoUrl = getInterativoPhotoUrl(person);
                                    const isFront = idx === 0;
                                    const layerClass = isFront
                                        ? 'z-20 h-[88%] max-w-[92%]'
                                        : 'z-10 h-[74%] max-w-[82%] opacity-70 -translate-y-[18%]';
                                    return (
                                        <div
                                            key={person.id}
                                            className={`absolute bottom-0 left-1/2 -translate-x-1/2 flex items-end justify-center ${layerClass}`}
                                        >
                                            <img
                                                src={photoUrl}
                                                alt={person.apelido || person.nome}
                                                onError={(e) => {
                                                    e.currentTarget.src = BRAND_LOGOS.squareColor;
                                                }}
                                                className="h-full w-auto max-w-none object-contain object-bottom dj-tv-cutout"
                                            />
                                            <div
                                                className="absolute inset-0 dj-tv-scanlines"
                                                style={{
                                                    WebkitMaskImage: `url(${photoUrl})`,
                                                    maskImage: `url(${photoUrl})`,
                                                }}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                            {/* Degradê escuro sólido na base fundindo o torso ao card */}
                            <div className="absolute inset-x-0 bottom-0 h-[38%] z-[25] bg-gradient-to-t from-[#02040a] via-[#02040a]/75 to-transparent pointer-events-none" />
                            {/* Identificação em 1 linha elevada acima do degradê */}
                            <div className="absolute inset-x-4 bottom-14 sm:bottom-16 md:bottom-[78px] z-30 flex justify-center pointer-events-none">
                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#02040a]/85 border border-white/15 backdrop-blur-sm font-oswald text-[10px] md:text-[11px] uppercase tracking-wider text-white max-w-full truncate">
                                    {bannerInterativos.slice(0, 2).map((person, idx) => {
                                        const social = getInterativoSocialDisplay(person);
                                        const name = person.apelido || person.nome;
                                        return (
                                            <React.Fragment key={person.id}>
                                                {idx > 0 && <span className="text-gray-500">•</span>}
                                                <span className="font-bold text-white truncate">{name}</span>
                                                {social.handle && (
                                                    <span className="text-gray-300 truncate">{social.handle}</span>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                    <span id="bannerDjTimeInline" className="text-gray-400"></span>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#02040a]/25 via-[#02040a]/55 to-[#02040a] md:hidden pointer-events-none"></div>
                    <div className="hidden md:block absolute top-0 bottom-0 right-0 w-32 bg-gradient-to-r from-transparent via-[#02040a]/45 to-[#02040a] pointer-events-none z-10"></div>
                </div>
                
                {/* Conteudo */}
                <div className="w-full md:w-[55%] md:ml-auto p-6 md:p-10 flex flex-col justify-center relative z-10 pt-44 sm:pt-48 md:pt-10">
                    <div className="absolute top-6 right-6 lg:top-8 lg:right-8 flex items-center gap-2 bg-[#02040a]/95 backdrop-blur-md border border-white/20 rounded-[8px] px-3 py-1.5 md:px-3.5 md:py-1.5 hidden md:flex no-neon">
                        <span className="w-2 h-2 rounded-full bg-[#d10a0a] animate-pulse"></span>
                        <span id="countdownBanner" className="font-oswald text-xs md:text-sm text-white font-bold tracking-widest uppercase">CARREGANDO...</span>
                    </div>
                
                    <div className="font-oswald text-[11px] md:text-[12px] text-gray-400 uppercase tracking-widest mb-8 flex flex-col md:flex-row md:items-center justify-between gap-1.5">
                        <span id="txtDia">BUSCANDO EVENTO...</span>
                        <div className="flex md:hidden items-center gap-2 bg-[#02040a]/95 backdrop-blur-md border border-white/20 rounded-[8px] px-3 py-1 mt-1 w-fit no-neon">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#d10a0a] animate-pulse"></span>
                            <span id="countdownBannerMobile" className="font-oswald text-xs text-white font-bold tracking-widest uppercase">CARREGANDO...</span>
                        </div>
                    </div>
                    
                    <h2 className="font-alfa text-4xl md:text-5xl text-[#d10a0a] uppercase leading-[1.02] mb-4 tracking-[0.04em] title-glow-hover" id="txtTitulo" style={{ color: 'var(--evento-cor-atual)' }}>AGUARDE...</h2>
                    
                    <p className="font-barlow text-gray-300 text-[14px] md:text-[16px] mb-6 line-clamp-3 leading-relaxed" id="txtDescricao">
                        Carregando informações do evento em destaque diretamente da agenda.
                    </p>

                    <div className="grid grid-cols-2 gap-4 mb-6 pt-5 border-t border-white/5">
                        <div className="flex flex-col items-start gap-1">
                             <div className="font-oswald text-[10px] text-[var(--evento-cor-atual)] uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--evento-cor-atual)' }}>
                                <i className="ph ph-clock text-[14px]" style={{ color: 'var(--evento-cor-atual)' }}></i> HORÁRIO
                             </div>
                             <div className="font-oswald text-white text-[15px] md:text-[17px] tracking-wide" id="txtHorario">--</div>
                        </div>
                        <div className="flex flex-col items-start gap-1">
                             <div className="font-oswald text-[10px] text-[var(--evento-cor-atual)] uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--evento-cor-atual)' }}>
                                <i className="ph ph-ticket text-[14px]" style={{ color: 'var(--evento-cor-atual)' }}></i> VALORES
                             </div>
                             <div className="font-oswald text-[var(--evento-cor-atual)] text-[15px] md:text-[17px] tracking-wide whitespace-nowrap" id="txtValorBalcao" style={{ color: 'var(--evento-cor-atual)' }}>--</div>
                             <span className="text-gray-400 font-oswald text-[11px] md:text-[12px] uppercase whitespace-nowrap" id="txtValorSite">--</span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5 mb-8 font-barlow text-[13px] md:text-[14px] text-gray-300 leading-tight border-y border-dashed border-white/10 py-5">
                        <div><strong className="text-[var(--evento-cor-atual)] mr-2 font-oswald uppercase tracking-widest text-[11px] md:text-[12px] font-medium" style={{ color: 'var(--evento-cor-atual)' }}>Destaque:</strong> <span id="txtDestaque">--</span></div>
                        <div><strong className="text-[var(--evento-cor-atual)] mr-2 font-oswald uppercase tracking-widest text-[11px] md:text-[12px] font-medium" style={{ color: 'var(--evento-cor-atual)' }}>Público:</strong> <span id="txtPublico">--</span></div>
                        <div id="desafio-info-wrapper" style={{ display: 'none' }}><strong className="text-[var(--evento-cor-atual)] mr-2 font-oswald uppercase tracking-widest text-[11px] md:text-[12px] font-medium" style={{ color: 'var(--evento-cor-atual)' }}>DJ / INTERATIVO:</strong> <span id="txtDesafio">--</span></div>
                        <div id="promo-info-wrapper" style={{ display: 'none' }}><strong className="text-[var(--evento-cor-atual)] mr-2 font-oswald uppercase tracking-widest text-[11px] md:text-[12px] font-medium" style={{ color: 'var(--evento-cor-atual)' }}>Promoção:</strong> <span id="txtPromo">--</span></div>
                    </div>

                    <div className="flex flex-col gap-3 mb-6 w-full relative z-30">
                        <div id="proofTagBannerWrapper" className="flex items-center gap-3 bg-[#02040a] border border-white/10 rounded-[10px] opacity-95 backdrop-blur-md px-4 py-2.5 font-oswald text-white text-[11px] md:text-[13px] uppercase tracking-widest w-fit no-neon" style={{ display: 'none' }}>
                            <span className="w-2.5 h-2.5 rounded-full bg-[#39b54a] drop-shadow-[0_0_8px_rgba(57,181,74,0.8)] animate-pulse"></span>
                            <span id="proofTextBanner">INTERESSADOS</span>
                        </div>
                        
                        <a 
                            href="#" 
                            id="btnBannerLink" 
                            onClick={(e) => {
                                const currentHref = e.currentTarget.getAttribute('href');
                                if (!currentHref || currentHref === '#' || currentHref === '') {
                                    e.preventDefault();
                                    const w = window as any;
                                    if (w.CURRENT_EVENT_URL && w.CURRENT_EVENT_URL !== '#') {
                                        window.location.href = w.CURRENT_EVENT_URL;
                                    } else {
                                        window.location.href = '/agenda';
                                    }
                                }
                            }}
                            className="btn-ingresso-destaque w-full text-center py-4 font-oswald text-[14px] md:text-[16px] font-bold uppercase tracking-widest rounded-[10px] flex items-center justify-center gap-2"
                        >
                            COMPRAR INGRESSO ANTECIPADO &rarr;
                        </a>
                    </div>

                    <div className="flex flex-col gap-2 font-oswald text-[9px] md:text-[10px] text-gray-500 uppercase tracking-widest leading-none">
                        <div className="flex items-center gap-1.5"><i className="ph ph-users text-[12px] md:text-[13px]" style={{ color: 'var(--evento-cor-atual)' }}></i> EVENTO EXCLUSIVO PARA HOMENS (CIS E TRANS) QUE SE RELACIONAM COM HOMENS.</div>
                        <div className="flex items-center gap-1.5"><i className="ph ph-info text-[12px] md:text-[13px]" style={{ color: 'var(--evento-cor-atual)' }}></i> O CLUBE PODE ABRIR OU FECHAR MAIS CEDO CONFORME A MOVIMENTAÇÃO E FERIADOS.</div>
                        <div className="flex items-center gap-1.5"><i className="ph ph-lock-key text-[12px] md:text-[13px]" style={{ color: 'var(--evento-cor-atual)' }}></i> ENTRADA INTRANSFERÍVEL • SEM ESTORNO DE PROMOÇÕES • VÁLIDO NA DATA DO EVENTO.</div>
                    </div>
                    </div>
                    </>
                )}
            </div>
        </div>

        {/* PRÓXIMOS EVENTOS CAROUSEL FETCHED FROM JS */}
        <div className="w-full max-w-[1400px] mx-auto py-16 md:py-24 px-4 md:px-8 bg-black relative z-20" id="proximosEventos">
            <div className="text-center mb-10 md:mb-12">
                <h2 className="font-alfa text-4xl md:text-5xl text-[#d10a0a] uppercase tracking-[0.04em] leading-none">
                    {(() => {
                        const rawTitle = String(config?.carouselTitle || '').trim();
                        const legacyTitles = ['EVENTOS FETICHISTAS', 'PRÓXIMOS EVENTOS', 'PROXIMOS EVENTOS'];
                        return !rawTitle || legacyTitles.includes(rawTitle.toUpperCase()) ? 'MADRUGADA UPGRADE' : rawTitle;
                    })()}
                </h2>
                <p className="font-barlow text-gray-300 text-sm md:text-base mt-3 max-w-2xl mx-auto">
                    {(() => {
                        const rawSub = String(config?.carouselSubtitle || '').trim();
                        const legacySubs = ['GARANTA SEU INGRESSO ANTECIPADO'];
                        return !rawSub || legacySubs.includes(rawSub.toUpperCase())
                            ? 'Sextas e sábados a Upgrade funciona a madrugada toda.'
                            : rawSub;
                    })()}
                </p>
            </div>

            <div className="relative w-full">
                <div className="carousel-grid px-4 md:px-0 hide-scrollbar snap-x snap-mandatory pb-4 flex md:grid md:grid-cols-4 gap-4 md:gap-5 overflow-x-auto w-full" id="carousel-container">
                    {/* Fetched via JS. */}
                </div>
            </div>
        </div>

        {/* GRADE DE LINKS (ICONS) */}
        <div className="w-full max-w-[1400px] mx-auto text-center bg-black mb-16 md:mb-24 px-4 md:px-8 relative z-20">
            <div className={`grid gap-4 md:gap-5 w-full ${
              (config?.linksGridColsMobile === '2' ? 'grid-cols-2' : 
               config?.linksGridColsMobile === '3' ? 'grid-cols-3' : 
               config?.linksGridColsMobile === '4' ? 'grid-cols-4' : 'grid-cols-2')
            } ${
              (config?.linksGridColsDesktop === '3' ? 'md:grid-cols-3' : 
               config?.linksGridColsDesktop === '4' ? 'md:grid-cols-4' : 
               config?.linksGridColsDesktop === '5' ? 'md:grid-cols-5' : 
               config?.linksGridColsDesktop === '6' ? 'md:grid-cols-6' : 
               config?.linksGridColsDesktop === '8' ? 'md:grid-cols-8' : 'md:grid-cols-5')
            }`}>
               {gridLinks.map((item: any, i: number) => {
                   const titleLower = (item.title || '').toLowerCase();
                   const isLoja = titleLower === 'loja' || (item.link || '').toLowerCase() === '/loja';
                   const badgeText = isLoja ? '' : (item.badge || '');
                   const linkVal = String(item.link || '#').trim();
                   const isExternal = linkVal.startsWith('http://') || linkVal.startsWith('https://');
                   const isPlaceholder = !linkVal || linkVal === '#' || linkVal.startsWith('#');

                   return (
                       <a 
                           href={linkVal} 
                           key={i}
                           target={isExternal ? '_blank' : undefined}
                           rel={isExternal ? 'noopener noreferrer' : undefined}
                           onClick={isPlaceholder ? (e) => e.preventDefault() : undefined}
                           className="grid-link-box relative flex flex-col items-center justify-center gap-4 aspect-square transition-all duration-300 group p-4 w-full cursor-pointer"
                       >
                           {badgeText && (
                               <span className="grid-badge absolute top-2.5 right-2.5 bg-[#d10a0a] text-white font-oswald font-bold text-[9px] md:text-[10px] uppercase px-2 py-0.5 rounded-[6px] tracking-wider transition-colors">
                                   {badgeText}
                               </span>
                           )}
                           {renderIcon(item, "grid-icon text-[42px] md:text-[50px] transition-all duration-300 group-hover:scale-110")}
                           <span className="grid-title font-alfa text-[14px] md:text-[16px] uppercase tracking-widest leading-tight text-center transition-colors duration-300">{item.title}</span>
                        </a>
                   );
               })}
            </div>
        </div>

        {/* FUNCIONAMENTO */}
        <div className="w-full py-16 md:py-24 px-4 md:px-8 bg-black relative flex flex-col items-center border-t border-transparent z-20">
            <h2 className="font-alfa text-5xl md:text-6xl text-[#d10a0a] uppercase tracking-[0.04em] leading-none mb-10 md:mb-12 text-center">{config?.operationTitle || 'FUNCIONAMENTO'}</h2>

            <div className="relative group w-full max-w-[1400px] flex items-center justify-center">
                <div className="flex gap-4 md:gap-5 overflow-x-auto snap-x snap-mandatory hide-scrollbar justify-start xl:justify-center w-full px-4 md:px-0" id="gradeScroll">
                    {opDaysEnriched.map((op: any, i: number) => {
                        return (
                            <div key={i} className="min-w-[240px] flex-1 p-7 md:p-8 text-center transition-all snap-center flex flex-col justify-between group dia-card relative" data-dia={op.dayInt}>
                                <div>
                                    <h3 className="font-alfa text-3xl md:text-4xl mb-6 tracking-[0.04em] text-[#3b4cff]">{op.day}</h3>
                                    <div className="font-alfa text-2xl md:text-[26px] text-white mb-2 tracking-wide leading-none">{op.openText}</div>
                                    <div className="font-oswald text-[11px] text-gray-400 mb-6 pb-5 border-b border-white/10 uppercase tracking-widest">{op.entryLimitText}</div>
                                    <div className="flex justify-between items-center text-[13px] font-oswald uppercase text-[#3b4cff] mb-3">
                                        <span className="tracking-widest">ANTECIPADO</span><span className="font-alfa text-[18px]">{op.priceAdv}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-[12px] font-oswald uppercase text-gray-300 mb-5">
                                        <span className="tracking-widest">NA ENTRADA</span><span className="font-alfa text-[15px] text-white">{op.priceDoor}</span>
                                    </div>
                                    {op.interativosHours && (
                                        <div className="mt-2 pt-4 border-t border-white/10 text-center">
                                            <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#d10a0a]/20 border border-[#d10a0a]/60 font-oswald text-[11px] uppercase tracking-widest text-[#ff4d4d] font-bold">
                                                ★ INTERATIVOS: {op.interativosHours}
                                            </span>
                                        </div>
                                    )}
                                </div>

                            </div>
                        );
                    })}
                </div>
            </div>
        </div>

        {/* DEPOIMENTOS */}
        <div className="w-full py-16 md:py-24 px-4 md:px-8 bg-black relative flex flex-col items-center border-t border-transparent z-20" id="depoimentosClientes">
            <div className="text-center mb-10 md:mb-12 px-4 max-w-3xl">
                <h2 className="font-alfa text-5xl md:text-6xl text-[#d10a0a] uppercase tracking-[0.04em] leading-none text-center">
                    {resolvedTestimonialsTitle}
                </h2>
            </div>

            <div className="relative group w-full max-w-[1400px] flex justify-center">
                <div
                    className={`grid grid-cols-1 md:grid-cols-2 ${testimonials.length === 4 || testimonials.length >= 8 ? 'xl:grid-cols-4' : 'xl:grid-cols-3'} gap-4 md:gap-5 w-full px-4 md:px-0`}
                    id="depoimentosScroll"
                >
                    {testimonials.map((dep: any, i: number) => {
                        const starCount = Math.min(5, Math.max(1, Number(dep.stars) || 5));
                        const initial = (dep.name || 'C').trim().charAt(0).toUpperCase();
                        return (
                            <div key={dep.id || i} className="neon-box flex flex-col justify-between p-6 md:p-7 text-left transition-all relative h-full">
                                <div>
                                    <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
                                        <div className="flex items-center gap-1" aria-label={`${starCount} de 5 estrelas`}>
                                            {[1, 2, 3, 4, 5].map((s) => (
                                                <i
                                                    key={s}
                                                    className={`ph-fill ph-star text-sm ${s <= starCount ? 'text-[#f59e0b]' : 'text-white/15'}`}
                                                ></i>
                                            ))}
                                        </div>
                                        <span className="font-oswald text-[10px] uppercase tracking-widest text-[#9eb0dc] flex items-center gap-1.5">
                                            <i className="ph-fill ph-seal-check text-[#3b4cff] text-sm"></i>
                                            {dep.source || 'Google'}
                                        </span>
                                    </div>

                                    <p className="font-barlow text-gray-200 text-sm md:text-[15px] leading-relaxed mb-6">
                                        “{dep.text}”
                                    </p>
                                </div>

                                <div className="flex items-center gap-3 pt-4 border-t border-white/10 mt-auto">
                                    <div className="w-10 h-10 rounded-full bg-[#1c1a8f]/40 border border-[#3b4cff]/50 flex items-center justify-center font-oswald font-bold text-white text-sm shrink-0">
                                        {initial}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="font-oswald font-bold text-white text-sm uppercase tracking-wider truncate">
                                            {dep.name}
                                        </div>
                                        <div className="font-barlow text-xs text-gray-400 truncate">
                                            {dep.role || 'Cliente Verificado'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="mt-10 md:mt-12">
                <a
                    href={LINKS.googleReviews}
                    target="_blank"
                    rel="noreferrer"
                    className="neon-btn-outline inline-flex items-center justify-center gap-2.5 px-7 py-3.5 font-oswald text-xs md:text-sm font-bold uppercase tracking-widest text-white"
                >
                    <i className="ph-fill ph-star text-[#f59e0b] text-base"></i>
                    <span>Deixe sua avaliação</span>
                    <i className="ph ph-arrow-up-right text-base"></i>
                </a>
            </div>
        </div>

        {/* NA MÍDIA (ESTÁTICO EM 2 LINHAS IGUAL À SEÇÃO DEPOIMENTOS) */}
        <div className="w-full py-16 md:py-24 px-4 md:px-8 bg-black relative flex flex-col items-center mb-10 z-20" id="noticiasSecrect">
            <div className="text-center mb-10 md:mb-12 px-4 max-w-3xl">
                <h2 className="font-alfa text-5xl md:text-6xl text-[#d10a0a] uppercase tracking-[0.04em] leading-none text-center">
                    {config?.mediaTitle || 'NA MÍDIA'}
                </h2>
            </div>

            <div className="relative group w-full max-w-[1400px] flex justify-center">
                {(() => {
                    const activeConfigMedia = (config?.mediaLinks && Array.isArray(config.mediaLinks))
                        ? config.mediaLinks.filter((m: any) => m.status !== 'Inativo')
                        : [];

                    const rawList = (clippingDocs.length > 0 && !isLegacyRgClippingList(clippingDocs))
                        ? clippingDocs
                        : (activeConfigMedia.length > 0 && !isLegacyRgClippingList(activeConfigMedia))
                            ? activeConfigMedia
                            : DEFAULT_CLIPPING_ITEMS;
                    
                    const mediaItems = rawList.slice(0, 6).map((m: any) => {
                        let portalName = (m.portal || m.source || 'Mídia').trim();
                        if (portalName.toLowerCase().includes('guia gay')) {
                            portalName = 'Guia Gay São Paulo';
                        }

                        return {
                            title: m.title,
                            url: m.url || m.link,
                            portal: portalName,
                            img: m.img || m.imageUrl || 'https://guiagaysaopaulo.com.br/public/uploads/imagens/originais/estabelecimento-foto/gay_sexo_upgrade.jpg?width=600&height=400&cp=1',
                            excerpt: m.desc || m.excerpt || '',
                            stars: Math.min(5, Math.max(1, Number(m.stars) || 5))
                        };
                    });

                    if (mediaItems.length === 0) {
                        return <p className="text-gray-500 font-barlow text-center w-full my-10">Nenhuma matéria publicada ainda.</p>;
                    }

                    return (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5 w-full px-4 md:px-0">
                            {mediaItems.map((m: any, i: number) => (
                                <a 
                                    key={i} 
                                    href={m.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="neon-box relative w-full h-[220px] md:h-[240px] flex flex-col justify-between transition-all duration-300 overflow-hidden group/card"
                                >
                                    <div className="absolute inset-0 w-full h-full bg-[#02040a] overflow-hidden pointer-events-none">
                                        <img 
                                          src={m.img} 
                                          onError={(e: any) => {
                                            e.target.src = 'https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png';
                                          }}
                                          className="w-full h-full object-cover opacity-40 group-hover/card:opacity-60 group-hover/card:scale-105 transition-all duration-700" 
                                          alt={m.title} 
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-[#02040a]/85 to-black/60"></div>
                                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/45"></div>
                                    </div>

                                    <div className="relative z-10 p-5 md:p-6 flex flex-col justify-between h-full">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="inline-flex items-center gap-1.5 font-oswald text-[11px] md:text-[12px] font-black tracking-widest px-3 py-1.5 uppercase bg-[#d10a0a] text-white rounded-[6px]">
                                                <i className="ph ph-newspaper-clipping text-sm"></i>
                                                <span>{m.portal}</span>
                                            </div>
                                            <i className="ph ph-arrow-up-right text-gray-300 group-hover/card:text-[#c40909] text-lg transition-colors"></i>
                                        </div>

                                        <div className="my-auto pt-2">
                                            <h3 className="font-oswald font-bold text-[1.05rem] md:text-[1.2rem] text-white uppercase tracking-wide leading-snug line-clamp-2 group-hover/card:text-[#c40909] transition-colors duration-300">
                                                &ldquo;{m.title}&rdquo;
                                            </h3>
                                            {m.excerpt && (
                                              <p className="font-barlow italic text-gray-300 text-[12px] md:text-[13px] line-clamp-2 leading-relaxed mt-1.5 opacity-90">
                                                &ldquo;{m.excerpt}&rdquo;
                                              </p>
                                            )}
                                        </div>

                                        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-oswald uppercase tracking-wider text-gray-400">
                                            <div className="flex items-center gap-1" title={`${m.stars} estrelas`}>
                                                {[1, 2, 3, 4, 5].map((starIdx) => (
                                                    <i 
                                                      key={starIdx} 
                                                      className={`ph-fill ph-star text-xs ${starIdx <= m.stars ? 'text-amber-400' : 'text-gray-600'}`}
                                                    ></i>
                                                ))}
                                            </div>
                                            <span className="text-[#c40909] font-bold flex items-center gap-1">
                                              Ver Matéria <i className="ph ph-caret-right"></i>
                                            </span>
                                        </div>
                                    </div>
                                </a>
                            ))}
                        </div>
                    );
                })()}
            </div>
        </div>

        <div className="w-full max-w-7xl mx-auto px-4 md:px-8">
            <PromoBannerRenderer page="inicio" position="bottom" />
        </div>

    </div>
  );
}
