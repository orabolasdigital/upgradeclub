import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ImageInput } from './ImageInput';

export function AdminVoucherTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [voucherConfig, setVoucherConfig] = useState<any>({
    title: 'Resgate seu Voucher',
    description: 'Exclusivo para Novos Clientes',
    valueText: 'R$ 30 DE CONSUMAÇÃO',
    discountValue: 30,
    discountType: 'bar',
    seoTitle: 'Voucher | Upgrade Club',
    seoDescription: 'Garanta seu voucher especial no Upgrade Club.',
    seoKeywords: 'voucher, desconto, upgrade club',
    seoImage: '',
    ogTitle: '',
    ogDescription: ''
  });

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      const vcRef = doc(db, 'system_settings', 'voucher_config');
      const vcSnap = await getDoc(vcRef);
      if (vcSnap.exists()) {
         const data = vcSnap.data();
         setVoucherConfig({
            title: data.title || voucherConfig.title,
            description: data.description || voucherConfig.description,
            valueText: data.valueText || voucherConfig.valueText,
            discountValue: data.discountValue !== undefined ? data.discountValue : 30,
            discountType: data.discountType || 'bar'
         });
      }
    } catch (e) {
       console.error("Error fetching voucher config", e);
    } finally {
       setLoading(false);
    }
  }

  const showNotice = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSaveVoucher = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'system_settings', 'voucher_config'), voucherConfig, { merge: true });
      showNotice('✅ Configuração do voucher salva!');
    } catch (error) {
      showNotice('❌ Erro ao salvar.');
    } finally {
       setSaving(false);
    }
  };

  if (loading) return <div className="text-white p-4 font-oswald uppercase tracking-widest text-[#d10a0a] animate-pulse">Carregando voucher...</div>;

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-2 fade-in">
      <div className="flex items-center justify-between">
         <p className="text-gray-400 font-barlow text-sm">Ajuste os textos visíveis na tela de voucher do cliente.</p>
         {message && <span className="text-emerald-400 font-oswald text-sm tracking-widest">{message}</span>}
      </div>
      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6 mb-6">
         <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social</h3>
         <div className="space-y-4">
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
               <input type="text" value={voucherConfig.seoTitle || ''} onChange={e => setVoucherConfig({...voucherConfig, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Voucher | Upgrade Club" />
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
               <textarea value={voucherConfig.seoDescription || ''} onChange={e => setVoucherConfig({...voucherConfig, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
               <input type="text" value={voucherConfig.seoKeywords || ''} onChange={e => setVoucherConfig({...voucherConfig, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={voucherConfig.seoNoindex || false} onChange={e => setVoucherConfig({...voucherConfig, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#d10a0a] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
            </div>
            <div className="pt-4 border-t border-white/10">
               <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
               <div className="space-y-4">
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                     <input type="text" value={voucherConfig.ogTitle || ''} onChange={e => setVoucherConfig({...voucherConfig, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                  </div>
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                     <textarea value={voucherConfig.ogDescription || ''} onChange={e => setVoucherConfig({...voucherConfig, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                  </div>
                  <div>
                     <ImageInput value={voucherConfig.seoImage || ''} onChange={(url: string) => setVoucherConfig({...voucherConfig, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                  </div>
               </div>
            </div>
         </div>
      </div>

      <div>
        <label className="block text-sm font-oswald text-gray-400 uppercase mb-2">Título na Página</label>
        <input type="text" value={voucherConfig.title} onChange={(e) => setVoucherConfig({...voucherConfig, title: e.target.value})} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-4 py-3 outline-none" />
      </div>
      <div>
        <label className="block text-sm font-oswald text-gray-400 uppercase mb-2">Descrição Curta</label>
        <input type="text" value={voucherConfig.description} onChange={(e) => setVoucherConfig({...voucherConfig, description: e.target.value})} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-4 py-3 outline-none" />
      </div>
      <div>
        <label className="block text-sm font-oswald text-gray-400 uppercase mb-2">Valor/Texto Destaque</label>
        <input type="text" value={voucherConfig.valueText} onChange={(e) => setVoucherConfig({...voucherConfig, valueText: e.target.value})} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-4 py-3 outline-none" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
        <div>
          <label className="block text-sm font-oswald text-gray-400 uppercase mb-2">Valor Real do Crédito (R$)</label>
          <div className="flex bg-black border border-white/20 items-center px-4">
             <span className="text-gray-500 font-bold text-sm mr-2">R$</span>
             <input type="number" value={voucherConfig.discountValue} onChange={(e) => setVoucherConfig({...voucherConfig, discountValue: Number(e.target.value)||0})} className="w-full bg-transparent focus:border-[#d10a0a] text-white py-3 outline-none" />
          </div>
          <p className="text-xs text-gray-500 font-barlow mt-2">Valor que será abatido no PDV.</p>
        </div>
        <div>
          <label className="block text-sm font-oswald text-gray-400 uppercase mb-2">Tipo do Crédito</label>
          <select value={voucherConfig.discountType} onChange={(e) => setVoucherConfig({...voucherConfig, discountType: e.target.value})} className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-4 py-3 outline-none">
             <option value="bar">Consumação (Bar)</option>
             <option value="ingresso">Entrada (Ingresso)</option>
          </select>
          <p className="text-xs text-gray-500 font-barlow mt-2">Define onde esse crédito poderá ser utilizado.</p>
        </div>
      </div>

      <div className="pt-4">
        <button onClick={handleSaveVoucher} disabled={saving} className="bg-[#d10a0a] text-white px-8 py-3 font-oswald uppercase tracking-widest hover:bg-[#b00808] transition-colors">
          {saving ? 'Salvando...' : 'Salvar Voucher'}
        </button>
      </div>
    </div>
  );
}
