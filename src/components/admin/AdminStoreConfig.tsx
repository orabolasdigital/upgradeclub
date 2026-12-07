import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, Image, TShirt, Tag, Clock, Globe, ArrowSquareOut, CheckCircle } from '@phosphor-icons/react';
import { ImageInput } from './ImageInput';
import { AdminHeader } from './ui/AdminHeader';

import { INITIAL_OFFICIAL_PRODUCTS, INITIAL_OFFICIAL_ESTAMPAS } from '../loja/storeConstants';
import { RGPrintGraphic } from '../loja/RGPrintGraphic';

export const INITIAL_STORE_PRODUCTS = INITIAL_OFFICIAL_PRODUCTS;
export const INITIAL_ESTAMPAS = INITIAL_OFFICIAL_ESTAMPAS;

export function AdminStoreConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'produtos' | 'estampas' | 'prazos' | 'seo'>('produtos');
  const [products, setProducts] = useState<any[]>(INITIAL_STORE_PRODUCTS);
  const [estampas, setEstampas] = useState<any[]>(INITIAL_ESTAMPAS);
  const [prazoRetiradaDias, setPrazoRetiradaDias] = useState<number>(3);
  const [mensagemRetirada, setMensagemRetirada] = useState<string>(
    'Retirada no RG Bar Club disponível em até 3 dias úteis após a aprovação do pedido. Apresente o código da compra na recepção.'
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState<any>({});

  const [deletingProductIndex, setDeletingProductIndex] = useState<number | null>(null);
  const [deletingEstampaIndex, setDeletingEstampaIndex] = useState<number | null>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const docRef = doc(db, 'system_settings', 'store_products');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProducts(data.products && data.products.length > 0 ? data.products : INITIAL_STORE_PRODUCTS);
        setEstampas(data.estampas && data.estampas.length > 0 ? data.estampas : INITIAL_ESTAMPAS);
        setPrazoRetiradaDias(data.prazoRetiradaDias ?? 3);
        if (data.mensagemRetirada) setMensagemRetirada(data.mensagemRetirada);
        setFormData({
          seoTitle: data.seoTitle || '',
          seoDescription: data.seoDescription || '',
          seoKeywords: data.seoKeywords || '',
          seoImage: data.seoImage || '',
          seoNoindex: data.seoNoindex || false,
          ogTitle: data.ogTitle || '',
          ogDescription: data.ogDescription || ''
        });
      } else {
        setProducts(INITIAL_STORE_PRODUCTS);
        setEstampas(INITIAL_ESTAMPAS);
      }
    } catch (error) {
      console.error('Error fetching store config:', error);
      setProducts(INITIAL_STORE_PRODUCTS);
      setEstampas(INITIAL_ESTAMPAS);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const payload = {
        products,
        estampas,
        prazoRetiradaDias: Number(prazoRetiradaDias) || 3,
        mensagemRetirada,
        seoTitle: formData.seoTitle || '',
        seoDescription: formData.seoDescription || '',
        seoKeywords: formData.seoKeywords || '',
        seoImage: formData.seoImage || '',
        seoNoindex: formData.seoNoindex || false,
        ogTitle: formData.ogTitle || '',
        ogDescription: formData.ogDescription || '',
        updatedAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'system_settings', 'store_products'), JSON.parse(JSON.stringify(payload)), { merge: true });
      setMessage('✅ Configurações da Loja salvas com sucesso!');
      setTimeout(() => setMessage(''), 4000);
    } catch (error) {
      console.error('Erro ao salvar loja:', error);
      setMessage('❌ Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreDefaults = () => {
    if (!window.confirm('Restaurar produtos e estampas padrão (Camiseta R$ 99, Boné R$ 68, Pochete R$ 73)?')) return;
    setProducts(INITIAL_STORE_PRODUCTS);
    setEstampas(INITIAL_ESTAMPAS);
    setPrazoRetiradaDias(3);
  };

  // Funções de manipulação de produtos
  const updateProduct = (index: number, field: string, value: any) => {
    const list = [...products];
    list[index] = { ...list[index], [field]: value };
    setProducts(list);
  };

  // Funções de manipulação de estampas
  const addEstampa = () => {
    const novaEstampa = {
      id: `est_${Date.now()}`,
      name: `Nova Estampa ${estampas.length + 1}`,
      imageUrl: '',
      ativo: true
    };
    setEstampas([...estampas, novaEstampa]);
  };

  const updateEstampa = (index: number, field: string, value: any) => {
    const list = [...estampas];
    list[index] = { ...list[index], [field]: value };
    setEstampas(list);
  };

  const removeEstampa = (index: number) => {
    const list = [...estampas];
    list.splice(index, 1);
    setEstampas(list);
    setDeletingEstampaIndex(null);
  };

  if (loading) return <div className="p-6 text-white font-oswald uppercase">Carregando painel da loja...</div>;

  return (
    <div className="space-y-6">
      <AdminHeader title="Loja Oficial & Customizador" onBack={onBack} onSave={handleSave} saving={saving}>
        <Button
          onClick={handleRestoreDefaults}
          disabled={saving}
          variant="outline"
          className="px-4 py-2 border-[#d10a0a] text-[#d10a0a] hover:bg-[#d10a0a]/10 rounded-none font-oswald uppercase tracking-widest text-xs transition-colors"
        >
          Restaurar Padrão
        </Button>
      </AdminHeader>

      {message && (
        <div className={`p-4 text-sm font-bold rounded ${message.includes('Erro') ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-green-500/20 text-green-400 border border-green-500/30'}`}>
          {message}
        </div>
      )}

      {/* TABS DE NAVEGAÇÃO DO ADMIN */}
      <div className="flex border-b border-white/10 gap-2 bg-[#0A0A0A] p-2 rounded">
        <button
          onClick={() => setActiveTab('produtos')}
          className={`flex items-center gap-2 px-5 py-2.5 font-oswald text-xs uppercase tracking-widest transition-colors rounded ${
            activeTab === 'produtos' ? 'bg-[#d10a0a] text-white font-bold' : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <TShirt size={16} /> 1. Produtos Oficiais ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('estampas')}
          className={`flex items-center gap-2 px-5 py-2.5 font-oswald text-xs uppercase tracking-widest transition-colors rounded ${
            activeTab === 'estampas' ? 'bg-[#d10a0a] text-white font-bold' : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Image size={16} /> 2. Estampas PNG ({estampas.length})
        </button>
        <button
          onClick={() => setActiveTab('prazos')}
          className={`flex items-center gap-2 px-5 py-2.5 font-oswald text-xs uppercase tracking-widest transition-colors rounded ${
            activeTab === 'prazos' ? 'bg-[#d10a0a] text-white font-bold' : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Clock size={16} /> 3. Retirada & Prazos
        </button>
        <button
          onClick={() => setActiveTab('seo')}
          className={`flex items-center gap-2 px-5 py-2.5 font-oswald text-xs uppercase tracking-widest transition-colors rounded ${
            activeTab === 'seo' ? 'bg-[#d10a0a] text-white font-bold' : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Globe size={16} /> 4. SEO & Compartilhamento
        </button>
      </div>

      {/* ABA 1: PRODUTOS */}
      {activeTab === 'produtos' && (
        <div className="space-y-6">
          <div className="bg-[#111] p-4 border border-white/10 rounded flex justify-between items-center">
            <div>
              <h3 className="font-oswald text-base text-white uppercase tracking-wider">Produtos do Customizador</h3>
              <p className="text-xs text-gray-400">Configure os 3 itens principais da loja (Camiseta R$ 99, Boné R$ 68, Pochete Slim R$ 73).</p>
            </div>
            <span className="text-xs bg-[#d10a0a]/20 text-[#d10a0a] border border-[#d10a0a]/30 px-3 py-1 rounded font-oswald uppercase font-bold">
              3 Itens Fixos
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {products.map((item, idx) => (
              <div key={item.id} className="bg-[#0c0c0c] border border-white/10 rounded-lg p-5 flex flex-col justify-between gap-4 relative shadow-lg">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-3">
                      {item.icon ? (
                        <img src={item.icon} alt={item.name} className="w-10 h-10 object-contain bg-white/5 p-1 rounded" />
                      ) : (
                        <div className="w-10 h-10 bg-[#d10a0a]/20 flex items-center justify-center rounded text-[#d10a0a]">
                          <TShirt size={22} />
                        </div>
                      )}
                      <div>
                        <span className="text-[10px] font-oswald uppercase text-gray-500 tracking-widest block">{item.id.toUpperCase()}</span>
                        <h4 className="font-oswald text-white text-base font-bold uppercase">{item.name}</h4>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Nome de Exibição</label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateProduct(idx, 'name', e.target.value)}
                      className="w-full bg-black border border-white/15 focus:border-[#d10a0a] text-white px-3 py-2 text-sm rounded outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Preço (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={item.price}
                        onChange={(e) => updateProduct(idx, 'price', Number(e.target.value))}
                        className="w-full bg-black border border-white/15 focus:border-[#d10a0a] text-[#d10a0a] font-bold px-3 py-2 text-sm rounded outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Estoque</label>
                      <input
                        type="number"
                        value={item.stock ?? 100}
                        onChange={(e) => updateProduct(idx, 'stock', Number(e.target.value))}
                        className="w-full bg-black border border-white/15 focus:border-[#d10a0a] text-white px-3 py-2 text-sm rounded outline-none"
                        min="0"
                      />
                    </div>
                  </div>

                  {/* CORES */}
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Cores Permitidas</label>
                    <div className="flex gap-2">
                      {item.colors?.map((c: string) => (
                        <span
                          key={c}
                          className="px-2.5 py-1 text-xs rounded font-oswald uppercase font-bold flex items-center gap-1.5 border border-white/20"
                          style={{
                            backgroundColor: c.toLowerCase() === 'laranja' ? '#d10a0a' : '#111',
                            color: c.toLowerCase() === 'laranja' ? '#000' : '#fff'
                          }}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/40"
                            style={{ backgroundColor: c.toLowerCase() === 'laranja' ? '#d10a0a' : '#000' }}
                          />
                          {c}
                        </span>
                      ))}
                    </div>
                    <span className="text-[10px] text-gray-500 mt-1 block">
                      {item.id === 'pochete' ? 'Apenas Preto conforme diretriz.' : 'Preto e Laranja disponíveis.'}
                    </span>
                  </div>

                  {/* TAMANHOS */}
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Grade de Tamanhos</label>
                    <div className="flex gap-1.5 flex-wrap">
                      {item.sizes?.map((s: string) => (
                        <span key={s} className="px-2 py-0.5 bg-white/10 text-white rounded text-xs font-oswald uppercase font-bold">
                          {s}
                        </span>
                      ))}
                    </div>
                    <span className="text-[10px] text-gray-500 mt-1 block">
                      {item.id === 'camiseta' ? 'Camiseta: P, M, G, GG' : 'Tamanho Único'}
                    </span>
                  </div>

                  {/* DESCRIÇÃO */}
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Descrição</label>
                    <textarea
                      value={item.description || ''}
                      onChange={(e) => updateProduct(idx, 'description', e.target.value)}
                      rows={2}
                      className="w-full bg-black border border-white/15 focus:border-[#d10a0a] text-gray-300 px-3 py-2 text-xs rounded outline-none resize-none font-barlow"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex justify-between items-center text-xs text-gray-400">
                  <span>Permite estampa: <strong className="text-green-400">SIM</strong></span>
                  <span className="text-[#d10a0a] font-bold">R$ {Number(item.price || 0).toFixed(2).replace('.', ',')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 2: ESTAMPAS PERSONALIZADAS */}
      {activeTab === 'estampas' && (
        <div className="space-y-6">
          <div className="bg-[#111] p-4 border border-white/10 rounded flex flex-col md:flex-row justify-between md:items-center gap-3">
            <div>
              <h3 className="font-oswald text-base text-white uppercase tracking-wider">Estampas Oficiais (PNG Fundo Transparente)</h3>
              <p className="text-xs text-gray-400">
                Cadastre os links das imagens em PNG com fundo transparente. Os clientes poderão selecionar qualquer uma delas no customizador da loja.
              </p>
            </div>
            <button
              onClick={addEstampa}
              className="bg-[#d10a0a] hover:bg-[#b00808] text-white px-4 py-2 rounded font-oswald uppercase text-xs font-bold flex items-center gap-2 transition-colors self-start md:self-auto"
            >
              <Plus size={16} weight="bold" /> Adicionar Estampa
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {estampas.map((est, idx) => (
              <div key={est.id || idx} className="bg-[#0c0c0c] border border-white/10 rounded-lg p-4 space-y-4 relative group">
                <div className="flex gap-4 items-start">
                  {/* PREVIEW EM FUNDO TRANSPARENTE / CONTRASTE */}
                  <div
                    className="w-28 h-24 rounded border border-white/20 shrink-0 flex items-center justify-center p-2 relative overflow-hidden bg-black/70"
                    style={{
                      backgroundImage: `radial-gradient(rgba(255,255,255,0.08) 1px, transparent 0)`,
                      backgroundSize: '8px 8px'
                    }}
                  >
                    {est.imageUrl ? (
                      <img src={est.imageUrl} alt={est.name} className="max-w-full max-h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]" />
                    ) : (
                      <div className="w-full">
                        <RGPrintGraphic text={est.text || est.name} itemColor="Preto" className="w-full" showSecondary={true} />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div>
                      <label className="block text-[11px] font-oswald text-gray-400 uppercase mb-0.5">Palavra / Nome da Estampa</label>
                      <input
                        type="text"
                        value={est.name}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          updateEstampa(idx, 'name', val);
                          updateEstampa(idx, 'text', val);
                        }}
                        className="w-full bg-black border border-white/15 focus:border-[#d10a0a] text-white px-2.5 py-1.5 text-xs rounded outline-none font-bold uppercase"
                        placeholder="Ex: LEATHER"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-oswald text-gray-400 uppercase mb-0.5">Link PNG Opcional (URL)</label>
                      <input
                        type="text"
                        value={est.imageUrl || ''}
                        onChange={(e) => updateEstampa(idx, 'imageUrl', e.target.value)}
                        className="w-full bg-black border border-white/15 focus:border-[#d10a0a] text-white px-2.5 py-1.5 text-xs rounded outline-none font-mono"
                        placeholder="Deixe em branco para usar o padrão oficial"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-white/10 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={est.ativo !== false}
                      onChange={(e) => updateEstampa(idx, 'ativo', e.target.checked)}
                      className="accent-[#d10a0a]"
                    />
                    <span className="text-gray-300 font-oswald uppercase text-[11px]">Disponível na Loja</span>
                  </label>

                  <button
                    onClick={() => removeEstampa(idx)}
                    className="text-red-400 hover:text-red-300 p-1.5 rounded hover:bg-red-500/10 transition-colors flex items-center gap-1 text-[11px] font-oswald uppercase"
                    title="Excluir estampa"
                  >
                    <Trash size={14} /> Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 3: RETIRADA & PRAZOS */}
      {activeTab === 'prazos' && (
        <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded-lg space-y-6">
          <div>
            <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a] mb-2">Retirada no RG Bar Club</h3>
            <p className="text-xs text-gray-400">
              Configure as informações e prazos exibidos quando o cliente opta por retirar suas peças diretamente no balcão do clube.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-oswald text-gray-300 uppercase tracking-wider text-xs mb-2">
                Prazo Padrão de Disponibilidade (Dias Úteis)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={prazoRetiradaDias}
                  onChange={(e) => setPrazoRetiradaDias(Number(e.target.value))}
                  className="w-32 bg-black border border-white/20 p-3 text-white text-base font-bold focus:border-[#d10a0a] outline-none rounded"
                />
                <span className="text-gray-400 text-sm font-oswald uppercase tracking-wider">Dias Úteis</span>
              </div>
              <span className="text-[11px] text-gray-500 mt-1 block">O padrão solicitado é 3 dias úteis.</span>
            </div>

            <div>
              <label className="block font-oswald text-gray-300 uppercase tracking-wider text-xs mb-2">
                Endereço do Ponto de Retirada
              </label>
              <div className="w-full bg-black/60 border border-white/10 p-3 text-gray-300 text-xs rounded font-barlow">
                Upgrade Club, R. Santa Isabel, 198, Vila Buarque, São Paulo, SP
              </div>
            </div>

            <div className="col-span-1 md:col-span-2">
              <label className="block font-oswald text-gray-300 uppercase tracking-wider text-xs mb-2">
                Mensagem Exibida ao Cliente na Confirmação
              </label>
              <textarea
                value={mensagemRetirada}
                onChange={(e) => setMensagemRetirada(e.target.value)}
                rows={3}
                className="w-full bg-black border border-white/20 p-3 text-white text-xs focus:border-[#d10a0a] outline-none rounded font-barlow"
              />
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: SEO */}
      {activeTab === 'seo' && (
        <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6 rounded-lg">
          <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social (Loja)</h3>
          <div className="space-y-4">
            <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-1">Título da Página (SEO)</label>
              <input
                type="text"
                value={formData.seoTitle || ''}
                onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })}
                className="w-full bg-black border border-white/20 p-3 text-white text-sm focus:border-[#d10a0a] outline-none rounded"
                placeholder="Loja Oficial | RG Bar Club"
              />
            </div>
            <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-1">Descrição da Página (SEO)</label>
              <textarea
                value={formData.seoDescription || ''}
                onChange={(e) => setFormData({ ...formData, seoDescription: e.target.value })}
                className="w-full h-20 bg-black border border-white/20 p-3 text-white text-xs focus:border-[#d10a0a] outline-none font-barlow rounded"
              />
            </div>
            <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-1">Palavras-chave (SEO)</label>
              <input
                type="text"
                value={formData.seoKeywords || ''}
                onChange={(e) => setFormData({ ...formData, seoKeywords: e.target.value })}
                className="w-full bg-black border border-white/20 p-3 text-white text-sm focus:border-[#d10a0a] outline-none rounded"
                placeholder="loja, camiseta, boné, pochete, rg bar club"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
