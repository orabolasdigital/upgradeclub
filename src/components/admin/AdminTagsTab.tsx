import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc, collection, getDocs, updateDoc, writeBatch } from 'firebase/firestore';
import { AdminHeader } from './ui/AdminHeader';

const PREDEFINED_TAGS: Record<string, string> = {
  'NEW': 'Aplicada quando a pessoa se cadastra pelo formulário da página Voucher ou primeiro contato via botão WhatsApp.',
  'MEMBROS': 'Aplicada no resgate de voucher VIP ou clientes que entram pelo botão WhatsApp.',
  'FRQ': 'Aplicada para eventos Hot Men, Stank Gear e Outros eventos (se tiver tag FEET, usar FRQ).',
  'FIST': 'Aplicada para eventos Full Fisters e Fisting Night.',
  'BDSM': 'Aplicada para eventos Blind Control e Hard Play.',
  'LEATHER': 'Aplicada para eventos All Leather e The Hunters.',
  'BEAR': 'Aplicada para eventos Truck & Beer.',
  'PISS': 'Aplicada para eventos Piss Party.',
  'PIG': 'Aplicada para eventos Pig Rush.',
  'SCAT': 'Aplicada para eventos Scat Raw.',
  'LOC': 'Aplicada para formulário de Locação.',
  'MASS': 'Aplicada para formulário de Massagem.',
  'BARBER': 'Aplicada para formulário de Barbearia.',
  'LOJA': 'Aplicada para compras na Loja (compra aprovada).',
  'TOYS': 'Aplicada para formulário de Toys.',
  'ZAP': 'Contatos que vieram do botão whatsapp.',
  'SITE': 'Clientes que compraram ingresso no site, compraram na loja ou agendaram massagem, barbearia e locação.',
  'BALCÃO': 'Clientes que foram cadastrados no PDV.',
  'ATIVO': 'Clientes com nome, sobrenome, whatsapp e email. Inativos após 6 meses sem atividade.',
  'INATIVO': 'Clientes há mais de 6 meses sem movimentação ou sem whatsapp/email.',
  'BLOCK': 'Clientes classificados no PDV com BLOCK, eles ficam ativos a mesma regra de cliente ativo, mas ficam com um símbolo de alerta.',
  'OPTOUT': 'Clientes que tiram a seleção para não receber e-mails e mensagens do clube.',
  'VIP': 'Clientes VIP (limitado a 6 vips por mês, acima disso o PDV deve bloquear).',
  'BKP': 'Todo cliente que foi importado (clientes atuais).'
};

export function AdminTagsTab() {
  const [tagOptions, setTagOptions] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [editingTagName, setEditingTagName] = useState<string | null>(null);
  const [editTagInput, setEditTagInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    fetchTags();
  }, []);

  const fetchTags = async () => {
    try {
      let finalTags: string[] = [];
      const tagsRef = doc(db, 'crm_config', 'settings');
      const tagsSnap = await getDoc(tagsRef);
      if (tagsSnap.exists() && tagsSnap.data().tags) {
        finalTags = tagsSnap.data().tags;
      }
      
      const contactsSnap = await getDocs(collection(db, 'crm_contatos'));
      const combinedTags = new Set([...Object.keys(PREDEFINED_TAGS), ...finalTags]);
      contactsSnap.docs.forEach(doc => {
         const d = doc.data();
         if (d.tags && Array.isArray(d.tags)) {
             d.tags.forEach((t: string) => combinedTags.add(t));
         }
      });
      const mergedArray = Array.from(combinedTags);
      setTagOptions(mergedArray);
      
      if (mergedArray.length > finalTags.length) {
         setDoc(doc(db, 'crm_config', 'settings'), { tags: mergedArray }, { merge: true }).catch(e => console.error(e));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleAddTag = async () => {
    if (!newTagInput.trim()) return;
    const newTags = Array.from(new Set([...tagOptions, newTagInput.trim().toUpperCase()]));
    try {
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);
      setNewTagInput('');
      showNotice('✅ Tag adicionada!');
    } catch(e) {
      alert('Erro ao salvar tag.');
    }
  };

  const handleDeleteTag = async (tagToDelete: string) => {
    if (!window.confirm(`Deseja remover a tag "${tagToDelete}" globalmente?`)) return;
    const newTags = tagOptions.filter(t => t !== tagToDelete);
    try {
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);
      showNotice('✅ Tag removida.');
    } catch(e) {
      alert('Erro ao remover tag.');
    }
  };

  const handleSaveEditTag = async (oldTag: string) => {
    if (!editTagInput.trim() || editTagInput.trim() === oldTag) {
      setEditingTagName(null);
      return;
    }
    const newTagValue = editTagInput.trim().toUpperCase();
    const newTags = tagOptions.map(t => t === oldTag ? newTagValue : t);
    
    try {
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);

      const qs = await getDocs(collection(db, 'crm_contatos'));
      for (const d of qs.docs) {
         const data = d.data();
         if (data.tags && data.tags.includes(oldTag)) {
            const updatedTags = data.tags.map((t: string) => t === oldTag ? newTagValue : t);
            await updateDoc(doc(db, 'crm_contatos', d.id), { tags: updatedTags });
         }
      }

      setEditingTagName(null);
      showNotice('✅ Tag atualizada globalmente!');
    } catch(e) {
      alert('Erro ao atualizar tag.');
    }
  };

  const handleRecalculateRules = async () => {
    if (!window.confirm("Essa ação recalculará as Tags e Status de TODOS os contatos no banco de dados baseado nas regras atuais. Deseja prosseguir?")) return;
    
    setIsProcessing(true);
    setMessage("Processando todos os contatos. Aguarde...");

    try {
      const qs = await getDocs(collection(db, 'crm_contatos'));
      let updateCount = 0;
      
      const batches: any[] = [];
      let currentBatch = writeBatch(db);
      let opCount = 0;

      const allowTags = Object.keys(PREDEFINED_TAGS);

      for (const docSnap of qs.docs) {
        const data = docSnap.data();
        let oldTags = (data.tags || []).map((t: string) => t.toUpperCase());
        let newTags = new Set<string>();

        // Port legacy explicit tags map
        if (oldTags.includes('NOVO') || oldTags.includes('VOUCHER CLIENTE NOVO')) newTags.add('NEW');
        if (oldTags.includes('CLIENTE') || oldTags.includes('MEMBRO')) newTags.add('MEMBROS');
        if (oldTags.includes('BACKUP') || oldTags.includes('BKP')) newTags.add('BKP');
        
        // Pass strictly allowed old tags through
        for (const t of oldTags) {
           if (allowTags.includes(t)) {
              newTags.add(t);
           }
        }

        // Implicit tag parsing via canais
        if (data.canais) {
          data.canais.forEach((ch: string) => {
            const upper = ch.toUpperCase();
            if (upper.includes('WHATSAPP')) newTags.add('ZAP');
            if (upper.includes('VOUCHER')) newTags.add('NEW');
            if (upper.includes('INGRESSO') || upper.includes('INGRESSOS')) newTags.add('SITE');
            if (upper.includes('PDV') || upper.includes('BALCÃO') || upper.includes('BALCAO')) newTags.add('BALCÃO');
            if (upper.includes('LOCAÇÃO') || upper.includes('LOCACAO')) { newTags.add('LOC'); newTags.add('SITE'); }
            if (upper.includes('LOJA')) { newTags.add('LOJA'); newTags.add('SITE'); }
            if (upper.includes('BARBEARIA')) { newTags.add('BARBER'); newTags.add('SITE'); }
            if (upper.includes('MASSAGEM')) { newTags.add('MASS'); newTags.add('SITE'); }
            if (upper.includes('TOYS')) { newTags.add('TOYS'); newTags.add('SITE'); }
          });
        }

        // Implicit tags parsing via events mapping across historico / eventoNome
        const histJson = JSON.stringify(data.historico || []).toUpperCase() + "||" + (data.eventoNome || "").toUpperCase();
        if (histJson.includes('HOT MAN') || histJson.includes('STANK GEAR') || histJson.includes('FEET')) newTags.add('FRQ');
        else if (histJson.includes('FULL FISTERS') || histJson.includes('FISTING NIGHT')) newTags.add('FIST');
        else if (histJson.includes('BLIND CONTROL') || histJson.includes('HARD PLAY')) newTags.add('BDSM');
        else if (histJson.includes('ALL LEATHER') || histJson.includes('THE HUNTERS')) newTags.add('LEATHER');
        else if (histJson.includes('TRUCK BEERS') || histJson.includes('TRUCK & BEER')) newTags.add('BEAR');
        else if (histJson.includes('PISS PARTY') || histJson.includes('PIG RUSH')) newTags.add('PISS');
        else if (histJson.includes('SCAT RAW')) newTags.add('SCAT');
        else if (data.canais && data.canais.some((c: string)=>c.toUpperCase().includes('INGRESSO'))) newTags.add('FRQ');

        const finalTagsArr = Array.from(newTags).filter(t => allowTags.includes(t));

        // Evaluate Status
        let finalStatus = data.status || 'ATIVO';
        if (finalStatus === 'Ativo') finalStatus = 'ATIVO';
        if (finalStatus === 'Inativo') finalStatus = 'INATIVO';
        
        let proposedStatus = finalStatus;
        if (proposedStatus === 'DESCADASTRADO') proposedStatus = 'OPTOUT';

        if (proposedStatus !== 'BLOCK' && proposedStatus !== 'OPTOUT') {
           const hasRequired = !!(data.nome && data.sobrenome && (data.whatsapp || data.email));
           proposedStatus = hasRequired ? 'ATIVO' : 'INATIVO';
        }

        currentBatch.update(docSnap.ref, {
           tags: finalTagsArr,
           status: proposedStatus
        });
        
        updateCount++;
        opCount++;

        if (opCount >= 450) {
           batches.push(currentBatch);
           currentBatch = writeBatch(db);
           opCount = 0;
        }
      }

      if (opCount > 0) batches.push(currentBatch);
      for (const b of batches) await b.commit();

      showNotice(`✅ Sucesso! ${updateCount} contatos higienizados para o padrão definido.`);
    } catch(err) {
      console.error(err);
      alert('Erro generalizado ao processar o banco de dados. Tente novamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) return <div className="p-4 text-white uppercase font-oswald tracking-widest text-[#d10a0a] animate-pulse">Carregando tags...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
         <AdminHeader title="Tags do Sistema" />
         
         <button onClick={handleRecalculateRules} disabled={isProcessing} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 font-oswald uppercase tracking-widest transition-colors font-bold flex items-center gap-2">
            <i className={isProcessing ? "ph ph-spinner animate-spin" : "ph ph-arrows-clockwise"}></i> 
            {isProcessing ? "Processando..." : "Higienizar Banco Pelo Novo Padrão"}
         </button>
      </div>
      
      <div className="flex items-center justify-between">
         {message && <span className="text-emerald-400 font-oswald text-sm tracking-widest mb-4 block">{message}</span>}
      </div>
      
      <div className="flex gap-2">
         <input 
           type="text" 
           value={newTagInput}
           onChange={e => setNewTagInput(e.target.value)}
           onKeyDown={e => e.key === 'Enter' && handleAddTag()}
           placeholder="Nome da nova tag..."
           className="flex-1 bg-black border border-white/20 px-4 py-3 text-white text-sm font-barlow focus:border-[#d10a0a] outline-none rounded-none"
         />
         <button onClick={handleAddTag} className="bg-[#d10a0a] hover:bg-[#b00808] text-white px-6 py-2 font-oswald uppercase tracking-widest transition-colors font-bold">
            Adicionar Tag
         </button>
      </div>

      <div className="bg-[#111] border border-white/10 p-4 space-y-2 mt-4 max-h-[500px] overflow-y-auto custom-scrollbar">
         {tagOptions.map(tag => (
            <div key={tag} className="flex justify-between items-center group hover:bg-white/5 p-3 px-4 border border-white/5 transition-colors">
               {editingTagName === tag ? (
                  <div className="flex items-center gap-3 flex-1">
                    <input autoFocus type="text" value={editTagInput} onChange={(e) => setEditTagInput(e.target.value)} onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveEditTag(tag);
                        if (e.key === 'Escape') setEditingTagName(null);
                    }} className="bg-black border border-[#d10a0a] px-3 py-2 text-white text-sm font-barlow w-full outline-none" />
                    <button onClick={() => handleSaveEditTag(tag)} className="text-emerald-500 hover:text-emerald-400 p-2 bg-emerald-500/10 rounded"><i className="ph ph-check text-xl"></i></button>
                    <button onClick={() => setEditingTagName(null)} className="text-red-500 hover:text-red-400 p-2 bg-red-500/10 rounded"><i className="ph ph-x text-xl"></i></button>
                  </div>
               ) : (
                  <>
                    <div className="flex flex-col gap-1">
                      <span className="font-oswald uppercase tracking-widest text-sm text-gray-200 flex items-center gap-2">
                        {tag}
                        {PREDEFINED_TAGS[tag] && <span className="bg-[#d10a0a]/20 text-[#d10a0a] text-[9px] px-1.5 py-0.5 rounded font-bold tracking-widest">PADRÃO DO SISTEMA</span>}
                      </span>
                      {PREDEFINED_TAGS[tag] && (
                        <span className="text-xs text-gray-500 font-barlow max-w-[450px] leading-tight">
                          {PREDEFINED_TAGS[tag]}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                       <button title="Atualizar em todos os cadastros" onClick={() => { setEditingTagName(tag); setEditTagInput(tag); }} className="text-gray-400 hover:text-[#d10a0a] p-2 hover:bg-[#d10a0a]/10 rounded transition-colors"><i className="ph ph-pencil-simple text-lg"></i> RENOMEAR / ATUALIZAR</button>
                       {!PREDEFINED_TAGS[tag] && (
                         <>
                           <div className="w-px h-6 bg-white/10"></div>
                           <button title="Remover e apagar" onClick={() => handleDeleteTag(tag)} className="text-gray-400 hover:text-red-500 p-2 hover:bg-red-500/10 rounded transition-colors"><i className="ph ph-trash text-lg"></i></button>
                         </>
                       )}
                    </div>
                  </>
               )}
            </div>
         ))}
         {tagOptions.length === 0 && (
           <div className="text-center p-8 text-gray-500 font-oswald uppercase tracking-widest">Nenhuma tag cadastrada.</div>
         )}
      </div>
    </div>
  );
}
