import React, { useEffect, useMemo, useState } from 'react';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { StoreCheckoutModal } from '../components/StoreCheckoutModal';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';
import {
  STORE_EXAMPLE_PRODUCTS,
  belongsToStoreGroup,
  isStoreProductRecord,
  seedStoreExampleProductsIfNeeded
} from '../data/officialStoreCatalog';
import {
  ShoppingBag,
  ShoppingCart,
  MagnifyingGlass,
  Plus,
  Minus,
  Trash,
  X,
  Package,
  ArrowRight,
  Check
} from '@phosphor-icons/react';

interface StoreCatalogProduct {
  id: string;
  nome: string;
  descricao?: string;
  categoria?: string;
  embalagem?: string;
  especificacao?: string;
  variacoes?: string;
  venda: number;
  imagem?: string;
  image?: string;
  imagemPDV?: string;
  estoqueAtual?: number;
  tipo_produto?: string;
  grupo?: string;
  ativo?: boolean;
  oculto?: boolean;
  status?: string;
  showOnSite?: boolean;
  deletedPlaceholder?: boolean;
}

interface CartItem {
  cartKey: string;
  id: string;
  name: string;
  title: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  image: string;
}

export function Loja() {
  const [loading, setLoading] = useState(true);
  const [storeConfig, setStoreConfig] = useState<any>(null);
  const [shippingConfig, setShippingConfig] = useState<any>(null);
  const [products, setProducts] = useState<StoreCatalogProduct[]>([]);

  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchStoreData();
  }, []);

  const fetchStoreData = async () => {
    try {
      const [configSnap, shippingSnap, produtosSnap, lojaSnap] = await Promise.all([
        getDoc(doc(db, 'system_settings', 'store-config')),
        getDoc(doc(db, 'system_settings', 'store_shipping')),
        getDocs(collection(db, 'pdv_produtos')),
        getDocs(collection(db, 'loja'))
      ]);

      const configData = configSnap.exists() ? configSnap.data() : {};
      if (configSnap.exists()) {
        setStoreConfig(configData);
      }

      if (shippingSnap.exists() && shippingSnap.data().shipping) {
        setShippingConfig(shippingSnap.data().shipping);
      }

      const lojaMap = new Map<string, StoreCatalogProduct & { updatedAt?: number }>();
      lojaSnap.docs.forEach(d => {
        if (d.id === '_schema_init' || d.id === '_init') return;
        const raw = d.data() as any;
        if (!raw || raw.deletedPlaceholder || !raw.nome) return;
        lojaMap.set(d.id, {
          id: d.id,
          ...raw,
          grupo: raw.grupo || '/loja',
          ativo: raw.ativo ?? true,
          showOnSite: raw.showOnSite ?? true
        });
      });

      const mergedMap = new Map<string, StoreCatalogProduct & { updatedAt?: number }>();
      lojaMap.forEach((item, id) => {
        mergedMap.set(id, item);
      });

      produtosSnap.docs.forEach(d => {
        const item = { id: d.id, ...(d.data() as any) } as StoreCatalogProduct & { updatedAt?: number };
        if (!belongsToStoreGroup(item) && !lojaMap.has(d.id)) return;
        if (item.deletedPlaceholder) {
          mergedMap.delete(d.id);
          return;
        }
        const existingLoja = mergedMap.get(d.id);
        if (!existingLoja || Number(item.updatedAt || 0) >= Number(existingLoja.updatedAt || 0)) {
          mergedMap.set(d.id, item);
        }
      });

      let loadedProducts: StoreCatalogProduct[];
      if (mergedMap.size === 0 && configData?.examplesSeeded !== true) {
        void seedStoreExampleProductsIfNeeded();
        loadedProducts = STORE_EXAMPLE_PRODUCTS as StoreCatalogProduct[];
      } else {
        loadedProducts = Array.from(mergedMap.values())
          .filter(p => isStoreProductRecord(p))
          .sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
      }

      setProducts(loadedProducts);

      const initialVariants: Record<string, string> = {};
      loadedProducts.forEach(p => {
        const opts = parseVariants(p.variacoes);
        if (opts.length > 0) {
          initialVariants[p.id] = opts[0];
        }
      });
      setSelectedVariants(initialVariants);
    } catch (err) {
      console.error('Erro ao carregar loja:', err);
    } finally {
      setLoading(false);
    }
  };

  const parseVariants = (raw?: string): string[] => {
    if (!raw || typeof raw !== 'string') return [];
    return raw
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  };

  const categories = useMemo(() => {
    const cats = Array.from(
      new Set(
        products
          .map(p => (p.categoria || '').trim())
          .filter(c => c && c.toLowerCase() !== 'loja')
      )
    );
    return cats.length > 0 ? ['Todos', ...cats] : [];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter(p => {
      if (selectedCategory !== 'Todos' && (p.categoria || '').trim() !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        (p.nome || '').toLowerCase().includes(q) ||
        (p.descricao || '').toLowerCase().includes(q) ||
        (p.categoria || '').toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchTerm]);

  const handleAddToCart = (product: StoreCatalogProduct, openCartDrawer = false) => {
    const variants = parseVariants(product.variacoes);
    const chosenVariant = variants.length > 0
      ? selectedVariants[product.id] || variants[0]
      : (product.embalagem || product.especificacao || 'Padrão');

    const cartKey = `${product.id}__${chosenVariant}`;
    const img = product.imagem || product.image || product.imagemPDV || '';
    const displayName = variants.length > 0 ? `${product.nome} (${chosenVariant})` : product.nome;

    setCart(prev => {
      const existing = prev.find(item => item.cartKey === cartKey);
      if (existing) {
        return prev.map(item =>
          item.cartKey === cartKey ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          cartKey,
          id: product.id,
          name: displayName,
          title: displayName,
          price: Number(product.venda || 0),
          quantity: 1,
          size: chosenVariant,
          color: '',
          image: img
        }
      ];
    });

    setAddedFeedbackId(product.id);
    setTimeout(() => {
      setAddedFeedbackId(curr => (curr === product.id ? null : curr));
    }, 1500);

    if (openCartDrawer) {
      setIsCartOpen(true);
    }
  };

  const updateCartQuantity = (cartKey: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item =>
          item.cartKey === cartKey ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter(item => item.quantity > 0)
    );
  };

  const removeFromCart = (cartKey: string) => {
    setCart(prev => prev.filter(item => item.cartKey !== cartKey));
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  if (loading) {
    return (
      <div className="w-full flex-grow flex items-center justify-center bg-rg-black text-[#3b4cff] font-alfa text-xl uppercase animate-pulse pt-32 pb-32">
        Carregando Loja...
      </div>
    );
  }

  const pageTitle = storeConfig?.pageTitle?.trim() || 'LOJA';
  const pageSubtitle = storeConfig?.pageSubtitle?.trim() || '';

  return (
    <div className="w-full flex-grow flex flex-col items-center bg-rg-black min-h-[75vh] loja-primary-font">
      <SEO
        title={storeConfig?.seoTitle || 'Loja | Upgrade Club'}
        description={storeConfig?.seoDescription || 'Produtos exclusivos disponíveis na loja do Upgrade Club.'}
        keywords={storeConfig?.seoKeywords || 'loja upgrade club, produtos upgrade club'}
        noindex={storeConfig?.seoNoindex}
        ogTitle={storeConfig?.ogTitle || 'Loja | Upgrade Club'}
        ogDescription={storeConfig?.ogDescription}
        image={storeConfig?.seoImage}
      />

      <header className="mb-8 md:mb-12 mt-16 md:mt-20 flex flex-col items-center text-center px-4 w-full pt-6">
        <h1 className="font-alfa font-normal text-[#3b4cff] uppercase text-3xl md:text-5xl lg:text-[56px] tracking-wide text-glow leading-tight mb-3">
          {pageTitle}
        </h1>
        {pageSubtitle && (
          <p className="font-oswald text-gray-400 text-xs md:text-sm uppercase tracking-[0.2em] max-w-2xl">
            {pageSubtitle}
          </p>
        )}
      </header>

      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8">
        <PromoBannerRenderer page="loja" position="top" />
      </div>

      {/* ÁREA PRINCIPAL DOS PRODUTOS */}
      <section className="w-full max-w-7xl mx-auto px-4 lg:px-8 pb-24 flex-grow">
        {products.length === 0 ? (
          <div className="w-full min-h-[36vh]" />
        ) : (
          <div className="space-y-8">
            {/* FILTROS & BUSCA QUANDO HÁ PRODUTOS */}
            {(categories.length > 0 || products.length >= 4) && (
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 border-b border-white/10 pb-5">
                {categories.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {categories.map(cat => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-4 py-2 rounded-lg font-oswald text-xs uppercase tracking-widest transition-all cursor-pointer border ${
                          selectedCategory === cat
                            ? 'bg-[#d10a0a] border-[#d10a0a] text-white font-bold'
                            : 'bg-[#02040a] border-white/15 text-gray-300 hover:border-white/40 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div />
                )}

                {products.length >= 4 && (
                  <div className="relative w-full md:w-72">
                    <MagnifyingGlass size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      placeholder="Buscar produto..."
                      className="w-full bg-[#02040a] border border-white/15 focus:border-[#d10a0a] rounded-lg pl-10 pr-8 py-2.5 text-sm text-white placeholder-gray-500 outline-none font-barlow"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* GRID DE BOXES DE PRODUTOS */}
            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center text-gray-400 font-barlow">
                Nenhum produto encontrado para este filtro.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {filteredProducts.map(product => {
                  const imgUrl = product.imagem || product.image || product.imagemPDV || '';
                  const variants = parseVariants(product.variacoes);
                  const isOutOfStock =
                    product.tipo_produto !== 'Retornável' &&
                    product.estoqueAtual !== undefined &&
                    Number(product.estoqueAtual) <= 0;
                  const spec = product.embalagem || product.especificacao || '';
                  const showSpec = spec && spec.toLowerCase() !== 'unidade';
                  const isAdded = addedFeedbackId === product.id;

                  return (
                    <article
                      key={product.id}
                      className="bg-[#02040a] border border-white/15 hover:border-[#d10a0a]/60 rounded-[14px] overflow-hidden flex flex-col justify-between transition-all duration-300 group shadow-lg"
                    >
                      {/* IMAGEM DO PRODUTO */}
                      <div>
                        <div className="relative aspect-[4/3] w-full bg-black/80 overflow-hidden border-b border-white/10">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={product.nome}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-600">
                              <Package size={48} weight="duotone" />
                            </div>
                          )}

                          {product.categoria && product.categoria.toLowerCase() !== 'loja' && (
                            <span className="absolute top-3 left-3 bg-black/80 border border-white/15 text-gray-200 font-oswald text-[10px] uppercase tracking-widest px-2.5 py-1 rounded">
                              {product.categoria}
                            </span>
                          )}

                          {isOutOfStock && (
                            <span className="absolute top-3 right-3 bg-[#d10a0a] text-white font-oswald text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded">
                              Esgotado
                            </span>
                          )}
                        </div>

                        {/* DETALHES DO PRODUTO */}
                        <div className="p-5 space-y-2.5 text-left">
                          <h2 className="font-alfa font-normal text-lg md:text-xl text-white uppercase tracking-wide leading-snug">
                            {product.nome}
                          </h2>

                          {showSpec && (
                            <p className="font-oswald text-xs uppercase tracking-wider text-gray-400">
                              {spec}
                            </p>
                          )}

                          {product.descricao && (
                            <p className="font-barlow text-sm text-gray-400 leading-relaxed line-clamp-3">
                              {product.descricao}
                            </p>
                          )}

                          {variants.length > 0 && (
                            <div className="pt-2 space-y-1.5">
                              <span className="block font-oswald text-[10px] uppercase tracking-widest text-gray-400">
                                Opção:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {variants.map(opt => {
                                  const activeOpt = (selectedVariants[product.id] || variants[0]) === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        setSelectedVariants(prev => ({ ...prev, [product.id]: opt }))
                                      }
                                      className={`px-2.5 py-1 rounded text-xs font-oswald uppercase tracking-wider border transition-colors cursor-pointer ${
                                        activeOpt
                                          ? 'bg-[#d10a0a] border-[#d10a0a] text-white font-bold'
                                          : 'bg-black/60 border-white/15 text-gray-300 hover:border-white/40'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* PREÇO + AÇÃO */}
                      <div className="px-5 pb-5 pt-3 border-t border-white/10 flex flex-col gap-3">
                        <div className="flex items-baseline justify-between">
                          <span className="font-oswald text-xs uppercase tracking-widest text-gray-400">
                            Valor
                          </span>
                          <span className="font-oswald text-2xl font-bold text-white">
                            R$ {Number(product.venda || 0).toFixed(2).replace('.', ',')}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => handleAddToCart(product, false)}
                          className={`w-full py-3 px-4 rounded-[10px] font-oswald text-xs uppercase tracking-widest font-bold transition-all flex items-center justify-center gap-2 ${
                            isOutOfStock
                              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                              : isAdded
                              ? 'bg-emerald-600 text-white cursor-pointer'
                              : 'bg-[#d10a0a] hover:bg-[#b00808] text-white cursor-pointer'
                          }`}
                        >
                          {isOutOfStock ? (
                            <span>Indisponível</span>
                          ) : isAdded ? (
                            <>
                              <Check size={16} weight="bold" />
                              <span>Adicionado</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag size={16} weight="bold" />
                              <span>Adicionar ao Carrinho</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* BARRA FLUTUANTE DO CARRINHO */}
      {cartCount > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl">
          <div className="bg-[#050812] border border-[#d10a0a] rounded-xl px-5 py-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.9)] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="flex items-center gap-3 text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-[#d10a0a] text-white flex items-center justify-center shrink-0">
                <ShoppingCart size={20} weight="fill" />
              </div>
              <div>
                <div className="font-oswald text-xs uppercase tracking-widest text-gray-300">
                  {cartCount} {cartCount === 1 ? 'item no carrinho' : 'itens no carrinho'}
                </div>
                <div className="font-oswald text-lg font-bold text-white">
                  R$ {cartTotal.toFixed(2).replace('.', ',')}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald text-xs uppercase tracking-widest font-bold px-5 py-3 rounded-[10px] transition-colors flex items-center gap-2 cursor-pointer shrink-0"
            >
              <span>Ver Carrinho</span>
              <ArrowRight size={15} weight="bold" />
            </button>
          </div>
        </div>
      )}

      {/* GAVETA DO CARRINHO */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
          <div className="relative z-10 w-full max-w-md bg-[#050812] border-l border-white/15 h-full flex flex-col text-white">
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingCart size={20} className="text-[#d10a0a]" weight="fill" />
                <h3 className="font-alfa font-normal text-lg uppercase tracking-wider">Seu Carrinho</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center text-gray-400 font-barlow py-12">
                  Seu carrinho está vazio.
                </div>
              ) : (
                cart.map(item => (
                  <div
                    key={item.cartKey}
                    className="bg-black/60 border border-white/10 rounded-xl p-3.5 flex items-center gap-3.5"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 object-cover rounded-lg border border-white/10 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg border border-white/10 bg-zinc-900 flex items-center justify-center text-gray-600 shrink-0">
                        <Package size={24} />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <h4 className="font-alfa font-normal text-sm text-white uppercase truncate">
                        {item.name}
                      </h4>
                      <div className="font-oswald text-sm text-[#d10a0a] font-bold mt-0.5">
                        R$ {(item.price * item.quantity).toFixed(2).replace('.', ',')}
                      </div>

                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.cartKey, -1)}
                          className="w-7 h-7 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="font-mono text-xs px-1">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.cartKey, 1)}
                          className="w-7 h-7 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.cartKey)}
                      className="text-gray-500 hover:text-red-400 p-1.5 cursor-pointer"
                      title="Remover"
                    >
                      <Trash size={18} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-white/10 space-y-4 bg-black/60">
                <div className="flex items-center justify-between">
                  <span className="font-oswald text-xs uppercase tracking-widest text-gray-400">
                    Total
                  </span>
                  <span className="font-oswald text-2xl font-bold text-white">
                    R$ {cartTotal.toFixed(2).replace('.', ',')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    setIsCheckoutOpen(true);
                  }}
                  className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald text-sm uppercase tracking-widest font-bold py-3.5 px-6 rounded-[10px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Finalizar Compra</span>
                  <ArrowRight size={16} weight="bold" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CHECKOUT */}
      {isCheckoutOpen && (
        <StoreCheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          cartItems={cart}
          shippingConfig={shippingConfig}
          onClearCart={() => {
            setCart([]);
            setIsCheckoutOpen(false);
          }}
        />
      )}
    </div>
  );
}
