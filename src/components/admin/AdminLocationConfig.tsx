import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc, collection, query, getDocs, updateDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, Funnel, MagnifyingGlass } from '@phosphor-icons/react';
import { AdminHeader } from './ui/AdminHeader';
import { EmojiSelector } from './ui/EmojiSelector';
import { ImageInput } from './ImageInput';

const DEFAULT_CATEGORIES = [
  {
    id: 'locacoes-privadas',
    name: 'Locações Privadas',
    items: [
      {
        id: 'gravacao-conteudo',
        name: 'Gravação de Conteúdo',
        icon: '🎥',
        valor: 'R$ 100,00/Pessoa (Equipe ou Ator)',
        duracao: '2 horas',
        capacidade: 'Até 6 pessoas',
        incluso: [
          'Acesso completo a todas as dependências do clube e acessórios.',
          'Serviço de limpeza após o evento.'
        ],
        regras: [
          'Pagamento de 50% no ato da reserva e 50% ao final do evento.',
          'Envio de uma lista com nome e contato dos participantes para controle do clube.',
          'Cancelamento com até 3 dias de antecedência: reembolso integral.',
          'Cancelamento um dia antes do evento: reembolso de 60% do valor pago.'
        ],
        profissional: '',
        comissao: 0,
        valorNumerico: 100,
        diasDisponiveis: [0, 1, 2, 3, 4, 5, 6],
        horariosDisponiveis: []
      },
      {
        id: 'locacao-prive',
        name: 'Locação Privê',
        icon: '🔒',
        valor: 'R$ 900,00',
        duracao: '4 horas',
        capacidade: 'Até 10 pessoas (R$ 80,00 por participante adicional)',
        incluso: [
          'Acesso completo a todas as dependências do clube e acessórios.',
          'Serviço de bar com um barman exclusivo.',
          'Serviço de limpeza após o evento.'
        ],
        regras: [
          'Pagamento de 50% no ato da reserva e 50% ao final do evento.',
          'Cancelamento com até 3 dias de antecedência: reembolso integral.',
          'Cancelamento um dia antes do evento: reembolso de 60% do valor pago.'
        ],
        profissional: '',
        comissao: 0,
        valorNumerico: 900,
        diasDisponiveis: [0, 1, 2, 3, 4, 5, 6],
        horariosDisponiveis: []
      }
    ]
  },
  {
    id: 'festas-colabs',
    name: 'Festas e Collabs',
    items: [
      {
        id: 'festa-grupal',
        name: 'Festa Grupal',
        icon: '👥',
        valor: 'R$10 OFF no ingresso do clube',
        duracao: '6 horas',
        capacidade: 'Mínimo de 15 participantes (pagantes)',
        incluso: [
          'Acesso completo a todas as dependências do clube e acessórios.',
          'Serviço de bar com um barman exclusivo.',
          'Bebidas e drinks não inclusos; consumo livre no bar.',
          'Possibilidade de desenvolver um drink exclusivo para seu grupo.'
        ],
        regras: [
          'Envio de uma lista com nome e contato dos participantes para controle do clube.',
          'Desconto válido apenas para compra antecipada pelo site.'
        ],
        profissional: '',
        comissao: 0,
        valorNumerico: 0,
        diasDisponiveis: [0, 1, 2, 3, 4, 5, 6],
        horariosDisponiveis: []
      },
      {
        id: 'eventos-parceria',
        name: 'Eventos Parceria',
        icon: '🤝',
        valor: 'R$20 OFF no ingresso do clube',
        duracao: '6 horas',
        capacidade: 'Mínimo de 20 participantes na lista (pagantes)',
        incluso: [
          'Criação de identidade e divulgação do evento em nosso mailing e redes sociais.',
          'Acesso completo a todas as dependências do clube e acessórios.',
          'Serviço de bar com um barman exclusivo.',
          'Bebidas e drinks não inclusos; consumo livre no bar.',
          'Possibilidade de desenvolver um drink exclusivo para seu grupo.'
        ],
        regras: [
          'Envio de uma lista com nome e contato dos participantes para controle do clube.',
          'Participação na bilheteria: 40% da bilheteria para o organizador, desde que a lista tenha ao menos 20 participantes pagantes. Caso o mínimo não seja atingido, o percentual será calculado apenas sobre os participantes da lista.'
        ],
        profissional: '',
        comissao: 0,
        valorNumerico: 0,
        diasDisponiveis: [0, 1, 2, 3, 4, 5, 6],
        horariosDisponiveis: []
      }
    ]
  }
];

const DOC_ID = 'location';

export function AdminLocationConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'services' | 'dashboard'>('services');

  // CRM Contacts for Location Dashboard
  const [contacts, setContacts] = useState<any[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [selectedProfFilter, setSelectedProfFilter] = useState('');
  const [selectedServiceFilter, setSelectedServiceFilter] = useState('');

  // Search & filter state
  const [busca, setBusca] = useState('');
  
  const [formData, setFormData] = useState<any>({
    seoTitle: 'Locações e Quartos | Upgrade Club',
    seoDescription: 'Alugue quartos e espaços privados no Upgrade Club para conteúdos ou encontros.',
    seoKeywords: 'locação, quartos, privê',
    seoImage: '',
    ogTitle: '',
    ogDescription: ''
  });

  useEffect(() => {
    async function loadData() {
      try {
        const docRef = doc(db, 'site-content', DOC_ID);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCategories(data.categories?.length > 0 ? data.categories : DEFAULT_CATEGORIES);
          setFormData({
            ...formData,
            seoTitle: data.seoTitle || formData.seoTitle,
            seoDescription: data.seoDescription || formData.seoDescription,
            seoKeywords: data.seoKeywords || formData.seoKeywords,
            seoImage: data.seoImage || '',
            ogTitle: data.ogTitle || '',
            ogDescription: data.ogDescription || ''
          });
        } else {
          setCategories(DEFAULT_CATEGORIES);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Fetch CRM contacts for dashboard
  useEffect(() => {
    if (activeTab === 'dashboard') {
      fetchContacts();
    }
  }, [activeTab]);

  const fetchContacts = async () => {
    setLoadingContacts(true);
    try {
      const q = query(collection(db, 'crm_contatos'));
      const querySnapshot = await getDocs(q);
      const fetched: any[] = [];
      querySnapshot.forEach((docSnap) => {
        const d = docSnap.data();
        fetched.push({ id: docSnap.id, ...d });
      });
      setContacts(fetched);
    } catch (err) {
      console.error("Error fetching CRM contacts for location dashboard:", err);
    } finally {
      setLoadingContacts(false);
    }
  };

  const handleToggleConcluido = async (contactId: string, currentStatus: boolean) => {
    try {
      const contactRef = doc(db, 'crm_contatos', contactId);
      await updateDoc(contactRef, {
         concluido: !currentStatus
      });
      setContacts(prev => prev.map(c => c.id === contactId ? { ...c, concluido: !currentStatus } : c));
    } catch (err) {
      console.error("Error toggling concluido state:", err);
      alert("Erro ao atualizar o status do agendamento.");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'site-content', DOC_ID), {
        categories,
        seoTitle: formData.seoTitle,
        seoDescription: formData.seoDescription,
        seoKeywords: formData.seoKeywords,
        seoImage: formData.seoImage,
        ogTitle: formData.ogTitle,
        ogDescription: formData.ogDescription
      });
      alert('Configurações salvas com sucesso!');
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    const name = prompt('Nome da categoria:');
    if (name) {
      setCategories([...categories, { id: Date.now().toString(), name, items: [] }]);
    }
  };

  const updateCategoryName = (cIndex: number, newName: string) => {
    const updated = [...categories];
    updated[cIndex].name = newName;
    setCategories(updated);
  };

  const removeCategory = (cIndex: number) => {
    if (confirm('Tem certeza que deseja remover esta categoria?')) {
      const updated = [...categories];
      updated.splice(cIndex, 1);
      setCategories(updated);
    }
  };

  const addItem = (cIndex: number) => {
    const updated = [...categories];
    updated[cIndex].items.push({
      id: Date.now().toString(),
      name: 'Novo Item',
      icon: '⭐',
      valor: '',
      duracao: '',
      capacidade: '',
      incluso: [],
      regras: [],
      profissional: '',
      comissao: 0,
      valorNumerico: 0,
      diasDisponiveis: [0, 1, 2, 3, 4, 5, 6],
      horariosDisponiveis: []
    });
    setCategories(updated);
  };

  const updateItem = (cIndex: number, iIndex: number, field: string, value: any) => {
    const updated = [...categories];
    updated[cIndex].items[iIndex][field] = value;
    setCategories(updated);
  };

  const removeItem = (cIndex: number, iIndex: number) => {
    if (confirm('Remover este item?')) {
      const updated = [...categories];
      updated[cIndex].items.splice(iIndex, 1);
      setCategories(updated);
    }
  };

  const updateArrayField = (cIndex: number, iIndex: number, field: 'incluso' | 'regras', arrayContent: string) => {
    const updated = [...categories];
    updated[cIndex].items[iIndex][field] = arrayContent.split('\n').filter(Boolean);
    setCategories(updated);
  };

  // Search/Filter list of categories/items
  const filteredCategories = categories.map(cat => {
    if (!busca) return cat;
    const searchLower = busca.toLowerCase();
    const filteredItems = cat.items.filter((item: any) => 
       (item.name || '').toLowerCase().includes(searchLower) ||
       (item.valor || '').toLowerCase().includes(searchLower)
    );
    return { ...cat, items: filteredItems };
  }).filter(cat => cat.items.length > 0 || !busca);

  // Dynamic lists for dashboard filters
  const professionals = Array.from(new Set(
    categories.flatMap(cat => cat.items.map((it: any) => it.profissional).filter(Boolean))
  ));
  const services = Array.from(new Set(
    categories.flatMap(cat => cat.items.map((it: any) => it.name).filter(Boolean))
  ));

  // Determine contacts relevant to Locações
  const locationServices = categories.flatMap(cat => cat.items.map((it: any) => it.name));
  const locationContacts = contacts.filter((c: any) => locationServices.includes(c.tipoAgendamento));

  // Filtered contacts based on dropdown filters
  const filteredContacts = locationContacts.filter((c: any) => {
    if (selectedProfFilter && c.profissional !== selectedProfFilter) return false;
    if (selectedServiceFilter && c.tipoAgendamento !== selectedServiceFilter) return false;
    return true;
  });

  // Financial calculations
  // Completed ones
  const completedFaturamento = filteredContacts.filter(c => c.concluido).reduce((sum, c) => sum + (Number(c.valorNumerico) || 0), 0);
  const completedRepasse = filteredContacts.filter(c => c.concluido).reduce((sum, c) => {
    const val = Number(c.valorNumerico) || 0;
    const com = Number(c.comissao) || 0;
    return sum + (val * com / 100);
  }, 0);
  const completedRetido = completedFaturamento - completedRepasse;

  // General totals (including pending)
  const totalFaturamento = filteredContacts.reduce((sum, c) => sum + (Number(c.valorNumerico) || 0), 0);
  const totalRepasse = filteredContacts.reduce((sum, c) => {
    const val = Number(c.valorNumerico) || 0;
    const com = Number(c.comissao) || 0;
    return sum + (val * com / 100);
  }, 0);
  const totalRetido = totalFaturamento - totalRepasse;

  if (loading) return <div className="p-8 text-white">Carregando...</div>;

  return (
    <div className="bg-[#0a0a0a] text-white min-h-screen">
      <AdminHeader title="Locações" onBack={onBack} onSave={handleSave} saving={saving} />

      <div className="p-6 md:p-10 space-y-6">
        
        {/* TABS DE SELEÇÃO */}
        <div className="flex border-b border-white/10 gap-2 shrink-0 overflow-x-auto custom-scrollbar pb-2">
          <button 
            onClick={() => setActiveTab('services')}
            className={`px-6 py-3 font-oswald text-sm uppercase tracking-wider border-t border-x transition-colors duration-200 whitespace-nowrap ${activeTab === 'services' ? 'bg-[#111] text-[#d10a0a] border-white/10' : 'bg-transparent text-gray-400 border-transparent hover:text-white'}`}
          >
            Modalidades de Locação
          </button>
          <button 
            onClick={() => setActiveTab('seo' as any)}
            className={`px-6 py-3 font-oswald text-sm uppercase tracking-wider border-t border-x transition-colors duration-200 whitespace-nowrap ${activeTab === 'seo' as any ? 'bg-[#111] text-[#d10a0a] border-white/10' : 'bg-transparent text-gray-400 border-transparent hover:text-white'}`}
          >
            SEO
          </button>
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`px-6 py-3 font-oswald text-sm uppercase tracking-wider border-t border-x transition-colors duration-200 whitespace-nowrap ${activeTab === 'dashboard' ? 'bg-[#111] text-[#d10a0a] border-white/10' : 'bg-transparent text-gray-400 border-transparent hover:text-white'}`}
          >
            Dashboard de Repasse
          </button>
        </div>

        {activeTab === 'seo' as any && (
         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
                  <input type="text" value={formData.seoTitle || ''} onChange={e => setFormData({...formData, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Locações e Quartos | Upgrade Club" />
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
         </section>
        )}

        {activeTab === 'services' ? (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#111] p-4 border border-white/5 rounded">
               <div className="w-full md:w-80 relative">
                  <input 
                     type="text" 
                     placeholder="Buscar locações..." 
                     value={busca} 
                     onChange={(e) => setBusca(e.target.value)}
                     className="w-full bg-black border border-white/10 p-3 pl-10 rounded outline-none text-white focus:border-[#d10a0a] font-barlow text-sm"
                  />
                  <MagnifyingGlass size={20} className="absolute left-3 top-3.5 text-gray-400" />
               </div>
               <button onClick={addCategory} className="flex items-center gap-2 text-white bg-[#d10a0a] hover:bg-[#b00808] px-4 py-2 font-oswald text-xs uppercase tracking-widest transition-colors border border-transparent shadow-[0_0_15px_rgba(209,10,10,0.3)]">
                 <Plus weight="bold" /> Nova Categoria
               </button>
            </div>

            <div className="space-y-12">
              {filteredCategories.map((cat, cIndex) => (
                <div key={cat.id} className="border border-[#d10a0a]/30 bg-black/50 p-6 relative rounded">
                  <div className="flex items-center gap-4 mb-6">
                    <input 
                      type="text"
                      className="bg-transparent border-b border-white/20 text-2xl font-oswald uppercase text-white outline-none focus:border-[#d10a0a] px-1 py-1 w-full max-w-md font-bold"
                      value={cat.name}
                      onChange={(e) => updateCategoryName(cIndex, e.target.value)}
                    />
                    <button onClick={() => removeCategory(cIndex)} className="text-red-500 hover:text-red-400 p-2 bg-[#222] border border-white/5 rounded" title="Remover Categoria">
                      <Trash size={20} />
                    </button>
                  </div>

                  <div className="space-y-8">
                    {cat.items.map((item: any, iIndex: number) => (
                      <div key={item.id} className="bg-[#111] border border-white/10 p-5 pl-4 ml-4 relative rounded">
                         <button onClick={() => removeItem(cIndex, iIndex)} className="absolute top-4 right-4 text-gray-500 hover:text-red-500 transition-colors">
                            <Trash size={18} />
                         </button>

                         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-4">
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Nome da Modalidade</label>
                              <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" value={item.name} onChange={(e) => updateItem(cIndex, iIndex, 'name', e.target.value)} />
                           </div>
                           <div className="flex flex-col gap-2">
                              <EmojiSelector 
                                label="Ícone / Emoji" 
                                value={item.icon || '⭐'} 
                                onChange={(val) => updateItem(cIndex, iIndex, 'icon', val)}
                              />
                           </div>
                         </div>

                         <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Valor (Texto comercial)</label>
                              <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" placeholder="Ex: R$ 100,00/Pessoa" value={item.valor} onChange={(e) => updateItem(cIndex, iIndex, 'valor', e.target.value)} />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Duração</label>
                              <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" placeholder="Ex: 2 horas" value={item.duracao} onChange={(e) => updateItem(cIndex, iIndex, 'duracao', e.target.value)} />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Capacidade</label>
                              <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" placeholder="Ex: Até 6 pessoas" value={item.capacidade} onChange={(e) => updateItem(cIndex, iIndex, 'capacidade', e.target.value)} />
                           </div>
                         </div>

                         {/* ADVANCED REPASSE, DISPONIBILIDADE E REGRAS */}
                         <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4 border-t border-white/5 pt-4">
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Profissional / Organizador</label>
                              <input 
                                 type="text" 
                                 placeholder="Ex: Clara, Rick, Club" 
                                 className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" 
                                 value={item.profissional || ''} 
                                 onChange={(e) => updateItem(cIndex, iIndex, 'profissional', e.target.value)} 
                              />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Comissão de Repasse (%)</label>
                              <input 
                                 type="number" 
                                 min="0" 
                                 max="100" 
                                 className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" 
                                 value={item.comissao ?? 0} 
                                 onChange={(e) => updateItem(cIndex, iIndex, 'comissao', Number(e.target.value))} 
                              />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Valor Numérico (R$) para Repasses</label>
                              <input 
                                 type="number" 
                                 step="0.01" 
                                 className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" 
                                 placeholder="Ex: 900.00" 
                                 value={item.valorNumerico ?? 0} 
                                 onChange={(e) => updateItem(cIndex, iIndex, 'valorNumerico', Number(e.target.value))} 
                              />
                           </div>
                         </div>

                         {/* DIAS DISPONÍVEIS */}
                         <div className="flex flex-col gap-2 mb-4 border-t border-white/5 pt-4">
                            <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Dias de Disponibilidade</label>
                            <div className="flex flex-wrap gap-2">
                               {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"].map((dayName, dIdx) => {
                                  const currentDays = item.diasDisponiveis || [0, 1, 2, 3, 4, 5, 6];
                                  const isChecked = currentDays.includes(dIdx);
                                  return (
                                     <label key={dIdx} className={`flex items-center gap-1 px-2.5 py-1.5 border cursor-pointer select-none font-oswald text-[10px] uppercase tracking-wider transition-colors rounded ${isChecked ? 'bg-[#d10a0a]/20 text-[#d10a0a] border-[#d10a0a]' : 'bg-black text-gray-500 border-white/10 hover:text-white'}`}>
                                        <input 
                                           type="checkbox" 
                                           className="hidden" 
                                           checked={isChecked} 
                                           onChange={() => {
                                              const nextDays = isChecked 
                                                 ? currentDays.filter((d: number) => d !== dIdx)
                                                 : [...currentDays, dIdx];
                                              updateItem(cIndex, iIndex, 'diasDisponiveis', nextDays);
                                           }} 
                                        />
                                        {dayName}
                                     </label>
                                  );
                               })}
                            </div>
                         </div>

                         {/* HORÁRIOS DISPONÍVEIS */}
                         <div className="flex flex-col gap-2 mb-4">
                            <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Horários de Atendimento (Ex: 14:00, 16:00, 18:00)</label>
                            <input 
                               type="text" 
                               placeholder="Ex: 13:00, 15:00, 17:00, 19:00" 
                               className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none w-full" 
                               value={(item.horariosDisponiveis || []).join(', ')} 
                               onChange={(e) => {
                                  const arr = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                                  updateItem(cIndex, iIndex, 'horariosDisponiveis', arr);
                               }} 
                            />
                         </div>

                         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-white/5">
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Incluso (Um por linha)</label>
                              <textarea className="bg-black border border-white/20 p-2 text-white font-barlow h-32 focus:border-[#d10a0a] outline-none rounded" value={(item.incluso || []).join('\n')} onChange={(e) => updateArrayField(cIndex, iIndex, 'incluso', e.target.value)} />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Regras Gerais (Uma por linha)</label>
                              <textarea className="bg-black border border-white/20 p-2 text-white font-barlow h-32 focus:border-[#d10a0a] outline-none rounded" value={(item.regras || []).join('\n')} onChange={(e) => updateArrayField(cIndex, iIndex, 'regras', e.target.value)} />
                           </div>
                         </div>
                      </div>
                    ))}

                    <button onClick={() => addItem(cIndex)} className="flex items-center gap-2 text-[#d10a0a] hover:text-white border border-[#d10a0a]/50 hover:bg-[#d10a0a]/20 px-4 py-2 font-barlow text-sm transition-colors ml-4 font-bold rounded">
                      <Plus weight="bold" /> Adicionar Modalidade
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            
            {/* CARDS FINANCEIROS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <div className="bg-[#111] p-6 border border-white/5 shadow-md flex flex-col gap-1 rounded">
                  <span className="text-xs uppercase tracking-widest text-gray-400 font-oswald">Faturamento Total Realizado</span>
                  <div className="text-3xl font-alfa font-bold text-white">R$ {completedFaturamento.toFixed(2)}</div>
                  <span className="text-xs text-gray-500 mt-2">Previsto (incl. pendentes): R$ {totalFaturamento.toFixed(2)}</span>
               </div>
               <div className="bg-[#111] p-6 border border-white/5 shadow-md flex flex-col gap-1 rounded">
                  <span className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Total Repasse Parceiros</span>
                  <div className="text-3xl font-alfa font-bold text-[#d10a0a]">R$ {completedRepasse.toFixed(2)}</div>
                  <span className="text-xs text-gray-500 mt-2">Previsto (incl. pendentes): R$ {totalRepasse.toFixed(2)}</span>
               </div>
               <div className="bg-[#111] p-6 border border-white/5 shadow-md flex flex-col gap-1 rounded">
                  <span className="text-xs uppercase tracking-widest text-green-400 font-oswald">Lucro Líquido do Clube</span>
                  <div className="text-3xl font-alfa font-bold text-green-400">R$ {completedRetido.toFixed(2)}</div>
                  <span className="text-xs text-gray-500 mt-2">Previsto (incl. pendentes): R$ {totalRetido.toFixed(2)}</span>
               </div>
            </div>

            {/* FILTROS DINÂMICOS */}
            <div className="bg-[#111] p-4 border border-white/5 flex flex-wrap gap-4 items-center justify-between rounded">
               <div className="flex flex-wrap gap-4 items-center">
                  <div className="flex flex-col gap-1">
                     <span className="text-xs uppercase text-gray-400 font-oswald">Filtrar Parceiro / Produtor</span>
                     <select 
                        className="bg-black border border-white/10 p-2 text-white font-barlow text-sm rounded outline-none focus:border-[#d10a0a]"
                        value={selectedProfFilter}
                        onChange={(e) => setSelectedProfFilter(e.target.value)}
                     >
                        <option value="">Todos os Parceiros</option>
                        {professionals.map(p => <option key={p} value={p}>{p}</option>)}
                     </select>
                  </div>
                  <div className="flex flex-col gap-1">
                     <span className="text-xs uppercase text-gray-400 font-oswald">Filtrar Modalidade</span>
                     <select 
                        className="bg-black border border-white/10 p-2 text-white font-barlow text-sm rounded outline-none focus:border-[#d10a0a]"
                        value={selectedServiceFilter}
                        onChange={(e) => setSelectedServiceFilter(e.target.value)}
                     >
                        <option value="">Todas as Modalidades</option>
                        {services.map(s => <option key={s} value={s}>{s}</option>)}
                     </select>
                  </div>
               </div>
               <button 
                  onClick={() => { setSelectedProfFilter(''); setSelectedServiceFilter(''); }}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald text-xs uppercase tracking-widest transition-colors rounded"
               >
                  Limpar Filtros
               </button>
            </div>

            {/* TABELA DE ATENDIMENTOS */}
            <div className="bg-[#111] border border-white/5 overflow-hidden shadow-md rounded">
               <div className="p-4 border-b border-white/10 bg-black/40">
                  <h4 className="font-oswald text-lg uppercase text-white">Tabela de Repasse (Locações e Eventos)</h4>
               </div>

               {loadingContacts ? (
                  <div className="p-12 text-center text-[#d10a0a] font-oswald uppercase tracking-widest">Carregando dados...</div>
               ) : filteredContacts.length === 0 ? (
                  <div className="p-12 text-center text-gray-500">Nenhum evento de locação registrado com esses filtros.</div>
               ) : (
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-sm font-barlow border-collapse">
                        <thead>
                           <tr className="border-b border-white/10 bg-black/60 text-gray-400 uppercase font-oswald text-xs tracking-wider">
                              <th className="p-4">Organizador / Cliente</th>
                              <th className="p-4">Serviço / Festa</th>
                              <th className="p-4">Data/Hora</th>
                              <th className="p-4">Parceiro Atribuído</th>
                              <th className="p-4">Valor</th>
                              <th className="p-4">Comissão (%)</th>
                              <th className="p-4">Repasse</th>
                              <th className="p-4">Lucro Clube</th>
                              <th className="p-4 text-center">Status</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                           {filteredContacts.map((c: any) => {
                              const vNum = Number(c.valorNumerico) || 0;
                              const comPct = Number(c.comissao) || 0;
                              const rep = vNum * comPct / 100;
                              const ret = vNum - rep;

                              return (
                                 <tr key={c.id} className={`hover:bg-white/5 transition-colors ${c.concluido ? 'bg-green-500/5' : ''}`}>
                                    <td className="p-4">
                                       <div className="font-semibold text-white">{c.nome} {c.sobrenome}</div>
                                       <div className="text-xs text-gray-500">{c.whatsapp}</div>
                                    </td>
                                    <td className="p-4 text-white font-medium">{c.tipoAgendamento}</td>
                                    <td className="p-4">
                                       <div className="text-white">{c.dataAgendamento}</div>
                                       <div className="text-xs text-gray-400">{c.horaAgendamento}</div>
                                    </td>
                                    <td className="p-4 text-[#d10a0a] font-medium">{c.profissional || <span className="text-gray-600 font-normal">Clube</span>}</td>
                                    <td className="p-4 text-white font-mono">R$ {vNum.toFixed(2)}</td>
                                    <td className="p-4 font-mono">{comPct}%</td>
                                    <td className="p-4 text-[#d10a0a] font-mono font-medium">R$ {rep.toFixed(2)}</td>
                                    <td className="p-4 text-green-400 font-mono font-medium">R$ {ret.toFixed(2)}</td>
                                    <td className="p-4">
                                       <div className="flex items-center justify-center">
                                          <button 
                                             onClick={() => handleToggleConcluido(c.id, !!c.concluido)}
                                             className={`px-3 py-1 font-oswald text-xs uppercase tracking-widest border transition-all ${c.concluido ? 'bg-green-500/20 text-green-400 border-green-500 hover:bg-green-500/30' : 'bg-red-500/10 text-red-400 border-red-500/40 hover:bg-red-500/20'}`}
                                          >
                                             {c.concluido ? 'Concluído' : 'Pendente'}
                                          </button>
                                       </div>
                                    </td>
                                 </tr>
                              );
                           })}
                        </tbody>
                     </table>
                  </div>
               )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
