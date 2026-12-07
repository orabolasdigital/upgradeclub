import React, { useState, useEffect, useRef } from 'react';
import { UploadSimple, FolderOpen, Image as ImageIcon, VideoCamera, FileAudio, FileText, Trash, Plus, CheckCircle, WarningCircle, X } from '@phosphor-icons/react';
import { doc, getDocs, setDoc, query, collection, deleteDoc, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../../../lib/firebase';

interface DriveFile {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video' | 'audio' | 'document';
  folder: string;
  size: number;
  createdAt: any;
}

export function PDVDrive() {
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [folders, setFolders] = useState<string[]>(['Geral', 'Eventos', 'Produtos', 'Site']);
  const [activeFolder, setActiveFolder] = useState<string>('Geral');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [previewFile, setPreviewFile] = useState<DriveFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchFiles();
  }, []);

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'drive_files'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const fetched = snap.docs.map(d => ({ id: d.id, ...d.data() } as DriveFile));
      setFiles(fetched);

      // Extract unique folders
      const uniqueFolders = new Set(['Geral', 'Eventos', 'Produtos', 'Site']);
      fetched.forEach(f => {
        if (f.folder) uniqueFolders.add(f.folder);
      });
      setFolders(Array.from(uniqueFolders));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const convertToWebp = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      // Only convert images
      if (!file.type.startsWith('image/')) {
        return resolve(file);
      }
      
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(file);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else resolve(file);
        }, 'image/webp', 0.85); // 85% quality webp
      };
      img.onerror = () => resolve(file);
      img.src = url;
    });
  };

  const determineFileType = (mimeType: string): DriveFile['type'] => {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    return 'document';
  };

  const handleFiles = async (selectedFiles: File[]) => {
    setUploading(true);
    setUploadProgress(0);

    for (let i = 0; i < selectedFiles.length; i++) {
       let originalFile = selectedFiles[i];
       let fileToUpload: Blob | File = originalFile;
       let fileName = originalFile.name;
       let mimeType = originalFile.type;

       // Convert image to WebP
       if (mimeType.startsWith('image/') && mimeType !== 'image/webp') {
          fileToUpload = await convertToWebp(originalFile);
          fileName = fileName.replace(/\.[^/.]+$/, "") + ".webp";
          mimeType = 'image/webp';
       }

       const storageRef = ref(storage, `drive/${activeFolder}/${Date.now()}_${fileName}`);
       const uploadTask = uploadBytesResumable(storageRef, fileToUpload, { contentType: mimeType });

       await new Promise<void>((resolve, reject) => {
          uploadTask.on('state_changed', 
            (snapshot) => {
              const prog = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
              // Overall progress estimation
              const totalProg = ((i * 100) + prog) / selectedFiles.length;
              setUploadProgress(totalProg);
            },
            (error) => {
               console.error(error);
               alert('Falha ao enviar arquivo. Atenção: Se esta for a primeira vez que você acessa o Storage, certifique-se de ativá-lo no Firebase Console e aprovar as regras de segurança.');
               reject(error);
            },
            async () => {
               const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
               
               // Add to firestore
               const newDoc = {
                 name: fileName,
                 url: downloadURL,
                 type: determineFileType(mimeType),
                 folder: activeFolder,
                 size: fileToUpload.size,
                 createdAt: serverTimestamp()
               };
               
               await addDoc(collection(db, 'drive_files'), newDoc);
               resolve();
            }
          );
       });
    }

    setUploading(false);
    setUploadProgress(0);
    fetchFiles();
  };

  const deleteFile = async (file: DriveFile) => {
    if (!window.confirm(`Tem certeza que deseja excluir '${file.name}'?`)) return;
    
    try {
      // Delete from storage only if it is actually in Firebase Storage
      if (file.url.startsWith('https://firebasestorage')) {
          const fileRef = ref(storage, file.url);
          await deleteObject(fileRef).catch(e => console.log('Storage deletion error (maybe already deleted):', e));
      } else {
          console.log("Arquivo local, pulando Firebase Storage deletion.");
      }
      
      // Delete from firestore
      await deleteDoc(doc(db, 'drive_files', file.id));
      
      setFiles(files.filter(f => f.id !== file.id));
      if (previewFile?.id === file.id) setPreviewFile(null);
    } catch(e) {
      console.error(e);
      alert('Erro ao excluir arquivo.');
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const addNewFolder = () => {
    const f = prompt("Nome da nova pasta:");
    if (f && f.trim() !== "") {
      setFolders([...folders, f.trim()]);
      setActiveFolder(f.trim());
    }
  };

  const getFileIcon = (type: string) => {
     switch(type) {
       case 'image': return <ImageIcon size={32} className="text-[#d10a0a]" />;
       case 'video': return <VideoCamera size={32} className="text-blue-500" />;
       case 'audio': return <FileAudio size={32} className="text-purple-500" />;
       default: return <FileText size={32} className="text-gray-500" />;
     }
  };

  const filteredFiles = files.filter(f => f.folder === activeFolder);

  return (
    <div className="flex flex-col md:flex-row h-full w-full bg-black border border-white/10 rounded font-barlow text-white overflow-hidden min-h-[700px]">
       
       {/* Sidebar Folders */}
       <div className="w-full md:w-64 bg-[#0a0a0a] border-r border-white/5 flex flex-col pt-4">
          <div className="px-4 mb-4 flex justify-between items-center">
             <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a] uppercase tracking-wider">Drive</h3>
             <button onClick={addNewFolder} className="text-[#d10a0a] hover:text-white" title="Nova Pasta"><Plus size={20}/></button>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1">
             {folders.map(f => (
                <button
                  key={f}
                  onClick={() => setActiveFolder(f)}
                  className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors uppercase font-oswald tracking-widest text-sm ${activeFolder === f ? 'bg-white/10 text-white border-l-2 border-[#d10a0a]' : 'text-gray-400 hover:bg-white/5'}`}
                >
                  <FolderOpen size={18} weight={activeFolder === f ? "fill" : "regular"} />
                  {f}
                </button>
             ))}
          </div>
       </div>

       {/* Main Content */}
       <div className="flex-1 flex flex-col relative overflow-hidden bg-[#050505]">
          
          {/* Header */}
          <div className="p-4 border-b border-white/5 flex justify-between items-center">
             <h2 className="font-oswald text-2xl uppercase tracking-widest text-white">{activeFolder}</h2>
             
             <div>
                <input 
                   type="file" 
                   multiple 
                   ref={fileInputRef} 
                   onChange={handleFileChange} 
                   className="hidden" 
                   accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
                />
                <button 
                   onClick={() => fileInputRef.current?.click()}
                   className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald uppercase px-6 py-2 rounded text-sm transition-colors flex items-center gap-2"
                >
                   <UploadSimple size={16} weight="bold" /> Upload
                </button>
             </div>
          </div>

          {/* Upload Progress */}
          {uploading && (
             <div className="w-full bg-[#111] h-1">
                <div className="bg-[#d10a0a] h-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
             </div>
          )}

          {/* File Grid */}
          <div 
             className={`flex-1 overflow-y-auto p-6 ${dragActive ? 'bg-white/5' : ''}`}
             onDragEnter={handleDrag}
             onDragLeave={handleDrag}
             onDragOver={handleDrag}
             onDrop={handleDrop}
          >
             {dragActive && (
               <div className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center border-2 border-dashed border-[#d10a0a] m-4 rounded-lg">
                  <div className="text-center">
                     <UploadSimple size={48} className="mx-auto text-[#d10a0a] mb-2" />
                     <p className="font-oswald uppercase tracking-widest text-xl">Solte os arquivos aqui</p>
                     <p className="text-sm font-barlow text-gray-400 mt-2">Imagens serão convertidas para WebP automaticamente.</p>
                  </div>
               </div>
             )}

             {loading ? (
                <div className="flex items-center justify-center h-full text-gray-500">Caregando arquivos...</div>
             ) : filteredFiles.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-500 opacity-50">
                    <FolderOpen size={64} weight="thin" className="mb-4" />
                    <p className="font-oswald uppercase tracking-widest text-lg">Pasta Vazia</p>
                    <p className="text-sm font-barlow">Faça upload de imagens e vídeos aqui.</p>
                </div>
             ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                   {filteredFiles.map(file => (
                      <div 
                         key={file.id} 
                         className="group bg-[#111] border border-white/5 rounded overflow-hidden hover:border-white/20 transition-all cursor-pointer relative"
                         onClick={() => setPreviewFile(file)}
                      >
                         <div className="aspect-square bg-[#0a0a0a] flex items-center justify-center overflow-hidden relative">
                            {file.type === 'image' ? (
                               <img src={file.url} alt={file.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" loading="lazy" />
                            ) : file.type === 'video' ? (
                               <video src={file.url} className="w-full h-full object-cover opacity-50" />
                            ) : (
                               getFileIcon(file.type)
                            )}
                            {file.type === 'video' && <div className="absolute inset-0 flex items-center justify-center"><VideoCamera size={32} className="text-white drop-shadow-lg" /></div>}
                         </div>
                         <div className="p-3">
                            <p className="font-barlow text-xs truncate text-gray-300" title={file.name}>{file.name}</p>
                            <p className="font-oswald text-[10px] text-gray-500 mt-1 uppercase">{formatSize(file.size)} • {file.type}</p>
                         </div>
                         
                         <button 
                            onClick={(e) => { e.stopPropagation(); deleteFile(file); }}
                            className="absolute top-2 right-2 bg-black/70 hover:bg-red-500 text-white p-1.5 rounded opacity-0 group-hover:opacity-100 transition-all"
                         >
                            <Trash size={14} />
                         </button>
                      </div>
                   ))}
                </div>
             )}
          </div>
       </div>

       {/* Preview Modal */}
       {previewFile && (
         <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <button onClick={() => setPreviewFile(null)} className="absolute top-6 right-6 text-white hover:text-[#d10a0a] transition-colors"><X size={32} /></button>
            <div className="max-w-4xl w-full max-h-[90vh] flex flex-col border border-white/10 bg-[#050505] rounded-lg overflow-hidden shadow-2xl">
               <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#0a0a0a]">
                  <h3 className="font-oswald uppercase text-[#d10a0a] tracking-wider truncate mr-4">{previewFile.name}</h3>
                  <div className="text-xs text-gray-500 font-barlow whitespace-nowrap">{formatSize(previewFile.size)}</div>
               </div>
               <div className="flex-1 overflow-hidden bg-black flex items-center justify-center p-4 min-h-[400px]">
                  {previewFile.type === 'image' && (
                     <img src={previewFile.url} alt={previewFile.name} className="max-w-full max-h-[60vh] object-contain" />
                  )}
                  {previewFile.type === 'video' && (
                     <video src={previewFile.url} controls autoPlay className="max-w-full max-h-[60vh] object-contain" />
                  )}
                  {(previewFile.type === 'audio' || previewFile.type === 'document') && (
                     <div className="flex flex-col items-center justify-center">
                        {getFileIcon(previewFile.type)}
                        <a href={previewFile.url} target="_blank" rel="noreferrer" className="mt-4 text-[#d10a0a] underline font-oswald uppercase text-sm">Fazer Download do Arquivo</a>
                     </div>
                  )}
               </div>
               <div className="p-4 border-t border-white/10 bg-[#0a0a0a] flex justify-between items-center">
                  <div className="flex items-center gap-2 flex-1 overflow-hidden mr-4">
                     <input type="text" readOnly value={previewFile.url} className="bg-black border border-white/10 p-2 text-xs w-full rounded text-gray-400 outline-none" />
                     <button onClick={() => { navigator.clipboard.writeText(previewFile.url); alert('URL Copiada!'); }} className="bg-white/10 hover:bg-white/20 p-2 rounded text-xs uppercase font-oswald whitespace-nowrap transition-colors">Copiar URL</button>
                  </div>
                  <button onClick={() => deleteFile(previewFile)} className="text-red-500 flex items-center gap-2 hover:underline text-sm font-oswald uppercase"><Trash size={16} /> Excluir</button>
               </div>
            </div>
         </div>
       )}

    </div>
  );
}
