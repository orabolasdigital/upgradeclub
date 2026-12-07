import React, { useMemo, useState } from 'react';
import { TabProps } from './types';
import { FileCsv, ChartLineUp, ChartBar, Coins, CreditCard, Table } from '@phosphor-icons/react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';
import { parseDateAny } from '../../../../utils/dateUtils';
import { 
  HISTORICO_MEIOS_PAGAMENTO_POR_ANO, 
  RESUMO_MEIOS_PAGAMENTO_5_ANOS, 
  RANKING_MEIOS_PAGAMENTO_5_ANOS,
  getChartDataMeiosPagamentoAnual,
  getChartDataMeiosPagamentoMesAMes,
  formatarBRL 
} from '../../../../data/historicoFaturamento';

export function FaturamentoTab({ data }: TabProps) {
  const [viewMode, setViewMode] = useState<'faturamento_geral' | 'meios_pagamento'>('faturamento_geral');
  const [anoMeios, setAnoMeios] = useState<'2026' | '2025' | '2024' | '2023' | '2022' | 'todos'>('todos');
  const [chartType, setChartType] = useState<'linhas' | 'barras'>('linhas');

  // 1. Dados mês a mês do histórico consolidado (2022, 2023, 2024 e 2026)
  const monthlyData = useMemo(() => {
    if (!data.historicoMeses || data.historicoMeses.length === 0) return [];

    return data.historicoMeses.map((m: any) => ({
      mes: m.mesAbrev || m.mesNome,
      '2022': m.faturamento2022 || 0,
      '2023': m.faturamento2023 || 0,
      '2024': m.faturamento2024 || 0,
      '2026': m.faturamento2026 || 0
    }));
  }, [data.historicoMeses]);

  // 2. Dados de composição anual (Entradas vs Bar)
  const composicaoData = useMemo(() => {
    if (!data.composicaoAnual || data.composicaoAnual.length === 0) return [];

    return data.composicaoAnual.map((item: any) => ({
      ano: String(item.ano),
      'Ingressos / Portaria': item.entradas || 0,
      'Bar / Consumação': item.barEProdutos || 0,
      Total: item.totalClassificado || 0
    }));
  }, [data.composicaoAnual]);

  // 3. Faturamento diário do período selecionado
  const dailyData = useMemo(() => {
    const aggr: Record<string, { count: number; fat: number }> = {};
    
    const getComandaDateStr = (c: any) => c.dataPagamento || c.dataFechamento || c.dataHora || c.createdAt || c.updatedAt;
    const getCaixaDateStr = (cx: any) => cx.dataFechamento || cx.dataAbertura || cx.createdAt || cx.updatedAt;

    data.caixas.forEach(cx => {
       const key = parseDateAny(getCaixaDateStr(cx)).toLocaleDateString('pt-BR');
       const inf = Number(cx.totalDinheiroInformado || 0) + Number(cx.totalMaquininhaInformado || 0);
       const sist = Number(cx.totalDinheiroSistema || 0) + Number(cx.totalMaquininhaSistema || 0);
       const val = inf > 0 ? inf : sist;
       if (!aggr[key]) aggr[key] = { fat: 0, count: 0 };
       aggr[key].fat += val;
       aggr[key].count += 1;
    });

    data.comandas.forEach(c => {
       if (c.status === 'paga' || c.status === 'fechada') {
         const key = parseDateAny(getComandaDateStr(c)).toLocaleDateString('pt-BR');
         if (!aggr[key]) aggr[key] = { fat: 0, count: 0 };
         aggr[key].fat += (c.totalPago || c.total || 0);
         aggr[key].count += 1;
       }
    });

    return Object.entries(aggr)
      .map(([periodo, v]) => ({ periodo, ...v }))
      .sort((a,b) => parseDateAny(b.periodo.split('/').reverse().join('-')).getTime() - parseDateAny(a.periodo.split('/').reverse().join('-')).getTime());
  }, [data.caixas, data.comandas]);

    const handleExportMeiosCSV = () => {
    let csv = "ANO;MES;CREDITO;DEBITO;PIX_TRANSF;DINHEIRO;SITE_ANTECIPADO;TOTAL\n";
    const anos = ['2022', '2023', '2024', '2025', '2026'] as const;
    anos.forEach(ano => {
      const dataAno = HISTORICO_MEIOS_PAGAMENTO_POR_ANO[ano];
      if (dataAno) {
        dataAno.meses.forEach(m => {
          csv += `${ano};${m.mesNome};${m.credito.toFixed(2)};${m.debito.toFixed(2)};${m.pix.toFixed(2)};${m.dinheiro.toFixed(2)};${m.siteAntecipado.toFixed(2)};${m.totalMes.toFixed(2)}\n`;
        });
      }
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'historico_meios_pagamento_2022_2026.csv';
    a.click();
  };

  const handleExportCSV = () => {
    let csv = "MES;2022 (R$);2023 (R$);2024 (R$);2026 (R$)\n";
    monthlyData.forEach(m => {
      csv += `${m.mes};${m['2022'].toFixed(2)};${m['2023'].toFixed(2)};${m['2024'].toFixed(2)};${m['2026'].toFixed(2)}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'historico_faturamento_2022_2026.csv';
    a.click();
  };

  return (
    <div className="flex flex-col gap-8 font-barlow animate-in fade-in">
       {/* SELETOR DE MODO DE RELATÓRIO */}
       <div className="flex bg-black p-1.5 rounded-xl border border-white/10 w-fit">
          <button
            onClick={() => setViewMode('faturamento_geral')}
            className={`px-4 py-2 rounded-lg font-oswald text-xs uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer ${
              viewMode === 'faturamento_geral' ? 'bg-[#d10a0a] text-white font-bold' : 'text-gray-400 hover:text-white'
            }`}
          >
             <ChartLineUp size={16} /> Faturamento & Curvas Anuais
          </button>
          <button
            onClick={() => setViewMode('meios_pagamento')}
            className={`px-4 py-2 rounded-lg font-oswald text-xs uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer ${
              viewMode === 'meios_pagamento' ? 'bg-[#d10a0a] text-white font-bold' : 'text-gray-400 hover:text-white'
            }`}
          >
             <CreditCard size={16} /> Meios de Pagamento (2022 a 2026)
          </button>
       </div>
       {/* Controles do Gráfico */}
       <div className="bg-[#111] p-4 rounded border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
             <span className="font-oswald text-xs uppercase tracking-widest text-gray-400">Tipo de Visualização:</span>
             <button
               onClick={() => setChartType('linhas')}
               className={`px-3 py-1.5 rounded font-oswald text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                 chartType === 'linhas' ? 'bg-[#d10a0a] text-white font-bold' : 'bg-black text-gray-400 hover:text-white border border-white/10'
               }`}
             >
                <ChartLineUp size={16} /> Linhas
             </button>
             <button
               onClick={() => setChartType('barras')}
               className={`px-3 py-1.5 rounded font-oswald text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                 chartType === 'barras' ? 'bg-[#d10a0a] text-white font-bold' : 'bg-black text-gray-400 hover:text-white border border-white/10'
               }`}
             >
                <ChartBar size={16} /> Barras
             </button>
          </div>

          <button
             onClick={handleExportCSV}
             className="px-4 py-2 bg-[#d10a0a] text-white font-oswald font-bold uppercase tracking-widest text-xs hover:bg-[#b00808] transition-colors rounded flex items-center gap-2 self-start md:self-auto cursor-pointer"
          >
             <FileCsv size={16} /> Exportar Histórico CSV
          </button>
       </div>

       {/* GRÁFICO 1: EVOLUÇÃO COMPARATIVA MÊS A MÊS (2022, 2023, 2024 e 2026) */}
       <div className="bg-[#111] p-6 rounded border border-white/10 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b border-white/10">
             <div>
                <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a] flex items-center gap-2">
                   <ChartLineUp size={20} /> Evolução Histórica de Faturamento (2022 a 2026)
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                   Estudo consolidado dos fechamentos oficiais mês a mês (DataCaixa e Balcão PDV).
                </p>
             </div>
             <div className="flex items-center gap-4 text-xs font-oswald uppercase tracking-wider text-gray-400 mt-2 md:mt-0">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#3b82f6]"></span> 2022</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#10b981]"></span> 2023</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#f59e0b]"></span> 2024</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-[#d10a0a]"></span> 2026</span>
             </div>
          </div>

          <div className="w-full h-80">
             <ResponsiveContainer width="100%" height="100%">
                {chartType === 'linhas' ? (
                   <LineChart data={monthlyData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                      <XAxis dataKey="mes" stroke="#888" tick={{ fill: '#888', fontSize: 12 }} />
                      <YAxis stroke="#888" tick={{ fill: '#888', fontSize: 12 }} tickFormatter={(val) => `R$ ${(val/1000).toFixed(0)}k`} />
                      <Tooltip formatter={(value: any) => [`R$ ${Number(value).toFixed(2).replace('.', ',')}`, '']} contentStyle={{ backgroundColor: '#000', borderColor: '#333', borderRadius: 4 }} />
                      <Legend />
                      <Line type="monotone" dataKey="2022" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="2023" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="2024" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="2026" stroke="#d10a0a" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 7 }} />
                   </LineChart>
                ) : (
                   <BarChart data={monthlyData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                      <XAxis dataKey="mes" stroke="#888" tick={{ fill: '#888', fontSize: 12 }} />
                      <YAxis stroke="#888" tick={{ fill: '#888', fontSize: 12 }} tickFormatter={(val) => `R$ ${(val/1000).toFixed(0)}k`} />
                      <Tooltip formatter={(value: any) => [`R$ ${Number(value).toFixed(2).replace('.', ',')}`, '']} contentStyle={{ backgroundColor: '#000', borderColor: '#333', borderRadius: 4 }} />
                      <Legend />
                      <Bar dataKey="2022" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="2023" fill="#10b981" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="2024" fill="#f59e0b" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="2026" fill="#d10a0a" radius={[2, 2, 0, 0]} />
                   </BarChart>
                )}
             </ResponsiveContainer>
          </div>
       </div>

       {/* GRÁFICO 2: COMPOSIÇÃO DA RECEITA (ENTRADAS VS BAR) POR ANO */}
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#111] p-6 rounded border border-white/10 shadow-xl">
             <h3 className="font-oswald text-base uppercase tracking-widest text-white mb-2 flex items-center gap-2">
                <Coins size={18} className="text-[#d10a0a]" /> Composição de Receita por Ano (Entradas vs Bar)
             </h3>
             <p className="text-xs text-gray-400 mb-6">
                Proporção média histórica: Ingressos (~66%) e Consumo no Bar (~34%).
             </p>
             <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={composicaoData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                      <XAxis dataKey="ano" stroke="#888" tick={{ fill: '#888', fontSize: 12 }} />
                      <YAxis stroke="#888" tick={{ fill: '#888', fontSize: 12 }} tickFormatter={(val) => `R$ ${(val/1000).toFixed(0)}k`} />
                      <Tooltip formatter={(value: any) => `R$ ${Number(value).toFixed(2).replace('.', ',')}`} contentStyle={{ backgroundColor: '#000', borderColor: '#333' }} />
                      <Legend />
                      <Bar dataKey="Ingressos / Portaria" fill="#d10a0a" stackId="a" />
                      <Bar dataKey="Bar / Consumação" fill="#00bdae" stackId="a" />
                   </BarChart>
                </ResponsiveContainer>
             </div>
          </div>

          {/* TABELA CONSOLIDADA RESUMIDA */}
          <div className="bg-[#111] p-6 rounded border border-white/10 shadow-xl flex flex-col">
             <h3 className="font-oswald text-base uppercase tracking-widest text-white mb-4">
                Resumo Anual Consolidado (5 Anos)
             </h3>
             <div className="flex-1 overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-300">
                   <thead className="bg-black text-[#d10a0a] uppercase tracking-widest text-xs font-oswald border-b border-white/10">
                      <tr>
                         <th className="p-3">Ano</th>
                         <th className="p-3 text-right">Faturamento Total</th>
                         <th className="p-3 text-right">Crescimento vs Anterior</th>
                      </tr>
                   </thead>
                   <tbody>
                      <tr className="border-b border-white/5">
                         <td className="p-3 font-bold text-white">2022</td>
                         <td className="p-3 text-right font-mono">R$ 164.887,62</td>
                         <td className="p-3 text-right text-gray-500">-</td>
                      </tr>
                      <tr className="border-b border-white/5">
                         <td className="p-3 font-bold text-white">2023</td>
                         <td className="p-3 text-right font-mono">R$ 243.647,50</td>
                         <td className="p-3 text-right text-emerald-400 font-bold">+47,8%</td>
                      </tr>
                      <tr className="border-b border-white/5">
                         <td className="p-3 font-bold text-white">2024</td>
                         <td className="p-3 text-right font-mono">R$ 244.479,20</td>
                         <td className="p-3 text-right text-emerald-400 font-bold">+0,3%</td>
                      </tr>
                      <tr className="border-b border-white/5 bg-[#d10a0a]/5">
                         <td className="p-3 font-bold text-[#d10a0a]">2026 (Consolidado)</td>
                         <td className="p-3 text-right font-mono font-bold text-[#d10a0a]">R$ 381.164,00</td>
                         <td className="p-3 text-right text-[#00bdae] font-bold">+55,9%</td>
                      </tr>
                   </tbody>
                </table>
             </div>
          </div>
       </div>

       {/* TABELA DETALHADA POR FECHAMENTO / DATA DO PERÍODO SELECIONADO */}
       <div className="bg-[#111] border border-white/10 rounded overflow-hidden shadow-xl">
          <div className="p-4 border-b border-white/10 bg-black flex justify-between items-center">
             <h4 className="font-oswald text-sm uppercase tracking-widest text-white">
                Faturamento Diário no Período Selecionado
             </h4>
             <span className="text-xs text-gray-400 font-oswald uppercase">
                {dailyData.length} dias registrados
             </span>
          </div>
          <div className="max-h-[50vh] overflow-y-auto custom-scrollbar">
             <table className="w-full text-left whitespace-nowrap text-sm text-gray-300">
                <thead className="bg-[#0a0a0a] text-[#d10a0a] uppercase tracking-widest text-xs font-oswald border-b border-white/10 sticky top-0">
                   <tr>
                      <th className="p-4">Data</th>
                      <th className="p-4 text-center">Volume (Fechamentos / Vendas)</th>
                      <th className="p-4 text-right">Faturamento Bruto</th>
                   </tr>
                </thead>
                <tbody>
                   {dailyData.map((item) => (
                      <tr key={item.periodo} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                         <td className="p-4 font-bold text-white">{item.periodo}</td>
                         <td className="p-4 text-center font-mono">{item.count}</td>
                         <td className="p-4 text-right text-[#00bdae] font-bold font-mono">R$ {item.fat.toFixed(2).replace('.',',')}</td>
                      </tr>
                   ))}
                   {dailyData.length === 0 && (
                      <tr><td colSpan={3} className="text-center p-8 text-gray-500">Nenhum faturamento registrado no período selecionado.</td></tr>
                   )}
                </tbody>
             </table>
          </div>
       </div>
    </div>
  );
}
