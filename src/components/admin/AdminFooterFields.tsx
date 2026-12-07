import React from 'react';

import { ImageInput } from './ImageInput';

export function AdminFooterFields({ formData, setFormData, handleImageUpload, uploadingImage }: any) {
  const updateList = (listName: string, index: number, field: string, value: string) => {
    const list = [...formData[listName]];
    list[index] = { ...list[index], [field]: value };
    setFormData({ ...formData, [listName]: list });
  };

  const addToList = (listName: string, template: any) => {
    const list = [...(formData[listName] || [])];
    list.push({ ...template, id: Date.now().toString() });
    setFormData({ ...formData, [listName]: list });
  };

  const removeFromList = (listName: string, index: number) => {
    const list = [...formData[listName]];
    list.splice(index, 1);
    setFormData({ ...formData, [listName]: list });
  };

  const renderLinkList = (listName: string, titleField: string) => (
    <div className="bg-[#111] p-4 border border-white/5 mb-6">
      <div className="mb-4">
        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Título da Coluna</label>
        <input type="text" value={formData[titleField] || ''} onChange={e => setFormData({ ...formData, [titleField]: e.target.value })} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none text-sm" />
      </div>
      <div className="flex justify-between items-center mb-4">
        <h4 className="font-oswald text-sm uppercase text-[#d10a0a]">Links</h4>
        <button type="button" onClick={() => addToList(listName, { name: 'Novo Link', url: '#' })} className="btn-admin-secondary text-xs px-3 py-1">+ Link</button>
      </div>
      <div className="space-y-3">
        {(formData[listName] || []).map((item: any, idx: number) => (
          <div key={item.id || idx} className="flex gap-2">
            <input type="text" placeholder="Nome" value={item.name} onChange={e => updateList(listName, idx, 'name', e.target.value)} className="flex-1 bg-black border border-white/20 p-2 text-white text-xs outline-none focus:border-[#d10a0a]" />
            <input type="text" placeholder="URL" value={item.url} onChange={e => updateList(listName, idx, 'url', e.target.value)} className="flex-1 bg-black border border-white/20 p-2 text-white text-xs outline-none focus:border-[#d10a0a]" />
            <button type="button" onClick={() => removeFromList(listName, idx)} className="text-red-500 hover:text-red-400 px-2"><i className="ph ph-trash"></i></button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <section className="border border-white/10 p-6 bg-black mt-10">
      <h3 className="font-oswald text-2xl uppercase tracking-widest text-[#d10a0a] mb-6 border-b border-white/10 pb-4">Configurações do Rodapé</h3>
      
      <div className="space-y-6">
        <div>
          <ImageInput value={formData.footerLogo} onChange={url => setFormData({ ...formData, footerLogo: url })} folder="Rodapé" label="Logo do Rodapé (WebP)" />
        </div>

        <div>
          <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto Resumo (Abaixo do Logo)</label>
          <textarea value={formData.footerText || ''} onChange={e => setFormData({ ...formData, footerText: e.target.value })} className="w-full h-24 bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
        </div>

        <div>
          <div className="flex justify-between items-center mb-4">
             <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm">Redes Sociais</label>
             <button type="button" onClick={() => addToList('footerSocials', { type: 'link', link: '#' })} className="btn-admin-secondary text-xs px-3 py-1">+ Rede</button>
          </div>
          <div className="space-y-3">
            {(formData.footerSocials || []).map((social: any, idx: number) => (
              <div key={social.id || idx} className="flex gap-2">
                <input type="text" placeholder="Ícone (ex: whatsapp, instagram, facebook, twitter, google)" value={social.type} onChange={e => updateList('footerSocials', idx, 'type', e.target.value)} className="w-[120px] bg-black border border-white/20 p-2 text-white text-xs outline-none focus:border-[#d10a0a]" />
                <input type="text" placeholder="URL / Link" value={social.link} onChange={e => updateList('footerSocials', idx, 'link', e.target.value)} className="flex-1 bg-black border border-white/20 p-2 text-white text-xs outline-none focus:border-[#d10a0a]" />
                <button type="button" onClick={() => removeFromList('footerSocials', idx)} className="text-red-500 hover:text-red-400 px-2"><i className="ph ph-trash"></i></button>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-white/10">
          {renderLinkList('footerCol1Links', 'footerCol1Title')}
          {renderLinkList('footerCol2Links', 'footerCol2Title')}
          {renderLinkList('footerCol3Links', 'footerCol3Title')}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-white/10">
           <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Horários de Funcionamento</label>
              <textarea value={formData.footerHoursText || ''} onChange={e => setFormData({ ...formData, footerHoursText: e.target.value })} className="w-full h-32 bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" placeholder="Linhas múltiplas para cada dia..."></textarea>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2 mt-4">Aviso de Horário (Destaque em Laranja)</label>
              <input type="text" value={formData.footerHoursWarning || ''} onChange={e => setFormData({ ...formData, footerHoursWarning: e.target.value })} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none text-sm" />
           </div>
           <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Email de Contato</label>
              <input type="text" value={formData.footerEmail || ''} onChange={e => setFormData({ ...formData, footerEmail: e.target.value })} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none mb-4 text-sm" />
              
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Onde Estamos (Endereço)</label>
              <textarea value={formData.footerAddress || ''} onChange={e => setFormData({ ...formData, footerAddress: e.target.value })} className="w-full h-24 bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" placeholder="Linhas múltiplas para o endereço..."></textarea>
           </div>
        </div>
      </div>
    </section>
  );
}
