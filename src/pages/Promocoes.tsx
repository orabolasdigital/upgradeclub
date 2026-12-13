import React, { useEffect, useState } from 'react';
import {
  Lightning,
  Ticket,
  Cake,
  Crown,
  CalendarCheck,
  Coins,
  Tag,
  Sparkle,
  Star,
  UserPlus,
  ArrowsClockwise,
  CheckCircle,
  EnvelopeSimple,
} from '@phosphor-icons/react';
import { Button } from '../components/ui/Button';
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';
import { getOfficialPromotions, OfficialPromotion } from '../utils/promocoes';

const renderBlockIcon = (iconName: string, color: string = '#d10a0a', size: number = 32) => {
  switch ((iconName || '').toLowerCase()) {
    case 'arrows-clockwise':
    case 'replay':
      return <ArrowsClockwise size={size} weight="bold" color={color} />;
    case 'lightning':
      return <Lightning size={size} weight="fill" color={color} />;
    case 'ticket':
      return <Ticket size={size} weight="fill" color={color} />;
    case 'cake':
      return <Cake size={size} weight="fill" color={color} />;
    case 'crown':
      return <Crown size={size} weight="fill" color={color} />;
    case 'coins':
      return <Coins size={size} weight="fill" color={color} />;
    case 'calendar':
    case 'calendar-check':
      return <CalendarCheck size={size} weight="fill" color={color} />;
    case 'star':
      return <Star size={size} weight="fill" color={color} />;
    case 'user-plus':
    case 'novatos':
      return <UserPlus size={size} weight="fill" color={color} />;
    case 'tag':
      return <Tag size={size} weight="fill" color={color} />;
    default:
      return <Sparkle size={size} weight="fill" color={color} />;
  }
};

export function Promocoes() {
  const { config: wppConfig } = useWhatsApp();
  const wppNum = (wppConfig?.centralNumber || '5511963517102').replace(/\D/g, '');

  const [promos, setPromos] = useState<OfficialPromotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [seoConfig, setSeoConfig] = useState<any>(null);

  useEffect(() => {
    const unsubPromos = onSnapshot(
      collection(db, 'promocoes'),
      (snapshot) => {
        const dbDocsMap = new Map<string, any>();
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          dbDocsMap.set(docSnap.id, data);
          if (data.nome) dbDocsMap.set(String(data.nome).toUpperCase(), data);
        });

        // Mantém a ordem oficial obrigatória:
        // Destaque: 1. Replay -> Linha 1: 2. Novatos, 3. First Time, 4. Upgrade Boy -> Linha 2: 5. VIP Niver, 6. Junte e Ganhe, 7. Top Membro
        const officialList = getOfficialPromotions(wppNum)
          .map((item) => {
            const dbMatch = dbDocsMap.get(item.id) || dbDocsMap.get(item.nomePDV.toUpperCase());
            if (!dbMatch) return item;
            return {
              ...item,
              status: dbMatch.status || item.status,
              valor: dbMatch.valor !== undefined ? Number(dbMatch.valor) : item.valor,
              diasDisponiveis: Array.isArray(dbMatch.diasDisponiveis) && dbMatch.diasDisponiveis.length > 0 ? dbMatch.diasDisponiveis : item.diasDisponiveis,
              horarioInicio: dbMatch.horarioInicio !== undefined ? String(dbMatch.horarioInicio) : item.horarioInicio,
              horarioFim: dbMatch.horarioFim !== undefined ? String(dbMatch.horarioFim) : item.horarioFim,
            };
          })
          .filter((item) => item.status !== 'Inativa');

        setPromos(officialList);
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar promoções:', error);
        setPromos(getOfficialPromotions(wppNum));
        setLoading(false);
      }
    );

    getDoc(doc(db, 'settings', 'promocoes_config'))
      .then((snap) => {
        if (snap.exists()) setSeoConfig(snap.data());
      })
      .catch(() => {});

    return () => unsubPromos();
  }, [wppNum]);

  const featuredPromo = promos.find((p) => p.id === 'promo_replay' || p.destaque);
  const regularPromos = promos.filter((p) => p.id !== featuredPromo?.id);

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO
        title={seoConfig?.seoTitle || 'Promoções Vigentes e Vantagens para Membros | Upgrade Club'}
        description={
          seoConfig?.seoDescription ||
          'Conheça as 7 promoções vigentes do Upgrade Club: Replay (VIP na Segunda), Novatos (R$ 45), First Time (R$ 35), Upgrade Boy, VIP Niver, Junte e Ganhe e Top Membro.'
        }
        keywords={
          seoConfig?.seoKeywords ||
          'promoções upgrade club, replay vip segunda, novatos, first time, upgrade boy, vip niver, junte e ganhe, top membro'
        }
        image={seoConfig?.seoImage}
        ogTitle={seoConfig?.ogTitle || 'Promoções Vigentes | Upgrade Club'}
        ogDescription={seoConfig?.ogDescription}
      />

      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-16 flex flex-col items-center">
        <PromoBannerRenderer page="promocoes" position="top" />

        {/* 1. CABEÇALHO DA PÁGINA */}
        <div className="text-center max-w-3xl mb-12 animate-in fade-in">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-[#d10a0a] font-oswald text-xs uppercase tracking-widest mb-4">
            <Tag size={16} weight="bold" />
            <span>Promoções Vigentes</span>
          </div>
          <h1 className="font-alfa text-3xl sm:text-4xl md:text-5xl text-[#3b4cff] uppercase tracking-wider mb-4">
            Vantagens para Membros
          </h1>
          <p className="font-barlow font-normal text-gray-300 text-sm md:text-base leading-relaxed">
            Quem frequenta o RG tem ainda mais vantagens! Conheça os benefícios vigentes vinculados ao seu cadastro no site, na área de membros e no balcão PDV.
          </p>
        </div>

        {loading ? (
          <div className="min-h-[30vh] flex items-center justify-center">
            <div className="text-[#d10a0a] animate-pulse font-oswald text-lg uppercase tracking-widest">
              Carregando promoções...
            </div>
          </div>
        ) : (
          <section className="w-full mb-16 space-y-8">
            {/* DESTAQUE PRINCIPAL: PROMOÇÃO REPLAY */}
            {featuredPromo && (
              <div className="neon-box relative overflow-hidden p-6 md:p-10">
                <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#d10a0a]/15 blur-3xl pointer-events-none" />
                <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-[#1c1a8f]/25 blur-3xl pointer-events-none" />

                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="flex-1 space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-[8px] bg-[#d10a0a] text-white font-oswald text-xs font-bold uppercase tracking-wider">
                        <ArrowsClockwise size={15} weight="bold" />
                        PROMOÇÃO EM EVIDÊNCIA
                      </span>
                      <span className="font-oswald text-xs px-3 py-1 tracking-wider uppercase rounded-[8px] font-bold bg-[#1c1a8f]/40 text-[#c8d2ec] border border-[#3b4cff]/50">
                        {featuredPromo.tag}
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-[12px] bg-[#02040a] border border-[#3b4cff]/40 flex items-center justify-center shrink-0">
                        {renderBlockIcon(featuredPromo.icon, '#d10a0a', 34)}
                      </div>
                      <div>
                        <h2 className="font-alfa text-3xl md:text-4xl text-white uppercase tracking-wider">
                          {featuredPromo.nome}
                        </h2>
                        <p className="font-oswald text-xs md:text-sm font-bold uppercase tracking-wider text-[#d10a0a]">
                          Comprou Sex, Sáb ou Dom → Ganhe 1 VIP Automático na Segunda-feira
                        </p>
                      </div>
                    </div>

                    <p className="font-barlow text-[#e2e8f8] text-sm md:text-base leading-relaxed max-w-3xl">
                      {featuredPromo.descricao}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div className="bg-[#02040a] border border-white/10 rounded-[12px] p-3 flex items-start gap-2.5 no-neon">
                        <CheckCircle size={18} weight="fill" className="text-[#d10a0a] shrink-0 mt-0.5" />
                        <div className="text-xs font-barlow text-[#c8d2ec]">
                          <strong className="text-white font-oswald uppercase block tracking-wider">Automático no Cadastro</strong>
                          Site ou balcão (Sex, Sáb ou Dom) já libera no seu cadastro para a próxima segunda.
                        </div>
                      </div>
                      <div className="bg-[#02040a] border border-white/10 rounded-[12px] p-3 flex items-start gap-2.5 no-neon">
                        <EnvelopeSimple size={18} weight="fill" className="text-[#d10a0a] shrink-0 mt-0.5" />
                        <div className="text-xs font-barlow text-[#c8d2ec]">
                          <strong className="text-white font-oswald uppercase block tracking-wider">Confirmação por E-mail</strong>
                          Você recebe um e-mail automático avisando sobre seu VIP liberado.
                        </div>
                      </div>
                      <div className="bg-[#02040a] border border-white/10 rounded-[12px] p-3 flex items-start gap-2.5 no-neon">
                        <CalendarCheck size={18} weight="fill" className="text-[#d10a0a] shrink-0 mt-0.5" />
                        <div className="text-xs font-barlow text-[#c8d2ec]">
                          <strong className="text-white font-oswald uppercase block tracking-wider">Não Cumulativo</strong>
                          Válido exclusivamente na próxima segunda-feira. Após passar a data, expira.
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:w-64 shrink-0 flex flex-col gap-3">
                    <Button
                      href={featuredPromo.buttonLink}
                      variant="ghost"
                      className="w-full tracking-wider uppercase text-xs font-oswald font-bold py-4 !bg-[#d10a0a] !text-white hover:!bg-[#1c1a8f] !border-0 rounded-[10px] transition-all no-neon"
                    >
                      {featuredPromo.buttonText}
                    </Button>
                    <Button
                      href="/agenda"
                      variant="outline"
                      className="w-full tracking-wider uppercase text-xs font-oswald font-bold py-3"
                    >
                      Garantir Ingresso do Fim de Semana
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* DEMAIS PROMOÇÕES NA ORDEM OFICIAL: LINHA 1 (NOVATOS, FIRST TIME, UPGRADE BOY) -> LINHA 2 (VIP NIVER, JUNTE E GANHE, TOP MEMBRO) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 w-full">
              {regularPromos.map((p, idx) => {
                const accentColor = p.color || '#d10a0a';

                return (
                  <div
                    key={p.id || idx}
                    className="neon-box p-6 md:p-8 flex flex-col justify-between transition-all duration-300 group hover:-translate-y-1"
                  >
                    <div>
                      <div className="flex justify-between items-center mb-6 gap-2">
                        <div className="flex items-center shrink-0">
                          {renderBlockIcon(p.icon || 'tag', accentColor)}
                        </div>
                        {p.tag && (
                          <span
                            className="font-oswald text-[10px] md:text-xs px-3 py-1 tracking-wider uppercase rounded-[8px] ml-auto font-bold text-right"
                            style={{
                              backgroundColor: `${accentColor}1c`,
                              color: accentColor,
                              border: `1px solid ${accentColor}55`,
                            }}
                          >
                            {p.tag}
                          </span>
                        )}
                      </div>

                      <h2 className="font-alfa text-xl md:text-2xl mb-3 uppercase tracking-wide text-white">
                        {p.nome}
                      </h2>

                      <div className="font-barlow font-normal text-[#d4ddf4] text-sm md:text-base leading-relaxed mb-4">
                        {p.descricao}
                      </div>

                      {p.destaqueHtml && (
                        <div
                          className="mb-6"
                          dangerouslySetInnerHTML={{ __html: p.destaqueHtml }}
                        />
                      )}
                    </div>

                    {p.buttonText && p.buttonLink && (
                      <div className="mt-auto pt-4 border-t border-white/10">
                        <Button
                          href={p.buttonLink}
                          variant="outline"
                          className="w-full tracking-wider uppercase text-xs font-oswald font-bold py-3"
                        >
                          {p.buttonText}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <PromoBannerRenderer page="promocoes" position="bottom" />
      </div>
    </div>
  );
}
