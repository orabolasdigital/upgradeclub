import React, { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, query } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { AdminHeader } from './ui/AdminHeader';
import { Tabs } from '../ui/Tabs';
import { adminSave, adminDelete } from '../../utils/adminApi';
import {
  Interativo,
  InterativoPosicao,
  EventInterativoLink,
  UpcomingEventOccurrence,
  MAX_INTERATIVOS_PER_EVENT,
  isInterativoPublished,
  getNextEventOccurrences,
  getInterativoSocialDisplay,
  getInterativoPhotoUrl,
  parseFetichesHashtags,
  makeEventInterativoDocId,
} from '../../utils/interativos';
import { resolveEventsWithOfficialFallback } from '../../data/officialSchedule';
import { BRAND_LOGOS } from '../../data/assets';
import {
  Plus,
  Trash,
  PencilSimple,
  UsersThree,
  CalendarCheck,
  MagnifyingGlass,
  Check,
  CheckCircle,
  Clock,
  X,
  UploadSimple,
  WhatsappLogo,
  EnvelopeSimple,
  TwitterLogo,
  InstagramLogo,
  Sparkle,
  WarningCircle,
} from '@phosphor-icons/react';

const EMPTY_FORM: Omit<Interativo, 'id'> = {
  nome: '',
  apelido: '',
  fotoUrl: '',
  whatsapp: '',
  email: '',
  twitter: '',
  instagram: '',
  miniBio: '',
  altura: '',
  peso: '',
  posicao: 'Versátil',
  fetichesHashtags: '',
  ativo: true,
};

export function AdminInterativosConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'Casting' | 'Vincular Eventos'>('Casting');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [interativos, setInterativos] = useState<Interativo[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [linksMap, setLinksMap] = useState<Record<string, EventInterativoLink>>({});

  // Casting form / drawer state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Omit<Interativo, 'id'>>(EMPTY_FORM);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendentes' | 'publicados'>('todos');
  const [approvingId, setApprovingId] = useState<string | null>(null);

  // Event linking modal/selector state
  const [linkingOccurrence, setLinkingOccurrence] = useState<UpcomingEventOccurrence | null>(null);
  const [selectedIdsForEvent, setSelectedIdsForEvent] = useState<string[]>([]);
  const [pickerSearch, setPickerSearch] = useState('');
  const [savingLinkKey, setSavingLinkKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearKey, setConfirmClearKey] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => {
      setFeedbackMsg((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [intSnap, evSnap, linkSnap] = await Promise.all([
        getDocs(query(collection(db, 'interativos'))).catch(() => null),
        getDocs(query(collection(db, 'events'))).catch(() => null),
        getDocs(query(collection(db, 'event_interativos'))).catch(() => null),
      ]);

      const loadedInterativos: Interativo[] = intSnap
        ? intSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as any) } as Interativo))
            .filter((item) => item.id !== '_init')
            .sort((a, b) => (a.apelido || a.nome || '').localeCompare(b.apelido || b.nome || '', 'pt-BR'))
        : [];

      const rawLoadedEvents = evSnap
        ? evSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))
        : [];
      const loadedEvents = resolveEventsWithOfficialFallback(rawLoadedEvents);

      const loadedLinks: Record<string, EventInterativoLink> = {};
      if (linkSnap) {
        linkSnap.docs.forEach((d) => {
          if (d.id === '_init') return;
          const data = d.data() as any;
          loadedLinks[d.id] = {
            id: d.id,
            eventId: data.eventId || '',
            date: data.date || '',
            eventTitle: data.eventTitle || '',
            interativoIds: Array.isArray(data.interativoIds) ? data.interativoIds : [],
            updatedAt: data.updatedAt,
          };
        });
      }

      setInterativos(loadedInterativos);
      setEvents(loadedEvents);
      setLinksMap(loadedLinks);
    } catch (err) {
      console.error('Erro ao carregar dados do módulo Interativos:', err);
      showFeedback('error', 'Erro ao carregar dados do banco.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const interativosById = useMemo(() => {
    return interativos.reduce((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, {} as Record<string, Interativo>);
  }, [interativos]);

  const upcomingOccurrences = useMemo(() => {
    return getNextEventOccurrences(events, 15, 90);
  }, [events]);

  const pendingCount = useMemo(
    () => interativos.filter((item) => item.status === 'pendente').length,
    [interativos]
  );

  const publishedCount = useMemo(
    () => interativos.filter((item) => isInterativoPublished(item)).length,
    [interativos]
  );

  const filteredInterativos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = interativos.filter((item) => {
      if (statusFilter === 'pendentes' && item.status !== 'pendente') return false;
      if (statusFilter === 'publicados' && !isInterativoPublished(item)) return false;
      if (!q) return true;
      const hay = [
        item.nome,
        item.apelido,
        item.twitter,
        item.instagram,
        item.whatsapp,
        item.email,
        item.posicao,
        item.fetichesHashtags,
        item.miniBio,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
    // Coloca inscrições pendentes no topo para facilitar a avaliação
    return [...list].sort((a, b) => {
      const aPend = a.status === 'pendente' ? 0 : 1;
      const bPend = b.status === 'pendente' ? 0 : 1;
      if (aPend !== bPend) return aPend - bPend;
      return (a.apelido || a.nome || '').localeCompare(b.apelido || b.nome || '', 'pt-BR');
    });
  }, [interativos, searchTerm, statusFilter]);

  const filteredPickerInterativos = useMemo(() => {
    const activeCasting = interativos.filter((i) => isInterativoPublished(i));
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return activeCasting;
    return activeCasting.filter((item) => {
      const hay = [item.nome, item.apelido, item.twitter, item.instagram, item.fetichesHashtags, item.posicao]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [interativos, pickerSearch]);

  const handleOpenNew = () => {
    setEditingId(null);
    setFormData({ ...EMPTY_FORM });
    setShowForm(true);
  };

  const handleOpenEdit = (person: Interativo) => {
    setEditingId(person.id);
    setFormData({
      nome: person.nome || '',
      apelido: person.apelido || '',
      fotoUrl: person.fotoUrl || '',
      whatsapp: person.whatsapp || '',
      email: person.email || '',
      twitter: person.twitter || '',
      instagram: person.instagram || '',
      miniBio: person.miniBio || '',
      altura: person.altura || '',
      peso: person.peso || '',
      posicao: (person.posicao as InterativoPosicao) || 'Versátil',
      fetichesHashtags: person.fetichesHashtags || '',
      ativo: person.ativo !== false,
    });
    setShowForm(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const ext = file.name.split('.').pop() || 'webp';
      const fileRef = storageRef(storage, `interativos/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`);
      await uploadBytes(fileRef, file);
      const url = await getDownloadURL(fileRef);
      setFormData((prev) => ({ ...prev, fotoUrl: url }));
      showFeedback('success', 'Foto enviada com sucesso!');
    } catch (err) {
      console.error('Erro ao enviar foto:', err);
      showFeedback('error', 'Não foi possível subir o arquivo. Você pode colar o link direto da foto.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSavePerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome.trim() && !formData.apelido.trim()) {
      showFeedback('error', 'Informe pelo menos o Nome ou Apelido do interativo.');
      return;
    }

    setSaving(true);
    try {
      const docId = editingId || `int_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const isNowActive = formData.ativo !== false;
      const payload = {
        ...formData,
        nome: formData.nome.trim(),
        apelido: (formData.apelido || formData.nome).trim(),
        fotoUrl: formData.fotoUrl.trim(),
        whatsapp: (formData.whatsapp || '').trim(),
        email: (formData.email || '').trim(),
        twitter: (formData.twitter || '').trim(),
        instagram: (formData.instagram || '').trim(),
        miniBio: (formData.miniBio || '').trim(),
        altura: (formData.altura || '').trim(),
        peso: (formData.peso || '').trim(),
        posicao: formData.posicao || '',
        fetichesHashtags: (formData.fetichesHashtags || '').trim(),
        ativo: isNowActive,
        status: isNowActive ? 'aprovado' : (formData.status || 'aprovado'),
        ...(editingId ? {} : { createdAt: Date.now(), origem: 'admin' }),
      };

      const res = await adminSave('interativos', docId, payload);
      if (!res.success) {
        throw new Error(res.error || 'Falha ao salvar');
      }

      await fetchAllData();
      setShowForm(false);
      setEditingId(null);
      showFeedback('success', editingId ? 'Cadastro atualizado com sucesso!' : 'Interativo cadastrado no casting!');
    } catch (err: any) {
      console.error('Erro ao salvar interativo:', err);
      showFeedback('error', err?.message || 'Erro ao salvar cadastro.');
    } finally {
      setSaving(false);
    }
  };

  const handleApprovePerson = async (person: Interativo) => {
    setApprovingId(person.id);
    try {
      const res = await adminSave('interativos', person.id, {
        ...person,
        ativo: true,
        status: 'aprovado',
      });
      if (!res.success) {
        throw new Error(res.error || 'Erro ao aprovar cadastro.');
      }
      await fetchAllData();
      showFeedback('success', `${person.apelido || person.nome} aprovado e publicado na página Interativos!`);
    } catch (err: any) {
      console.error('Erro ao aprovar interativo:', err);
      showFeedback('error', err?.message || 'Erro ao aprovar inscrição.');
    } finally {
      setApprovingId(null);
    }
  };

  const handleDeletePerson = async (person: Interativo) => {
    setConfirmDeleteId(null);
    try {
      const res = await adminDelete('interativos', person.id);
      if (!res.success) throw new Error(res.error || 'Erro ao excluir');

      // Also clean up any event_interativos referencing this person
      const affectedLinks = Object.values(linksMap).filter((l) => l.interativoIds.includes(person.id));
      for (const link of affectedLinks) {
        const nextIds = link.interativoIds.filter((id) => id !== person.id);
        await adminSave('event_interativos', link.id, {
          ...link,
          interativoIds: nextIds,
        });
      }

      await fetchAllData();
      showFeedback('success', 'Interativo removido do casting.');
    } catch (err: any) {
      console.error('Erro ao excluir interativo:', err);
      showFeedback('error', err?.message || 'Erro ao excluir.');
    }
  };

  const handleOpenEventLinker = (occ: UpcomingEventOccurrence) => {
    const existing = linksMap[occ.key];
    setLinkingOccurrence(occ);
    setSelectedIdsForEvent(existing ? existing.interativoIds.filter((id) => Boolean(interativosById[id])) : []);
    setPickerSearch('');
  };

  const toggleInterativoSelection = (personId: string) => {
    setSelectedIdsForEvent((prev) => {
      if (prev.includes(personId)) {
        return prev.filter((id) => id !== personId);
      }
      if (prev.length >= MAX_INTERATIVOS_PER_EVENT) {
        showFeedback('error', `Máximo de ${MAX_INTERATIVOS_PER_EVENT} interativos por evento.`);
        return prev;
      }
      return [...prev, personId];
    });
  };

  const handleSaveEventLink = async () => {
    if (!linkingOccurrence) return;
    setSavingLinkKey(linkingOccurrence.key);
    try {
      const docId = makeEventInterativoDocId(linkingOccurrence.eventId, linkingOccurrence.date);
      const payload = {
        eventId: linkingOccurrence.eventId,
        date: linkingOccurrence.date,
        eventTitle: linkingOccurrence.title,
        interativoIds: selectedIdsForEvent.slice(0, MAX_INTERATIVOS_PER_EVENT),
      };

      const res = await adminSave('event_interativos', docId, payload);
      if (!res.success) throw new Error(res.error || 'Falha ao salvar vinculação');

      setLinksMap((prev) => ({
        ...prev,
        [docId]: {
          id: docId,
          ...payload,
          updatedAt: new Date().toISOString(),
        },
      }));
      setLinkingOccurrence(null);
      showFeedback('success', `Interativos vinculados ao evento ${linkingOccurrence.title} (${linkingOccurrence.formattedDate})!`);
    } catch (err: any) {
      console.error('Erro ao vincular interativos:', err);
      showFeedback('error', err?.message || 'Erro ao salvar vinculação.');
    } finally {
      setSavingLinkKey(null);
    }
  };

  const handleClearEventLink = async (occ: UpcomingEventOccurrence) => {
    setConfirmClearKey(null);
    setSavingLinkKey(occ.key);
    try {
      const docId = makeEventInterativoDocId(occ.eventId, occ.date);
      const res = await adminSave('event_interativos', docId, {
        eventId: occ.eventId,
        date: occ.date,
        eventTitle: occ.title,
        interativoIds: [],
      });
      if (!res.success) throw new Error(res.error || 'Falha ao limpar');
      setLinksMap((prev) => ({
        ...prev,
        [docId]: {
          id: docId,
          eventId: occ.eventId,
          date: occ.date,
          eventTitle: occ.title,
          interativoIds: [],
          updatedAt: new Date().toISOString(),
        },
      }));
      showFeedback('success', 'Vinculações limpas para este evento.');
    } catch (err: any) {
      showFeedback('error', err?.message || 'Erro ao limpar vinculação.');
    } finally {
      setSavingLinkKey(null);
    }
  };

  const parsedFormHashtags = parseFetichesHashtags(formData.fetichesHashtags);

  return (
    <div className="bg-[#050505] min-h-screen text-white pb-20">
      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-6">
        <AdminHeader title="Interativos & Casting" onBack={onBack}>
          {activeTab === 'Casting' && (
            <button
              type="button"
              onClick={handleOpenNew}
              className="flex items-center gap-2 bg-[#d10a0a] text-white hover:bg-[#b00808] px-5 py-2.5 font-oswald font-bold uppercase tracking-widest text-sm transition-colors"
            >
              <Plus size={18} weight="bold" /> Novo Interativo
            </button>
          )}
        </AdminHeader>
        {feedbackMsg && (
          <div
            className={`mb-6 px-4 py-3 border font-oswald text-xs uppercase tracking-widest flex items-center justify-between ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                : 'bg-red-500/10 border-red-500/40 text-red-400'
            }`}
          >
            <span className="flex items-center gap-2">
              {feedbackMsg.type === 'success' ? <Check size={16} weight="bold" /> : <WarningCircle size={16} weight="bold" />}
              {feedbackMsg.text}
            </span>
            <button onClick={() => setFeedbackMsg(null)} className="opacity-70 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="mb-8">
          <Tabs
            tabs={[
              {
                id: 'Casting',
                label: `CASTING (${interativos.length})`,
                icon: <UsersThree size={16} />,
              },
              {
                id: 'Vincular Eventos',
                label: `PRÓXIMOS 15 EVENTOS (${upcomingOccurrences.length})`,
                icon: <CalendarCheck size={16} />,
              },
            ]}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab as 'Casting' | 'Vincular Eventos')}
          />
        </div>

        {loading ? (
          <div className="py-20 text-center font-oswald uppercase tracking-widest text-[#d10a0a] animate-pulse">
            Carregando casting e agenda de eventos...
          </div>
        ) : activeTab === 'Casting' ? (
          /* ==========================================
             ABA 1: CADASTRO DE CASTING (INTERATIVOS)
             ========================================== */
          <div className="space-y-6">
            {pendingCount > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/40 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-amber-200">
                  <Clock size={22} weight="fill" className="text-amber-400 shrink-0" />
                  <div>
                    <strong className="font-oswald text-xs sm:text-sm uppercase tracking-widest text-amber-300 block">
                      {pendingCount} {pendingCount === 1 ? 'nova inscrição aguardando' : 'novas inscrições aguardando'} avaliação interna
                    </strong>
                    <span className="font-barlow text-xs text-amber-100/80">
                      Revise os dados, edite se necessário e clique em &ldquo;Aprovar e Publicar&rdquo; para exibir na página pública /interativos.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusFilter(statusFilter === 'pendentes' ? 'todos' : 'pendentes')}
                  className="px-4 py-2 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-xs shrink-0 transition-colors"
                >
                  {statusFilter === 'pendentes' ? 'Ver Todos' : `Ver Pendentes (${pendingCount})`}
                </button>
              </div>
            )}

            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 bg-[#0A0A0A] border border-white/10 p-4">
              <div className="relative flex-1">
                <MagnifyingGlass
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por nome, apelido, @twitter, @instagram ou #fetiche..."
                  className="w-full bg-[#111] border border-white/10 pl-10 pr-4 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#d10a0a]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStatusFilter('todos')}
                  className={`px-3 py-2 font-oswald text-[11px] uppercase tracking-widest border transition-colors ${
                    statusFilter === 'todos'
                      ? 'bg-white text-black border-white font-bold'
                      : 'bg-[#111] text-gray-300 border-white/15 hover:border-white/40'
                  }`}
                >
                  Todos ({interativos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('pendentes')}
                  className={`px-3 py-2 font-oswald text-[11px] uppercase tracking-widest border transition-colors ${
                    statusFilter === 'pendentes'
                      ? 'bg-[#d10a0a] text-white border-[#d10a0a] font-bold'
                      : 'bg-[#111] text-amber-300 border-amber-500/40 hover:border-amber-400'
                  }`}
                >
                  Pendentes ({pendingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('publicados')}
                  className={`px-3 py-2 font-oswald text-[11px] uppercase tracking-widest border transition-colors ${
                    statusFilter === 'publicados'
                      ? 'bg-emerald-500 text-black border-emerald-500 font-bold'
                      : 'bg-[#111] text-emerald-300 border-emerald-500/40 hover:border-emerald-400'
                  }`}
                >
                  Publicados ({publishedCount})
                </button>
              </div>

              <button
                type="button"
                onClick={handleOpenNew}
                className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-xs px-5 py-3 flex items-center justify-center gap-2 transition-colors shrink-0"
              >
                <Plus size={16} weight="bold" /> Cadastrar Interativo
              </button>
            </div>

            {filteredInterativos.length === 0 ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-12 text-center">
                <UsersThree size={48} className="text-[#d10a0a]/60 mx-auto mb-4" />
                <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-2">
                  {searchTerm ? 'Nenhum interativo encontrado' : 'Nenhum interativo cadastrado no casting'}
                </h3>
                <p className="font-barlow text-gray-400 text-sm max-w-md mx-auto mb-6">
                  Cadastre as pessoas do seu casting com foto, apelido, redes sociais, mini bio e hashtags de fetiches para vincular facilmente aos próximos eventos.
                </p>
                {!searchTerm && (
                  <button
                    type="button"
                    onClick={handleOpenNew}
                    className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-xs px-6 py-3 inline-flex items-center gap-2 transition-colors"
                  >
                    <Plus size={16} weight="bold" /> Cadastrar Primeiro Interativo
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredInterativos.map((person) => {
                  const social = getInterativoSocialDisplay(person);
                  const tags = parseFetichesHashtags(person.fetichesHashtags);
                  const isPending = person.status === 'pendente';
                  return (
                    <div
                      key={person.id}
                      className={`bg-[#0A0A0A] border transition-colors flex flex-col overflow-hidden ${
                        isPending
                          ? 'border-amber-500/60'
                          : person.ativo === false
                          ? 'border-white/5 opacity-60'
                          : 'border-white/10 hover:border-[#d10a0a]/50'
                      }`}
                    >
                      {isPending && (
                        <div className="bg-amber-500/20 border-b border-amber-500/40 px-4 py-1.5 flex items-center justify-between gap-2">
                          <span className="font-oswald text-[10px] font-bold uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                            <Clock size={12} weight="fill" /> Inscrição do Site • Aguardando Avaliação
                          </span>
                        </div>
                      )}
                      <div className="flex gap-4 p-4">
                        <div className="w-24 h-28 shrink-0 bg-[#111] border border-white/10 overflow-hidden relative">
                          <img
                            src={getInterativoPhotoUrl(person)}
                            alt={person.apelido || person.nome}
                            onError={(e) => {
                              e.currentTarget.src = BRAND_LOGOS.squareColor;
                            }}
                            className="w-full h-full object-cover object-top"
                          />
                          {isPending ? (
                            <span className="absolute bottom-0 inset-x-0 bg-amber-500 text-black text-[9px] font-oswald font-bold uppercase text-center py-0.5 tracking-widest">
                              PENDENTE
                            </span>
                          ) : person.ativo === false ? (
                            <span className="absolute bottom-0 inset-x-0 bg-black/80 text-red-400 text-[9px] font-oswald uppercase text-center py-0.5 tracking-widest">
                              INATIVO
                            </span>
                          ) : null}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-oswald text-lg uppercase tracking-wide text-white truncate leading-tight">
                                {person.apelido || person.nome}
                              </h4>
                              {person.nome && person.apelido && person.nome !== person.apelido && (
                                <p className="font-barlow text-xs text-gray-400 truncate">{person.nome}</p>
                              )}
                            </div>
                            {person.posicao && (
                              <span className="px-2 py-0.5 bg-[#d10a0a]/15 border border-[#d10a0a]/40 text-[#d10a0a] font-oswald text-[10px] uppercase tracking-wider shrink-0">
                                {person.posicao}
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-barlow text-gray-300">
                            {person.altura && <span>Alt: <strong className="text-white">{person.altura}</strong></span>}
                            {person.peso && <span>Peso: <strong className="text-white">{person.peso}</strong></span>}
                          </div>

                          <div className="mt-2 space-y-1 text-xs font-barlow text-gray-400">
                            {social.handle && (
                              <div className="flex items-center gap-1.5 text-[#d10a0a] font-semibold truncate">
                                {social.platform === 'twitter' ? <TwitterLogo size={14} weight="fill" /> : <InstagramLogo size={14} weight="fill" />}
                                <span className="truncate">{social.handle}</span>
                              </div>
                            )}
                            {person.whatsapp && (
                              <div className="flex items-center gap-1.5 truncate">
                                <WhatsappLogo size={13} className="text-emerald-400 shrink-0" />
                                <span className="truncate">{person.whatsapp}</span>
                              </div>
                            )}
                            {person.email && (
                              <div className="flex items-center gap-1.5 truncate">
                                <EnvelopeSimple size={13} className="text-gray-400 shrink-0" />
                                <span className="truncate">{person.email}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {(person.miniBio || tags.length > 0) && (
                        <div className="px-4 pb-4 space-y-2.5 flex-1">
                          {person.miniBio && (
                            <p className="font-barlow text-xs text-gray-400 line-clamp-2 leading-relaxed">
                              {person.miniBio}
                            </p>
                          )}
                          {tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {tags.slice(0, 6).map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2 py-0.5 bg-white/5 border border-white/10 text-[10px] font-oswald uppercase tracking-wider text-gray-300"
                                >
                                  {tag}
                                </span>
                              ))}
                              {tags.length > 6 && (
                                <span className="px-1.5 py-0.5 text-[10px] font-oswald text-gray-500">
                                  +{tags.length - 6}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="mt-auto border-t border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-end gap-2 bg-[#080808]">
                        {confirmDeleteId === person.id ? (
                          <div className="flex items-center gap-2 w-full justify-between">
                            <span className="font-oswald text-[10px] uppercase tracking-wider text-red-400">
                              Confirmar exclusão?
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 bg-white/5 hover:bg-white/15 text-gray-300 font-oswald text-[10px] uppercase tracking-widest"
                              >
                                Não
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePerson(person)}
                                className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white font-oswald text-[10px] uppercase tracking-widest"
                              >
                                Sim, excluir
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {isPending && (
                              <button
                                type="button"
                                disabled={approvingId === person.id}
                                onClick={() => handleApprovePerson(person)}
                                className="mr-auto px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-oswald font-bold text-[11px] uppercase tracking-widest flex items-center gap-1.5 transition-colors disabled:opacity-50"
                              >
                                <CheckCircle size={14} weight="bold" />
                                {approvingId === person.id ? 'Publicando...' : 'Aprovar e Publicar'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(person)}
                              className="px-3 py-1.5 bg-white/5 hover:bg-[#d10a0a] hover:text-white text-white font-oswald text-[11px] uppercase tracking-widest flex items-center gap-1.5 transition-colors"
                            >
                              <PencilSimple size={14} /> Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(person.id)}
                              className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white font-oswald text-[11px] uppercase tracking-widest flex items-center gap-1.5 transition-colors"
                            >
                              <Trash size={14} /> Excluir
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ==========================================
             ABA 2: VINCULAR AOS 15 PRÓXIMOS EVENTOS
             ========================================== */
          <div className="space-y-6">
            <div className="bg-[#0A0A0A] border border-white/10 p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a] flex items-center gap-2">
                  <Sparkle size={18} weight="fill" /> Próximos 15 Eventos da Programação
                </h2>
                <p className="font-barlow text-sm text-gray-400 mt-1">
                  Vincule até <strong className="text-white">4 interativos</strong> em cada evento. As fotos e os arrobas aparecerão automaticamente na Home (Evento do Dia e Próximos Eventos) e na ficha técnica da página Agenda.
                </p>
              </div>
              {interativos.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('Casting');
                    handleOpenNew();
                  }}
                  className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-xs px-4 py-2.5 shrink-0 transition-colors"
                >
                  + Cadastrar Casting Primeiro
                </button>
              )}
            </div>

            {upcomingOccurrences.length === 0 ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-12 text-center">
                <CalendarCheck size={48} className="text-gray-600 mx-auto mb-4" />
                <h3 className="font-oswald text-lg uppercase tracking-widest text-white mb-2">
                  Nenhum evento futuro encontrado
                </h3>
                <p className="font-barlow text-sm text-gray-400">
                  Cadastre os eventos na aba <strong>Eventos</strong> do painel de controle para vinculá-los aos interativos aqui.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {upcomingOccurrences.map((occ, idx) => {
                  const link = linksMap[occ.key];
                  const linkedPeople = (link?.interativoIds || [])
                    .map((id) => interativosById[id])
                    .filter((p): p is Interativo => Boolean(p));

                  return (
                    <div
                      key={occ.key}
                      className="bg-[#0A0A0A] border border-white/10 hover:border-[#d10a0a]/50 transition-all flex flex-col overflow-hidden"
                    >
                      {/* Preview Visual do Evento com Sobreposição dos Interativos */}
                      <div className="relative h-40 bg-black overflow-hidden">
                        <img
                          src={occ.imageUrl}
                          alt={occ.title}
                          onError={(e) => {
                            e.currentTarget.src = BRAND_LOGOS.squareColor;
                          }}
                          className="w-full h-full object-cover opacity-75"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background: `linear-gradient(to bottom, ${occ.color}25 0%, rgba(5,5,5,0.92) 100%)`,
                          }}
                        />

                        {/* Data e Posição */}
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                          <span
                            className="px-2.5 py-1 font-oswald text-[11px] font-bold uppercase tracking-widest bg-black/85 border"
                            style={{ borderColor: occ.color, color: '#fff' }}
                          >
                            #{idx + 1} • {occ.formattedDate} • {occ.dayLabel.split('-')[0]}
                          </span>
                          <span
                            className={`px-2 py-1 font-oswald text-[10px] font-bold uppercase tracking-widest ${
                              linkedPeople.length > 0
                                ? 'bg-[#d10a0a] text-white'
                                : 'bg-black/80 text-gray-400 border border-white/10'
                            }`}
                          >
                            {linkedPeople.length}/{MAX_INTERATIVOS_PER_EVENT}
                          </span>
                        </div>

                        {/* Preview sobreposto das fotos selecionadas */}
                        {linkedPeople.length > 0 && (
                          <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-center gap-2 z-10">
                            {linkedPeople.map((p) => (
                              <div
                                key={p.id}
                                className="flex flex-col items-center"
                                title={p.apelido || p.nome}
                              >
                                <div
                                  className="w-12 h-14 overflow-hidden border-2 bg-black shadow-xl"
                                  style={{ borderColor: occ.color }}
                                >
                                  <img
                                    src={getInterativoPhotoUrl(p)}
                                    alt={p.apelido || p.nome}
                                    className="w-full h-full object-cover object-top"
                                  />
                                </div>
                                <span className="mt-1 px-1.5 py-0.5 bg-black/85 font-oswald text-[9px] uppercase tracking-wider text-white max-w-[68px] truncate">
                                  {p.apelido || p.nome}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Dados do evento e interativos */}
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="mb-3">
                          <h3
                            className="font-alfa text-lg uppercase tracking-tight leading-tight"
                            style={{ color: occ.color }}
                          >
                            {occ.emoji ? `${occ.emoji} ` : ''}
                            {occ.title}
                          </h3>
                          <p className="font-oswald text-[11px] uppercase tracking-widest text-gray-400 mt-1">
                            {occ.dayLabel} • {occ.time}
                          </p>
                        </div>

                        {linkedPeople.length > 0 ? (
                          <div className="space-y-1.5 mb-4">
                            {linkedPeople.map((p) => {
                              const social = getInterativoSocialDisplay(p);
                              return (
                                <div
                                  key={p.id}
                                  className="flex items-center justify-between gap-2 bg-[#111] border border-white/5 px-2.5 py-1.5 text-xs"
                                >
                                  <span className="font-oswald uppercase tracking-wider text-white truncate">
                                    {p.apelido || p.nome}
                                  </span>
                                  <span className="font-barlow text-[#d10a0a] truncate">
                                    {social.handle || 'Sem @'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="mb-4 py-3 px-3 bg-[#111]/60 border border-dashed border-white/10 text-center font-barlow text-xs text-gray-500">
                            Nenhum interativo vinculado nesta data
                          </div>
                        )}

                        <div className="mt-auto flex items-center gap-2 pt-2">
                          {confirmClearKey === occ.key ? (
                            <div className="flex items-center justify-between gap-2 w-full bg-red-500/10 border border-red-500/30 px-3 py-1.5">
                              <span className="font-oswald text-[10px] uppercase tracking-wider text-red-300">
                                Limpar vínculos?
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setConfirmClearKey(null)}
                                  className="px-2 py-1 bg-white/10 text-white font-oswald text-[10px] uppercase"
                                >
                                  Não
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleClearEventLink(occ)}
                                  className="px-2 py-1 bg-red-600 text-white font-oswald text-[10px] uppercase"
                                >
                                  Limpar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEventLinker(occ)}
                                disabled={savingLinkKey === occ.key}
                                className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-xs py-2.5 px-3 transition-colors"
                              >
                                {linkedPeople.length > 0 ? 'Alterar Interativos' : 'Vincular Interativos'}
                              </button>
                              {linkedPeople.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmClearKey(occ.key)}
                                  disabled={savingLinkKey === occ.key}
                                  title="Limpar vinculados"
                                  className="px-3 py-2.5 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white transition-colors"
                                >
                                  <Trash size={15} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ============================================================
          MODAL: CADASTRAR / EDITAR INTERATIVO
          ============================================================ */}
      {showForm && (
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0A0A0A] border border-[#d10a0a]/50 w-full max-w-3xl my-8 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#080808]">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a]">
                {editingId ? 'Editar Interativo' : 'Novo Interativo no Casting'}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-gray-400 hover:text-white p-1"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSavePerson} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {/* Foto + Preview */}
              <div className="flex flex-col sm:flex-row gap-5 items-start bg-[#111] border border-white/10 p-4">
                <div className="w-28 h-32 bg-black border border-white/15 overflow-hidden shrink-0 flex items-center justify-center">
                  {formData.fotoUrl ? (
                    <img
                      src={formData.fotoUrl}
                      alt="Preview"
                      onError={(e) => {
                        e.currentTarget.src = BRAND_LOGOS.squareColor;
                      }}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 text-center px-2">
                      Sem Foto
                    </span>
                  )}
                </div>
                <div className="flex-1 w-full space-y-3">
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      Link da Foto *
                    </label>
                    <input
                      type="text"
                      value={formData.fotoUrl}
                      onChange={(e) => setFormData({ ...formData, fotoUrl: e.target.value })}
                      placeholder="https://... (cole o link da foto do interativo)"
                      className="w-full bg-[#080808] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-oswald uppercase tracking-widest cursor-pointer transition-colors">
                      <UploadSimple size={14} />
                      {uploadingPhoto ? 'Enviando...' : 'Ou subir imagem'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingPhoto}
                        onChange={handlePhotoUpload}
                      />
                    </label>
                    <span className="text-[11px] font-barlow text-gray-500">
                      Prefira foto vertical / retrato (foco no rosto/corpo).
                    </span>
                  </div>
                </div>
              </div>

              {/* Nome & Apelido */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    placeholder="Ex: Lucas Silva"
                    className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                  />
                </div>
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    Apelido (Exibido no site) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.apelido}
                    onChange={(e) => setFormData({ ...formData, apelido: e.target.value })}
                    placeholder="Ex: Lobo SP"
                    className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                  />
                </div>
              </div>

              {/* Contatos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    WhatsApp
                  </label>
                  <input
                    type="text"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    placeholder="(11) 99999-9999"
                    className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                  />
                </div>
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="contato@exemplo.com"
                    className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                  />
                </div>
              </div>

              {/* Redes Sociais */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    Link ou @ do Twitter / X (Prioridade no site)
                  </label>
                  <input
                    type="text"
                    value={formData.twitter}
                    onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                    placeholder="https://x.com/usuario ou @usuario"
                    className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                  />
                </div>
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    Link ou @ do Instagram (Usado se não tiver Twitter)
                  </label>
                  <input
                    type="text"
                    value={formData.instagram}
                    onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                    placeholder="https://instagram.com/usuario ou @usuario"
                    className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                  />
                </div>
              </div>

              {/* Características Físicas / Posição */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    Altura
                  </label>
                  <input
                    type="text"
                    value={formData.altura}
                    onChange={(e) => setFormData({ ...formData, altura: e.target.value })}
                    placeholder="Ex: 1,82m"
                    className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                  />
                </div>
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    Peso
                  </label>
                  <input
                    type="text"
                    value={formData.peso}
                    onChange={(e) => setFormData({ ...formData, peso: e.target.value })}
                    placeholder="Ex: 82 kg"
                    className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                  />
                </div>
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    Posição
                  </label>
                  <select
                    value={formData.posicao}
                    onChange={(e) => setFormData({ ...formData, posicao: e.target.value as InterativoPosicao })}
                    className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Passivo">Passivo</option>
                    <option value="Versátil">Versátil</option>
                  </select>
                </div>
              </div>

              {/* Hashtags dos Fetiches */}
              <div>
                <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                  Hashtags dos Fetiches (separe por espaço ou vírgula)
                </label>
                <input
                  type="text"
                  value={formData.fetichesHashtags}
                  onChange={(e) => setFormData({ ...formData, fetichesHashtags: e.target.value })}
                  placeholder="#leather #piss #fisting #pig #bdsm #feet"
                  className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                />
                {parsedFormHashtags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {parsedFormHashtags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 bg-[#d10a0a]/15 border border-[#d10a0a]/40 text-[#d10a0a] font-oswald text-[11px] uppercase tracking-wider"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Mini Bio */}
              <div>
                <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                  Mini Bio
                </label>
                <textarea
                  rows={3}
                  value={formData.miniBio}
                  onChange={(e) => setFormData({ ...formData, miniBio: e.target.value })}
                  placeholder="Breve descrição sobre o interativo, estilo na pista e o que gosta de fazer nas noites..."
                  className="w-full bg-[#111] border border-white/15 px-3 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#d10a0a]"
                />
              </div>

              {/* Status Ativo */}
              <div className="flex items-center justify-between bg-[#111] border border-white/10 px-4 py-3">
                <div>
                  <span className="font-oswald text-xs uppercase tracking-widest text-white block">
                    Ativo no Casting
                  </span>
                  <span className="font-barlow text-xs text-gray-400">
                    Desative caso queira manter no histórico sem exibir no site ou na seleção de eventos.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={formData.ativo !== false}
                    onChange={(e) => setFormData({ ...formData, ativo: e.target.checked })}
                  />
                  <div className="w-11 h-6 bg-gray-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#d10a0a]" />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 font-oswald uppercase tracking-widest text-xs transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-xs transition-colors disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : editingId ? 'Salvar Alterações' : 'Cadastrar Interativo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: VINCULAR ATÉ 4 INTERATIVOS AO EVENTO SELECIONADO
          ============================================================ */}
      {linkingOccurrence && (
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0A0A0A] border border-[#d10a0a]/60 w-full max-w-4xl my-6 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#080808]">
              <div>
                <span className="font-oswald text-[11px] uppercase tracking-widest text-[#d10a0a] block">
                  {linkingOccurrence.formattedDate} • {linkingOccurrence.dayLabel}
                </span>
                <h3 className="font-alfa text-xl uppercase tracking-tight text-white">
                  {linkingOccurrence.emoji ? `${linkingOccurrence.emoji} ` : ''}
                  {linkingOccurrence.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLinkingOccurrence(null)}
                className="text-gray-400 hover:text-white p-1"
              >
                <X size={22} />
              </button>
            </div>

            {/* Resumo dos selecionados (até 4) */}
            <div className="px-6 py-4 bg-[#0d0d0d] border-b border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-300">
                  Interativos Selecionados ({selectedIdsForEvent.length}/{MAX_INTERATIVOS_PER_EVENT})
                </span>
                {selectedIdsForEvent.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIdsForEvent([])}
                    className="font-oswald text-[11px] uppercase tracking-widest text-red-400 hover:text-red-300"
                  >
                    Limpar Seleção
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const id = selectedIdsForEvent[slotIdx];
                  const person = id ? interativosById[id] : null;
                  if (!person) {
                    return (
                      <div
                        key={slotIdx}
                        className="h-16 border border-dashed border-white/15 bg-black/40 flex items-center justify-center font-oswald text-[10px] uppercase tracking-widest text-gray-600"
                      >
                        Vaga {slotIdx + 1}
                      </div>
                    );
                  }
                  const social = getInterativoSocialDisplay(person);
                  return (
                    <div
                      key={person.id}
                      className="h-16 border border-[#d10a0a] bg-[#141414] p-2 flex items-center gap-2.5 relative"
                    >
                      <img
                        src={getInterativoPhotoUrl(person)}
                        alt={person.apelido || person.nome}
                        className="w-10 h-12 object-cover object-top border border-white/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-oswald text-xs uppercase text-white truncate">
                          {person.apelido || person.nome}
                        </div>
                        <div className="font-barlow text-[11px] text-[#d10a0a] truncate">
                          {social.handle || 'Sem @'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleInterativoSelection(person.id)}
                        className="text-gray-400 hover:text-red-400 p-0.5 shrink-0"
                        title="Remover"
                      >
                        <X size={14} weight="bold" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Busca + Lista do Casting */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              <div className="relative">
                <MagnifyingGlass size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Filtrar casting por apelido, nome, @twitter, posição ou #fetiche..."
                  className="w-full bg-[#111] border border-white/15 pl-10 pr-4 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#d10a0a]"
                />
              </div>

              {filteredPickerInterativos.length === 0 ? (
                <div className="py-10 text-center text-gray-500 font-barlow text-sm">
                  Nenhum interativo ativo encontrado no casting.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {filteredPickerInterativos.map((person) => {
                    const isSelected = selectedIdsForEvent.includes(person.id);
                    const isLimitReached = !isSelected && selectedIdsForEvent.length >= MAX_INTERATIVOS_PER_EVENT;
                    const social = getInterativoSocialDisplay(person);
                    return (
                      <button
                        key={person.id}
                        type="button"
                        disabled={isLimitReached}
                        onClick={() => toggleInterativoSelection(person.id)}
                        className={`text-left p-3 border transition-all flex items-center gap-3 ${
                          isSelected
                            ? 'border-[#d10a0a] bg-[#d10a0a]/10 shadow-[0_0_15px_rgba(209, 10, 10,0.2)]'
                            : isLimitReached
                            ? 'border-white/5 bg-[#0c0c0c] opacity-40 cursor-not-allowed'
                            : 'border-white/10 bg-[#111] hover:border-white/30'
                        }`}
                      >
                        <div className="w-12 h-14 bg-black border border-white/10 overflow-hidden shrink-0 relative">
                          <img
                            src={getInterativoPhotoUrl(person)}
                            alt={person.apelido || person.nome}
                            className="w-full h-full object-cover object-top"
                          />
                          {isSelected && (
                            <div className="absolute inset-0 bg-[#d10a0a]/35 flex items-center justify-center">
                              <Check size={20} weight="bold" className="text-white drop-shadow" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-oswald text-sm uppercase tracking-wide text-white truncate">
                            {person.apelido || person.nome}
                          </div>
                          <div className="font-barlow text-xs text-[#d10a0a] truncate">
                            {social.handle || person.posicao || 'Casting'}
                          </div>
                          {person.fetichesHashtags && (
                            <div className="font-barlow text-[11px] text-gray-400 truncate mt-0.5">
                              {person.fetichesHashtags}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-white/10 bg-[#080808] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setLinkingOccurrence(null)}
                className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 font-oswald uppercase tracking-widest text-xs transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveEventLink}
                disabled={savingLinkKey === linkingOccurrence.key}
                className="px-6 py-2.5 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-xs transition-colors disabled:opacity-50"
              >
                {savingLinkKey === linkingOccurrence.key ? 'Salvando...' : 'Salvar Vinculação'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
