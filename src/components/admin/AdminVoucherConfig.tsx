import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc, collection, getDocs, updateDoc } from 'firebase/firestore';
import { Tabs } from '../ui/Tabs';
import { Button } from '../ui/Button';
import { ImageInput } from './ImageInput';
import { AdminHeader } from './ui/AdminHeader';
import { AdminVoucherDashboard } from './dashboard/AdminVoucherDashboard';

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

export function AdminVoucherConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'mensagens' | 'configuracoes' | 'tags'>('dashboard');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Tab 1: Voucher Config
  const [voucherConfig, setVoucherConfig] = useState<any>({
    title: 'Resgate seu Voucher',
    description: 'Exclusivo para Novos Clientes',
    valueText: 'R$ 30 DE CONSUMAÇÃO',
    seoTitle: '',
    seoDescription: '',
    seoKeywords: '',
    seoImage: '',
    ogTitle: '',
    ogDescription: ''
  });

  // Tab 2: WhatsApp Messages
  const [whatsappConfig, setWhatsappConfig] = useState<any>({
    centralNumber: '5511963517102',
    subjects: ['Locação do clube', 'Gravação de conteúdo', 'Sobre os eventos', 'Fazer parceria', 'Dúvidas gerais'],
    msgVoucher: 'Oi Rick,\nSou *cliente novo* e vou conhecer o clube essa semana\nEmiti meu *voucher de {valor} de consuma*, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Emissão: {geracao}\n- Validade: {validade}\n- CPF: {cpf}\n- Voucher: {codigo}',
    msgIngresso: 'Oi Rick,\nFiz uma compra de ingresso antecipado pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Evento: {evento}\n- Data: {data}\n- Voucher: {codigo}\n\n*Orientações para o cliente:*\n- Apresente esta mensagem na entrada para validação na portaria.\n- O ingresso é pessoal, intransferível e possui validade de 7 dias a partir da data do evento.',
    msgLocacao: 'Oi Rick,\nFiz uma solicitação de reserva do clube, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Valor: {valor}\n- Agendamento: {data}\n- Horário: {horario}\n- Voucher: *{codigo}*',
    msgLoja: 'Oi Rick,\nFiz uma compra na loja pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}\n- Envio: {envio}\n- Prazo: {prazo}',
    msgAcessorios: 'Oi Rick,\nFiz uma solicitação de reserva de acessórios, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}',
    msgGeral: 'Oi Rick,\nVim pelo site!\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Assunto: {assunto}\n- Tipo: {classificacao}',
    msgResgateVip: 'Oi Rick,\nResgatei o voucher VIP para sábado, pode me confirmar?\n\nNome: {nome}\nWhatsApp: {whatsapp}\nE-mail: {email}\nVoucher: {codigo}\n\nEvento: {evento}\nData: {data}',
    msgMassagem: 'Oi Rick,\nFiz uma solicitação de agendamento de massagem pelo site, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Valor: {valor}\n- Agendamento: {data}\n- Horário: {horario}',
    msgBarbearia: 'Oi Rick,\nFiz uma solicitação de agendamento de barbearia pelo site, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Valor: {valor}\n- Agendamento: {data}\n- Horário: {horario}\n- Voucher: *{codigo}*'
  });

  // Tab 3: Tags do CRM
  const [tagOptions, setTagOptions] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [editingTagName, setEditingTagName] = useState<string | null>(null);
  const [editTagInput, setEditTagInput] = useState('');

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      // Fetch Voucher Config
      const vcRef = doc(db, 'system_settings', 'voucher_config');
      const vcSnap = await getDoc(vcRef);
      if (vcSnap.exists()) {
        const data = vcSnap.data();
        setVoucherConfig({
          title: data.title || voucherConfig.title,
          description: data.description || voucherConfig.description,
          valueText: data.valueText || voucherConfig.valueText,
          seoTitle: data.seoTitle || '',
          seoDescription: data.seoDescription || '',
          seoKeywords: data.seoKeywords || '',
          seoImage: data.seoImage || '',
          ogTitle: data.ogTitle || '',
          ogDescription: data.ogDescription || ''
        });
        if (data.whatsappMsg) {
          setWhatsappConfig(prev => ({ ...prev, msgVoucher: data.whatsappMsg }));
        }
      }

      // Fetch WhatsApp Config
      const wppRef = doc(db, 'system_settings', 'whatsapp_config');
      const wppSnap = await getDoc(wppRef);
      if (wppSnap.exists()) {
        const data = wppSnap.data();
        setWhatsappConfig(prev => ({ 
          ...prev, 
          ...data,
          subjects: data.subjects || ['Locação do clube', 'Gravação de conteúdo', 'Sobre os eventos', 'Fazer parceria', 'Dúvidas gerais']
        }));
      }

      // Fetch CRM Tags
      let finalTags: string[] = [];
      const tagsRef = doc(db, 'crm_config', 'settings');
      const tagsSnap = await getDoc(tagsRef);
      if (tagsSnap.exists() && tagsSnap.data().tags) {
        finalTags = tagsSnap.data().tags;
      }
      
      // Merge with tags existing in contacts
      const contactsSnap = await getDocs(collection(db, 'crm_contatos'));
      const combinedTags = new Set([...Object.keys(PREDEFINED_TAGS), ...finalTags]);
      contactsSnap.docs.forEach(doc => {
         const d = doc.data();
         if (d.tags && Array.isArray(d.tags)) {
             d.tags.forEach(t => combinedTags.add(t));
         }
      });
      const mergedArray = Array.from(combinedTags);
      setTagOptions(mergedArray);
      
      // Also update settings doc if there were new tags from contacts
      if (mergedArray.length > finalTags.length) {
         setDoc(doc(db, 'crm_config', 'settings'), { tags: mergedArray }, { merge: true }).catch(e => console.error(e));
      }
    } catch (error) {
      console.error('Error fetching configs:', error);
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSaveVoucher = async () => {
    setSaving(true);
    try {
      // Also save backwards compatible whatsappMsg
      await setDoc(doc(db, 'system_settings', 'voucher_config'), {
        ...voucherConfig,
        whatsappMsg: whatsappConfig.msgVoucher
      }, { merge: true });
      showNotice('✅ Configuração do voucher salva!');
    } catch (error) {
      showNotice('❌ Erro ao salvar.');
    } finally {
       setSaving(false);
    }
  };

  const handleSaveWhatsapp = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'system_settings', 'whatsapp_config'), whatsappConfig, { merge: true });
      // Keep voucher sync
      await setDoc(doc(db, 'system_settings', 'voucher_config'), {
        whatsappMsg: whatsappConfig.msgVoucher
      }, { merge: true });
      showNotice('✅ Mensagens do WhatsApp salvas!');
    } catch (error) {
      showNotice('❌ Erro ao salvar mensagens.');
    } finally {
      setSaving(false);
    }
  };

  // Tags Management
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

      // Update existing contacts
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

  if (loading) return <div className="p-4 text-white uppercase font-oswald tracking-widest text-[#d10a0a] animate-pulse">Carregando configurações...</div>;

  return (
    <div className="bg-[#050505] min-h-screen">
      <AdminHeader 
        title="Mensagens" 
        onBack={onBack} 
        onSave={handleSaveWhatsapp} 
        saving={saving} 
      />

      <div className="p-6 md:p-10 space-y-6">
        {message && (
          <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-400 font-oswald text-xs uppercase tracking-widest rounded">
            {message}
          </div>
        )}

        {/* TABS */}
        <div className="mb-8 border-b border-white/10 pb-2 custom-scrollbar">
           <Tabs 
              activeTab={activeTab} 
              onChange={(id) => setActiveTab(id as any)} 
              tabs={[
                 { id: 'dashboard', label: 'DASHBOARD' },
                 { id: 'mensagens', label: 'MENSAGENS' },
                 { id: 'configuracoes', label: 'CONFIGURAÇÕES' }
              ]}
           />
        </div>

        <div className="space-y-6">

          {activeTab === 'dashboard' && <AdminVoucherDashboard />}

         {/* --- ABA WHATSAPP --- */}
         {activeTab === 'mensagens' && (
            <div className="space-y-8">
              <p className="text-sm font-barlow text-gray-400">Edite as mensagens prontas enviadas pelo botão do WhatsApp de cada seção.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-1 drop-shadow-md">Ação: Gerar Voucher</label>
                  <p className="text-xs text-gray-500 mb-2">Tags disponíveis: {"{nome}, {whatsapp}, {email}, {cpf}, {codigo}, {geracao}, {validade}"}</p>
                  <textarea value={whatsappConfig.msgVoucher} onChange={(e) => setWhatsappConfig({...whatsappConfig, msgVoucher: e.target.value})} rows={5} className="w-full bg-[#111] border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm font-barlow outline-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-1 drop-shadow-md">Ação: Resgate VIP Fidelidade</label>
                  <p className="text-xs text-gray-500 mb-2">Tags disponíveis: {"{nome}, {whatsapp}, {email}, {codigo}, {festa}, {data}"}</p>
                  <textarea value={whatsappConfig.msgResgateVip} onChange={(e) => setWhatsappConfig({...whatsappConfig, msgResgateVip: e.target.value})} rows={5} className="w-full bg-[#111] border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm font-barlow outline-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-1 drop-shadow-md">Ação: Compra de Ingresso</label>
                  <textarea value={whatsappConfig.msgIngresso} onChange={(e) => setWhatsappConfig({...whatsappConfig, msgIngresso: e.target.value})} rows={5} className="w-full bg-[#111] border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm font-barlow outline-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-1 drop-shadow-md">Ação: Reserva de Locação</label>
                  <textarea value={whatsappConfig.msgLocacao} onChange={(e) => setWhatsappConfig({...whatsappConfig, msgLocacao: e.target.value})} rows={5} className="w-full bg-[#111] border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm font-barlow outline-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-1 drop-shadow-md">Ação: Agendamento de Massagem</label>
                  <p className="text-xs text-gray-500 mb-2">Tags: {"{nome}, {whatsapp}, {email}, {tipo}, {data}, {horario}, {codigo}"}</p>
                  <textarea value={(whatsappConfig as any).msgMassagem || ''} onChange={(e) => setWhatsappConfig({...whatsappConfig, msgMassagem: e.target.value} as any)} rows={5} className="w-full bg-[#111] border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm font-barlow outline-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-1 drop-shadow-md">Ação: Agendamento de Barbearia</label>
                  <p className="text-xs text-gray-500 mb-2">Tags: {"{nome}, {whatsapp}, {email}, {tipo}, {data}, {horario}, {codigo}"}</p>
                  <textarea value={(whatsappConfig as any).msgBarbearia || ''} onChange={(e) => setWhatsappConfig({...whatsappConfig, msgBarbearia: e.target.value} as any)} rows={5} className="w-full bg-[#111] border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm font-barlow outline-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-1 drop-shadow-md">Ação: Compra na Loja</label>
                  <textarea value={whatsappConfig.msgLoja} onChange={(e) => setWhatsappConfig({...whatsappConfig, msgLoja: e.target.value})} rows={5} className="w-full bg-[#111] border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm font-barlow outline-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-1 drop-shadow-md">Ação: Consultar Acessórios</label>
                  <textarea value={whatsappConfig.msgAcessorios} onChange={(e) => setWhatsappConfig({...whatsappConfig, msgAcessorios: e.target.value})} rows={5} className="w-full bg-[#111] border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm font-barlow outline-none"></textarea>
                </div>
                <div>
                  <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-1 drop-shadow-md">Ação: Botão Fixo WhatsApp</label>
                  <textarea value={whatsappConfig.msgGeral} onChange={(e) => setWhatsappConfig({...whatsappConfig, msgGeral: e.target.value})} rows={5} className="w-full bg-[#111] border border-white/20 focus:border-[#d10a0a] text-white px-3 py-2 text-sm font-barlow outline-none"></textarea>
                </div>
              </div>


            </div>
         )}

         {/* --- ABA TAGS --- */}
         {activeTab === 'tags' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-2 fade-in max-w-2xl">
              <p className="text-gray-400 font-barlow text-sm mb-4">Gerencie as Tags globais do CRM. Adicionar ou renomear reflete em todos os cadastros.</p>
              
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
         )}

         {/* --- ABA CONFIGURAÇÕES --- */}
         {activeTab === 'configuracoes' && (
            <div className="space-y-6 max-w-2xl">
              <p className="text-gray-400 font-barlow text-sm mb-4">Configuração geral de WhatsApp do site.</p>
              
               <div className="pt-6 border-t border-white/10 space-y-4 mb-6">
                 <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social (Voucher)</h3>
                 <div className="space-y-4">
                    <div>
                       <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
                       <input type="text" value={voucherConfig.seoTitle || ''} onChange={e => setVoucherConfig({...voucherConfig, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Voucher | Upgrade Club" />
                    </div>
                    <div>
                       <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
                       <textarea value={voucherConfig.seoDescription || ''} onChange={e => setVoucherConfig({...voucherConfig, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
                    </div>
                    <div>
                       <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
                       <input type="text" value={voucherConfig.seoKeywords || ''} onChange={e => setVoucherConfig({...voucherConfig, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={voucherConfig.seoNoindex || false} onChange={e => setVoucherConfig({...voucherConfig, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#d10a0a] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
                    </div>
                    <div className="pt-4 border-t border-white/10">
                       <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
                       <div className="space-y-4">
                          <div>
                             <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                             <input type="text" value={voucherConfig.ogTitle || ''} onChange={e => setVoucherConfig({...voucherConfig, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                          </div>
                          <div>
                             <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                             <textarea value={voucherConfig.ogDescription || ''} onChange={e => setVoucherConfig({...voucherConfig, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                          </div>
                          <div>
                             <ImageInput value={voucherConfig.seoImage || ''} onChange={(url: string) => setVoucherConfig({...voucherConfig, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                          </div>
                       </div>
                    </div>
                 </div>
               </div>

               <div className="pt-6 border-t border-white/10 space-y-4 mb-6">
                 <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-2">Assuntos do Formulário de Contato</label>
                 <p className="text-xs text-gray-500 mb-2 font-barlow">Configure os assuntos ativos que aparecem no formulário do WhatsApp no site.</p>
                 
                 <div className="flex gap-2">
                   <input
                     type="text"
                     placeholder="Novo Assunto... (Ex: Reservar Camarote)"
                     id="newSubjectInput"
                     className="flex-1 bg-black border border-white/20 focus:border-[#d10a0a] text-white px-4 py-2 outline-none font-barlow"
                     onKeyDown={(e) => {
                       if (e.key === 'Enter') {
                         e.preventDefault();
                         const target = e.currentTarget;
                         const val = target.value.trim();
                         if (val) {
                           const currentSubjects = whatsappConfig.subjects || ['Locação do clube', 'Gravação de conteúdo', 'Sobre os eventos', 'Fazer parceria', 'Dúvidas gerais'];
                           if (!currentSubjects.includes(val)) {
                             setWhatsappConfig({
                               ...whatsappConfig,
                               subjects: [...currentSubjects, val]
                             });
                           }
                           target.value = '';
                         }
                       }
                     }}
                   />
                   <button
                     type="button"
                     onClick={() => {
                       const input = document.getElementById('newSubjectInput') as HTMLInputElement;
                       const val = input?.value.trim();
                       if (val) {
                         const currentSubjects = whatsappConfig.subjects || ['Locação do clube', 'Gravação de conteúdo', 'Sobre os eventos', 'Fazer parceria', 'Dúvidas gerais'];
                         if (!currentSubjects.includes(val)) {
                           setWhatsappConfig({
                             ...whatsappConfig,
                             subjects: [...currentSubjects, val]
                           });
                         }
                         input.value = '';
                       }
                     }}
                     className="bg-[#d10a0a] text-white font-oswald font-bold text-xs uppercase px-4 py-2 hover:bg-[#b00808] transition-colors"
                   >
                     Adicionar
                   </button>
                 </div>

                 <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                   {(whatsappConfig.subjects || ['Locação do clube', 'Gravação de conteúdo', 'Sobre os eventos', 'Fazer parceria', 'Dúvidas gerais']).map((subj: string, idx: number) => (
                     <div key={idx} className="flex justify-between items-center bg-white/5 border border-white/10 px-3 py-2 rounded">
                       <span className="text-sm font-barlow text-white">{subj}</span>
                       <button
                         type="button"
                         onClick={() => {
                           const currentSubjects = whatsappConfig.subjects || ['Locação do clube', 'Gravação de conteúdo', 'Sobre os eventos', 'Fazer parceria', 'Dúvidas gerais'];
                           setWhatsappConfig({
                             ...whatsappConfig,
                             subjects: currentSubjects.filter((s: string) => s !== subj)
                           });
                         }}
                         className="text-red-500 hover:text-white transition-colors text-xs font-oswald uppercase"
                       >
                         Excluir
                       </button>
                     </div>
                   ))}
                 </div>
               </div>
              <div>
                <label className="block text-sm font-oswald text-[#d10a0a] uppercase mb-2">Número Central do WhatsApp</label>
                <p className="text-xs text-gray-500 mb-2">Este número receberá todas as mensagens configuradas na aba MENSAGENS. Formato: DDI + DDD + NÚMERO (Ex: 5511999999999).</p>
                <input 
                  type="text" 
                  value={whatsappConfig.centralNumber} 
                  onChange={(e) => setWhatsappConfig({...whatsappConfig, centralNumber: e.target.value})} 
                  placeholder="Ex: 5547999999999"
                  className="w-full bg-black border border-white/20 focus:border-[#d10a0a] text-white px-4 py-3 outline-none" 
                />
              </div>
              <div className="pt-4 border-t border-white/10">
              </div>
            </div>
         )}
      </div>
      </div>
    </div>
  );
}

