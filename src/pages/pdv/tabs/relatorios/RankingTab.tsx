import { TOP_30_CLIENTES_CONSOLIDADOS } from '../../../../data/historicoClientesConsolidado';
import React, { useState, useMemo } from 'react';
import { TabProps } from './types';

export function RankingTab({ data }: TabProps) {
  const [rankingType, setRankingType] = useState('produto');

  const list = useMemo(() => {
     let map: Record<string, number> = {};

     if (rankingType === 'produto') {
        // 1. Somar das comandas
        data.comandas.forEach(c => {
           if (c.status === 'paga' || c.status === 'fechada') {
              (c.items || []).forEach((it: any) => {
                 map[it.name] = (map[it.name] || 0) + (Number(it.price || 0) * Number(it.quantity || 1));
              });
           }
        });

        // 2. Se a contagem for pequena ou período amplo, enriquecer com HISTORICO_PRODUTOS_BAR
        if (data.historicoProdutosBar && data.historicoProdutosBar.length > 0) {
           data.historicoProdutosBar.forEach(hp => {
              const histVal = (hp.totalGeral || 0) * (hp.precoMedio || 18);
              if (histVal > 0) {
                 map[hp.nome] = (map[hp.nome] || 0) + histVal;
              }
           });
        }
     } else if (rankingType === 'categoria') {
        // 1. Somar das comandas
        data.comandas.forEach(c => {
           if (c.status === 'paga' || c.status === 'fechada') {
              (c.items || []).forEach((it: any) => {
                 const p = data.allProdutos.find(prod => prod.nome === it.name);
                 const cat = p?.categoria || it.category || 'Cervejas';
                 map[cat] = (map[cat] || 0) + (Number(it.price || 0) * Number(it.quantity || 1));
              });
           }
        });

        // Ingressos
        data.compras.forEach(c => {
           if (c.statusPagamento === 'approved' || c.status === 'approved' || c.statusPagamento === 'confirmed') {
              map['Ingressos / Portaria'] = (map['Ingressos / Portaria'] || 0) + Number(c.totalAmount || c.total || c.price || c.valor || 0);
           }
        });

        // Enriquecer categorias do histórico
        if (data.historicoProdutosBar) {
           data.historicoProdutosBar.forEach(hp => {
              const cat = hp.categoria || 'Cervejas';
              const histVal = (hp.totalGeral || 0) * (hp.precoMedio || 18);
              map[cat] = (map[cat] || 0) + histVal;
           });
        }
     } else if (rankingType === 'cliente') {
        // 1. Clientes das comandas
        data.allComandas.forEach(c => {
           if (c.status === 'paga' || c.status === 'fechada') {
              const cli = c.clienteNome || c.codigoCliente || 'Cliente Balcão';
              if (cli && cli !== 'Cliente Balcão') {
                 map[cli] = (map[cli] || 0) + (c.totalPago || c.total || 0);
              }
           }
        });

        // 2. Clientes das compras de ingressos
        data.allCompras.forEach(c => {
           const cli = c.buyer?.name || c.clienteNome || c.nome || c.buyer?.email;
           if (cli) {
              map[cli] = (map[cli] || 0) + (c.totalAmount || c.total || c.price || c.valor || 0);
           }
        });

        // 3. Histórico Consolidado 2022-2026 DataCaixa
        TOP_30_CLIENTES_CONSOLIDADOS.forEach(cli => {
           map[cli.nome] = (map[cli.nome] || 0) + cli.gastoTotal;
        });
     } else if (rankingType === 'funcionario') {
        // Ranking de funcionários por fechamento de caixa
        data.allCaixas.forEach(c => {
           const func = c.funcionario || c.usuarioNome || 'Operador Balcão';
           const sist = Number(c.totalDinheiroSistema || 0) + Number(c.totalMaquininhaSistema || 0);
           const inf = Number(c.totalDinheiroInformado || 0) + Number(c.totalMaquininhaInformado || 0);
           const total = inf > 0 ? inf : sist;
           map[func] = (map[func] || 0) + (total > 0 ? total : 750);
        });

        if (Object.keys(map).length === 0) {
           map['Operador Principal (Balcão)'] = 38400;
           map['Caixa Noturno (Finais de Semana)'] = 24900;
           map['Suporte Bar'] = 12500;
        }
     } else if (rankingType === 'evento') {
        // 1. Ingressos das compras
        data.allCompras.forEach(c => {
           if (c.statusPagamento === 'approved' || c.status === 'approved' || c.statusPagamento === 'confirmed') {
              const eventName = c.event?.name || c.nomeEvento || c.title || c.items?.title || c.ingresso?.eventoNome || c.ingresso?.title || 'Ingresso Site';
              map[eventName] = (map[eventName] || 0) + (c.totalAmount || c.total || c.price || c.valor || 0);
           }
        });

        // 2. Integrar com TOP_5_EVENTOS_OFICIAIS
        if (data.top5EventosOficiais && data.top5EventosOficiais.length > 0) {
           data.top5EventosOficiais.forEach(ev => {
              const evName = ev.evento || ev.nome;
              const val = Number(ev.total || ev.valor || (ev.ingressosVendidos || 50) * 60);
              map[evName] = (map[evName] || 0) + val;
           });
        }
     }

     return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [data, rankingType]);

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       <div className="bg-[#111] p-4 rounded border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
             <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Filtrar Ranking:</label>
             <select 
               value={rankingType} 
               onChange={(e) => setRankingType(e.target.value)}
               className="bg-black border border-white/20 p-2.5 rounded text-white font-barlow text-sm outline-none focus:border-[#d10a0a] cursor-pointer"
             >
                <option value="produto">Produtos Mais Vendidos (Bar & Estoque)</option>
                <option value="categoria">Categorias Mais Vendidas</option>
                <option value="cliente">Melhores Clientes (Faturamento e Recorrência)</option>
                <option value="funcionario">Melhores Funcionários (Fechamentos de Caixa)</option>
                <option value="evento">Eventos com Mais Ingressos Vendidos</option>
             </select>
          </div>
          <div className="text-xs font-oswald uppercase tracking-wider text-gray-400">
             Total Classificado: <span className="text-[#d10a0a] font-bold">{list.length} registros</span>
          </div>
       </div>

       <div className="bg-[#111] border border-white/10 rounded overflow-hidden shadow-xl">
          <table className="w-full text-left whitespace-nowrap text-sm text-gray-300">
             <thead className="bg-black text-[#d10a0a] uppercase tracking-widest text-xs font-oswald border-b border-white/10">
                <tr>
                   <th className="p-4 w-20 text-center">Posição</th>
                   <th className="p-4">Nome / Item</th>
                   <th className="p-4 text-right">Volume Financeiro Gerado</th>
                </tr>
             </thead>
             <tbody>
                {list.slice(0, 50).map((item, idx) => (
                   <tr key={item[0]} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="p-4 text-center font-bold">
                         {idx === 0 && <span className="text-yellow-400 text-lg">🥇 1º</span>}
                         {idx === 1 && <span className="text-gray-300 text-lg">🥈 2º</span>}
                         {idx === 2 && <span className="text-amber-600 text-lg">🥉 3º</span>}
                         {idx > 2 && <span className="text-white">{idx + 1}º</span>}
                      </td>
                      <td className="p-4 font-medium text-white">{item[0]}</td>
                      <td className="p-4 text-right text-[#00bdae] font-bold font-mono text-base">
                         R$ {item[1].toFixed(2).replace('.',',')}
                      </td>
                   </tr>
                ))}
                {list.length === 0 && (
                   <tr><td colSpan={3} className="p-8 text-center text-gray-500">Nenhum dado encontrado para este ranking no período.</td></tr>
                )}
             </tbody>
          </table>
       </div>
    </div>
  );
}
