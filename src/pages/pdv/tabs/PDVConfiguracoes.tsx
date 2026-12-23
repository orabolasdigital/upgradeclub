import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash, FloppyDisk, LockKey, Users, UserList, Archive, CheckCircle } from '@phosphor-icons/react';
import { doc, getDoc, setDoc, getDocs, query, collection, deleteDoc, writeBatch, deleteField } from 'firebase/firestore';
import { db } from '../../../lib/pdvDb';
import { PDVProdutosConsolidado } from './PDVProdutosConsolidado';
import { PDVDrive } from './PDVDrive';
import { formatPhone } from '../../../utils/formValidation';
import { UPGRADE_CLUB_COMPANY_INFO } from '../../../data/companyInfo';
import {
  DEFAULT_ARMARIOS_CONFIG,
  ensurePdvArmariosSeeded,
  ensurePdvBarMenuSeeded,
} from '../../../utils/pdvSeedHelper';

import { PDVPromocoesManager } from './PDVPromocoesManager';
import { PDVRecadoConfig } from './PDVRecadoConfig';

export function PDVConfiguracoes({ theme = "light" }: any) {
  const isLight = theme === "light";
  const [activeConfig, setActiveConfig] = useState<string | null>(null);
  
  const [entradas, setEntradas] = useState<any[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);
  const [armarios, setArmarios] = useState<any[]>([]);
  const [pagamentos, setPagamentos] = useState<any[]>([]);

  const [sistema, setSistema] = useState<any>({
     travaLogica: '24h',
     moeda: 'BRL',
     fuso: 'America/Sao_Paulo',
     metaValor: 40000,
     metaPeriodo: 'Mensal',
     cnpj: UPGRADE_CLUB_COMPANY_INFO.cnpj,
     contato: '',
     endereco: '',
     tempoAvisoFechamentoMin: 30,
     tempoLimiteFechamentoHoras: 6
  });
  const [estimativas, setEstimativas] = useState<any>({});
  const [tributacao, setTributacao] = useState<Record<string, any>>({});
  const [categoriasMenu, setCategoriasMenu] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      await Promise.all([ensurePdvArmariosSeeded(), ensurePdvBarMenuSeeded()]);
      const docRef = await getDoc(doc(db, 'system_settings', 'pdv'));
      if (docRef.exists()) {
         const data = docRef.data();
         setEntradas(data.entradas || []);
         setArmarios(data.armarios && data.armarios.length > 0 ? data.armarios : DEFAULT_ARMARIOS_CONFIG);
         
         const defaultPgtos = [
            { categoria: 'Dinheiro', icone: 'Money', cor: '#14532d' },
            { categoria: 'Pix', icone: 'QrCode', cor: '#164e63' },
            { categoria: 'Débito', icone: 'CreditCard', cor: '#1e3a8a' },
            { categoria: 'Crédito', icone: 'CreditCard', cor: '#4c1d95' }
         ];
         
         if (data.pagamentos && typeof data.pagamentos[0] === 'string') {
            setPagamentos(defaultPgtos);
         } else {
            setPagamentos(data.pagamentos || defaultPgtos);
         }
         
         if (data.sistema) setSistema((prev: any) => ({ ...prev, ...data.sistema, cnpj: data.sistema.cnpj || UPGRADE_CLUB_COMPANY_INFO.cnpj }));
         if (data.estimativas) setEstimativas(data.estimativas);
         if (data.tributacao) setTributacao(data.tributacao);
         if (data.categorias) setCategoriasMenu(data.categorias);
      } else {
         setArmarios(DEFAULT_ARMARIOS_CONFIG);
         setPagamentos([
            { categoria: 'Dinheiro', icone: 'Money', cor: '#14532d' },
            { categoria: 'Pix', icone: 'QrCode', cor: '#164e63' },
            { categoria: 'Débito', icone: 'CreditCard', cor: '#1e3a8a' },
            { categoria: 'Crédito', icone: 'CreditCard', cor: '#4c1d95' }
         ]);
      }
      
      const eventsSnap = await getDocs(query(collection(db, 'events')));
      setEventos(eventsSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      
      const prodSnap = await getDocs(query(collection(db, 'pdv_produtos')));
      const allCats = Array.from(new Set(prodSnap.docs.map(d => d.data().categoria).filter(Boolean))) as string[];
      
      const docRefCheck = await getDoc(doc(db, 'system_settings', 'pdv'));
      let dbCats: string[] = [];
      let dbTrib: any = {};
      if (docRefCheck.exists()) {
        dbCats = docRefCheck.data().categorias || [];
        dbTrib = docRefCheck.data().tributacao || {};
      }
      
      const predefinedCats = ["Cervejas", "Refrigerantes", "Drinks", "Doses", "Coquetéis", "Sucos e Águas", "Energéticos", "Serviços", "Toys", "Combos", "Autorais"];
      const combinedCats = Array.from(new Set([...allCats, ...dbCats, ...predefinedCats])).filter(c => c && c.trim() !== '');
      setCategoriasMenu(combinedCats);
      
      const predefinedTribs: Record<string, any> = {
          "Cervejas": {ncm: "22030000", cest: "0", cfop: "5405", csosn: "500", cstPis: "0", cstCofins: "0", cor: "#ca8a04"},
          "Refrigerantes": {ncm: "22021000", cest: "0", cfop: "5405", csosn: "500", cstPis: "0", cstCofins: "0", cor: "#16a34a"},
          "Doses": {ncm: "22089000", cest: "0", cfop: "5405", csosn: "500", cstPis: "0", cstCofins: "0", cor: "#b91c1c"},
          "Drinques": {ncm: "22089000", cest: "0", cfop: "5405", csosn: "500", cstPis: "0", cstCofins: "0", cor: "#db2777"},
          "Águas Energéticos": {ncm: "22089000", cest: "0", cfop: "5405", csosn: "500", cstPis: "0", cstCofins: "0", cor: "#2563eb"},
          "Serviços": {ncm: "00000000", cest: "0", cfop: "5405", csosn: "500", cstPis: "0", cstCofins: "0", cor: "#9333ea"},
          "Coquetéis": {ncm: "22089000", cest: "0", cfop: "5405", csosn: "500", cstPis: "0", cstCofins: "0", cor: "#d97706"},
          "Combos": {ncm: "22089000", cest: "0", cfop: "5405", csosn: "500", cstPis: "0", cstCofins: "0", cor: "#4f46e5"},
          "Toys": {ncm: "00000000", cest: "0", cfop: "5102", csosn: "102", cstPis: "0", cstCofins: "0", cor: "#e11d48"}
      };
      
      const mergedTrib: Record<string, any> = {};
      let needsSave = false;
      for (const cat of combinedCats) {
         if (dbTrib[cat] && dbTrib[cat].ncm !== undefined) {
            mergedTrib[cat] = dbTrib[cat];
            
            // Force apply new tangerine predefined colors if matched
            if (predefinedTribs[cat] && mergedTrib[cat].cor !== predefinedTribs[cat].cor) {
                mergedTrib[cat].cor = predefinedTribs[cat].cor;
                needsSave = true;
            } else if (!mergedTrib[cat].cor) {
               mergedTrib[cat].cor = predefinedTribs[cat]?.cor || "#333333";
               needsSave = true;
            }
         } else if (predefinedTribs[cat]) {
            mergedTrib[cat] = predefinedTribs[cat];
            needsSave = true;
         } else if (predefinedTribs[cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase()]) { // try fuzzy match
            mergedTrib[cat] = predefinedTribs[cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase()];
            needsSave = true;
         } else {
            mergedTrib[cat] = {ncm: "", cest: "", cfop: "", cstIcms: "", csosn: "", cstPis: "", cstCofins: "", cstIpi: "", cor: "#333333"};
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
    try {
      await setDoc(doc(db, 'system_settings', 'pdv'), {
         entradas,
         armarios,
         pagamentos,
         sistema,
         estimativas,
         tributacao,
         categorias: categoriasMenu
      }, { merge: true });
      
      // Update Events Prices
      for (const evt of eventos) {
         if (evt.id) {
            await setDoc(doc(db, 'events', evt.id), { priceDoor: evt.priceDoor, priceAdvance: evt.priceAdvance }, { merge: true });
         }
      }

      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar.");
    }
    setLoading(false);
  };

  const SaveButton = ({ label = "Salvar" }: { label?: string }) => (
    <button 
      onClick={saveConfig} 
      disabled={loading} 
      className={`font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 ml-auto transition-colors shadow-lg ${isSaved ? 'bg-emerald-700 text-white' : 'bg-[#d10a0a] text-white hover:bg-[#b00808] font-bold cursor-pointer'} disabled:opacity-50`}
    >
      {isSaved ? <CheckCircle /> : <FloppyDisk />} 
      {isSaved ? "Salvo!" : label}
    </button>
  );

  const [logs, setLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const fetchLogs = async () => {
     setLogsLoading(true);
     try {
        const q = query(collection(db, "pdv_logs"));
        const snap = await getDocs(q);
        const lList: any[] = [];
        snap.forEach(d => {
           lList.push({ id: d.id, ...d.data() });
        });
        lList.sort((a,b) => {
           const timeA = new Date(a.timestamp || a.dataHora || 0).getTime();
           const timeB = new Date(b.timestamp || b.dataHora || 0).getTime();
           return timeB - timeA;
        });
        setLogs(lList);
     } catch (e) {
        console.error("Erro ao carregar logs do PDV:", e);
     } finally {
        setLogsLoading(false);
     }
  };

  useEffect(() => {
     if (activeConfig === 'historico_acoes') {
        fetchLogs();
     }
  }, [activeConfig]);

  const handleRestaurarAcao = async (log: any) => {
     const currentUser = (sessionStorage.getItem("adminUsername") || localStorage.getItem("adminUsername") || "").toLowerCase();
     if (currentUser !== "suporte" && currentUser !== "orabolasdigital" && !currentUser.includes("orabolas")) {
        alert("Apenas usuários com perfil SUPORTE (orabolasdigital) podem restaurar ações!");
        return;
     }

     if (window.confirm(`Tem certeza que deseja desfazer/restaurar a ação de ${log.tipoAcao || log.type}?`)) {
        setLoading(true);
        try {
           const logId = log.id;
           const details = log.detalhes || log;
           const tipo = log.tipoAcao || log.type;

           const batch = writeBatch(db);

           if (tipo === 'checkout') {
              const comandaRef = doc(db, 'comandas', details.comandaId);
              batch.update(comandaRef, {
                 status: 'aberta',
                 totalPago: deleteField(),
                 formaPagamento: deleteField(),
                 horaSaida: deleteField(),
                 divisaoPagamento: deleteField()
              });

              const armId = String(details.armarioNumero || details.armarioId).padStart(3, '0');
              batch.update(doc(db, 'pdv_armarios', armId), {
                 status: 'ocupado',
                 clienteNome: details.clienteNome || '',
                 comandaAtualId: details.comandaId
              });

              batch.update(doc(db, 'pdv_logs', logId), {
                 status: 'restaurado',
                 restauradoEm: new Date().toISOString(),
                 restauradoPor: 'SUPORTE'
              });

              await batch.commit();
              alert("Comanda reaberta e armário reocupado com sucesso!");

           } else if (tipo === 'checkin') {
              const comandaRef = doc(db, 'comandas', details.comandaId);
              batch.delete(comandaRef);

              const armId = String(details.armarioNumero || details.armarioId).padStart(3, '0');
              batch.update(doc(db, 'pdv_armarios', armId), {
                 status: 'livre',
                 clienteNome: '',
                 comandaAtualId: ''
              });

              batch.update(doc(db, 'pdv_logs', logId), {
                 status: 'restaurado',
                 restauradoEm: new Date().toISOString(),
                 restauradoPor: 'SUPORTE'
              });

              await batch.commit();
              alert("Check-in desfeito e armário liberado com sucesso!");

           } else if (tipo === 'transfer_comanda' || tipo === 'transferencia') {
              const comandaRef = doc(db, 'comandas', details.comandaId);
              batch.update(comandaRef, { armarioNumero: details.armarioAntigo });

              const oldArmId = String(details.armarioAntigo).padStart(3, '0');
              batch.update(doc(db, 'pdv_armarios', oldArmId), {
                 status: 'ocupado',
                 clienteNome: details.clienteNome || '',
                 comandaAtualId: details.comandaId
              });

              const newArmId = String(details.armarioNovo).padStart(3, '0');
              batch.update(doc(db, 'pdv_armarios', newArmId), {
                 status: 'livre',
                 clienteNome: '',
                 comandaAtualId: ''
              });

              batch.update(doc(db, 'pdv_logs', logId), {
                 status: 'restaurado',
                 restauradoEm: new Date().toISOString(),
                 restauradoPor: 'SUPORTE'
              });

              await batch.commit();
              alert("Transferência desfeita com sucesso!");
           } else if (tipo === 'fechamento_caixa' || tipo === 'fechamento_caixa_auditoria') {
               const caixaRef = doc(db, 'admin_config', 'pdv_caixa_atual');
               batch.set(caixaRef, {
                  aberto: true,
                  horaAbertura: details.dataAbertura ? new Date(details.dataAbertura) : new Date(),
                  funcionario: details.responsavelAbertura || details.usuario || 'Anderson',
                  evento: { title: details.evento || 'Evento' },
                  valorInicial: details.valorInicialTroco || 0
               }, { merge: true });

               batch.update(doc(db, 'pdv_logs', logId), {
                  status: 'restaurado',
                  restauradoEm: new Date().toISOString(),
                  restauradoPor: 'SUPORTE'
               });

               await batch.commit();
               alert("Fechamento de caixa desfeito e caixa REABERTO com sucesso!");
            }
           fetchLogs();
        } catch (e: any) {
           console.error("Erro ao restaurar ação:", e);
           alert("Erro ao restaurar ação: " + e.message);
        } finally {
           setLoading(false);
        }
     }
  };

  const user = (sessionStorage.getItem("adminUsername") || localStorage.getItem("adminUsername") || "").toLowerCase();
  const isSupport = user === 'suporte' || user === 'orabolasdigital' || user.includes('orabolas');

  const configs = [
     { id: 'recado', title: 'Recado', desc: 'Comunicado urgente na Home substituindo o Evento do Dia por horas, dias ou semanas.' },
     { id: 'produtos', title: 'Produtos & Estoque', desc: 'Gerenciar itens do bar, doses, cervejas, drinks, combos e controle de estoque.' },
     { id: 'entradas', title: 'Ingressos', desc: 'Configurar ingressos de eventos e valores.' },
     { id: 'armarios', title: 'Armários', desc: 'Configurar categorias e quantidades.' },
     { id: 'pagamentos', title: 'Formas de Pagamento', desc: 'Modelos de pagamento aceitos.' },
     { id: 'sistema', title: 'Sistema', desc: 'Regras gerais, fuso horário, logo e operação.' },
     { id: 'estimativas', title: 'Estimativas Diárias', desc: 'Estimativas para fallback de metas quando não há histórico.' },
     { id: 'promocoes', title: 'Promoções', desc: 'Gerenciar Junte e Ganhe, VIP Semanal, etc.' },
     { id: 'drive', title: 'Drive & Mídias', desc: 'Upload e gerenciamento de arquivos e imagens.' },
     { id: 'historico_acoes', title: 'Auditoria / Histórico de Ações', desc: 'Log completo de movimentações realizadas no caixa, check-ins, check-outs e transferências com capacidade de restauração.' }
  ];

  const renderConfigContent = () => {
     switch(activeConfig) {
        case 'recado':
            return <PDVRecadoConfig theme={theme} />;
        case 'entradas':
            return (
               <div className={`p-6 rounded font-barlow border ${isLight ? "bg-white border-slate-200 text-slate-900 shadow-sm" : "bg-black border-white/10 text-white"}`}>

                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-4 text-[#d10a0a]">Ingressos de Eventos (Padrão)</h3>
                  <p className={`text-sm mb-4 ${isLight ? "text-slate-600" : "text-gray-400"}`}>Atualize o valor (Portaria e Site) dos eventos cadastrados no banco de dados.</p>
                  <div className="space-y-4 flex flex-col mb-8">
                      {eventos.map((evt, idx) => (
                         <div key={idx} className={`flex flex-col md:flex-row gap-4 p-4 rounded items-center border ${isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-transparent"}`}>

                            <div className="flex-1 w-full text-sm">
                                <p className="font-bold text-[#d10a0a] uppercase">{evt.title}</p>
                                {evt.date && <p className="text-gray-400 font-oswald text-xs">{evt.date}</p>}
                            </div>
                            <div className="w-full md:w-40 flex flex-col items-start md:items-end">
                                <label className="text-[10px] uppercase font-oswald text-gray-500 mb-1">Valor Portaria (R$)</label>
                                <input type="number" value={evt.priceDoor || ''} onChange={e => { const n = [...eventos]; n[idx].priceDoor = e.target.value; setEventos(n); }} className={`w-full p-2 text-right text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} />
                            </div>
                            <div className="w-full md:w-40 flex flex-col items-start md:items-end">
                                <label className="text-[10px] uppercase font-oswald text-gray-500 mb-1">Valor Site (R$)</label>
                                <input type="number" value={evt.priceAdvance || ''} onChange={e => { const n = [...eventos]; n[idx].priceAdvance = e.target.value; setEventos(n); }} className={`w-full p-2 text-right text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} />
                            </div>
                         </div>
                      ))}
                  </div>
                  
                  <h3 className={`font-oswald md:font-alfa font-bold text-xl mb-4 text-[#d10a0a] border-t pt-6 ${isLight ? "border-slate-200" : "border-white/10"}`}>
Ingressos Especiais</h3>
                  <p className={`text-sm mb-4 ${isLight ? "text-slate-600" : "text-gray-400"}`}>Adicione valores para períodos do dia específicos ou vincule a tipos adicionais (Ex: VIP Após as 20h).</p>
                  <div className="space-y-4 mb-4 flex w-full flex-col">
                     {entradas.map((ent, idx) => (
                        <div key={idx} className="flex flex-col md:flex-row gap-4 bg-white/5 p-4 rounded items-center">
                           <input type="text" value={ent.nome || ''} onChange={e => { const n = [...entradas]; n[idx].nome = e.target.value; setEntradas(n); }} className={`flex-1 p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="Nome do Ingresso" />
                           <select value={ent.eventoId || ''} onChange={e => { const n = [...entradas]; n[idx].eventoId = e.target.value; setEntradas(n); }} className={`flex-1 p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`}>
                              <option value="">Selecione o Evento</option>
                              {eventos.map(ev => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                           </select>
                           <div className={`flex rounded items-center overflow-hidden border ${isLight ? "bg-white border-slate-300" : "bg-[#111] border-white/20"}`}>

                             <input type="date" value={ent.dataInicio || ''} onChange={e => { const n = [...entradas]; n[idx].dataInicio = e.target.value; setEntradas(n); }} className="w-full bg-transparent p-2 text-xs outline-none focus:bg-white/5 text-gray-300" title="Data Início" />
                             <span className="text-gray-500 px-1 text-xs">até</span>
                             <input type="date" value={ent.dataFim || ''} title="Data Fim" onChange={e => { const n = [...entradas]; n[idx].dataFim = e.target.value; setEntradas(n); }} className="w-full bg-transparent p-2 text-xs outline-none focus:bg-white/5 text-gray-300" />
                           </div>
                           <div className="flex items-center gap-2">
                              <span className="font-oswald text-gray-500 text-xs uppercase">R$</span>
                              <input type="number" value={ent.valor} onChange={e => { const n = [...entradas]; n[idx].valor = Number(e.target.value); setEntradas(n); }} className={`p-2 w-28 text-sm text-right rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="Valor" />
                           </div>
                           <button onClick={() => { const n = [...entradas]; n.splice(idx,1); setEntradas(n); }} className="text-red-500 hover:text-red-400 p-2"><Trash size={20} /></button>
                        </div>
                     ))}
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={() => setEntradas([...entradas, {nome: '', eventoId: '', dataInicio: '', dataFim: '', valor: 0}])} className="flex items-center gap-2 text-[#d10a0a] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar Ingresso</button>
                    <SaveButton label="Salvar Alterações" />
                  </div>
               </div>
            );
        case 'armarios':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-2 text-[#d10a0a]">Categorias (Armários e Cabines)</h3>
                  <p className="text-gray-400 mb-6 text-sm">Defina os tipos disponíveis, valores e as regras de operação que serão exibidas para os clientes e PDV.</p>
                  <div className="overflow-x-auto overflow-y-auto max-h-[70vh] mb-4 border border-white/10 rounded">
                     <table className="w-full text-left border-collapse min-w-[800px] relative">
                        <thead className="bg-[#111] sticky top-0 z-20 shadow-md">
                           <tr className="border-b border-white/10 font-oswald uppercase text-[10px] text-gray-500 tracking-widest">
                               <th className="py-2 px-2 w-[30%] sticky top-0 bg-[#111] z-10">Categoria</th>
                               <th className="py-2 px-2 w-[20%] sticky top-0 bg-[#111] z-10">Quantidade</th>
                               <th className="py-2 px-2 w-[25%] sticky top-0 bg-[#111] z-10">Ícone</th>
                               <th className="py-2 px-2 w-[15%] sticky top-0 bg-[#111] z-10">Cor do Ícone</th>
                               <th className="py-2 px-2 w-[10%] text-center sticky top-0 bg-[#111] z-10">Ações</th>
                           </tr>
                        </thead>
                        <tbody>
                           {armarios.map((arm, idx) => (
                              <tr key={idx} className={`border-b transition-colors ${isLight ? "border-slate-100 bg-white hover:bg-slate-50 text-slate-800" : "border-white/5 bg-white/5 hover:bg-white/10"}`}>

                                  <td className="p-2"><input type="text" value={arm.nome || ''} onChange={e => { const n = [...armarios]; n[idx].nome = e.target.value; setArmarios(n); }} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="Nome" /></td>
                                  <td className="p-2"><input type="number" value={arm.quantidade || ''} onChange={e => { const n = [...armarios]; n[idx].quantidade = Number(e.target.value); setArmarios(n); }} className={`w-full p-2 text-sm text-center rounded outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} /></td>
                                  <td className="p-2">
                                      <select 
                                         value={arm.icone || 'Archive'} 
                                         onChange={e => { const n = [...armarios]; n[idx].icone = e.target.value; setArmarios(n); }} 
                                         className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`}
                                      >
                                         <option value="Archive">📦 Armário (Archive)</option>
                                         <option value="Lock">🔒 Cabine Especial (Lock)</option>
                                         <option value="Door">🚪 Cabine Padrão (Door)</option>
                                         <option value="User">👤 Individual (User)</option>
                                         <option value="Users">👥 Coletivo (Users)</option>
                                         <option value="Storefront">🏪 PDV Entrada (Storefront)</option>
                                         <option value="Beer">🍺 Consumo Bar (Beer)</option>
                                      </select>
                                   </td>
                                  <td className="p-2 flex items-center justify-center"><input type="color" value={arm.cor || '#06b6d4'} onChange={e => { const n = [...armarios]; n[idx].cor = e.target.value; setArmarios(n); }} className="h-9 p-0.5 bg-[#111] border border-white/20 rounded cursor-pointer block" style={{ width: '40px' }} /></td>
                                  <td className="p-2 text-center"><button onClick={() => { const n = [...armarios]; n.splice(idx,1); setArmarios(n); }} className="text-red-500 hover:text-red-400 p-2"><Trash size={20} /></button></td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={() => setArmarios([...armarios, {nome: 'Nova Categoria', icone: 'Archive', cor: '#ffffff', quantidade: 10, regras: ''}])} className="flex items-center gap-2 text-[#d10a0a] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar</button>
                    <button onClick={async () => {
                      if (window.confirm("ATENÇÃO: Recriar reseta o status de todos os armários no banco. Deseja prosseguir?")) {
                        setLoading(true);
                        try {
                           const { getDocs, deleteDoc, setDoc, doc, collection } = await import('firebase/firestore');
                           const snap = await getDocs(collection(db, 'pdv_armarios'));
                           for (const d of snap.docs) { await deleteDoc(d.ref); }
                           let count = 1;
                           for (const conf of armarios) {
                             for (let i = 0; i < (conf.quantidade || 0); i++) {
                               const numStr = count.toString().padStart(3, '0');
                               await setDoc(doc(db, 'pdv_armarios', numStr), { numero: numStr, categoria: conf.nome, icone: conf.icone || '', cor: conf.cor || '#d10a0a', status: 'livre', clienteNome: '', comandaAtualId: '' });
                               count++;
                             }
                           }
                           await saveConfig();
                           alert("Armários recriados com sucesso no banco de dados!");
                        } catch (e) { alert("Erro ao recriar armários"); }
                        setLoading(false);
                      }
                    }} className="bg-red-500/20 text-red-500 font-oswald uppercase px-6 py-2 rounded flex items-center gap-2 hover:bg-red-500 hover:text-white transition-colors">Recriar Armários</button>
                    <SaveButton />
                  </div>
               </div>
            );
        case 'pagamentos':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-4 text-[#d10a0a]">Formas de Pagamento</h3>
                  <div className="overflow-x-auto overflow-y-auto max-h-[70vh] mb-4 border border-white/10 rounded">
                     <table className="w-full text-left border-collapse relative">
                        <thead className="bg-[#111] sticky top-0 z-20 shadow-md">
                           <tr className="border-b border-white/10 font-oswald uppercase text-[10px] text-gray-500 tracking-widest">
                               <th className="py-2 px-2 w-[40%] sticky top-0 bg-[#111] z-10">Categoria</th>
                               <th className="py-2 px-2 w-[25%] sticky top-0 bg-[#111] z-10">Ícone</th>
                               <th className="py-2 px-2 w-[20%] sticky top-0 bg-[#111] z-10">Cor do Ícone</th>
                               <th className="py-2 px-2 w-[15%] text-center sticky top-0 bg-[#111] z-10">Ações</th>
                           </tr>
                        </thead>
                        <tbody>
                           {pagamentos.map((pgto, idx) => (
                              <tr key={idx} className="border-b border-white/5 bg-white/5 hover:bg-white/10">
                                  <td className="p-2"><input type="text" value={pgto.categoria || ''} onChange={e => { const n = [...pagamentos]; n[idx].categoria = e.target.value; setPagamentos(n); }} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="Categoria" /></td>
                                  <td className="p-2">
                                      <select 
                                         value={pgto.icone || 'CreditCard'} 
                                         onChange={e => { const n = [...pagamentos]; n[idx].icone = e.target.value; setPagamentos(n); }} 
                                         className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`}
                                      >
                                         <option value="CreditCard">💳 Cartão de Crédito/Débito (CreditCard)</option>
                                         <option value="Money">💵 Dinheiro (Money)</option>
                                         <option value="QrCode">📱 Pix / QR Code (QrCode)</option>
                                         <option value="Bank">🏦 Doc/Ted/Transf (Bank)</option>
                                         <option value="Tag">🏷️ Voucher / Cupom (Tag)</option>
                                         <option value="Check">✅ Cortesia / Autorizado (Check)</option>
                                      </select>
                                   </td>
                                  <td className="p-2 flex justify-center items-center"><input type="color" value={pgto.cor || '#06b6d4'} onChange={e => { const n = [...pagamentos]; n[idx].cor = e.target.value; setPagamentos(n); }} className="h-9 p-0.5 bg-[#111] border border-white/20 rounded cursor-pointer block" style={{ width: '40px' }} /></td>
                                  <td className="p-2 text-center"><button onClick={() => { const n = [...pagamentos]; n.splice(idx,1); setPagamentos(n); }} className="text-red-500 hover:text-red-400 p-2"><Trash size={20} /></button></td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
                  <div className="flex gap-4 border-t border-white/10 pt-6">
                    <button onClick={() => setPagamentos([...pagamentos, { categoria: 'Novo', icone: 'Money', cor: '#ffffff' }])} className="flex items-center gap-2 text-[#d10a0a] hover:text-white font-oswald uppercase text-sm"><Plus /> Adicionar</button>
                    <SaveButton label="Salvar Alterações" />
                  </div>
               </div>
            );
        case 'sistema':
            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-4 text-[#d10a0a]">Operação e Sistema</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Trava Lógica (Segurança Caixa)</label>
                         <select value={sistema.travaLogica || '24h'} onChange={e => setSistema({...sistema, travaLogica: e.target.value})} className={`w-full p-3 rounded text-sm outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`}>
                            <option value="24h">Travar PDV após 24h em aberto (Recomendado)</option>
                            <option value="unlimited">Permitir caixa aberto indeterminado</option>
                         </select>
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Moeda Padrão</label>
                         <select value={sistema.moeda || 'BRL'} onChange={e => setSistema({...sistema, moeda: e.target.value})} className={`w-full p-3 rounded text-sm outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`}>
                            <option value="BRL">Real (R$)</option>
                            <option value="USD">Dólar (USD)</option>
                            <option value="EUR">Euro (€)</option>
                         </select>
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Fuso Horário Operacional</label>
                         <select value={sistema.fuso || 'America/Sao_Paulo'} onChange={e => setSistema({...sistema, fuso: e.target.value})} className={`w-full p-3 rounded text-sm outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`}>
                            <option value="America/Sao_Paulo">América/Sao_Paulo (Auto)</option>
                            <option value="GMT">GMT 0</option>
                         </select>
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Meta Financeira (Valor R$)</label>
                         <input type="number" value={sistema.metaValor || ''} onChange={e => setSistema({...sistema, metaValor: Number(e.target.value)})} className={`w-full p-3 rounded text-sm outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="40000" />
                     </div>
                     <div>
                         <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Período da Meta</label>
                         <select value={sistema.metaPeriodo || 'Mensal'} onChange={e => setSistema({...sistema, metaPeriodo: e.target.value})} className={`w-full p-3 rounded text-sm outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`}>
                            <option value="Diária">Diária</option>
                            <option value="Semanal">Semanal</option>
                            <option value="Mensal">Mensal</option>
                            <option value="Trimestral">Trimestral</option>
                            <option value="Semestral">Semestral</option>
                            <option value="Anual">Anual</option>
                         </select>
                     </div>

                      {/* Horário de Fechamento por Dia da Semana e Regras de Auto-Fechamento */}
                      <div className={`p-5 rounded md:col-span-2 flex flex-col gap-4 border ${isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/10"}`}>

                          <div>
                              <h4 className="font-oswald text-base text-[#d10a0a] uppercase tracking-wider mb-1">
                                Horário de Fechamento do Caixa por Dia da Semana (Padrão: 00:00)
                              </h4>
                              <p className="text-gray-400 text-xs font-barlow">
                                Defina o horário limite padrão em que o turno se encerra em cada dia da semana. Após esse horário, o sistema inicia imediatamente a contagem regressiva de 6 horas para auto-fechamento único caso o operador não finalize o caixa.
                              </p>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
                              {[
                                { dia: 'Domingo', key: '0' },
                                { dia: 'Segunda', key: '1' },
                                { dia: 'Terça', key: '2' },
                                { dia: 'Quarta', key: '3' },
                                { dia: 'Quinta', key: '4' },
                                { dia: 'Sexta', key: '5' },
                                { dia: 'Sábado', key: '6' }
                              ].map(item => (
                                <div key={item.key} className={`p-2.5 rounded border flex flex-col ${isLight ? "bg-white border-slate-200 shadow-sm" : "bg-[#111] border-white/10"}`}>

                                  <label className="font-oswald text-[11px] uppercase tracking-widest text-[#d10a0a] mb-1.5 block">
                                    {item.dia}
                                  </label>
                                  <input 
                                    type="time" 
                                    value={sistema.horariosFechamentoSemana?.[item.key] || sistema.horarioFechamentoPadrao || '00:00'} 
                                    onChange={e => {
                                      const nSem = { ...(sistema.horariosFechamentoSemana || {}) };
                                      nSem[item.key] = e.target.value;
                                      setSistema({ ...sistema, horariosFechamentoSemana: nSem });
                                    }}
                                    className={`w-full p-2 rounded text-sm text-center outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-black border-white/20 text-white focus:border-[#d10a0a]"}`}
                                  />
                                </div>
                              ))}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-white/5">
                              <div>
                                  <label className="font-oswald text-[10px] uppercase tracking-widest text-[#d10a0a] mb-1 block">
                                    Tolerância para Auto-Fechamento (Horas após o término estipulado)
                                  </label>
                                  <input 
                                    type="number" 
                                    min="1" 
                                    max="24" 
                                    value={sistema.tempoLimiteFechamentoHoras !== undefined ? sistema.tempoLimiteFechamentoHoras : 6} 
                                    onChange={e => setSistema({...sistema, tempoLimiteFechamentoHoras: Number(e.target.value)})} 
                                    className={`w-full p-3 rounded text-sm outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} 
                                    placeholder="6" 
                                  />
                                  <span className="text-[11px] text-gray-400 font-barlow mt-1 block">
                                    Prazo em horas (padrão: 6h) em que o caixa exibe a contagem regressiva antes de encerrar compulsoriamente pelo SISTEMA.
                                  </span>
                              </div>
                              <div>
                                  <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-400 mb-1 block">
                                    Horário Padrão de Fechamento Geral (Fallback)
                                  </label>
                                  <input 
                                    type="time" 
                                    value={sistema.horarioFechamentoPadrao || '00:00'} 
                                    onChange={e => setSistema({...sistema, horarioFechamentoPadrao: e.target.value})} 
                                    className={`w-full p-3 rounded text-sm outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} 
                                  />
                                  <span className="text-[11px] text-gray-400 font-barlow mt-1 block">
                                    Horário padrão geral (padrão: 00:00) utilizado quando o dia da semana não for configurado individualmente.
                                  </span>
                              </div>
                          </div>
                      </div>

                     <div className="md:col-span-2 mt-4 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-6">
                         <div>
                             <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">CNPJ da Empresa</label>
                             <input type="text" value={sistema.cnpj || ''} onChange={e => setSistema({...sistema, cnpj: e.target.value})} className={`w-full p-3 text-sm rounded outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="00.000.000/0000-00" />
                         </div>
                         <div>
                             <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Contato / Telefone</label>
                             <input type="text" value={sistema.contato || ''} onChange={e => setSistema({...sistema, contato: formatPhone(e.target.value)})} className={`w-full p-3 text-sm rounded outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="(11) 98029-5452" />
                         </div>
                         <div>
                             <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-2 block">Endereço da Empresa</label>
                             <input type="text" value={sistema.endereco || ''} onChange={e => setSistema({...sistema, endereco: e.target.value})} className={`w-full p-3 text-sm rounded outline-none border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="Rua, número, bairro" />
                         </div>
                     </div>
                     <div className="md:col-span-2 flex justify-end">
                       <SaveButton label="Salvar Definições" />
                     </div>
                  </div>
               </div>
            );
         case 'estimativas':
            const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
            const METAS_PADRAO_CONF: Record<string, any> = {
               '1': { metaFinanceira: 0, metaClientes: 0, novos: 0, cadastrados: 0, balcao: 0, promo: 0, vip: 0, site: 0 }, // Segunda
               '2': { metaFinanceira: 0, metaClientes: 0, novos: 0, cadastrados: 0, balcao: 0, promo: 0, vip: 0, site: 0 }, // Terça
               '3': { metaFinanceira: 800.00, metaClientes: 15, novos: 3, cadastrados: 12, balcao: 10, promo: 1, vip: 1, site: 3 }, // Quarta (15 clis - R$ 800)
               '4': { metaFinanceira: 1000.00, metaClientes: 20, novos: 4, cadastrados: 16, balcao: 14, promo: 1, vip: 1, site: 4 }, // Quinta (20 clis - R$ 1.000)
               '5': { metaFinanceira: 1500.00, metaClientes: 25, novos: 5, cadastrados: 20, balcao: 18, promo: 1, vip: 1, site: 5 }, // Sexta (25 clis - R$ 1.500)
               '6': { metaFinanceira: 3000.00, metaClientes: 50, novos: 10, cadastrados: 40, balcao: 35, promo: 3, vip: 2, site: 10 }, // Sábado (50 clis - R$ 3.000)
               '0': { metaFinanceira: 1000.00, metaClientes: 20, novos: 4, cadastrados: 16, balcao: 14, promo: 1, vip: 1, site: 4 }  // Domingo (20 clis - R$ 1.000)
            };

            return (
               <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                  <h3 className="font-oswald md:font-alfa font-bold text-xl mb-2 text-[#d10a0a]">Estimativas Diárias</h3>
                  <p className="text-gray-400 mb-6 text-sm">Configure estimativas de metas, perfis de clientes e tipos de entrada por dia da semana para usar como base de cálculo.</p>
                  
                  <div className="space-y-6">
                     {diasSemana.map((dia, idx) => {
                        const est = estimativas[idx.toString()] || {};
                        const padrao = METAS_PADRAO_CONF[idx.toString()];

                        const valNovos = est.metaClientesNovos !== undefined ? est.metaClientesNovos : padrao.novos;
                        const valCadastrados = est.metaClientesCadastrados !== undefined ? est.metaClientesCadastrados : padrao.cadastrados;
                        const valBalcao = est.metaEntradaBalcao !== undefined ? est.metaEntradaBalcao : padrao.balcao;
                        const valPromo = est.metaEntradaPromo !== undefined ? est.metaEntradaPromo : padrao.promo;
                        const valVip = est.metaEntradaVip !== undefined ? est.metaEntradaVip : padrao.vip;
                        const valSite = est.metaEntradaSite !== undefined ? est.metaEntradaSite : padrao.site;

                        return (
                           <div key={idx} className={`p-4 rounded flex flex-col gap-4 border ${isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/10"}`}>

                              <h4 className="font-oswald text-lg text-[#d10a0a] uppercase tracking-wider border-b border-white/5 pb-1">{dia}</h4>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                                 <div>
                                     <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-1 block">Meta Financeira (R$)</label>
                                     <input type="number" value={est.metaFinanceira !== undefined ? est.metaFinanceira : (padrao.metaFinanceira || '')} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, metaFinanceira: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder={String(padrao.metaFinanceira || '0')} />
                                 </div>
                                 <div>
                                     <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-1 block">Meta de Clientes</label>
                                     <input type="number" value={est.metaClientes !== undefined ? est.metaClientes : (padrao.metaClientes || '')} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, metaClientes: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder={String(padrao.metaClientes || '0')} />
                                 </div>
                                 <div>
                                     <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-1 block">Ticket Méd. Entrada (R$)</label>
                                     <input type="number" value={est.ticketEntrada || ''} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, ticketEntrada: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="0" />
                                 </div>
                                 <div>
                                     <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-1 block">Ticket Méd. Consumo (R$)</label>
                                     <input type="number" value={est.ticketConsumo || ''} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, ticketConsumo: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="0" />
                                 </div>
                                 <div>
                                     <label className="font-oswald text-[10px] uppercase tracking-widest text-gray-500 mb-1 block">% Crescimento</label>
                                     <input type="number" value={est.crescimento || ''} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, crescimento: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="0" />
                                 </div>
                              </div>

                              <div className={`p-3 rounded border flex flex-col gap-3 ${isLight ? "bg-white border-slate-200 shadow-sm" : "bg-black/30 border-white/5"}`}>

                                 <h5 className="font-oswald text-xs uppercase text-gray-400 tracking-wider">Metas Detalhadas (Clientes & Entradas)</h5>
                                 <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                                    <div>
                                        <label className="font-oswald text-[9px] uppercase tracking-widest text-gray-500 mb-1 block">Clientes Novos</label>
                                        <input type="number" value={valNovos} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, metaClientesNovos: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="0" />
                                    </div>
                                    <div>
                                        <label className="font-oswald text-[9px] uppercase tracking-widest text-gray-500 mb-1 block">Clientes Cadastrados</label>
                                        <input type="number" value={valCadastrados} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, metaClientesCadastrados: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="0" />
                                    </div>
                                    <div>
                                        <label className="font-oswald text-[9px] uppercase tracking-widest text-gray-500 mb-1 block">Entrada Balcão</label>
                                        <input type="number" value={valBalcao} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, metaEntradaBalcao: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="0" />
                                    </div>
                                    <div>
                                        <label className="font-oswald text-[9px] uppercase tracking-widest text-gray-500 mb-1 block">Entrada Promo</label>
                                        <input type="number" value={valPromo} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, metaEntradaPromo: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="0" />
                                    </div>
                                    <div>
                                        <label className="font-oswald text-[9px] uppercase tracking-widest text-gray-500 mb-1 block">Entrada VIP</label>
                                        <input type="number" value={valVip} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, metaEntradaVip: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="0" />
                                    </div>
                                    <div>
                                        <label className="font-oswald text-[9px] uppercase tracking-widest text-gray-500 mb-1 block">Entrada Site (Antecipada)</label>
                                        <input type="number" value={valSite} onChange={e => setEstimativas({...estimativas, [idx.toString()]: {...est, metaEntradaSite: Number(e.target.value)}})} className={`w-full p-2 text-sm rounded outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"}`} placeholder="0" />
                                    </div>
                                 </div>
                              </div>
                           </div>
                        );
                     })}
                  </div>
                  
                  <div className="flex justify-end pt-6 mt-6 border-t border-white/10">
                     <SaveButton label="Salvar Estimativas" />
                  </div>
               </div>
            );
          case 'produtos':
             return <PDVProdutosConsolidado />;
          case 'drive':
             return <PDVDrive />;
          case 'promocoes':
             return <PDVPromocoesManager />;
          case 'historico_acoes':
             return (
                <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
                   <div className="flex justify-between items-center mb-6 border-b border-white/5 pb-4">
                      <div>
                         <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a]">Auditoria & Histórico de Ações</h3>
                         <p className="text-gray-400 text-xs mt-1">Log completo de movimentações realizadas no caixa, check-ins, check-outs e transferências com capacidade de restauração.</p>
                      </div>
                      <button 
                         onClick={fetchLogs} 
                         disabled={logsLoading}
                         className={`font-oswald text-xs uppercase tracking-widest px-4 py-2 rounded transition-colors border ${isLight ? "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800" : "bg-white/5 hover:bg-white/10 border-white/10 text-white"}`}
                      >
                         {logsLoading ? "Carregando..." : "Atualizar Logs"}
                      </button>
                   </div>

                   {logsLoading ? (
                      <p className="text-gray-500 text-center py-10">Carregando histórico...</p>
                   ) : logs.length === 0 ? (
                      <p className="text-gray-500 text-center py-10">Nenhuma ação registrada no histórico.</p>
                   ) : (
                      <div className="overflow-x-auto">
                         <table className="w-full text-left border-collapse text-sm">
                            <thead>
                               <tr className={`border-b uppercase text-xs tracking-wider ${isLight ? "bg-slate-100 border-slate-200 text-slate-700" : "border-white/10 text-gray-500"}`}>

                                  <th className="py-3 px-2">Data/Hora</th>
                                  <th className="py-3 px-2">Ação</th>
                                  <th className="py-3 px-2">Operador</th>
                                  <th className="py-3 px-2">Detalhes</th>
                                  <th className="py-3 px-2 text-center">Status</th>
                                  <th className="py-3 px-2 text-right">Restauração</th>
                               </tr>
                            </thead>
                            <tbody>
                               {logs.map((log) => {
                                  const details = log.detalhes || log;
                                  const tipo = log.tipoAcao || log.type;
                                  const isRestored = log.status === 'restaurado';
                                  const dateStr = new Date(log.timestamp || log.dataHora).toLocaleString('pt-BR');
                                  
                                  let labelAcao = tipo || 'Ação';
                                  let colorAcao = 'text-white';
                                  
                                  const actionMap: Record<string, { label: string; color: string }> = {
                                    checkout: { label: 'Checkout', color: 'text-green-400' },
                                    checkin: { label: 'Check-in', color: 'text-blue-400' },
                                    transfer_comanda: { label: 'Transferência', color: 'text-yellow-400' },
                                    transferencia: { label: 'Transferência', color: 'text-yellow-400' },
                                    fechamento_caixa: { label: 'Fechamento de Caixa', color: 'text-purple-400' },
                                    fechamento_caixa_auditoria: { label: 'Fechamento de Caixa', color: 'text-purple-400' },
                                    abertura_caixa: { label: 'Abertura de Caixa', color: 'text-cyan-400' },
                                    restaurar_caixa: { label: 'Restauração de Caixa', color: 'text-cyan-300' },
                                    cadastro_cliente: { label: 'Cadastro de Cliente', color: 'text-indigo-400' },
                                    atualizacao_crm: { label: 'Atualização CRM', color: 'text-indigo-300' },
                                    adicionar_item: { label: 'Item Adicionado', color: 'text-emerald-400' },
                                    remover_item: { label: 'Item Removido', color: 'text-red-400' },
                                    validacao_reserva: { label: 'Validação de Reserva', color: 'text-violet-400' },
                                    dar_baixa_reserva: { label: 'Baixa em Reserva', color: 'text-pink-400' },
                                    abertura_comanda_manual: { label: 'Comanda Manual', color: 'text-sky-400' },
                                  };
                                  if (tipo && actionMap[tipo]) {
                                    labelAcao = actionMap[tipo].label;
                                    colorAcao = actionMap[tipo].color;
                                  }

                                  let detalhesStr = '';
                                  if (tipo === 'checkout') {
                                     detalhesStr = `Comanda ${details.armarioNumero} (${details.clienteNome || 'S/N'}) - R$ ${Number(details.totalPago || 0).toFixed(2).replace('.',',')} - ${details.formaPagamento}`;
                                  } else if (tipo === 'checkin') {
                                     detalhesStr = `Armário ${details.armarioNumero} (${details.clienteNome || 'S/N'}) - ${details.ingresso?.tipo || details.tipoIngresso || 'Entrada'}`;
                                  } else if (tipo === 'transfer_comanda' || tipo === 'transferencia') {
                                     detalhesStr = `Armário ${details.armarioAntigo} -> ${details.armarioNovo} (${details.clienteNome || 'S/N'})`;
                                  } else if (tipo === 'fechamento_caixa' || tipo === 'fechamento_caixa_auditoria') {
                                     detalhesStr = `Fechamento (${(typeof details.evento === 'object' ? (details.evento?.title || details.evento?.nome) : details.evento) || 'Turno'}) - Total: R$ ${Number(details.faturamentoTotal || details.faturamentoLiquido || 0).toFixed(2).replace('.',',')} - Resp: ${details.responsavelFechamento || details.usuario || log.usuario || 'Operador'}`;
                                  } else if (tipo === 'abertura_caixa' || tipo === 'restaurar_caixa') {
                                     detalhesStr = `Evento: ${(typeof details.evento === 'object' ? (details.evento?.title || details.evento?.nome) : details.evento) || 'N/A'} - Funcionário: ${details.funcionario || details.usuario || 'Operador'} - Troco: R$ ${Number(details.valorInicial || 0).toFixed(2).replace('.',',')}`;
                                  } else if (tipo === 'cadastro_cliente' || tipo === 'atualizacao_crm') {
                                     detalhesStr = `${details.clienteNome || details.nome || 'Desconhecido'} | WhatsApp: ${details.whatsapp || 'N/A'} | Email: ${details.email || 'N/A'}`;
                                  } else if (tipo === 'adicionar_item') {
                                     detalhesStr = `Armário ${details.armarioNumero} (${details.clienteNome || 'S/N'}) - ${details.produto || 'Item'} x${details.qtd || 1} = R$ ${Number(details.valor || 0).toFixed(2).replace('.',',')}`;
                                  } else if (tipo === 'remover_item') {
                                     detalhesStr = `Armário ${details.armarioNumero} (${details.clienteNome || 'S/N'}) - Removido: ${details.produto || 'Item'}`;
                                  } else if (tipo === 'validacao_reserva') {
                                     detalhesStr = `Armário ${details.armarioNumero} - Voucher ${details.codigoSite || details.voucher || 'N/A'} - Cliente: ${details.clienteNome || 'S/N'}`;
                                  } else if (tipo === 'dar_baixa_reserva') {
                                     detalhesStr = `Armário ${details.armarioNumero || 'N/A'} - Voucher ${details.codigoSite || 'N/A'}`;
                                  } else if (tipo === 'abertura_comanda_manual') {
                                     detalhesStr = `Armário ${details.armarioNumero} - ${details.clienteNome || 'S/N'} | ${details.tipoIngresso || 'Manual'}`;
                                  } else {
                                     detalhesStr = typeof details === 'object' ? JSON.stringify(details) : String(details);
                                  }

                                  return (
                                     <tr key={log.id} className={`border-b transition-colors ${isLight ? "border-slate-100 hover:bg-slate-50 text-slate-800" : "border-white/5 hover:bg-white/5 text-gray-300"}`}>

                                        <td className="py-3 px-2 font-mono text-xs">{dateStr}</td>
                                        <td className={`py-3 px-2 font-oswald uppercase text-xs tracking-wider ${colorAcao}`}>{labelAcao}</td>
                                        <td className="py-3 px-2 text-gray-300">{log.usuario || log.operador || 'Operador'}</td>
                                        <td className="py-3 px-2 text-gray-400 max-w-xs truncate" title={detalhesStr}>{detalhesStr}</td>
                                        <td className="py-3 px-2 text-center">
                                           {isRestored ? (
                                              <span className="text-[10px] uppercase font-oswald bg-red-950/50 text-red-400 border border-red-500/20 px-2 py-0.5 rounded">Desfeita</span>
                                           ) : (
                                              <span className="text-[10px] uppercase font-oswald bg-green-950/50 text-green-400 border border-green-500/20 px-2 py-0.5 rounded">Ativa</span>
                                           )}
                                        </td>
                                        <td className="py-3 px-2 text-right">
                                           {isRestored ? (
                                              <span className="text-gray-500 text-xs font-oswald uppercase">Restaurado</span>
                                           ) : isSupport ? (
                                              <button 
                                                 onClick={() => handleRestaurarAcao(log)}
                                                 className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/30 font-oswald text-[10px] uppercase tracking-wider px-3 py-1.5 rounded transition-all"
                                              >
                                                 Restaurar
                                              </button>
                                           ) : (
                                              <span className="text-gray-600 text-xs italic font-barlow">Apenas Suporte</span>
                                           )}
                                        </td>
                                     </tr>
                                  );
                               })}
                            </tbody>
                         </table>
                      </div>
                   )}
                </div>
             );
     }
  };

  if (loading && !entradas.length) {
     return <div className="p-10 text-white">Carregando configurações...</div>;
  }

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 p-2">
      <div className={`flex justify-between items-center p-6 rounded border shadow-md transition-colors ${isLight ? "bg-white border-2 border-[#d10a0a]/40 text-slate-800 shadow-sm" : "bg-black border-white/5 text-white"}`}>
        <div>
          <h2 className={`font-oswald md:font-alfa font-bold text-3xl uppercase tracking-wider mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>Configurações PDV</h2>
          <p className={`font-barlow text-sm ${isLight ? "text-slate-500" : "text-gray-400"}`}>Gerenciamento central das operações, produtos, armários e regras do PDV.</p>
        </div>

      </div>

      {!activeConfig ? (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {configs.map(c => (
               <button 
                  key={c.id} 
                  onClick={() => setActiveConfig(c.id)}
                  className={`p-6 rounded transition-all text-left flex flex-col justify-between border shadow-sm ${isLight ? "bg-white border-2 border-[#d10a0a]/40 hover:border-[#d10a0a] hover:bg-indigo-50/40 text-slate-800" : "bg-black border-white/10 hover:border-[#d10a0a]/50 text-white"}`}
               >
                  <h3 className="font-oswald uppercase tracking-widest text-[#d10a0a] mb-2">{c.title}</h3>
                  <p className={`font-barlow text-sm ${isLight ? "text-slate-500" : "text-gray-400"}`}>{c.desc}</p>
               </button>
            ))}
         </div>
      ) : (
         <div className={`flex-1 w-full p-6 border rounded min-h-[600px] shadow-sm transition-colors ${isLight ? "bg-white border-2 border-[#d10a0a]/40 text-slate-800" : "bg-black/50 border-white/5 text-white"}`}>
            <button 
               onClick={() => setActiveConfig(null)} 
               className={`mb-6 flex items-center gap-2 font-oswald uppercase tracking-widest text-sm transition-colors px-4 py-2 rounded-full w-fit ${isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-white/5 text-gray-400 hover:text-white"}`}

            >
               <ArrowLeft size={16} /> Voltar para o menu
            </button>
            {renderConfigContent()}
         </div>
      )}
    </div>
  );
}
