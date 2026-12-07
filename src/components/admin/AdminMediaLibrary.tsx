import React, { useState, useEffect, useRef } from 'react';
import { storage, db } from '../../lib/firebase';
import { ref as storageRef, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { AdminHeader } from './ui/AdminHeader';

interface MediaFile {
  id: string;
  name: string;
  url: string;
  storagePath: string;
  createdAt: number;
  folder?: string;
}

export function AdminMediaLibrary({ onBack }: { onBack: () => void }) {
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const SYSTEM_FOLDERS = ['Raiz', 'Início', 'Sobre', 'Agenda', 'Galeria', 'Blog', 'Política', 'Termos', 'Regras', 'Membros', 'Eventos', 'Loja', 'Bar', 'Barbearia', 'Massagens', 'Combos', 'Toys'];
  const [currentFolder, setCurrentFolder] = useState<string>('Raiz');
  const [allFolders, setAllFolders] = useState<string[]>(SYSTEM_FOLDERS);
  
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMedia();
  }, []);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'drive_files'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const media: MediaFile[] = [];
      const folders = new Set<string>(SYSTEM_FOLDERS);

      snapshot.forEach(doc => {
        const d = doc.data() as any;
        const fname = d.folder || 'Raiz';
        folders.add(fname);
        media.push({ id: doc.id, ...d, storagePath: d.url, folder: fname } as MediaFile & { folder: string });
      });
      setMediaFiles(media);
      setAllFolders(Array.from(folders));
    } catch (e) {
      console.error(e);
      alert("Erro ao buscar mídia.");
    }
    setLoading(false);
  };

  const handleRecoverLocalImages = async () => {
    if (!confirm("Deseja verificar imagens locais pendentes e importar para o Drive?")) return;
    setUploading(true);
    try {
      // Create endpoint in server.ts to list public/media
      const res = await fetch('/api/local-media-files');
      if (!res.ok) throw new Error("Erro ao listar mídia");
      const data = await res.json();
      const files: string[] = data.files || [];
      
      let count = 0;
      for (const fileName of files) {
          if (!fileName.startsWith('wix_')) continue; // only recover the wix downloaded ones
          try {
             // import them via the proxy
             const host = window.location.origin;
             const url = `${host}/media/${fileName}`;
             
             // Check if it already exists in Drive by name to avoid dupes 
             if (mediaFiles.some(m => m.name === fileName)) continue;

             const imgRes = await fetch(`/api/proxy-image?url=${encodeURIComponent(url)}`);
             if (!imgRes.ok) continue;
             const blob = await imgRes.blob();
             const file = new File([blob], fileName, { type: blob.type });
             const webpBase64 = await convertToWebP(file);
             
             const storagePath = `media/${Date.now()}_${Math.random().toString(36).substring(7)}.webp`;
             const sRef = storageRef(storage, storagePath);
             await uploadString(sRef, webpBase64, 'data_url');
             const downloadUrl = await getDownloadURL(sRef);
             
             await addDoc(collection(db, 'drive_files'), {
                name: fileName,
                url: downloadUrl,
                type: 'image',
                size: Math.round(webpBase64.length * 0.75),
                createdAt: new Date(),
                folder: 'Início' // Default fallback
             });
             count++;
          } catch(err) {
             console.error("Failed to recover", fileName, err);
          }
      }
      alert(`Recuperadas ${count} imagens locais para o Drive!`);
      fetchMedia();
    } catch(err) {
      console.error(err);
      alert("Erro na recuperação: " + (err as Error).message);
    }
    setUploading(false);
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

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    let successCount = 0;
    
    for (let i = 0; i < files.length; i++) {
       const file = files[i];
       try {
         const webpBase64 = await convertToWebP(file);
         
         const storagePath = `media/${Date.now()}_${Math.random().toString(36).substring(7)}.webp`;
         const sRef = storageRef(storage, storagePath);
         
         await uploadString(sRef, webpBase64, 'data_url');
         const downloadUrl = await getDownloadURL(sRef);
         
         const originalName = file.name.split('.')[0] || 'Imagem Sem Nome';
         await addDoc(collection(db, 'drive_files'), {
           name: originalName,
           url: downloadUrl,
           type: 'image',
           size: Math.round(webpBase64.length * 0.75),
           createdAt: new Date(),
           folder: currentFolder
         });
         successCount++;
       } catch (e) {
         console.error("Error on file:", file.name, e);
       }
    }
    
    if (successCount > 0) {
      alert(`${successCount} arquivos enviados com sucesso!`);
      fetchMedia();
    } else {
      alert("Erro ao fazer upload dos arquivos.");
    }

    setUploading(false);
    if (event.target) event.target.value = '';
  };

  const triggerReplace = (id: string) => {
     setReplacingId(id);
     if (replaceFileInputRef.current) {
        replaceFileInputRef.current.value = '';
        replaceFileInputRef.current.click();
     }
  };

  const handleReplaceUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !replacingId) return;
    
    const imgToReplace = mediaFiles.find(m => m.id === replacingId);
    
    try {
        setUploading(true);
        const webpBase64 = await convertToWebP(file);
        
        const newStoragePath = `media/${Date.now()}_${Math.random().toString(36).substring(7)}.webp`;
        const sRef = storageRef(storage, newStoragePath);
        
        await uploadString(sRef, webpBase64, 'data_url');
        const newDownloadUrl = await getDownloadURL(sRef);
        
        await updateDoc(doc(db, 'drive_files', replacingId), {
           url: newDownloadUrl,
           size: Math.round(webpBase64.length * 0.75),
           updatedAt: new Date()
        });
        
        if (imgToReplace && imgToReplace.url?.startsWith('https://firebasestorage')) {
            const oldRef = storageRef(storage, imgToReplace.url);
            try { await deleteObject(oldRef); } catch (e) {}
        }
        
        fetchMedia();
        alert("Imagem substituída com sucesso.");
    } catch (error) {
       console.error("Replacement failed", error);
       alert("Erro ao substituir a imagem.");
    } finally {
       setUploading(false);
       setReplacingId(null);
       if (event.target) event.target.value = '';
    }
  };

  const handleDelete = async (id: string, storagePath: string) => {
    if (!confirm("Tem certeza que deseja apagar esta imagem permanentemente?")) return;
    
    try {
      if (storagePath?.startsWith('https://firebasestorage')) {
        const sRef = storageRef(storage, storagePath);
        try {
          await deleteObject(sRef);
        } catch (err) {
          console.warn("Objeto não encontrado no storage ou sem permissão", err);
        }
      }
      
      await deleteDoc(doc(db, 'drive_files', id));
      
      setMediaFiles(mediaFiles.filter(m => m.id !== id));
    } catch (e) {
      console.error(e);
      alert("Erro ao excluir imagem.");
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!confirm(`Deseja deletar ${selectedIds.length} imagem(ns) permanentemente?`)) return;

    try {
      for (const id of selectedIds) {
        const file = mediaFiles.find(m => m.id === id);
        if (file) {
          if (file.url?.startsWith('https://firebasestorage')) {
            const sRef = storageRef(storage, file.url);
            try { await deleteObject(sRef); } catch (e) {} 
          }
          await deleteDoc(doc(db, 'drive_files', id));
        }
      }
      setSelectedIds([]);
      fetchMedia();
    } catch(e) {
      alert("Erro ao excluir arquivos na nuvem.");
    }
  };

  const handleBulkFolderMove = async () => {
    if (!selectedIds.length) return;
    const dest = prompt("Digite o nome da pasta destino (ex: Raiz, Eventos, Home):", currentFolder);
    if (dest === null) return;
    const targetFolder = dest.trim() || 'Raiz';

    try {
      for (const id of selectedIds) {
        await updateDoc(doc(db, 'drive_files', id), { folder: targetFolder });
      }
      setSelectedIds([]);
      fetchMedia();
    } catch(e) {
      alert("Erro ao mover para a pasta.");
    }
  };

  const handleRename = async (id: string, oldName: string) => {
    const newName = prompt("Digite o novo nome para esta imagem:", oldName);
    if (!newName || newName === oldName) return;

    try {
      await updateDoc(doc(db, 'drive_files', id), { name: newName });
      setMediaFiles(mediaFiles.map(m => m.id === id ? { ...m, name: newName } : m));
    } catch (e) {
      console.error(e);
      alert("Erro ao renomear imagem.");
    }
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    alert("URL copiada para a área de transferência!");
  };

  const viewFolders = allFolders.filter(f => f !== 'Raiz');
  const visibleImages = mediaFiles.filter(f => (f.folder || 'Raiz') === currentFolder);

  return (
    <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 relative">
      <AdminHeader title="Drive de Mídias" onBack={onBack}>
         <div className="flex gap-4 items-center flex-wrap">
           <button 
              onClick={() => {
                 const f = prompt("Adicionar Nova Pasta:");
                 if (f && f.trim() !== '') {
                    if (!allFolders.includes(f.trim())) {
                       setAllFolders(prev => [...prev, f.trim()]);
                    }
                    setCurrentFolder(f.trim());
                 }
              }}
              className="bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/30 text-white px-4 py-2 text-sm uppercase font-oswald flex items-center gap-2 transition-colors rounded-none"
              title="Nova Pasta"
           >
             <i className="ph ph-folder-plus text-lg"></i> Nova Pasta
           </button>
           
           {selectedIds.length > 0 && (
             <>
               <button onClick={handleBulkFolderMove} className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 text-sm uppercase font-oswald flex items-center gap-2 transition-colors border border-white/20 rounded-none">
                 <i className="ph ph-folder"></i> Mover ({selectedIds.length})
               </button>
               <button onClick={handleBulkDelete} className="bg-red-500/20 hover:bg-red-500 text-white px-4 py-2 text-sm uppercase font-oswald flex items-center gap-2 transition-colors border border-red-500/20 rounded-none">
                 <i className="ph ph-trash"></i> Apagar ({selectedIds.length})
               </button>
             </>
           )}

           <button 
              onClick={handleRecoverLocalImages}
              disabled={uploading}
              className="bg-[#594aa1]/20 border border-[#594aa1]/50 hover:bg-[#594aa1] hover:text-white text-[#594aa1] px-4 py-2 text-sm uppercase font-oswald flex items-center gap-2 transition-colors rounded-none"
           >
             <i className="ph ph-database"></i> Recuperar Locais
           </button>

           <input 
             type="file" 
             accept="image/*" 
             id="media-upload" 
             multiple
             className="hidden" 
             onChange={handleFileUpload} 
             disabled={uploading} 
           />
           <input 
             type="file" 
             accept="image/*" 
             ref={replaceFileInputRef}
             className="hidden" 
             onChange={handleReplaceUpload} 
             disabled={uploading} 
           />

           <label 
             htmlFor="media-upload" 
             className="bg-[#d10a0a] text-white px-6 py-2 pb-1.5 font-oswald uppercase tracking-widest hover:bg-[#b00808] transition-colors cursor-pointer inline-flex items-center gap-2 rounded-none disabled:bg-gray-700 disabled:cursor-not-allowed"
           >
             {uploading ? (
               <><i className="ph ph-spinner animate-spin"></i> CARREGANDO...</>
             ) : (
               <><i className="ph ph-upload-simple text-lg"></i> Upload Arquivo</>
             )}
           </label>
        </div>
      </AdminHeader>

      {loading ? (
        <div className="text-center py-12 text-[#d10a0a] font-oswald tracking-widest uppercase animate-pulse">Carregando...</div>
      ) : (
        <>
          {currentFolder === 'Raiz' && viewFolders.length > 0 && (
             <div className="mb-10">
               <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-4 flex items-center gap-2">
                 <i className="ph ph-folders"></i> Pastas do Sistema
               </h3>
               <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {viewFolders.map(folder => (
                     <div 
                       key={folder}
                       onClick={() => setCurrentFolder(folder)}
                       className="bg-[#111] border border-white/10 p-6 rounded-lg hover:bg-white/5 hover:border-[#d10a0a]/50 transition-all cursor-pointer flex flex-col items-center justify-center group shadow-lg"
                     >
                       <i className="ph ph-folder text-5xl text-[#d10a0a] group-hover:scale-110 transition-transform mb-3 opacity-90 group-hover:opacity-100"></i>
                       <span className="font-oswald uppercase tracking-wider text-white text-sm text-center truncate w-full">{folder}</span>
                       <span className="text-xs text-gray-500 font-barlow mt-1">
                          {mediaFiles.filter(m => (m.folder || 'Raiz') === folder).length} item(s)
                       </span>
                     </div>
                  ))}
               </div>
             </div>
          )}

          {currentFolder !== 'Raiz' && (
            <div className="flex items-center gap-4 mb-6 pb-2 border-b border-white/5">
              <button 
                onClick={() => { setCurrentFolder('Raiz'); setSelectedIds([]); }} 
                className="flex items-center justify-center w-10 h-10 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
              >
                 <i className="ph ph-arrow-left text-xl"></i>
              </button>
              <h3 className="font-oswald text-2xl uppercase tracking-widest text-[#d10a0a] flex items-center gap-2">
                 <i className="ph ph-folder-open text-[#d10a0a]"></i> {currentFolder}
              </h3>
              <span className="text-sm font-barlow text-gray-500 hidden sm:inline-block">/ {visibleImages.length} itens</span>
            </div>
          )}

          <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-4">
            {currentFolder === 'Raiz' ? 'Imagens (Raiz)' : 'Arquivos da Pasta'}
          </h3>

          {visibleImages.length === 0 ? (
            <div className="text-center py-12 border border-white/5 bg-black/50 rounded-lg">
              <i className="ph ph-image text-4xl text-gray-600 mb-2"></i>
              <p className="font-oswald text-gray-500 uppercase tracking-widest">Nenhum arquivo nesta pasta.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {visibleImages.map(file => (
                <div 
                  key={file.id} 
                  className={`border bg-[#050505] rounded-lg group relative overflow-hidden flex flex-col transition-all cursor-pointer ${selectedIds.includes(file.id) ? 'border-[#d10a0a] ring-2 ring-[#d10a0a]/30 glow-orange' : 'border-white/10 hover:border-white/30 hover:shadow-xl'}`}
                  onClick={() => setSelectedIds(prev => prev.includes(file.id) ? prev.filter(i => i !== file.id) : [...prev, file.id])}
                >
                  <div className="h-44 w-full bg-[#111] relative flex items-center justify-center p-2">
                     {file.url.includes('.mp4') || file.url.includes('.mov') ? (
                        <video src={file.url} className="max-w-full max-h-full object-contain" controls />
                     ) : (
                        <img src={file.url} alt={file.name} className="max-w-full max-h-full object-contain rounded-sm" />
                     )}
                     
                     <div className="absolute inset-0 bg-black/85 opacity-0 group-hover:opacity-100 transition-opacity flex flex-wrap content-center justify-center gap-3 backdrop-blur-md z-10"
                          onClick={(e) => e.stopPropagation()}
                     >
                        <button onClick={() => handleCopyUrl(file.url)} title="Copiar Link" className="w-10 h-10 bg-white/10 hover:bg-[#d10a0a] text-white rounded flex items-center justify-center transition-colors">
                          <i className="ph ph-link text-lg"></i>
                        </button>
                        <a href={file.url} target="_blank" rel="noopener noreferrer" download title="Ver / Download" className="w-10 h-10 bg-white/10 hover:bg-white hover:text-black text-white rounded flex items-center justify-center transition-colors">
                          <i className="ph ph-eye text-lg"></i>
                        </a>
                        <button onClick={() => triggerReplace(file.id)} title="Substituir Imagem (Mantendo ID/Pasta)" className="w-10 h-10 bg-white/10 hover:bg-blue-500 text-white rounded flex items-center justify-center transition-colors">
                          <i className="ph ph-arrows-clockwise text-lg"></i>
                        </button>
                        <button onClick={() => handleDelete(file.id, file.url)} title="Excluir" className="w-10 h-10 bg-white/10 hover:bg-red-500 text-white rounded flex items-center justify-center transition-colors">
                          <i className="ph ph-trash text-lg"></i>
                        </button>
                     </div>
                  </div>
                  <div className="p-3 border-t border-white/5 flex flex-col flex-1 bg-[#0a0a0a]">
                     <div className="flex items-start gap-2 mb-1">
                       <div className={`mt-0.5 shrink-0 w-4 h-4 border rounded-sm flex items-center justify-center transition-colors ${selectedIds.includes(file.id) ? 'bg-[#d10a0a] border-[#d10a0a]' : 'border-gray-500'}`}>
                          {selectedIds.includes(file.id) && <i className="ph ph-check text-black text-[10px] font-bold"></i>}
                       </div>
                       <h4 className="font-oswald uppercase tracking-widest text-xs text-gray-300 truncate" title={file.name}>{file.name}</h4>
                     </div>
                     
                     <div className="text-[10px] text-gray-500 font-barlow mt-auto mb-2 pl-6">
                       {file.createdAt ? (typeof file.createdAt === 'number' ? new Date(file.createdAt).toLocaleDateString() : (file.createdAt as any).toDate ? (file.createdAt as any).toDate().toLocaleDateString() : new Date(file.createdAt).toLocaleDateString()) : 'Desconhecida'}
                     </div>
                     
                     <div className="flex justify-between pl-6" onClick={(e) => e.stopPropagation()}>
                       <button onClick={() => handleRename(file.id, file.name)} className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 hover:text-white transition-colors">
                         <i className="ph ph-pencil-simple mr-1"></i> Renomear
                       </button>
                     </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

