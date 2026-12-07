import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Button } from '../ui/Button';
import { ImageInput } from './ImageInput';

export function AdminEventDetailsConfig({ 
  onBack, 
  onRegisterSave, 
  onRegisterSaving 
}: { 
  onBack: () => void; 
  onRegisterSave?: (saveFn: () => Promise<void>) => void; 
  onRegisterSaving?: (saving: boolean) => void; 
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    includedList: 'Armário individual com chave\nChuveiros e duchas higiênicas\nPreservativos e gel lubrificante',
    notIncludedList: 'Aluguel de Toalha e Chinelo\nBebidas e Combos no Bar\nAcessórios e produtos na loja',
    structureList: '400m² com ambientes amplos, arejados e climatizados\nBar completo, Lounge com TVs e Fumódromo\nLabirinto Cruising (Darkroom) com Camão e Pissing Zone\n4 Slings e Equipamentos BDSM\nVestiário com Armários Individuais\nChuveiros e Duchas Higiênicas',
    noticesList: 'As datas podem ser ajustadas conforme pontos facultativos e feriados.\nDependendo da movimentação, o clube pode fechar ou abrir mais cedo.',
    restrictionsList: 'Exclusivamente para homens gays/bi maiores de 18 anos.\nÉ expressamente proibido o porte de celulares ou dispositivos eletrônicos (exceto recepção; guarde no armário).\nDress Code LIVRE: cueca, sunga, jockstrap, roupas de fetiche, acessórios, roupa convencional ou pelado.',
    ticketBlockTitle: 'Entrada Antecipada',
    ticketBlockText: 'Tipo de ingresso',
    ticketRulesList: 'Compra antecipada com desconto\nIngresso não é reembolsável\nVálido exclusivamente na data do evento\nUso pessoal e intransferível',
    ticketAuxText: '',
    seoTitle: 'Agenda | Upgrade Club',
    seoDescription: 'Confira a agenda completa de eventos e festas do Upgrade Club.',
    seoKeywords: 'agenda, eventos, festas, upgrade club',
    seoImage: '',
    ogTitle: '',
    ogDescription: '',
    seoNoindex: false
  });

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'event_details'));
        if (snap.exists()) {
          const data = snap.data();
          setFormData(prev => ({
            ...prev,
            ...data,
            ticketBlockTitle: data.ticketBlockTitle || prev.ticketBlockTitle,
            ticketBlockText: data.ticketBlockText || prev.ticketBlockText,
            ticketRulesList: data.ticketRulesList || prev.ticketRulesList,
            ticketAuxText: data.ticketAuxText !== undefined ? data.ticketAuxText : prev.ticketAuxText
          }));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    if (onRegisterSaving) onRegisterSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'event_details'), formData);
      alert('Configurações salvas!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
      if (onRegisterSaving) onRegisterSaving(false);
    }
  };

  useEffect(() => {
    if (onRegisterSave) {
      onRegisterSave(handleSave);
    }
  }, [formData, onRegisterSave]);

  if (loading) return <div className="text-white p-8">Carregando...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6">
         <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social (Agenda)</h3>
         <div className="space-y-4">
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
               <input type="text" value={formData.seoTitle || ''} onChange={e => setFormData({...formData, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Agenda | Upgrade Club" />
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

      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6">
        <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">Detalhes dos Eventos</h3>
        <p className="text-gray-400 font-barlow text-sm">Insira um item por linha.</p>
        
        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Incluso no Valor (1 por linha)</label>
          <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#d10a0a]"
            value={formData.includedList} onChange={e => setFormData({...formData, includedList: e.target.value})} />
        </div>

        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Pago à Parte (1 por linha)</label>
          <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#d10a0a]"
            value={formData.notIncludedList} onChange={e => setFormData({...formData, notIncludedList: e.target.value})} />
        </div>

        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Estrutura do Clube (1 por linha)</label>
          <textarea rows={6} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#d10a0a]"
            value={formData.structureList} onChange={e => setFormData({...formData, structureList: e.target.value})} />
        </div>

        <div>
          <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Avisos Importantes (1 por linha)</label>
          <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#d10a0a]"
            value={formData.noticesList} onChange={e => setFormData({...formData, noticesList: e.target.value})} />
        </div>

        <div>
           <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Restrições do Clube (1 por linha)</label>
           <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#d10a0a]"
             value={formData.restrictionsList} onChange={e => setFormData({...formData, restrictionsList: e.target.value})} />
        </div>

        <div className="border-t border-white/10 pt-6">
           <h3 className="font-oswald text-xl text-[#d10a0a] uppercase tracking-wider mb-4">Configurações do Bloco de Ingresso</h3>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
             <div>
               <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Título do Bloco de Ingresso</label>
               <input type="text" className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#d10a0a]"
                 value={formData.ticketBlockTitle} onChange={e => setFormData({...formData, ticketBlockTitle: e.target.value})} />
             </div>
             
             <div>
               <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Texto/Descrição do Bloco</label>
               <input type="text" className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#d10a0a]"
                 value={formData.ticketBlockText} onChange={e => setFormData({...formData, ticketBlockText: e.target.value})} />
             </div>
           </div>

           <div className="mb-4">
             <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Lista de Regras do Ingresso (1 por linha)</label>
             <textarea rows={4} className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#d10a0a]"
               value={formData.ticketRulesList} onChange={e => setFormData({...formData, ticketRulesList: e.target.value})} />
           </div>

           <div>
             <label className="block font-oswald text-white uppercase tracking-widest mb-2 text-sm">Texto Auxiliar Opcional</label>
             <input type="text" className="w-full bg-black border border-white/20 p-3 text-gray-300 font-barlow outline-none focus:border-[#d10a0a]"
               value={formData.ticketAuxText || ''} onChange={e => setFormData({...formData, ticketAuxText: e.target.value})} placeholder="Ex: Entrada permitida para maiores de 18 anos" />
           </div>
        </div>
      </div>
    </div>
  );
}
