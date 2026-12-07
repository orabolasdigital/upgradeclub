import React, { useState, useRef, useEffect } from 'react';
import { Upload, Image as ImageIcon, Link as LinkIcon, Check, Loader2, X } from 'lucide-react';
import { storage, db } from '../../lib/firebase';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore';

interface ImageInputProps {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  label?: string;
}

export function ImageInput({ value, onChange, folder = 'Raiz', label = 'Imagem' }: ImageInputProps) {
  const [loading, setLoading] = useState(false);
  const [openSelector, setOpenSelector] = useState(false);
  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDrive = async () => {
    setLoadingDrive(true);
    try {
      const q = query(collection(db, 'drive_files'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDriveFiles(docs);
    } catch(err) {
      console.error(err);
    }
    setLoadingDrive(false);
  };

  useEffect(() => {
    if (openSelector) fetchDrive();
  }, [openSelector]);

  const resizeAndWebP = (fileOrBlob: Blob): Promise<string> => {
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
          if (!ctx) return reject(new Error('Erro canvas'));
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/webp', 0.8));
        };
        img.onerror = () => reject(new Error('Erro img'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Erro reader'));
      reader.readAsDataURL(fileOrBlob);
    });
  };

  const uploadToStorage = async (base64Url: string, name: string): Promise<string> => {
      const sPath = `media/${Date.now()}_${Math.random().toString(36).substring(7)}.webp`;
      const sRef = storageRef(storage, sPath);
      await uploadString(sRef, base64Url, 'data_url');
      const url = await getDownloadURL(sRef);
      
      // Save to Drive
      await addDoc(collection(db, 'drive_files'), {
        name,
        url,
        storagePath: sPath,
        createdAt: Date.now(),
        folder,
        type: 'image/webp'
      });
      
      return url;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const base64 = await resizeAndWebP(file);
      const url = await uploadToStorage(base64, file.name);
      onChange(url);
    } catch (err) {
      console.error(err);
      alert("Erro ao fazer upload da imagem");
    }
    setLoading(false);
  };

  const handleExternalUrl = async () => {
      const url = prompt("Cole a URL da imagem externa:");
      if (!url) return;
      if (url.includes('firebasestorage.googleapis.com') || url.startsWith('https://static.wixstatic.com/media/')) {
          onChange(url);
          return;
      }
      
      setLoading(true);
      try {
          const res = await fetch(`/api/proxy-image?url=${encodeURIComponent(url)}`);
          if (!res.ok) throw new Error("Falha ao baixar imagem remota");
          const blob = await res.blob();
          const base64 = await resizeAndWebP(blob);
          const finalUrl = await uploadToStorage(base64, "imported_image.webp");
          onChange(finalUrl);
      } catch (err) {
          console.error(err);
          alert("Erro ao importar URL");
      }
      setLoading(false);
  };

  return (
    <div className="flex flex-col gap-2">
       {label && <label className="text-sm font-bold text-gray-300">{label}</label>}
       <div className="flex flex-col sm:flex-row gap-3 items-center">
          {value && (
             <img src={value} alt="Preview" className="w-16 h-16 object-cover rounded bg-black/50 border border-white/10" />
          )}
          <div className="flex flex-wrap gap-2">
             <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
             
             <button type="button" onClick={() => fileInputRef.current?.click()} disabled={loading}
               className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded text-sm transition-colors">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                Upload Arquivo
             </button>
             
             <button type="button" onClick={handleExternalUrl} disabled={loading}
               className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded text-sm transition-colors">
                <LinkIcon className="w-4 h-4" /> Importar URL
             </button>

             <button type="button" onClick={() => setOpenSelector(true)} disabled={loading}
               className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded text-sm transition-colors">
                <ImageIcon className="w-4 h-4" /> Selecionar do Drive
             </button>
          </div>
       </div>

       {openSelector && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4">
           <div className="bg-[#111] border border-white/10 rounded overflow-hidden flex flex-col max-w-4xl w-full max-h-[85vh]">
             <div className="flex items-center justify-between p-4 border-b border-white/10">
               <h3 className="font-bold text-white">Selecionar Imagem do Drive</h3>
               <button onClick={() => setOpenSelector(false)} className="text-gray-400 hover:text-white">
                 <X className="w-5 h-5" />
               </button>
             </div>
             <div className="p-4 flex-1 overflow-y-auto">
               {loadingDrive ? (
                 <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-[#d10a0a]" /></div>
               ) : (
                 <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
                   {driveFiles.filter(a => a.url).map(file => (
                     <div key={file.id} 
                          onClick={() => { onChange(file.url); setOpenSelector(false); }}
                          className={`aspect-square cursor-pointer rounded border transition-all ${value === file.url ? 'border-[#d10a0a] opacity-100' : 'border-white/10 opacity-70 hover:opacity-100'}`}>
                       <img src={file.url} alt={file.name} className="w-full h-full object-cover rounded bg-black" />
                     </div>
                   ))}
                   {driveFiles.length === 0 && <p className="text-gray-500 col-span-full">Nenhuma imagem no banco.</p>}
                 </div>
               )}
             </div>
           </div>
         </div>
       )}
    </div>
  );
}
