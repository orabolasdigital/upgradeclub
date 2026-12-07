import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, setDoc, deleteDoc, orderBy, addDoc } from 'firebase/firestore';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { CustomWysiwyg } from './CustomWysiwyg';
import { Button } from '../ui/Button';
import { Input, Textarea, Select } from '../ui/Input';

export interface CrudField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'richtext' | 'number' | 'date' | 'select' | 'image' | 'multiselect' | 'checkbox' | 'tags' | 'timestamp';
  required?: boolean;
  options?: { value: string, label: string }[];
  default?: any;
  hidden?: boolean;
  readOnly?: boolean;
}

export interface CrudSchema {
  collectionName: string;
  title: string;
  fields: CrudField[];
  fullScreenEdit?: boolean;
}

export function GenericCrud({ schema, onBack, hideHeader = false, onFormChange }: { schema: CrudSchema, onBack?: () => void, hideHeader?: boolean, onFormChange?: (currentData: any) => any }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [formData, setFormData] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<{ [key: string]: boolean }>({});
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFieldChange = (fieldName: string, value: any) => {
    setFormData((prev: any) => {
      let next = { ...prev, [fieldName]: value };
      if (onFormChange) {
        next = onFormChange(next);
      }
      return next;
    });
  };

  const handleImportCSV = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split('\n');
        if (lines.length <= 1) {
          alert('CSV vazio ou inválido.');
          return;
        }

        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        const newItems: any[] = [];

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
          const item: any = {};
          
          schema.fields.forEach((f, idx) => {
             const colIdx = headers.indexOf(f.label);
             if (colIdx !== -1 && values[colIdx] !== undefined) {
                item[f.name] = values[colIdx];
             } else if (values[idx] !== undefined) {
                item[f.name] = values[idx];
             }
          });

          if (!item.title && item.name) {
             item.title = item.name;
          }

          if (item.title) {
             item.createdAt = Date.now();
             item.createdBy = 'admin'; 
             item.authorId = 'admin';
             const slug = item.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
             item.slug = slug;
             newItems.push(item);
          }
        }

        if (newItems.length === 0) {
          alert('Nenhum texto válido com título encontrado para importar.');
          return;
        }

        for (const item of newItems) {
           const docId = Math.random().toString(36).substring(2, 15);
           await setDoc(doc(db, schema.collectionName, docId), item, { merge: true });
        }

        alert(`${newItems.length} textos importados com sucesso!`);
        fetchItems();
      } catch (err) {
        console.error(err);
        alert('Erro ao importar arquivo CSV.');
      }
    };
    reader.readAsText(file);
    if (event.target) event.target.value = '';
  };

  useEffect(() => {
    fetchItems();
  }, [schema]);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, schema.collectionName), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      setItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (e) {
      console.error(e);
      // Fallback without orderBy in case index is missing
      try {
         const snapshot = await getDocs(collection(db, schema.collectionName));
         setItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
         console.error("Fallback fetch error:", err);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    let initialData: any = {};
    schema.fields.forEach(f => {
       if (f.default !== undefined) {
          initialData[f.name] = f.default;
       }
    });
    if (onFormChange) {
      initialData = onFormChange(initialData);
    }
    setFormData(initialData);
    setEditingItem({ id: 'new' });
  };

  const handleEdit = (item: any) => {
    let initialData = { ...item };
    if (onFormChange) {
      initialData = onFormChange(initialData);
    }
    setFormData(initialData);
    setEditingItem(item);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este item?')) {
      await deleteDoc(doc(db, schema.collectionName, id));
      fetchItems();
    }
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
        img.onerror = () => reject(new Error('Erro ao carregar imagem no canvas'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingImage(prev => ({ ...prev, [fieldName]: true }));
    try {
      // 1. Convert to WebP
      const webpBase64 = await convertToWebP(file);
      
      // 2. Upload to Firebase Storage
      const storagePath = `media/${Date.now()}_${Math.random().toString(36).substring(7)}.webp`;
      const sRef = storageRef(storage, storagePath);
      
      await uploadString(sRef, webpBase64, 'data_url');
      const downloadUrl = await getDownloadURL(sRef);

      // 3. Register in Media Library collection
      const originalName = file.name.split('.')[0] || 'Imagem Sem Nome';
      await addDoc(collection(db, 'media'), {
        name: originalName,
        url: downloadUrl,
        storagePath: storagePath,
        createdAt: Date.now()
      });
      
      // Update form field
      setFormData(prev => ({ ...prev, [fieldName]: downloadUrl }));
    } catch (e) {
      console.error(e);
      alert("Erro no upload (Storage). Verifique as regras do firebase ou formato do arquivo.");
    } finally {
      setUploadingImage(prev => ({ ...prev, [fieldName]: false }));
      if (event.target) event.target.value = '';
    }
  };

  const handleDuplicate = async (item: any) => {
    let payload = { ...item };
    delete payload.id;
    if (payload.title) {
       payload.title = `${payload.title} (Cópia)`;
    } else if (payload.name) {
       payload.name = `${payload.name} (Cópia)`;
    }
    payload.createdAt = Date.now();
    payload.updatedAt = Date.now();
    payload.createdBy = 'admin'; 
    payload.authorId = 'admin';
    // Clean undefined values
    payload = JSON.parse(JSON.stringify(payload));
    
    try {
      const docId = generateId();
      await setDoc(doc(db, schema.collectionName, docId), payload);
      fetchItems();
    } catch (e) {
      console.error(e);
      alert('Erro ao duplicar.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isNew = editingItem.id === 'new';
      const docId = isNew ? generateId() : editingItem.id;
      
      let payload = { ...formData };
      
      // Ensure numbers are typed as numbers
      schema.fields.forEach(f => {
        if (f.type === 'number' && payload[f.name]) {
          payload[f.name] = Number(payload[f.name]);
        }
      });

      // Se for a coleção de guias, gera slug e salva histórico
      if (schema.collectionName === 'guides' && payload.title) {
         const slug = payload.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
         payload.slug = slug;
         if (!isNew && editingItem.slug && editingItem.slug !== slug) {
            // Se mudou o slug, guarda o antigo
            const hist = Array.isArray(editingItem.slugHistory) ? [...editingItem.slugHistory] : [];
            if (!hist.includes(editingItem.slug)) {
               hist.push(editingItem.slug);
            }
            payload.slugHistory = hist;
         }
      }

      if (isNew) {
        payload.createdAt = Date.now();
        // Add random author/creator for bypassing auth rules while in test
        payload.createdBy = 'admin'; 
        payload.authorId = 'admin';
      } else {
        payload.updatedAt = Date.now();
      }

      // Clean undefined
      payload = JSON.parse(JSON.stringify(payload));

      await setDoc(doc(db, schema.collectionName, docId), payload, { merge: true });
      setEditingItem(null);
      fetchItems();
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar: ' + (e as any).message);
    } finally {
      setSaving(false);
    }
  };

  const generateId = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  const exportToCSV = () => {
    if (items.length === 0) return;
    const headers = schema.fields.map(f => f.label);
    const rows = items.map(item => schema.fields.map(f => {
       const val = item[f.name] || '';
       return `"${String(val).replace(/"/g, '""')}"`;
    }).join(','));
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${schema.collectionName}_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-4 border-b border-white/10 gap-4">
        <div className="flex items-center gap-4">
           {onBack && (
             <button onClick={onBack} className="btn-admin-secondary"><i className="ph ph-arrow-left text-xl"></i> RETORNAR</button>
           )}
           {!hideHeader && (
             <h2 className="font-oswald text-3xl md:text-3xl text-white uppercase tracking-wide">{schema.title}</h2>
           )}
        </div>
        <div className="flex items-center gap-4">
           {items.length > 0 && schema.collectionName !== 'guides' && (
             <button onClick={exportToCSV} className="btn-admin-secondary">
                <i className="ph ph-download-simple text-lg"></i> Exportar CSV
             </button>
           )}
           {schema.collectionName === 'guides' ? (
              <>
                 <input 
                   type="file" 
                   accept=".csv" 
                   ref={fileInputRef} 
                   className="hidden" 
                   onChange={handleImportCSV} 
                 />
                 <button onClick={() => fileInputRef.current?.click()} className="btn-admin-secondary">
                    <i className="ph ph-upload-simple text-lg"></i> Importar Texto
                 </button>
                 <button onClick={handleAddNew} className="btn-admin-secondary">
                    <i className="ph ph-plus-circle text-lg"></i> Novo Texto
                 </button>
              </>
           ) : (
              <button onClick={handleAddNew} className="btn-admin-secondary">
                 <i className="ph ph-plus-circle text-lg"></i> Adicionar Novo
              </button>
           )}
        </div>
      </div>

      {loading ? (
        <div className="font-oswald text-[#d10a0a] animate-pulse">CARREGANDO...</div>
      ) : items.length === 0 ? (
        <div className="text-gray-500 font-barlow border border-white/5 bg-[#050505] p-8 text-center">Nenhum item cadastrado.</div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map(item => (
             <div key={item.id} className="bg-[#0A0A0A] border border-white/10 p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-white/30 transition-colors cursor-pointer" onClick={() => handleEdit(item)}>
               <div className="flex-1">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl text-white uppercase">{item.title || item.name || item.value || 'Item sem título'}</h3>
                  {(item.date || item.category || item.price) && (
                     <p className="font-oswald text-gray-500 text-sm tracking-widest uppercase mt-1">
                       {item.date} {item.category && `| ${item.category}`} {item.price && `| R$ ${item.price}`}
                     </p>
                  )}
               </div>
               <div className="flex items-center gap-3 w-full md:w-auto">
                  <Button onClick={(e) => { e.stopPropagation(); handleDuplicate(item); }} variant="outline" className="flex-1 md:flex-none" title="Duplicar">
                     <i className="ph ph-copy text-lg"></i>
                  </Button>
                  <Button onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }} variant="danger" className="flex-1 md:flex-none" title="Excluir">
                     <i className="ph ph-trash text-lg"></i>
                  </Button>
               </div>
            </div>
          ))}
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className={`${schema.fullScreenEdit ? 'w-full' : 'w-[100%] md:w-[800px]'} h-full bg-[#0A0A0A] border-l border-white/10 shadow-2xl flex flex-col animate-[slideInRight_0.3s_ease-out]`}>
            <div className="p-6 border-b border-white/10 flex items-center justify-between sticky top-0 bg-[#0A0A0A] z-10">
               <h2 className="font-oswald text-2xl text-white uppercase">{editingItem.id === 'new' ? 'Adicionar' : 'Editar'} - {schema.title}</h2>
               <div className="flex gap-2">
                  <button 
                     onClick={() => setEditingItem(null)} 
                     className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded transition-colors font-oswald text-sm uppercase tracking-widest animate-fade-in"
                  >
                     Fechar
                  </button>
                  <button 
                     onClick={() => document.getElementById('generic-crud-form')?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))}
                     disabled={saving}
                     className="px-3 py-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold rounded transition-colors font-oswald text-sm uppercase tracking-widest shadow-[0_0_15px_rgba(209,10,10,0.3)] animate-fade-in disabled:opacity-50"
                  >
                     Salvar
                  </button>
               </div>
            </div>
            
             <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
              <form id="generic-crud-form" onSubmit={handleSave} className="flex flex-col gap-6">
                 {schema.fields.map(field => {
                   if (field.hidden) return null;
                   return (
                   <div key={field.name} className="flex flex-col gap-2">
                      <label className="font-oswald text-gray-400 uppercase tracking-widest text-sm">{field.label} {field.required && '*'}</label>
                      {field.type === 'textarea' ? (
                        <Textarea 
                          value={formData[field.name] || ''} 
                          onChange={e => handleFieldChange(field.name, e.target.value)}
                          required={field.required}
                          readOnly={field.readOnly}
                          disabled={field.readOnly}
                        />
                      ) : field.type === 'richtext' ? (
                        <CustomWysiwyg value={formData[field.name] || ''} onChange={val => handleFieldChange(field.name, val)} />
                      ) : field.type === 'select' ? (
                        <Select
                          value={formData[field.name] || ''} 
                          onChange={e => handleFieldChange(field.name, e.target.value)}
                          required={field.required}
                          options={field.options || []}
                          disabled={field.readOnly}
                        />
                      ) : field.type === 'multiselect' ? (
                        <div className={`flex flex-col gap-2 max-h-64 overflow-y-auto bg-black border border-white/20 p-4 ${field.readOnly ? 'opacity-50 pointer-events-none' : ''}`}>
                           {(field.options || []).map(opt => (
                              <label key={opt.value} className="flex items-center gap-3 cursor-pointer hover:bg-white/5 p-1 rounded">
                                 <input 
                                   type="checkbox" 
                                   checked={(formData[field.name] || []).includes(opt.value)}
                                   onChange={e => {
                                      const current = formData[field.name] || [];
                                      if (e.target.checked) {
                                         handleFieldChange(field.name, [...current, opt.value]);
                                      } else {
                                         handleFieldChange(field.name, current.filter((v: string) => v !== opt.value));
                                      }
                                   }}
                                   className="w-4 h-4 accent-[#d10a0a]"
                                 />
                                 <span className="text-white text-sm font-barlow">{opt.label}</span>
                              </label>
                           ))}
                        </div>
                      ) : field.type === 'tags' ? (
                        <div className="flex flex-col gap-2">
                           <div className="flex flex-wrap gap-2">
                              {(Array.isArray(formData[field.name]) ? formData[field.name] : (typeof formData[field.name] === 'string' && formData[field.name].trim() !== '' ? formData[field.name].split(',').map((s: string)=>s.trim()) : [])).map((tag: string, i: number) => (
                                 <span key={i} className="px-2 py-1 bg-white/10 text-white rounded text-sm flex items-center gap-1 font-barlow">
                                    {tag}
                                    {!field.readOnly && (
                                       <button type="button" onClick={() => {
                                          const currentTags = Array.isArray(formData[field.name]) ? formData[field.name] : (typeof formData[field.name] === 'string' && formData[field.name].trim() !== '' ? formData[field.name].split(',').map((s: string)=>s.trim()) : []);
                                          handleFieldChange(field.name, currentTags.filter((_: string, idx: number) => idx !== i));
                                       }} className="text-[#d10a0a] hover:text-white">&times;</button>
                                    )}
                                 </span>
                              ))}
                           </div>
                           {!field.readOnly && (
                              <Input
                                type="text"
                                placeholder="Adicionar tag e apertar Enter..."
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const val = e.currentTarget.value.trim();
                                    const currentTags = Array.isArray(formData[field.name]) ? formData[field.name] : (typeof formData[field.name] === 'string' && formData[field.name].trim() !== '' ? formData[field.name].split(',').map((s: string)=>s.trim()) : []);
                                    if (val && !currentTags.includes(val)) {
                                      handleFieldChange(field.name, [...currentTags, val]);
                                      e.currentTarget.value = '';
                                    }
                                  }
                                }}
                              />
                           )}
                        </div>
                      ) : field.type === 'timestamp' ? (
                        <Input 
                          type="date"
                          value={formData[field.name] ? new Date(formData[field.name]).toISOString().split('T')[0] : ''} 
                          onChange={e => {
                             const dateStr = e.target.value;
                             const ts = dateStr ? new Date(dateStr + "T12:00:00Z").getTime() : null;
                             handleFieldChange(field.name, ts);
                          }}
                          required={field.required}
                          readOnly={field.readOnly}
                          disabled={field.readOnly}
                        />
                      ) : field.type === 'image' ? (
                        <div className={`flex flex-col gap-3 ${field.readOnly ? 'opacity-50 pointer-events-none' : ''}`}>
                           {formData[field.name] && (
                             <div className="w-32 h-32 bg-black border border-white/20 p-1 flex items-center justify-center">
                                <img src={formData[field.name]} alt="Preview" className="max-w-full max-h-full object-contain" />
                             </div>
                           )}
                           <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                             <input 
                               type="file" 
                               accept="image/*" 
                               id={`upload-${field.name}`} 
                               className="hidden" 
                               onChange={e => handleImageUpload(e, field.name)} 
                               disabled={uploadingImage[field.name] || field.readOnly} 
                             />
                             <label 
                               htmlFor={`upload-${field.name}`} 
                               className="inline-flex items-center justify-center tracking-widest uppercase transition-all duration-300 font-oswald cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-center border border-[#d10a0a] text-[#d10a0a] hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] px-4 py-2 text-sm gap-2"
                             >
                               {uploadingImage[field.name] ? (
                                 <><i className="ph ph-spinner animate-spin"></i> Convertendo e Enviando...</>
                               ) : (
                                 <><i className="ph ph-upload-simple"></i> Enviar Imagem (WebP)</>
                               )}
                             </label>
                             <Input 
                               type="text" 
                               placeholder="Ou insira a URL..."
                               value={formData[field.name] || ''} 
                               onChange={e => handleFieldChange(field.name, e.target.value)}
                               className="flex-1"
                             />
                           </div>
                        </div>
                      ) : (
                        <Input 
                          type={field.type}
                          value={formData[field.name] || ''} 
                          onChange={e => handleFieldChange(field.name, e.target.value)}
                          required={field.required}
                          step={field.type === 'number' ? '0.01' : undefined}
                          readOnly={field.readOnly}
                          disabled={field.readOnly}
                        />
                      )}
                   </div>
                 )})}
              </form>
            </div>
            
            <div className="p-6 border-t border-white/10 bg-[#0A0A0A] flex gap-4 sticky bottom-0 z-10">
                <button 
                  type="button" 
                  disabled={saving}
                  onClick={() => setEditingItem(null)} 
                  className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm"
                >
                   Fechar
                </button>
                <button 
                   type="button" 
                   disabled={saving}
                   onClick={() => document.getElementById('generic-crud-form')?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }))}
                   className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold font-oswald uppercase py-3 rounded transition-colors text-sm shadow-[0_0_15px_rgba(209,10,10,0.3)] disabled:opacity-50"
                >
                   {saving ? 'Salvando...' : 'Salvar'}
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
