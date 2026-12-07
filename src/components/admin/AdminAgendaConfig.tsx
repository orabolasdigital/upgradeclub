import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { CaretLeft, Plus, Trash, PencilSimple, Image as ImageIcon, X, CalendarBlank, UploadSimple, CopySimple, ArrowsClockwise } from '@phosphor-icons/react';
import { Tabs } from '../ui/Tabs';
import { AdminEventDetailsConfig } from './AdminEventDetailsConfig';
import { AdminHeader } from './ui/AdminHeader';
import { EmojiSelector } from './ui/EmojiSelector';
import { adminSave, adminDelete, adminDuplicate } from '../../utils/adminApi';
import { sanitizeImageUrl } from '../../utils/imageUtils';
import {
  ensureFirebaseAdminAuth,
  seedAgendaEvents,
  seedOfficialHomeConfig,
  seedOfficialClippingAndTestimonials,
  syncGalleryConfig,
} from './seedAgenda';
import {
  resolveEventsWithOfficialFallback,
  getOfficialEventColor,
} from '../../data/officialSchedule';


export function AdminAgendaConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'Eventos' | 'Informações'>('Eventos');
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailsSaveFunc, setDetailsSaveFunc] = useState<(() => Promise<void>) | null>(null);
  const [detailsSaving, setDetailsSaving] = useState(false);

  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingSocialImage, setUploadingSocialImage] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [syncingOfficial, setSyncingOfficial] = useState(false);
  const [isUsingOfficialFallback, setIsUsingOfficialFallback] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formData, setFormData] = useState<any>({
    title: '',
    frequencyType: 'semanal', // semanal, mensal, unico
    dayOfWeek: '3', // 0-6
    infoFrequencia: '',
    weekOfMonth: ['1'], // 1-5
    selectedDates: [],
    specificDate: '',
    startTime: '18:00',
    endTime: '23:00',
    priceAdvance: '',
    priceDoor: '',
    promo: '',
    desafio: '',
    estimatedAudience: '',
    color: '#d10a0a',
    description: '',
    emoji: '🔥',
    imageUrl: '',
    highlight: '',
    audience: '',
    hashtags: '',
    tags: '',
    dateTags: {},
    socialShareImage: '',
    socialShareTitle: '',
    socialShareDesc: ''
  });

  useEffect(() => {
    if (activeTab === 'Eventos') {
      fetchEvents();
    }
  }, [activeTab]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'events'));
      const snap = await getDocs(q);
      const docs = snap.docs
        .filter((d) => d.id !== '_schema_init' && d.id !== '_init')
        .map(d => ({ id: d.id, ...d.data() as any }))
        .filter((ev: any) => Boolean(ev?.title && String(ev.title).trim()));

      if (docs.length === 0) {
        setIsUsingOfficialFallback(true);
        setEvents(resolveEventsWithOfficialFallback([]));
      } else {
        setIsUsingOfficialFallback(false);
        setEvents(resolveEventsWithOfficialFallback(docs));
      }
    } catch (e) {
      console.error("Erro ao carregar eventos:", e);
      setIsUsingOfficialFallback(true);
      setEvents(resolveEventsWithOfficialFallback([]));
    } finally {
      setLoading(false);
    }
  };

  const handleSyncOfficialSchedule = async () => {
    setSyncingOfficial(true);
    setSyncNotice(null);
    try {
      await ensureFirebaseAdminAuth();
      const { savedCount, errors } = await seedAgendaEvents();
      await seedOfficialHomeConfig();
      const { clippingCount, depoimentosCount } = await seedOfficialClippingAndTestimonials();
      await syncGalleryConfig();
      localStorage.removeItem('RAW_EVENTS');
      await fetchEvents();
      setSyncNotice({
        type: errors.length > 0 && savedCount === 0 ? 'error' : 'success',
        text: `${savedCount} eventos oficiais (Dez a Mar), ${clippingCount} matérias (Na Mídia/Clipping), ${depoimentosCount} depoimentos, galeria oficial e configurações da Home sincronizados com o Firestore.${errors.length > 0 ? ` (${errors.length} aviso(s))` : ''}`
      });
    } catch (err: any) {
      console.error('Erro ao sincronizar programação oficial:', err);
      setSyncNotice({
        type: 'error',
        text: `Não foi possível gravar no Firestore (${err?.message || 'verifique se você entrou com a conta Google de administrador'}).`
      });
    } finally {
      setSyncingOfficial(false);
    }
  };

  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setFormData((prev: any) => {
      const updated = { ...prev, [name]: value };
      // If user typed/pasted a new imageUrl and socialShareImage is empty or was tracking the old imageUrl
      if (name === 'imageUrl') {
        if (!prev.socialShareImage || prev.socialShareImage === prev.imageUrl) {
          updated.socialShareImage = value;
        }
      }
      return updated;
    });
  };

  const handleSave = async (e?: any) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    try {
      const id = editingId || Math.random().toString(36).substring(2, 10);
      
      let payload = { ...formData };
      delete payload.id;
      // Sanitize URLs to prevent duplicates
      if (payload.imageUrl) {
        payload.imageUrl = sanitizeImageUrl(payload.imageUrl);
      }
      if (payload.socialShareImage) {
        payload.socialShareImage = sanitizeImageUrl(payload.socialShareImage);
      } else if (payload.imageUrl) {
        payload.socialShareImage = payload.imageUrl;
      }
      // Auto-preenchimento obrigatório e inteligente de redes sociais / thumbnail
      if (!payload.socialShareTitle && payload.title) {
        const emojiStr = payload.emoji ? `${payload.emoji} ` : '';
        payload.socialShareTitle = `${emojiStr}${payload.title} | Upgrade Club`;
      }
      if (!payload.socialShareDesc) {
        const parts: string[] = [];
        if (payload.description) parts.push(payload.description.trim());
        if (payload.highlight && !payload.description?.includes(payload.highlight)) {
          parts.push(`Destaque da noite: ${payload.highlight.trim()}`);
        }
        if (payload.hashtags || payload.tags) {
          const rawTags = Array.isArray(payload.hashtags || payload.tags)
            ? (payload.hashtags || payload.tags).join(' ')
            : String(payload.hashtags || payload.tags || '');
          const tagsStr = rawTags.replace(/,/g, ' ').split(' ').filter(Boolean).map((t: string) => t.startsWith('#') ? t : `#${t}`).join(' ');
          if (tagsStr) parts.push(tagsStr);
        }
        payload.socialShareDesc = parts.join('\n\n') || payload.description || `Confira ${payload.title} no Upgrade Club.`;
      }
      if (payload.dateImages && typeof payload.dateImages === 'object') {
        const cleanedDateImages: Record<string, string> = {};
        for (const [k, v] of Object.entries(payload.dateImages)) {
          if (typeof v === 'string' && v.trim()) {
            cleanedDateImages[k] = sanitizeImageUrl(v);
          }
        }
        payload.dateImages = cleanedDateImages;
      }
      if (!payload.date) {
        payload.date = (Array.isArray(payload.selectedDates) && payload.selectedDates[0]) || payload.specificDate || '';
      }
      if (!payload.createdBy) {
        payload.createdBy = 'admin';
      }
      if (typeof payload.createdAt !== 'number') {
        payload.createdAt = Date.now();
      }
      if (payload.priceAdvance !== '' && payload.priceAdvance !== undefined && !isNaN(Number(payload.priceAdvance))) {
        payload.priceAdvance = Number(payload.priceAdvance);
      }
      if (payload.priceDoor !== '' && payload.priceDoor !== undefined && !isNaN(Number(payload.priceDoor))) {
        payload.priceDoor = Number(payload.priceDoor);
      }
      payload = JSON.parse(JSON.stringify(payload)); // remove undefined values

      let saveSuccess = false;
      let errorMsg = '';

      try {
        const res = await adminSave('events', id, payload);
        if (res && res.success) {
          saveSuccess = true;
        } else {
          errorMsg = res?.error || 'Erro na resposta do backend';
        }
      } catch (backendErr: any) {
        errorMsg = backendErr?.message || 'Falha na conexão com o servidor';
      }

      // Se a rota backend falhou ou demorou, salva com segurança direto no Firestore:
      if (!saveSuccess) {
        console.warn(`[AdminAgendaConfig] Backend save falhou (${errorMsg}), executando salvamento direto no Firestore...`);
        await setDoc(doc(db, 'events', id), {
          ...payload,
          updatedAt: Date.now()
        }, { merge: true });
        saveSuccess = true;
      }

      setEditingId(null);
      resetForm();
      localStorage.removeItem('RAW_EVENTS');
      fetchEvents();
      alert('Evento salvo com sucesso!');
    } catch (err: any) {
      console.error('Erro crítico ao salvar evento:', err);
      alert('Erro ao salvar: ' + (err?.message || 'Erro inesperado'));
    }
  };

  const handleEdit = (ev: any) => {
    setEditingId(ev.id);
    const updatedEv = { ...ev };
    const titleLower = (ev.title || '').toLowerCase();
    
    // Only set fallback if imageUrl is completely empty
    if (!updatedEv.imageUrl && (titleLower.includes('truck') || titleLower.includes('turkey') || titleLower.includes('bear'))) {
      updatedEv.imageUrl = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
    }

    // Automatically set socialShareImage if empty
    if (!updatedEv.socialShareImage && updatedEv.imageUrl) {
      updatedEv.socialShareImage = updatedEv.imageUrl;
    }
    
    if (Array.isArray(updatedEv.hashtags)) {
      updatedEv.hashtags = updatedEv.hashtags.map((h: string) => h.startsWith('#') ? h : `#${h}`).join(' ');
    }
    if (Array.isArray(updatedEv.tags)) {
      updatedEv.tags = updatedEv.tags.map((t: string) => t.startsWith('#') ? t : `#${t}`).join(' ');
    }
    
    setFormData(updatedEv);
    setTimeout(() => {
      document.getElementById('event-title-input')?.focus();
      document.getElementById('event-form-area')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleDuplicate = async (ev: any) => {
    try {
      let duplicated = false;
      try {
        const res = await adminDuplicate('events', ev.id);
        if (res && res.success) {
          duplicated = true;
        }
      } catch (e) {
        console.warn('Falha no backend duplicate, usando fallback direto...');
      }

      if (!duplicated) {
        const newId = Math.random().toString(36).substring(2, 10);
        const copyData = { ...ev };
        delete copyData.id;
        copyData.title = `${copyData.title || ''} (Cópia)`.toUpperCase();
        copyData.updatedAt = new Date().toISOString();
        await setDoc(doc(db, 'events', newId), copyData);
      }

      localStorage.removeItem('RAW_EVENTS');
      fetchEvents();
      alert('Evento duplicado com sucesso!');
    } catch (e: any) {
      console.error('Erro ao duplicar', e);
      alert('Erro ao duplicar: ' + e.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este evento?')) return;
    try {
      let deleted = false;
      try {
        const res = await adminDelete('events', id);
        if (res && res.success) {
          deleted = true;
        }
      } catch (e) {
        console.warn('Falha no backend delete, usando fallback direto...');
      }

      if (!deleted) {
        await deleteDoc(doc(db, 'events', id));
      }

      localStorage.removeItem('RAW_EVENTS');
      fetchEvents();
      alert('Evento excluído com sucesso!');
    } catch (e: any) {
      console.error('Erro ao excluir', e);
      alert('Erro ao excluir: ' + e.message);
    }
  };

  const handleImageUpload = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploadingImage(true);
    try {
      const fileRef = storageRef(storage, `agenda/${Date.now()}_${file.name}`);
      await uploadBytes(fileRef, file);
      const url = await getDownloadURL(fileRef);
      setFormData((prev: any) => ({
        ...prev,
        imageUrl: url,
        socialShareImage: (!prev.socialShareImage || prev.socialShareImage === prev.imageUrl) ? url : prev.socialShareImage
      }));
    } catch (err) {
      alert('Erro ao enviar imagem.');
      console.error(err);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSocialShareImageUpload = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploadingSocialImage(true);
    try {
      const fileRef = storageRef(storage, `social/${Date.now()}_${file.name}`);
      await uploadBytes(fileRef, file);
      const url = await getDownloadURL(fileRef);
      setFormData((prev: any) => ({ ...prev, socialShareImage: url }));
    } catch (err) {
      alert('Erro ao enviar imagem de compartilhamento.');
      console.error(err);
    } finally {
      setUploadingSocialImage(false);
    }
  };

  const toggleSelectedDate = (dateStr: string) => {
    setFormData((prev: any) => {
      const current = Array.isArray(prev.selectedDates) ? prev.selectedDates : [];
      if (current.includes(dateStr)) {
        return { ...prev, selectedDates: current.filter((d: string) => d !== dateStr) };
      }
      return { ...prev, selectedDates: [...current, dateStr].sort() };
    });
  };

  const nextMonth = () => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));
  const prevMonth = () => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));

  const renderCalendarModal = () => {
    if (!showCalendarModal) return null;

    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) {
       days.push(<div key={`empty-${i}`}></div>);
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
       const d = new Date(year, month, i, 12, 0, 0);
       const dayOfWeek = d.getDay();
       const targetDay = parseInt(formData.dayOfWeek);
       
       const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${i.toString().padStart(2, '0')}`;
       const isSelected = Array.isArray(formData.selectedDates) && formData.selectedDates.includes(dateStr);
       const isTargetDay = !isNaN(targetDay) && dayOfWeek === targetDay;
       
       days.push(
         <div 
           key={dateStr}
           onClick={() => toggleSelectedDate(dateStr)}
           className={`border flex items-center justify-center p-3 text-lg transition cursor-pointer select-none ${
             isSelected ? 'bg-[#d10a0a] text-white font-oswald font-bold border-[#d10a0a] hover:bg-[#b00808] scale-105 shadow-[0_0_15px_rgba(209,10,10,0.5)] z-10' : 
             isTargetDay ? 'bg-white/10 text-white border-white/40 hover:border-[#d10a0a] hover:text-[#d10a0a]' :
             'bg-[#111] text-gray-300 border-white/10 hover:border-[#d10a0a] hover:text-[#d10a0a]'
           }`}
           title={isSelected ? `Data Selecionada: ${dateStr}` : `Clique para selecionar ${dateStr}`}
         >
           {i}
         </div>
       );
    }
    
    const monthNames = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
    const weekDays = ['D','S','T','Q','Q','S','S'];

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
        <div className="bg-[#0a0a0a] border border-[#d10a0a]/30 w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col p-6 shadow-2xl">
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/10 shrink-0">
            <h2 className="font-oswald text-2xl text-white uppercase tracking-widest flex items-center gap-3">
              <CalendarBlank size={28} className="text-[#d10a0a]" /> Selecionar Datas
            </h2>
            <button onClick={() => setShowCalendarModal(false)} className="text-gray-400 hover:text-white transition">
              <X size={32} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 flex-1 overflow-hidden">
            {/* Calendar Side */}
            <div className="flex flex-col">
              <div className="flex justify-between items-center bg-[#111] border border-white/10 p-3 mb-4 shrink-0">
                 <button type="button" onClick={prevMonth} className="px-4 py-2 bg-black hover:bg-[#d10a0a] hover:text-white transition text-white font-oswald text-xl">&lt;</button>
                 <h4 className="font-oswald md:font-alfa font-bold tracking-widest text-[#d10a0a] uppercase text-xl">{monthNames[month]} {year}</h4>
                 <button type="button" onClick={nextMonth} className="px-4 py-2 bg-black hover:bg-[#d10a0a]/10 hover:text-[#d10a0a] transition text-white font-oswald font-bold text-xl">&gt;</button>
              </div>
              <div className="grid grid-cols-7 gap-2 text-center mb-2 shrink-0">
                 {weekDays.map((w, idx) => <div key={idx} className={`text-sm font-oswald tracking-widest ${idx === parseInt(formData.dayOfWeek) ? 'text-[#d10a0a] font-bold' : 'text-gray-500'}`}>{w}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-2">
                 {days}
              </div>
            </div>

            {/* Selected Dates Side */}
            <div className="bg-[#111] border border-white/10 p-4 shrink-0 flex flex-col h-full min-h-[300px]">
              <h3 className="font-oswald md:font-alfa font-bold text-[#d10a0a] uppercase tracking-wider mb-4 pb-2 border-b border-white/5">Dias Selecionados</h3>
              
              {(!formData.selectedDates || formData.selectedDates.length === 0) ? (
                <div className="flex-1 flex flex-col items-center justify-center text-gray-500 opacity-50">
                   <CalendarBlank size={48} className="mb-2" />
                   <p className="font-oswald uppercase tracking-widest text-sm text-center">Nenhum dia selecionado no calendário.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3 overflow-y-auto pr-2 custom-scrollbar flex-1 relative max-h-[300px] md:max-h-[500px]">
                   {formData.selectedDates.map((ds: string) => {
                      const [y, m, d] = ds.split('-');
                      return (
                         <div key={ds} className="flex flex-col gap-2 bg-black border border-[#d10a0a]/20 p-3 relative group shrink-0">
                            <div className="flex items-center justify-between">
                               <span className="font-oswald md:font-alfa font-bold text-white tracking-widest text-lg">
                                  <span className="text-[#d10a0a]">{d}</span>/{m}/{y}
                               </span>
                               <button type="button" onClick={() => toggleSelectedDate(ds)} className="text-gray-500 hover:text-red-500 transition-colors" title="Remover data"><Trash size={20} /></button>
                            </div>
                            <div className="flex flex-col mt-2">
                               <label className="text-[10px] font-oswald text-gray-500 uppercase tracking-widest mb-1 block">Tag (Opcional)</label>
                               <input 
                                 type="text" 
                                 placeholder="Ex: Niver RG, Páscoa, Black Friday..." 
                                 value={formData.dateTags?.[ds] || ''} 
                                 onChange={(e) => {
                                   setFormData((prev: any) => ({
                                     ...prev,
                                     dateTags: { ...(prev.dateTags || {}), [ds]: e.target.value }
                                   }));
                                 }}
                                 className="w-full bg-[#111] border border-white/20 p-2 text-white font-barlow text-sm focus:border-[#d10a0a] focus:ring-1 focus:ring-[#d10a0a] outline-none" 
                               />
                            </div>
                            <div className="flex flex-col mt-2 pt-2 border-t border-white/10">
                               <label className="text-[10px] font-oswald text-gray-400 uppercase tracking-widest mb-1 flex justify-between">
                                  <span>Imagem Específica da Edição (Opcional)</span>
                                  {!formData.dateImages?.[ds] && (
                                     <span className="text-gray-500 font-barlow text-[10px]">Usando imagem principal</span>
                                  )}
                               </label>
                               <div className="flex gap-2 items-center">
                                  <input 
                                    type="text" 
                                    placeholder="Cole a URL da imagem desta edição..." 
                                    value={formData.dateImages?.[ds] || ''} 
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setFormData((prev: any) => ({
                                        ...prev,
                                        dateImages: { ...(prev.dateImages || {}), [ds]: val }
                                      }));
                                    }}
                                    className="flex-1 bg-[#111] border border-white/20 p-2 text-white font-barlow text-xs focus:border-[#d10a0a] outline-none" 
                                  />
                                  {formData.dateImages?.[ds] && (
                                     <button 
                                       type="button" 
                                       onClick={() => {
                                         setFormData((prev: any) => {
                                           const next = { ...(prev.dateImages || {}) };
                                           delete next[ds];
                                           return { ...prev, dateImages: next };
                                         });
                                       }}
                                       className="text-red-500 hover:text-red-400 font-oswald text-xs uppercase px-2 py-1 bg-red-500/10 rounded"
                                     >
                                       Remover
                                     </button>
                                  )}
                               </div>
                               {formData.dateImages?.[ds] && (
                                  <div className="mt-2 w-20 h-14 border border-white/20 bg-black overflow-hidden rounded">
                                     <img src={formData.dateImages[ds]} alt="Preview Edição" className="w-full h-full object-cover" />
                                  </div>
                               )}
                            </div>
                         </div>
                      )
                   })}
                </div>
              )}
            </div>
          </div>
          
          <button type="button" onClick={() => setShowCalendarModal(false)} className="w-full bg-[#d10a0a] text-white font-oswald font-bold py-4 uppercase tracking-widest text-lg mt-8 hover:bg-[#b00808] transition-colors shrink-0">
            Confirmar Datas e Fechar Calendário
          </button>
        </div>
      </div>
    );
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      title: '',
      frequencyType: 'semanal',
      dayOfWeek: '3',
      infoFrequencia: '',
      weekOfMonth: ['1'],
      selectedDates: [],
      specificDate: '',
      startTime: '18:00',
      endTime: '23:00',
      priceAdvance: '',
      priceDoor: '',
      promo: '',
      desafio: '',
      estimatedAudience: '',
      color: '#d10a0a',
      description: '',
      emoji: '🔥',
      imageUrl: '',
      highlight: '',
      audience: '',
      hashtags: '',
      tags: '',
      dateTags: {},
      socialShareImage: '',
      socialShareTitle: '',
      socialShareDesc: ''
    });
    setTimeout(() => {
      document.getElementById('event-title-input')?.focus();
      document.getElementById('event-form-area')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleUnifiedSave = async () => {
    if (activeTab === 'Eventos') {
      await handleSave();
    } else if (activeTab === 'Informações') {
      if (detailsSaveFunc) {
        await detailsSaveFunc();
      }
    }
  };

  return (
    <div>
      <AdminHeader 
        title="Eventos" 
        onBack={onBack} 
        onSave={handleUnifiedSave}
        saving={activeTab === 'Eventos' ? uploadingImage : detailsSaving}
      />

      <div className="mb-6">
        <Tabs
          activeTab={activeTab}
          onChange={(tab) => setActiveTab(tab as any)}
          tabs={[
            { id: 'Eventos', label: 'Eventos' },
            { id: 'Informações', label: 'Informações' }
          ]}
        />
      </div>

      {activeTab === 'Informações' && (
        <div className="mt-8">
          <AdminEventDetailsConfig 
            onBack={onBack} 
            onRegisterSave={(fn) => setDetailsSaveFunc(() => fn)}
            onRegisterSaving={(s) => setDetailsSaving(s)}
          />
        </div>
      )}

      {activeTab === 'Eventos' && (
        <div>
      {syncNotice && (
        <div className={`mb-4 p-3 border text-xs font-barlow flex items-center justify-between gap-3 ${
          syncNotice.type === 'success'
            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
            : 'bg-red-950/40 border-red-500/40 text-red-200'
        }`}>
          <span>{syncNotice.text}</span>
          <button type="button" onClick={() => setSyncNotice(null)} className="text-white/70 hover:text-white uppercase font-oswald text-[10px]">Fechar</button>
        </div>
      )}
      {isUsingOfficialFallback && !syncNotice && (
        <div className="mb-4 p-3 border border-blue-500/40 bg-blue-950/30 text-blue-200 text-xs font-barlow flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>Exibindo a programação oficial Dezembro a Março (13 eventos). Clique em <strong>Sincronizar Oficial (Dez a Mar)</strong> para gravar no Firestore.</span>
          <button
            type="button"
            onClick={handleSyncOfficialSchedule}
            disabled={syncingOfficial}
            className="px-3 py-1.5 bg-[#3b4cff] text-white font-oswald uppercase tracking-wider text-xs hover:bg-blue-500 transition flex items-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            <ArrowsClockwise size={14} className={syncingOfficial ? 'animate-spin' : ''} />
            {syncingOfficial ? 'SINCRONIZANDO...' : 'SINCRONIZAR AGORA'}
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-1 border border-white/10 p-4 bg-[#0a0a0a]">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-4 border-b border-white/10 pb-4">
             <h3 className="font-oswald md:font-alfa font-bold text-lg text-white">Eventos Cadastrados ({events.length})</h3>
             <div className="flex flex-wrap gap-2">
                 <button
                   onClick={handleSyncOfficialSchedule}
                   disabled={syncingOfficial}
                   type="button"
                   title="Gravar os 13 eventos oficiais de Dezembro a Março e a configuração da Home no Firestore"
                   className="px-3 py-1.5 bg-[#3b4cff]/20 text-blue-300 border border-[#3b4cff]/50 font-oswald uppercase tracking-wider text-xs hover:bg-[#3b4cff] hover:text-white transition flex items-center gap-1.5 disabled:opacity-50"
                 >
                   <ArrowsClockwise size={14} className={syncingOfficial ? 'animate-spin' : ''} />
                   {syncingOfficial ? 'SINCRONIZANDO...' : 'SINCRONIZAR OFICIAL (DEZ A MAR)'}
                 </button>
                 <button onClick={(e) => { e.preventDefault(); resetForm(); }} type="button" className="px-3 py-1.5 bg-[#3b4cff]/20 text-[#3b4cff] border border-[#3b4cff]/50 font-oswald uppercase tracking-wider text-xs hover:bg-[#d10a0a] hover:border-[#d10a0a] hover:text-white transition flex items-center gap-2">
                   <Plus size={14} /> NOVO EVENTO
                 </button>
             </div>
          </div>
          {loading ? <p className="text-gray-500 font-oswald text-center py-8 opacity-50 block animate-pulse">Carregando...</p> : (
            <div className="flex flex-col gap-2 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {events.map((ev: any) => (
                <div key={ev.id} className="p-3 border border-white/5 bg-[#111] flex justify-between items-center hover:border-[#d10a0a]/50 hover:bg-[#d10a0a]/5 transition-colors cursor-pointer group animate-fade-in" onClick={() => handleEdit(ev)}>
                   <div className="flex-1 overflow-hidden">
                      <div className="flex items-center gap-2">
                         <span className="text-xl">{ev.emoji}</span>
                         <h4 className="font-oswald truncate text-white uppercase text-sm tracking-wide group-hover:text-[#d10a0a] transition-colors" style={{color: ev.color}}>{ev.title}</h4>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 uppercase">
                         {ev.frequencyType === 'especial' ? `Data: ${ev.specificDate}` : (
                           ev.frequencyType === 'semanal' ? (Array.isArray(ev.selectedDates) && ev.selectedDates.length > 0 ? `${ev.selectedDates.length} Datas agendadas` : `Toda(o) ${getDayName(ev.dayOfWeek)}`) :
                           Array.isArray(ev.selectedDates) && ev.selectedDates.length > 0 ? `${ev.selectedDates.length} Datas agendadas` : `1V/Mês: ${getDayName(ev.dayOfWeek)}`
                         )}
                      </p>

                      {/* Preview das Datas Agendadas */}
                      {Array.isArray(ev.selectedDates) && ev.selectedDates.length > 0 && (
                         <div className="flex flex-wrap gap-1 mt-1.5">
                            {ev.selectedDates.slice(0, 3).map((d: string) => (
                               <span key={d} className="text-[9px] bg-white/5 border border-[#d10a0a]/20 px-1 text-white font-mono rounded-[2px]" title="Data do Evento">
                                  {d.split('-').slice(1).reverse().join('/')}
                               </span>
                            ))}
                            {ev.selectedDates.length > 3 && (
                               <span className="text-[9px] text-gray-500 font-mono self-center">
                                  +{ev.selectedDates.length - 3}
                               </span>
                            )}
                         </div>
                      )}

                      {/* Preview das Tags / Hashtags */}
                      {(ev.tags || ev.hashtags) && (
                         <div className="flex flex-wrap gap-1 mt-1.5 opacity-70">
                            {(() => {
                              const raw = Array.isArray(ev.tags || ev.hashtags)
                                ? (ev.tags || ev.hashtags).join(' ')
                                : String(ev.tags || ev.hashtags || '');
                              return raw.replace(/,/g, ' ').split(' ').filter(Boolean).slice(0, 3).map((t: string, idx: number) => (
                                <span key={idx} className="text-[9px] text-[#d10a0a] font-mono leading-none lowercase bg-[#d10a0a]/5 border border-[#d10a0a]/10 px-1 py-0.5 rounded-[2px]">
                                   {t.startsWith('#') ? t : `#${t}`}
                                 </span>
                              ));
                            })()}
                         </div>
                      )}
                   </div>
                   <div className="flex gap-1">
                     <button onClick={(e) => { e.stopPropagation(); handleDuplicate(ev); }} className="p-2 text-gray-600 hover:text-white hover:bg-white/10 transition-colors ml-2" title="Duplicar Evento">
                       <CopySimple size={18} />
                     </button>
                     <button onClick={(e) => { e.stopPropagation(); handleDelete(ev.id); }} className="p-2 text-gray-600 hover:text-red-500 hover:bg-red-500/10 transition-colors" title="Excluir Evento">
                       <Trash size={18} />
                     </button>
                   </div>
                </div>
              ))}
              {events.length === 0 && <p className="text-gray-500 text-sm italic text-center py-4">Nenhum evento criado</p>}
            </div>
          )}
        </div>

        <form id="event-form-area" onSubmit={handleSave} className="lg:col-span-2 border border-[#d10a0a]/20 p-6 md:p-8 bg-black flex flex-col gap-6 shadow-[0_0_30px_rgba(209, 10, 10,0.05)] relative overflow-hidden">
           <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white uppercase tracking-wide flex items-center gap-3">
                {editingId ? <><PencilSimple className="text-[#d10a0a]" /> Editar Evento</> : <><Plus className="text-[#d10a0a]" /> Criar Novo Evento</>}
              </h3>
              <button type="submit" disabled={uploadingImage} className="px-6 py-2 bg-[#d10a0a] text-white font-oswald font-bold uppercase tracking-widest hover:bg-[#b00808] transition-all text-sm disabled:opacity-50">
                 {editingId ? 'Salvar Edições' : 'Cadastrar e Publicar'}
              </button>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             <div className="md:col-span-2">
               <label className="block text-[11px] font-bold uppercase tracking-widest text-[#d10a0a] mb-2">Nome do Evento *</label>
               <input id="event-title-input" name="title" value={formData.title} onChange={handleChange} required className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-oswald font-bold text-xl" placeholder="EX: BDSM NIGHT" />
             </div>
             <div>
               <EmojiSelector 
                 label="Emoji da Festa" 
                 value={formData.emoji} 
                 onChange={(val) => setFormData({...formData, emoji: val})} 
               />
             </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-white/5 p-4 border border-white/10">
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Frequência</label>
               <select name="frequencyType" value={formData.frequencyType} onChange={handleChange} className="w-full bg-black border border-white/20 p-3 text-white outline-none cursor-pointer">
                  <option value="semanal">Semanal</option>
                  <option value="mensal">Mensal</option>
                  <option value="especial">Especial</option>
               </select>
             </div>
             
             {formData.frequencyType !== 'especial' && (
                <div>
                   <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Dia da Semana Fixo</label>
                   <select name="dayOfWeek" value={formData.dayOfWeek} onChange={handleChange} className="w-full bg-black border border-white/20 p-3 text-white outline-none cursor-pointer">
                      <option value="0">Domingo</option>
                      <option value="1">Segunda</option>
                      <option value="2">Terça</option>
                      <option value="3">Quarta</option>
                      <option value="4">Quinta</option>
                      <option value="5">Sexta</option>
                      <option value="6">Sábado</option>
                   </select>
                </div>
             )}

             <div>
                <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Info Frequência</label>
                <input name="infoFrequencia" value={formData.infoFrequencia || ''} onChange={handleChange} className="w-full bg-black border border-white/20 p-3 text-white outline-none focus:border-[#d10a0a]" placeholder="Ex: Toda 3ª Sexta feira do Mês" />
             </div>

             <div className="flex items-end">
                <button type="button" onClick={() => setShowCalendarModal(true)} className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold py-3 px-4 uppercase tracking-wider flex items-center justify-center gap-2 transition-colors">
                  <CalendarBlank size={20} /> Escolher Datas
                </button>
             </div>
           </div>

           {/* Selected dates preview */}
           {formData.selectedDates?.length > 0 && (
              <div className="bg-[#050505] border border-white/5 p-4 rounded-sm">
                <div className="flex justify-between items-center mb-3">
                   <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">{formData.selectedDates.length} Data(s) Agendada(s)</span>
                   <button type="button" onClick={() => setShowCalendarModal(true)} className="text-[#d10a0a] text-xs font-oswald uppercase tracking-widest hover:underline">Ver / Editar Datas e Tags</button>
                </div>
                <div className="flex flex-wrap gap-2">
                   {formData.selectedDates.slice(0, 5).map((d: string) => {
                      const tg = formData.dateTags?.[d];
                      return (
                         <div key={d} className="bg-black border border-[#d10a0a]/30 px-3 py-1 font-oswald text-xs text-white">
                           {d.split('-').reverse().join('/')} {tg && <span className="text-[#d10a0a] ml-1">({tg})</span>}
                         </div>
                      );
                   })}
                   {formData.selectedDates.length > 5 && <div className="px-3 py-1 text-gray-500 font-oswald text-xs">... +{formData.selectedDates.length - 5} datas</div>}
                </div>
              </div>
           )}

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-[#d10a0a] mb-2">Horário de Início *</label>
               <input type="time" name="startTime" value={formData.startTime} onChange={handleChange} required className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white outline-none focus:border-[#d10a0a]" />
             </div>
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-[#d10a0a] mb-2">Horário de Término *</label>
               <input type="time" name="endTime" value={formData.endTime} onChange={handleChange} required className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white outline-none focus:border-[#d10a0a]" />
             </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white/5 p-4 border border-white/10">
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-white mb-2">Valor Ingresso Antecipado (Site) <span className="text-gray-500 font-normal ml-1">R$</span></label>
               <input type="number" name="priceAdvance" value={formData.priceAdvance} onChange={handleChange} className="w-full bg-black border border-white/20 p-3 text-white outline-none focus:border-[#00e676]" placeholder="0.00" step="0.01" />
             </div>
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-white mb-2">Valor Ingresso Portaria <span className="text-gray-500 font-normal ml-1">R$</span></label>
               <input type="number" name="priceDoor" value={formData.priceDoor} onChange={handleChange} className="w-full bg-black border border-white/20 p-3 text-white outline-none focus:border-red-500" placeholder="0.00" step="0.01" />
             </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white/5 p-4 border border-white/10">
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-amber-400 mb-2">Desafio da Noite (Opcional)</label>
               <input name="desafio" value={formData.desafio || ''} onChange={handleChange} className="w-full bg-[#0a0a0a] border border-amber-400/30 p-3 text-white outline-none focus:border-amber-400" placeholder="Ex: Ganhe um shot ao entrar fantasiado..." />
             </div>
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-[#00e676] mb-2">Promoção (Opcional)</label>
               <input name="promo" value={formData.promo} onChange={handleChange} className="w-full bg-[#0a0a0a] border border-[#00e676]/30 p-3 text-white outline-none focus:border-[#00e676]" placeholder="EX: PROMO: R$40 das 18h..." />
             </div>
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-blue-400 mb-2">Estimativa de Público (Prova Social)</label>
               <input type="number" name="estimatedAudience" value={formData.estimatedAudience} onChange={handleChange} className="w-full bg-[#0a0a0a] border border-blue-400/30 p-3 text-white outline-none focus:border-blue-400" placeholder="Ex: 60" />
             </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Cor Temática (Degradê Vermelho → Azul no Site)</label>
               <div className="flex gap-2">
                 <input type="color" name="color" value={formData.color || getOfficialEventColor()} onChange={handleChange} className="w-16 h-12 bg-[#0a0a0a] border border-white/20 p-1 cursor-pointer" />
                 <input type="text" name="color" value={formData.color || getOfficialEventColor()} onChange={handleChange} className="flex-1 bg-[#0a0a0a] border border-white/20 p-3 text-white font-mono uppercase" style={{ borderColor: formData.color }} />
               </div>
               <div className="flex flex-wrap gap-2 mt-2">
                 {[
                   { hex: '#3b4cff', label: 'Azul Principal' },
                   { hex: '#d10a0a', label: 'Vermelho Principal' }
                 ].map((preset) => (
                   <button
                     key={preset.hex}
                     type="button"
                     onClick={() => setFormData((prev: any) => ({ ...prev, color: preset.hex }))}
                     className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-oswald uppercase tracking-wider border border-white/15 text-gray-300 bg-black hover:border-white/40 transition"
                   >
                     <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: preset.hex }} />
                     {preset.label}
                   </button>
                 ))}
               </div>
             </div>
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Público Predominante</label>
               <input name="audience" value={formData.audience} onChange={handleChange} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white outline-none focus:border-white" placeholder="Ex: Executivos, maduros, discretos..." />
             </div>
           </div>

           <div className="bg-white/5 border border-white/10 p-4">
             <label className="block text-[11px] font-bold uppercase tracking-widest text-[#d10a0a] mb-2 flex items-center gap-2"><ImageIcon size={16}/> BANNER OFICIAL DO EVENTO</label>
             <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
               <input name="imageUrl" value={formData.imageUrl} onChange={handleChange} className="w-full bg-black border border-white/20 p-3 text-white outline-none focus:border-[#d10a0a] font-barlow text-sm" placeholder="Cole o link da imagem (URL) ou faça upload ao lado..." />
               
               <label className="shrink-0 bg-[#d10a0a] text-white font-oswald font-bold whitespace-nowrap px-6 py-3 flex items-center justify-center cursor-pointer hover:bg-[#b00808] transition shadow-lg w-full md:w-auto mt-2 md:mt-0">
                 <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} />
                 {uploadingImage ? (
                    <span className="flex items-center gap-2 px-4"><span className="animate-spin text-lg">↻</span> ENVIANDO...</span>
                 ) : (
                    <span className="flex items-center gap-2 drop-shadow-sm"><UploadSimple size={20} weight="bold" /> FAZER UPLOAD DA IMAGEM</span>
                 )}
               </label>
             </div>
             {formData.imageUrl && (
                <div className="mt-4 pt-4 border-t border-white/5 flex gap-4">
                   <div className="w-24 h-24 border border-white/10 bg-black overflow-hidden flex items-center justify-center shrink-0">
                      <img src={formData.imageUrl} alt="Preview" className="max-w-full max-h-full object-cover" />
                   </div>
                   <div className="flex flex-col justify-center">
                      <span className="text-[10px] uppercase font-oswald text-[#00e676] mb-1">Upload Realizado com Sucesso</span>
                      <a href={formData.imageUrl} target="_blank" rel="noreferrer" className="text-gray-400 hover:text-white underline font-barlow text-xs break-all line-clamp-2">{formData.imageUrl}</a>
                   </div>
                </div>
             )}
           </div>

           <div>
             <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Descrição da Noite</label>
             <textarea name="description" value={formData.description} onChange={handleChange} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white h-32 outline-none focus:border-white resize-y font-barlow text-sm leading-relaxed" placeholder="Uma noite pensada para executivos..."></textarea>
           </div>

           <div>
             <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Destaque da Noite / Tema Principal</label>
             <input name="highlight" value={formData.highlight} onChange={handleChange} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white outline-none focus:border-white" placeholder="Ex: Troca-troca de cuecas / Combos para compartilhar" />
           </div>

           <div className="grid grid-cols-1 gap-4">
             <div>
               <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Referências Fetichistas (Hashtags)</label>
               <input name="hashtags" value={formData.hashtags} onChange={handleChange} className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white outline-none focus:border-white text-sm font-mono text-gray-300" placeholder="Ex: #Daddy #Sucker #Fuck #GloryHole" />
             </div>
           </div>


             <div className="border-t border-white/10 pt-6 mt-4">
               {(() => {
                 const effectiveThumbnail = formData.socialShareImage || formData.imageUrl;
                 const isAutoThumbnail = !formData.socialShareImage || formData.socialShareImage === formData.imageUrl;
                 return (
                   <>
                     <h4 className="text-sm font-oswald text-[#d10a0a] uppercase tracking-wider mb-4">
                       Compartilhamento em Redes Sociais (Seção 12.5)
                     </h4>
                     
                     <div className="flex flex-col gap-4">
                       <div className="flex flex-col gap-1">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2 flex justify-between items-center">
                    <span>Imagem de Compartilhamento (Thumbnail - Recom. 1200x630px)</span>
                    {effectiveThumbnail ? (
                      isAutoThumbnail ? (
                        <span className="text-[#00e676] font-barlow text-[10px] uppercase font-bold tracking-wider">
                          ✓ Automática do Evento
                        </span>
                      ) : (
                        <span className="text-blue-400 font-barlow text-[10px] uppercase font-bold tracking-wider">
                          Personalizada
                        </span>
                      )
                    ) : (
                      <span className="text-amber-500 font-barlow text-[10px] uppercase">
                        Aguardando Banner do Evento
                      </span>
                    )}
                  </label>
                  <div className="flex gap-4 items-start">
                    <div className="w-40 h-24 border border-white/10 bg-[#0a0a0a] overflow-hidden flex items-center justify-center shrink-0 rounded relative">
                      {effectiveThumbnail ? (
                        <img src={effectiveThumbnail} alt="Social Share Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-[10px] text-gray-500 text-center p-2">Sem imagem (defina o banner acima)</div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap gap-2 items-center">
                        <label className="bg-[#111] hover:bg-white/5 border border-white/20 text-white font-oswald text-xs uppercase px-4 py-2 rounded cursor-pointer transition-colors inline-flex items-center gap-2">
                          {uploadingSocialImage ? (
                            <>
                              <span className="animate-spin text-sm">↻</span>
                              <span>Enviando...</span>
                            </>
                          ) : (
                            <>
                              <UploadSimple size={16} />
                              <span>Trocar Thumbnail</span>
                            </>
                          )}
                          <input
                            type="file"
                            className="hidden"
                            accept="image/*"
                            onChange={handleSocialShareImageUpload}
                            disabled={uploadingSocialImage}
                          />
                        </label>
                        {formData.imageUrl && formData.socialShareImage && formData.socialShareImage !== formData.imageUrl && (
                          <button
                            type="button"
                            onClick={() => setFormData((prev: any) => ({ ...prev, socialShareImage: prev.imageUrl }))}
                            className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 font-oswald text-xs uppercase px-3 py-2 rounded transition-colors"
                          >
                            Restaurar Imagem do Evento
                          </button>
                        )}
                      </div>
                      {formData.socialShareImage && (
                        <button
                          type="button"
                          onClick={() => setFormData((prev: any) => ({ ...prev, socialShareImage: "" }))}
                          className="text-red-500 hover:text-red-400 font-barlow text-[10px] uppercase text-left"
                        >
                          Limpar Thumbnail
                        </button>
                      )}
                      <p className="text-[10px] text-gray-500">
                        {isAutoThumbnail 
                          ? "Usando automaticamente o Banner Oficial do Evento. Se desejar, faça upload de uma arte exclusiva para redes sociais."
                          : "Formatos aceitos: JPG, PNG, WebP. Proporção recomendada: 1200 x 630 pixels."}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
                      Título de Compartilhamento (WhatsApp / Redes)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const dayMap: Record<string, string> = {'0':'DOMINGO','1':'SEGUNDA','2':'TERÇA','3':'QUARTA','4':'QUINTA','5':'SEXTA','6':'SÁBADO'};
                        const dowStr = dayMap[formData.dayOfWeek || '3'] || 'QUARTA';
                        const timeStr = `${formData.startTime || '18:00'} às ${formData.endTime || '02:00'}`.replace(/:00/g, 'h');
                        const emojiStr = formData.emoji ? `${formData.emoji} ` : '';
                        const titleStr = (formData.title || '').toUpperCase();
                        let dateStr = 'DD/MM';
                        if (formData.selectedDates && formData.selectedDates.length > 0) {
                          const [y, m, d] = formData.selectedDates[0].split('-');
                          dateStr = `${d}/${m}`;
                        }
                        const tagStr = formData.dateTags?.[formData.selectedDates?.[0]] ? `, ${formData.dateTags[formData.selectedDates[0]].toUpperCase()}` : '';
                        const generated = `${dowStr} | ${dateStr} | ${timeStr} | ${emojiStr}${titleStr}${tagStr}`.toUpperCase();
                        setFormData((prev: any) => ({ ...prev, socialShareTitle: generated }));
                      }}
                      className="text-[#3b4cff] hover:text-white font-oswald text-xs uppercase underline tracking-wider cursor-pointer"
                    >
                      REGERAR TÍTULO AUTOMÁTICO
                    </button>
                  </div>
                  <input
                    name="socialShareTitle"
                    value={formData.socialShareTitle || ""}
                    onChange={handleChange}
                    placeholder={formData.title || ""}
                    className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white outline-none focus:border-white text-sm uppercase font-barlow font-bold"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
                      Descrição de Compartilhamento (WhatsApp / Redes)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const parts: string[] = [];
                        if (formData.description) parts.push(formData.description.trim());
                        if (formData.highlight && !formData.description?.includes(formData.highlight)) {
                          parts.push(`Destaque da noite: ${formData.highlight.trim()}`);
                        }
                        if (formData.hashtags || formData.tags) {
                          const raw = Array.isArray(formData.hashtags || formData.tags)
                            ? (formData.hashtags || formData.tags).join(' ')
                            : String(formData.hashtags || formData.tags || '');
                          const tagsStr = raw.replace(/,/g, ' ').split(' ').filter(Boolean).map((t: string) => t.startsWith('#') ? t : `#${t}`).join(' ');
                          if (tagsStr) parts.push(tagsStr);
                        }
                        const combined = parts.join('\n\n') || formData.description || "";
                        setFormData((prev: any) => ({ ...prev, socialShareDesc: combined }));
                      }}
                      className="text-[#d10a0a] hover:text-white font-oswald text-xs uppercase underline tracking-wider cursor-pointer"
                    >
                      COMPOR DESCRIÇÃO COMPLETA (TEXTO + DESTAQUE + HASHTAGS)
                    </button>
                  </div>
                  <textarea
                    name="socialShareDesc"
                    value={formData.socialShareDesc || ""}
                    onChange={handleChange}
                    placeholder={formData.description || ""}
                    className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white h-24 outline-none focus:border-white resize-y text-sm leading-relaxed font-barlow"
                  />
                </div>
              </div>
            </>
          );
        })()}
      </div>

        </form>
      </div>

      {renderCalendarModal()}
      </div>
      )}
    </div>
  );
}

export default AdminAgendaConfig;

function getDayName(val: string) {
  const map: any = {'0':'Domingo','1':'Segunda','2':'Terça','3':'Quarta','4':'Quinta','5':'Sexta','6':'Sábado'};
  return map[val] || '';
}
