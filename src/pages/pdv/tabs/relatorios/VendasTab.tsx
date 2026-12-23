import React, { useState, useMemo } from 'react';
import { TabProps } from './types';
import { parseDateAny } from '../../../../utils/dateUtils';
import { FileCsv } from '@phosphor-icons/react';

export function VendasTab({ data }: TabProps) {
  const [filterType, setFilterType] = useState('comanda');
  const [tipoIngressoFilter, setTipoIngressoFilter] = useState('todos');
  
  const list = useMemo(() => {
     let map: any[] = [];
     
     const getComandaDateStr = (c: any) => c.dataPagamento || c.dataFechamento || c.dataHora || c.createdAt || c.updatedAt;
     const getCompraDateStr = (c: any) => c.dataHora || c.dataCompra || c.createdAt || c.timestamp;

     if (filterType === 'comanda') {
         // Comandas do Bar
         const comandasFechadas = (data.comandas.length > 0 ? data.comandas : data.allComandas)
           .filter(c => c.status === 'paga' || c.status === 'fechada');

         map = comandasFechadas.map(c => {
             const dtStr = getComandaDateStr(c);
             const cliente = c.clienteNome || c.codigoCliente || 'Cliente Balcão';
             return {
                 id: c.id,
                 data: parseDateAny(dtStr).toLocaleString('pt-BR'),
                 tipo: 'Comanda / Bar',
                 descricao: `Comanda ${c.codigoCliente || c.id.substring(0,8)} - ${cliente}`,
                 pagamento: c.formaPagamento || 'Cartão',
                 operador: c.operadorFechamento || c.operador || 'Balcão',
                 valor: c.totalPago || c.total || 0,
                 rawDate: dtStr
             };
         });
     } else if (filterType === 'evento') {
         // Ingressos Vendidos com tipos (balcão, antecipado, promo, cortesia, etc.)
         const comprasList = data.compras.length > 0 ? data.compras : data.allCompras;

         const aprovadas = comprasList.filter(c => 
            c.statusPagamento === 'approved' || c.status === 'approved' || c.statusPagamento === 'confirmed'
         );

         map = aprovadas.map(c => {
             const dtStr = getCompraDateStr(c);
             const eventName = c.event?.name || c.nomeEvento || c.title || c.items?.title || c.ingresso?.eventoNome || c.ingresso?.title || 'Ingresso Upgrade Club';
             
             // Identificar tipo de ingresso
             let tipoIng = 'Ingresso Antecipado Site';
             const titleLower = (c.title || c.nomeEvento || c.tipoIngresso || '').toLowerCase();
             if (titleLower.includes('promo')) tipoIng = 'Ingresso Promo';
             else if (titleLower.includes('cortesia') || titleLower.includes('vip')) tipoIng = 'Ingresso Cortesia / VIP';
             else if (titleLower.includes('balc') || titleLower.includes('portaria')) tipoIng = 'Ingresso Portaria / Balcão';
             else if (titleLower.includes('consuma') || titleLower.includes('voucher')) tipoIng = 'Ingresso Voucher Consuma (R$ 30)';

             return {
                 id: c.id,
                 data: parseDateAny(dtStr).toLocaleString('pt-BR'),
                 tipo: tipoIng,
                 descricao: `${eventName} (${tipoIng})`,
                 pagamento: c.formaPagamento || 'Mercado Pago (Online)',
                 operador: c.buyer?.name || c.clienteNome || 'Site Oficial',
                 valor: c.totalAmount || c.total || c.price || c.valor || 50,
                 rawDate: dtStr
             };
         });

         if (tipoIngressoFilter !== 'todos') {
            map = map.filter(item => item.tipo.toLowerCase().includes(tipoIngressoFilter.toLowerCase()));
         }
     } else if (filterType === 'produto') {
         // Itens / Produtos Vendidos
         const comandasParaProdutos = data.comandas.length > 0 ? data.comandas : data.allComandas;

         comandasParaProdutos.forEach(c => {
             if (c.status === 'paga' || c.status === 'fechada') {
                 const dtStr = getComandaDateStr(c);
                 (c.items || []).forEach((it: any) => {
                     map.push({
                         id: `${c.id}-${it.name}`,
                         data: parseDateAny(dtStr).toLocaleString('pt-BR'),
                         tipo: 'Produto Bar',
                         descricao: `${it.quantity}x ${it.name}`,
                         pagamento: c.formaPagamento || 'Cartão',
                         operador: c.operadorFechamento || 'Balcão',
                         valor: (it.price || 0) * (it.quantity || 1),
                         rawDate: dtStr
                     });
                 });
             }
         });
     }

     return map.sort((a, b) => parseDateAny(b.rawDate).getTime() - parseDateAny(a.rawDate).getTime());
  }, [data, filterType, tipoIngressoFilter]);

  const handleExportCSV = () => {
    let csv = "DATA;TIPO;DESCRICAO;FORMA PAGAMENTO;OPERADOR;VALOR (R$)\n";
    list.forEach(item => {
      csv += `${item.data};${item.tipo};${item.descricao};${item.pagamento};${item.operador};${item.valor.toFixed(2)}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vendas_${filterType}.csv`;
    a.click();
  };

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
       <div className="bg-[#111] p-4 rounded border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
          <div className="flex flex-wrap items-center gap-4">
             <div className="flex items-center gap-2">
                <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Tipo de Venda:</label>
                <select 
                  value={filterType} 
                  onChange={(e) => setFilterType(e.target.value)}
                  className="bg-black border border-white/20 p-2.5 rounded text-white font-barlow text-sm outline-none focus:border-[#d10a0a] cursor-pointer"
                >
                   <option value="comanda">Comandas (Bar)</option>
                   <option value="evento">Ingressos Vendidos (Tipos de Entrada)</option>
                   <option value="produto">Itens / Produtos Vendidos</option>
                </select>
             </div>

             {filterType === 'evento' && (
                <div className="flex items-center gap-2 animate-in fade-in">
                   <label className="text-xs font-oswald text-gray-400 uppercase tracking-widest">Tipo de Ingresso:</label>
                   <select 
                     value={tipoIngressoFilter} 
                     onChange={(e) => setTipoIngressoFilter(e.target.value)}
                     className="bg-black border border-[#d10a0a]/40 p-2.5 rounded text-white font-barlow text-sm outline-none focus:border-[#d10a0a] cursor-pointer"
                   >
                      <option value="todos">Todos os Tipos</option>
                      <option value="antecipado">Ingresso Antecipado Site</option>
                      <option value="balc">Ingresso Portaria / Balcão</option>
                      <option value="promo">Ingresso Promo</option>
                      <option value="cortesia">Ingresso Cortesia / VIP</option>
                      <option value="voucher">Voucher Consuma (R$ 30)</option>
                   </select>
                </div>
             )}
          </div>

          <button
             onClick={handleExportCSV}
             className="px-4 py-2 bg-[#d10a0a] text-white font-oswald font-bold uppercase tracking-widest text-xs hover:bg-[#b00808] transition-colors rounded flex items-center gap-2 self-start md:self-auto cursor-pointer"
          >
             <FileCsv size={16} /> Exportar Vendas CSV
          </button>
       </div>

       <div className="bg-[#111] border border-white/10 rounded overflow-hidden shadow-xl">
          <div className="max-h-[65vh] overflow-y-auto custom-scrollbar">
              <table className="w-full text-left whitespace-nowrap text-sm text-gray-300">
                 <thead className="bg-black text-[#d10a0a] uppercase tracking-widest text-xs font-oswald border-b border-white/10 sticky top-0 z-10">
                    <tr>
                       <th className="p-4">Data/Hora</th>
                       <th className="p-4">Tipo de Venda</th>
                       <th className="p-4">Descrição / Evento</th>
                       <th className="p-4">Pagamento</th>
                       <th className="p-4">Operador / Comprador</th>
                       <th className="p-4 text-right">Valor</th>
                    </tr>
                 </thead>
                 <tbody>
                    {list.map((item, idx) => (
                       <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="p-4 text-xs font-mono text-gray-400">{item.data}</td>
                          <td className="p-4">
                             <span className="text-xs font-oswald uppercase px-2 py-0.5 rounded bg-white/5 text-white border border-white/10">
                                {item.tipo}
                             </span>
                          </td>
                          <td className="p-4 max-w-[260px] truncate text-white font-medium" title={item.descricao}>
                             {item.descricao}
                          </td>
                          <td className="p-4 text-xs text-gray-300">{item.pagamento}</td>
                          <td className="p-4 text-xs text-gray-300">{item.operador}</td>
                          <td className="p-4 text-right text-[#00bdae] font-bold font-mono">
                             R$ {item.valor.toFixed(2).replace('.',',')}
                          </td>
                       </tr>
                    ))}
                    {list.length === 0 && (
                       <tr><td colSpan={6} className="p-8 text-center text-gray-500">Nenhuma venda encontrada para o filtro selecionado.</td></tr>
                    )}
                 </tbody>
              </table>
          </div>
       </div>
    </div>
  );
}
