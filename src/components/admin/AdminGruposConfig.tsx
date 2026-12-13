import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/pdvDb';

export function AdminGruposConfig() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    communities: [] as any[],
    categories: ['Comunidades Oficiais', 'Grupos Facebook', 'Outros'] as string[]
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'home_config'));
      let communities: any[] = [];
      let categories: string[] = ['Comunidades Oficiais', 'Grupos Facebook', 'Outros'];

      if (snap.exists()) {
        const data = snap.data();
        communities = data.communities || [];
        if (communities.length === 0) {
            communities = [
              { title: '[Upgrade Club] AGENDA (Comunidade)', link: 'https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5', desc: 'Canal de divulgação semanal dos eventos e recados do Upgrade Club, aberto a todos, só os administradores podem postar!', icon: 'calendar', status: 'ativo', category: 'Comunidades Oficiais' },
              { title: '[Upgrade Club] CLUBE SP', link: 'https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha', desc: '', icon: 'chat', status: 'ativo', category: 'Comunidades Oficiais' },
              { title: '[Upgrade Club] MEMBROS', link: 'https://chat.whatsapp.com/Kl21PU5wDqI8FNmAJw350n', desc: 'Apenas frequentadores e membros de São Paulo. Grupo destinado a conversas quentes entre homens e que curtem todos os tipos de fetiche e que frequentam o Upgrade Club. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.', icon: 'chat', status: 'ativo', category: 'Comunidades Oficiais' },
              { title: '[Upgrade Club] PIG & PISS', link: 'https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1', desc: 'Apenas frequentadores e membros que residem em São Paulo. Grupo destinado para quem curte pig, piss, spit e fluidos corporais. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.', icon: 'pig', status: 'ativo', category: 'Comunidades Oficiais' },
              { title: '[Upgrade Club] FIST CLUB', link: 'https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ', desc: 'Apenas frequentadores e membros das noites de Fisting do clube. Grupo destinado para quem é praticante e frequentador de fist. Saiu por qualquer motivo, só entra fazendo cadastro presencialmente no evento de fisting', icon: 'fist', status: 'ativo', category: 'Comunidades Oficiais' },
              { title: '[Upgrade Club] SCAT CLUB', link: 'https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6', desc: 'Apenas frequentadores e membros do evento Scat Raw do clube. Grupo destinado para quem é praticante de scat e praticas extremas. Saiu por qualquer motivo, só entra com o próximo voucher de compra do evento.', icon: 'poop', status: 'ativo', category: 'Comunidades Oficiais' },
              { title: '[Upgrade Club] BRASIL', link: 'https://upgradeclub.com.br/guias/gruposwhatsappupgradeclub', desc: 'Lista de links de grupos de whatsapp do Brasil todo', icon: 'whatsapp', status: 'ativo', category: 'Comunidades Oficiais' }
            ];
        }
        categories = data.grupoCategories && data.grupoCategories.length > 0 ? data.grupoCategories : ['Comunidades Oficiais', 'Grupos Facebook', 'Outros'];
      }

      setFormData({
        communities: communities.map((c: any) => ({
          ...c,
          status: c.status !== undefined ? c.status : 'ativo'
        })),
        categories: categories
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = JSON.parse(JSON.stringify(formData.communities));
      await setDoc(doc(db, 'settings', 'home_config'), {
        communities: payload,
        grupoCategories: formData.categories
      }, { merge: true });
      alert('Grupos salvos com sucesso!');
    } catch (e) {
      alert('Erro ao salvar grupos.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddField = (categoryName?: string) => {
    const cat = typeof categoryName === 'string' ? categoryName : undefined;
    setFormData({
      ...formData,
      communities: [
        ...formData.communities,
        { 
          title: '', 
          link: '', 
          icon: cat?.toLowerCase().includes('facebook') ? 'facebook' : 'whatsapp', 
          status: 'ativo', 
          category: cat || formData.categories[0] || 'Comunidades Oficiais' 
        }
      ]
    });
  };

  const handleRemoveField = (index: number) => {
    setFormData({
      ...formData,
      communities: formData.communities.filter((_, idx) => idx !== index)
    });
  };

  const handleChange = (index: number, key: string, value: any) => {
    const newList = [...formData.communities];
    newList[index] = { ...newList[index], [key]: value };
    setFormData({ ...formData, communities: newList });
  };

  if (loading) return <div className="p-4 text-[#d10a0a] animate-pulse">Carregando grupos...</div>;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="mb-6 p-4 border border-white/10 bg-[#0a0a0a]">
        <label className="block text-white font-oswald uppercase tracking-widest text-sm mb-2 text-[#d10a0a]">
          Ordem e Nomes das Categorias (Uma por linha)
        </label>
        <p className="text-xs text-gray-500 mb-3 font-barlow">
          A ordem das linhas nesta caixa define a ordem das categorias na página Guias. 
          Se você alterar o nome de uma categoria aqui, certifique-se de atualizá-la nos itens abaixo também.
        </p>
        <textarea
          rows={4}
          value={formData.categories.join('\n')}
          onChange={(e) => setFormData({ ...formData, categories: e.target.value.split('\n') })}
          className="w-full bg-black border border-white/10 text-white p-3 font-mono text-sm outline-none focus:border-[#d10a0a] transition-colors"
          placeholder="Comunidades Oficiais RG&#10;Grupos Facebook&#10;Outros"
        />
      </div>

          {(() => {
             const cats = formData.categories.map(c => c.trim()).filter(Boolean);
             if (cats.length === 0) cats.push('Geral'); // fallback
             
             return cats.map(cat => {
                const itemsInCat = formData.communities.map((c, idx) => ({ ...c, originalIndex: idx })).filter(c => {
                   const cCat = c.category?.trim() || cats[0];
                   return cCat === cat || (!cats.includes(cCat) && cat === cats[cats.length - 1]); // the last category acts as fallback for unknowns
                });

                return (
                  <div key={cat} className="mb-8">
                     <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a] mb-3">{cat}</h3>
                     <div className="overflow-x-auto border border-white/10 bg-black">
                       <table className="w-full border-collapse text-left text-white font-barlow text-sm">
                         <thead>
                           <tr className="border-b border-white/10 bg-[#0A0A0A] font-oswald text-xs uppercase tracking-widest text-gray-400">
                             <th className="p-3 border-r border-white/10 min-w-[200px]">Nome</th>
                             <th className="p-3 border-r border-white/10 min-w-[200px]">Categoria</th>
                             <th className="p-3 border-r border-white/10 min-w-[250px]">Link</th>
                             <th className="p-3 border-r border-white/10 min-w-[150px]">Tipo/Plataforma</th>
                             <th className="p-3 border-r border-white/10 min-w-[180px]">Ícone</th>
                             <th className="p-3 border-r border-white/10 min-w-[100px] text-center">Status</th>
                             <th className="p-2 text-center w-12"></th>
                           </tr>
                         </thead>
                         <tbody>
                           {itemsInCat.length === 0 ? (
                             <tr>
                               <td colSpan={7} className="p-8 text-center text-gray-500 font-barlow">
                                 Nenhum grupo configurado nesta categoria.
                               </td>
                             </tr>
                           ) : (
                             itemsInCat.map((c) => {
                               const i = c.originalIndex;
                               return (
                               <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                                 <td className="p-1 border-r border-white/10">
                                   <input 
                                     type="text" 
                                     value={c.title || ''} 
                                     onChange={e => handleChange(i, 'title', e.target.value)} 
                                     placeholder="Nome do Grupo"
                                     className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 focus:bg-white/5 transition-colors"
                                   />
                                 </td>
                                 <td className="p-1 border-r border-white/10">
                                   <select 
                                     value={c.category || cats[0]} 
                                     onChange={e => handleChange(i, 'category', e.target.value)}
                                     className="w-full bg-black border border-white/10 text-white p-1.5 text-xs outline-none focus:border-[#d10a0a]"
                                   >
                                     {cats.map(catOpt => (
                                       <option key={catOpt} value={catOpt}>{catOpt}</option>
                                     ))}
                                     {!cats.includes(c.category) && c.category && (
                                       <option key={`unknown-${c.category}`} value={c.category}>{c.category} (Desconhecida)</option>
                                     )}
                                   </select>
                                 </td>
                                 <td className="p-1 border-r border-white/10">
                                   <input 
                                     type="text" 
                                     value={c.link || ''} 
                                     onChange={e => handleChange(i, 'link', e.target.value)} 
                                     placeholder="https://chat.whatsapp.com/..."
                                     className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 text-xs focus:bg-white/5 transition-colors font-mono"
                                   />
                                 </td>
                                 <td className="p-1 border-r border-white/10">
                                   <select 
                                     value={c.platform || c.icon || 'whatsapp'} 
                                     onChange={e => {
                                       handleChange(i, 'platform', e.target.value);
                                       if (['whatsapp', 'telegram', 'instagram', 'twitter', 'facebook', 'users'].includes(e.target.value)) {
                                          handleChange(i, 'icon', e.target.value);
                                       }
                                     }}
                                     className="w-full bg-black border border-white/10 text-white p-1.5 text-xs outline-none focus:border-[#d10a0a]"
                                   >
                                     <option value="whatsapp">WhatsApp</option>
                                     <option value="telegram">Telegram</option>
                                     <option value="instagram">Instagram</option>
                                     <option value="twitter">Twitter / X</option>
                                     <option value="facebook">Facebook</option>
                                     <option value="comunidade">Comunidade Geral</option>
                                     <option value="site">Site/Portal</option>
                                   </select>
                                 </td>
                                 <td className="p-1 border-r border-white/10">
                                   <div className="flex items-center gap-2 px-2">
                                     <span className="text-xl text-[#d10a0a] font-bold shrink-0">
                                       {c.icon === 'whatsapp' && <i className="ph ph-whatsapp-logo"></i>}
                                       {c.icon === 'telegram' && <i className="ph ph-paper-plane"></i>}
                                       {c.icon === 'instagram' && <i className="ph ph-instagram-logo"></i>}
                                       {c.icon === 'twitter' && <i className="ph ph-twitter-logo"></i>}
                                       {c.icon === 'facebook' && <i className="ph ph-facebook-logo"></i>}
                                       {c.icon === 'calendar' && <i className="ph ph-calendar-blank"></i>}
                                       {c.icon === 'chat' && <i className="ph ph-chat-circle-dots"></i>}
                                       {c.icon === 'pig' && <i className="ph ph-piggy-bank"></i>}
                                       {c.icon === 'fist' && <i className="ph ph-hand-fist"></i>}
                                       {c.icon === 'poop' && <i className="ph ph-toilet"></i>}
                                       {c.icon === 'users' && <i className="ph ph-users-three"></i>}
                                     </span>
                                     <select 
                                       value={c.icon || 'whatsapp'} 
                                       onChange={e => handleChange(i, 'icon', e.target.value)}
                                       className="bg-black border border-white/10 text-white p-1 text-xs outline-none focus:border-[#d10a0a] flex-1"
                                     >
                                       <option value="whatsapp">💬 WhatsApp</option>
                                       <option value="calendar">🗓️ Agenda / Calendário</option>
                                       <option value="chat">💬 Chat / Conversas</option>
                                       <option value="pig">🐷 Pig & Piss</option>
                                       <option value="fist">👊 Fist Club</option>
                                       <option value="poop">🚽 Scat Club</option>
                                       <option value="telegram">✈️ Telegram</option>
                                       <option value="instagram">📸 Instagram</option>
                                       <option value="twitter">🐦 Twitter / X</option>
                                       <option value="facebook">👤 Facebook</option>
                                       <option value="users">👥 Link Geral</option>
                                     </select>
                                   </div>
                                 </td>
                                 <td className="p-1 border-r border-white/10 text-center">
                                   <select 
                                     value={c.status || 'ativo'} 
                                     onChange={e => handleChange(i, 'status', e.target.value)}
                                     className="bg-black border border-white/10 text-white p-1 text-xs outline-none focus:border-[#d10a0a] mx-auto block"
                                   >
                                     <option value="ativo">🟢 Ativo</option>
                                     <option value="inativo">🔴 Inativo</option>
                                   </select>
                                 </td>
                                 <td className="p-2 text-center">
                                   <button 
                                     type="button" 
                                     onClick={() => handleRemoveField(i)} 
                                     title="Excluir"
                                     className="text-red-500 hover:text-red-400 transition-colors p-1 cursor-pointer"
                                   >
                                     <i className="ph ph-trash text-lg"></i>
                                   </button>
                                 </td>
                               </tr>
                               );
                             })
                           )}
                         </tbody>
                       </table>
                       <div className="p-3 bg-[#050505] border-t border-white/5 flex justify-start">
                         <button 
                           type="button" 
                           onClick={() => handleAddField(cat)} 
                           className="text-xs font-oswald uppercase tracking-wider text-[#d10a0a] hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
                         >
                           <i className="ph ph-plus-circle text-sm"></i> Adicionar Grupo em "{cat}"
                         </button>
                       </div>
                     </div>
                  </div>
                );
             });
          })()}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <button 
          type="button" 
          onClick={() => handleAddField()} 
          className="bg-black hover:bg-white/5 border border-white/15 text-[#d10a0a] font-oswald text-xs uppercase tracking-wider px-4 py-2.5 transition-all flex items-center gap-2 cursor-pointer self-start"
        >
          <i className="ph ph-plus-circle text-base"></i> Adicionar Grupo
        </button>

        <button 
          type="submit" 
          className="bg-[#d10a0a] text-white font-oswald font-bold px-8 py-3 uppercase tracking-widest hover:bg-[#b00808] transition-all flex items-center gap-2 cursor-pointer"
          disabled={saving}
        >
          {saving ? <i className="ph ph-spinner animate-spin text-xl"></i> : <i className="ph ph-floppy-disk text-xl"></i>}
          {saving ? 'Salvando...' : 'Salvar Grupos'}
        </button>
      </div>
    </form>
  );
}
