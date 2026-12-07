import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash, CheckCircle, FloppyDisk, Pencil, Copy, Tag, Percent } from '@phosphor-icons/react';
import { doc, getDoc, setDoc, getDocs, query, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Table, Thead, Tbody, Tr, Th, Td } from '../ui/Table';
import { Button } from '../ui/Button';
import { AdminHeader } from './ui/AdminHeader';

export function AdminTributacaoConfig({ onBack }: { onBack: () => void }) {
  const [tributacao, setTributacao] = useState<Record<string, any>>({});
  const [categoriasMenu, setCategoriasMenu] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  const [editingCat, setEditingCat] = useState<string | null>(null);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const docRefCheck = await getDoc(doc(db, 'system_settings', 'pdv'));
      let dbCats: string[] = [];
      let dbTrib: any = {};
      if (docRefCheck.exists()) {
        dbCats = docRefCheck.data().categorias || [];
        dbTrib = docRefCheck.data().tributacao || {};
      }
      
      const prodSnap = await getDocs(query(collection(db, 'pdv_produtos')));
      const allCats = Array.from(new Set(prodSnap.docs.map(d => d.data().categoria || d.data().category).filter(Boolean))) as string[];
      
      const predefinedCats = [
        "Cervejas", "Refrigerantes", "Drinks", "Doses", "Coquetéis", "Sucos e Águas", 
        "Energéticos", "Serviços", "Outros", "Toys", "Combos", "Autorais", "Loja", "Locação", 
        "Barbearia", "Massagem"
      ];
      const combinedCats = Array.from(new Set([...allCats, ...dbCats, ...predefinedCats])).filter(c => c && c.trim() !== '');
      setCategoriasMenu(combinedCats);
      
      const mergedTrib: Record<string, any> = {};
      let needsSave = false;
      for (const cat of combinedCats) {
         const isServiceDefault = ['Serviços', 'Outros', 'Serviços adicionais', 'Locação', 'Barbearia', 'Massagem'].includes(cat);
         if (dbTrib[cat] && dbTrib[cat].ncm !== undefined) {
            mergedTrib[cat] = {
               ...dbTrib[cat],
               tipo: dbTrib[cat].tipo || (isServiceDefault ? 'servico' : 'produto'),
               aliquota: dbTrib[cat].aliquota !== undefined ? Number(dbTrib[cat].aliquota) : (isServiceDefault ? 6.0 : 4.0)
            };
         } else {
            mergedTrib[cat] = {
               tipo: isServiceDefault ? 'servico' : 'produto',
               aliquota: isServiceDefault ? 6.0 : 4.0,
               descricao: isServiceDefault ? "Simples Nacional - Serviços (ISSQN)" : "Simples Nacional - Comércio (Anexo I)",
               ncm: isServiceDefault ? "0000.00.00" : "2203.00.00", 
               cest: isServiceDefault ? "00.000.00" : "03.021.00", 
               cfop: isServiceDefault ? "5933" : "5405", 
               cstIcms: isServiceDefault ? "041" : "060", 
               csosn: isServiceDefault ? "0400" : "0500", 
               cstPis: isServiceDefault ? "49" : "04", 
               cstCofins: isServiceDefault ? "49" : "04", 
               cstIpi: "99",
               exibirNaComanda: "true"
            };
            if (!dbTrib[cat]) needsSave = true;
         }
      }
      setTributacao(mergedTrib);

      if (!docRefCheck.exists() || !docRefCheck.data().tributacao || needsSave) {
        await setDoc(doc(db, 'system_settings', 'pdv'), { tributacao: mergedTrib, categorias: combinedCats }, { merge: true });
      }
      
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const saveConfig = async () => {
    setLoading(true);
    const payload = JSON.parse(JSON.stringify({
       tributacao: tributacao,
       categorias: categoriasMenu
    }));

    try {
      await setDoc(doc(db, 'system_settings', 'pdv'), payload, { merge: true });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar.");
    }
    setLoading(false);
  };

  const handleAddCat = () => {
    const nome = prompt("Digite o nome da nova categoria de tributação:");
    if (!nome) return;
    const cat = nome.trim();
    if (categoriasMenu.includes(cat)) {
      alert("Esta categoria já existe.");
      return;
    }
    setCategoriasMenu(prev => [...prev, cat]);
    setTributacao(prev => ({
      ...prev,
      [cat]: {
         tipo: "produto",
         aliquota: 4.0,
         descricao: "Simples Nacional - Comércio (Anexo I)",
         ncm: "2203.00.00", 
         cest: "03.021.00", 
         cfop: "5405", 
         cstIcms: "060", 
         csosn: "0500", 
         cstPis: "04", 
         cstCofins: "04", 
         cstIpi: "99",
         exibirNaComanda: "true"
      }
    }));
  };

  const duplicateCat = (cat: string) => {
    let name = `${cat} (Cópia)`;
    let counter = 1;
    while (categoriasMenu.includes(name)) {
      name = `${cat} (Cópia ${counter})`;
      counter++;
    }
    const baseTrib = tributacao[cat] || {};
    setCategoriasMenu(prev => [...prev, name]);
    setTributacao(prev => ({
      ...prev,
      [name]: { ...baseTrib }
    }));
  };

  const deleteCat = (cat: string) => {
    if (confirm(`Tem certeza que deseja excluir a tributação da categoria "${cat}"?`)) {
      setCategoriasMenu(prev => prev.filter(c => c !== cat));
      setTributacao(prev => {
        const copy = { ...prev };
        delete copy[cat];
        return copy;
      });
    }
  };

  const handleTipoChange = (cat: string, newTipo: 'produto' | 'servico') => {
    setTributacao(prev => {
      const current = prev[cat] || {};
      if (newTipo === 'servico') {
        return {
          ...prev,
          [cat]: {
            ...current,
            tipo: 'servico',
            aliquota: current.aliquota !== undefined && current.aliquota !== 4.0 ? current.aliquota : 6.0,
            cfop: current.cfop === '5405' || current.cfop === '5102' ? '5933' : current.cfop,
            csosn: current.csosn === '0500' || current.csosn === '102' ? '0400' : current.csosn,
            cstIcms: '041',
            cstPis: '49',
            cstCofins: '49',
            ncm: current.ncm && current.ncm !== '2203.00.00' ? current.ncm : '0000.00.00',
            cest: '00.000.00',
            descricao: 'Simples Nacional Anexo III - Prestação de Serviços (ISSQN)'
          }
        };
      } else {
        return {
          ...prev,
          [cat]: {
            ...current,
            tipo: 'produto',
            aliquota: current.aliquota !== undefined && current.aliquota !== 6.0 ? current.aliquota : 4.0,
            cfop: current.cfop === '5933' ? '5405' : current.cfop,
            csosn: current.csosn === '0400' ? '0500' : current.csosn,
            cstIcms: '060',
            cstPis: '04',
            cstCofins: '04',
            descricao: 'Simples Nacional Anexo I - Venda de Mercadorias'
          }
        };
      }
    });
  };

  if (loading) return <div className="p-10 text-white font-barlow">Carregando tributação...</div>;

  return (
    <div className="flex flex-col h-full w-full bg-[#050505] min-h-screen">
      <AdminHeader title="Tributação por Grupo de Produtos" onBack={onBack} onSave={saveConfig} saving={loading} />

      {/* ACTION BAR & RESUMO */}
      <div className="mx-2 md:mx-6 mb-2 mt-4 shrink-0 bg-white/5 p-4 rounded border border-white/10 flex flex-wrap gap-4 justify-between items-center">
         <div>
            <div className="text-white font-oswald text-base tracking-wider uppercase flex items-center gap-2">
              <Tag size={18} className="text-[#d10a0a]" />
              Tributação Fiscal Aplicada por Grupo (Simples Nacional)
            </div>
            <p className="text-gray-400 font-barlow text-xs mt-0.5">
              Todos os produtos cadastrados herdam automaticamente a tributação e alíquota de sua respectiva categoria.
            </p>
         </div>
         <div className="flex items-center gap-3">
            <span className="text-gray-400 font-barlow text-xs hidden md:inline">
              {categoriasMenu.length} grupos configurados
            </span>
            <button 
                type="button"
                onClick={handleAddCat} 
                className="flex items-center gap-2 bg-black text-[#d10a0a] hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] border border-[#d10a0a] px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold rounded"
            >
                <Plus size={16} /> Adicionar Categoria
            </button>
         </div>
      </div>

      <div className="-mx-2 md:mx-6 bg-black/40 border border-white/5 rounded-xl p-4 md:p-6 mt-2 flex-grow custom-scrollbar overflow-x-auto overflow-y-auto max-h-[70vh]">
        <div className="overflow-x-auto mb-4">
           <Table className="min-w-[1240px]">
              <Thead className="sticky top-0 z-20 shadow-md">
                  <Tr className="font-oswald text-[10px] text-gray-400 tracking-widest text-center">
                      <Th className="w-[14%] text-left cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cat')}>Grupo / Categoria <span className={sortConfig?.key === 'cat' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'cat' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="w-[100px] text-center cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tipo')}>Tipo <span className={sortConfig?.key === 'tipo' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'tipo' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="w-[90px] text-center cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('aliquota')}>Alíquota <span className={sortConfig?.key === 'aliquota' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'aliquota' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="w-[60px] text-center cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('exibir')}>Comanda <span className={sortConfig?.key === 'exibir' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'exibir' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('ncm')}>NCM <span className={sortConfig?.key === 'ncm' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'ncm' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cest')}>CEST <span className={sortConfig?.key === 'cest' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'cest' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cfop')}>CFOP <span className={sortConfig?.key === 'cfop' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'cfop' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('csosn')}>CSOSN <span className={sortConfig?.key === 'csosn' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'csosn' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstPis')}>CST PIS <span className={sortConfig?.key === 'cstPis' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'cstPis' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('cstCofins')}>CST COFINS <span className={sortConfig?.key === 'cstCofins' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'cstCofins' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                      <Th className="sticky top-0 bg-[#111] z-10 w-[120px] text-right">Ações</Th>
                  </Tr>
              </Thead>
              <Tbody>
                 {(() => {
                    const sortedLayout = [...categoriasMenu].sort((a,b) => {
                        if (!sortConfig) return 0;
                        const { key, direction } = sortConfig;
                        let aVal: any = '', bVal: any = '';
                        const trbA = tributacao[a] || {};
                        const trbB = tributacao[b] || {};

                        if (key === 'cat') {
                            aVal = a.toLowerCase();
                            bVal = b.toLowerCase();
                        } else if (key === 'aliquota') {
                            aVal = Number(trbA.aliquota || 0);
                            bVal = Number(trbB.aliquota || 0);
                            return direction === 'asc' ? aVal - bVal : bVal - aVal;
                        } else if (key === 'tipo') {
                            aVal = (trbA.tipo || 'produto').toLowerCase();
                            bVal = (trbB.tipo || 'produto').toLowerCase();
                        } else if (key === 'exibir') {
                            aVal = trbA.exibirNaComanda !== 'false' ? '1' : '0';
                            bVal = trbB.exibirNaComanda !== 'false' ? '1' : '0';
                        } else {
                            aVal = (trbA[key] || '').toLowerCase();
                            bVal = (trbB[key] || '').toLowerCase();
                        }
                        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
                        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
                        return 0;
                    });
                    return sortedLayout.map((cat, idx) => {
                    const trb = tributacao[cat] || {};
                    const isService = trb.tipo === 'servico' || ['Serviços', 'Serviços adicionais', 'Locação', 'Barbearia', 'Massagem'].includes(cat);
                    const alqNum = Number(trb.aliquota !== undefined ? trb.aliquota : (isService ? 6.0 : 4.0));

                    return (
                    <Tr key={idx} onClick={() => setEditingCat(cat)} className="cursor-pointer hover:bg-white/5 transition-colors">
                        <Td className="p-2 text-[11px] text-left">
                           <div className="w-full bg-[#111] border border-white/10 p-2 text-[11px] font-bold text-[#d10a0a] uppercase rounded flex items-center justify-between">
                             <span>{cat}</span>
                           </div>
                        </Td>
                        <Td className="p-1 text-center font-oswald text-[10px]">
                            {isService ? (
                              <span className="text-purple-300 bg-purple-900/30 border border-purple-500/30 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                                SERVIÇO
                              </span>
                            ) : (
                              <span className="text-amber-300 bg-amber-900/30 border border-amber-500/30 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                                PRODUTO
                              </span>
                            )}
                        </Td>
                        <Td className="p-1 text-center font-oswald text-[12px] font-bold text-white">
                            <span className="bg-white/5 border border-white/10 px-2 py-1 rounded">
                              {alqNum.toFixed(1)}%
                            </span>
                        </Td>
                        <Td className="p-1 text-center font-oswald text-[11px] text-gray-400">
                            {trb.exibirNaComanda !== 'false' ? (
                               <span className="text-green-400 bg-green-400/10 px-2 py-1 rounded">SIM</span>
                            ) : (
                               <span className="text-red-400 bg-red-400/10 px-2 py-1 rounded">NÃO</span>
                            )}
                        </Td>
                        <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.ncm || 'N/A'}</Td>
                        <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cest || 'N/A'}</Td>
                        <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cfop || 'N/A'}</Td>
                        <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.csosn || 'N/A'}</Td>
                        <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cstPis || 'N/A'}</Td>
                        <Td className="p-2 text-center text-[11px] text-gray-300 font-mono">{trb.cstCofins || 'N/A'}</Td>
                        <Td className="p-2 text-right">
                            <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                              <button 
                                type="button"
                                title="Editar" 
                                onClick={() => setEditingCat(cat)} 
                                className="p-1.5 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded transition-colors"
                              >
                                <Pencil size={14} />
                              </button>
                              <button 
                                type="button"
                                title="Duplicar" 
                                onClick={() => duplicateCat(cat)} 
                                className="p-1.5 text-gray-400 hover:text-[#d10a0a] bg-white/5 hover:bg-white/10 rounded transition-colors"
                              >
                                <Copy size={14} />
                              </button>
                              <button 
                                type="button"
                                title="Excluir" 
                                onClick={() => deleteCat(cat)} 
                                className="p-1.5 text-gray-400 hover:text-red-500 bg-white/5 hover:bg-white/10 rounded transition-colors"
                              >
                                <Trash size={14} />
                              </button>
                            </div>
                        </Td>
                    </Tr>
                    );
                    });
                    })()}
              </Tbody>
           </Table>
        </div>
      </div>
      
      {editingCat && (
        <>
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity" 
            onClick={() => setEditingCat(null)}
          ></div>
          <div className="fixed top-0 right-0 h-full w-[540px] max-w-[95vw] z-[150] bg-[#0A0A0A] border-l border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] p-6 flex flex-col gap-5 animate-[slideInRight_0.3s_ease-out]">
            <div className="flex justify-between items-center border-b border-white/10 pb-4">
               <div>
                  <h2 className="font-oswald text-2xl text-white uppercase">Editar Tributação</h2>
                  <p className="text-sm font-barlow text-[#d10a0a] uppercase font-bold">{editingCat}</p>
               </div>
               <div className="flex gap-2 shrink-0">
                  <button 
                     onClick={() => setEditingCat(null)} 
                     className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded transition-colors font-oswald text-sm uppercase tracking-wider"
                  >
                     Fechar
                  </button>
                  <button 
                     onClick={() => {
                        saveConfig();
                        setEditingCat(null);
                     }} 
                     className="px-3 py-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold rounded transition-colors font-oswald text-sm uppercase tracking-wider shadow-[0_0_15px_rgba(209,10,10,0.3)]"
                  >
                     Salvar
                  </button>
               </div>
            </div>
            
            <div className="flex-1 flex flex-col gap-4 font-barlow overflow-y-auto pr-1">
               {/* TIPO DE TRIBUTAÇÃO */}
               <div className="bg-[#111] p-4 border border-white/10 rounded flex flex-col gap-2">
                  <label className="text-xs uppercase font-oswald text-gray-300 tracking-widest font-bold">
                    Natureza da Operação (Tipo de Tributação)
                  </label>
                  <div className="grid grid-cols-2 gap-3 mt-1">
                     <button
                        type="button"
                        onClick={() => handleTipoChange(editingCat, 'produto')}
                        className={`p-3 rounded border text-left transition-all ${
                          (tributacao[editingCat]?.tipo || 'produto') === 'produto'
                            ? 'bg-amber-950/40 border-amber-500 text-amber-300 font-bold'
                            : 'bg-black/40 border-white/10 text-gray-400 hover:border-white/20'
                        }`}
                     >
                        <div className="font-oswald text-xs uppercase tracking-wider">📦 Venda de Produtos</div>
                        <div className="text-[11px] font-barlow text-gray-400 mt-0.5">Bebidas, Doses, Alimentos, Artigos (Simples Anexo I - 4,0%)</div>
                     </button>
                     <button
                        type="button"
                        onClick={() => handleTipoChange(editingCat, 'servico')}
                        className={`p-3 rounded border text-left transition-all ${
                          tributacao[editingCat]?.tipo === 'servico'
                            ? 'bg-purple-950/40 border-purple-500 text-purple-300 font-bold'
                            : 'bg-black/40 border-white/10 text-gray-400 hover:border-white/20'
                        }`}
                     >
                        <div className="font-oswald text-xs uppercase tracking-wider">✂️ Prestação de Serviços</div>
                        <div className="text-[11px] font-barlow text-gray-400 mt-0.5">Locação, Barbearia, Massagem, etc. (Simples Anexo III - ISSQN 6,0%)</div>
                     </button>
                  </div>
               </div>

               {/* ALÍQUOTA E EXIBIÇÃO */}
               <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#111] p-3.5 border border-white/10 rounded flex flex-col gap-1.5">
                     <label className="text-xs uppercase font-oswald text-gray-300 tracking-widest font-bold flex items-center gap-1">
                       <Percent size={14} className="text-[#d10a0a]" /> Alíquota de Tributação (%)
                     </label>
                     <div className="relative">
                        <input 
                          type="number" 
                          step="0.1"
                          min="0"
                          max="100"
                          value={tributacao[editingCat]?.aliquota !== undefined ? tributacao[editingCat]?.aliquota : (tributacao[editingCat]?.tipo === 'servico' ? 6.0 : 4.0)} 
                          onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), aliquota: parseFloat(e.target.value) || 0}}))} 
                          className="w-full bg-black border border-white/20 p-2.5 pr-8 text-white rounded outline-none focus:border-[#d10a0a] font-bold text-base font-barlow" 
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">%</span>
                     </div>
                     <p className="text-[10px] text-gray-500 font-barlow">
                       Percentual que incidirá sobre o faturamento do grupo no fechamento do caixa.
                     </p>
                  </div>

                  <div className="bg-[#111] p-3.5 border border-white/10 rounded flex flex-col justify-between">
                     <div className="flex items-center gap-2">
                        <input 
                           type="checkbox" 
                           id="checkExibirComanda"
                           checked={tributacao[editingCat]?.exibirNaComanda !== 'false'} 
                           onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), exibirNaComanda: e.target.checked ? 'true' : 'false'}}))} 
                           className="w-4 h-4 accent-[#d10a0a] cursor-pointer shrink-0" 
                        />
                        <label htmlFor="checkExibirComanda" className="font-oswald uppercase text-white tracking-widest text-xs cursor-pointer">
                          Exibir na Comanda Web
                        </label>
                     </div>
                     <p className="text-gray-500 text-[10px] mt-1">
                       Se inativo, essa categoria não aparece no cardápio online direto do cliente.
                     </p>
                  </div>
               </div>

               {/* DESCRIÇÃO DO ENQUADRAMENTO */}
               <div className="flex flex-col gap-1.5">
                  <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest">Enquadramento / Descrição Fiscal</label>
                  <input 
                    type="text" 
                    value={tributacao[editingCat]?.descricao || ''} 
                    onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), descricao: e.target.value}}))} 
                    placeholder="Ex: Simples Nacional - Bebidas Frias com ICMS-ST"
                    className="bg-black border border-white/20 p-2.5 text-white rounded outline-none focus:border-[#d10a0a] text-xs" 
                  />
               </div>
               
               {/* CAMPOS FISCAIS DE NOTA / SPED */}
               <div className="border-t border-white/10 pt-3">
                  <h3 className="font-oswald uppercase text-xs tracking-widest text-gray-400 mb-3">
                    Parâmetros Fiscais (NFC-e / NF-e / SPED)
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                     <div className="flex flex-col gap-1">
                        <label className="text-[11px] uppercase font-oswald text-gray-400 tracking-wider">CFOP</label>
                        <input type="text" value={tributacao[editingCat]?.cfop || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cfop: e.target.value}}))} className="bg-black border border-white/20 p-2 text-white rounded outline-none focus:border-[#d10a0a] text-xs font-mono" />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-[11px] uppercase font-oswald text-gray-400 tracking-wider">CSOSN (Simples)</label>
                        <input type="text" value={tributacao[editingCat]?.csosn || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), csosn: e.target.value}}))} className="bg-black border border-white/20 p-2 text-white rounded outline-none focus:border-[#d10a0a] text-xs font-mono" />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-[11px] uppercase font-oswald text-gray-400 tracking-wider">NCM</label>
                        <input type="text" value={tributacao[editingCat]?.ncm || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), ncm: e.target.value}}))} className="bg-black border border-white/20 p-2 text-white rounded outline-none focus:border-[#d10a0a] text-xs font-mono" />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-[11px] uppercase font-oswald text-gray-400 tracking-wider">CEST</label>
                        <input type="text" value={tributacao[editingCat]?.cest || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cest: e.target.value}}))} className="bg-black border border-white/20 p-2 text-white rounded outline-none focus:border-[#d10a0a] text-xs font-mono" />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-[11px] uppercase font-oswald text-gray-400 tracking-wider">CST ICMS</label>
                        <input type="text" value={tributacao[editingCat]?.cstIcms || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cstIcms: e.target.value}}))} className="bg-black border border-white/20 p-2 text-white rounded outline-none focus:border-[#d10a0a] text-xs font-mono" />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-[11px] uppercase font-oswald text-gray-400 tracking-wider">CST PIS</label>
                        <input type="text" value={tributacao[editingCat]?.cstPis || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cstPis: e.target.value}}))} className="bg-black border border-white/20 p-2 text-white rounded outline-none focus:border-[#d10a0a] text-xs font-mono" />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-[11px] uppercase font-oswald text-gray-400 tracking-wider">CST COFINS</label>
                        <input type="text" value={tributacao[editingCat]?.cstCofins || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cstCofins: e.target.value}}))} className="bg-black border border-white/20 p-2 text-white rounded outline-none focus:border-[#d10a0a] text-xs font-mono" />
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="text-[11px] uppercase font-oswald text-gray-400 tracking-wider">CST IPI</label>
                        <input type="text" value={tributacao[editingCat]?.cstIpi || ''} onChange={e => setTributacao(prev => ({...prev, [editingCat]: {...(prev[editingCat]||{}), cstIpi: e.target.value}}))} className="bg-black border border-white/20 p-2 text-white rounded outline-none focus:border-[#d10a0a] text-xs font-mono" />
                     </div>
                  </div>
               </div>
            </div>
            
            <div className="pt-4 border-t border-white/10 flex gap-4 mt-auto shrink-0">
               <button 
                 type="button" 
                 onClick={() => setEditingCat(null)} 
                 className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm"
               >
                  Fechar
               </button>
               <button 
                 type="button" 
                 onClick={() => {
                    saveConfig();
                    setEditingCat(null);
                 }} 
                 className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold font-oswald uppercase py-3 rounded transition-colors text-sm shadow-[0_0_15px_rgba(209,10,10,0.3)]"
               >
                  Salvar Tributação
               </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
