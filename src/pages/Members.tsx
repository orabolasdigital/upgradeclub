import React, { useEffect, useState } from 'react';
import { StarFour, Lightning, Ticket, Cake, Crown, CalendarCheck, Coins, Star, UserPlus, ArrowsClockwise } from '@phosphor-icons/react';
import { Button } from '../components/ui/Button';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';
import { getOfficialPromotions } from '../utils/promocoes';

const renderBlockIcon = (iconName: string, color: string) => {
  switch ((iconName || '').toLowerCase()) {
    case 'arrows-clockwise':
    case 'replay': return <ArrowsClockwise size={32} weight="bold" color={color} />;
    case 'lightning': return <Lightning size={32} weight="fill" color={color} />;
    case 'ticket': return <Ticket size={32} weight="fill" color={color} />;
    case 'cake': return <Cake size={32} weight="fill" color={color} />;
    case 'crown': return <Crown size={32} weight="fill" color={color} />;
    case 'coins': return <Coins size={32} weight="fill" color={color} />;
    case 'calendar':
    case 'calendar-check': return <CalendarCheck size={32} weight="fill" color={color} />;
    case 'star': return <Star size={32} weight="fill" color={color} />;
    case 'user-plus':
    case 'novatos': return <UserPlus size={32} weight="fill" color={color} />;
    default:
      return <StarFour size={32} weight="fill" color={color} />;
  }
};

export function Members() {
  const { config: wppConfig } = useWhatsApp();
  const wppNum = (wppConfig?.centralNumber || '5511963517102').replace(/\D/g, '');

  const [membersConfig, setMembersConfig] = useState<any>(null);

  useEffect(() => {
    async function loadConfig() {
      const defaultOfficialBlocks = getOfficialPromotions(wppNum).map((p) => ({
        id: p.id,
        title: p.nome,
        tag: p.tag,
        description: p.descricao,
        icon: p.icon,
        color: p.color,
        buttonText: p.buttonText,
        buttonLink: p.buttonLink,
        destaque: p.destaque || false,
      }));

      try {
        const membersSnap = await getDoc(doc(db, 'settings', 'members_config'));
        if (membersSnap.exists() && Array.isArray(membersSnap.data()?.blocks) && membersSnap.data()?.blocks.length > 0) {
          const savedData = membersSnap.data();
          const hasLegacy = savedData.blocks.some((b: any) =>
            ['semanada', 'vip semanal', 'desafio da noite', 'desafio vip', 'voucher consuma'].includes(String(b.title || '').toLowerCase())
          );
          if (hasLegacy) {
            setMembersConfig({
              ...savedData,
              blocks: defaultOfficialBlocks,
            });
          } else {
            setMembersConfig(savedData);
          }
        } else {
          setMembersConfig({
            title: 'VANTAGENS EXCLUSIVAS PARA QUEM FREQUENTA O CLUBE',
            blocks: defaultOfficialBlocks,
          });
        }
      } catch (e) {
        console.error(e);
        setMembersConfig({
          title: 'VANTAGENS EXCLUSIVAS PARA QUEM FREQUENTA O CLUBE',
          blocks: defaultOfficialBlocks,
        });
      }
    }
    loadConfig();
  }, [wppNum]);

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
         title={membersConfig?.seoTitle || "Vantagens para Membros | RG Bar Club"} 
         description={membersConfig?.seoDescription || "Benefícios e vantagens exclusivas para membros e frequentadores do RG Bar Club: Replay, Novatos, First Time, Upgrade Boy, VIP Niver, Junte e Ganhe e Top Membro."} 
         keywords={membersConfig?.seoKeywords}
         image={membersConfig?.seoImage}
         ogTitle={membersConfig?.ogTitle}
         noindex={membersConfig?.seoNoindex || false}
         ogDescription={membersConfig?.ogDescription}
      />
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
        <PromoBannerRenderer page="membros" position="top" />

        {/* BENEFÍCIOS */}
        <section className="w-full mb-24 mt-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h1 className="font-alfa text-2xl md:text-4xl text-white uppercase tracking-wider mb-4">
              {membersConfig?.title || 'VANTAGENS EXCLUSIVAS PARA QUEM FREQUENTA O CLUBE'}
            </h1>
            <p className="font-barlow text-gray-300 text-sm md:text-base">
              Aproveite os 7 benefícios e programas de vantagens oficiais do RG Bar Club.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full hide-scrollbar">
            {(membersConfig?.blocks || []).map((b: any, i: number) => {
              const hex = b.color || '#d10a0a';
              const isReplayFeatured = b.destaque || String(b.title || '').toLowerCase() === 'replay';
              
              return (
                <div 
                  key={b.id || i} 
                  className={`bg-rg-card p-6 md:p-8 flex flex-col justify-between transition-all duration-300 rounded-xl group hover:translate-y-[-3px] shadow-lg ${
                    isReplayFeatured ? 'md:col-span-2 lg:col-span-3 bg-gradient-to-br from-[#160800] via-[#0A0A0A] to-[#050505]' : ''
                  }`}
                  style={{
                    border: `${isReplayFeatured ? '2px' : '1px'} solid ${isReplayFeatured ? hex : `${hex}40`}`,
                    boxShadow: isReplayFeatured ? `0 8px 32px ${hex}25` : `0 4px 20px ${hex}10`
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = hex;
                    e.currentTarget.style.boxShadow = `0 6px 28px ${hex}30`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = isReplayFeatured ? hex : `${hex}40`;
                    e.currentTarget.style.boxShadow = isReplayFeatured ? `0 8px 32px ${hex}25` : `0 4px 20px ${hex}10`;
                  }}
                >
                  <div>
                    <div className="flex justify-between items-center mb-6 gap-2 flex-wrap">
                      <div className="flex items-center gap-3 shrink-0">
                        {renderBlockIcon(b.icon, hex)}
                        {isReplayFeatured && (
                          <span className="bg-[#d10a0a] text-white font-oswald text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded">
                            EM EVIDÊNCIA
                          </span>
                        )}
                      </div>
                      <span 
                        className="font-oswald text-[10px] md:text-xs px-3 py-1 tracking-widest uppercase ml-auto rounded font-bold"
                        style={{
                          backgroundColor: `${hex}18`,
                          color: hex,
                          border: `1px solid ${hex}50`
                        }}
                      >
                        {b.tag}
                      </span>
                    </div>
                    <h2 
                      className={`font-alfa ${isReplayFeatured ? 'text-2xl md:text-3xl' : 'text-xl'} mb-4 uppercase`}
                      style={{ color: hex }}
                    >
                      {b.title}
                    </h2>
                    <p className="font-barlow text-gray-300 text-sm md:text-base leading-relaxed mb-6" dangerouslySetInnerHTML={{ __html: (b.description || '').replace(/\r?\n/g, '<br/>') }}></p>
                  </div>
                  
                  {b.buttonText && b.buttonLink && (
                    <div className="mt-auto">
                      <Button 
                        href={b.buttonLink} 
                        className={`w-full tracking-widest uppercase text-xs font-oswald font-bold py-3 transition-all ${isReplayFeatured ? 'md:w-auto md:px-8' : ''}`}
                        style={{
                          border: `1px solid ${hex}`,
                          color: isReplayFeatured ? '#000000' : hex,
                          backgroundColor: isReplayFeatured ? hex : 'transparent'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = isReplayFeatured ? '#ffffff' : hex;
                          e.currentTarget.style.color = '#000000';
                          e.currentTarget.style.boxShadow = `0 0 15px ${hex}60`;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = isReplayFeatured ? hex : 'transparent';
                          e.currentTarget.style.color = isReplayFeatured ? '#000000' : hex;
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        {b.buttonText}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <PromoBannerRenderer page="membros" position="bottom" />
    </div>
  );
}
