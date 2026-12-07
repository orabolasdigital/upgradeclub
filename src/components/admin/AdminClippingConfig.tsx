import React, { useState, useEffect } from 'react';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { DEFAULT_CLIPPING_ITEMS, isLegacyRgClippingList } from '../../data/defaultClipping';
import { ensureFirebaseAdminAuth, syncClippingCollection } from './seedAgenda';

export function AdminClippingConfig() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    mediaLinks: [] as any[]
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const [snap, clipSnap] = await Promise.all([
        getDoc(doc(db, 'settings', 'home_config')),
        getDocs(collection(db, 'clipping')).catch(() => null),
      ]);

      const dbClipping = clipSnap
        ? clipSnap.docs
            .filter((d) => d.id !== '_init' && d.id !== '_schema_init')
            .map((d) => ({ id: d.id, ...(d.data() as any) }))
            .sort((a, b) => Number(a.order ?? 999) - Number(b.order ?? 999))
        : [];

      if (dbClipping.length > 0 && !isLegacyRgClippingList(dbClipping)) {
        setFormData({ mediaLinks: dbClipping });
      } else if (snap.exists()) {
        const data = snap.data();
        const mediaLinks =
          data.mediaLinks && data.mediaLinks.length > 0 && !isLegacyRgClippingList(data.mediaLinks)
            ? data.mediaLinks
            : DEFAULT_CLIPPING_ITEMS;
        setFormData({ mediaLinks });
      } else {
        setFormData({ mediaLinks: DEFAULT_CLIPPING_ITEMS });
      }
    } catch (e) {
      console.error(e);
      setFormData({
        mediaLinks: DEFAULT_CLIPPING_ITEMS
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await ensureFirebaseAdminAuth();
      const cleanedMediaLinks = JSON.parse(JSON.stringify(formData.mediaLinks));
      await setDoc(doc(db, 'settings', 'home_config'), {
        mediaLinks: cleanedMediaLinks
      }, { merge: true });
      await syncClippingCollection(cleanedMediaLinks);
      alert('Clipping salvo e sincronizado com sucesso!');
    } catch (e: any) {
      console.error(e);
      alert(`Erro ao salvar clipping: ${e?.message || 'Verifique login Google Admin.'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleResetOfficial = () => {
    setFormData({ mediaLinks: DEFAULT_CLIPPING_ITEMS });
  };

  const handleAddField = () => {
    setFormData({
      mediaLinks: [
        ...formData.mediaLinks,
        { title: '', url: '', portal: '', img: '', desc: '', status: 'Ativo' }
      ]
    });
  };

  const handleRemoveField = (index: number) => {
    setFormData({
      mediaLinks: formData.mediaLinks.filter((_, idx) => idx !== index)
    });
  };

  const handleChange = (index: number, key: string, value: string) => {
    const newList = [...formData.mediaLinks];
    newList[index] = { ...newList[index], [key]: value };
    setFormData({ mediaLinks: newList });
  };

  if (loading) return <div className="p-4 text-[#d10a0a] animate-pulse">Carregando clipping...</div>;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="overflow-x-auto border border-white/10 bg-black">
        <table className="w-full border-collapse text-left text-white font-barlow text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-[#0A0A0A] font-oswald text-xs uppercase tracking-widest text-[#d10a0a]">
              <th className="p-3 border-r border-white/10 min-w-[180px]">Título</th>
              <th className="p-3 border-r border-white/10 min-w-[180px]">Link</th>
              <th className="p-3 border-r border-white/10 min-w-[120px]">Portal</th>
              <th className="p-3 border-r border-white/10 w-16 text-center">Imagem</th>
              <th className="p-3 border-r border-white/10 min-w-[180px]">URL da Imagem</th>
              <th className="p-3 border-r border-white/10 min-w-[200px]">Resumo</th>
              <th className="p-3 border-r border-white/10 min-w-[100px] text-center">Status</th>
              <th className="p-4 text-center w-12"></th>
            </tr>
          </thead>
          <tbody>
            {formData.mediaLinks.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-500 font-barlow">
                  Nenhum registro encontrado. Clique em "+ Adicionar Link" para criar um novo.
                </td>
              </tr>
            ) : (
              formData.mediaLinks.map((ml, i) => (
                <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                  <td className="p-1 border-r border-white/10">
                    <input 
                      type="text" 
                      value={ml.title || ''} 
                      onChange={e => handleChange(i, 'title', e.target.value)} 
                      placeholder="Título da matéria"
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
                    <input 
                      type="text" 
                      value={ml.portal || ''} 
                      onChange={e => handleChange(i, 'portal', e.target.value)} 
                      placeholder="Ex: Guia Gay SP"
                      className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 focus:bg-white/5 transition-colors"
                    />
                  </td>
                  <td className="p-1 border-r border-white/10 text-center items-center justify-center">
                    {ml.img ? (
                      <img 
                        src={ml.img} 
                        alt="Preview" 
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 object-cover rounded-sm border border-white/20 mx-auto"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <span className="text-[10px] text-gray-600">S/I</span>
                    )}
                  </td>
                  <td className="p-1 border-r border-white/10">
                    <input 
                      type="text" 
                      value={ml.img || ''} 
                      onChange={e => handleChange(i, 'img', e.target.value)} 
                      placeholder="https://.../thumb.jpg"
                      className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 text-xs focus:bg-white/5 transition-colors font-mono"
                    />
                  </td>
                  <td className="p-1 border-r border-white/10">
                    <input 
                      type="text" 
                      value={ml.desc || ''} 
                      onChange={e => handleChange(i, 'desc', e.target.value)} 
                      placeholder="Breve texto sobre a matéria..."
                      className="w-full bg-transparent border-0 outline-none text-white py-1.5 px-2 focus:bg-white/5 transition-colors"
                    />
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
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          <button 
            type="button" 
            onClick={handleAddField} 
            className="bg-black hover:bg-white/5 border border-white/15 text-[#d10a0a] font-oswald text-xs uppercase tracking-wider px-4 py-2.5 transition-all flex items-center gap-2 cursor-pointer"
          >
            <i className="ph ph-plus-circle text-base"></i> Adicionar Linha
          </button>

          <button 
            type="button" 
            onClick={handleResetOfficial} 
            className="bg-black hover:bg-white/5 border border-white/15 text-blue-400 font-oswald text-xs uppercase tracking-wider px-4 py-2.5 transition-all flex items-center gap-2 cursor-pointer"
          >
            <i className="ph ph-arrows-clockwise text-base"></i> Carregar 21 Links Oficiais
          </button>
        </div>

        <button 
          type="submit" 
          disabled={saving} 
          className="bg-[#d10a0a] text-white font-oswald font-bold px-8 py-3 uppercase tracking-widest hover:bg-[#b00808] transition-all flex items-center gap-2 cursor-pointer"
        >
          {saving ? <i className="ph ph-spinner animate-spin text-xl"></i> : <i className="ph ph-floppy-disk text-xl"></i>}
          {saving ? 'Salvando...' : 'Salvar Clipping'}
        </button>
      </div>
    </form>
  );
}
