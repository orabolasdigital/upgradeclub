import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { CustomWysiwyg } from './CustomWysiwyg';
import { ImageInput } from './ImageInput';
import { AdminHeader } from './ui/AdminHeader';
import { Plus, Trash, FloppyDisk, CaretUp, CaretDown, CheckSquareOffset } from '@phosphor-icons/react';

export function AdminDocumentConfig({ 
  onBack, 
  title, 
  documentId, 
  defaultData 
}: { 
  onBack: () => void, 
  title: string, 
  documentId: string, 
  defaultData: any[] 
}) {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    fetchConfig();
  }, [documentId]);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const docRef = doc(db, 'system_settings', documentId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.blocks && data.blocks.length > 0) {
           setBlocks(data.blocks);
        } else {
           setBlocks(defaultData);
        }
        setFormData({
           seoTitle: data.seoTitle || '',
           seoDescription: data.seoDescription || '',
           seoKeywords: data.seoKeywords || '',
           seoImage: data.seoImage || '',
           ogTitle: data.ogTitle || '',
           ogDescription: data.ogDescription || ''
        });
      } else {
        setBlocks(defaultData);
      }
    } catch (error) {
      console.error(`Error fetching config ${documentId}:`, error);
      setBlocks(defaultData);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      await setDoc(doc(db, 'system_settings', documentId), { 
        blocks,
        seoTitle: formData.seoTitle || '',
        seoDescription: formData.seoDescription || '',
        seoKeywords: formData.seoKeywords || '',
        seoImage: formData.seoImage || '',
        ogTitle: formData.ogTitle || '',
        ogDescription: formData.ogDescription || ''
      });
      setMessage('✅ Configurações salvas com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error(`Error saving config ${documentId}:`, error);
      setMessage('❌ Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const updateBlock = (index: number, field: string, value: any) => {
    const newBlocks = [...blocks];
    newBlocks[index] = { ...newBlocks[index], [field]: value };
    setBlocks(newBlocks);
  };

  const addBlock = () => {
    setBlocks([...blocks, { id: Date.now().toString(), title: 'Novo Bloco', icon: 'FileText', content: '' }]);
  };

  const removeBlock = (index: number) => {
    if (!window.confirm('Remover este bloco?')) return;
    const newBlocks = [...blocks];
    newBlocks.splice(index, 1);
    setBlocks(newBlocks);
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === blocks.length - 1) return;
    
    const newBlocks = [...blocks];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[targetIndex];
    newBlocks[targetIndex] = temp;
    setBlocks(newBlocks);
  };

  if (loading) return <div className="p-4 text-white">Carregando configurações...</div>;

  return (
    <div>
      <AdminHeader title={title} onBack={onBack} onSave={handleSave} saving={saving} />

      {message && (
        <div className="mb-6 p-4 rounded-md bg-rg-black border border-white/20 text-white font-bold">
          {message}
        </div>
      )}

      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6 mb-6">
         <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social</h3>
         <div className="space-y-4">
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
               <input type="text" value={formData.seoTitle || ''} onChange={e => setFormData({...formData, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder={`${title} | Upgrade Club`} />
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
               <textarea value={formData.seoDescription || ''} onChange={e => setFormData({...formData, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
               <input type="text" value={formData.seoKeywords || ''} onChange={e => setFormData({...formData, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={formData.seoNoindex || false} onChange={e => setFormData({...formData, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#d10a0a] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
            </div>
            <div className="pt-4 border-t border-white/10">
               <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
               <div className="space-y-4">
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                     <input type="text" value={formData.ogTitle || ''} onChange={e => setFormData({...formData, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                  </div>
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                     <textarea value={formData.ogDescription || ''} onChange={e => setFormData({...formData, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                  </div>
                  <div>
                     <ImageInput value={formData.seoImage || ''} onChange={(url: string) => setFormData({...formData, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                  </div>
               </div>
            </div>
         </div>
      </div>

      <div className="space-y-6">
        {blocks.map((block, index) => (
          <div key={block.id} className="bg-rg-black p-6 border border-white/10 rounded-md">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-[#d10a0a]">Bloco {index + 1}</h3>
              <div className="flex gap-2">
                <button onClick={() => moveBlock(index, 'up')} className="p-2 bg-white/5 hover:bg-white/10 text-white rounded"><CaretUp size={16} /></button>
                <button onClick={() => moveBlock(index, 'down')} className="p-2 bg-white/5 hover:bg-white/10 text-white rounded"><CaretDown size={16} /></button>
                <button onClick={() => removeBlock(index)} className="p-2 bg-red-500/20 hover:bg-red-500/40 text-red-500 rounded"><Trash size={16} /></button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-1">Título do Bloco</label>
                <input 
                  type="text" 
                  value={block.title || ''} 
                  onChange={e => updateBlock(index, 'title', e.target.value)} 
                  className="w-full bg-black border border-white/20 p-3 text-white outline-none focus:border-[#d10a0a]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-1">Ícone Phosphor</label>
                <input 
                  type="text" 
                  value={block.icon || ''} 
                  onChange={e => updateBlock(index, 'icon', e.target.value)} 
                  placeholder="Ex: ShieldCheck, TShirt"
                  className="w-full bg-black border border-white/20 p-3 text-white outline-none focus:border-[#d10a0a]"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs uppercase text-gray-400 mb-1">Conteúdo (Pule linhas para separar parágrafos, inicie com * para subtítulo laranja)</label>
              <CustomWysiwyg value={block.content || ''} onChange={val => updateBlock(index, 'content', val)} minHeight="200px" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-1">Texto do Botão Opcional</label>
                <input 
                  type="text" 
                  value={block.buttonText || ''} 
                  onChange={e => updateBlock(index, 'buttonText', e.target.value)} 
                  placeholder="Deixe em branco para ocultar"
                  className="w-full bg-black border border-white/20 p-2 text-white outline-none focus:border-[#d10a0a]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-gray-400 mb-1">Link do Botão Opcional</label>
                <input 
                  type="text" 
                  value={block.buttonLink || ''} 
                  onChange={e => updateBlock(index, 'buttonLink', e.target.value)} 
                  placeholder="/rota ou https://..."
                  className="w-full bg-black border border-white/20 p-2 text-white outline-none focus:border-[#d10a0a]"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex justify-center">
        <Button onClick={addBlock} className="flex items-center gap-2 font-oswald tracking-widest text-[#d10a0a] border-[#d10a0a] hover:bg-[#d10a0a] hover:text-white">
          <Plus size={20} />
          Adicionar Novo Bloco
        </Button>
      </div>
    </div>
  );
}
