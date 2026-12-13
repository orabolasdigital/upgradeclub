import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, storage } from '../../lib/pdvDb';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';
import { AdminFooterFields } from './AdminFooterFields';
import { IconSelector } from './IconSelector';
import { ImageInput } from './ImageInput';
import { AdminHeader } from './ui/AdminHeader';
import { Button } from '../ui/Button';
import {
  OFFICIAL_OPERATION_DAYS,
  OFFICIAL_RADAR_CLOSED_DAYS,
  OFFICIAL_RADAR_SCHEDULE
} from '../../data/officialSchedule';
import { DEFAULT_CLIPPING_ITEMS, isLegacyRgClippingList } from '../../data/defaultClipping';
import { OFFICIAL_TESTIMONIALS, isLegacyTestimonialsList } from '../../data/officialTestimonials';
import { ensureFirebaseAdminAuth, syncClippingCollection, syncDepoimentosCollection } from './seedAgenda';
import { BRAND_LOGOS, resolveHorizontalWhiteLogo, resolveAgeGateLogo } from '../../data/assets';

export function AdminHomeConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(6);

  const [formData, setFormData] = useState<any>({
    seoTitle: 'Início | Upgrade Club',
    seoDescription: 'Upgrade Club, O Clube dos seus fetiches. Agenda, ingressos, locais, loja e comunidades.',
    seoKeywords: 'clube, bar, balada, festas, encontros',
    seoImage: '',
    ogTitle: '',
    ogDescription: '',
    // BANNER PRINCIPAL
    bannerUrl: '',
    bannerVideo: false,

    // MOCKUP DE MANUTENÇÃO (EVENTO DO DIA)
    maintenanceNotice: {
      enabled: false,
      theme: 'amber',
      subtitle: '',
      showStarOutline: false,
      bgImage: '',
      activatedAt: '',
      durationHours: 24,
      mode: 'days_of_week',
      dates: '',
      daysOfWeek: [2, 3, 4],
      badgeDate: 'COMUNICADO • TERÇA A QUINTA',
      badgeStatus: 'CLUBE FECHADO HOJE',
      title: 'FECHADO PARA',
      highlightWord: 'DESCANSO',
      message: 'Funcionamos às Sextas e Sábados (21h às 05h) e Domingos e Segundas (16h às 23h).',
      returnBadge: 'RETORNO SEXTA-FEIRA ÀS 21H',
      agendaButtonText: 'VER AGENDA DA SEMANA →',
      whatsappButtonText: 'DÚVIDAS NO WHATSAPP',
      whatsappNumber: '+5511963517102',
      agendaUrl: '/agenda',
      footerLine1: 'PROGRAMAÇÃO NORMAL RETORNA SEXTA-FEIRA',
      footerLine2: 'AGUARDAMOS VOCÊ A TODO VAPOR!'
    },
    
    // GRAFICO INTERATIVO
    radarBeforeOpen: { startTime: '19:00', endTime: '21:00', text: 'ESTAMOS NOS PREPARANDO', icon: 'gear' },
    radarAfterClose: { startTime: '05:00', endTime: '06:30', text: 'ORGANIZANDO PARA O PRÓXIMO EVENTO', icon: 'sleep' },
    radarResting: { text: 'ESTAMOS FECHADOS', icon: 'battery' },
    maintenanceText: 'TERÇA, QUARTA E QUINTA FECHADOS PARA DESCANSO',
    radarWeeklySchedule: OFFICIAL_RADAR_SCHEDULE as Record<number, any[]>,
    radarClosedDays: OFFICIAL_RADAR_CLOSED_DAYS as Record<number, boolean>,

    // CARROSSEL DE EVENTOS
    carouselTitle: 'MADRUGADA UPGRADE',
    carouselSubtitle: 'Sextas e sábados a Upgrade funciona a madrugada toda.',
    carouselCategory: 'todos',

    // GRID DE LINKS
    linksGridColsDesktop: '5',
    linksGridColsMobile: '2',
    linksGrid: [
       { id: '1', title: 'PROMOÇÕES', link: '/promocoes', icon: 'star' },
       { id: '2', title: 'AGENDA', link: '/agenda', icon: 'calendar' },
       { id: '3', title: 'INTERATIVOS', link: '/interativos', icon: 'users-three' },
       { id: '4', title: 'GALERIA', link: '/galeria', icon: 'image' },
       { id: '6', title: 'GUIAS', link: '/guias', icon: 'book' },
       { id: '7', title: 'REGRAS', link: '/regras', icon: 'shield' },
       { id: '8', title: 'LOCAÇÃO', link: '/locacao', icon: 'booking' },
       { id: '9', title: 'LOJA', link: '/loja', icon: 'shopping-cart' },
       { id: '10', title: 'CARDÁPIO', link: '/cardapio', icon: 'book-open' },
       { id: '11', title: 'GRUPO WHATSAPP', link: '#grupo-whatsapp', icon: 'whatsapp' }
    ],

    // AGE GATE (POP-UP CONSENTIMENTO)
    ageGateLogo: BRAND_LOGOS.squareColor,
    ageGateTitle: 'CONTEÚDO ADULTO',
    ageGateText: 'Este site é restrito a conteúdo adulto voltado exclusivamente ao público masculino (HSH). Para acessar, você deve confirmar legalmente que possui 18 anos ou mais.',
    ageGateButtonText: 'Confirmo que sou maior de idade',
    ageGateIntervalMinutes: 5,

    // FUNCIONAMENTO
    operationTitle: 'FUNCIONAMENTO',
    operationDays: OFFICIAL_OPERATION_DAYS,

    // DEPOIMENTOS
    testimonialsTitle: 'DEPOIMENTOS',
    testimonials: OFFICIAL_TESTIMONIALS,

    // COMUNIDADES (legado preservado)
    communities: [
        { title: '[Upgrade Club] AGENDA (Comunidade)', link: 'https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5', icon: 'calendar', desc: 'Canal de divulgação semanal dos eventos e recados do Upgrade Club, aberto a todos, só os administradores podem postar!' },
        { title: '[Upgrade Club] CLUBE SP', link: 'https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha', icon: 'chat', desc: '' },
        { title: '[Upgrade Club] MEMBROS', link: 'https://chat.whatsapp.com/Kl21PU5wDqI8FNmAJw350n', icon: 'chat', desc: 'Apenas frequentadores e membros de São Paulo. Grupo destinado a conversas quentes entre homens e que curtem todos os tipos de fetiche e que frequentam o RG. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.' },
        { title: '[Upgrade Club] PIG & PISS', link: 'https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1', icon: 'pig', desc: 'Apenas frequentadores e membros que residem em São Paulo. Grupo destinado para quem curte pig, piss, spit e fluidos corporais. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.' },
        { title: '[Upgrade Club] FIST CLUB', link: 'https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ', icon: 'fist', desc: 'Apenas frequentadores e membros das noites de Fisting do clube. Grupo destinado para quem é praticante e frequentador de fist. Saiu por qualquer motivo, só entra fazendo cadastro presencialmente no evento de fisting' },
        { title: '[Upgrade Club] SCAT CLUB', link: 'https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6', icon: 'poop', desc: 'Apenas frequentadores e membros do evento Scat Raw do clube. Grupo destinado para quem é praticante de scat e praticas extremas. Saiu por qualquer motivo, só entra com o próximo voucher de compra do evento.' },
        { title: '[Upgrade Club] BRASIL', link: 'https://upgradeclub.com.br/guias/gruposwhatsappupgradeclub', icon: 'whatsapp', desc: 'Lista de links de grupos de whatsapp do Brasil todo' }
    ],

    // FEED DE BLOG / NA MÍDIA
    mediaTitle: 'NA MÍDIA',
    internalMediaTag: 'GUIA RG',
    mediaSource: 'internal', // 'internal' or 'external'
    mediaLinks: DEFAULT_CLIPPING_ITEMS,

    // FOOTER REFS
    footerLogo: BRAND_LOGOS.horizontalWhite,
    footerText: 'Somos o melhor e maior Cruising Bar de São Paulo há 17 Anos, só para homens 18+. Ambiente seguro, climatizado e com discrição absoluta.',
    footerSocials: [
      { id: '1', type: 'whatsapp', link: 'https://wa.me/5511963517102' },
      { id: '2', type: 'instagram', link: 'https://www.instagram.com/upgradeclub/' },
      { id: '3', type: 'twitter', link: 'https://x.com/upgradesxclub' },
      { id: '4', type: 'google', link: 'https://www.google.com/search?q=upgrade+club&rlz=1C1ONGR_enBR1143BR1143&oq=upgrade+club&gs_lcrp=EgZjaHJvbWUqBggAEEUYOzIGCAAQRRg7MhUIARAuGEMYrwEYxwEYgAQYigUYjgUyBwgCEAAYgAQyDAgDEAAYFBiHAhiABDIHCAQQABiABDIGCAUQRRg8MgYIBhBFGDwyBggHEEUYPNIBCDI4NTZqMGo3qAIIsAIB&sourceid=chrome&source=chrome.ob&ie=UTF-8#lrd=0x94ce591b68ff1461:0x4e0472854980fed2,3,,,,' }
    ],
    footerCol1Title: 'Navegação',
    footerCol1Links: [
      { id: '1', name: 'O Clube', url: '/sobre' },
      { id: '2', name: 'Agenda', url: '/agenda' },
      { id: '3', name: 'Regras', url: '/regras' },
      { id: '4', name: 'Promoções', url: '/promocoes' }
    ],
    footerCol2Title: 'Serviços',
    footerCol2Links: [
      { id: '1', name: 'Cardápio', url: '/cardapio' },
      { id: '2', name: 'Locação', url: '/locacao' },
      { id: '3', name: 'Interativo', url: '/interativos' },
      { id: '4', name: 'Galeria', url: '/galeria' }
    ],
    footerCol3Title: 'Políticas',
    footerCol3Links: [
      { id: '1', name: 'Compras e Reservas', url: '/politicas' },
      { id: '2', name: 'Termos e Privacidade', url: '/privacidade' }
    ],
    footerHoursText: 'Sexta-feira: 21:00 às 05:00\nSábado: 21:00 às 05:00\nDomingo: 16:00 às 23:00\nSegunda-feira: 16:00 às 23:00\nTerça-feira: Fechado\nQuarta-feira: Fechado\nQuinta-feira: Fechado',
    footerHoursWarning: '*Entrada permitida até 1h antes do fechamento.',
    footerEmail: 'contato@upgradeclub.com.br',
    footerAddress: 'Upgrade Club\nR. Santa Isabel, 198, Vila Buarque, São Paulo, SP, 01221-010\nTelefone: (11) 5469-1960\nWhatsApp: (11) 96351-7102'
  });

  useEffect(() => {
    async function loadData() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'home_config'));
        if (snap.exists()) {
          const data = snap.data();
          if (!data.radarWeeklySchedule && Array.isArray(data.radarScheduleData)) {
              const migratedSchedule: Record<number, any[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
              const oldBars = data.radarScheduleData.map((b: any) => {
                 const timeStr = typeof b?.time === 'string' ? b.time : '';
                 return {
                   start_time: timeStr.replace('h', ':00'),
                   end_time: (parseFloat(b?.val) + 1).toString().padStart(2, '0') + ':00',
                   vibe: b?.vibe || '',
                   pct: b?.pct || 0
                 };
              });
              [0,1,2,3,4,5,6].forEach(d => migratedSchedule[d] = [...oldBars]);
              data.radarWeeklySchedule = migratedSchedule;
          }
          if (!data.radarClosedDays) {
              data.radarClosedDays = { ...OFFICIAL_RADAR_CLOSED_DAYS };
          }
          if (!data.radarBeforeOpen) {
              data.radarBeforeOpen = { enabled: true, startTime: '19:00', endTime: '21:00', text: data.radarText || 'ESTAMOS NOS PREPARANDO', icon: 'gear' };
          }
          if (!data.radarAfterClose) {
              data.radarAfterClose = { enabled: true, startTime: '05:00', endTime: '06:30', text: 'ORGANIZANDO PARA O PRÓXIMO EVENTO', icon: 'sleep' };
          }
          if (!data.radarResting) {
              data.radarResting = { text: 'ABRIREMOS EM BREVE', icon: 'battery' };
          }
          if (!data.carouselTitle || data.carouselTitle === 'PRÓXIMOS EVENTOS' || data.carouselTitle === 'EVENTOS FETICHISTAS') data.carouselTitle = 'MADRUGADA UPGRADE';
          if (!data.carouselSubtitle || data.carouselSubtitle === 'GARANTA SEU INGRESSO ANTECIPADO') data.carouselSubtitle = 'Sextas e sábados a Upgrade funciona a madrugada toda.';
          
          // Ensure all days exist and map any string keys from Firestore to numeric keys safely
          if (data.radarWeeklySchedule) {
            const normalizedSchedule: Record<number, any[]> = { ...OFFICIAL_RADAR_SCHEDULE };
            Object.keys(data.radarWeeklySchedule).forEach(k => {
               const dayNum = parseInt(k, 10);
               if (!isNaN(dayNum) && dayNum >= 0 && dayNum <= 6) {
                  normalizedSchedule[dayNum] = Array.isArray(data.radarWeeklySchedule[k]) ? data.radarWeeklySchedule[k] : [];
               }
            });
            data.radarWeeklySchedule = normalizedSchedule;
          } else {
            data.radarWeeklySchedule = { ...OFFICIAL_RADAR_SCHEDULE };
          }

          if (data.radarClosedDays) {
            const normalizedClosed: Record<number, boolean> = { ...OFFICIAL_RADAR_CLOSED_DAYS };
            Object.keys(data.radarClosedDays).forEach(k => {
               const dayNum = parseInt(k, 10);
               if (!isNaN(dayNum) && dayNum >= 0 && dayNum <= 6) {
                  normalizedClosed[dayNum] = !!data.radarClosedDays[k];
               }
            });
            data.radarClosedDays = normalizedClosed;
          } else {
            data.radarClosedDays = { ...OFFICIAL_RADAR_CLOSED_DAYS };
          }

          // Ensure arrays/objects are safe to prevent any mapping crash
          if (!data.linksGrid) {
            data.linksGrid = [];
          } else {
            data.linksGrid = data.linksGrid.filter((item: any) => {
              const link = String(item?.link || '').trim().toLowerCase();
              const title = String(item?.title || '').trim().toLowerCase();
              return link !== '/toys' && link !== '/acessorios' && title !== 'toys' && title !== 'acessórios' && title !== 'acessorios';
            });
            const hasGrupoWpp = data.linksGrid.some((item: any) => {
              const title = String(item?.title || '').trim().toLowerCase();
              return item?.id === 'grupo-whatsapp' || title.includes('grupo whatsapp');
            });
            if (!hasGrupoWpp) {
              const cardapioIdx = data.linksGrid.findIndex((item: any) => {
                const link = String(item?.link || '').trim().toLowerCase();
                const title = String(item?.title || '').trim().toLowerCase();
                return link === '/cardapio' || title.includes('cardápio') || title.includes('cardapio');
              });
              const wpGridItem = { id: 'grupo-whatsapp', title: 'GRUPO WHATSAPP', link: '#grupo-whatsapp', icon: 'whatsapp' };
              if (cardapioIdx === -1) {
                data.linksGrid.push(wpGridItem);
              } else {
                data.linksGrid.splice(cardapioIdx + 1, 0, wpGridItem);
              }
            }
          }
          if (!Array.isArray(data.operationDays) || data.operationDays.length === 0) {
            data.operationDays = OFFICIAL_OPERATION_DAYS;
          }

          if (!data.maintenanceNotice) {
            data.maintenanceNotice = {
              enabled: true,
              mode: 'specific_dates',
              dates: '20/09',
              daysOfWeek: [1, 2],
              badgeDate: 'COMUNICADO • 20/09',
              badgeStatus: 'CLUBE FECHADO HOJE',
              title: 'FECHADO PARA',
              highlightWord: 'MANUTENÇÃO',
              message: 'Hoje o clube estará fechado para manutenção e retornaremos a todo vapor a partir de quarta-feira com os horários normais.',
              returnBadge: 'RETORNO QUARTA-FEIRA',
              agendaButtonText: 'VER AGENDA DA SEMANA →',
              whatsappButtonText: 'DÚVIDAS NO WHATSAPP',
              whatsappNumber: '+5511963517102',
              agendaUrl: '/agenda',
              footerLine1: 'PROGRAMAÇÃO NORMAL RETORNA QUARTA-FEIRA',
              footerLine2: 'AGUARDAMOS VOCÊ A TODO VAPOR!'
            };
          }

          const fallbackCommunities = [
              { title: '[Upgrade Club] AGENDA (Comunidade)', link: 'https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5', icon: 'calendar', desc: 'Canal de divulgação semanal dos eventos e recados do Upgrade Club, aberto a todos, só os administradores podem postar!' },
              { title: '[Upgrade Club] CLUBE SP', link: 'https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha', icon: 'chat', desc: '' },
              { title: '[Upgrade Club] MEMBROS', link: 'https://chat.whatsapp.com/Kl21PU5wDqI8FNmAJw350n', icon: 'chat', desc: 'Apenas frequentadores e membros de São Paulo. Grupo destinado a conversas quentes entre homens e que curtem todos os tipos de fetiche e que frequentam o RG. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.' },
              { title: '[Upgrade Club] PIG & PISS', link: 'https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1', icon: 'pig', desc: 'Apenas frequentadores e membros que residem em São Paulo. Grupo destinado para quem curte pig, piss, spit e fluidos corporais. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.' },
              { title: '[Upgrade Club] FIST CLUB', link: 'https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ', icon: 'fist', desc: 'Apenas frequentadores e membros das noites de Fisting do clube. Grupo destinado para quem é praticante e frequentador de fist. Saiu por qualquer motivo, só entra fazendo cadastro presencialmente no evento de fisting' },
              { title: '[Upgrade Club] SCAT CLUB', link: 'https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6', icon: 'poop', desc: 'Apenas frequentadores e membros do evento Scat Raw do clube. Grupo destinado para quem é praticante de scat e praticas extremas. Saiu por qualquer motivo, só entra com o próximo voucher de compra do evento.' },
              { title: '[Upgrade Club] BRASIL', link: 'https://upgradeclub.com.br/guias/gruposwhatsappupgradeclub', icon: 'whatsapp', desc: 'Lista de links de grupos de whatsapp do Brasil todo' }
          ];

          let mergedCommunities = Array.isArray(data.communities) && data.communities.length > 0 ? [...data.communities] : [...fallbackCommunities];
          
          // Remove placeholders that might have been saved previously
          mergedCommunities = mergedCommunities.filter(mc => mc.link?.trim() !== '#' && mc.link?.trim() !== '/');

          // Ensure unique links
          const seen = new Set();
          data.communities = mergedCommunities.filter(c => {
              const url = c.link?.trim() || '';
              if (url && url !== '#' && url !== '/') {
                  if (seen.has(url)) return false;
                  seen.add(url);
              }
              return true;
          });

          if (!Array.isArray(data.testimonials) || data.testimonials.length === 0 || isLegacyTestimonialsList(data.testimonials)) {
            data.testimonials = OFFICIAL_TESTIMONIALS;
          }
          if (!data.testimonialsTitle || String(data.testimonialsTitle).toUpperCase() === 'DEPOIMENTOS DOS CLIENTES') {
            data.testimonialsTitle = 'DEPOIMENTOS';
          }

          if (!data.mediaLinks || data.mediaLinks.length === 0 || isLegacyRgClippingList(data.mediaLinks)) {
              data.mediaLinks = DEFAULT_CLIPPING_ITEMS;
          }

          data.footerLogo = resolveHorizontalWhiteLogo(data.footerLogo);
          data.ageGateLogo = resolveAgeGateLogo(data.ageGateLogo);

          setFormData(prev => ({ ...prev, ...data }));
        }
      } catch (e) {
        console.error("Erro ao carregar configurações da home", e);
      }
      setLoading(false);
    }
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await ensureFirebaseAdminAuth();
      const payload = JSON.parse(JSON.stringify(formData));
      await setDoc(doc(db, 'settings', 'home_config'), payload, { merge: true });
      await syncDepoimentosCollection(payload.testimonials || OFFICIAL_TESTIMONIALS);
      await syncClippingCollection(payload.mediaLinks || DEFAULT_CLIPPING_ITEMS);
      alert('Configurações da Home, Depoimentos e Clipping salvos nas coleções do banco de dados!');
    } catch (e: any) {
      console.error(e);
      alert(`Erro ao salvar as configurações: ${e?.message || 'Autentique com Google Admin para gravar.'}`);
    }
    setSaving(false);
  };

  const convertToWebP = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width; let height = img.height;
          const MAX_SIZE = 1920;
          if (width > MAX_SIZE || height > MAX_SIZE) {
              if (width > height) { height = Math.round((height * MAX_SIZE) / width); width = MAX_SIZE; } 
              else { width = Math.round((width * MAX_SIZE) / height); height = MAX_SIZE; }
          }
          canvas.width = width; canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject('Erro no Canvas');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/webp', 0.8));
        };
        img.onerror = () => reject('Erro img');
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingImage(fieldName);
    try {
      const webpBase64 = await convertToWebP(file);
      const storagePath = `media/${Date.now()}_${fieldName}.webp`;
      const sRef = storageRef(storage, storagePath);
      await uploadString(sRef, webpBase64, 'data_url');
      const downloadUrl = await getDownloadURL(sRef);
      setFormData(prev => ({ ...prev, [fieldName]: downloadUrl }));
    } catch (e) {
      console.error(e);
      alert("Erro ao fazer upload da imagem.");
    } finally {
      setUploadingImage(null);
      if (event.target) event.target.value = '';
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      if(file.type.startsWith('video/')) {
         alert('Para vídeos, cole a URL pública diretamente no campo de texto.');
      } else {
         const webp = await convertToWebP(file);
         const sRef = storageRef(storage, `media/${Date.now()}_banner.webp`);
         await uploadString(sRef, webp, 'data_url');
         const dl = await getDownloadURL(sRef);
         setFormData(prev => ({...prev, bannerUrl: dl, bannerVideo: false}));
      }
    } catch (err) {
      console.error(err);
      alert('Erro no upload');
    }
    setUploadingBanner(false);
  };

  if (loading) return <div className="text-[#d10a0a] font-oswald uppercase tracking-widest text-center py-10">Carregando...</div>;

  return (
    <div className="w-full">
      <AdminHeader title="Página Inicial" onBack={onBack} onSave={undefined} saving={saving}>
          <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-8 py-3 !bg-[#d10a0a] hover:!bg-[#b00808] !text-white !font-bold no-neon border-[#d10a0a] ml-auto shadow-[0_0_15px_rgba(209,10,10,0.4)] hover:shadow-[0_0_25px_rgba(209,10,10,0.7)] transition-all">
             {saving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
          </Button>
      </AdminHeader>
      <p className="font-barlow text-gray-400 mb-8 max-w-2xl mt-4">Aqui você edita os módulos da home. Os eventos são puxados direto do seu cadastro de agenda!</p>

      <form onSubmit={handleSave} className="space-y-8">

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">Pop-up de Consentimento (+18)</h3>
            <p className="text-sm font-barlow text-gray-400 mb-6">Configuração do aviso de conteúdo adulto que aparece para novos acessos.</p>
            
            <div className="grid grid-cols-1 gap-4">
               <div>
                  <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Título</label>
                  <input type="text" value={formData.ageGateTitle || 'CONTEÚDO ADULTO'} onChange={e => setFormData({...formData, ageGateTitle: e.target.value})} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white text-sm outline-none focus:border-[#d10a0a]" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Texto de Aviso</label>
                  <textarea rows={3} value={formData.ageGateText || ''} onChange={e => setFormData({...formData, ageGateText: e.target.value})} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white text-sm outline-none focus:border-[#d10a0a]" />
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                    <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Texto do Botão</label>
                    <input type="text" value={formData.ageGateButtonText || ''} onChange={e => setFormData({...formData, ageGateButtonText: e.target.value})} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white text-sm outline-none focus:border-[#d10a0a]" />
                 </div>
                 <div>
                    <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Repetir Pop-up a cada (Minutos)</label>
                    <input type="number" min="1" value={formData.ageGateIntervalMinutes !== undefined ? formData.ageGateIntervalMinutes : 5} onChange={e => setFormData({...formData, ageGateIntervalMinutes: parseInt(e.target.value) || 5})} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white text-sm outline-none focus:border-[#d10a0a]" />
                 </div>
               </div>
            </div>
         </section>

         <section className="border border-[#d10a0a]/30 p-6 bg-black relative">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-4">Logos do Site</h3>
            <p className="text-sm font-barlow text-gray-400 mb-4">Configure os logotipos usados no Header/Rodapé (horizontal branco) e no Pop-up +18 (símbolo quadrado colorido).</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
               <div>
                 <label className="block font-oswald text-gray-400 uppercase text-xs mb-1">Logo Horizontal Branca (Cabeçalho / Rodapé)</label>
                 <input type="text" value={formData.footerLogo || ''} onChange={e => setFormData({...formData, footerLogo: e.target.value})} className="w-full bg-[#0A0A0A] border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" placeholder={BRAND_LOGOS.horizontalWhite} />
               </div>
               <div>
                 <label className="block font-oswald text-gray-400 uppercase text-xs mb-1">Logo Símbolo Colorido (Pop-up de Abertura)</label>
                 <input type="text" value={formData.ageGateLogo || ''} onChange={e => setFormData({...formData, ageGateLogo: e.target.value})} className="w-full bg-[#0A0A0A] border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" placeholder={BRAND_LOGOS.squareColor} />
               </div>
            </div>
          </section>
         
         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-4">Banner Principal</h3>
            <p className="text-sm font-barlow text-gray-400 mb-2">Imagem ou vídeo de fundo que ocupa a tela inicial (abaixo do gráfico, com fade para preto).</p>
            <div className="font-oswald text-xs uppercase tracking-widest text-[#3b4cff] mb-4 bg-[#3b4cff]/10 px-3 py-2 inline-block border border-[#3b4cff]/30">
               Recomendação: Formato 1920x1080px (Full HD) • Máx: 10MB para Imagens • Máx: 20MB para Vídeos (MP4)
            </div>
            <div className="flex gap-4 items-end">
               <div className="flex-1">
                 <label className="block font-oswald text-gray-400 uppercase text-xs mb-1">URL (Upload ou cole direto)</label>
                 <input type="text" value={formData.bannerUrl} onChange={e => setFormData({...formData, bannerUrl: e.target.value})} className="w-full bg-[#0A0A0A] border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" placeholder="Ex: https://meusite.com/video.mp4" />
               </div>
               <div className="flex items-center gap-2 mb-3">
                 <input type="checkbox" checked={formData.bannerVideo} onChange={e => setFormData({...formData, bannerVideo: e.target.checked})} className="w-4 h-4 accent-[#d10a0a]" />
                 <span className="font-oswald text-xs uppercase text-gray-300">É Vídeo?</span>
               </div>
               <div className="mb-1">
                 <input type="file" id="up-banner" accept="image/*,video/mp4" className="hidden" onChange={handleBannerUpload} />
                 <label htmlFor="up-banner" className="bg-[#292929] px-4 py-2 text-white font-oswald uppercase text-xs cursor-pointer hover:bg-white hover:text-black transition-colors block border border-transparent">
                    {uploadingBanner ? 'ENVIANDO...' : 'UPLOAD DE IMAGEM'}
                 </label>
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-4">GRÁFICO INTERATIVO</h3>
            <p className="text-sm font-barlow text-gray-400 mb-4">O gráfico será exibido automaticamente durante os horários das barras configuradas. Defina abaixo as mensagens para exibir ANTES de abrir e DEPOIS que fechar.</p>
            
            <div className="grid gap-6 mb-6 md:grid-cols-2">
               {/* ANTES DE ABRIR */}
               <div className="border border-white/10 p-4 bg-[#080808]">
                 <h4 className="font-oswald text-[#d10a0a] uppercase text-sm mb-3">Mensagem Antes de Abrir</h4>
                 <div className="space-y-3">
                   <div className="flex gap-2">
                     <div className="flex-1">
                       <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Início (HH:MM)</label>
                       <input type="time" value={(formData as any).radarBeforeOpen?.startTime || ''} onChange={e => setFormData({...formData, radarBeforeOpen: {...((formData as any).radarBeforeOpen || {}), startTime: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" />
                     </div>
                     <div className="flex-1">
                       <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Fim (HH:MM)</label>
                       <input type="time" value={(formData as any).radarBeforeOpen?.endTime || ''} onChange={e => setFormData({...formData, radarBeforeOpen: {...((formData as any).radarBeforeOpen || {}), endTime: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" />
                     </div>
                   </div>
                   <div>
                     <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Aviso Base (ex: Estamos nos preparando)</label>
                     <input type="text" value={(formData as any).radarBeforeOpen?.text || ''} onChange={e => setFormData({...formData, radarBeforeOpen: {...((formData as any).radarBeforeOpen || {}), text: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" />
                   </div>
                   <div>
                       <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Ícone</label>
                       <select value={(formData as any).radarBeforeOpen?.icon || 'gear'} onChange={e => setFormData({...formData, radarBeforeOpen: {...((formData as any).radarBeforeOpen || {}), icon: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none oswald uppercase text-sm">
                           <option value="gear">Engrenagem (Preparando)</option>
                           <option value="sleep">Dormindo (Casa Fechada)</option>
                           <option value="battery">Bateria (Recarregando)</option>
                           <option value="graph">Gráfico (Operando)</option>
                       </select>
                   </div>
                 </div>
               </div>
               
               {/* DEPOIS DE FECHAR */}
               <div className="border border-white/10 p-4 bg-[#080808]">
                 <h4 className="font-oswald text-[#d10a0a] uppercase text-sm mb-3">Mensagem Depois de Fechar</h4>
                 <div className="space-y-3">
                   <div className="flex gap-2">
                     <div className="flex-1">
                       <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Início (HH:MM)</label>
                       <input type="time" value={(formData as any).radarAfterClose?.startTime || ''} onChange={e => setFormData({...formData, radarAfterClose: {...((formData as any).radarAfterClose || {}), startTime: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" />
                     </div>
                     <div className="flex-1">
                       <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Fim (HH:MM)</label>
                       <input type="time" value={(formData as any).radarAfterClose?.endTime || ''} onChange={e => setFormData({...formData, radarAfterClose: {...((formData as any).radarAfterClose || {}), endTime: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" />
                     </div>
                   </div>
                   <div>
                     <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Aviso Base (ex: Organizando para amanhã)</label>
                     <input type="text" value={(formData as any).radarAfterClose?.text || ''} onChange={e => setFormData({...formData, radarAfterClose: {...((formData as any).radarAfterClose || {}), text: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" />
                   </div>
                   <div>
                       <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Ícone</label>
                       <select value={(formData as any).radarAfterClose?.icon || 'sleep'} onChange={e => setFormData({...formData, radarAfterClose: {...((formData as any).radarAfterClose || {}), icon: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none oswald uppercase text-sm">
                           <option value="gear">Engrenagem (Preparando)</option>
                           <option value="sleep">Dormindo (Casa Fechada)</option>
                           <option value="battery">Bateria (Recarregando)</option>
                           <option value="graph">Gráfico (Operando)</option>
                       </select>
                   </div>
                 </div>
               </div>
            </div>

            {/* FORA DE OPERAÇÃO / DESCANSO */}
            <div className="border border-white/10 p-4 bg-[#080808] mb-6">
              <h4 className="font-oswald text-[#d10a0a] uppercase text-sm mb-3">Mensagem Enquanto Fechado (Fora dos horários acima)</h4>
              <div className="space-y-3 grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Aviso Base (ex: Abriremos em breve)</label>
                  <input type="text" value={(formData as any).radarResting?.text || ''} onChange={e => setFormData({...formData, radarResting: {...((formData as any).radarResting || {}), text: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" />
                </div>
                <div>
                    <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Ícone</label>
                    <select value={(formData as any).radarResting?.icon || 'battery'} onChange={e => setFormData({...formData, radarResting: {...((formData as any).radarResting || {}), icon: e.target.value}})} className="w-full bg-black border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none oswald uppercase text-sm" style={{marginTop: '0'}}>
                        <option value="gear">Engrenagem (Preparando)</option>
                        <option value="sleep">Dormindo (Casa Fechada)</option>
                        <option value="battery">Bateria (Recarregando)</option>
                        <option value="graph">Gráfico (Operando)</option>
                    </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block font-oswald text-gray-400 uppercase text-xs mb-1">Texto para dias de Manutenção (Fechado 100%)</label>
              <input type="text" value={formData.maintenanceText} onChange={e => setFormData({...formData, maintenanceText: e.target.value})} className="w-full bg-[#0A0A0A] border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" />
            </div>

            <h4 className="font-oswald text-gray-300 uppercase tracking-widest mb-3 mt-6">Configuração das Barras do Gráfico por Dia</h4>
            
            <div className="flex overflow-x-auto gap-2 mb-4 pb-2 border-b border-white/10 scrollbar-hide">
               {[
                 { idx: 6, label: 'Sábado' },
                 { idx: 0, label: 'Domingo' },
                 { idx: 1, label: 'Segunda' },
                 { idx: 2, label: 'Terça' },
                 { idx: 3, label: 'Quarta' },
                 { idx: 4, label: 'Quinta' },
                 { idx: 5, label: 'Sexta' }
               ].map(({ idx, label }) => (
                  <button 
                     key={idx} 
                     type="button" 
                     onClick={() => setActiveTab(idx)}
                     className={`px-4 py-2 font-barlow font-bold uppercase tracking-widest text-sm whitespace-nowrap transition-colors flex-shrink-0 ${activeTab === idx ? 'bg-[#d10a0a] text-white border-2 border-[#d10a0a]' : 'bg-black text-[#d10a0a] border-2 border-[#d10a0a] hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a]'}`}
                  >
                     {label}
                  </button>
               ))}
            </div>

            <div className="mb-6 flex items-center gap-3 bg-[#0A0A0A] border border-white/10 p-3">
               <input 
                 type="checkbox" 
                 id={`closedDay-${activeTab}`} 
                 checked={!!(formData as any).radarClosedDays?.[activeTab]} 
                 onChange={e => {
                    const cd = { ...((formData as any).radarClosedDays || {}) };
                    cd[activeTab] = e.target.checked;
                    setFormData({ ...formData, radarClosedDays: cd } as any);
                 }} 
                 className="w-5 h-5 accent-[#d10a0a]" 
               />
               <label htmlFor={`closedDay-${activeTab}`} className="font-oswald text-white uppercase text-sm cursor-pointer">Clube fechado neste dia</label>
            </div>

            {!((formData as any).radarClosedDays?.[activeTab]) && (
              <div className="space-y-4">
                 {((formData as any).radarWeeklySchedule?.[activeTab] || []).map((d: any, i: number) => (
                    <div key={i} className={`grid grid-cols-2 md:grid-cols-5 gap-2 border p-3 relative ${d.isInterativos ? 'border-sky-400/50 bg-sky-950/20' : 'border-white/5 bg-[#080808]'}`}>
                       <button type="button" onClick={() => {
                           const hw = { ...((formData as any).radarWeeklySchedule || {}) };
                           hw[activeTab] = hw[activeTab].filter((_: any, idx: number) => idx !== i);
                           setFormData({...formData, radarWeeklySchedule: hw} as any);
                       }} className="absolute -top-2 -right-2 bg-red-500 text-white w-5 h-5 flex items-center justify-center rounded-sm text-xs z-10"><i className="ph ph-x"></i></button>
                       
                       <div><label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Hora Inicio (HH:MM)</label>
                       <input type="time" value={d.start_time || ''} onChange={e => { const hw = { ...((formData as any).radarWeeklySchedule || {}) }; hw[activeTab][i].start_time=e.target.value; setFormData({...formData, radarWeeklySchedule: hw} as any)}} className="w-full bg-black border border-white/10 p-2 text-sm text-white outline-none focus:border-[#d10a0a]" /></div>
                       
                       <div><label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Hora Fim (HH:MM)</label>
                       <input type="time" value={d.end_time || ''} onChange={e => { const hw = { ...((formData as any).radarWeeklySchedule || {}) }; hw[activeTab][i].end_time=e.target.value; setFormData({...formData, radarWeeklySchedule: hw} as any)}} className="w-full bg-black border border-white/10 p-2 text-sm text-white outline-none focus:border-[#d10a0a]" /></div>
                       
                       <div><label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">% de Lotação (1-100)</label>
                       <input type="number" value={d.pct || 0} onChange={e => { const hw = { ...((formData as any).radarWeeklySchedule || {}) }; hw[activeTab][i].pct=parseInt(e.target.value); setFormData({...formData, radarWeeklySchedule: hw} as any)}} className="w-full bg-black border border-white/10 p-2 text-sm text-white outline-none focus:border-[#d10a0a]" placeholder="50" /></div>
                       
                       <div><label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Texto (Vibe)</label>
                       <input type="text" value={d.vibe || ''} onChange={e => { const hw = { ...((formData as any).radarWeeklySchedule || {}) }; hw[activeTab][i].vibe=e.target.value; setFormData({...formData, radarWeeklySchedule: hw} as any)}} className="w-full bg-black border border-white/10 p-2 text-sm text-white outline-none focus:border-[#d10a0a]" placeholder="ex: 🔥 Tá Fervendo" /></div>

                       <div className="flex items-end pb-2">
                         <label className="flex items-center gap-2 text-xs font-oswald uppercase tracking-wider text-sky-300 cursor-pointer">
                           <input
                             type="checkbox"
                             checked={!!d.isInterativos}
                             onChange={e => {
                               const hw = { ...((formData as any).radarWeeklySchedule || {}) };
                               hw[activeTab][i].isInterativos = e.target.checked;
                               setFormData({ ...formData, radarWeeklySchedule: hw } as any);
                             }}
                             className="w-4 h-4 accent-sky-400"
                           />
                           ★ Interativos
                         </label>
                       </div>
                    </div>
                 ))}
                 <button type="button" onClick={() => {
                           const hw = { ...((formData as any).radarWeeklySchedule || {}) };
                           if (!hw[activeTab]) hw[activeTab] = [];
                           hw[activeTab].push({ start_time: '21:00', end_time: '22:00', pct: 50, vibe: 'Vibe nova', isInterativos: false });
                           setFormData({...formData, radarWeeklySchedule: hw} as any);
                 }} className="text-[#d10a0a] text-sm font-oswald uppercase mt-2 hover:text-white">+ Adicionar Barra</button>
              </div>
            )}
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-4">Carrossel de Eventos</h3>
            <p className="text-sm font-barlow text-gray-400 mb-4">Escolha o título e as tags dos eventos que devem aparecer.</p>
            <div className="grid gap-4 mb-4">
              <div>
                <label className="block font-oswald text-gray-400 uppercase text-xs mb-1">Título do Módulo (Exibe na Página Inicial)</label>
                <input type="text" value={(formData as any).carouselTitle === 'Eventos Fetichistas' ? 'PRÓXIMOS EVENTOS' : (formData as any).carouselTitle || ''} onChange={e => setFormData({...formData, carouselTitle: e.target.value} as any)} placeholder="Ex: PRÓXIMOS EVENTOS" className="w-full bg-[#0A0A0A] border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" />
              </div>
            </div>
            
            <label className="block font-oswald text-gray-400 uppercase text-xs mb-2">Selecionar tipos de eventos para exibir:</label>
            <div className="flex gap-4 flex-wrap bg-[#0A0A0A] border border-white/20 p-4">
               <label className="flex items-center gap-2 text-white font-oswald text-sm cursor-pointer">
                  <input type="checkbox" checked={formData.carouselCategories?.includes('semanal') ?? true} onChange={e => {
                      const cur = formData.carouselCategories || ['semanal', 'mensal', 'especial'];
                      setFormData({...formData, carouselCategories: e.target.checked ? [...cur, 'semanal'] : cur.filter((x:string) => x !== 'semanal')});
                  }} className="accent-[#d10a0a] w-4 h-4" />
                  Semanais
               </label>
               <label className="flex items-center gap-2 text-white font-oswald text-sm cursor-pointer">
                  <input type="checkbox" checked={formData.carouselCategories?.includes('mensal') ?? true} onChange={e => {
                      const cur = formData.carouselCategories || ['semanal', 'mensal', 'especial'];
                      setFormData({...formData, carouselCategories: e.target.checked ? [...cur, 'mensal'] : cur.filter((x:string) => x !== 'mensal')});
                  }} className="accent-[#d10a0a] w-4 h-4" />
                  Mensais
               </label>
               <label className="flex items-center gap-2 text-white font-oswald text-sm cursor-pointer">
                  <input type="checkbox" checked={formData.carouselCategories?.includes('especial') ?? true} onChange={e => {
                      const cur = formData.carouselCategories || ['semanal', 'mensal', 'especial'];
                      setFormData({...formData, carouselCategories: e.target.checked ? [...cur, 'especial'] : cur.filter((x:string) => x !== 'especial')});
                  }} className="accent-[#d10a0a] w-4 h-4" />
                  Especiais / Únicos
               </label>
               <label className="flex items-center gap-2 text-white font-oswald text-sm cursor-pointer ml-auto border border-white/10 px-2 py-1 hover:bg-white/5 transition-colors">
                  <input type="checkbox" 
                     checked={formData.carouselCategories?.length === 0 || !formData.carouselCategories}
                     onChange={e => setFormData({...formData, carouselCategories: ['semanal','mensal','especial']}) }
                     className="accent-[#d10a0a] w-4 h-4" />
                  MARCAR TODOS
               </label>
            </div>
         </section>

          {/* MOCKUP DO COMUNICADO DE MANUTENÇÃO (EVENTO DO DIA) */}
          <section className="border-2 border-amber-500/60 p-6 bg-[#0c0a06] relative shadow-[0_0_30px_rgba(245,158,11,0.15)]">
             <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/10">
                <div>
                   <div className="flex items-center gap-2 mb-1">
                      <span className="bg-amber-500 text-black font-oswald text-xs font-bold uppercase px-2 py-0.5 tracking-wider">COMUNICADO ESPECIAL</span>
                      <h3 className="font-oswald text-xl uppercase tracking-widest text-amber-400 flex items-center gap-2">
                         <i className="ph ph-warning-octagon text-xl"></i> Banner Especial no Box do Evento (Substituição / Cancelamento / Fechado)
                      </h3>
                   </div>
                   <p className="text-sm font-barlow text-gray-300">
                      Por padrão, o site exibe os eventos normais da agenda (inclusive na segunda e terça é exibido o evento de quarta-feira). Use esta opção para ativar um banner especial (ex: evento cancelado, manutenção imprevista, eleições ou recesso) sem precisar excluir o evento da agenda.
                   </p>
                </div>
                <label className="flex items-center gap-2.5 bg-amber-500/20 border border-amber-500/60 hover:bg-amber-500/30 px-4 py-2.5 cursor-pointer shrink-0 transition-all">
                   <input 
                      type="checkbox" 
                      checked={!!formData.maintenanceNotice?.enabled} 
                      onChange={e => setFormData({
                         ...formData, 
                         maintenanceNotice: { 
                            ...formData.maintenanceNotice, 
                            enabled: e.target.checked 
                         }
                      })} 
                      className="accent-amber-500 w-5 h-5 cursor-pointer" 
                   />
                   <span className="font-oswald text-sm font-bold uppercase tracking-wider text-amber-300">
                      {formData.maintenanceNotice?.enabled ? 'BANNER ESPECIAL ATIVADO' : 'ATIVAR BANNER ESPECIAL'}
                   </span>
                </label>
             </div>

             {!formData.maintenanceNotice?.enabled ? (
                <div className="bg-emerald-950/40 border border-emerald-500/40 p-4 rounded text-xs font-barlow text-emerald-200 flex items-center gap-3">
                   <i className="ph ph-check-circle text-2xl text-emerald-400 shrink-0"></i>
                   <div>
                      <strong className="font-oswald uppercase tracking-wider text-white text-sm block">Modo Normal Ativo (Exibição da Agenda)</strong>
                      O banner especial está desativado. O site exibe os eventos programados da agenda. Nas segundas e terças-feiras, é exibido automaticamente o evento de quarta-feira como próximo evento.
                   </div>
                </div>
             ) : (
                <div className="space-y-6 animate-fadeIn">
                   <div className="bg-amber-950/40 border border-amber-500/50 p-4 rounded text-xs font-barlow text-amber-200 flex items-center gap-3">
                      <i className="ph ph-warning text-2xl text-amber-400 shrink-0"></i>
                      <div>
                         <strong className="font-oswald uppercase tracking-wider text-white text-sm block">Banner Especial em Funcionamento</strong>
                         Este comunicado substitui o banner do Evento do Dia na Home de acordo com a regra de exibição selecionada abaixo (mesmo que haja evento na agenda).
                      </div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                         <label className="block font-oswald text-amber-400 uppercase text-xs mb-2">Quando Exibir este Banner?</label>
                         <select 
                            value={formData.maintenanceNotice?.mode || 'specific_dates'} 
                            onChange={e => setFormData({
                               ...formData,
                               maintenanceNotice: { ...formData.maintenanceNotice, mode: e.target.value }
                            })}
                            className="w-full bg-black border border-white/20 p-2.5 text-white font-oswald text-sm outline-none focus:border-amber-500"
                         >
                            <option value="always">Exibir Imediatamente (Ativo Hoje / Sempre)</option>
                            <option value="specific_dates">Apenas em Datas Específicas (ex: 12/10)</option>
                         </select>
                      </div>

                      {formData.maintenanceNotice?.mode === 'specific_dates' && (
                         <div>
                            <div className="flex items-center justify-between mb-2">
                               <label className="font-oswald text-amber-400 uppercase text-xs">Datas Ativas (separadas por vírgula)</label>
                               <button 
                                  type="button"
                                  onClick={() => {
                                     const cur = formData.maintenanceNotice?.dates || '';
                                     const nowD = new Date();
                                     const todayStr = `${String(nowD.getDate()).padStart(2, '0')}/${String(nowD.getMonth() + 1).padStart(2, '0')}`;
                                     if (!cur.includes(todayStr)) {
                                        setFormData({
                                           ...formData,
                                           maintenanceNotice: { ...formData.maintenanceNotice, dates: cur ? `${cur}, ${todayStr}` : todayStr }
                                        });
                                     }
                                  }}
                                  className="text-[11px] font-oswald text-amber-400 hover:text-white uppercase tracking-wider underline cursor-pointer"
                               >
                                  + Inserir Data de Hoje
                               </button>
                            </div>
                            <input 
                               type="text" 
                               value={formData.maintenanceNotice?.dates || ''} 
                               onChange={e => setFormData({
                                  ...formData,
                                  maintenanceNotice: { ...formData.maintenanceNotice, dates: e.target.value }
                                })}
                               placeholder="Ex: 05/10, 06/10, 2026-10-05" 
                               className="w-full bg-black border border-white/20 p-2.5 text-white text-sm outline-none focus:border-amber-500" 
                            />
                            <p className="text-[11px] font-barlow text-gray-400 mt-1">Formato DD/MM (ex: 12/10) ou AAAA-MM-DD. O banner só aparecerá nesses dias.</p>
                         </div>
                      )}
                   </div>

                   <div className="border-t border-white/10 pt-4">
                      <h4 className="font-oswald text-gray-300 uppercase text-xs tracking-wider mb-3">Textos e Mensagens do Banner Especial</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                         <div>
                            <label className="block font-oswald text-gray-400 uppercase text-[11px] mb-1">Badge de Data</label>
                            <input 
                               type="text" 
                               value={formData.maintenanceNotice?.badgeDate || ''} 
                               onChange={e => setFormData({
                                  ...formData,
                                  maintenanceNotice: { ...formData.maintenanceNotice, badgeDate: e.target.value }
                               })}
                               className="w-full bg-black border border-white/20 p-2 text-white text-sm outline-none focus:border-amber-500" 
                               placeholder="COMUNICADO • HOJE" 
                            />
                         </div>
                         <div>
                            <label className="block font-oswald text-gray-400 uppercase text-[11px] mb-1">Badge de Status</label>
                            <input 
                               type="text" 
                               value={formData.maintenanceNotice?.badgeStatus || ''} 
                               onChange={e => setFormData({
                                  ...formData,
                                  maintenanceNotice: { ...formData.maintenanceNotice, badgeStatus: e.target.value }
                               })}
                               className="w-full bg-black border border-white/20 p-2 text-white text-sm outline-none focus:border-amber-500" 
                               placeholder="AVISO ESPECIAL" 
                            />
                         </div>
                         <div>
                            <label className="block font-oswald text-gray-400 uppercase text-[11px] mb-1">Badge de Retorno</label>
                            <input 
                               type="text" 
                               value={formData.maintenanceNotice?.returnBadge || ''} 
                               onChange={e => setFormData({
                                  ...formData,
                                  maintenanceNotice: { ...formData.maintenanceNotice, returnBadge: e.target.value }
                               })}
                               className="w-full bg-black border border-white/20 p-2 text-white text-sm outline-none focus:border-amber-500" 
                               placeholder="RETORNO QUARTA-FEIRA" 
                            />
                         </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                         <div>
                            <label className="block font-oswald text-gray-400 uppercase text-[11px] mb-1">Tema / Cor do Banner</label>
                            <select 
                               value={formData.maintenanceNotice?.theme || 'amber'} 
                               onChange={e => setFormData({
                                  ...formData,
                                  maintenanceNotice: { ...formData.maintenanceNotice, theme: e.target.value }
                               })}
                               className="w-full bg-black border border-white/20 p-2 text-white text-sm outline-none focus:border-amber-500 font-oswald"
                            >
                               <option value="amber">Âmbar / Dourado Padrão</option>
                               <option value="red">🔴 Vermelho Vibrante</option>
                            </select>
                         </div>
                         <div className="sm:col-span-2 flex items-end pb-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                               <input 
                                  type="checkbox"
                                  checked={!!formData.maintenanceNotice?.showStarOutline}
                                  onChange={e => setFormData({
                                     ...formData,
                                     maintenanceNotice: { ...formData.maintenanceNotice, showStarOutline: e.target.checked }
                                  })}
                                  className="accent-red-500 w-4 h-4 cursor-pointer"
                               />
                               <span className="font-oswald text-xs uppercase tracking-wider text-gray-300">
                                  ⭐ Exibir Estrela em Outline Pulsante
                               </span>
                            </label>
                         </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                         <div>
                            <label className="block font-oswald text-gray-400 uppercase text-[11px] mb-1">Título Principal</label>
                            <input 
                               type="text" 
                               value={formData.maintenanceNotice?.title || ''} 
                               onChange={e => setFormData({
                                  ...formData,
                                  maintenanceNotice: { ...formData.maintenanceNotice, title: e.target.value }
                               })}
                               className="w-full bg-black border border-white/20 p-2 text-white text-sm outline-none focus:border-amber-500" 
                               placeholder="Hoje estamos fechados" 
                            />
                         </div>
                         <div>
                            <label className="block font-oswald text-gray-400 uppercase text-[11px] mb-1">Subtítulo (Mesma Fonte Principal)</label>
                            <input 
                               type="text" 
                               value={formData.maintenanceNotice?.subtitle || ''} 
                               onChange={e => setFormData({
                                  ...formData,
                                  maintenanceNotice: { ...formData.maintenanceNotice, subtitle: e.target.value }
                               })}
                               className="w-full bg-black border border-white/20 p-2 text-white text-sm outline-none focus:border-amber-500" 
                               placeholder="Vote consciente" 
                            />
                         </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                         <div>
                            <label className="block font-oswald text-gray-400 uppercase text-[11px] mb-1">Palavra em Destaque (Dourado)</label>
                            <input 
                               type="text" 
                               value={formData.maintenanceNotice?.highlightWord || ''} 
                               onChange={e => setFormData({
                                  ...formData,
                                  maintenanceNotice: { ...formData.maintenanceNotice, highlightWord: e.target.value }
                               })}
                               className="w-full bg-black border border-white/20 p-2 text-white text-sm outline-none focus:border-amber-500" 
                               placeholder="EVENTO CANCELADO" 
                            />
                         </div>
                      </div>

                      <div className="mb-4">
                         <label className="block font-oswald text-gray-400 uppercase text-[11px] mb-1">Imagem de Fundo do Box (URL Opcional com Filtro e Transparência)</label>
                         <input 
                            type="text" 
                            value={formData.maintenanceNotice?.bgImage || ''} 
                            onChange={e => setFormData({
                               ...formData,
                               maintenanceNotice: { ...formData.maintenanceNotice, bgImage: e.target.value }
                            })}
                            className="w-full bg-black border border-white/20 p-2 text-white text-sm outline-none focus:border-amber-500 font-barlow" 
                            placeholder="https://exemplo.com/imagem.jpg" 
                         />
                      </div>

                      <div className="mb-4">
                         <label className="block font-oswald text-gray-400 uppercase text-[11px] mb-1">Mensagem Completa Exibida no Banner</label>
                         <textarea 
                            rows={3}
                            value={formData.maintenanceNotice?.message || ''} 
                            onChange={e => setFormData({
                               ...formData,
                               maintenanceNotice: { ...formData.maintenanceNotice, message: e.target.value }
                            })}
                            className="w-full bg-black border border-white/20 p-2 text-white text-sm outline-none focus:border-amber-500 font-barlow" 
                            placeholder="Informamos que excepcionalmente hoje não teremos evento..."
                         />
                      </div>

                      <div className="border-t border-white/10 pt-3">
                         <span className="block font-oswald uppercase text-xs text-gray-400 mb-2">Modelos Prontos (Clique para Carregar):</span>
                         <div className="flex flex-wrap items-center gap-3">
                            <button 
                                type="button"
                                onClick={() => {
                                   const nowD = new Date();
                                   const tStr = `${String(nowD.getDate()).padStart(2, '0')}/${String(nowD.getMonth() + 1).padStart(2, '0')}`;
                                   setFormData({
                                      ...formData,
                                      maintenanceNotice: {
                                         enabled: true,
                                         mode: 'always',
                                         theme: 'red',
                                         activatedAt: new Date().toISOString(),
                                         durationHours: 24,
                                         dates: tStr,
                                         badgeDate: `COMUNICADO • ${tStr}`,
                                         badgeStatus: 'CLUBE FECHADO HOJE',
                                         title: 'Hoje estamos fechados',
                                         subtitle: 'A democracia venceu',
                                         highlightWord: '',
                                         showStarOutline: true,
                                         bgImage: 'https://imagens.ebc.com.br/SVelJ3U6maA2Bb1Rg_ieGkXiI2Y=/1170x700/smart/https://agenciabrasil.ebc.com.br/sites/default/files/thumbnails/image/2026/10/24/_int7543.jpg?itok=TvCWu-qS',
                                         message: 'Agradecemos a todos que foram à urna, a democracia venceu!',
                                         returnBadge: 'RETORNO QUARTA-FEIRA',
                                         agendaButtonText: 'VER AGENDA DA SEMANA →',
                                         whatsappButtonText: 'DÚVIDAS NO WHATSAPP',
                                         whatsappNumber: '+5511963517102',
                                         agendaUrl: '/agenda',
                                         footerLine1: 'PROGRAMAÇÃO NORMAL RETORNA QUARTA-FEIRA',
                                         footerLine2: 'EXERÇA SEU VOTO COM CONSCIÊNCIA!'
                                       }
                                   });
                                }}
                                className="font-oswald text-xs uppercase tracking-wider text-white bg-red-600 hover:bg-red-500 px-3.5 py-2 font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-[0_0_15px_rgba(220,38,38,0.4)]"
                             >
                                🔴 Comunicado Vermelho (Hoje estamos fechados / A democracia venceu)
                             </button>

                             <button 
                                type="button"
                                onClick={() => {
                                   const nowD = new Date();
                                   const tStr = `${String(nowD.getDate()).padStart(2, '0')}/${String(nowD.getMonth() + 1).padStart(2, '0')}`;
                                   setFormData({
                                      ...formData,
                                      maintenanceNotice: {
                                         enabled: true,
                                         mode: 'always',
                                         theme: 'amber',
                                         activatedAt: new Date().toISOString(),
                                         durationHours: 24,
                                         dates: tStr,
                                         badgeDate: `COMUNICADO • ${tStr}`,
                                         badgeStatus: 'CLUBE FECHADO HOJE',
                                         title: 'FECHADO PARA',
                                         subtitle: 'VOLTAMOS EM BREVE!',
                                         highlightWord: 'DESCANSO',
                                         showStarOutline: false,
                                         bgImage: '',
                                         message: 'Fechado para descanso, abrimos a partir de quarta-feira.',
                                         returnBadge: 'RETORNO QUARTA-FEIRA',
                                         agendaButtonText: 'VER AGENDA DA SEMANA →',
                                         whatsappButtonText: 'DÚVIDAS NO WHATSAPP',
                                         whatsappNumber: '+5511963517102',
                                         agendaUrl: '/agenda',
                                         footerLine1: 'PROGRAMAÇÃO NORMAL RETORNA QUARTA-FEIRA',
                                         footerLine2: 'AGUARDAMOS VOCÊ A TODO VAPOR!'
                                       }
                                   });
                                }}
                                className="font-oswald text-xs uppercase tracking-wider text-amber-300 bg-amber-500/20 border border-amber-500/60 hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] px-3.5 py-2 font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                             >
                                🟧 Comunicado Laranja (Clube Fechado / Descanso)
                             </button>

                             <button 
                               type="button"
                               onClick={() => {
                                  const nowD = new Date();
                                  const tStr = `${String(nowD.getDate()).padStart(2, '0')}/${String(nowD.getMonth() + 1).padStart(2, '0')}`;
                                  setFormData({
                                     ...formData,
                                     maintenanceNotice: {
                                        enabled: true,
                                        mode: 'always',
                                        dates: tStr,
                                        badgeDate: `COMUNICADO • ${tStr}`,
                                        badgeStatus: 'AVISO IMPORTANTE',
                                        title: 'COMUNICADO:',
                                        highlightWord: 'EVENTO CANCELADO',
                                        message: 'Informamos que excepcionalmente hoje o evento programado não será realizado. Retornaremos com nossa programação normal no próximo dia de abertura.',
                                        returnBadge: 'RETORNO EM BREVE',
                                        agendaButtonText: 'VER AGENDA DA SEMANA →',
                                        whatsappButtonText: 'DÚVIDAS NO WHATSAPP',
                                        whatsappNumber: '+5511963517102',
                                        agendaUrl: '/agenda',
                                        footerLine1: 'PROGRAMAÇÃO NORMAL RETORNA EM BREVE',
                                        footerLine2: 'AGUARDAMOS VOCÊ A TODO VAPOR!'
                                      }
                                  });
                               }}
                               className="font-oswald text-xs uppercase tracking-wider text-black bg-amber-400 hover:bg-amber-300 px-3.5 py-2 font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-[0_0_15px_rgba(245,158,11,0.3)]"
                            >
                               <i className="ph ph-prohibit font-bold text-sm"></i> 🚫 Evento Cancelado / Imprevisto
                            </button>

                            <button 
                               type="button"
                               onClick={() => {
                                  const nowD = new Date();
                                  const tStr = `${String(nowD.getDate()).padStart(2, '0')}/${String(nowD.getMonth() + 1).padStart(2, '0')}`;
                                  setFormData({
                                     ...formData,
                                     maintenanceNotice: {
                                        enabled: true,
                                        mode: 'always',
                                        dates: tStr,
                                        badgeDate: `COMUNICADO • ${tStr}`,
                                        badgeStatus: 'CLUBE FECHADO HOJE',
                                        title: 'FECHADO PARA',
                                        highlightWord: 'MANUTENÇÃO',
                                        message: 'Hoje o clube estará fechado para manutenção e melhorias em nossas instalações. Retornaremos a todo vapor a partir de quarta-feira com os horários normais.',
                                        returnBadge: 'RETORNO QUARTA-FEIRA',
                                        agendaButtonText: 'VER AGENDA DA SEMANA →',
                                        whatsappButtonText: 'DÚVIDAS NO WHATSAPP',
                                        whatsappNumber: '+5511963517102',
                                        agendaUrl: '/agenda',
                                        footerLine1: 'PROGRAMAÇÃO NORMAL RETORNA QUARTA-FEIRA',
                                        footerLine2: 'AGUARDAMOS VOCÊ A TODO VAPOR!'
                                      }
                                  });
                               }}
                               className="font-oswald text-xs uppercase tracking-wider text-amber-400 border border-amber-500/40 px-3 py-2 hover:bg-amber-500/10 transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                               <i className="ph ph-wrench text-sm"></i> 🛠️ Manutenção / Obras
                            </button>

                            <button 
                               type="button"
                               onClick={() => {
                                  const nowD = new Date();
                                  const tStr = `${String(nowD.getDate()).padStart(2, '0')}/${String(nowD.getMonth() + 1).padStart(2, '0')}`;
                                  setFormData({
                                     ...formData,
                                     maintenanceNotice: {
                                        enabled: true,
                                        mode: 'always',
                                        dates: tStr,
                                        badgeDate: `COMUNICADO • ${tStr}`,
                                        badgeStatus: 'CLUBE FECHADO HOJE',
                                        title: 'FECHADO POR CONTA DO',
                                        highlightWord: 'FERIADO',
                                        message: 'Hoje o clube estará fechado por conta da data comemorativa. Retornaremos com nossa programação e horários normais no próximo dia de abertura.',
                                        returnBadge: 'RETORNO EM BREVE',
                                        agendaButtonText: 'VER AGENDA DA SEMANA →',
                                        whatsappButtonText: 'DÚVIDAS NO WHATSAPP',
                                        whatsappNumber: '+5511963517102',
                                        agendaUrl: '/agenda',
                                        footerLine1: 'PROGRAMAÇÃO NORMAL RETORNA EM BREVE',
                                        footerLine2: 'AGUARDAMOS VOCÊ A TODO VAPOR!'
                                      }
                                  });
                               }}
                               className="font-oswald text-xs uppercase tracking-wider text-amber-400 border border-amber-500/40 px-3 py-2 hover:bg-amber-500/10 transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                               <i className="ph ph-calendar text-sm"></i> 📅 Feriado / Data Especial
                            </button>
                         </div>
                      </div>
                   </div>
                </div>
             )}
          </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-4">Links em Destaque</h3>
            <p className="text-sm font-barlow text-gray-400 mb-4">Ícones rápidos disponíveis na HomePage do Clube. Máximo de 20 blocos permitidos.</p>
            
            <div className="flex gap-4 mb-6">
                <div className="flex-1">
                    <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-2">Colunas (Celular)</label>
                    <select value={formData.linksGridColsMobile || '2'} onChange={e => setFormData({...formData, linksGridColsMobile: e.target.value})} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white text-sm outline-none focus:border-[#d10a0a]">
                        <option value="2">2 Colunas</option>
                        <option value="3">3 Colunas</option>
                        <option value="4">4 Colunas</option>
                    </select>
                </div>
                <div className="flex-1">
                    <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-2">Colunas (Computador)</label>
                    <select value={formData.linksGridColsDesktop || '5'} onChange={e => setFormData({...formData, linksGridColsDesktop: e.target.value})} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white text-sm outline-none focus:border-[#d10a0a]">
                        <option value="3">3 Colunas</option>
                        <option value="4">4 Colunas</option>
                        <option value="5">5 Colunas</option>
                        <option value="6">6 Colunas</option>
                        <option value="8">8 Colunas</option>
                    </select>
                </div>
            </div>

            <div className="space-y-3">
               {formData.linksGrid.map((l, i) => (
                  <div key={i} className="flex gap-2 flex-wrap md:flex-nowrap items-start border border-white/5 p-2 bg-[#080808]">
                     <div className="flex-1 min-w-[200px]">
                       <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Título</label>
                       <input type="text" value={l.title} onChange={e => {
                           const n = [...formData.linksGrid]; n[i].title = e.target.value; setFormData({...formData, linksGrid: n});
                       }} className="w-full bg-black border border-white/20 p-2 text-sm text-white outline-none focus:border-[#d10a0a]" placeholder="Título" />
                     </div>
                     <div className="flex-1 min-w-[200px]">
                       <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Link/URL</label>
                       <select value={l.link} onChange={e => {
                           const n = [...formData.linksGrid]; n[i].link = e.target.value; setFormData({...formData, linksGrid: n});
                       }} className="w-full bg-black border border-white/20 p-2 text-sm text-white outline-none focus:border-[#d10a0a]">
                          <option value="/">Página Inicial</option>
                          <option value="/sobre">Sobre o Clube</option>
                          <option value="/locacao">Locação de Armários e Quartos</option>
                          <option value="/agenda">Agenda / Eventos</option>
                          <option value="/interativos">Interativos</option>
                          <option value="/galeria">Galeria</option>
                          <option value="/promocoes">Promoções</option>
                          <option value="/cardapio">Cardápio Menu</option>
                          <option value="/guias">Guias e Feitiços (Blog)</option>
                          <option value="/regras">Regras do Clube</option>
                          <option value="/loja">Loja / Souvenirs</option>
                          <option value="/voucher">Compra de Vouchers</option>
                          <option value="/membros">Acesso Membros</option>
                          <option value="/cliente">Painel do Cliente</option>
                          <option value="/privacidade">Políticas de Privacidade</option>
                          <option value="/politicas">Políticas do Clube</option>
                       </select>
                     </div>
                     <div className="flex-1 min-w-[200px]">
                       <label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Ícone</label>
                       <IconSelector value={(l as any).icon || ''} onChange={(val) => {
                           const n = [...formData.linksGrid]; (n[i] as any).icon = val; setFormData({...formData, linksGrid: n});
                       }} />
                     </div>
                     <div className="pt-5">
                       <button type="button" onClick={() => {
                           const n = formData.linksGrid.filter((_, idx) => idx !== i); setFormData({...formData, linksGrid: n});
                       }} className="bg-red-500/20 text-red-500 p-2 hover:bg-red-500 hover:text-white transition-colors h-[38px]"><i className="ph ph-trash"></i></button>
                     </div>
                  </div>
               ))}
               {formData.linksGrid.length < 20 && (
                 <button type="button" onClick={() => setFormData({...formData, linksGrid: [...formData.linksGrid, {id: Date.now().toString(), title: 'NOVO LINK', link: '#', icon: 'info'} as any]})} className="text-[#d10a0a] text-sm font-oswald uppercase mt-2 hover:text-white">+ Adicionar Link ({formData.linksGrid.length}/20)</button>
               )}
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-4">FUNCIONAMENTO</h3>
            <div className="mb-4">
                 <label className="block font-oswald text-gray-400 uppercase text-xs mb-1">Título da Seção</label>
                 <input type="text" value={formData.operationTitle} onChange={e => setFormData({...formData, operationTitle: e.target.value})} className="w-full bg-[#0A0A0A] border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" placeholder="ex: FUNCIONAMENTO" />
                 
            </div>
            <div className="space-y-4">
               {formData.operationDays.map((op, i) => (
                  <div key={i} className="grid grid-cols-2 md:grid-cols-5 gap-2 border border-white/5 bg-[#080808] p-3 items-end relative">
                     <button type="button" onClick={() => setFormData({...formData, operationDays: formData.operationDays.filter((_, idx)=>idx!==i)})} className="absolute -top-2 -right-2 bg-red-500 text-white w-5 h-5 flex items-center justify-center rounded-sm text-xs"><i className="ph ph-x"></i></button>
                     <div><label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Dia da Semana</label><input type="text" value={op.day} onChange={e => { const n=[...formData.operationDays]; n[i].day=e.target.value; setFormData({...formData, operationDays:n})}} className="w-full bg-black p-2 text-sm text-white outline-none border border-white/10 focus:border-[#d10a0a]" placeholder="ex: QUARTA"/></div>
                     <div><label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Horário</label><input type="text" value={op.openText} onChange={e => { const n=[...formData.operationDays]; n[i].openText=e.target.value; setFormData({...formData, operationDays:n})}} className="w-full bg-black p-2 text-sm text-white outline-none border border-white/10 focus:border-[#d10a0a]" placeholder="ex: 18H - 23H"/></div>
                     <div><label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Valor Ant.</label><input type="text" value={op.priceAdv} onChange={e => { const n=[...formData.operationDays]; n[i].priceAdv=e.target.value; setFormData({...formData, operationDays:n})}} className="w-full bg-black p-2 text-sm text-white outline-none border border-white/10 focus:border-[#d10a0a]" placeholder="ex: R$ 50,00"/></div>
                     <div><label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Valor Porta</label><input type="text" value={op.priceDoor} onChange={e => { const n=[...formData.operationDays]; n[i].priceDoor=e.target.value; setFormData({...formData, operationDays:n})}} className="w-full bg-black p-2 text-sm text-white outline-none border border-white/10 focus:border-[#d10a0a]" placeholder="ex: R$ 60,00"/></div>
                     <div className="col-span-2 md:col-span-1"><label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Promoção</label>
                       <div className="w-full bg-white/5 border border-white/10 p-2 text-sm text-gray-500 flex items-center h-[38px]">
                         <span className="truncate">Automático via Evento</span>
                       </div>
                     </div>
                  </div>
               ))}
               <button type="button" onClick={() => setFormData({...formData, operationDays: [...formData.operationDays, {day: 'NOVO DIA', openText: '00H - 00H', priceAdv: 'R$0', priceDoor: 'R$0', promo: ''}]})} className="text-[#d10a0a] text-sm font-oswald uppercase mt-2 hover:text-white">+ Adicionar Dia</button>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-4">DEPOIMENTOS</h3>
            <p className="text-sm font-barlow text-gray-400 mb-4">Depoimentos exibidos na página inicial acima da seção Na Mídia.</p>
            <div className="mb-4">
               <label className="block font-oswald text-gray-400 uppercase text-xs mb-1">Título da Seção</label>
               <input type="text" value={formData.testimonialsTitle || ''} onChange={e => setFormData({...formData, testimonialsTitle: e.target.value})} className="w-full bg-[#0A0A0A] border border-white/20 p-2 text-white focus:border-[#d10a0a] outline-none" placeholder="ex: DEPOIMENTOS" />
            </div>
            <div className="space-y-4">
               {(formData.testimonials || []).map((dep: any, i: number) => (
                  <div key={i} className="border border-white/10 bg-[#080808] p-4 space-y-3 relative">
                     <button type="button" onClick={() => setFormData({...formData, testimonials: (formData.testimonials || []).filter((_: any, idx: number) => idx !== i)})} className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 flex items-center justify-center rounded-sm text-xs"><i className="ph ph-x"></i></button>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                           <label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Nome do Cliente</label>
                           <input type="text" value={dep.name || ''} onChange={e => { const n = [...(formData.testimonials || [])]; n[i] = { ...n[i], name: e.target.value }; setFormData({...formData, testimonials: n}); }} className="w-full bg-black p-2 text-sm text-white outline-none border border-white/10 focus:border-[#d10a0a]" placeholder="Ex: Rafael M." />
                        </div>
                        <div>
                           <label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Identificação / Cidade</label>
                           <input type="text" value={dep.role || ''} onChange={e => { const n = [...(formData.testimonials || [])]; n[i] = { ...n[i], role: e.target.value }; setFormData({...formData, testimonials: n}); }} className="w-full bg-black p-2 text-sm text-white outline-none border border-white/10 focus:border-[#d10a0a]" placeholder="Ex: Frequentador • São Paulo" />
                        </div>
                        <div>
                           <label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Estrelas (1 a 5)</label>
                           <select value={dep.stars || 5} onChange={e => { const n = [...(formData.testimonials || [])]; n[i] = { ...n[i], stars: Number(e.target.value) }; setFormData({...formData, testimonials: n}); }} className="w-full bg-black p-2 text-sm text-white outline-none border border-white/10 focus:border-[#d10a0a]">
                              <option value={5}>5 Estrelas</option>
                              <option value={4}>4 Estrelas</option>
                              <option value={3}>3 Estrelas</option>
                           </select>
                        </div>
                     </div>
                     <div>
                        <label className="block font-oswald text-gray-500 text-[10px] uppercase mb-1">Depoimento</label>
                        <textarea value={dep.text || ''} onChange={e => { const n = [...(formData.testimonials || [])]; n[i] = { ...n[i], text: e.target.value }; setFormData({...formData, testimonials: n}); }} className="w-full bg-black p-2 text-sm text-white outline-none border border-white/10 focus:border-[#d10a0a] h-20" placeholder="Texto do depoimento..."></textarea>
                     </div>
                  </div>
               ))}
               <button type="button" onClick={() => setFormData({...formData, testimonials: [...(formData.testimonials || []), { name: 'Novo Cliente', role: 'Frequentador • São Paulo', stars: 5, source: 'Google', text: '' }]})} className="text-[#d10a0a] text-sm font-oswald uppercase mt-2 hover:text-white">+ Adicionar Depoimento</button>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
                  <input type="text" value={formData.seoTitle || ''} onChange={e => setFormData({...formData, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Início | Upgrade Club" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
                  <textarea value={formData.seoDescription || ''} onChange={e => setFormData({...formData, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
                  <input type="text" value={formData.seoKeywords || ''} onChange={e => setFormData({...formData, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={formData.seoNoindex || false} onChange={e => setFormData({...formData, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#d10a0a] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
               </div>
               <div className="pt-4 border-t border-white/10">
                  <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
                  <div className="space-y-4">
                     <div>
                        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                        <input type="text" value={formData.ogTitle || ''} onChange={e => setFormData({...formData, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                     </div>
                     <div>
                        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                        <textarea value={formData.ogDescription || ''} onChange={e => setFormData({...formData, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                     </div>
                     <div>
                        <ImageInput value={formData.seoImage || ''} onChange={url => setFormData({...formData, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                     </div>
                  </div>
               </div>
            </div>
         </section>

         <AdminFooterFields formData={formData} setFormData={setFormData} handleImageUpload={handleImageUpload} uploadingImage={uploadingImage} />

         <button type="submit" disabled={saving} className="btn-admin-primary w-full py-4 mt-8 text-lg">
           {saving ? <><i className="ph ph-spinner animate-spin"></i> SALVANDO...</> : <><i className="ph ph-floppy-disk"></i> SALVAR CONFIGURAÇÕES GERAIS DA HOME</>}
         </button>
      </form>
    </div>
  );
}
