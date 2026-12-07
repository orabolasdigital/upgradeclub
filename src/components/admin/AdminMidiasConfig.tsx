import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';

export function AdminMidiasConfig() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: 'MÍDIAS SOCIAIS E VÍDEOS',
    description: 'Acompanhe nossos conteúdos exclusivos',
    links: [] as any[],
    categories: ['XVIDEOS', 'TWITTER / X', 'INSTAGRAM', 'OUTRO'] as string[]
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'midias_config'));
      if (snap.exists()) {
        const data = snap.data();
        setFormData({
          title: data.title || 'MÍDIAS SOCIAIS E VÍDEOS',
          description: data.description || 'Acompanhe nossos conteúdos exclusivos',
          links: data.links || [],
          categories: data.midiaCategories && data.midiaCategories.length > 0 ? data.midiaCategories : ['XVIDEOS', 'TWITTER / X', 'INSTAGRAM', 'OUTRO']
        });
      }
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
      const mediaItems = formData.links.map(link => ({
        title: link.title || '',
        url: link.url || '',
        link: link.url || '',
        platform: link.platform || '',
        img: link.img || '',
        status: (link.status || 'Ativo').toLowerCase()
      }));

      const payload = {
        title: formData.title,
        description: formData.description,
        links: formData.links,
        mediaItems: mediaItems,
        midiaCategories: formData.categories
      };
      await setDoc(doc(db, 'settings', 'midias_config'), payload, { merge: true });
      alert('Mídias salvas com sucesso!');
    } catch (e) {
      alert('Erro ao salvar mídias.');
    } finally {
      setSaving(false);
    }
  };

  const handleImportLegacy = () => {
    // ... logic is unchanged ...
    const legacyLinks = [
      { title: 'Vídeo 1', platform: 'XVIDEOS', img: 'https://thumb-cdn77.xvideos-cdn.com/da7d3f28-1798-484c-aee6-a7928c39af7d/0/xv_30_t.jpg', url: 'https://www.xvideos.com/video.hbtioao073d/perdido_na_zona_xxx' },
      { title: 'Vídeo 2', platform: 'XVIDEOS', img: 'https://static.wixstatic.com/media/02c8e0_721825a8629b47ab9605890832545426~mv2.png', url: 'https://www.xvideos.com/video.hcdmdohe579/um_nerd_na_zona_xxx' },
      { title: 'Vídeo 3', platform: 'XVIDEOS', img: 'https://thumb-cdn77.xvideos-cdn.com/cae5d841-3a53-4684-b9fb-e83f79188859/0/xv_10_t.jpg', url: 'https://www.xvideos.com/video.kucocmb21d1/danilo_prates_encontra_novinho_nerd_na_zona_e_faz_ele_chupar_seu_pau' },
      { title: 'Vídeo 4', platform: 'XVIDEOS', img: 'https://thumbs-gcore.xvideos-cdn.com/f42bc3de-f79a-493f-97fc-752a40ff9c53/0/xv_12_t.jpg', url: 'https://www.xvideos.com/video.hfkhkhme4a5/o_peao_e_o_chefe_de_seguranca' },
      { title: 'Vídeo 5', platform: 'XVIDEOS', img: 'https://thumb-cdn77.xvideos-cdn.com/e1aa91c0-00a4-48c4-bfc6-c3990327efb3/0/xv_7_t.jpg', url: 'https://www.xvideos.com/video.kouleuva837/dominic_e_junio_fodendo_no_meio_da_zona' },
      { title: 'Vídeo 6', platform: 'XVIDEOS', img: 'https://static.wixstatic.com/media/02c8e0_1c69752008da4d7881259c144517fb82~mv2.png', url: 'https://www.xvideos.com/video.kucocbkb1db/felipe_escorpiao_sendo_chupado_por_j._colaco_no_rg_bar' },
      { title: 'Vídeo 7', platform: 'XVIDEOS', img: 'https://thumb-cdn77.xvideos-cdn.com/a831c51d-638f-49d8-bde1-03e9a09bbed7/0/xv_11_t.jpg', url: 'https://www.xvideos.com/video.idokdib4b09/felipe_escorpiao_num_sexo_gay_solo_muito_quente' },
      { title: 'Vídeo 8', platform: 'XVIDEOS', img: 'https://static.wixstatic.com/media/02c8e0_2fb0db76e43c4895a48a66a2f3b5aa6e~mv2.png', url: 'https://www.xvideos.com/video.hmbivko538b/na_zona_xxx' },
      { title: 'Vídeo 9', platform: 'XVIDEOS', img: 'https://static.wixstatic.com/media/02c8e0_22d67b31907e4feea645409b7d37dfad~mv2.png', url: 'https://www.xvideos.com/video.hofavhk4fa1/sexo_gay_com_bdsm_e_sacanagens_entre_um_macho_dominador_e_outro_submisso' },
      { title: 'Vídeo 10', platform: 'XVIDEOS', img: 'https://thumb-cdn77.xvideos-cdn.com/e83a8966-c6b5-4359-a848-36186be3182a/0/xv_5_t.jpg', url: 'https://www.xvideos.com/video.uaoaiahe664/lucas_rocha_socando_com_forca_no_brutto' },
      { title: 'Vídeo 11', platform: 'XVIDEOS', img: 'https://thumb-cdn77.xvideos-cdn.com/01eaa5b3-f24a-41ce-aed4-47a353fd7a64/0/xv_19_t.jpg', url: 'https://www.xvideos.com/video.ucovupoff29/lucao_metendo_na_passivinha_fetichista' },
      { title: 'Vídeo 12', platform: 'XVIDEOS', img: 'https://thumb-cdn77.xvideos-cdn.com/38a170da-1ae7-4798-ad82-f97cad6f8b76/0/xv_30_t.jpg', url: 'https://www.xvideos.com/video.ubhciuv99d2/lucao_tocando_uma_e_falando_putaria' },
      { title: 'Vídeo 13', platform: 'XVIDEOS', img: 'https://thumb-cdn77.xvideos-cdn.com/8503a8d7-5bd7-4336-827c-094e8d814eec/0/xv_13_t.jpg', url: 'https://www.xvideos.com/video.uaaaueva6f9/lucao_metendo_e_fistando' },
      { title: 'Vídeo 14', platform: 'XVIDEOS', img: 'https://thumb-cdn77.xvideos-cdn.com/2cab7c60-c6eb-49cd-b8b3-d9092a32dcfb/0/xv_13_t.jpg', url: 'https://www.xvideos.com/video.uamkfavba95/motoqueiro_lucas_rocha_numa_pegacao_gostosa' },
      { title: 'Vídeo 15', platform: 'XVIDEOS', img: 'https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png', url: 'https://scatbook.com/site/post/ab20cc59-93a1-4399-829c-fce955909dff' },

      { title: 'Cena TT 1', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1318287683710496771' },
      { title: 'Cena TT 2', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1715036401006252111' },
      { title: 'Cena TT 3', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1704243045531582736' },
      { title: 'Cena TT 4', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1704210023197393303' },
      { title: 'Cena TT 5', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1692312567664808055' },
      { title: 'Cena TT 6', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1692229929742606604' },
      { title: 'Cena TT 7', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1692148551315345811' },
      { title: 'Cena TT 8', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1691954070792155490' },
      { title: 'Cena TT 9', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1691196170683469824' },
      { title: 'Cena TT 10', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1689114675365974017' },
      { title: 'Cena TT 11', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/i/status/1676989557760204800' },
      { title: 'Cena TT 12', platform: 'TWITTER / X', img: '', url: 'https://x.com/smokerOtter/status/1875268112490360871/video/1' },
      { title: 'Cena TT 13', platform: 'TWITTER / X', img: '', url: 'https://x.com/smokerOtter/status/1858205654290186480/video/1' },
      { title: 'Cena TT 14', platform: 'TWITTER / X', img: '', url: 'https://x.com/freewolfxxx/status/1875272587695296726/video/1' },
      { title: 'Cena TT 15', platform: 'TWITTER / X', img: '', url: 'https://x.com/freewolfxxx/status/1874620252904100246/video/1' },
      { title: 'Cena TT 16', platform: 'TWITTER / X', img: '', url: 'https://x.com/freewolfxxx/status/1891614457308029155' },
      { title: 'Cena TT 17', platform: 'TWITTER / X', img: '', url: 'https://x.com/LuccaDeFisten/status/1882957465161285931/video/1' },
      { title: 'Foto TT 1', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1716185885065060462/photo/1' },
      { title: 'Foto TT 2', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1715866486235897911/photo/1' },
      { title: 'Foto TT 3', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1715245087196598394/photo/1' },
      { title: 'Foto TT 4', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1714972584318472519/photo/1' },
      { title: 'Foto TT 5', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1714622008363725236/photo/1' },
      { title: 'Foto TT 6', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1713210135504363701/photo/1' },
      { title: 'Foto TT 7', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1712790561420181792/photo/1' },
      { title: 'Foto TT 8', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1712162379478266243/photo/1' },
      { title: 'Foto TT 9', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1690244227395952640/photo/1' },
      { title: 'Foto TT 10', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1688958352045355016/photo/1' },
      { title: 'Foto TT 11', platform: 'TWITTER / X', img: '', url: 'https://twitter.com/fernando_brutto/status/1666927729093009408/photo/1' },
      { title: 'Foto TT 12', platform: 'TWITTER / X', img: '', url: 'https://x.com/smokerOtter/status/1855639183898927518/photo/1' },
      { title: 'Foto TT 13', platform: 'TWITTER / X', img: '', url: 'https://x.com/freewolfxxx/status/1877811365068358115/photo/1' },

      { title: 'Insta 1', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/Cye0WferaSS/?img_index=1' },
      { title: 'Insta 2', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CyUHQDpPVIU/?img_index=4' },
      { title: 'Insta 3', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CyPZyiNOFWH/' },
      { title: 'Insta 4', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CytHGwprmuU/' },
      { title: 'Insta 5', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CQbEscWH4zG/' },
      { title: 'Insta 6', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CQYa501HPk4/' },
      { title: 'Insta 7', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CylgLvZv9Eu/' },
      { title: 'Insta 8', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CyijdQiO0wm/' },
      { title: 'Insta 9', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CyRG6z9vbC_/' },
      { title: 'Insta 10', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CwYqAhKPj5M/' },
      { title: 'Insta 11', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CwDDcGfOM1T/' },
      { title: 'Insta 12', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CvKfmarvAKj/' },
      { title: 'Insta 13', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CtsWNEcL2xu/' },
      { title: 'Insta 14', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/CtCIDZnuWJt/' },
      { title: 'Insta 15', platform: 'INSTAGRAM', img: '', url: 'https://www.instagram.com/p/Cp-8b-SuOLw/' }
    ];

    setFormData({
       ...formData,
       links: [...formData.links, ...legacyLinks]
    });
  };

  const handleAddField = () => {
    setFormData({
      ...formData,
      links: [
        ...formData.links,
        { title: '', url: '', img: '', platform: formData.categories[0] || 'OUTRO', status: 'Ativo' }
      ]
    });
  };

  const handleRemoveField = (index: number) => {
    setFormData({
      ...formData,
      links: formData.links.filter((_, idx) => idx !== index)
    });
  };

  const handleChange = (index: number, key: string, value: string) => {
    const newList = [...formData.links];
    newList[index] = { ...newList[index], [key]: value };
    setFormData({ ...formData, links: newList });
  };

  if (loading) return <div className="p-4 text-[#d10a0a] animate-pulse">Carregando mídias...</div>;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#0A0A0A] p-4 border border-white/5 rounded">
        <div className="text-gray-400 font-barlow text-sm">
          Acompanhe os códigos de vídeos já importados de redes sociais ou adicione novos registros no sistema.
        </div>
        <button 
          type="button" 
          onClick={handleImportLegacy} 
          className="text-xs bg-white/10 hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] text-white font-oswald border border-white/15 px-3 py-1.5 uppercase tracking-widest transition-all flex items-center gap-2 cursor-pointer"
        >
          <i className="ph ph-download-simple"></i> Importar Mídias Antigas da Galeria
        </button>
      </div>

      <div className="mb-6 p-4 border border-white/10 bg-[#0a0a0a]">
        <label className="block text-white font-oswald uppercase tracking-widest text-sm mb-2 text-[#d10a0a]">
          Ordem e Nomes das Categorias de Mídia (Uma por linha)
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
          placeholder="XVIDEOS&#10;TWITTER / X&#10;INSTAGRAM&#10;OUTRO"
        />
      </div>

          {(() => {
             const cats = formData.categories.map(c => c.trim()).filter(Boolean);
             if (cats.length === 0) cats.push('OUTRO');

             return cats.map(cat => {
                const itemsInCat = formData.links.map((link, idx) => ({ ...link, originalIndex: idx })).filter(m => {
                   const mCat = m.platform?.trim() || cats[0];
                   return mCat === cat || (!cats.includes(mCat) && cat === cats[cats.length - 1]);
                });
                if (itemsInCat.length === 0 && cat !== cats[0]) return null;

                return (
                  <div key={cat} className="mb-8">
                     <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a] mb-3">{cat}</h3>
                     <div className="overflow-x-auto border border-white/10 bg-black">
                       <table className="w-full border-collapse text-left text-white font-barlow text-sm">
                         <thead>
                           <tr className="border-b border-white/10 bg-[#0A0A0A] font-oswald text-xs uppercase tracking-widest text-gray-400">
                             <th className="p-3 border-r border-white/10 min-w-[200px]">Título</th>
                             <th className="p-3 border-r border-white/10 min-w-[250px]">Link</th>
                             <th className="p-3 border-r border-white/10 min-w-[150px]">Categoria (Plataforma)</th>
                             <th className="p-3 border-r border-white/10 min-w-[250px]">Thumbnail (URL + Imagem)</th>
                             <th className="p-3 border-r border-white/10 min-w-[100px] text-center">Status</th>
                             <th className="p-2 text-center w-12"></th>
                           </tr>
                         </thead>
                         <tbody>
                           {itemsInCat.length === 0 ? (
                             <tr>
                               <td colSpan={6} className="p-8 text-center text-gray-500 font-barlow">
                                  Nenhuma mídia nesta categoria.
                               </td>
                             </tr>
                           ) : (
                             itemsInCat.map((ml) => {
                               const i = ml.originalIndex;
                               return (
                               <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                                 <td className="p-1 border-r border-white/10">
                                   <input 
                                     type="text" 
                                     value={ml.title || ''} 
                                     onChange={e => handleChange(i, 'title', e.target.value)} 
                                     placeholder="Título da mídia / vídeo"
                                     className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 focus:bg-white/5 transition-colors"
                                   />
                                 </td>
                                 <td className="p-1 border-r border-white/10">
                                   <input 
                                     type="text" 
                                     value={ml.url || ''} 
                                     onChange={e => handleChange(i, 'url', e.target.value)} 
                                     placeholder="https://..."
                                     className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 text-xs focus:bg-white/5 transition-colors font-mono"
                                   />
                                 </td>
                                 <td className="p-1 border-r border-white/10">
                                   <select 
                                     value={ml.platform || cats[0]} 
                                     onChange={e => handleChange(i, 'platform', e.target.value)}
                                     className="w-full bg-black border border-white/10 text-white p-1.5 text-xs outline-none focus:border-[#d10a0a]"
                                   >
                                     {cats.map(catOpt => (
                                       <option key={catOpt} value={catOpt}>{catOpt}</option>
                                     ))}
                                     {!cats.includes(ml.platform) && ml.platform && (
                                       <option value={ml.platform}>{ml.platform} (Desconhecida)</option>
                                     )}
                                   </select>
                                 </td>
                                 <td className="p-1 border-r border-white/10">
                                   <div className="flex items-center gap-2">
                                     {ml.img ? (
                                       <img 
                                         src={ml.img} 
                                         alt="Preview" 
                                         referrerPolicy="no-referrer"
                                         className="w-8 h-8 object-cover rounded-sm border border-white/20 shrink-0"
                                         onError={(e) => {
                                           (e.target as HTMLImageElement).style.display = 'none';
                                         }}
                                       />
                                     ) : (
                                       <span className="text-[10px] text-gray-600 shrink-0">S/I</span>
                                     )}
                                     <input 
                                       type="text" 
                                       value={ml.img || ''} 
                                       onChange={e => handleChange(i, 'img', e.target.value)} 
                                       placeholder="URL da imagem (jpg, webp, png)"
                                       className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 text-xs focus:bg-white/5 transition-colors font-mono flex-1"
                                     />
                                   </div>
                                 </td>
                                 <td className="p-1 border-r border-white/10 text-center">
                                   <select 
                                     value={ml.status || 'Ativo'} 
                                     onChange={e => handleChange(i, 'status', e.target.value)}
                                     className="bg-black border border-white/10 text-white p-1 text-xs outline-none focus:border-[#d10a0a] mx-auto block"
                                   >
                                     <option value="Ativo">🟢 Ativo</option>
                                     <option value="Inativo">🔴 Inativo</option>
                                   </select>
                                 </td>
                                 <td className="p-2 text-center">
                                   <button 
                                     type="button" 
                                     onClick={() => handleRemoveField(i)} 
                                     title="Excluir"
                                     className="text-red-500 hover:text-red-400 transition-colors p-1"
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
                     </div>
                  </div>
                );
             });
          })()}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <button 
          type="button" 
          onClick={handleAddField} 
          className="bg-black hover:bg-white/5 border border-white/15 text-[#d10a0a] font-oswald text-xs uppercase tracking-wider px-4 py-2.5 transition-all flex items-center gap-2 cursor-pointer self-start"
        >
          <i className="ph ph-plus-circle text-base"></i> Adicionar Mídia
        </button>

        <button 
          type="submit" 
          className="bg-[#d10a0a] text-white font-oswald font-bold px-8 py-3 uppercase tracking-widest hover:bg-[#b00808] transition-all flex items-center gap-2 cursor-pointer"
          disabled={saving}
        >
          {saving ? <i className="ph ph-spinner animate-spin text-xl"></i> : <i className="ph ph-floppy-disk text-xl"></i>}
          {saving ? 'Salvando...' : 'Salvar Mídias'}
        </button>
      </div>
    </form>
  );
}
