import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as PhosphorIcons from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { Button } from '../components/ui/Button';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_RULES_DATA } from '../data/defaultRules';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';

// Função para formatar o texto das regras com espaçamento entre frases e destaque de subtítulos
function stripTextDashes(value: string): string {
  return String(value || '')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s+-\s+/g, ', ');
}

function normalizeRuleBlocks(rawBlocks: any[]): any[] {
  return (rawBlocks || []).map((block) => {
    const idStr = String(block?.id || '');
    const titleLower = String(block?.title || '').toLowerCase();
    const isItem7 = idStr === '7' || titleLower.includes('upgrade boys') || titleLower.includes('interativos');
    const isItem11 = idStr === '11' || titleLower.includes('ingressos') || titleLower.includes('horários');

    let updated = {
      ...block,
      title: stripTextDashes(block?.title || ''),
      content: stripTextDashes(block?.content || ''),
    };

    if (isItem7) {
      updated = {
        ...updated,
        buttonText: block?.buttonText && block.buttonLink === '/interativos' ? block.buttonText : 'Conhecer Boys Interativos',
        buttonLink: '/interativos',
      };
    }

    if (isItem11) {
      updated = {
        ...updated,
        buttonText: 'Ver Agenda e Horários',
        buttonLink: '/agenda',
      };
    }

    return updated;
  });
}

function formatRuleContent(rawContent: string): string {
  if (!rawContent) return '';
  const cleanedRaw = stripTextDashes(rawContent);
  
  // Se já for HTML com estrutura rica (divs/headings/classes), mantém intacto
  if (cleanedRaw.includes('<div') || cleanedRaw.includes('<h3') || (cleanedRaw.includes('<p') && cleanedRaw.includes('class='))) {
    return cleanedRaw;
  }

  // Divide o texto por quebras de linha e organiza em seções lógicas
  const lines = cleanedRaw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const sections: { title?: string; paragraphs: string[] }[] = [];
  let currentSection: { title?: string; paragraphs: string[] } = { paragraphs: [] };

  for (const line of lines) {
    if (line.startsWith('*') || line.startsWith('•') || line.startsWith('-')) {
      if (currentSection.title || currentSection.paragraphs.length > 0) {
        sections.push(currentSection);
      }
      const rawTitle = line.replace(/^[\*\•\-]\s*/, '').replace(/:$/, '').trim();
      currentSection = { title: rawTitle, paragraphs: [] };
    } else {
      currentSection.paragraphs.push(line);
    }
  }
  if (currentSection.title || currentSection.paragraphs.length > 0) {
    sections.push(currentSection);
  }

  return sections.map(sec => {
    let html = '<div class="space-y-3.5 pt-1">';
    if (sec.title) {
      html += `<h3 class="font-alfa font-normal text-[#3b4cff] text-lg md:text-xl uppercase tracking-wide flex items-center gap-2.5 mb-3">
        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background: linear-gradient(135deg, #4f66ff 0%, #b02260 55%, #e61919 100%); box-shadow: 0 0 8px rgba(79,102,255,0.45);"></span>
        ${sec.title}
      </h3>`;
    }
    for (const p of sec.paragraphs) {
      // Separa frases para que cada uma tenha sua própria linha e respiro visual
      const sentences = p.split(/(?<=[.!?])\s+(?=[A-Z0-9ÁÉÍÓÚÀÂÊÔÃÕ"“'])/).filter(Boolean);
      for (const s of sentences) {
        html += `<p class="text-gray-200 font-barlow text-lg md:text-xl leading-relaxed mb-3">${s.trim()}</p>`;
      }
    }
    html += '</div>';
    return html;
  }).join('<div class="my-6 border-b border-white/10"></div>');
}

export function Rules() {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<any>({});

  useEffect(() => {
    const fetchRules = async () => {
      try {
        const docRef = doc(db, 'system_settings', 'rules');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.blocks && data.blocks.length > 0) {
            setBlocks(normalizeRuleBlocks(data.blocks));
          } else {
            setBlocks(normalizeRuleBlocks(DEFAULT_RULES_DATA));
          }
          setConfig(data);
        } else {
          // Fallback if no custom rules
          setBlocks(normalizeRuleBlocks(DEFAULT_RULES_DATA));
        }
      } catch (error) {
        console.error('Error fetching rules:', error);
        setBlocks(normalizeRuleBlocks(DEFAULT_RULES_DATA));
      } finally {
        setLoading(false);
      }
    };
    fetchRules();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-[#3b4cff] font-alfa uppercase tracking-widest text-xl animate-pulse">
        Carregando Regras...
      </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
         title={config.seoTitle || "Regras de Convivência e Segurança"} 
         description={config.seoDescription || "Conheça as regras oficiais do Upgrade Club: público 18+, NÃO é NÃO, Dress Code Livre, proibição de celulares internos, Upgrade Boys e sem patrulhamento."} 
         keywords={config.seoKeywords}
         image={config.seoImage}
         ogTitle={config.ogTitle}
         noindex={config?.seoNoindex || false}
         ogDescription={config.ogDescription}
      />
      {/* Gradiente azul -> vermelho para os ícones da página de regras */}
      <svg width="0" height="0" className="absolute pointer-events-none opacity-0" aria-hidden="true">
        <defs>
          <linearGradient id="rg-rules-icon-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f66ff" />
            <stop offset="55%" stopColor="#b02260" />
            <stop offset="100%" stopColor="#e61919" />
          </linearGradient>
        </defs>
      </svg>

      <section className="rules-primary-font w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col gap-8">
         <PromoBannerRenderer page="regras" position="top" />
        
        {blocks.length === 0 ? (
          <div className="text-center font-barlow text-gray-500 py-20">Nenhuma regra configurada no momento.</div>
        ) : (
          blocks.map((block) => {
            const IconComponent = (PhosphorIcons as any)[block.icon] || PhosphorIcons.Info;
            return (
              <article 
                key={block.id}
                className="bg-[#080808] border border-white/10 hover:border-[#3b4cff]/60 shadow-2xl hover:shadow-[0_0_30px_rgba(59,76,255,0.18)] transition-all duration-300 p-6 md:p-10 flex flex-col gap-6 rounded-xl text-left"
              >
                  <div className="flex flex-row items-center gap-3.5 border-b border-white/10 pb-5 w-full justify-start">
                      <div className="flex items-center justify-center shrink-0">
                        <IconComponent className="w-7 h-7 md:w-9 md:h-9" weight="duotone" style={{ fill: 'url(#rg-rules-icon-grad)' }} />
                      </div>
                      <h2 className="font-alfa font-normal text-xl md:text-2xl text-white uppercase leading-snug tracking-wide">
                          {block.title}
                      </h2>
                  </div>
                  
                  <div 
                    className="text-gray-200 font-barlow text-lg md:text-xl leading-relaxed flex flex-col w-full text-left" 
                    dangerouslySetInnerHTML={{ __html: formatRuleContent(block.content) }} 
                  />
                  
                  {block.buttonText && block.buttonLink && (
                    <div className="mt-4 pt-4 border-t border-white/5 flex justify-start">
                      <Button 
                        href={block.buttonLink} 
                        className="w-full sm:w-auto !py-4 !px-8 !text-base md:!text-lg font-bold font-oswald uppercase tracking-wider !bg-black !text-[#d10a0a] border-2 border-[#d10a0a] hover:!bg-[#d10a0a] hover:!text-white transition-all duration-300 shadow-lg whitespace-nowrap"
                      >
                        {block.buttonText}
                      </Button>
                    </div>
                  )}
              </article>
            );
          })
        )}

         <PromoBannerRenderer page="regras" position="bottom" />
      </section>
    </div>
  );
}
