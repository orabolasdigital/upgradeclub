import React, { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SEO } from '../components/seo/SEO';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import {
  Interativo,
  InterativoPosicao,
  isInterativoPublished,
  getInterativoRoles,
  getInterativoPhotoUrl,
  getSafeExternalUrl,
  extractSocialHandle,
  parseFetichesHashtags,
} from '../utils/interativos';
import { BRAND_LOGOS } from '../data/assets';
import {
  UsersThree,
  Sparkle,
  MagnifyingGlass,
  TwitterLogo,
  InstagramLogo,
  X,
  CheckCircle,
  WarningCircle,
  UserPlus,
  Ruler,
  Scales,
  ShieldCheck,
  ArrowUpRight,
} from '@phosphor-icons/react';

type PosicaoFilter = 'Todos' | 'Ativo' | 'Passivo' | 'Versátil';
type RoleTab = 'Todos' | 'DJs' | 'Interativos';

interface ApplicationFormState {
  nome: string;
  apelido: string;
  whatsapp: string;
  email: string;
  fotoUrl: string;
  twitter: string;
  instagram: string;
  altura: string;
  peso: string;
  posicao: InterativoPosicao;
  fetichesHashtags: string;
  miniBio: string;
}

const INITIAL_FORM: ApplicationFormState = {
  nome: '',
  apelido: '',
  whatsapp: '',
  email: '',
  fotoUrl: '',
  twitter: '',
  instagram: '',
  altura: '',
  peso: '',
  posicao: 'Versátil',
  fetichesHashtags: '',
  miniBio: '',
};

export function Interativos() {
  const [interativos, setInterativos] = useState<Interativo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [posicaoFilter, setPosicaoFilter] = useState<PosicaoFilter>('Todos');
  const [roleTab, setRoleTab] = useState<RoleTab>('Todos');

  // Ficha completa modal
  const [selectedPerson, setSelectedPerson] = useState<Interativo | null>(null);

  // Inscrição modal
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [formData, setFormData] = useState<ApplicationFormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadInterativos() {
      try {
        const snap = await getDocs(query(collection(db, 'interativos')));
        if (!active) return;
        const list: Interativo[] = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) } as Interativo))
          .filter((item) => item.id !== '_init' && isInterativoPublished(item))
          .sort((a, b) =>
            (a.apelido || a.nome || '').localeCompare(b.apelido || b.nome || '', 'pt-BR')
          );
        setInterativos(list);
      } catch (err) {
        console.error('Erro ao carregar casting de interativos:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInterativos();
    return () => {
      active = false;
    };
  }, []);

  const filteredInterativos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return interativos.filter((person) => {
      const roles = getInterativoRoles(person);
      if (roleTab === 'DJs' && !roles.isDj) return false;
      if (roleTab === 'Interativos' && !roles.isInterativo) return false;
      if (posicaoFilter !== 'Todos' && (person.posicao || '') !== posicaoFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        person.apelido,
        person.nome,
        person.posicao,
        person.fetichesHashtags,
        person.miniBio,
        person.twitter,
        person.instagram,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [interativos, searchTerm, posicaoFilter, roleTab]);

  const parsedFormTags = useMemo(
    () => parseFetichesHashtags(formData.fetichesHashtags),
    [formData.fetichesHashtags]
  );

  const openApplyModal = () => {
    setSubmitError(null);
    setSubmitSuccess(false);
    setShowApplyModal(true);
  };

  const closeApplyModal = () => {
    setShowApplyModal(false);
    if (submitSuccess) {
      setFormData(INITIAL_FORM);
      setSubmitSuccess(false);
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (formData.nome.trim().length < 2) {
      setSubmitError('Informe seu nome completo.');
      return;
    }
    if (formData.apelido.trim().length < 2) {
      setSubmitError('Informe o apelido artístico que será exibido na sua ficha.');
      return;
    }
    if (formData.whatsapp.replace(/\D/g, '').length < 8) {
      setSubmitError('Informe um número de WhatsApp válido com DDD para contato interno.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/interativos/inscricao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Não foi possível enviar sua inscrição.');
      }
      setSubmitSuccess(true);
      setFormData(INITIAL_FORM);
    } catch (err: any) {
      setSubmitError(err?.message || 'Erro ao enviar inscrição. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full flex-grow flex flex-col items-center bg-black text-white">
      <SEO
        title="Interativos | Casting Oficial"
        description="Conheça as fichas oficiais dos interativos do clube e faça sua inscrição para participar do nosso casting nos eventos."
        keywords="interativos, casting, fichas interativos, upgrade boy, eventos fetichistas"
      />

      <div className="w-full max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-16 flex flex-col items-center">
        <PromoBannerRenderer page="interativos" position="top" />

        {/* BANNER PRINCIPAL DE INSCRIÇÃO (DJ + INTERATIVO) */}
        <section className="w-full mb-10 md:mb-12">
          <div className="neon-box relative overflow-hidden p-6 sm:p-8 md:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 md:gap-8 relative z-10">
              <div className="flex-1 space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-[#d10a0a] text-white font-oswald text-[11px] font-bold uppercase tracking-widest">
                  <Sparkle size={14} weight="fill" />
                  <span>Inscrições Abertas • DJ & Interativo</span>
                </div>
                <h1 className="font-alfa text-2xl sm:text-3xl md:text-4xl text-[#3b4cff] uppercase tracking-[0.04em] leading-tight">
                  QUER SER DJ OU INTERATIVO NAS NOSSAS NOITES?
                </h1>
                <p className="font-barlow text-gray-300 text-sm md:text-[15px] leading-relaxed max-w-2xl">
                  Envie seus dados, foto, estilo ou fetiches e redes sociais através da ficha de inscrição. Nosso time avalia cada perfil internamente para atuar como DJ residente/convidado, Interativo ou ambos nos eventos do clube.
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-oswald uppercase tracking-wider text-[#9eb0dc]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck size={15} className="text-[#3b4cff]" />
                    WhatsApp e e-mail mantidos em sigilo
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle size={15} className="text-[#d10a0a]" />
                    Publicação somente após aprovação da equipe
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 lg:min-w-[260px]">
                <button
                  type="button"
                  onClick={openApplyModal}
                  className="bg-[#d10a0a] hover:bg-[#1c1a8f] text-white font-oswald font-bold uppercase tracking-widest text-sm px-7 py-4 rounded-[10px] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <UserPlus size={18} weight="bold" />
                  <span>QUERO ME INSCREVER</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ABAS DE CATEGORIA (TODOS / DJS / INTERATIVOS) */}
        <section className="w-full mb-6">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {(['Todos', 'DJs', 'Interativos'] as RoleTab[]).map((tab) => {
              const isActive = roleTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setRoleTab(tab)}
                  className={`px-5 py-2.5 rounded-[10px] font-oswald text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#d10a0a] text-white'
                      : 'neon-btn-outline text-gray-200 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </section>

        {/* BARRA DE BUSCA E FILTRO DE POSIÇÃO */}
        <section className="w-full mb-8">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-lg">
              <MagnifyingGlass
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por apelido, @perfil ou #fetiche..."
                className="w-full bg-[#02040a] border border-[#3b4cff]/35 rounded-[10px] pl-10 pr-4 py-3 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['Todos', 'Ativo', 'Passivo', 'Versátil'] as PosicaoFilter[]).map((pos) => {
                const isActive = posicaoFilter === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPosicaoFilter(pos)}
                    className={`px-4 py-2.5 rounded-[10px] font-oswald text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#d10a0a] text-white'
                        : 'neon-btn-outline text-gray-200 hover:text-white'
                    }`}
                  >
                    {pos}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* GRID DE FICHAS DOS INTERATIVOS */}
        <section className="w-full">
          {loading ? (
            <div className="py-20 text-center font-oswald uppercase tracking-widest text-[#3b4cff] animate-pulse">
              Carregando fichas do casting...
            </div>
          ) : filteredInterativos.length === 0 ? (
            <div className="neon-box p-10 md:p-14 text-center">
              <UsersThree size={48} className="text-[#3b4cff] mx-auto mb-4" />
              <h3 className="font-alfa text-2xl text-[#3b4cff] uppercase tracking-wider mb-2">
                {interativos.length === 0
                  ? 'Casting em Atualização'
                  : 'Nenhum interativo encontrado'}
              </h3>
              <p className="font-barlow text-gray-400 text-sm md:text-base max-w-lg mx-auto mb-6">
                {interativos.length === 0
                  ? 'Em breve publicaremos as fichas dos nossos interativos confirmados. Quer fazer parte do time? Faça sua inscrição agora mesmo.'
                  : 'Tente limpar a busca ou selecionar outra posição para ver todas as fichas disponíveis.'}
              </p>
              {interativos.length === 0 ? (
                <button
                  type="button"
                  onClick={openApplyModal}
                  className="bg-[#d10a0a] hover:bg-[#1c1a8f] text-white font-oswald font-bold uppercase tracking-widest text-xs px-6 py-3.5 rounded-[10px] inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <UserPlus size={16} weight="bold" />
                  <span>Enviar Minha Inscrição</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setPosicaoFilter('Todos');
                  }}
                  className="neon-btn-outline px-6 py-3 font-oswald font-bold uppercase tracking-widest text-xs text-white cursor-pointer"
                >
                  Mostrar Todos
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredInterativos.map((person) => {
                const tags = parseFetichesHashtags(person.fetichesHashtags);
                const twitterUrl = getSafeExternalUrl(person.twitter, 'twitter');
                const twitterHandle = extractSocialHandle(person.twitter);
                const instagramUrl = getSafeExternalUrl(person.instagram, 'instagram');
                const instagramHandle = extractSocialHandle(person.instagram);

                return (
                  <article
                    key={person.id}
                    className="neon-box flex flex-col overflow-hidden group transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    {/* Foto de Perfil (Retrato) */}
                    <div
                      onClick={() => setSelectedPerson(person)}
                      className="relative aspect-[3/4] w-full bg-[#02040a] overflow-hidden cursor-pointer"
                    >
                      <img
                        src={getInterativoPhotoUrl(person)}
                        alt={person.apelido || person.nome}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = BRAND_LOGOS.squareColor;
                        }}
                        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#02040a] via-transparent to-black/25 pointer-events-none" />

                      {person.posicao && (
                        <span className="absolute top-3 right-3 px-3 py-1 rounded-[6px] bg-[#d10a0a] text-white font-oswald text-[11px] font-bold uppercase tracking-widest">
                          {person.posicao}
                        </span>
                      )}

                      <div className="absolute bottom-3 left-4 right-4">
                        <h3 className="font-alfa text-2xl md:text-[26px] text-white uppercase tracking-[0.04em] leading-none truncate">
                          {person.apelido || person.nome}
                        </h3>
                        {(twitterHandle || instagramHandle) && (
                          <div className="mt-1.5 flex items-center gap-2 text-xs font-oswald uppercase tracking-wider text-[#9eb0dc]">
                            {twitterHandle ? (
                              <span className="inline-flex items-center gap-1 truncate">
                                <TwitterLogo size={13} weight="fill" className="text-[#3b4cff] shrink-0" />
                                {twitterHandle}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 truncate">
                                <InstagramLogo size={13} weight="fill" className="text-[#d10a0a] shrink-0" />
                                {instagramHandle}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Ficha Técnica */}
                    <div className="p-5 flex-1 flex flex-col gap-4">
                      {/* Medidas */}
                      {(person.altura || person.peso || person.posicao) && (
                        <div className="grid grid-cols-3 gap-2 border-b border-white/10 pb-3.5 text-center">
                          <div className="bg-black/60 border border-white/10 rounded-[8px] py-2 px-1.5">
                            <span className="block font-oswald text-[10px] uppercase tracking-widest text-gray-400">
                              Altura
                            </span>
                            <span className="font-oswald text-xs sm:text-sm font-bold text-white">
                              {person.altura || 'N/D'}
                            </span>
                          </div>
                          <div className="bg-black/60 border border-white/10 rounded-[8px] py-2 px-1.5">
                            <span className="block font-oswald text-[10px] uppercase tracking-widest text-gray-400">
                              Peso
                            </span>
                            <span className="font-oswald text-xs sm:text-sm font-bold text-white">
                              {person.peso || 'N/D'}
                            </span>
                          </div>
                          <div className="bg-black/60 border border-white/10 rounded-[8px] py-2 px-1.5">
                            <span className="block font-oswald text-[10px] uppercase tracking-widest text-gray-400">
                              Posição
                            </span>
                            <span className="font-oswald text-xs sm:text-sm font-bold text-[#3b4cff]">
                              {person.posicao || 'N/D'}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Mini Bio */}
                      {person.miniBio && (
                        <p className="font-barlow text-gray-300 text-sm leading-relaxed line-clamp-3">
                          {person.miniBio}
                        </p>
                      )}

                      {/* Hashtags de Fetiches */}
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {tags.slice(0, 6).map((tag) => (
                            <span
                              key={tag}
                              className="px-2.5 py-1 rounded-[6px] bg-[#1c1a8f]/25 border border-[#3b4cff]/35 font-oswald text-[10px] uppercase tracking-wider text-[#c8d2ec]"
                            >
                              {tag}
                            </span>
                          ))}
                          {tags.length > 6 && (
                            <span className="px-2 py-1 font-oswald text-[10px] uppercase tracking-wider text-gray-400">
                              +{tags.length - 6}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Ações */}
                      <div className="mt-auto pt-3 border-t border-white/10 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedPerson(person)}
                          className="flex-1 neon-btn-outline py-2.5 px-3 font-oswald text-xs font-bold uppercase tracking-widest text-white cursor-pointer text-center"
                        >
                          Ver Ficha Completa
                        </button>
                        {twitterUrl && (
                          <a
                            href={twitterUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Twitter de ${person.apelido || person.nome}`}
                            className="w-10 h-10 rounded-[10px] bg-black border border-white/15 hover:border-[#3b4cff] flex items-center justify-center text-gray-200 hover:text-[#3b4cff] transition-colors shrink-0"
                          >
                            <TwitterLogo size={17} weight="fill" />
                          </a>
                        )}
                        {instagramUrl && (
                          <a
                            href={instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Instagram de ${person.apelido || person.nome}`}
                            className="w-10 h-10 rounded-[10px] bg-black border border-white/15 hover:border-[#d10a0a] flex items-center justify-center text-gray-200 hover:text-[#d10a0a] transition-colors shrink-0"
                          >
                            <InstagramLogo size={17} weight="fill" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="w-full mt-12">
          <PromoBannerRenderer page="interativos" position="bottom" />
        </div>
      </div>

      {/* ============================================================
          MODAL: FICHA COMPLETA DO INTERATIVO
          ============================================================ */}
      {selectedPerson && (() => {
        const tags = parseFetichesHashtags(selectedPerson.fetichesHashtags);
        const twitterUrl = getSafeExternalUrl(selectedPerson.twitter, 'twitter');
        const twitterHandle = extractSocialHandle(selectedPerson.twitter);
        const instagramUrl = getSafeExternalUrl(selectedPerson.instagram, 'instagram');
        const instagramHandle = extractSocialHandle(selectedPerson.instagram);

        return (
          <div
            className="fixed inset-0 z-[110] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setSelectedPerson(null)}
          >
            <div
              className="neon-box w-full max-w-3xl my-8 overflow-hidden relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedPerson(null)}
                aria-label="Fechar ficha"
                className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-[8px] bg-black/80 border border-white/20 text-white hover:border-[#d10a0a] flex items-center justify-center cursor-pointer"
              >
                <X size={18} weight="bold" />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-5 relative bg-[#02040a] min-h-[300px] md:min-h-[420px]">
                  <img
                    src={getInterativoPhotoUrl(selectedPerson)}
                    alt={selectedPerson.apelido || selectedPerson.nome}
                    onError={(e) => {
                      e.currentTarget.src = BRAND_LOGOS.squareColor;
                    }}
                    className="w-full h-full object-cover object-top"
                  />
                  {selectedPerson.posicao && (
                    <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-[6px] bg-[#d10a0a] text-white font-oswald text-[11px] font-bold uppercase tracking-widest">
                      {selectedPerson.posicao}
                    </span>
                  )}
                </div>

                <div className="md:col-span-7 p-6 md:p-8 flex flex-col gap-5">
                  <div>
                    <span className="font-oswald text-[11px] uppercase tracking-widest text-[#9eb0dc] block mb-1">
                      Ficha Oficial do Casting
                    </span>
                    <h2 className="font-alfa text-3xl md:text-4xl text-[#3b4cff] uppercase tracking-[0.04em] leading-none">
                      {selectedPerson.apelido || selectedPerson.nome}
                    </h2>
                  </div>

                  {/* Especificações */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="bg-black/70 border border-white/10 rounded-[8px] p-3">
                      <span className="flex items-center gap-1 font-oswald text-[10px] uppercase tracking-widest text-gray-400 mb-0.5">
                        <Ruler size={12} className="text-[#3b4cff]" /> Altura
                      </span>
                      <span className="font-oswald text-sm font-bold text-white">
                        {selectedPerson.altura || 'N/D'}
                      </span>
                    </div>
                    <div className="bg-black/70 border border-white/10 rounded-[8px] p-3">
                      <span className="flex items-center gap-1 font-oswald text-[10px] uppercase tracking-widest text-gray-400 mb-0.5">
                        <Scales size={12} className="text-[#3b4cff]" /> Peso
                      </span>
                      <span className="font-oswald text-sm font-bold text-white">
                        {selectedPerson.peso || 'N/D'}
                      </span>
                    </div>
                    <div className="bg-black/70 border border-white/10 rounded-[8px] p-3">
                      <span className="font-oswald text-[10px] uppercase tracking-widest text-gray-400 block mb-0.5">
                        Posição
                      </span>
                      <span className="font-oswald text-sm font-bold text-[#3b4cff]">
                        {selectedPerson.posicao || 'N/D'}
                      </span>
                    </div>
                  </div>

                  {/* Bio completa */}
                  {selectedPerson.miniBio && (
                    <div>
                      <span className="font-oswald text-[11px] uppercase tracking-widest text-gray-400 block mb-1.5">
                        Sobre
                      </span>
                      <p className="font-barlow text-gray-200 text-sm md:text-[15px] leading-relaxed whitespace-pre-line">
                        {selectedPerson.miniBio}
                      </p>
                    </div>
                  )}

                  {/* Fetiches */}
                  {tags.length > 0 && (
                    <div>
                      <span className="font-oswald text-[11px] uppercase tracking-widest text-gray-400 block mb-2">
                        Fetiches
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 rounded-[6px] bg-[#1c1a8f]/30 border border-[#3b4cff]/40 font-oswald text-[11px] uppercase tracking-wider text-[#c8d2ec]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Redes Sociais Públicas */}
                  {(twitterUrl || instagramUrl) && (
                    <div className="mt-auto pt-4 border-t border-white/10 flex flex-wrap gap-3">
                      {twitterUrl && (
                        <a
                          href={twitterUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="neon-btn-outline flex-1 min-w-[140px] py-2.5 px-4 flex items-center justify-center gap-2 font-oswald text-xs font-bold uppercase tracking-widest text-white"
                        >
                          <TwitterLogo size={16} weight="fill" className="text-[#3b4cff]" />
                          <span className="truncate">{twitterHandle || 'Twitter / X'}</span>
                          <ArrowUpRight size={14} />
                        </a>
                      )}
                      {instagramUrl && (
                        <a
                          href={instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="neon-btn-outline flex-1 min-w-[140px] py-2.5 px-4 flex items-center justify-center gap-2 font-oswald text-xs font-bold uppercase tracking-widest text-white"
                        >
                          <InstagramLogo size={16} weight="fill" className="text-[#d10a0a]" />
                          <span className="truncate">{instagramHandle || 'Instagram'}</span>
                          <ArrowUpRight size={14} />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============================================================
          MODAL: FORMULÁRIO DE INSCRIÇÃO PARA INTERATIVO
          ============================================================ */}
      {showApplyModal && (
        <div
          className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={closeApplyModal}
        >
          <div
            className="neon-box w-full max-w-3xl my-8 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#02040a]">
              <div>
                <span className="font-oswald text-[10px] uppercase tracking-widest text-[#9eb0dc] block">
                  Casting Oficial • Avaliação Interna
                </span>
                <h2 className="font-alfa text-2xl sm:text-3xl text-[#3b4cff] uppercase tracking-[0.04em] leading-tight">
                  INSCRIÇÃO PARA INTERATIVO
                </h2>
              </div>
              <button
                type="button"
                onClick={closeApplyModal}
                aria-label="Fechar formulário"
                className="text-gray-400 hover:text-white p-1.5 cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>

            {submitSuccess ? (
              <div className="p-8 md:p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#1c1a8f]/35 border border-[#3b4cff] flex items-center justify-center mx-auto">
                  <CheckCircle size={36} weight="fill" className="text-[#3b4cff]" />
                </div>
                <h3 className="font-alfa text-2xl sm:text-3xl text-[#3b4cff] uppercase tracking-wider">
                  INSCRIÇÃO RECEBIDA!
                </h3>
                <p className="font-barlow text-gray-300 text-sm md:text-base max-w-lg mx-auto leading-relaxed">
                  Seu cadastro foi enviado para a nossa equipe. Vamos analisar seu perfil internamente e entrar em contato pelo WhatsApp informado antes da publicação da sua ficha no site.
                </p>
                <div className="pt-3">
                  <button
                    type="button"
                    onClick={closeApplyModal}
                    className="bg-[#d10a0a] hover:bg-[#1c1a8f] text-white font-oswald font-bold uppercase tracking-widest text-xs px-8 py-3.5 rounded-[10px] transition-colors cursor-pointer"
                  >
                    Voltar para Interativos
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitApplication}
                className="p-6 space-y-5 max-h-[80vh] overflow-y-auto"
              >
                {submitError && (
                  <div className="px-4 py-3 rounded-[8px] bg-[#d10a0a]/15 border border-[#d10a0a]/60 text-red-200 font-barlow text-sm flex items-center gap-2">
                    <WarningCircle size={18} weight="bold" className="text-[#d10a0a] shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Link da Foto + Preview */}
                <div className="flex flex-col sm:flex-row gap-4 items-start bg-black/70 border border-white/10 rounded-[10px] p-4">
                  <div className="w-24 h-28 bg-[#02040a] border border-white/15 rounded-[8px] overflow-hidden shrink-0 flex items-center justify-center">
                    {formData.fotoUrl && /^https?:\/\//i.test(formData.fotoUrl.trim()) ? (
                      <img
                        src={formData.fotoUrl.trim()}
                        alt="Preview da foto"
                        onError={(e) => {
                          e.currentTarget.src = BRAND_LOGOS.squareColor;
                        }}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 text-center px-2">
                        Preview Foto
                      </span>
                    )}
                  </div>
                  <div className="flex-1 w-full">
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      Link da sua foto de perfil (URL https://)
                    </label>
                    <input
                      type="url"
                      value={formData.fotoUrl}
                      onChange={(e) => setFormData({ ...formData, fotoUrl: e.target.value })}
                      placeholder="https://... (link direto da sua foto)"
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                    />
                    <p className="font-barlow text-[11px] text-gray-400 mt-1.5">
                      Opcional agora: você pode enviar o link direto de uma foto vertical ou enviar depois pelo WhatsApp na etapa de avaliação.
                    </p>
                  </div>
                </div>

                {/* Nome & Apelido */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      Nome Completo * (Uso interno)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      placeholder="Seu nome completo"
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      Apelido Artístico * (Público na ficha)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={formData.apelido}
                      onChange={(e) => setFormData({ ...formData, apelido: e.target.value })}
                      placeholder="Como deseja aparecer no site"
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                </div>

                {/* Contatos Sigilosos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      WhatsApp com DDD * (Sigiloso)
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={30}
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      placeholder="(11) 99999-9999"
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      E-mail (Sigiloso)
                    </label>
                    <input
                      type="email"
                      maxLength={120}
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="voce@exemplo.com"
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                </div>

                {/* Redes Sociais */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      Twitter / X (@usuario ou link)
                    </label>
                    <input
                      type="text"
                      maxLength={150}
                      value={formData.twitter}
                      onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                      placeholder="@seuusuario ou https://x.com/..."
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      Instagram (@usuario ou link)
                    </label>
                    <input
                      type="text"
                      maxLength={150}
                      value={formData.instagram}
                      onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                      placeholder="@seuusuario ou https://instagram.com/..."
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                </div>

                {/* Medidas & Posição */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      Altura
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={formData.altura}
                      onChange={(e) => setFormData({ ...formData, altura: e.target.value })}
                      placeholder="Ex: 1,80m"
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      Peso
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={formData.peso}
                      onChange={(e) => setFormData({ ...formData, peso: e.target.value })}
                      placeholder="Ex: 80 kg"
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                  <div>
                    <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                      Posição
                    </label>
                    <select
                      value={formData.posicao}
                      onChange={(e) =>
                        setFormData({ ...formData, posicao: e.target.value as InterativoPosicao })
                      }
                      className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white focus:outline-none focus:border-[#3b4cff]"
                    >
                      <option value="Ativo">Ativo</option>
                      <option value="Passivo">Passivo</option>
                      <option value="Versátil">Versátil</option>
                    </select>
                  </div>
                </div>

                {/* Fetiches */}
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-widest text-gray-300 mb-1.5">
                    Fetiches que curte (#hashtags)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={formData.fetichesHashtags}
                    onChange={(e) =>
                      setFormData({ ...formData, fetichesHashtags: e.target.value })
                    }
                    placeholder="#leather #pig #fisting #bdsm #feet"
                    className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                  />
                  {parsedFormTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {parsedFormTags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-[6px] bg-[#1c1a8f]/30 border border-[#3b4cff]/40 text-[#c8d2ec] font-oswald text-[10px] uppercase tracking-wider"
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
                    maxLength={800}
                    value={formData.miniBio}
                    onChange={(e) => setFormData({ ...formData, miniBio: e.target.value })}
                    placeholder="Conte um pouco sobre você, seu estilo nas noites e o que gosta de fazer..."
                    className="w-full bg-[#02040a] border border-white/15 rounded-[8px] px-3.5 py-2.5 text-sm font-barlow text-white placeholder-gray-500 focus:outline-none focus:border-[#3b4cff]"
                  />
                </div>

                {/* Aviso de Privacidade e Avaliação */}
                <div className="bg-[#02040a] border border-[#3b4cff]/30 rounded-[8px] px-4 py-3 text-xs font-barlow text-gray-300 flex items-start gap-2.5">
                  <ShieldCheck size={18} className="text-[#3b4cff] shrink-0 mt-0.5" />
                  <span>
                    Seu WhatsApp, nome completo e e-mail são usados apenas para avaliação interna e contato da produção. Sua ficha só fica visível publicamente após aprovação.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={closeApplyModal}
                    className="px-5 py-2.5 rounded-[10px] bg-white/5 hover:bg-white/10 text-gray-300 font-oswald uppercase tracking-widest text-xs transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-7 py-3 rounded-[10px] bg-[#d10a0a] hover:bg-[#1c1a8f] text-white font-oswald font-bold uppercase tracking-widest text-xs transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Enviando inscrição...' : 'Enviar para Avaliação'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
