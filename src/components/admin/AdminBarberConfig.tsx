import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc, collection, query, getDocs, updateDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Plus, Trash, FloppyDisk, Scissors, Star, CheckCircle, MagnifyingGlass, Funnel } from '@phosphor-icons/react';
import { AdminHeader } from './ui/AdminHeader';
import { ImageInput } from './ImageInput';

const DEFAULT_CATEGORIES = [
  {
    id: 'barbearia-clube',
    name: 'Barbearia do Clube',
    items: [
      {
        id: 'corte-cabelo',
        name: 'Corte de Cabelo',
        icon: 'Scissors',
        valor: 'R$ 60,00',
        duracao: '40 minutos',
        capacidade: 'Atendimento Individual',
        incluso: [
          'Lavagem completa com shampoo especial',
          'Styling profissional no final',
          'Uma cerveja ou drink especial cortesia durante o corte'
        ],
        regras: [
          'Agendamento através do site com antecedência mínima de 1 hora.',
          'Sujeito a confirmação do profissional responsável.'
        ]
      },
      {
        id: 'barba-completa',
        name: 'Barba Completa',
        icon: 'Star',
        valor: 'R$ 40,00',
        duracao: '30 minutos',
        capacidade: 'Atendimento Individual',
        incluso: [
          'Procedimento clássico com toalha quente e espuma de barbear premium',
          'Aplicação de óleo pós-barba hidratante',
          'Uma cerveja ou drink especial cortesia em nosso bar'
        ],
        regras: [
          'Sujeito a confirmação imediata ou disponibilidade do profissional.'
        ]
      }
    ]
  }
];

const DOC_ID = 'barber';

export function AdminBarberConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [active, setActive] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'services' | 'dashboard'>('services');

  const [config, setConfig] = useState<any>({
    seoTitle: '',
    seoDescription: '',
    seoKeywords: '',
    seoImage: '',
    ogTitle: '',
    ogDescription: '',
    seoNoindex: false
  });

  // CRM Contacts for Barber Dashboard
  const [contacts, setContacts] = useState<any[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [selectedProfFilter, setSelectedProfFilter] = useState('');
  const [selectedServiceFilter, setSelectedServiceFilter] = useState('');

  // Search & Filter state
  const [busca, setBusca] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [showTagDropdown, setShowTagDropdown] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const docRef = doc(db, 'site-content', DOC_ID);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCategories(data.categories?.length > 0 ? data.categories : DEFAULT_CATEGORIES);
          setActive(data.active ?? false);
          setConfig({
            seoTitle: data.seoTitle || '',
            seoDescription: data.seoDescription || '',
            seoKeywords: data.seoKeywords || '',
            seoImage: data.seoImage || '',
            ogTitle: data.ogTitle || '',
            ogDescription: data.ogDescription || '',
            seoNoindex: data.seoNoindex || false
          });
        } else {
          setCategories(DEFAULT_CATEGORIES);
          setActive(false);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Fetch CRM contacts for the dashboard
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
      console.error("Error fetching CRM contacts for barber dashboard:", err);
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
      alert("Erro ao atualizar o status do atendimento.");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'site-content', DOC_ID), {
        categories,
        ...config
      }, { merge: true });
      alert('Configurações de Barbearia salvas com sucesso!');
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const addCategory = () => {
    const name = prompt('Nome da categoria da barbearia:');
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
    if (confirm('Tem certeza que deseja remover esta categoria de barbearia?')) {
      const updated = [...categories];
      updated.splice(cIndex, 1);
      setCategories(updated);
    }
  };

  const addItem = (cIndex: number) => {
    const updated = [...categories];
    updated[cIndex].items.push({
      id: Date.now().toString(),
      name: 'Novo Serviço',
      icon: 'Scissors',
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
    if (confirm('Remover esta modalidade de serviço?')) {
      const updated = [...categories];
      updated[cIndex].items.splice(iIndex, 1);
      setCategories(updated);
    }
  };

  const [editingItem, setEditingItem] = useState<{ cIndex: number; iIndex: number; data: any } | null>(null);

  const duplicateItem = (cIndex: number, iIndex: number, item: any) => {
    const duplicated = JSON.parse(JSON.stringify(item));
    duplicated.id = `item-${Date.now()}`;
    duplicated.name = `${duplicated.name} (Cópia)`;
    const updated = [...categories];
    updated[cIndex].items.splice(iIndex + 1, 0, duplicated);
    setCategories(updated);
  };

  const handleSaveItemEdit = () => {
    if (!editingItem) return;
    const { cIndex, iIndex, data } = editingItem;
    const updated = [...categories];
    if (iIndex >= 0) {
      updated[cIndex].items[iIndex] = data;
    } else {
      updated[cIndex].items.push(data);
    }
    setCategories(updated);
    setEditingItem(null);
  };

  const addItemToEdit = (cIndex: number) => {
    const newItem = {
      id: `item-${Date.now()}`,
      name: 'Novo Serviço',
      icon: 'Scissors',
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
    };
    setEditingItem({ cIndex, iIndex: -1, data: newItem });
  };

  const updateArrayField = (cIndex: number, iIndex: number, field: 'incluso' | 'regras', arrayContent: string) => {
    const updated = [...categories];
    updated[cIndex].items[iIndex][field] = arrayContent.split('\n').filter(Boolean);
    setCategories(updated);
  };

  // Search/Filter computation
  const filteredCategories = categories.filter(cat => {
    if (filterCategory && cat.id !== filterCategory) return false;
    return true;
  }).map(cat => {
    if (!busca) return cat;
    const searchLower = busca.toLowerCase();
    const filteredItems = cat.items.filter((item: any) => 
       (item.name || '').toLowerCase().includes(searchLower) ||
       (item.valor || '').toLowerCase().includes(searchLower) ||
       (item.incluso || []).some((inc: string) => inc.toLowerCase().includes(searchLower))
    );
    return { ...cat, items: filteredItems };
  }).filter(cat => cat.items.length > 0 || !busca);

  // Dynamic filter lists for Dashboard
  const professionals = Array.from(new Set(
    categories.flatMap(cat => cat.items.map((it: any) => it.profissional).filter(Boolean))
  ));
  const services = Array.from(new Set(
    categories.flatMap(cat => cat.items.map((it: any) => it.name).filter(Boolean))
  ));

  // Determine contacts relevant to Barbearia
  const barberServices = categories.flatMap(cat => cat.items.map((it: any) => it.name));
  const barberContacts = contacts.filter((c: any) => barberServices.includes(c.tipoAgendamento));

  // Filtered contacts based on dropdown filters
  const filteredContacts = barberContacts.filter((c: any) => {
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

  const activeCategoryName = categories.find(c => c.id === filterCategory)?.name;

  return (
    <div className="bg-[#050505] min-h-screen relative">
      <AdminHeader title="Configuração de Barbearia" onBack={onBack} onSave={handleSave} saving={saving} />

      <div className="p-6 md:p-10 space-y-6">
      
      {activeTab === 'services' && (
      <div className="bg-[#0A0A0A] border border-white/10 p-6 space-y-6 mb-6">
         <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social (Barbearia)</h3>
         <div className="space-y-4">
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
               <input type="text" value={config.seoTitle || ''} onChange={e => setConfig({...config, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Barbearia | RG Bar Club" />
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
               <textarea value={config.seoDescription || ''} onChange={e => setConfig({...config, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
            </div>
            <div>
               <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
               <input type="text" value={config.seoKeywords || ''} onChange={e => setConfig({...config, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={config.seoNoindex || false} onChange={e => setConfig({...config, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#d10a0a] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
            </div>
            <div className="pt-4 border-t border-white/10">
               <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
               <div className="space-y-4">
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                     <input type="text" value={config.ogTitle || ''} onChange={e => setConfig({...config, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                  </div>
                  <div>
                     <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                     <textarea value={config.ogDescription || ''} onChange={e => setConfig({...config, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                  </div>
                  <div>
                     <ImageInput value={config.seoImage || ''} onChange={(url: string) => setConfig({...config, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                  </div>
               </div>
            </div>
         </div>
      </div>
      )}

        {/* TABS DE SELEÇÃO */}
        <div className="flex border-b border-white/10 gap-2 shrink-0">
          <button 
            onClick={() => setActiveTab('services')}
            className={`px-6 py-3 font-oswald text-sm uppercase tracking-wider border-t border-x transition-colors duration-200 ${activeTab === 'services' ? 'bg-[#111] text-[#d10a0a] border-white/10' : 'bg-transparent text-gray-400 border-transparent hover:text-white'}`}
          >
            Serviços & Modalidades
          </button>
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`px-6 py-3 font-oswald text-sm uppercase tracking-wider border-t border-x transition-colors duration-200 ${activeTab === 'dashboard' ? 'bg-[#111] text-[#d10a0a] border-white/10' : 'bg-transparent text-gray-400 border-transparent hover:text-white'}`}
          >
            Dashboard de Repasse
          </button>
        </div>

        {activeTab === 'services' ? (
          <div className="space-y-6">
             {/* ACTIONS HEADER BAR */}
             <div className="flex flex-col gap-4 bg-white/5 p-4 rounded border border-white/10 shrink-0">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                   {/* SEARCH BAR (Buscar) */}
                   <div className="w-full lg:w-80 relative">
                      <input 
                         type="text" 
                         placeholder="Buscar serviços, preços..." 
                         value={busca} 
                         onChange={(e) => setBusca(e.target.value)}
                         className="w-full bg-[#111] border border-white/10 p-3 pl-10 rounded outline-none text-white focus:border-[#d10a0a] font-barlow text-sm"
                      />
                      <MagnifyingGlass size={20} className="absolute left-3 top-3.5 text-gray-400" />
                   </div>

                   {/* REPOSITIONED ACTIONS: Adicionar | Filtrar Tag | Salvar */}
                   <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <button onClick={addCategory} className="flex items-center gap-2 bg-black text-[#d10a0a] border border-[#d10a0a] hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold">
                         <Plus size={16} /> Nova Categoria
                      </button>

                      <div className="relative">
                         <button
                            onClick={() => setShowTagDropdown(!showTagDropdown)}
                            className={`flex items-center gap-2 border px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold ${filterCategory ? 'bg-[#d10a0a]/20 text-[#d10a0a] border-[#d10a0a]' : 'bg-[#111] text-gray-400 border-white/10 hover:text-white hover:border-white'}`}
                         >
                            <Funnel size={16} /> {activeCategoryName || 'Filtrar Categoria'}
                         </button>
                         
                         {showTagDropdown && (
                            <div className="absolute top-full right-0 mt-2 w-[220px] bg-[#111] border border-white/10 rounded shadow-xl z-50 p-4">
                               <div className="flex justify-between items-center mb-4">
                                  <span className="font-oswald text-white uppercase tracking-widest text-xs">Categorias</span>
                                  <button onClick={() => setShowTagDropdown(false)} className="text-gray-400 hover:text-white"><i className="ph ph-x"></i></button>
                               </div>

                               <div className="space-y-1 max-h-[250px] overflow-y-auto pr-1 custom-scrollbar">
                                  <button 
                                     onClick={() => { setFilterCategory(''); setShowTagDropdown(false); }}
                                     className={`w-full text-left px-3 py-1.5 text-xs font-oswald tracking-widest uppercase rounded transition-colors ${!filterCategory ? 'bg-[#d10a0a]/20 text-[#d10a0a]' : 'text-gray-300 hover:bg-white/5'}`}
                                  >
                                     Todas
                                  </button>
                                  {categories.map(cat => (
                                     <button 
                                        key={cat.id}
                                        onClick={() => { setFilterCategory(cat.id); setShowTagDropdown(false); }}
                                        className={`w-full text-left px-3 py-1.5 text-xs font-oswald tracking-widest uppercase rounded transition-colors ${filterCategory === cat.id ? 'bg-[#d10a0a]/20 text-[#d10a0a]' : 'text-gray-300 hover:bg-white/5'}`}
                                     >
                                        {cat.name}
                                     </button>
                                  ))}
                               </div>
                            </div>
                         )}
                      </div>

                      <button 
                         onClick={handleSave} 
                         disabled={saving} 
                         className={`flex items-center gap-2 px-6 py-2 font-oswald font-bold tracking-widest uppercase text-xs transition-colors shadow-lg cursor-pointer ${saving ? 'opacity-50' : 'text-white bg-[#d10a0a] hover:bg-[#b00808]'}`}
                      >
                         <FloppyDisk size={16} /> {saving ? 'Salvando...' : 'Salvar Alterações'}
                      </button>
                   </div>
                </div>
             </div>

             {/* CONTENT LIST */}
             <div className="bg-[#111] p-6 border border-white/5 shadow-md">
               <div className="space-y-12">
                 {filteredCategories.map((cat, cIndex) => {
                   // Must find original index in categories state to update correctly
                   const originalIndex = categories.findIndex(c => c.id === cat.id);
                   return (
                     <div key={cat.id} className="border border-[#d10a0a]/30 bg-black/50 p-6 relative">
                       <div className="flex items-center gap-4 mb-6">
                         <input 
                           type="text"
                           className="bg-transparent border-b border-white/20 text-2xl font-oswald uppercase text-white outline-none focus:border-[#d10a0a] px-1 py-1 w-full max-w-md font-bold"
                           value={cat.name}
                           onChange={(e) => updateCategoryName(originalIndex, e.target.value)}
                         />
                         <button onClick={() => removeCategory(originalIndex)} className="text-red-500 hover:text-red-400 p-2 bg-[#222] border border-white/5" title="Remover Categoria">
                           <Trash size={20} />
                         </button>
                       </div>

                       <div className="space-y-4">
                         {cat.items.map((item: any, iIndex: number) => (
                           <div key={item.id} onClick={() => setEditingItem({ cIndex: originalIndex, iIndex, data: { ...item } })} className="bg-[#0A0A0A] border border-white/10 p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-white/30 transition-colors cursor-pointer ml-4">
                              <div className="flex-1">
                                 <h3 className="font-oswald md:font-alfa font-bold text-xl text-white uppercase">{item.name || 'Sem título'}</h3>
                                 <p className="font-oswald text-gray-500 text-sm tracking-widest uppercase mt-1">
                                    {item.valor && `${item.valor}`} {item.duracao && `| ${item.duracao}`} {item.profissional && `| Profissional: ${item.profissional}`}
                                 </p>
                              </div>
                              <div className="flex items-center gap-3 w-full md:w-auto">
                                 <Button onClick={(e) => { e.stopPropagation(); duplicateItem(originalIndex, iIndex, item); }} variant="outline" className="flex-1 md:flex-none" title="Duplicar">
                                    <i className="ph ph-copy text-lg"></i>
                                 </Button>
                                 <Button onClick={(e) => { e.stopPropagation(); removeItem(originalIndex, iIndex); }} variant="danger" className="flex-1 md:flex-none" title="Excluir">
                                    <i className="ph ph-trash text-lg"></i>
                                 </Button>
                              </div>
                           </div>
                         ))}

                         <button onClick={() => addItemToEdit(originalIndex)} className="flex items-center gap-2 text-[#d10a0a] hover:text-white border border-[#d10a0a]/50 hover:bg-[#d10a0a]/20 px-4 py-2 font-barlow text-sm transition-colors ml-4 mt-4 font-bold">
                           <Plus weight="bold" /> Adicionar Serviço
                         </button>
                       </div>
                     </div>
                   );
                 })}
                 
                 {filteredCategories.length === 0 && (
                    <div className="p-12 text-center text-gray-500 font-barlow">
                       Nenhum serviço ou categoria encontrado com a pesquisa "{busca}".
                    </div>
                 )}
               </div>
             </div>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* CARDS FINANCEIROS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <div className="bg-[#111] p-6 border border-white/5 shadow-md flex flex-col gap-1">
                  <span className="text-xs uppercase tracking-widest text-gray-400 font-oswald">Faturamento Total Realizado</span>
                  <div className="text-3xl font-alfa font-bold text-white">R$ {completedFaturamento.toFixed(2)}</div>
                  <span className="text-xs text-gray-500 mt-2">Previsto (incl. pendentes): R$ {totalFaturamento.toFixed(2)}</span>
               </div>
               <div className="bg-[#111] p-6 border border-white/5 shadow-md flex flex-col gap-1">
                  <span className="text-xs uppercase tracking-widest text-[#d10a0a] font-oswald">Total a Repassar Barbeiros</span>
                  <div className="text-3xl font-alfa font-bold text-[#d10a0a]">R$ {completedRepasse.toFixed(2)}</div>
                  <span className="text-xs text-gray-500 mt-2">Previsto (incl. pendentes): R$ {totalRepasse.toFixed(2)}</span>
               </div>
               <div className="bg-[#111] p-6 border border-white/5 shadow-md flex flex-col gap-1">
                  <span className="text-xs uppercase tracking-widest text-green-400 font-oswald">Lucro Líquido do Clube</span>
                  <div className="text-3xl font-alfa font-bold text-green-400">R$ {completedRetido.toFixed(2)}</div>
                  <span className="text-xs text-gray-500 mt-2">Previsto (incl. pendentes): R$ {totalRetido.toFixed(2)}</span>
               </div>
            </div>

            {/* FILTROS DINÂMICOS */}
            <div className="bg-[#111] p-4 border border-white/5 flex flex-wrap gap-4 items-center justify-between">
               <div className="flex flex-wrap gap-4 items-center">
                  <div className="flex flex-col gap-1">
                     <span className="text-xs uppercase text-gray-400 font-oswald">Filtrar Barbeiro</span>
                     <select 
                        className="bg-black border border-white/10 p-2 text-white font-barlow text-sm rounded outline-none focus:border-[#d10a0a]"
                        value={selectedProfFilter}
                        onChange={(e) => setSelectedProfFilter(e.target.value)}
                     >
                        <option value="">Todos os Barbeiros</option>
                        {professionals.map(p => <option key={p} value={p}>{p}</option>)}
                     </select>
                  </div>
                  <div className="flex flex-col gap-1">
                     <span className="text-xs uppercase text-gray-400 font-oswald">Filtrar Serviço</span>
                     <select 
                        className="bg-black border border-white/10 p-2 text-white font-barlow text-sm rounded outline-none focus:border-[#d10a0a]"
                        value={selectedServiceFilter}
                        onChange={(e) => setSelectedServiceFilter(e.target.value)}
                     >
                        <option value="">Todos os Serviços</option>
                        {services.map(s => <option key={s} value={s}>{s}</option>)}
                     </select>
                  </div>
               </div>
               <button 
                  onClick={() => { setSelectedProfFilter(''); setSelectedServiceFilter(''); }}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald text-xs uppercase tracking-widest transition-colors"
               >
                  Limpar Filtros
               </button>
            </div>

            {/* TABELA DE ATENDIMENTOS */}
            <div className="bg-[#111] border border-white/5 overflow-hidden shadow-md">
               <div className="p-4 border-b border-white/10 bg-black/40">
                  <h4 className="font-oswald text-lg uppercase text-white">Tabela de Repasse (Barbearia - Serviços no Local)</h4>
               </div>

               {loadingContacts ? (
                  <div className="p-12 text-center text-[#d10a0a] font-oswald uppercase tracking-widest">Carregando dados...</div>
               ) : filteredContacts.length === 0 ? (
                  <div className="p-12 text-center text-gray-500">Nenhum atendimento registrado com esses filtros.</div>
               ) : (
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-sm font-barlow border-collapse">
                        <thead>
                           <tr className="border-b border-white/10 bg-black/60 text-gray-400 uppercase font-oswald text-xs tracking-wider">
                              <th className="p-4">Cliente</th>
                              <th className="p-4">Serviço</th>
                              <th className="p-4">Data/Hora</th>
                              <th className="p-4">Barbeiro</th>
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
                                    <td className="p-4 text-[#d10a0a] font-medium">{c.profissional || <span className="text-gray-600 font-normal">Não atribuído</span>}</td>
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

      {editingItem && (
        <div className="fixed inset-0 z-[150] flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-[100%] md:w-[600px] h-full bg-[#0A0A0A] border-l border-white/10 shadow-2xl flex flex-col animate-[slideInRight_0.3s_ease-out]">
            <div className="p-6 border-b border-white/10 flex items-center justify-between sticky top-0 bg-[#0A0A0A] z-10">
               <h2 className="font-oswald text-2xl text-white uppercase">{editingItem.iIndex >= 0 ? "Editar Serviço" : "Novo Serviço"}</h2>
               <div className="flex gap-2">
                  <button 
                     onClick={() => setEditingItem(null)} 
                     className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded transition-colors font-oswald text-sm uppercase tracking-widest animate-fade-in"
                  >
                     Fechar
                  </button>
                  <button 
                     onClick={handleSaveItemEdit} 
                     className="px-3 py-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold rounded transition-colors font-oswald text-sm uppercase tracking-widest shadow-[0_0_15px_rgba(209,10,10,0.3)] animate-fade-in"
                  >
                     Salvar
                  </button>
               </div>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 custom-scrollbar flex flex-col gap-6">
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Nome da Modalidade</label>
                  <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" value={editingItem.data.name} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, name: e.target.value}})} />
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Ícone (Nome Phosphor)</label>
                  <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" placeholder="Ex: Scissors, Star, CheckCircle, Info" value={editingItem.data.icon || 'Scissors'} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, icon: e.target.value}})} />
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Valor (Texto)</label>
                     <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" placeholder="Ex: R$ 60,00" value={editingItem.data.valor} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, valor: e.target.value}})} />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Duração</label>
                     <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" placeholder="Ex: 40 minutos" value={editingItem.data.duracao} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, duracao: e.target.value}})} />
                  </div>
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Capacidade</label>
                  <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" placeholder="Ex: Atendimento Individual" value={editingItem.data.capacidade} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, capacidade: e.target.value}})} />
               </div>

               {/* ADVANCED PROFISSIONAL & COMMISSION CONTROLS */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-white/10 pt-4">
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Profissional Atrelado</label>
                     <input 
                        type="text" 
                        placeholder="Ex: Rick, Clara" 
                        className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" 
                        value={editingItem.data.profissional || ''} 
                        onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, profissional: e.target.value}})} 
                     />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Comissão (%)</label>
                     <input 
                        type="number" 
                        min="0" 
                        max="100" 
                        className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" 
                        value={editingItem.data.comissao ?? 0} 
                        onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, comissao: Number(e.target.value)}})} 
                     />
                  </div>
               </div>

               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Valor Numérico (R$) para Repasses</label>
                  <input 
                     type="number" 
                     step="0.01" 
                     className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" 
                     placeholder="Ex: 60.00" 
                     value={editingItem.data.valorNumerico ?? 0} 
                     onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, valorNumerico: Number(e.target.value)}})} 
                  />
               </div>

               <div className="bg-black/40 border border-white/10 p-4 rounded flex flex-col gap-1">
                  <span className="text-xs uppercase text-gray-400 font-oswald">Previsão Financeira de Repasse</span>
                  <div className="text-sm text-gray-300">
                     Valor do Serviço: <span className="text-white font-bold">R$ {(editingItem.data.valorNumerico || 0).toFixed(2)}</span>
                  </div>
                  <div className="text-sm text-gray-300">
                     Repasse Profissional ({editingItem.data.comissao || 0}%): <span className="text-[#d10a0a] font-bold">R$ {((editingItem.data.valorNumerico || 0) * (editingItem.data.comissao || 0) / 100).toFixed(2)}</span> para {editingItem.data.profissional || 'Atendente'}
                  </div>
                  <div className="text-sm text-gray-300">
                     Clube: <span className="text-green-400 font-bold">R$ {((editingItem.data.valorNumerico || 0) * (100 - (editingItem.data.comissao || 0)) / 100).toFixed(2)}</span>
                  </div>
               </div>

               {/* DIAS DISPONÍVEIS */}
               <div className="flex flex-col gap-2 border-t border-white/10 pt-4">
                  <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald font-bold">Dias Disponíveis</label>
                  <div className="flex flex-wrap gap-2 mt-1">
                     {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"].map((dayName, idx) => {
                        const currentDays = editingItem.data.diasDisponiveis || [0, 1, 2, 3, 4, 5, 6];
                        const isChecked = currentDays.includes(idx);
                        return (
                           <label key={idx} className={`flex items-center gap-1.5 px-3 py-2 border cursor-pointer select-none font-oswald text-xs uppercase tracking-widest transition-colors ${isChecked ? 'bg-[#d10a0a]/20 text-[#d10a0a] border-[#d10a0a]' : 'bg-black text-gray-400 border-white/10 hover:text-white'}`}>
                              <input 
                                 type="checkbox" 
                                 className="hidden" 
                                 checked={isChecked} 
                                 onChange={() => {
                                    const nextDays = isChecked 
                                       ? currentDays.filter((d: number) => d !== idx)
                                       : [...currentDays, idx];
                                    setEditingItem({...editingItem, data: {...editingItem.data, diasDisponiveis: nextDays}});
                                 }} 
                              />
                              {dayName}
                           </label>
                        );
                      })}
                  </div>
               </div>

               {/* HORÁRIOS DISPONÍVEIS */}
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald font-bold">Horários Disponíveis (Separados por vírgula)</label>
                  <input 
                     type="text" 
                     className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" 
                     placeholder="Ex: 13:00, 14:30, 16:00, 17:30, 19:00" 
                     value={(editingItem.data.horariosDisponiveis || []).join(', ')} 
                     onChange={(e) => {
                        const arr = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                        setEditingItem({...editingItem, data: {...editingItem.data, horariosDisponiveis: arr}});
                     }} 
                  />
                  <span className="text-xs text-gray-500">Deixe em branco para usar a grade de horários padrão do clube.</span>
               </div>

               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Incluso (Um por linha)</label>
                  <textarea className="bg-black border border-white/20 p-3 text-white font-barlow h-32 outline-none focus:border-[#d10a0a]" value={(editingItem.data.incluso || []).join('\n')} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, incluso: e.target.value.split('\n')}})} />
               </div>
               <div className="flex flex-col gap-2">
                  <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Regras Gerais (Uma por linha)</label>
                  <textarea className="bg-black border border-white/20 p-3 text-white font-barlow h-32 outline-none focus:border-[#d10a0a]" value={(editingItem.data.regras || []).join('\n')} onChange={(e) => setEditingItem({...editingItem, data: {...editingItem.data, regras: e.target.value.split('\n')}})} />
               </div>
            </div>
            
            <div className="p-6 border-t border-white/10 bg-[#0A0A0A] flex gap-4 sticky bottom-0 z-10">
                <button 
                  type="button" 
                  onClick={() => setEditingItem(null)} 
                  className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm"
                >
                   Fechar
                </button>
                <button 
                   type="button" 
                   onClick={handleSaveItemEdit} 
                   className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold font-oswald uppercase py-3 rounded transition-colors text-sm shadow-[0_0_15px_rgba(209,10,10,0.3)]"
                >
                   Salvar
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
