import React from 'react';
import { TabProps } from './types';
import { FileCsv, Warning, CheckCircle } from '@phosphor-icons/react';
import { parseDateAny } from '../../../../utils/dateUtils';

export function DivergenciasTab({ data }: TabProps) {
  // Buscar divergências no período selecionado ou geral se o período for amplo
  const caixasFonte = data.caixas.length > 0 ? data.caixas : data.allCaixas;

  const divergencias = caixasFonte
    .filter(c => c.hasDivergence || Math.abs((c.diffDinheiro || 0) + (c.diffMaquininha || 0)) > 0.01)
    .sort((a,b) => parseDateAny(b.dataFechamento).getTime() - parseDateAny(a.dataFechamento).getTime());

  const handleExport = () => {
      let csv = "DATA;OPERADOR;VALOR ESPERADO;VALOR INFORMADO;DIFERENCA;JUSTIFICATIVA\n";
      divergencias.forEach(c => {
          const sist = ((c.totalDinheiroSistema || 0) + (c.totalMaquininhaSistema || 0)).toFixed(2);
          const inf = ((c.totalDinheiroInformado || 0) + (c.totalMaquininhaInformado || 0)).toFixed(2);
          const diff = ((c.diffDinheiro || 0) + (c.diffMaquininha || 0)).toFixed(2);
          csv += `${parseDateAny(c.dataFechamento).toLocaleString('pt-BR')};${c.funcionario || c.usuarioNome || 'Operador'};R$ ${sist};R$ ${inf};R$ ${diff};${c.justificativaDivergencia || 'Sem observações'}\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a'); 
      a.href = url; 
      a.download = 'divergencias_fechamentos_caixa.csv'; 
      a.click();
  };

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       <div className="bg-[#111] p-4 rounded border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
             <div className={`p-2.5 rounded-full ${divergencias.length > 0 ? 'bg-red-500/10 text-red-400 border border-red-500/30' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'}`}>
                {divergencias.length > 0 ? <Warning size={24} /> : <CheckCircle size={24} />}
             </div>
             <div>
                <h3 className="font-oswald text-base uppercase tracking-widest text-white">
                   Auditoria de Fechamentos de Caixa
                </h3>
                <p className="text-xs text-gray-400">
                   {divergencias.length > 0 
                     ? `${divergencias.length} fechamento(s) com divergência de valores entre sistema e informado.`
                     : 'Nenhuma divergência encontrada. Todos os caixas fechados bateram perfeitamente!'}
                </p>
             </div>
          </div>

          {divergencias.length > 0 && (
             <button 
               onClick={handleExport} 
               className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald tracking-widest text-xs px-4 py-2.5 rounded uppercase font-bold transition-colors flex items-center gap-2 cursor-pointer self-start md:self-auto"
             >
                <FileCsv size={16} /> Exportar CSV
             </button>
          )}
       </div>

       <div className="bg-[#111] border border-white/10 rounded overflow-hidden shadow-xl">
          <div className="max-h-[70vh] overflow-y-auto custom-scrollbar">
             <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-black text-[#d10a0a] uppercase tracking-widest text-xs font-oswald border-b border-white/10 sticky top-0 z-10 whitespace-nowrap">
                   <tr>
                      <th className="p-4">Data / Hora Fechamento</th>
                      <th className="p-4">Operador do Caixa</th>
                      <th className="p-4 text-right">Valor Sistema</th>
                      <th className="p-4 text-right">Valor Informado</th>
                      <th className="p-4 text-right">Diferença</th>
                      <th className="p-4">Status & Justificativa</th>
                   </tr>
                </thead>
                <tbody>
                   {divergencias.map(c => {
                       const sist = Number(c.totalDinheiroSistema || 0) + Number(c.totalMaquininhaSistema || 0);
                       const inf = Number(c.totalDinheiroInformado || 0) + Number(c.totalMaquininhaInformado || 0);
                       const diff = Number(c.diffDinheiro || 0) + Number(c.diffMaquininha || 0);
                       const isFalta = diff < 0;

                       return (
                          <tr key={c.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                             <td className="p-4 whitespace-nowrap font-mono text-xs text-gray-400">
                                {parseDateAny(c.dataFechamento).toLocaleString('pt-BR')}
                             </td>
                             <td className="p-4 whitespace-nowrap text-white font-medium">
                                {c.funcionario || c.usuarioNome || 'Operador Balcão'}
                             </td>
                             <td className="p-4 text-right whitespace-nowrap text-gray-400 font-mono">
                                R$ {sist.toFixed(2).replace('.',',')}
                             </td>
                             <td className="p-4 text-right whitespace-nowrap text-gray-400 font-mono">
                                R$ {inf.toFixed(2).replace('.',',')}
                             </td>
                             <td className={`p-4 text-right whitespace-nowrap font-bold font-mono ${isFalta ? 'text-red-500' : 'text-yellow-400'}`}>
                                {isFalta ? `- R$ ${Math.abs(diff).toFixed(2).replace('.',',')}` : `+ R$ ${diff.toFixed(2).replace('.',',')}`}
                             </td>
                             <td className="p-4">
                                <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider mb-1 ${isFalta ? 'bg-red-500/20 text-red-400 border border-red-500/40' : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'}`}>
                                   {isFalta ? 'Falta em Caixa' : 'Sobra em Caixa'}
                                </span>
                                <div className="text-gray-400 text-xs mt-0.5">
                                   {c.justificativaDivergencia || 'Sem observações registradas.'}
                                </div>
                             </td>
                          </tr>
                       );
                   })}
                   {divergencias.length === 0 && (
                      <tr>
                         <td colSpan={6} className="p-12 text-center text-gray-500">
                            <CheckCircle size={32} className="mx-auto text-emerald-500 mb-2" />
                            Nenhuma divergência registrada no histórico. Todos os caixas fecharam conferidos!
                         </td>
                      </tr>
                   )}
                </tbody>
             </table>
          </div>
       </div>
    </div>
  );
}
