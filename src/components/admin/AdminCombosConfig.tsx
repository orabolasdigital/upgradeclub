import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, CaretUp, CaretDown } from '@phosphor-icons/react';
import { DEFAULT_DRINKS_DATA, DEFAULT_COMBOS_DATA } from '../../data/defaultCombos';
import { EmojiSelector } from './ui/EmojiSelector';
import { ImageInput } from './ImageInput';
import { AdminHeader } from './ui/AdminHeader';

export function AdminCombosConfig({ onBack }: { onBack: () => void }) {
  const [drinks, setDrinks] = useState<any[]>([]);
  const [combos, setCombos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'drinks' | 'combos'>('drinks');

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const docRef = doc(db, 'system_settings', 'combos');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setDrinks(data.drinks && data.drinks.length > 0 ? data.drinks : DEFAULT_DRINKS_DATA);
        setCombos(data.combos && data.combos.length > 0 ? data.combos : DEFAULT_COMBOS_DATA);
      } else {
        setDrinks(DEFAULT_DRINKS_DATA);
        setCombos(DEFAULT_COMBOS_DATA);
      }
    } catch (error) {
      console.error('Error fetching combos config:', error);
      setDrinks(DEFAULT_DRINKS_DATA);
      setCombos(DEFAULT_COMBOS_DATA);
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreDefaults = () => {
    if (!window.confirm('Tem certeza que deseja restaurar os padrões? Isso apagará suas alterações.')) return;
    setDrinks(DEFAULT_DRINKS_DATA);
    setCombos(DEFAULT_COMBOS_DATA);
    setMessage('🔄 Padrão carregado! Clique em Salvar para aplicar.');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const payload = JSON.parse(JSON.stringify({ drinks, combos }));
      await setDoc(doc(db, 'system_settings', 'combos'), payload);
      setMessage('✅ Configuração salva com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error saving combos config:', error);
      setMessage('❌ Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const currentList = activeTab === 'drinks' ? drinks : combos;
  const setList = activeTab === 'drinks' ? setDrinks : setCombos;

  const addItem = () => {
    setList([...currentList, { id: Date.now().toString(), nome: 'Novo Item', preco: 'R$ 0', desc: '', img: '', rating: 5, bestseller: false }]);
  };

  const [deletingItemContent, setDeletingItemContent] = useState<number | null>(null);

  const removeItem = (index: number) => {
    setDeletingItemContent(index);
  };

  const confirmRemoveItem = () => {
    if (deletingItemContent === null) return;
    const newList = [...currentList];
    newList.splice(deletingItemContent, 1);
    setList(newList);
    setDeletingItemContent(null);
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === currentList.length - 1) return;
    
    const newList = [...currentList];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newList[index];
    newList[index] = newList[targetIndex];
    newList[targetIndex] = temp;
    setList(newList);
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newList = [...currentList];
    newList[index] = { ...newList[index], [field]: value };
    setList(newList);
  };

  if (loading) return <div className="p-4 text-white">Carregando itens...</div>;

  return (
    <div>
      <AdminHeader title="Configuração: Combos e Drinks" onBack={onBack} onSave={handleSave} saving={saving}>
        <Button onClick={handleRestoreDefaults} disabled={saving} variant="outline" className="h-[42px] px-6 border-[#d10a0a] text-[#d10a0a] hover:bg-[#d10a0a]/10 font-oswald uppercase tracking-widest text-sm rounded">
          Restaurar Padrão
        </Button>
      </AdminHeader>

      {message && (
        <div className={`p-4 mb-6 text-sm font-bold rounded ${message.includes('Erro') ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
          {message}
        </div>
      )}

      <div className="flex gap-4 mb-8">
        <Button 
            onClick={() => setActiveTab('drinks')} 
            variant="outline"
            className={activeTab === 'drinks' ? '!bg-[#d10a0a] !text-white no-neon border-[#d10a0a]' : ''}
        >
            Drinks Autorais
        </Button>
        <Button 
            onClick={() => setActiveTab('combos')} 
            variant="outline"
            className={activeTab === 'combos' ? '!bg-[#d10a0a] !text-white no-neon border-[#d10a0a]' : ''}
        >
            Combos do Clube
        </Button>
      </div>

      <div className="bg-[#050505] p-6 border border-white/10 mb-8 space-y-4">
        {currentList.map((item, idx) => (
          <div key={item.id || idx} className="bg-[#111111] p-4 border border-white/10 relative">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1 space-y-4 pr-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Nome</label>
                    <input type="text" value={item.nome || ''} onChange={(e) => updateItem(idx, 'nome', e.target.value)} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Preço</label>
                    <input type="text" value={item.preco || ''} onChange={(e) => updateItem(idx, 'preco', e.target.value)} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm" />
                  </div>
                </div>

                {activeTab === 'combos' && (
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Itens (ex: 2 cervejas + 1 refri)</label>
                    <input type="text" value={item.itens || ''} onChange={(e) => updateItem(idx, 'itens', e.target.value)} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm" />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Descrição</label>
                  <textarea value={item.desc || ''} onChange={(e) => updateItem(idx, 'desc', e.target.value)} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm h-20" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <ImageInput 
                      label="URL da Imagem" 
                      value={item.img || ''} 
                      onChange={(val) => updateItem(idx, 'img', val)} 
                      folder="Produtos"
                    />
                  </div>
                  <div>
                    <EmojiSelector 
                      label="Emoji (Opcional)" 
                      value={item.emoji || ''} 
                      onChange={(val) => updateItem(idx, 'emoji', val)} 
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <div>
                       <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Avaliação (1 a 5 Máx.)</label>
                       <input type="number" step="0.5" value={item.rating || 5} onChange={(e) => updateItem(idx, 'rating', Number(e.target.value))} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm" />
                     </div>
                     <div className="flex flex-col justify-center gap-2 border border-white/5 bg-white/5 p-2 rounded">
                       <label className="block text-xs font-oswald text-gray-400 uppercase">Tags / Destaques</label>
                       <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                         <input type="checkbox" checked={item.bestseller || false} onChange={(e) => updateItem(idx, 'bestseller', e.target.checked)} className="accent-[#d10a0a] shrink-0" />
                         Ativar Tag Personalizada
                       </label>
                     </div>
                  </div>
                  {item.bestseller && (
                    <div>
                      <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Texto da Tag (Ex: Mais Pedido)</label>
                      <input type="text" placeholder="Mais Pedido" value={item.tagLabel || ''} onChange={(e) => updateItem(idx, 'tagLabel', e.target.value)} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm" />
                    </div>
                  )}
                </div>
              </div>

              <div className="absolute right-4 top-4 flex flex-col gap-2">
                <button onClick={() => moveItem(idx, 'up')} disabled={idx === 0} className="p-2 bg-white/5 hover:bg-white/10 text-white rounded disabled:opacity-30">
                  <CaretUp />
                </button>
                <button onClick={() => moveItem(idx, 'down')} disabled={idx === currentList.length - 1} className="p-2 bg-white/5 hover:bg-white/10 text-white rounded disabled:opacity-30">
                  <CaretDown />
                </button>
                <button onClick={() => removeItem(idx)} className="p-2 bg-red-500/20 hover:bg-red-500/40 text-red-500 rounded mt-2">
                  <Trash />
                </button>
              </div>
            </div>
          </div>
        ))}
        
        <Button onClick={addItem} variant="outline" className="w-full border-dashed border-white/20 text-white hover:text-[#d10a0a] hover:border-[#d10a0a] py-4">
          <Plus size={20} className="mr-2" /> Adicionar Novo {activeTab === 'drinks' ? 'Drink' : 'Combo'}
        </Button>
      </div>

      {/* MODAL DE EXCLUSÃO DE COMBO/DRINK */}
      {deletingItemContent !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#111] border border-white/10 rounded-xl p-6 w-full max-w-sm flex flex-col items-center text-center shadow-2xl">
             <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4 text-red-500">
               <Trash size={32} />
             </div>
             <h3 className="font-oswald text-2xl text-white uppercase tracking-wide mb-2">Excluir Item?</h3>
             <p className="font-barlow text-gray-400 mb-6">Você tem certeza que quer apagar este {activeTab === 'drinks' ? 'drink' : 'combo'}? Essa ação não poderá ser desfeita.</p>
             <div className="flex gap-4 w-full">
               <button onClick={() => setDeletingItemContent(null)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm">Cancelar</button>
               <button onClick={confirmRemoveItem} className="flex-1 bg-red-500 hover:bg-red-400 text-white font-oswald uppercase py-3 rounded transition-colors text-sm">Sim, Apagar</button>
             </div>
          </div>
        </div>
      )}

    </div>
  );
}
