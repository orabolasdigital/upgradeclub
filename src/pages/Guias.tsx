import React, { useEffect, useState } from 'react';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';
import { collection, query, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link } from 'react-router-dom';
import { useTranslation } from '../contexts/LanguageContext';
import { DEFAULT_CLIPPING_ITEMS, isLegacyRgClippingList } from '../data/defaultClipping';
import { mergeWithOfficialGuides } from '../data/officialGuides';

interface Guide {
  id: string;
  title: string;
  excerpt?: string;
  content: string;
  imageUrl?: string;
  createdAt: number;
  dataPublicacaoOriginal?: number;
  author?: string;
  authors?: string[];
  slug?: string;
  type: 'guide';
  category?: string;
  status?: string;
  visible?: boolean;
}

interface NewsItem {
  id: string;
  title: string;
  source: string;
  link: string;
  imageUrl: string;
  desc?: string;
  createdAt: number; // To sort with guides
  type: 'news';
}

const CLIPPING_TAB_ONLY_NOTE = true;

export function Guias() {
  const [activeTab, setActiveTab] = useState<'guias'|'clipping'>('guias');
  const [guides, setGuides] = useState<Guide[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  const { translateList, t } = useTranslation();
  const translatedGuides = translateList(guides, ['title', 'excerpt', 'category']);

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch Guides
        const q = query(collection(db, 'guides')); // removing orderBy from query to sort manually in memory
        const querySnapshot = await getDocs(q);
        const rawFirestoreGuides = querySnapshot.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<Guide, 'id' | 'type'>),
          type: 'guide' as const
        }));
        const fetchedGuides = mergeWithOfficialGuides(rawFirestoreGuides) as Guide[];

        // Fetch Clipping collection & home_config fallback
        const [homeDoc, clippingSnap] = await Promise.all([
          getDoc(doc(db, 'settings', 'home_config')),
          getDocs(collection(db, 'clipping')).catch(() => null),
        ]);
        let fetchedNews: NewsItem[] = [];

        const dbClippingItems = clippingSnap
          ? clippingSnap.docs
              .filter((d) => d.id !== '_init' && d.id !== '_schema_init')
              .map((d) => ({ id: d.id, ...(d.data() as any) }))
              .filter((n) => n.status !== 'Inativo' && Boolean(n.title))
              .sort((a, b) => Number(a.order ?? 999) - Number(b.order ?? 999))
          : [];

        if (dbClippingItems.length > 0 && !isLegacyRgClippingList(dbClippingItems)) {
          fetchedNews = dbClippingItems.map((n: any, idx: number) => ({
            id: n.id || `news_${idx}`,
            title: n.title,
            source: n.portal || n.source || '',
            link: n.url || n.link || '',
            imageUrl: n.img || n.image || '',
            desc: n.desc || '',
            createdAt: n.date ? new Date(n.date).getTime() : (n.createdAt || (Date.now() - idx * 1000)),
            type: 'news',
          }));
        }

        if (homeDoc.exists()) {
           const data = homeDoc.data();
           if (fetchedNews.length === 0 && (data.news || data.mediaLinks)) {
              const rawNews = (data.mediaLinks && Array.isArray(data.mediaLinks) && data.mediaLinks.length > 0) ? data.mediaLinks.filter((n: any) => n.status !== 'Inativo') : (data.news || []);
              if (!isLegacyRgClippingList(rawNews)) {
                fetchedNews = rawNews.map((n: any, idx: number) => ({
                   id: n.id || `news_${idx}`,
                   title: n.title,
                   source: n.portal || n.source || '',
                   link: n.url || n.link || '',
                   imageUrl: n.img || n.image || '',
                   desc: n.desc || '',
                   createdAt: n.date ? new Date(n.date).getTime() : (n.createdAt || (Date.now() - idx * 1000)),
                   type: 'news'
                }));
              }
           }
        }
        if (fetchedNews.length === 0) {
           fetchedNews = DEFAULT_CLIPPING_ITEMS.map((n, idx) => ({
              id: n.id || `news_${idx}`,
              title: n.title,
              source: n.portal,
              link: n.url,
              imageUrl: n.img,
              desc: n.desc,
              createdAt: n.date ? new Date(n.date).getTime() : (Date.now() - idx * 1000),
              type: 'news'
           }));
        }

        // Keep Guides sorted by publication/creation date and News sorted
        setGuides(fetchedGuides);
        setNews(fetchedNews.sort((a, b) => b.createdAt - a.createdAt));

      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const getSlug = (guide: Guide) => {
      if (guide.slug) return guide.slug;
      if (!guide.title) return guide.id || "";
      return guide.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  };

  return (
    <div className="w-full flex-grow flex flex-col items-center bg-black min-h-screen text-white">
      <SEO 
         title="Guias, Curiosidades e Clipping" 
         description="Tudo o que você precisa saber sobre o Upgrade Club. Guias, curiosidades, clipping e muito mais." 
      />
      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-10 md:py-20 flex flex-col items-center">
          <PromoBannerRenderer page="guias" position="top" />

          {/* TABS */}
          <div className="flex gap-4 mb-10 overflow-x-auto w-full justify-start md:justify-center border-b border-white/10 pb-2">
             <button onClick={() => setActiveTab('guias')} className={`uppercase font-oswald tracking-widest px-4 py-2 transition-colors whitespace-nowrap ${activeTab === 'guias' ? 'text-[#d10a0a] border-b-2 border-[#d10a0a]' : 'text-gray-400 hover:text-white'}`}>Curiosidades</button>
             <button onClick={() => setActiveTab('clipping')} className={`uppercase font-oswald tracking-widest px-4 py-2 transition-colors whitespace-nowrap ${activeTab === 'clipping' ? 'text-[#d10a0a] border-b-2 border-[#d10a0a]' : 'text-gray-400 hover:text-white'}`}>Clipping</button>
          </div>
          
          {loading ? (
            <div className="font-alfa text-[#d10a0a] animate-pulse">CARREGANDO...</div>
          ) : (
            <div className="w-full">
              {activeTab === 'guias' && (
                  translatedGuides.length === 0 ? (
                    <div className="font-barlow text-gray-400 text-center py-10">{t("Nenhum guia publicado ainda.")}</div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full">
                      {translatedGuides.map(item => (
                        <div key={item.id} className="bg-[#0A0A0A] border border-white/10 group hover:border-[#d10a0a]/50 transition-colors flex flex-col">
                          <div className="w-full h-48 bg-black overflow-hidden relative">
                              {item.imageUrl ? (
                                <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-[#050505]">
                                  <i className="ph ph-article text-4xl text-[#d10a0a]/30"></i>
                                </div>
                              )}
                          </div>
                          <div className="p-6 flex flex-col flex-grow">
                            <div className="font-oswald text-xs text-gray-500 mb-2 uppercase tracking-widest flex justify-between items-center">
                              <div className="flex gap-2 items-center">
                                 <span>{(item as Guide).author || (item as Guide).authors?.[0] || 'Upgrade Club'}</span>
                                 <span className="w-1 h-1 rounded-full bg-gray-500"></span>
                                 <span>{Math.max(1, Math.ceil(((item as Guide).content || '').length / 1000))} {t("min de leitura") || "min de leitura"}</span>
                              </div>
                              <span className="text-[#00ff00] font-bold">{item.category || 'CURIOSIDADES'}</span>
                            </div>
                            <h2 className="font-alfa guias-blog-title font-normal text-xl md:text-2xl uppercase mb-3 text-[#d10a0a] group-hover:text-white transition-colors leading-snug tracking-wide">{item.title}</h2>
                            <p className="font-barlow text-sm text-gray-400 line-clamp-3 mb-6 flex-grow">
                               {(item as Guide).excerpt || (item as Guide).content.replace(/<[^>]*>?/gm, '')}
                            </p>
                            <Link to={`/guias/${getSlug(item as Guide)}`} className="text-[#d10a0a] font-oswald text-sm uppercase tracking-widest text-left flex items-center gap-2 hover:text-white transition-colors mt-auto">
                              {t("LER MAIS")} <i className="ph ph-arrow-right"></i>
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
              )}

              {activeTab === 'clipping' && (
                  news.length === 0 ? (
                    <div className="font-barlow text-gray-400 text-center py-10">Nenhuma matéria de clipping publicada ainda.</div>
                  ) : (
                    <div className="flex flex-col gap-4 w-full">
                      {news.map(item => (
                        <div 
                          key={item.id} 
                          className="bg-[#0A0A0A] border border-white/10 hover:border-[#d10a0a] transition-all duration-300 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 group shadow-lg hover:shadow-[0_0_20px_rgba(209, 10, 10,0.15)]"
                        >
                          <div className="flex flex-col gap-2 flex-grow">
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="inline-flex items-center gap-1.5 font-oswald text-xs font-black tracking-widest px-3 py-1 uppercase bg-[#d10a0a] text-white shadow-[0_0_10px_rgba(209, 10, 10,0.4)]">
                                <i className="ph ph-newspaper-clipping text-sm"></i>
                                {item.source || 'Clipping'}
                              </span>
                              <span className="font-oswald text-xs text-gray-400 tracking-wider uppercase">
                                {new Date(item.createdAt).toLocaleDateString('pt-BR')}
                              </span>
                              <span className="text-[11px] font-oswald tracking-widest uppercase text-gray-500">
                                • CLIPPING OFICIAL DA IMPRENSA
                              </span>
                            </div>
                            <h2 className="font-oswald font-bold text-xl md:text-2xl uppercase text-white group-hover:text-[#d10a0a] transition-colors leading-tight">
                              &ldquo;{item.title}&rdquo;
                            </h2>
                            {item.desc && (
                              <p className="font-barlow text-sm text-gray-300 leading-relaxed max-w-4xl">
                                {item.desc}
                              </p>
                            )}
                          </div>
                          <div className="shrink-0 flex items-center">
                            <a 
                              href={(item as NewsItem).link} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="w-full md:w-auto text-[#d10a0a] font-oswald text-xs md:text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:text-white hover:bg-[#d10a0a] border border-[#d10a0a] px-6 py-3 transition-all duration-300 whitespace-nowrap bg-black/60 shadow-sm"
                            >
                              LER NO PORTAL <i className="ph ph-arrow-square-out text-base"></i>
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
              )}

            </div>
          )}

      <PromoBannerRenderer page="guias" position="bottom" />
      </div>
    </div>
  );
}
