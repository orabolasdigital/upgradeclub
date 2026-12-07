import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as PhosphorIcons from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_POLICIES_DATA } from '../data/defaultPolicies';
import { SEO } from '../components/seo/SEO';

export function Politicas() {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<any>({});

  useEffect(() => {
    const fetchPolicies = async () => {
      try {
        const docRef = doc(db, 'system_settings', 'policies');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.blocks && data.blocks.length > 0) {
             setBlocks(data.blocks);
          } else {
             setBlocks(DEFAULT_POLICIES_DATA);
          }
          setConfig(data);
        } else {
          setBlocks(DEFAULT_POLICIES_DATA);
        }
      } catch (error) {
        console.error('Error fetching policies:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPolicies();
  }, []);

  const fadeUpVariant: any = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.175, 0.885, 0.32, 1.275] } }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-[#d10a0a] font-oswald uppercase tracking-widest text-xl animate-pulse flex items-center justify-center gap-3">
        <div className="w-5 h-5 border-2 border-[#d10a0a] border-t-transparent rounded-full animate-spin"></div>
        Carregando Políticas...
      </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
         title={config.seoTitle || "Políticas Oficiais"} 
         description={config.seoDescription || "Conheça as políticas de compra, entrada e convivência do Upgrade Club."} 
         keywords={config.seoKeywords}
         image={config.seoImage}
         ogTitle={config.ogTitle}
         noindex={config?.seoNoindex || false}
         ogDescription={config.ogDescription}
      />
      <header className="mb-8 md:mb-12 mt-16 md:mt-20 flex flex-col items-center text-center px-4 w-full pt-6">
          <h1 className="font-alfa text-[#d10a0a] uppercase text-3xl md:text-5xl lg:text-[56px] tracking-wide text-glow leading-tight mb-3">
              Políticas Oficiais
          </h1>
          <p className="font-oswald text-gray-400 text-xs md:text-sm uppercase tracking-[0.2em]">
              DOCUMENTO DE REGULAÇÃO E POLÍTICAS DO CLUBE
          </p>
      </header>
      
      <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-4 md:py-6 flex flex-col gap-6 md:gap-8 mb-20">
        
        {blocks.length === 0 ? (
          <div className="text-center font-barlow text-gray-400 py-20">Nenhum bloco configurado.</div>
        ) : (
          blocks.map((block) => {
            const IconComponent = (PhosphorIcons as any)[block.icon] || PhosphorIcons.Info;
            return (
              <motion.article 
                key={block.id}
                initial="hidden" 
                whileInView="visible" 
                viewport={{ once: true, margin: "-50px" }} 
                variants={fadeUpVariant} 
                className="bg-[#0a0a0a] border border-white/10 hover:border-[#d10a0a]/50 shadow-inner hover:shadow-[0_0_20px_rgba(209, 10, 10,0.15)] transition-all duration-300 p-6 md:p-8 flex flex-col gap-5 rounded-xl"
              >
                  <div className="flex flex-row items-center gap-3 border-b border-white/10 pb-4 w-full justify-start">
                      <div className="w-10 h-10 rounded-lg bg-[#d10a0a]/10 flex items-center justify-center shrink-0 text-[#d10a0a]">
                        <IconComponent size={24} weight="duotone" />
                      </div>
                      <h2 className="text-lg md:text-xl font-oswald md:font-alfa font-bold text-white uppercase tracking-wider">
                          {block.title}
                      </h2>
                  </div>
                  
                  <div className="text-gray-300 font-barlow text-base md:text-lg leading-relaxed flex flex-col w-full html-content space-y-3 text-left" dangerouslySetInnerHTML={{ __html: block.content }} />
              </motion.article>
            );
          })
        )}

      </section>
    </div>
  );
}

export const Policies = Politicas;
