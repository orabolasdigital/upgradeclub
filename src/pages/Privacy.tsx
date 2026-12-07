import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as PhosphorIcons from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_PRIVACY_DATA } from '../data/defaultPrivacy';
import { SEO } from '../components/seo/SEO';

export function Privacy() {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<any>({});

  useEffect(() => {
    const fetchPrivacy = async () => {
      try {
        const docRef = doc(db, 'system_settings', 'privacy');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.blocks && data.blocks.length > 0) {
            setBlocks(data.blocks);
          } else {
            setBlocks(DEFAULT_PRIVACY_DATA);
          }
          setConfig(data);
        } else {
          setBlocks(DEFAULT_PRIVACY_DATA);
        }
      } catch (error) {
        console.error('Error fetching privacy:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPrivacy();
  }, []);

  const fadeUpVariant: any = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.175, 0.885, 0.32, 1.275] } }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-[#d10a0a] font-alfa uppercase tracking-widest text-xl animate-pulse">
        Carregando Termos...
      </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
         title={config.seoTitle || "Política de Privacidade"} 
         description={config.seoDescription || "Termos e políticas de privacidade do Upgrade Club."} 
         keywords={config.seoKeywords}
         image={config.seoImage}
         ogTitle={config.ogTitle}
         noindex={config?.seoNoindex || false}
         ogDescription={config.ogDescription}
      />
      <header className="mb-8 md:mb-12 mt-20 md:mt-24 flex flex-col items-center text-center px-4 w-full pt-10">
          <h1 className="font-alfa text-[#d10a0a] uppercase text-3xl md:text-5xl lg:text-[64px] tracking-wide text-glow leading-tight mb-4 md:mb-6">
              Termos e Privacidade
          </h1>
          <p className="font-oswald text-rg-gray text-xs md:text-sm uppercase tracking-[0.2em]">
              Sua segurança em primeiro lugar
          </p>
      </header>
      
      <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-4 md:py-10 flex flex-col gap-8 mb-20">
        
        {blocks.length === 0 ? (
          <div className="text-center font-barlow text-gray-500 py-20">Nenhum bloco configurado.</div>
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
                className="bg-rg-card border border-white/10 hover:border-[#d10a0a]/50 shadow-inner hover:shadow-[0_0_20px_rgba(209, 10, 10,0.15)] transition-all duration-300 p-8 flex flex-col gap-6 rounded-md"
              >
                  <div className="flex flex-row items-center gap-3 border-b border-white/10 pb-4 w-full justify-start">
                      <div className="flex items-center justify-center shrink-0 text-[#d10a0a]">
                        <IconComponent className="w-6 h-6 md:w-8 md:h-8" weight="duotone" />
                      </div>
                      <h2 className="text-xl md:text-2xl font-barlow font-bold text-white uppercase leading-none tracking-wide">
                          {block.title}
                      </h2>
                  </div>
                  
                  <div className="text-gray-300 font-barlow text-base md:text-lg leading-relaxed flex flex-col w-full html-content text-justify" dangerouslySetInnerHTML={{ __html: block.content }} />
              </motion.article>
            );
          })
        )}

      </section>
    </div>
  );
}
