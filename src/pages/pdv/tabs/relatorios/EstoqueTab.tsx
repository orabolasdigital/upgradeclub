import React, { useState, useMemo } from 'react';
import { TabProps } from './types';
import { FileCsv, Calendar, Warning, CheckCircle, Package, ArrowClockwise, TrendUp, Funnel, MagnifyingGlass, ArrowSquareOut } from '@phosphor-icons/react';
import { 
  MESES_NOMES, 
  getMetricasEstoqueSazonal, 
  getDemandaPorDiaSemana, 
  buscarHistoricoProduto,
  HISTORICO_PRODUTOS_BAR
} from '../../../../data/historicoProdutosBar';

export function EstoqueTab({ data, onNavigateToBar }: TabProps & { onNavigateToBar?: () => void }) {
  // Mês selecionado para análise de estoque sazonal (padrão: mês vigente)
  const mesAtualHoje = new Date().getMonth() + 1;
  const [selectedMes, setSelectedMes] = useState<number>(mesAtualHoje);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<'todos' | 'critico' | 'atencao' | 'ok'>('todos');
  const [activeSubTab, setActiveSubTab] = useState<'sazonal' | 'dias' | 'giro'>('sazonal');

  // Cálculos dinâmicos por produto para o mês selecionado
  const produtosComMetricas = useMemo(() => {
    return (data.allProdutos || []).map(p => {
      const estq = Number(p.estoqueAtual ?? p.estoque ?? 0);
      const custo = Number(p.custo || 0);
      const venda = Number(p.venda ?? p.precoVenda ?? 0);
      
      // Obter métricas sazonais do mês selecionado
      const metricasSaz = getMetricasEstoqueSazonal(
        p.nome, 
        selectedMes, 
        Number(p.estoqueMinimo || 1), 
        Number(p.estoqueMaximo || 10)
      );

      const minSemanal = metricasSaz.estoqueMinimoSemanal;
      const maxMensal = metricasSaz.estoqueMaximoMensal;

      // Status
      let status: 'critico' | 'atencao' | 'ok' | 'pleno' = 'ok';
      if (estq <= 0) {
        status = 'critico';
      } else if (estq < minSemanal) {
        status = 'atencao';
      } else if (estq >= maxMensal) {
        status = 'pleno';
      }

      // Cobertura estimada em semanas (baseada no consumo semanal esperado)
      const consumoSemanal = minSemanal > 0 ? minSemanal : 1;
      const coberturaSemanas = Number((estq / consumoSemanal).toFixed(1));

      // Sugestão de reposição para cobrir a semana
      const reporSemana = Math.max(0, minSemanal - estq);

      // Sugestão de compra para cobrir o mês
      const comprarMes = Math.max(0, maxMensal - estq);

      // Demanda diária
      const demandaDias = getDemandaPorDiaSemana(p.nome);

      return {
        ...p,
        estoqueAtual: estq,
        custo,
        venda,
        minSemanal,
        maxMensal,
        metricasSaz,
        status,
        coberturaSemanas,
        reporSemana,
        comprarMes,
        demandaDias
      };
    });
  }, [data.allProdutos, selectedMes]);

  // Métricas consolidadas do estoque
  const metrics = useMemo(() => {
    let valorFinanceiro = 0;
    let quantidadeTotal = 0;
    let produtosZerados = 0;
    let produtosAbaixoMinSemanal = 0;
    let totalReporSemana = 0;
    let totalComprarMes = 0;
    let custoTotalCompraMes = 0;

    produtosComMetricas.forEach(p => {
      valorFinanceiro += (p.estoqueAtual * p.custo);
      quantidadeTotal += p.estoqueAtual;

      if (p.estoqueAtual <= 0) {
        produtosZerados++;
      }
      if (p.estoqueAtual < p.minSemanal) {
        produtosAbaixoMinSemanal++;
      }
      
      totalReporSemana += p.reporSemana;
      totalComprarMes += p.comprarMes;
      custoTotalCompraMes += (p.comprarMes * p.custo);
    });

    // Giro de vendas no período do relatório
    const vendasMap: Record<string, { qtd: number; fat: number }> = {};
    (data.comandas || []).forEach(c => {
      if (c.status === 'paga' || c.status === 'fechada') {
        (c.items || []).forEach((it: any) => {
          if (!vendasMap[it.name]) vendasMap[it.name] = { qtd: 0, fat: 0 };
          vendasMap[it.name].qtd += (it.quantity || 1);
          vendasMap[it.name].fat += ((it.price || 0) * (it.quantity || 1));
        });
      }
    });

    let produtosSemGiro = 0;
    produtosComMetricas.forEach(p => {
      if (!vendasMap[p.nome]) {
        produtosSemGiro++;
      }
    });

    const maisVendidos = Object.entries(vendasMap)
      .map(([nome, v]) => ({ nome, ...v }))
      .sort((a, b) => b.qtd - a.qtd)
      .slice(0, 10);

    return {
      valorFinanceiro,
      quantidadeTotal,
      produtosZerados,
      produtosAbaixoMinSemanal,
      totalReporSemana,
      totalComprarMes,
      custoTotalCompraMes,
      produtosSemGiro,
      maisVendidos
    };
  }, [produtosComMetricas, data.comandas]);

  // Produtos filtrados para exibição na tabela
  const filteredProdutos = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return produtosComMetricas.filter(p => {
      const matchSearch = !term || 
        p.nome?.toLowerCase().includes(term) || 
        p.categoria?.toLowerCase().includes(term) ||
        p.codigo?.toLowerCase().includes(term);

      if (!matchSearch) return false;

      if (filterStatus === 'critico') return p.status === 'critico';
      if (filterStatus === 'atencao') return p.status === 'atencao' || p.status === 'critico';
      if (filterStatus === 'ok') return p.status === 'ok' || p.status === 'pleno';

      return true;
    });
  }, [produtosComMetricas, searchTerm, filterStatus]);

  // Exportar posição completa e sazonal em CSV
  const handleExport = () => {
    const mesNome = MESES_NOMES[selectedMes - 1];
    let csv = `RELATORIO DE ESTOQUE E SAZONALIDADE - UPGRADE CLUB\n`;
    csv += `Mes de Referencia: ${mesNome} (Mes ${selectedMes})\n`;
    csv += `Data de Extracao: ${new Date().toLocaleString('pt-BR')}\n\n`;
    csv += `CODIGO;PRODUTO;CATEGORIA;ESTOQUE ATUAL;MIN SEMANAL (${mesNome});MAX MENSAL (${mesNome});STATUS;COBERTURA (SEM);REPOR SEMANA;COMPRAR MES;CUSTO UNIT;VALOR ESTOQUE;HISTORICO 5 ANOS MES\n`;

    produtosComMetricas.forEach(p => {
      const valEstoque = (p.estoqueAtual * p.custo).toFixed(2);
      const histMes = p.metricasSaz.totalHistorico5Anos;
      csv += `${p.codigo || ''};"${p.nome}";"${p.categoria || 'Geral'}";${p.estoqueAtual};${p.minSemanal};${p.maxMensal};${p.status.toUpperCase()};${p.coberturaSemanas};${p.reporSemana};${p.comprarMes};${p.custo.toFixed(2)};${valEstoque};${histMes}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `estoque_sazonal_${mesNome.toLowerCase()}_${new Date().getTime()}.csv`;
    a.click();
  };

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
      
      {/* CABEÇALHO COM SELETOR DE MÊS INTELIGENTE E AÇÕES */}
      <div className="bg-[#111] border border-white/10 rounded-xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00bdae] animate-pulse"></span>
            <h2 className="font-oswald text-xl text-white uppercase tracking-wider flex items-center gap-2">
              Inteligência de Estoque Multianual (2022 a 2026)
            </h2>
            <span className="bg-[#3b4cff]/20 text-[#3b4cff] border border-[#3b4cff]/30 text-[10px] font-bold px-2 py-0.5 rounded font-oswald uppercase">
              Consolidado 5 Anos
            </span>
          </div>
          <p className="text-gray-400 text-xs mt-1">
            <strong>Estoque Mínimo</strong> = Demanda semanal necessária para a operação | 
            <strong className="ml-1">Estoque Máximo</strong> = Consumo mensal médio histórico daquele mês.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-between lg:justify-end">
          {/* Seletor de Meses */}
          <div className="flex items-center gap-1 bg-black/40 border border-white/10 p-1 rounded-lg overflow-x-auto max-w-full">
            <Calendar size={16} className="text-[#d10a0a] ml-2 mr-1 shrink-0" />
            <select
              value={selectedMes}
              onChange={(e) => setSelectedMes(Number(e.target.value))}
              className="bg-transparent text-white font-oswald text-xs uppercase px-2 py-1 outline-none cursor-pointer"
            >
              {MESES_NOMES.map((nome, idx) => {
                const mesNum = idx + 1;
                return (
                  <option key={mesNum} value={mesNum} className="bg-[#111] text-white">
                    {nome} {mesNum === mesAtualHoje ? '(Mês Vigente)' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Botão de Atalho para o Bar (onde os itens podem ser editados) */}
          <button 
            type="button"
            onClick={() => {
              if (onNavigateToBar) {
                onNavigateToBar();
              } else if (data.onNavigateToBar) {
                data.onNavigateToBar();
              } else if (typeof window !== 'undefined') {
                const barBtn = document.querySelector('[data-tab="bar"]') as HTMLElement;
                if (barBtn) barBtn.click();
              }
            }}
            className="bg-transparent border border-[#d10a0a] hover:bg-[#d10a0a] hover:text-white text-[#d10a0a] font-oswald tracking-widest text-xs px-4 py-2 rounded-lg uppercase font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer shadow-lg shadow-[#d10a0a]/10"
            title="Ir para a configuração do Bar para editar produtos, preços e estoque"
          >
            <ArrowSquareOut size={16} /> Editar Itens no Bar
          </button>

          <button 
            onClick={handleExport} 
            className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald tracking-widest text-xs px-4 py-2 rounded-lg uppercase font-bold transition-colors flex items-center gap-2 shrink-0 shadow-lg shadow-[#d10a0a]/10 cursor-pointer"
          >
            <FileCsv size={16} /> Exportar Posição & Sazonalidade (CSV)
          </button>
        </div>
      </div>

      {/* CARDS DE KPIS CONSOLIDADOS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#111] p-5 rounded-xl border border-white/10 hover:border-white/20 transition-colors">
          <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-1">Valor Financeiro (Custo)</h3>
          <div className="text-2xl font-alfa text-[#00bdae]">
            R$ {metrics.valorFinanceiro.toFixed(2).replace('.', ',')}
          </div>
          <p className="text-[11px] text-gray-500 mt-1">Capital total imobilizado</p>
        </div>

        <div className="bg-[#111] p-5 rounded-xl border border-white/10 hover:border-white/20 transition-colors">
          <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-1">Itens em Estoque</h3>
          <div className="text-2xl font-alfa text-white">{metrics.quantidadeTotal} un.</div>
          <p className="text-[11px] text-gray-500 mt-1">{produtosComMetricas.length} produtos cadastrados</p>
        </div>

        <div className="bg-[#111] p-5 rounded-xl border border-red-500/30 hover:border-red-500/50 transition-colors">
          <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-1">Produtos Zerados</h3>
          <div className="text-2xl font-alfa text-red-500">{metrics.produtosZerados}</div>
          <p className="text-[11px] text-red-400/80 mt-1">Risco imediato de ruptura</p>
        </div>

        <div className="bg-[#111] p-5 rounded-xl border border-yellow-500/30 hover:border-yellow-500/50 transition-colors">
          <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-1">
            Abaixo do Mín. Semanal
          </h3>
          <div className="text-2xl font-alfa text-yellow-500">{metrics.produtosAbaixoMinSemanal}</div>
          <p className="text-[11px] text-yellow-400/80 mt-1">Repor {metrics.totalReporSemana} un. p/ a semana</p>
        </div>

        <div className="bg-[#111] p-5 rounded-xl border border-blue-500/30 hover:border-blue-500/50 transition-colors">
          <h3 className="font-oswald uppercase text-gray-400 text-xs tracking-widest mb-1">
            Meta Mês ({MESES_NOMES[selectedMes - 1]})
          </h3>
          <div className="text-2xl font-alfa text-blue-400">
            {metrics.totalComprarMes} un.
          </div>
          <p className="text-[11px] text-blue-400/80 mt-1">
            R$ {metrics.custoTotalCompraMes.toFixed(2).replace('.', ',')} para cobrir o mês
          </p>
        </div>
      </div>

      {/* ABAS SECUNDÁRIAS */}
      <div className="flex border-b border-white/10 gap-2">
        <button
          onClick={() => setActiveSubTab('sazonal')}
          className={`font-oswald uppercase tracking-wider text-xs px-4 py-2 border-b-2 transition-colors ${
            activeSubTab === 'sazonal'
              ? 'border-[#d10a0a] text-[#d10a0a] font-bold'
              : 'border-transparent text-gray-400 hover:text-white'
          }`}
        >
          📊 Posição & Sazonalidade ({MESES_NOMES[selectedMes - 1]})
        </button>
        <button
          onClick={() => setActiveSubTab('dias')}
          className={`font-oswald uppercase tracking-wider text-xs px-4 py-2 border-b-2 transition-colors ${
            activeSubTab === 'dias'
              ? 'border-[#d10a0a] text-[#d10a0a] font-bold'
              : 'border-transparent text-gray-400 hover:text-white'
          }`}
        >
          📅 Previsão de Consumo por Dia da Semana
        </button>
        <button
          onClick={() => setActiveSubTab('giro')}
          className={`font-oswald uppercase tracking-wider text-xs px-4 py-2 border-b-2 transition-colors ${
            activeSubTab === 'giro'
              ? 'border-[#d10a0a] text-[#d10a0a] font-bold'
              : 'border-transparent text-gray-400 hover:text-white'
          }`}
        >
          ⚡ Giro & Vendas do Período
        </button>
      </div>

      {/* CONTEÚDO DA SUB-ABA 1: SAZONALIDADE */}
      {activeSubTab === 'sazonal' && (
        <div className="flex flex-col gap-4">
          
          {/* BARRA DE FILTRO E BUSCA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#111] p-3 rounded-lg border border-white/10">
            <div className="relative w-full sm:w-80">
              <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar produto por nome ou categoria..."
                className="w-full bg-black/40 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-[#d10a0a]"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-gray-500 font-oswald uppercase shrink-0">Filtrar:</span>
              <div className="flex gap-1 overflow-x-auto w-full sm:w-auto">
                <button
                  onClick={() => setFilterStatus('todos')}
                  className={`px-3 py-1.5 rounded text-xs font-oswald uppercase transition-colors shrink-0 ${
                    filterStatus === 'todos' ? 'bg-white text-black font-bold' : 'bg-white/5 text-gray-400 hover:text-white'
                  }`}
                >
                  Todos ({produtosComMetricas.length})
                </button>
                <button
                  onClick={() => setFilterStatus('critico')}
                  className={`px-3 py-1.5 rounded text-xs font-oswald uppercase transition-colors shrink-0 ${
                    filterStatus === 'critico' ? 'bg-red-500 text-white font-bold' : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                  }`}
                >
                  Zerados ({metrics.produtosZerados})
                </button>
                <button
                  onClick={() => setFilterStatus('atencao')}
                  className={`px-3 py-1.5 rounded text-xs font-oswald uppercase transition-colors shrink-0 ${
                    filterStatus === 'atencao' ? 'bg-yellow-500 text-black font-bold' : 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20'
                  }`}
                >
                  Abaixo da Semana ({metrics.produtosAbaixoMinSemanal})
                </button>
                <button
                  onClick={() => setFilterStatus('ok')}
                  className={`px-3 py-1.5 rounded text-xs font-oswald uppercase transition-colors shrink-0 ${
                    filterStatus === 'ok' ? 'bg-green-500 text-black font-bold' : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
                  }`}
                >
                  Abastecidos
                </button>
              </div>
            </div>
          </div>

          {/* TABELA DE POSIÇÃO E METAS SAZONAIS */}
          <div className="bg-[#111] border border-white/10 rounded-xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto max-h-[600px] custom-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-black/60 border-b border-white/10 text-gray-400 font-oswald uppercase tracking-wider sticky top-0 z-10 backdrop-blur-sm">
                    <th className="py-3 px-4">Produto</th>
                    <th className="py-3 px-3 text-center">Estoque Atual</th>
                    <th className="py-3 px-3 text-center">
                      <span className="text-[#d10a0a]">Mín. Semanal</span>
                      <span className="block text-[9px] text-gray-500 font-normal">Meta Semana</span>
                    </th>
                    <th className="py-3 px-3 text-center">
                      <span className="text-blue-400">Máx. Mensal</span>
                      <span className="block text-[9px] text-gray-500 font-normal">Meta Mês</span>
                    </th>
                    <th className="py-3 px-3 text-center">Cobertura</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-center">Repor Semana</th>
                    <th className="py-3 px-3 text-center">Comprar Mês</th>
                    <th className="py-3 px-4 text-right">Histórico 5y ({MESES_NOMES[selectedMes - 1]})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredProdutos.map((p) => {
                    const isZero = p.estoqueAtual <= 0;
                    const isLow = p.estoqueAtual < p.minSemanal;
                    const isPleno = p.estoqueAtual >= p.maxMensal;

                    return (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-oswald text-sm font-medium text-white">{p.nome}</p>
                          <p className="text-[10px] text-gray-500 font-barlow">
                            {p.categoria || 'Geral'} {p.codigo ? `• Cód: ${p.codigo}` : ''}
                          </p>
                        </td>

                        <td className="py-3 px-3 text-center">
                          <span className={`font-mono text-sm font-bold px-2 py-0.5 rounded ${
                            isZero 
                              ? 'bg-red-500/20 text-red-500 border border-red-500/30' 
                              : isLow 
                              ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' 
                              : 'text-white'
                          }`}>
                            {p.estoqueAtual} un.
                          </span>
                        </td>

                        <td className="py-3 px-3 text-center font-mono font-medium text-[#d10a0a]">
                          {p.minSemanal} un.
                        </td>

                        <td className="py-3 px-3 text-center font-mono font-medium text-blue-400">
                          {p.maxMensal} un.
                        </td>

                        <td className="py-3 px-3 text-center">
                          <span className={`font-mono font-bold ${
                            p.coberturaSemanas < 1 ? 'text-red-400' : p.coberturaSemanas < 2 ? 'text-yellow-400' : 'text-green-400'
                          }`}>
                            {p.coberturaSemanas} sem.
                          </span>
                        </td>

                        <td className="py-3 px-3 text-center">
                          {isZero ? (
                            <span className="bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded text-[10px] font-oswald uppercase font-bold">
                              Zerado
                            </span>
                          ) : isLow ? (
                            <span className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 px-2 py-0.5 rounded text-[10px] font-oswald uppercase font-bold">
                              Repor Semana
                            </span>
                          ) : isPleno ? (
                            <span className="bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded text-[10px] font-oswald uppercase font-bold">
                              Abastecido Pleno
                            </span>
                          ) : (
                            <span className="bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded text-[10px] font-oswald uppercase font-bold">
                              Coberto
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-center font-mono">
                          {p.reporSemana > 0 ? (
                            <span className="text-yellow-400 font-bold">+{p.reporSemana} un.</span>
                          ) : (
                            <span className="text-gray-500">N/D</span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-center font-mono">
                          {p.comprarMes > 0 ? (
                            <span className="text-blue-400 font-bold">+{p.comprarMes} un.</span>
                          ) : (
                            <span className="text-gray-500">N/D</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <span className="font-mono text-gray-300 font-bold">
                            {p.metricasSaz.totalHistorico5Anos} un.
                          </span>
                          <span className="block text-[10px] text-gray-500">
                            Média: {p.metricasSaz.mediaMensal}/mês
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredProdutos.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-gray-500 font-oswald uppercase tracking-wider">
                        Nenhum produto encontrado com os filtros selecionados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA SUB-ABA 2: DEMANDA POR DIA DA SEMANA */}
      {activeSubTab === 'dias' && (
        <div className="flex flex-col gap-4">
          <div className="bg-[#111] p-4 rounded-xl border border-white/10">
            <h3 className="font-oswald text-base text-white uppercase tracking-wider mb-1 flex items-center gap-2">
              <span>📅</span> Previsão Semanal por Dia de Operação (Regra Upgrade Club)
            </h3>
            <p className="text-xs text-gray-400">
              Distribuição oficial considerando o rateio operacional: 
              <span className="text-[#3b4cff] font-bold ml-1">Segunda-feira transferida para Domingo</span> e 
              <span className="text-amber-400 font-bold ml-1">Terça-feira rateada igualmente entre Quarta e Quinta</span>.
            </p>
          </div>

          <div className="bg-[#111] border border-white/10 rounded-xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto max-h-[600px] custom-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-black/60 border-b border-white/10 text-gray-400 font-oswald uppercase tracking-wider sticky top-0 z-10 backdrop-blur-sm">
                    <th className="py-3 px-4">Produto</th>
                    <th className="py-3 px-3 text-center">Quarta (Hot Men)</th>
                    <th className="py-3 px-3 text-center">Quinta (Stank Gear)</th>
                    <th className="py-3 px-3 text-center text-[#3b4cff]">Sexta (Temáticas)</th>
                    <th className="py-3 px-3 text-center text-[#d10a0a]">Sábado (Mega Festas)</th>
                    <th className="py-3 px-3 text-center text-amber-500">Domingo (Matinê/Day)</th>
                    <th className="py-3 px-4 text-right font-bold text-white">Média Semanal Prevista</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {produtosComMetricas.filter(p => p.minSemanal > 0 || p.demandaDias.totalSemana > 0).map(p => {
                    const d = p.demandaDias;
                    return (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-oswald text-sm font-medium text-white">{p.nome}</p>
                          <p className="text-[10px] text-gray-500">{p.categoria}</p>
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-gray-300">
                          {d.qua > 0 ? `${d.qua} un.` : 'N/D'}
                        </td>
                        <td className="py-3 px-3 text-center font-mono text-gray-300">
                          {d.qui > 0 ? `${d.qui} un.` : 'N/D'}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-medium text-[#3b4cff]">
                          {d.sex > 0 ? `${d.sex} un.` : 'N/D'}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-[#d10a0a]">
                          {d.sab > 0 ? `${d.sab} un.` : 'N/D'}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-medium text-amber-500">
                          {d.dom > 0 ? `${d.dom} un.` : 'N/D'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-white">
                          {p.minSemanal} un./sem
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA SUB-ABA 3: GIRO & VENDAS */}
      {activeSubTab === 'giro' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#111] p-6 rounded-xl border border-white/10 shadow-lg">
            <h3 className="font-oswald uppercase text-white tracking-widest mb-4 flex items-center gap-2">
              <TrendUp size={18} className="text-[#d10a0a]" />
              Giro: Produtos Mais Vendidos no Período
            </h3>
            <div className="flex flex-col gap-2">
              {metrics.maisVendidos.map((p, idx) => (
                <div key={idx} className="flex justify-between items-center border-b border-white/5 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full bg-white/10 text-white font-mono text-xs flex items-center justify-center font-bold">
                      {idx + 1}
                    </span>
                    <span className="text-gray-300 text-sm font-medium">{p.nome}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#d10a0a] font-mono font-bold text-sm">{p.qtd} un.</span>
                    <span className="block text-[10px] text-gray-500 font-mono">
                      R$ {p.fat.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>
              ))}
              {metrics.maisVendidos.length === 0 && (
                <div className="text-gray-500 text-sm py-4 text-center">Sem vendas registradas no período selecionado.</div>
              )}
            </div>
          </div>

          <div className="bg-[#111] p-6 rounded-xl border border-white/10 shadow-lg flex flex-col">
            <h3 className="font-oswald uppercase text-white tracking-widest mb-4 flex items-center gap-2">
              <Warning size={18} className="text-yellow-500" />
              Atenção Imediata: Estoque Abaixo do Mínimo Semanal
            </h3>
            <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto custom-scrollbar pr-1">
              {produtosComMetricas.filter(p => p.status === 'critico' || p.status === 'atencao').map(p => {
                const isZero = p.estoqueAtual <= 0;
                return (
                  <div key={p.id} className="flex justify-between items-center border-b border-white/5 py-2.5">
                    <div>
                      <p className="text-gray-200 text-sm font-medium">{p.nome}</p>
                      <p className="text-[10px] text-gray-500 font-barlow">
                        Mínimo Semanal Recomendado: <strong className="text-[#d10a0a]">{p.minSemanal} un.</strong> | Máx Mês: {p.maxMensal} un.
                      </p>
                    </div>
                    <div className="text-right">
                      <div className={`font-mono font-bold text-sm ${isZero ? 'text-red-500' : 'text-yellow-500'}`}>
                        {p.estoqueAtual} un.
                      </div>
                      <div className="text-[10px] text-yellow-400/90 font-mono">
                        Comprar +{p.reporSemana} un.
                      </div>
                    </div>
                  </div>
                );
              })}
              {produtosComMetricas.filter(p => p.status === 'critico' || p.status === 'atencao').length === 0 && (
                <div className="text-green-500 text-sm py-4 text-center flex items-center justify-center gap-2">
                  <CheckCircle size={16} /> Todos os produtos estão com estoque semanal coberto!
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
