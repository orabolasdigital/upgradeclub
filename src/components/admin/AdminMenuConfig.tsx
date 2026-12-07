import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, CaretUp, CaretDown } from '@phosphor-icons/react';
import { DEFAULT_MENU_DATA } from '../../data/defaultMenu';

export function AdminMenuConfig({ onBack }: { onBack: () => void }) {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const docRef = doc(db, 'system_settings', 'menu');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists() && docSnap.data().categories && docSnap.data().categories.length > 0) {
        setCategories(docSnap.data().categories);
      } else {
        setCategories(DEFAULT_MENU_DATA.map((cat, i) => ({ ...cat, id: Date.now().toString() + i })));
      }
    } catch (error) {
      console.error('Error fetching menu config:', error);
      setCategories(DEFAULT_MENU_DATA.map((cat, i) => ({ ...cat, id: Date.now().toString() + i })));
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreDefaults = () => {
    if (!window.confirm('Tem certeza que deseja restaurar o cardápio padrão original? Isso apagará suas alterações.')) return;
    setCategories(DEFAULT_MENU_DATA.map((cat, i) => ({ ...cat, id: Date.now().toString() + i })));
    setMessage('🔄 Padrão carregado! Clique em Salvar para aplicar.');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const payload = JSON.parse(JSON.stringify({ categories }));
      await setDoc(doc(db, 'system_settings', 'menu'), payload);
      setMessage('✅ Cardápio salvo com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error saving menu config:', error);
      setMessage('❌ Erro ao salvar cardápio.');
    } finally {
      setSaving(false);
    }
  };

  const updateCategory = (index: number, field: string, value: any) => {
    const newCategories = [...categories];
    newCategories[index] = { ...newCategories[index], [field]: value };
    setCategories(newCategories);
  };

  const addCategory = () => {
    setCategories([...categories, { id: Date.now().toString(), title: 'Nova Categoria', icon: 'Martini', items: [] }]);
  };

  const [deletingCategoryContent, setDeletingCategoryContent] = useState<number | null>(null);
  const [deletingItemContent, setDeletingItemContent] = useState<{catIndex: number, itemIndex: number} | null>(null);

  const removeCategory = (index: number) => {
    setDeletingCategoryContent(index);
  };
  
  const confirmRemoveCategory = () => {
    if (deletingCategoryContent === null) return;
    const newCategories = [...categories];
    newCategories.splice(deletingCategoryContent, 1);
    setCategories(newCategories);
    setDeletingCategoryContent(null);
  }

  const moveCategory = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === categories.length - 1) return;
    
    const newCategories = [...categories];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newCategories[index];
    newCategories[index] = newCategories[targetIndex];
    newCategories[targetIndex] = temp;
    setCategories(newCategories);
  };

  const addItemToCategory = (catIndex: number) => {
    const newCategories = [...categories];
    if (!newCategories[catIndex].items) newCategories[catIndex].items = [];
    newCategories[catIndex].items.push({ name: 'Novo Item', price: 0, desc: '' });
    setCategories(newCategories);
  };

  const removeItemFromCategory = (catIndex: number, itemIndex: number) => {
    setDeletingItemContent({catIndex, itemIndex});
  };
  
  const confirmRemoveItem = () => {
    if (!deletingItemContent) return;
    const { catIndex, itemIndex } = deletingItemContent;
    const newCategories = [...categories];
    newCategories[catIndex].items.splice(itemIndex, 1);
    setCategories(newCategories);
    setDeletingItemContent(null);
  }

  const updateItem = (catIndex: number, itemIndex: number, field: string, value: any) => {
    const newCategories = [...categories];
    newCategories[catIndex].items[itemIndex][field] = value;
    setCategories(newCategories);
  };
  
  const moveItem = (catIndex: number, itemIndex: number, direction: 'up' | 'down') => {
    const newCategories = [...categories];
    const items = newCategories[catIndex].items;
    if (direction === 'up' && itemIndex === 0) return;
    if (direction === 'down' && itemIndex === items.length - 1) return;
    
    const targetIndex = direction === 'up' ? itemIndex - 1 : itemIndex + 1;
    const temp = items[itemIndex];
    items[itemIndex] = items[targetIndex];
    items[targetIndex] = temp;
    setCategories(newCategories);
  };

  if (loading) return <div className="p-4 text-white">Carregando categorias...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
           <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> RETORNAR</button>
           <h2 className="font-oswald text-3xl text-white uppercase tracking-wide">
             Configuração: Cardápio
           </h2>
        </div>
        <div className="flex gap-4">
          <Button onClick={handleRestoreDefaults} disabled={saving} variant="outline" className="px-6 py-3 border-[#d10a0a] text-[#d10a0a] hover:bg-[#d10a0a]/10">
            Restaurar Padrão
          </Button>
          <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-8 py-3 !bg-[#d10a0a] hover:!bg-[#b00808] !text-white !font-bold no-neon border-[#d10a0a]">
            <FloppyDisk size={20} />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </Button>
        </div>
      </div>

      {message && (
        <div className="mb-6 p-4 rounded-md bg-rg-black border border-white/20 text-white font-bold">
          {message}
        </div>
      )}

      <div className="space-y-8">
        {categories.map((cat, catIndex) => (
          <div key={cat.id || catIndex} className="bg-rg-black p-6 border border-white/10 rounded-sm shadow-xl">
            <div className="flex justify-between items-start mb-6 pb-4 border-b border-white/10">
              <h3 className="text-xl font-bold text-[#d10a0a] font-oswald tracking-wide uppercase">Categoria {catIndex + 1}</h3>
              <div className="flex gap-2">
                <button onClick={() => moveCategory(catIndex, 'up')} className="p-2 bg-white/5 hover:bg-white/10 text-white rounded"><CaretUp size={16} /></button>
                <button onClick={() => moveCategory(catIndex, 'down')} className="p-2 bg-white/5 hover:bg-white/10 text-white rounded"><CaretDown size={16} /></button>
                <button onClick={() => removeCategory(catIndex)} className="p-2 bg-red-500/20 hover:bg-red-500/40 text-red-500 rounded"><Trash size={16} /></button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-2 font-oswald tracking-widest">Título da Categoria</label>
                <input 
                  type="text" 
                  value={cat.title} 
                  onChange={e => updateCategory(catIndex, 'title', e.target.value)} 
                  className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white outline-none focus:border-[#d10a0a]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-2 font-oswald tracking-widest">Ícone Phosphor</label>
                <input 
                  type="text" 
                  value={cat.icon} 
                  onChange={e => updateCategory(catIndex, 'icon', e.target.value)} 
                  placeholder="Ex: BeerBottle, Wine, Martini"
                  className="w-full bg-[#0a0a0a] border border-white/20 p-3 text-white outline-none focus:border-[#d10a0a]"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-bold text-gray-300 font-oswald uppercase tracking-wider mb-4 border-b border-white/5 pb-2">Itens desta Categoria</h4>
              {cat.items && cat.items.map((item: any, itemIndex: number) => (
                <div key={itemIndex} className="p-4 border border-white/5 bg-[#050505] flex flex-col md:flex-row gap-4 items-start md:items-center relative">
                   <div className="flex-grow grid grid-cols-1 md:grid-cols-4 gap-4 w-full">
                      <div className="md:col-span-2">
                         <label className="block text-[10px] uppercase text-gray-500 mb-1">Nome</label>
                         <input 
                           type="text" 
                           value={item.name} 
                           onChange={e => updateItem(catIndex, itemIndex, 'name', e.target.value)} 
                           className="w-full bg-black border border-white/10 p-2 text-white outline-none focus:border-[#d10a0a] text-sm font-oswald uppercase tracking-wide"
                         />
                      </div>
                      <div>
                         <label className="block text-[10px] uppercase text-gray-500 mb-1">Preço (R$)</label>
                         <input 
                           type="number" 
                           value={item.price} 
                           onChange={e => updateItem(catIndex, itemIndex, 'price', parseFloat(e.target.value) || 0)} 
                           className="w-full bg-black border border-white/10 p-2 text-white outline-none focus:border-[#d10a0a] text-sm font-oswald"
                         />
                      </div>
                      <div className="md:col-span-3">
                         <label className="block text-[10px] uppercase text-gray-500 mb-1">Descrição (Opcional)</label>
                         <input 
                           type="text" 
                           value={item.desc || ''} 
                           onChange={e => updateItem(catIndex, itemIndex, 'desc', e.target.value)} 
                           className="w-full bg-black border border-white/10 p-2 text-white outline-none focus:border-[#d10a0a] text-sm"
                         />
                      </div>
                      <div>
                         <label className="block text-[10px] uppercase text-gray-500 mb-1">Tributação (ID)</label>
                         <input 
                           type="text" 
                           value={item.tributacao || ''} 
                           onChange={e => updateItem(catIndex, itemIndex, 'tributacao', e.target.value)} 
                           placeholder="Opcional"
                           className="w-full bg-black border border-white/10 p-2 text-white outline-none focus:border-[#d10a0a] text-sm"
                         />
                      </div>
                   </div>
                   
                   <div className="flex gap-1 md:flex-col absolute top-2 right-2 md:relative md:top-auto md:right-auto">
                     <button onClick={() => moveItem(catIndex, itemIndex, 'up')} className="p-1.5 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded"><CaretUp size={14} /></button>
                     <button onClick={() => moveItem(catIndex, itemIndex, 'down')} className="p-1.5 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded"><CaretDown size={14} /></button>
                     <button onClick={() => removeItemFromCategory(catIndex, itemIndex)} className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded"><Trash size={14} /></button>
                   </div>
                </div>
              ))}
              
              <Button onClick={() => addItemToCategory(catIndex)} variant="outline" className="w-full mt-2 py-3 border-dashed border-white/20 text-gray-400 hover:text-white font-oswald tracking-widest text-sm flex items-center justify-center gap-2">
                <Plus size={16} /> Adicionar Item à {cat.title}
              </Button>
            </div>
          </div>
        ))}

        <Button onClick={addCategory} variant="secondary" className="w-full py-4 flex items-center justify-center gap-2 border-dashed border-[#d10a0a] text-[#d10a0a] hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] no-neon mt-8">
          <Plus size={20} />
          Adicionar Nova Categoria
        </Button>
      </div>

      {/* MODAL DE EXCLUSÃO DE CATEGORIA */}
      {deletingCategoryContent !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#111] border border-white/10 rounded-xl p-6 w-full max-w-sm flex flex-col items-center text-center shadow-2xl">
             <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4 text-red-500">
               <Trash size={32} />
             </div>
             <h3 className="font-oswald text-2xl text-white uppercase tracking-wide mb-2">Excluir Categoria?</h3>
             <p className="font-barlow text-gray-400 mb-6">Você tem certeza que quer apagar esta categoria e todos os seus itens? Essa ação não poderá ser desfeita.</p>
             <div className="flex gap-4 w-full">
               <button onClick={() => setDeletingCategoryContent(null)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm">Cancelar</button>
               <button onClick={confirmRemoveCategory} className="flex-1 bg-red-500 hover:bg-red-400 text-white font-oswald uppercase py-3 rounded transition-colors text-sm">Sim, Apagar</button>
             </div>
          </div>
        </div>
      )}

      {/* MODAL DE EXCLUSÃO DE ITEM */}
      {deletingItemContent !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#111] border border-white/10 rounded-xl p-6 w-full max-w-sm flex flex-col items-center text-center shadow-2xl">
             <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4 text-red-500">
               <Trash size={32} />
             </div>
             <h3 className="font-oswald text-2xl text-white uppercase tracking-wide mb-2">Excluir Item?</h3>
             <p className="font-barlow text-gray-400 mb-6">Você tem certeza que quer apagar este item? Essa ação não poderá ser desfeita.</p>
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
