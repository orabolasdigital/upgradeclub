import React, { useState, useEffect } from 'react';
import { BeerBottle, Brandy, Drop, Lightning, Martini, Wine, Bell, ListDashes, Fire } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { DEFAULT_MENU_DATA } from '../data/defaultMenu';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';

export function Cardapio() {
  const [menuCategories, setMenuCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const snap = await getDocs(collection(db, 'pdv_produtos'));
        let allProds = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
        
        // Filter out those not meant to be in cardapio
        // Only keep items matching the allowed categories or having the group /cardápio
        const allowedCats = ["Cervejas", "Refrigerantes", "Coquetéis", "Drinks", "Doses", "Sucos e Águas", "Águas", "Energéticos", "Serviços"];
        
        let menuProds = allProds.filter(p => {
           if (p.hideFromSite || p.ativo === false || p.oculto === true || p.status === 'inativo' || p.showOnSite === false) return false;
           
           if (allowedCats.includes(p.categoria)) return true;
           // Fallback for group
           if (p.grupo?.includes('/cardápio') && !p.grupo?.includes('/combos') && !p.grupo?.includes('/toys') && p.categoria !== 'Toys' && p.categoria !== 'Loja' && p.categoria !== 'Autorais' && p.categoria !== 'Combos') return true;
           return false;
        });

        // Group them
        const grouped: Record<string, any[]> = {};
        menuProds.forEach(p => {
           const cName = p.categoria || 'Outros';
           if (!grouped[cName]) grouped[cName] = [];
           grouped[cName].push({
               name: p.nome,
               price: `R$ ${Number(p.venda || 0).toFixed(2).replace('.', ',')}`,
               desc: p.descricao
           });
        });

        const formattedCategories = Object.keys(grouped).map(k => ({
           id: k.toLowerCase().replace(/\s+/g, '-'),
           title: k,
           icon: getIconForCat(k),
           items: grouped[k]
        }));
        
        if (formattedCategories.length > 0) {
            // Sort by predefined order
            const orderMap: Record<string, number> = {
               "Cervejas": 1,
               "Refrigerantes": 2,
               "Coquetéis": 3,
               "Drinks": 4,
               "Doses": 5,
               "Sucos e Águas": 6,
               "Águas": 6,
               "Energéticos": 7,
               "Serviços": 8
            };
            formattedCategories.sort((a, b) => (orderMap[a.title] || 99) - (orderMap[b.title] || 99));
            setMenuCategories(formattedCategories);
        } else {
           setMenuCategories(DEFAULT_MENU_DATA);
        }
      } catch (error) {
        console.error("Error fetching menu:", error);
        setMenuCategories(DEFAULT_MENU_DATA);
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, []);

  
  const getIconForCat = (catStr: string) => {
     const c = catStr.toLowerCase();
     if (c.includes('cerveja')) return 'BeerBottle';
     if (c.includes('vinho')) return 'Wine';
     if (c.includes('água') || c.includes('agua') || c.includes('suco')) return 'Drop';
     if (c.includes('energético') || c.includes('energetico')) return 'Lightning';
     if (c.includes('refri')) return 'Drop';
     if (c.includes('dose') || c.includes('shot')) return 'Brandy';
     if (c.includes('coquet')) return 'Martini';
     if (c.includes('drinq') || c.includes('drink')) return 'Wine';
     if (c.includes('servi')) return 'Bell';
     return 'Bell';
  };

  const ICONS_MAP: Record<string, React.ElementType> = {
    BeerBottle: BeerBottle,
    Wine: Wine,
    Lightning: Lightning,
    Drop: Drop,
    Fire: Fire,
    Martini: Martini,
    Brandy: Brandy,
    Bell: Bell,
    ListDashes: ListDashes
  };

  const renderPrice = (p: string | number) => {
    if (!p) return "";
    const str = String(p).trim();
    return str.startsWith('R$') ? str : `R$ ${str}`;
  };

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
         title="Cardápio Oficial" 
         description="Conheça nosso cardápio completo de drinks, porções e bebidas do Upgrade Club." 
      />

      <header className="mb-6 md:mb-10 mt-16 md:mt-20 flex flex-col items-center text-center px-4 w-full pt-6">
        <h1 className="font-alfa text-[#3b4cff] uppercase text-3xl md:text-5xl lg:text-[56px] tracking-wide text-glow leading-tight mb-3">
          Cardápio Oficial
        </h1>
        <p className="font-oswald text-gray-400 text-xs md:text-sm uppercase tracking-[0.2em]">
          DRINKS AUTORAIS, CERVEJAS, DOSES E BEBIDAS
        </p>
      </header>

      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 pb-16 flex flex-col items-center">
         <PromoBannerRenderer page="cardapio" position="top" />
            
         {loading ? (
          <div className="w-full text-center py-24 text-[#3b4cff] font-oswald uppercase tracking-widest text-lg animate-pulse flex items-center justify-center gap-3">
             <div className="w-5 h-5 border-2 border-[#3b4cff] border-t-transparent rounded-full animate-spin"></div>
             Carregando cardápio...
          </div>
        ) : (
          <div className="columns-1 md:columns-2 gap-8 md:gap-12 w-full max-w-7xl mt-4 md:mt-8">
            {menuCategories.map((cat, idx) => {
              const IconComponent = ICONS_MAP[cat.icon] || Martini;
              return (
                <div key={idx} className="w-full break-inside-avoid mb-8 md:mb-10">
                  <div className="flex justify-start items-center gap-3 mb-4 border-b border-white/10 pb-3">
                     <div className="w-10 h-10 rounded-lg bg-[#3b4cff]/15 border border-[#3b4cff]/30 flex items-center justify-center shrink-0">
                       <IconComponent size={24} weight="duotone" className="text-[#3b4cff]" />
                     </div>
                     <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase tracking-wider">{cat.title}</h2>
                  </div>
                  <div className="flex flex-col gap-2 bg-[#0a0a0a] border border-white/10 rounded-xl overflow-hidden p-2">
                    {cat.items && cat.items.map((item: any, itemIdx: number) => (
                      <div key={itemIdx} className="group flex flex-col p-3.5 md:p-4 rounded-lg hover:bg-white/5 transition-all duration-200">
                        <div className="w-full flex justify-between items-baseline gap-3">
                          <h3 className="font-oswald text-base md:text-lg text-white uppercase tracking-wide group-hover:text-[#3b4cff] transition-colors font-bold">
                            {item.name}
                          </h3>
                          <div className="flex-grow border-b border-dashed border-white/15 relative -top-1 opacity-40"></div>
                          <span className="font-oswald text-base md:text-lg text-[#d10a0a] font-bold whitespace-nowrap">
                            {renderPrice(item.price)}
                          </span>
                        </div>
                        {item.desc && (
                          <p className="font-barlow text-gray-300 text-sm md:text-base mt-1.5 leading-relaxed">
                            {item.desc}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <PromoBannerRenderer page="cardapio" position="bottom" />
      </div>
    </div>
  );
}

export const Menu = Cardapio;
