import React, { useState, useRef } from 'react';
import { PDVProdutosConsolidado } from '../../pages/pdv/tabs/PDVProdutosConsolidado';
import { Tabs } from '../ui/Tabs';
import { AdminHeader } from './ui/AdminHeader';
import { MagnifyingGlass, Plus, DownloadSimple, UploadSimple, FloppyDisk, Funnel } from '@phosphor-icons/react';

export function AdminBarConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'todos' | 'cardapio' | 'combos' | 'toys'>('todos');
  const [busca, setBusca] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'ativos' | 'inativos'>('todos');
  const [counts, setCounts] = useState<{ total: number; active: number; inactive: number }>({ total: 0, active: 0, inactive: 0 });
  const [categorias, setCategorias] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showTagDropdown, setShowTagDropdown] = useState(false);

  const consolidadoRef = useRef<any>(null);

  const handleStateChange = (state: { 
    saving: boolean; 
    isSaved: boolean; 
    categoriasMenu: string[];
    totalCount?: number;
    activeCount?: number;
    inactiveCount?: number;
  }) => {
    setSaving(state.saving);
    setIsSaved(state.isSaved);
    setCategorias(state.categoriasMenu || []);
    if (state.totalCount !== undefined) {
      setCounts({
        total: state.totalCount,
        active: state.activeCount || 0,
        inactive: state.inactiveCount || 0
      });
    }
  };

  return (
    <div className="flex flex-col h-full w-full">
      <AdminHeader title="Produtos Bar" onBack={onBack} />

      {/* ACTIONS BAR */}
      <div className="flex flex-col gap-4 mb-6 shrink-0 bg-white/5 p-4 rounded border border-white/10">
         <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* SEARCH BAR (Buscar) */}
            <div className="w-full lg:w-80 relative">
               <input 
                  type="text" 
                  placeholder="Buscar por código, nome, categoria..." 
                  value={busca} 
                  onChange={(e) => setBusca(e.target.value)}
                  className="w-full bg-[#111] border border-white/10 p-3 p-l-10 p-y-2 rounded outline-none text-white focus:border-[#d10a0a] font-barlow text-sm pl-10"
               />
               <MagnifyingGlass size={20} className="absolute left-3 top-3.5 text-gray-400" />
            </div>

            {/* ACTION BUTTONS (Novo Item | Importar | Exportar | Filtrar Tag | Salvar Alterações) */}
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
               <button 
                  onClick={() => consolidadoRef.current?.handleAddField()} 
                  className="flex items-center gap-2 bg-black text-[#d10a0a] hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] border border-[#d10a0a] px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold"
               >
                  <Plus size={16} /> Novo Item
               </button>

               <button 
                  onClick={() => consolidadoRef.current?.triggerFileInput()} 
                  className="flex items-center gap-2 bg-[#111] text-gray-400 border border-white/10 hover:text-white hover:border-white px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer"
               >
                  <UploadSimple size={16} /> Importar CSV
               </button>

               <button 
                  onClick={() => consolidadoRef.current?.exportCSV()} 
                  className="flex items-center gap-2 bg-[#111] text-gray-400 border border-white/10 hover:text-white hover:border-white px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer"
               >
                  <DownloadSimple size={16} /> Exportar CSV
               </button>

               {/* TAGS FILTER DROPDOWN */}
               <div className="relative">
                  <button
                     onClick={() => setShowTagDropdown(!showTagDropdown)}
                     className={`flex items-center gap-2 border px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer ${filterTag ? 'bg-[#d10a0a]/20 text-[#d10a0a] border-[#d10a0a]' : 'bg-[#111] text-gray-400 border-white/10 hover:text-white hover:border-white'}`}
                  >
                     <Funnel size={16} /> {filterTag || 'Filtrar Tag'}
                  </button>
                  
                  {showTagDropdown && (
                     <div className="absolute top-full right-0 mt-2 w-[220px] bg-[#111] border border-white/10 rounded shadow-xl z-50 p-4">
                        <div className="flex justify-between items-center mb-4">
                           <span className="font-oswald text-white uppercase tracking-widest text-xs">Filtrar por Categoria</span>
                           <button onClick={() => setShowTagDropdown(false)} className="text-gray-400 hover:text-white"><i className="ph ph-x"></i></button>
                        </div>

                        <div className="space-y-1 max-h-[250px] overflow-y-auto pr-1 custom-scrollbar">
                           <button 
                              onClick={() => { setFilterTag(''); setShowTagDropdown(false); }}
                              className={`w-full text-left px-3 py-1.5 text-xs font-oswald tracking-widest uppercase rounded transition-colors ${!filterTag ? 'bg-[#d10a0a]/20 text-[#d10a0a]' : 'text-gray-300 hover:bg-white/5'}`}
                           >
                              Todas
                           </button>
                           {categorias.map(tag => (
                              <button 
                                 key={tag}
                                 onClick={() => { setFilterTag(tag); setShowTagDropdown(false); }}
                                 className={`w-full text-left px-3 py-1.5 text-xs font-oswald tracking-widest uppercase rounded transition-colors ${filterTag === tag ? 'bg-[#d10a0a]/20 text-[#d10a0a]' : 'text-gray-300 hover:bg-white/5'}`}
                              >
                                 {tag}
                              </button>
                           ))}
                        </div>
                     </div>
                  )}
               </div>

               {/* SALVAR */}
               <button 
                  onClick={() => consolidadoRef.current?.saveAll()} 
                  disabled={saving} 
                  className={`flex items-center gap-2 px-6 py-2 font-oswald font-bold tracking-widest uppercase text-xs transition-colors shadow-lg cursor-pointer ${isSaved ? 'text-white bg-green-600' : 'text-white bg-[#d10a0a] hover:bg-[#b00808]'} disabled:opacity-50`}
               >
                  <FloppyDisk size={16} /> {saving ? 'Salvando...' : isSaved ? 'Salvo!' : 'Salvar Alterações'}
               </button>
            </div>
         </div>

         {/* FILTRO DE STATUS (TODOS / ATIVOS / INATIVOS) */}
         <div className="flex items-center gap-2 pt-3 border-t border-white/5 flex-wrap">
            <span className="text-xs font-oswald text-gray-400 uppercase tracking-wider mr-2">Filtrar por Status:</span>
            <button
               type="button"
               onClick={() => setStatusFilter('todos')}
               className={`px-3 py-1 rounded text-xs font-oswald uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                  statusFilter === 'todos' 
                     ? 'bg-white text-black font-bold shadow' 
                     : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
               }`}
            >
               Todos <span className="text-[10px] opacity-75 font-mono">({counts.total})</span>
            </button>
            <button
               type="button"
               onClick={() => setStatusFilter('ativos')}
               className={`px-3 py-1 rounded text-xs font-oswald uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                  statusFilter === 'ativos' 
                     ? 'bg-emerald-500 text-black font-bold shadow-[0_0_10px_rgba(16,185,129,0.4)]' 
                     : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
               }`}
            >
               <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
               Ativos <span className="text-[10px] opacity-75 font-mono">({counts.active})</span>
            </button>
            <button
               type="button"
               onClick={() => setStatusFilter('inativos')}
               className={`px-3 py-1 rounded text-xs font-oswald uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                  statusFilter === 'inativos' 
                     ? 'bg-zinc-300 text-black font-bold shadow' 
                     : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
               }`}
            >
               <span className="w-2 h-2 rounded-full bg-zinc-500" />
               Inativos <span className="text-[10px] opacity-75 font-mono">({counts.inactive})</span>
            </button>
         </div>
      </div>

      <div className="mb-6 shrink-0 custom-scrollbar pb-2">
         <Tabs 
            activeTab={activeTab} 
            onChange={(val) => {
               setActiveTab(val as any);
            }} 
            tabs={[
               { id: 'todos', label: 'TODOS' },
               { id: 'cardapio', label: 'CARDÁPIO' },
               { id: 'combos', label: 'COMBOS E AUTORAIS' },
               { id: 'toys', label: 'TOYS E VESTUÁRIO' }
            ]}
         />
      </div>
      
      <div className="-mx-2 md:mx-0 overflow-x-auto flex-grow bg-black/40 border border-white/5 rounded-xl p-2 md:p-4 custom-scrollbar min-h-0">
         <PDVProdutosConsolidado 
            ref={consolidadoRef}
            readOnlyAddDelete={false} 
            fixedGroup={activeTab === 'todos' ? null : activeTab === 'cardapio' ? '/cardápio' : activeTab === 'combos' ? '/combos' : '/toys'} 
            onBack={() => {}} 
            hideHeader={true}
            hideActionsInternal={true}
            externalBusca={busca}
            externalFilterTag={filterTag}
            externalStatusFilter={statusFilter}
            onStateChange={handleStateChange}
            useSidePanelEdit={true}
         />
      </div>
    </div>
  );
}
