import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, storage } from '../../lib/firebase';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';
import { ImageInput } from './ImageInput';
import { AdminHeader } from './ui/AdminHeader';
import { OFFICIAL_GALLERY_CATEGORIES, resolveOfficialGalleryCategories } from '../../data/officialGallery';
import { ensureFirebaseAdminAuth } from './seedAgenda';
import { adminSave } from '../../utils/adminApi';

export interface GalleryItem {
  image: string; // The thumbnail/image to display
  label: string; // The label/caption
  link?: string; // Optional external link to open when clicked
}

export interface GalleryCategory {
  title: string;
  items: GalleryItem[];
}

export interface LocationBannerConfig {
  title: string;
  text: string;
  buttonText: string;
  image?: string;
}

export function AdminGalleryConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [locationBanner, setLocationBanner] = useState<LocationBannerConfig>({
    title: 'Locação para produções e conteúdos.',
    text: 'O cenário perfeito para criadores de conteúdo. Atmosfera underground autêntica, liberdade total e privacidade para as suas gravações.',
    buttonText: 'FAÇA SUA RESERVA',
  });
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const docRef = doc(db, 'settings', 'gallery_config');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setCategories(resolveOfficialGalleryCategories(data.categories));
        if (data.locationBanner) {
           setLocationBanner(data.locationBanner);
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
        setCategories(OFFICIAL_GALLERY_CATEGORIES);
      }
    } catch (e) {
      console.error(e);
      setCategories(OFFICIAL_GALLERY_CATEGORIES);
    }
    setLoading(false);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    const payload = {
      categories,
      locationBanner,
      seoTitle: formData.seoTitle || '',
      seoDescription: formData.seoDescription || '',
      seoKeywords: formData.seoKeywords || '',
      seoImage: formData.seoImage || '',
      ogTitle: formData.ogTitle || '',
      ogDescription: formData.ogDescription || '',
      updatedAt: Date.now()
    };
    try {
      const apiRes = await adminSave('settings', 'gallery_config', payload);
      if (!apiRes?.success) {
        await ensureFirebaseAdminAuth();
        await setDoc(doc(db, 'settings', 'gallery_config'), payload, { merge: true });
      }
      alert('Galeria salva com sucesso!');
    } catch (e: any) {
      console.error(e);
      alert(`Erro ao salvar galeria: ${e?.message || 'Verifique a autenticação de administrador.'}`);
    }
    setSaving(false);
  };

  const addCategory = () => {
    setCategories([...categories, { title: 'Nova Categoria', items: [] }]);
  };

  const updateCategoryTitle = (index: number, title: string) => {
    const newCategories = [...categories];
    newCategories[index].title = title;
    setCategories(newCategories);
  };

  const removeCategory = (index: number) => {
    if (window.confirm("Remover esta categoria e todas as suas imagens?")) {
        const newCategories = categories.filter((_, i) => i !== index);
        setCategories(newCategories);
    }
  };

  const addItem = (catIdx: number) => {
    const newCategories = [...categories];
    newCategories[catIdx].items.push({ image: '', label: '', link: '' });
    setCategories(newCategories);
  };

  const updateItem = (catIdx: number, itemIdx: number, field: keyof GalleryItem, value: string) => {
    const newCategories = [...categories];
    newCategories[catIdx].items[itemIdx] = { ...newCategories[catIdx].items[itemIdx], [field]: value };
    setCategories(newCategories);
  };

  const removeItem = (catIdx: number, itemIdx: number) => {
    const newCategories = [...categories];
    newCategories[catIdx].items = newCategories[catIdx].items.filter((_, i) => i !== itemIdx);
    setCategories(newCategories);
  };

  const convertToWebP = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 1920;
          if (width > MAX_SIZE || height > MAX_SIZE) {
              if (width > height) {
                  height = Math.round((height * MAX_SIZE) / width);
                  width = MAX_SIZE;
              } else {
                  width = Math.round((width * MAX_SIZE) / height);
                  height = MAX_SIZE;
              }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Erro no Canvas'));
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/webp', 0.8));
        };
        img.onerror = () => reject(new Error('Erro ao carregar imagem'));
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, catIdx: number, itemIdx: number) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const identifier = `${catIdx}_${itemIdx}`;
    setUploadingImage(identifier);
    try {
      const webpBase64 = await convertToWebP(file);
      const storagePath = `media/gallery_${Date.now()}_${identifier}.webp`;
      const sRef = storageRef(storage, storagePath);
      await uploadString(sRef, webpBase64, 'data_url');
      const downloadUrl = await getDownloadURL(sRef);
      updateItem(catIdx, itemIdx, 'image', downloadUrl);
    } catch (e) {
      console.error(e);
      alert("Erro ao fazer upload da imagem.");
    } finally {
      setUploadingImage(null);
      if (event.target) event.target.value = '';
    }
  };

  if (loading) return <div className="text-white font-oswald uppercase tracking-widest text-center py-10">Carregando Galeria...</div>;

  return (
    <div className="bg-[#050505] min-h-screen">
      <AdminHeader title="Galeria" onBack={onBack} onSave={() => handleSave()} saving={saving}>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setCategories(OFFICIAL_GALLERY_CATEGORIES)}
            className="border border-white/25 text-gray-200 hover:border-[#3b4cff] hover:text-white transition-colors px-4 py-2 font-oswald uppercase tracking-widest text-sm font-bold flex items-center gap-2"
          >
            <i className="ph ph-arrows-clockwise"></i> RESTAURAR FOTOS OFICIAIS
          </button>
          <button type="button" onClick={addCategory} className="border border-[#d10a0a] text-[#d10a0a] hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] transition-colors px-4 py-2 font-oswald uppercase tracking-widest text-sm font-bold flex items-center gap-2">
            <i className="ph ph-plus"></i> NOVA CATEGORIA
          </button>
        </div>
      </AdminHeader>

      <div className="p-6 md:p-10">
        <form onSubmit={handleSave} className="space-y-12">
          
      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6 mb-6">
         <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social (Galeria)</h3>
         <div className="space-y-4">
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
               <input type="text" value={formData.seoTitle || ''} onChange={e => setFormData({...formData, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Galeria | Upgrade Club" />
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

         {/* Banner Locação Config */}
         <div className="border border-[#d10a0a]/50 bg-[#111] p-6 lg:p-8 rounded-md shadow-[0_0_15px_rgba(209, 10, 10,0.1)]">
             <div className="flex items-center gap-3 mb-6 border-b border-[#d10a0a]/20 pb-4">
                 <i className="ph ph-video-camera text-3xl text-white"></i>
                 <h3 className="font-oswald text-xl uppercase tracking-widest text-white">Configuração: Banner de Locações</h3>
             </div>
             <div className="space-y-4">
                 <div>
                    <label className="block text-white font-oswald text-xs uppercase mb-1">Imagem de Fundo (Opcional)</label>
                    <div className="flex items-center gap-2">
                         <input type="file" accept="image/*" id="upload-banner-bg" className="hidden" onChange={async (e) => {
                             const file = e.target.files?.[0];
                             if(!file) return;
                             setUploadingImage('banner_bg');
                             try {
                               const webpBase64 = await convertToWebP(file);
                               const sRef = storageRef(storage, `media/banner_bg_${Date.now()}.webp`);
                               await uploadString(sRef, webpBase64, 'data_url');
                               const downloadUrl = await getDownloadURL(sRef);
                               setLocationBanner({...locationBanner, image: downloadUrl});
                             } catch(err) {
                               alert('Erro no upload');
                             } finally {
                               setUploadingImage(null);
                             }
                         }} disabled={uploadingImage !== null} />
                         <label htmlFor="upload-banner-bg" className="bg-[#222] hover:bg-[#d10a0a] hover:text-white text-white px-3 py-2 cursor-pointer transition-colors shrink-0 rounded-sm">
                            {uploadingImage === 'banner_bg' ? <i className="ph ph-spinner animate-spin text-lg"></i> : <i className="ph ph-upload-simple text-lg"></i>}
                         </label>
                         <input type="text" placeholder="URL da foto de fundo..." value={locationBanner.image || ''} onChange={e => setLocationBanner({...locationBanner, image: e.target.value})} className="w-full bg-[#111] border border-white/20 p-2 text-sm text-white focus:border-[#d10a0a] outline-none font-barlow" />
                    </div>
                 </div>
                 <div>
                     <label className="block text-white font-oswald text-xs uppercase mb-1">Título do Banner</label>
                     <input 
                         type="text" 
                         value={locationBanner.title} 
                         onChange={e => setLocationBanner({...locationBanner, title: e.target.value})} 
                         className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-oswald text-lg tracking-widest uppercase" 
                     />
                 </div>
                 <div>
                     <label className="block text-white font-oswald text-xs uppercase mb-1">Texto Descritivo</label>
                     <textarea 
                         value={locationBanner.text} 
                         onChange={e => setLocationBanner({...locationBanner, text: e.target.value})} 
                         className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow min-h-[80px]" 
                     />
                 </div>
                 <div>
                     <label className="block text-white font-oswald text-xs uppercase mb-1">Texto do Botão</label>
                     <input 
                         type="text" 
                         value={locationBanner.buttonText} 
                         onChange={e => setLocationBanner({...locationBanner, buttonText: e.target.value})} 
                         className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow font-bold uppercase" 
                         placeholder="Ex: FAÇA SUA RESERVA"
                     />
                 </div>
             </div>
         </div>

         {categories.map((category, catIdx) => (
             <div key={catIdx} className="border border-white/10 bg-black">
                 <div className="flex flex-col md:flex-row justify-between items-center p-4 border-b border-white/10 bg-[#111] gap-4">
                     <div className="flex items-center gap-4 w-full md:w-2/3">
                         <input 
                            type="text" 
                            title="Nome da Categoria"
                            value={category.title} 
                            onChange={e => updateCategoryTitle(catIdx, e.target.value)} 
                            className="bg-transparent text-xl font-oswald text-white uppercase tracking-widest outline-none border-b border-transparent focus:border-white w-full"
                            placeholder="NOME DA CATEGORIA"
                            required
                         />
                     </div>
                     <div className="flex items-center gap-2">
                         <button type="button" onClick={() => addItem(catIdx)} className="border border-[#d10a0a] text-white hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] transition-colors px-3 py-1.5 text-xs font-oswald uppercase font-bold text-nowrap">
                             + ADICIONAR ITEM
                         </button>
                         <button type="button" onClick={() => removeCategory(catIdx)} className="border border-red-500/50 text-red-500 hover:bg-red-500 hover:text-black transition-colors px-2 py-1 flex items-center justify-center p-1.5" title="Remover Categoria">
                             <i className="ph ph-trash text-lg"></i>
                         </button>
                     </div>
                 </div>

                 <div className="p-4 bg-[#050505]">
                    {category.items.length === 0 ? (
                        <p className="text-gray-600 text-sm italic font-barlow text-center p-4">Nenhum item nesta categoria. Adicione imagens ou links!</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {category.items.map((item, itemIdx) => (
                                <div key={itemIdx} className="bg-black border border-white/10 p-4 relative group rounded-sm shadow-xl">
                                    <button type="button" onClick={() => removeItem(catIdx, itemIdx)} className="absolute -top-3 -right-3 bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:scale-110 shadow-lg">
                                        <i className="ph ph-x"></i>
                                    </button>
                                    
                                    <div className="flex flex-col gap-4">
                                        <div className="relative aspect-video bg-[#111] border border-white/5 overflow-hidden flex flex-col items-center justify-center rounded-sm">
                                            {item.image ? (
                                                <img src={item.image} alt={item.label} className="w-full h-full object-cover" />
                                            ) : (
                                                <i className="ph ph-image text-4xl text-gray-700"></i>
                                            )}
                                        </div>

                                        <div className="space-y-3">
                                           <div>
                                              <ImageInput value={item.image} onChange={url => updateItem(catIdx, itemIdx, 'image', url)} folder="Galeria" label="Capa / Imagem" />
                                              <p className="text-gray-500 text-[10px] uppercase font-oswald mt-1">Selecione no Drive Banco de Imagem.</p>
                                           </div>
   
                                           <div>
                                               <label className="block text-white font-oswald text-xs uppercase mb-1">Título do Conteúdo</label>
                                               <input type="text" placeholder="Ex: Vista do Bar, etc..." value={item.label} onChange={e => updateItem(catIdx, itemIdx, 'label', e.target.value)} className="w-full bg-[#111] border border-white/20 p-2 text-sm text-white focus:border-[#d10a0a] outline-none font-barlow" />
                                           </div>
   
                                           <div>
                                               <label className="block text-green-500 font-oswald text-xs uppercase mb-1 flex items-center gap-1"><i className="ph ph-link"></i> Link Exclusivo (Opcional)</label>
                                               <input type="text" placeholder="Links XVIDEOS, TT, Insta, FB..." value={item.link || ''} onChange={e => updateItem(catIdx, itemIdx, 'link', e.target.value)} className="w-full bg-[#111] border border-white/20 focus:border-green-500 p-2 text-sm text-white outline-none font-barlow" />
                                               <p className="text-gray-500 text-[10px] uppercase font-oswald mt-1">Se preenchido, clicar na foto redirecionará em vez de expandir.</p>
                                           </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                 </div>
             </div>
         ))}

         <button type="submit" disabled={saving} className="hidden">

         </button>
      </form>
      </div>
    </div>
  );
}
