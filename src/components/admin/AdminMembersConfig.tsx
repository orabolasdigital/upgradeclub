import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { IconSelector } from './IconSelector';
import { Tabs } from '../ui/Tabs';
import { AdminVoucherTab } from './AdminVoucherTab';
import { AdminTagsTab } from './AdminTagsTab';
import { AdminHeader } from './ui/AdminHeader';
import { ImageInput } from './ImageInput';
import { getOfficialPromotions } from '../../utils/promocoes';

const internalLinks = [
  { value: '', label: 'Sem link (Vazio)' },
  { value: '/', label: 'Início' },
  { value: '/agenda', label: 'Agenda / Eventos' },
  { value: '/promocoes', label: 'Promoções' },
  { value: '/clientes', label: 'Área do Cliente / Membros' },
  { value: '/loja', label: 'Loja' },
  { value: '/locacao', label: 'Locação' },
  { value: '/massagem', label: 'Massagem' },
  { value: '/membros', label: 'Membros' },
  { value: '/galeria', label: 'Galeria' },
  { value: '/cardapio', label: 'Cardápio / Menu' },
  { value: '/guias', label: 'Guias' },
  { value: '/regras', label: 'Regras' },
  { value: '/sobre', label: 'Sobre' },
];

export function AdminMembersConfig({ onBack }: { onBack?: () => void }) {
  const [activeTab, setActiveTab] = useState<'membros' | 'voucher' | 'tags'>('membros');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [config, setConfig] = useState<any>({
    title: 'Benefícios para quem é membro ou frequentador do clube',
    blocks: []
  });

  const defaultBlocks = getOfficialPromotions().map((p) => ({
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

  useEffect(() => {
    if (activeTab === 'membros') {
      loadData();
    }
  }, [activeTab]);

  async function loadData() {
    setLoading(true);
    try {
      const snap = await getDoc(doc(db, 'settings', 'members_config'));
      if (snap.exists()) {
        setConfig(snap.data());
      } else {
        setConfig({ title: 'Benefícios para quem é membro ou frequentador do clube', blocks: defaultBlocks });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const payload = JSON.parse(JSON.stringify(config));
      await setDoc(doc(db, 'settings', 'members_config'), payload);
      alert('Configurações salvas!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const updateBlock = (index: number, field: string, value: any) => {
    const newBlocks = [...config.blocks];
    newBlocks[index] = { ...newBlocks[index], [field]: value };
    setConfig({ ...config, blocks: newBlocks });
  };

  const removeBlock = (index: number) => {
    if (!confirm('Remover este bloco?')) return;
    const newBlocks = [...config.blocks];
    newBlocks.splice(index, 1);
    setConfig({ ...config, blocks: newBlocks });
  };

  const addBlock = () => {
    setConfig({
      ...config,
      blocks: [
        ...config.blocks,
        {
          id: Date.now().toString(),
          title: 'Novo Benefício',
          tag: '🏷️ TAG',
          description: 'Descrição do benefício...',
          icon: 'lightning',
          color: '#d10a0a',
          buttonText: '',
          buttonLink: ''
        }
      ]
    });
  };

  return (
    <div className="bg-[#050505] min-h-screen">
      <AdminHeader 
        title="Promoções & Vouchers" 
        onBack={onBack} 
        onSave={activeTab === 'membros' ? () => handleSave() : undefined}
        saving={saving}
      />

      <div className="p-6 md:p-10">

      {activeTab === 'membros' && (
      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6 mb-6">
         <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social (Promoções)</h3>
         <div className="space-y-4">
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
               <input type="text" value={config.seoTitle || ''} onChange={e => setConfig({...config, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Promoções | Upgrade Club" />
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
               <textarea value={config.seoDescription || ''} onChange={e => setConfig({...config, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
               <input type="text" value={config.seoKeywords || ''} onChange={e => setConfig({...config, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={config.seoNoindex || false} onChange={e => setConfig({...config, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#d10a0a] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
            </div>
            <div className="pt-4 border-t border-white/10">
               <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
               <div className="space-y-4">
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                     <input type="text" value={config.ogTitle || ''} onChange={e => setConfig({...config, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                  </div>
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                     <textarea value={config.ogDescription || ''} onChange={e => setConfig({...config, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                  </div>
                  <div>
                     <ImageInput value={config.seoImage || ''} onChange={(url: string) => setConfig({...config, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                  </div>
               </div>
            </div>
         </div>
      </div>
      )}

      <div className="mb-6">
        <Tabs
          activeTab={activeTab}
          onChange={(tab) => setActiveTab(tab as any)}
          tabs={[
            { id: 'membros', label: 'PROMOÇÕES VIGENTES' },
            { id: 'tags', label: 'TAGS' }
          ]}
        />
      </div>

      {activeTab === 'tags' && <AdminTagsTab />}

      {activeTab === 'membros' && (
      <div className="flex flex-col gap-8">
         {loading ? (
             <div className="text-white p-8 animate-pulse text-center font-oswald uppercase tracking-widest text-[#d10a0a]">Carregando configurações...</div>
         ) : (
           <>
         <div className="bg-[#111] p-6 rounded border border-white/10">
            <h3 className="font-oswald text-[#d10a0a] text-xl uppercase tracking-widest mb-4">Título da Seção</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="flex flex-col gap-2">
                  <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Título Principal</label>
                  <input 
                     type="text" 
                     value={config.title || ''} 
                     onChange={(e) => setConfig({ ...config, title: e.target.value })} 
                     className="bg-black border border-white/20 p-3 rounded text-white outline-none focus:border-[#d10a0a]" 
                     placeholder="Benefícios"
                  />
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Subtítulo (Opcional)</label>
                  <input 
                     type="text" 
                     value={config.subtitle || ''} 
                     onChange={(e) => setConfig({ ...config, subtitle: e.target.value })} 
                     className="bg-black border border-white/20 p-3 rounded text-white outline-none focus:border-[#d10a0a]" 
                     placeholder="para quem é membro e frequentador"
                  />
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Ícone Principal</label>
                  <select 
                     value={config.icon || 'star'} 
                     onChange={(e) => setConfig({ ...config, icon: e.target.value })} 
                     className="bg-black border border-white/20 p-3 rounded text-white outline-none focus:border-[#d10a0a]" 
                  >
                     <option value="star">Estrela</option>
                     <option value="crown">Coroa</option>
                     <option value="ticket">Ticket</option>
                  </select>
               </div>
            </div>
         </div>

         <div className="bg-[#111] p-6 rounded border border-white/10">
            <div className="flex justify-between flex-wrap items-center mb-6">
                <h3 className="font-oswald text-[#d10a0a] text-xl uppercase tracking-widest">Blocos de Benefícios</h3>
                <button 
                  onClick={addBlock}
                  className="bg-white/10 hover:bg-white/20 text-white font-oswald flex items-center gap-2 px-4 py-2 uppercase tracking-widest transition-colors text-sm rounded mt-2 md:mt-0"
                >
                  <i className="ph ph-plus text-[18px]"></i> Adicionar Módulo
                </button>
            </div>

            <div className="flex flex-col gap-6">
               {(config.blocks || []).map((b: any, i: number) => (
                  <div key={b.id || i} className="bg-black p-4 md:p-6 rounded border border-white/10 relative group">
                     
                     <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                        <button onClick={() => removeBlock(i)} className="bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white p-2 rounded transition-colors" title="Remover Módulo">
                            <i className="ph ph-trash text-[18px]"></i>
                        </button>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Título do Bloco</label>
                            <input type="text" value={b.title || ''} onChange={e => updateBlock(i, 'title', e.target.value)} className="bg-[#111] border border-white/20 p-2.5 rounded text-white outline-none focus:border-white w-full" />
                        </div>
                        
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Tag Superior</label>
                            <input type="text" value={b.tag || ''} onChange={e => updateBlock(i, 'tag', e.target.value)} className="bg-[#111] border border-white/20 p-2.5 rounded text-white outline-none focus:border-white w-full" />
                        </div>

                        <div className="flex flex-col gap-2 md:col-span-2">
                            <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest flex items-center gap-2">Descrição (HTML Simples suportado)
                               <span className="text-gray-500 text-[10px] ml-auto">Use &lt;strong className="text-white"&gt; para destaque. O Enter pula linha automaticamente.</span>
                            </label>
                            <textarea 
                                value={b.description || ''} 
                                onChange={e => updateBlock(i, 'description', e.target.value)} 
                                className="bg-[#111] border border-white/20 p-2.5 rounded text-white outline-none focus:border-white w-full h-24 font-mono text-xs" 
                                placeholder="Digite o texto aqui. Use enter para quebras de linha..."
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Cor de Destaque (Hexadecimal)</label>
                            <div className="flex items-center gap-2">
                                <input type="color" value={b.color || '#ffffff'} onChange={e => updateBlock(i, 'color', e.target.value)} className="w-10 h-10 bg-transparent border-0 rounded cursor-pointer" />
                                <input type="text" value={b.color || ''} onChange={e => updateBlock(i, 'color', e.target.value)} className="bg-[#111] border border-white/20 p-2.5 rounded text-white outline-none focus:border-white w-full" />
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Ícone do Bloco</label>
                            <IconSelector value={b.icon || 'lightning'} onChange={val => updateBlock(i, 'icon', val)} />
                        </div>
                        
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Texto do Botão (Opcional)</label>
                            <input type="text" value={b.buttonText || ''} onChange={e => updateBlock(i, 'buttonText', e.target.value)} className="bg-[#111] border border-white/20 p-2.5 rounded text-white outline-none focus:border-white w-full" placeholder="Ex: Emitir meu Voucher" />
                        </div>
                        
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Link do Botão</label>
                            <div className="flex items-center gap-2">
                                <select 
                                    value={internalLinks.some(l => l.value === b.buttonLink) ? b.buttonLink : 'custom'} 
                                    onChange={e => {
                                      if (e.target.value !== 'custom') {
                                         updateBlock(i, 'buttonLink', e.target.value);
                                      }
                                    }} 
                                    className="bg-[#111] border border-white/20 p-2.5 rounded text-white outline-none focus:border-[#d10a0a] shrink-0"
                                >
                                    {internalLinks.map(l => (
                                        <option key={l.value} value={l.value}>{l.label}</option>
                                    ))}
                                    <option value="custom">URL Customizada...</option>
                                </select>
                                <input 
                                   type="text" 
                                   value={b.buttonLink || ''} 
                                   onChange={e => updateBlock(i, 'buttonLink', e.target.value)} 
                                   className="bg-[#111] border border-white/20 p-2.5 rounded text-white outline-none focus:border-[#d10a0a] w-full" 
                                   placeholder="Link (ex: https://wa.me/...)" 
                                />
                            </div>
                        </div>

                     </div>
                  </div>
               ))}

               {(!config.blocks || config.blocks.length === 0) && (
                   <p className="text-gray-500 italic text-center py-8">Nenhum bloco de benefício cadastrado.</p>
               )}
            </div>
         </div>
         </>
         )}
      </div>
      )}
      </div>
    </div>
  );
}
