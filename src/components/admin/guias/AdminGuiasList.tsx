import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, deleteDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '../../../lib/firebase';
import { Button } from '../../ui/Button';
import { mergeWithOfficialGuides } from '../../../data/officialGuides';

export function AdminGuiasList({ onEdit, onDuplicate }: { onEdit: (guide: any) => void, onDuplicate: (guide: any) => void }) {
  const [guides, setGuides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGuides();
  }, []);

  const fetchGuides = async () => {
    setLoading(true);
    const q = query(collection(db, 'guides'));
    const snap = await getDocs(q);
    const rawDocs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    setGuides(mergeWithOfficialGuides(rawDocs, { includeDrafts: true }));
    setLoading(false);
  };

  const handleDelete = async (item: any) => {
    if (confirm('Tem certeza que deseja excluir este post?')) {
      if (item.isOfficialDefault) {
        const { id, isOfficialDefault, ...rest } = item;
        await setDoc(doc(db, 'guides', id), {
          ...rest,
          status: 'draft',
          visible: false,
          authorId: auth.currentUser?.uid || rest.authorId || 'admin',
        });
      } else {
        await deleteDoc(doc(db, 'guides', item.id));
      }
      fetchGuides();
    }
  };

  return (
    <div className="w-full">
      <div className="flex justify-end mb-4">
        <button onClick={() => onEdit(null)} className="px-4 py-2 bg-[#d10a0a] text-white font-bold uppercase font-oswald text-sm rounded hover:bg-[#b00808] transition-colors">
          + Novo Post
        </button>
      </div>

      {loading ? (
        <div className="text-[#d10a0a] font-alfa animate-pulse">CARREGANDO...</div>
      ) : guides.length === 0 ? (
        <div className="text-gray-500 font-barlow text-center p-8 bg-[#050505] border border-white/5">Nenhum post encontrado.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-white font-barlow text-sm">
            <thead>
              <tr className="border-b border-white/20 bg-[#111]">
                <th className="p-4 font-oswald uppercase text-gray-400">Título do Post</th>
                <th className="p-4 font-oswald uppercase text-gray-400">Data de Publicação</th>
                <th className="p-4 font-oswald uppercase text-gray-400">Visualizações</th>
                <th className="p-4 font-oswald uppercase text-gray-400">Curtidas</th>
                <th className="p-4 font-oswald uppercase text-gray-400">Status</th>
                <th className="p-4 font-oswald uppercase text-gray-400 text-center">Ações</th>
              </tr>
            </thead>
            <tbody>
              {guides.map((item, index) => (
                <tr key={item.id} className={`border-b border-white/5 hover:bg-white/5 transition-colors ${index % 2 === 0 ? 'bg-[#0A0A0A]' : 'bg-[#050505]'}`}>
                  <td className="p-4">
                    <button onClick={() => onEdit(item)} className="font-oswald text-base text-[#d10a0a] hover:text-white uppercase transition-colors text-left font-bold">
                       {item.title || 'Sem Título'}
                    </button>
                    <div className="text-xs text-gray-500 mt-1">{item.category || 'Curiosidades'}</div>
                  </td>
                  <td className="p-4 text-gray-300">
                    {item.dataPublicacaoOriginal ? new Date(item.dataPublicacaoOriginal).toLocaleDateString('pt-BR') : (item.createdAt ? new Date(item.createdAt).toLocaleDateString('pt-BR') : '-')}
                  </td>
                  <td className="p-4 text-gray-300">
                    {item.views || 0}
                  </td>
                  <td className="p-4 text-gray-300">
                    {item.likes || 0}
                  </td>
                  <td className="p-4">
                     <span className={`px-2 py-1 text-xs uppercase font-oswald rounded border ${item.status === 'draft' ? 'border-gray-500 text-gray-500' : item.status === 'subscriber' ? 'border-[#00ff00] text-[#00ff00]' : 'border-[#d10a0a] text-[#d10a0a]'}`}>
                        {item.status === 'draft' ? 'Rascunho' : item.status === 'subscriber' ? 'Cadastrados' : 'Publicado'}
                     </span>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2 justify-center">
                      <Button variant="outline" size="sm" onClick={() => onEdit(item)} title="Editar">
                        <i className="ph ph-pencil-simple text-lg"></i>
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => onDuplicate(item)} title="Duplicar">
                        <i className="ph ph-copy text-lg"></i>
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => handleDelete(item)} title="Excluir">
                        <i className="ph ph-trash text-lg"></i>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
