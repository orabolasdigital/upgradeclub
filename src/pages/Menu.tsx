import React, { useState, useEffect } from 'react';
import { BeerBottle, Brandy, Drop, Lightning, Martini, Wine, Bell, ListDashes, Fire } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { DEFAULT_MENU_DATA } from '../data/defaultMenu';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';

export function Menu() {
  const [menuCategories, setMenuCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const snap = await getDocs(collection(db, 'pdv_produtos'));
        let allProds = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
        
        // Filter out those not meant to be in cardapio
        // Only keep items matching the allowed categories or having the group /cardápio
        // The allowed categories for drinks/cardápio:
        const allowedCats = ["Cervejas", "Refrigerantes", "Coquetéis", "Drinks", "Doses", "Águas", "Energéticos", "Serviços"];
        
        let menuProds = allProds.filter(p => {
           if (p.hideFromSite) return false;
           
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
     if (c.includes('água') || c.includes('agua')) return 'Drop';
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

  return (
    <div className="w-full flex-grow flex flex-col items-center">
      <SEO 
         title="Cardápio" 
         description="Conheça nosso cardápio completo de drinks, porções e bebidas." 
      />
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
         <PromoBannerRenderer page="cardapio" position="top" />
            
         {loading ? (
          <div className="w-full text-center mt-24 text-[#d10a0a] font-barlow uppercase tracking-widest">
             Carregando cardápio...
          </div>
        ) : (
          <div className="columns-1 md:columns-2 gap-12 w-full max-w-7xl mt-8 md:mt-12">
            {menuCategories.map((cat, idx) => {
              const IconComponent = ICONS_MAP[cat.icon] || Martini;
              return (
                <div key={idx} className="w-full break-inside-avoid mb-12">
                  <div className="flex justify-center md:justify-start items-center gap-3 mb-6 border-b border-[#d10a0a]/20 pb-4">
                     <IconComponent size={32} weight="duotone" className="text-[#d10a0a]" />
                     <h2 className="font-barlow font-bold text-2xl md:text-3xl text-[#d10a0a] uppercase tracking-wide">{cat.title}</h2>
                  </div>
                  <div className="flex flex-col gap-0 border border-white/5 bg-[#0a0a0a] rounded-sm overflow-hidden">
                    {cat.items && cat.items.map((item: any, itemIdx: number) => (
                      <div key={itemIdx} className="group flex flex-col p-4 border-b border-white/5 last:border-b-0 hover:bg-[#1a1a1a] transition-colors duration-300">
                        <div className="w-full flex justify-between items-baseline gap-4">
                          <h3 className="font-oswald text-base md:text-lg text-white uppercase tracking-wide group-hover:text-[#d10a0a] transition-colors">
                            {item.name}
                          </h3>
                          <div className="flex-grow border-b border-dashed border-white/20 relative -top-1 opacity-50"></div>
                          <span className="font-oswald text-lg text-[#d10a0a] font-bold whitespace-nowrap">
                            R$ {item.price}
                          </span>
                        </div>
                        {item.desc && (
                          <p className="font-barlow text-gray-500 text-sm mt-1 uppercase">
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
