import React, { useState } from 'react';
import { 
  ChartLineUp, 
  Table, 
  TrendUp, 
  Calendar, 
  Info, 
  Sparkle, 
  ArrowUpRight, 
  Coins, 
  FileText,
  CaretDown,
  CaretUp,
  Ticket,
  BeerBottle,
  Wine,
  Percent,
  CheckCircle,
  WarningCircle,
  Users,
  Target,
  Flame,
  ShieldStar,
  Sliders,
  CalendarCheck,
  Globe,
  Tag,
  Crown,
  CreditCard,
  QrCode
} from '@phosphor-icons/react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  HISTORICO_MESES, 
  HISTORICO_ANOS, 
  COMPOSICAO_ANUAL,
  HISTORICO_CATEGORIAS_MES,
  BALCAO_PDV_2026_DETALHE,
  HISTORICO_DIAS_SEMANA,
  HISTORICO_DIAS_ENTRADAS_BAR,
  CORRELACOES_TEMAS,
  MEDIAS_NOITE_2026,
  METAS_DIARIAS_CRESCIMENTO_30,
  calcularMetaInteligenteMes,
  getTicketsMediosMes,
  getChartDataFaturamentoDias,
  getChartDataPublicoDias,
  getChartDataEntradasBarDia,
  HISTORICO_TIPOS_INGRESSO_POR_ANO,
  RESUMO_ANUAL_TIPOS_INGRESSO,
  PARTICIPACAO_CANAIS_2026,
  METAS_PROPORCIONAIS_TIPOS_2026,
  getChartDataTiposIngressosAnual,
  getChartDataTiposIngressosDia,
  METADADOS_HISTORICO, 
  formatarBRL, 
  formatarNumeroBRL,
  getChartDataMesAMes,
  getChartDataCrescimentoAnual,
  getChartDataEntradasVsBar,
  getChartDataMesAMesEntradasBar,
  HISTORICO_MEIOS_PAGAMENTO_POR_ANO,
  RESUMO_MEIOS_PAGAMENTO_5_ANOS,
  RANKING_MEIOS_PAGAMENTO_5_ANOS,
  getChartDataMeiosPagamentoAnual,
  getChartDataMeiosPagamentoMesAMes
} from '../../../../data/historicoFaturamento';

interface PDVHistoricoMetricasProps {
  theme?: 'light' | 'dark';
}

export function PDVHistoricoMetricas({ theme = 'light' }: PDVHistoricoMetricasProps) {
  const isLight = theme === 'light';
  const [subTab, setSubTab] = useState<'tabela' | 'dias_semana' | 'tipos_ingresso' | 'entradas_bar' | 'meios_pagamento' | 'grafico_linhas' | 'grafico_anos'>('tabela');
  const [isExpanded, setIsExpanded] = useState(true);
  const [anoSelecionadoMix, setAnoSelecionadoMix] = useState<'2026' | '2025' | '2024' | '2023' | '2022'>('2026');
  
  // Estado para análise de dias da semana
  const [graficoDiasModo, setGraficoDiasModo] = useState<'faturamento' | 'publico'>('faturamento');
  const [anoDiasMix, setAnoDiasMix] = useState<'2026' | '2025' | '2024' | '2023' | '2022'>('2026');
  const [mesSimulador, setMesSimulador] = useState<number>(new Date().getMonth() + 1);

  // Estado para tipos de ingressos
  const [anoTiposIngresso, setAnoTiposIngresso] = useState<'2026' | '2025' | '2024' | '2023' | '2022'>('2026');
  const [anoMeiosPagamento, setAnoMeiosPagamento] = useState<'2026' | '2025' | '2024' | '2023' | '2022' | 'todos'>('todos');
  const [modoVisualizacaoMeios, setModoVisualizacaoMeios] = useState<'resumo' | 'mes_a_mes'>('resumo');

  const chartDataMeses = getChartDataMesAMes();
  const chartDataAnos = getChartDataCrescimentoAnual();
  const chartDataEntradasBar = getChartDataEntradasVsBar();
  const chartDataMixMeses = getChartDataMesAMesEntradasBar(anoSelecionadoMix);
  
  const chartDataFaturamentoDias = getChartDataFaturamentoDias();
  const chartDataPublicoDias = getChartDataPublicoDias();
  const chartDataEntradasBarDias = getChartDataEntradasBarDia(anoDiasMix);

  const chartDataTiposAnual = getChartDataTiposIngressosAnual();
  const chartDataTiposDia = getChartDataTiposIngressosDia(anoTiposIngresso);

  // Projeção Inteligente de Meta para o Mês Selecionado
  const metaInteligente = calcularMetaInteligenteMes(mesSimulador, 2026);
  const ticketMesSimulado = getTicketsMediosMes(mesSimulador);

  const cardBg = isLight ? 'bg-white border-slate-200 text-slate-900 shadow-sm' : 'bg-[#111] border-white/10 text-white shadow-md';
  const headerBg = isLight ? 'bg-slate-100 text-slate-800' : 'bg-white/5 text-gray-200';
  const borderLight = isLight ? 'border-slate-200' : 'border-white/10';

  const nomesMeses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  return (
    <div className={`w-full rounded-2xl border transition-all ${cardBg} mb-8 overflow-hidden`}>
      {/* CABEÇALHO DO COMPONENTE */}
      <div className={`p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b ${borderLight} ${isLight ? 'bg-slate-50/70' : 'bg-white/[0.02]'}`}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#d10a0a]/15 border border-[#d10a0a]/30 flex items-center justify-center text-[#d10a0a] shrink-0 shadow-[0_0_15px_rgba(209, 10, 10,0.2)]">
            <ChartLineUp size={24} weight="bold" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`font-oswald text-lg md:text-xl uppercase tracking-wider font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Histórico Faturamento (2022 a 2026)
              </h3>
              <span className="text-[10px] font-oswald uppercase tracking-widest px-2 py-0.5 rounded font-bold bg-[#d10a0a] text-white">
                5 ANOS CONSOLIDADOS
              </span>
            </div>
            <p className={`text-xs font-barlow mt-0.5 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
              Inteligência financeira multianual: comparativo mensal, evolução de caixa, dias da semana, canais de ingresso e metas dinâmicas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto flex-wrap">
          {/* BOTÕES DE NAVEGAÇÃO DE ABAS */}
          <div className={`flex p-1 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-100' : 'bg-black/40'} flex-wrap gap-1`}>
            <button
              onClick={() => setSubTab('tabela')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'tabela'
                  ? 'bg-[#d10a0a] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Table size={14} /> Mês a Mês
            </button>
            <button
              onClick={() => setSubTab('dias_semana')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'dias_semana'
                  ? 'bg-[#d10a0a] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <CalendarCheck size={14} weight="bold" /> Dias & Metas
            </button>
            <button
              onClick={() => setSubTab('tipos_ingresso')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'tipos_ingresso'
                  ? 'bg-[#d10a0a] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Ticket size={14} weight="bold" /> Tipos de Ingresso
            </button>
                        <button
              onClick={() => setSubTab('meios_pagamento')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'meios_pagamento'
                  ? 'bg-[#d10a0a] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <CreditCard size={14} /> Meios de Pagamento
            </button>
            <button
              onClick={() => setSubTab('entradas_bar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'entradas_bar'
                  ? 'bg-[#d10a0a] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <BeerBottle size={14} weight="bold" /> Entrada vs Consuma
            </button>
            <button
              onClick={() => setSubTab('grafico_linhas')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'grafico_linhas'
                  ? 'bg-[#d10a0a] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <ChartLineUp size={14} /> Curvas Mensais
            </button>
            <button
              onClick={() => setSubTab('grafico_anos')}
              className={`px-3 py-1.5 rounded-lg text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                subTab === 'grafico_anos'
                  ? 'bg-[#d10a0a] text-white font-bold shadow-sm'
                  : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              <TrendUp size={14} /> Crescimento Anual
            </button>
            
          </div>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className={`p-2 rounded-xl border ${borderLight} hover:bg-white/10 transition-colors text-gray-400 hover:text-white cursor-pointer`}
            title={isExpanded ? "Recolher painel" : "Expandir painel"}
          >
            {isExpanded ? <CaretUp size={18} /> : <CaretDown size={18} />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-5 md:p-6 space-y-6">
          {/* CARDS DE RESUMO ANUAL E METAS */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {HISTORICO_ANOS.map((anoItem) => {
              const is2026 = String(anoItem.ano).includes('2026');
              return (
                <div 
                  key={String(anoItem.ano)} 
                  className={`p-3.5 rounded-xl border ${borderLight} flex flex-col justify-between transition-all ${
                    is2026 
                      ? 'bg-gradient-to-br from-[#d10a0a]/15 via-transparent to-transparent border-[#d10a0a]/40 shadow-sm' 
                      : isLight ? 'bg-slate-50/70' : 'bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-oswald text-xs uppercase tracking-wider ${is2026 ? 'text-[#d10a0a] font-bold' : isLight ? 'text-slate-500' : 'text-gray-400'}`}>
                      {anoItem.ano}
                    </span>
                    {anoItem.crescimentoPercentual !== null && (
                      <span className={`text-[10px] font-barlow font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${
                        anoItem.crescimentoPercentual > 0 
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}>
                        +{anoItem.crescimentoPercentual.toFixed(1)}%
                      </span>
                    )}
                  </div>

                  <div className="mt-2">
                    <div className={`font-oswald text-lg font-bold ${is2026 ? 'text-[#d10a0a]' : isLight ? 'text-slate-900' : 'text-white'}`}>
                      {formatarBRL(anoItem.faturamentoTotal)}
                    </div>
                    {anoItem.variacaoValor !== null && (
                      <div className={`text-[10px] font-barlow mt-0.5 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
                        +{formatarBRL(anoItem.variacaoValor)} vs ano ant.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ABA 1: TABELA COMPARATIVA MÊS A MÊS */}
          {subTab === 'tabela' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-barlow border-collapse">
                <thead>
                  <tr className={`border-b ${borderLight} ${headerBg} font-oswald uppercase text-[11px] tracking-wider`}>
                    <th className="py-2.5 px-3">Mês</th>
                    <th className="py-2.5 px-3 text-right">2022</th>
                    <th className="py-2.5 px-3 text-right">2023</th>
                    <th className="py-2.5 px-3 text-right">2024</th>
                    <th className="py-2.5 px-3 text-right">2025</th>
                    <th className="py-2.5 px-3 text-right text-[#d10a0a]">2026 (Ajustado)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {HISTORICO_MESES.map((m) => {
                    const isMelhor2026 = m.faturamento2026 === 43251.45;
                    return (
                      <tr 
                        key={m.mesNumero} 
                        className="transition-colors hover:bg-white/[0.03]"
                      >
                        <td className="py-2.5 px-3 font-semibold font-oswald text-sm">
                          {m.mesNome}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(m.faturamento2022)}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(m.faturamento2023)}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(m.faturamento2024)}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(m.faturamento2025)}
                        </td>
                        <td className={`py-2.5 px-3 text-right font-bold font-oswald text-sm ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          {formatarBRL(m.faturamento2026)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className={`border-t-2 ${borderLight} font-oswald uppercase text-xs font-bold ${isLight ? 'bg-slate-100' : 'bg-white/5'}`}>
                    <td className="py-3 px-3">Total Anual</td>
                    <td className="py-3 px-3 text-right">{formatarBRL(170610.52)}</td>
                    <td className="py-3 px-3 text-right">{formatarBRL(243317.50)}</td>
                    <td className="py-3 px-3 text-right">{formatarBRL(267152.29)}</td>
                    <td className="py-3 px-3 text-right">{formatarBRL(324587.57)}</td>
                    <td className="py-3 px-3 text-right text-[#d10a0a] text-sm">
                      {formatarBRL(401731.42)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* ABA 2: DIAS DA SEMANA, MÉDIAS POR NOITE & METAS INTELIGENTES */}
          {subTab === 'dias_semana' && (
            <div className="space-y-6">
              {/* CARDS DAS MÉDIAS REAIS POR DIA DA SEMANA (2026) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {/* QUARTA */}
                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase font-bold text-[#d10a0a] flex items-center gap-1">
                      <Flame size={14} weight="fill" /> Quarta-feira
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400">
                      Hot Men
                    </span>
                  </div>
                  <div className="font-oswald text-lg font-bold text-[#d10a0a] mt-2">
                    {formatarBRL(MEDIAS_NOITE_2026.quarta.mediaPorNoite)} <span className="text-xs text-gray-400 font-normal">/noite</span>
                  </div>
                  <div className="text-[11px] font-barlow text-gray-400 mt-1 space-y-0.5">
                    <div>Público Médio: <strong className="text-white font-medium">~7,3 pessoas</strong></div>
                    <div>Ticket Médio: <strong className="text-white font-medium">R$ 77,84</strong></div>
                    <div className="text-[10px] text-gray-500 italic mt-0.5">Herda o público da antiga segunda-feira</div>
                    <div className="pt-1 mt-1 border-t border-white/5 flex items-center justify-between text-[10px]">
                      <span className="text-[#d10a0a] font-bold">🎯 Meta Fixa:</span>
                      <strong className="text-[#d10a0a] font-oswald">{formatarBRL(METAS_DIARIAS_CRESCIMENTO_30[3].metaFinanceira)} • {METAS_DIARIAS_CRESCIMENTO_30[3].metaClientes} clis</strong>
                    </div>
                  </div>
                </div>

                {/* QUINTA */}
                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase font-bold text-amber-500 flex items-center gap-1">
                      <ShieldStar size={14} weight="fill" /> Quinta-feira
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">
                      Stank Gear
                    </span>
                  </div>
                  <div className="font-oswald text-lg font-bold text-amber-500 mt-2">
                    {formatarBRL(MEDIAS_NOITE_2026.quinta.mediaPorNoite)} <span className="text-xs text-gray-400 font-normal">/noite</span>
                  </div>
                  <div className="text-[11px] font-barlow text-gray-400 mt-1 space-y-0.5">
                    <div>Público Médio: <strong className="text-white font-medium">~14,2 pessoas</strong></div>
                    <div>Ticket Médio: <strong className="text-white font-medium">R$ 83,77</strong></div>
                    <div className="text-[10px] text-emerald-400 font-medium mt-0.5">+212% de alta vs 2022</div>
                    <div className="pt-1 mt-1 border-t border-white/5 flex items-center justify-between text-[10px]">
                      <span className="text-amber-500 font-bold">🎯 Meta Fixa:</span>
                      <strong className="text-amber-400 font-oswald">{formatarBRL(METAS_DIARIAS_CRESCIMENTO_30[4].metaFinanceira)} • {METAS_DIARIAS_CRESCIMENTO_30[4].metaClientes} clis</strong>
                    </div>
                  </div>
                </div>

                {/* SEXTA */}
                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase font-bold text-purple-400 flex items-center gap-1">
                      <Wine size={14} weight="fill" /> Sexta-feira
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400">
                      Temáticas
                    </span>
                  </div>
                  <div className="font-oswald text-lg font-bold text-purple-400 mt-2">
                    {formatarBRL(MEDIAS_NOITE_2026.sexta.mediaPorNoite)} <span className="text-xs text-gray-400 font-normal">/noite</span>
                  </div>
                  <div className="text-[11px] font-barlow text-gray-400 mt-1 space-y-0.5">
                    <div>Público Médio: <strong className="text-white font-medium">~16,7 pessoas</strong></div>
                    <div>Ticket Médio: <strong className="text-white font-medium">R$ 89,57</strong></div>
                    <div className="text-[10px] text-gray-500 italic mt-0.5">Abertura do fim de semana</div>
                    <div className="pt-1 mt-1 border-t border-white/5 flex items-center justify-between text-[10px]">
                      <span className="text-purple-400 font-bold">🎯 Meta Fixa:</span>
                      <strong className="text-purple-400 font-oswald">{formatarBRL(METAS_DIARIAS_CRESCIMENTO_30[5].metaFinanceira)} • {METAS_DIARIAS_CRESCIMENTO_30[5].metaClientes} clis</strong>
                    </div>
                  </div>
                </div>

                {/* SÁBADO (DESTAQUE) */}
                <div className={`p-4 rounded-xl border border-[#d10a0a]/50 bg-gradient-to-br from-[#d10a0a]/20 via-transparent to-transparent shadow-md`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase font-bold text-[#d10a0a] flex items-center gap-1">
                      <Sparkle size={14} weight="fill" /> Sábado (Pico)
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#d10a0a] text-white">
                       O Gigante
                    </span>
                  </div>
                  <div className="font-oswald text-lg font-bold text-[#d10a0a] mt-2">
                    {formatarBRL(MEDIAS_NOITE_2026.sabado.mediaPorNoite)} <span className="text-xs text-gray-400 font-normal">/noite</span>
                  </div>
                  <div className="text-[11px] font-barlow text-gray-300 mt-1 space-y-0.5">
                    <div>Público Médio: <strong className="text-[#d10a0a] font-bold">~36,7 pessoas</strong></div>
                    <div>Ticket Médio: <strong className="text-emerald-400 font-bold">R$ 97,20</strong></div>
                    <div className="text-[10px] text-gray-300 font-bold mt-0.5">46,8% do faturamento da casa</div>
                    <div className="pt-1 mt-1 border-t border-white/10 flex items-center justify-between text-[10px]">
                      <span className="text-emerald-400 font-bold">🎯 Meta Fixa:</span>
                      <strong className="text-emerald-400 font-oswald text-xs">{formatarBRL(METAS_DIARIAS_CRESCIMENTO_30[6].metaFinanceira)} • {METAS_DIARIAS_CRESCIMENTO_30[6].metaClientes} clis</strong>
                    </div>
                  </div>
                </div>

                {/* DOMINGO */}
                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase font-bold text-blue-400 flex items-center gap-1">
                      <Calendar size={14} weight="fill" /> Domingo
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400">
                      Matinê / Day
                    </span>
                  </div>
                  <div className="font-oswald text-lg font-bold text-blue-400 mt-2">
                    {formatarBRL(MEDIAS_NOITE_2026.domingo.mediaPorNoite)} <span className="text-xs text-gray-400 font-normal">/noite</span>
                  </div>
                  <div className="text-[11px] font-barlow text-gray-400 mt-1 space-y-0.5">
                    <div>Público Médio: <strong className="text-white font-medium">~20,4 pessoas</strong></div>
                    <div>Ticket Médio: <strong className="text-white font-medium">R$ 82,73</strong></div>
                    <div className="text-[10px] text-blue-400 font-medium mt-0.5">R$ 33,7k em 2026 (Nova Linha)</div>
                    <div className="pt-1 mt-1 border-t border-white/5 flex items-center justify-between text-[10px]">
                      <span className="text-blue-400 font-bold">🎯 Meta Fixa:</span>
                      <strong className="text-blue-400 font-oswald">{formatarBRL(METAS_DIARIAS_CRESCIMENTO_30[0].metaFinanceira)} • {METAS_DIARIAS_CRESCIMENTO_30[0].metaClientes} clis</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* SIMULADOR DE METAS INTELIGENTES DINÂMICAS */}
              <div className={`p-5 rounded-2xl border ${borderLight} ${isLight ? 'bg-gradient-to-r from-indigo-50/50 via-slate-50 to-white' : 'bg-gradient-to-r from-white/[0.03] via-black/40 to-white/[0.02]'} space-y-4`}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Target size={20} className="text-[#d10a0a]" weight="bold" />
                      <h4 className="font-oswald text-base uppercase tracking-wider font-bold">
                        Simulador & Algoritmo de Meta Mensal Dinâmica
                      </h4>
                      <span className="text-[9px] font-oswald uppercase tracking-widest px-2 py-0.5 rounded bg-emerald-500 text-black font-bold">
                        IA PREDITIVA
                      </span>
                    </div>
                    <p className="text-xs font-barlow text-gray-400 mt-0.5">
                      Substitui metas estáticas manuais calculando o potencial exato a partir dos dias do calendário e da sazonalidade histórica.
                    </p>
                  </div>

                  {/* SELETOR DE MÊS */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-barlow text-gray-400">Mês Selecionado:</span>
                    <select
                      value={mesSimulador}
                      onChange={(e) => setMesSimulador(Number(e.target.value))}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-oswald uppercase font-bold cursor-pointer ${
                        isLight ? 'bg-white border-slate-300 text-slate-800' : 'bg-black/60 border-white/20 text-white'
                      }`}
                    >
                      {nomesMeses.map((nome, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          {nome}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* RESULTADO DA PROJEÇÃO INTELIGENTE */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                  <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-white shadow-sm' : 'bg-black/40'}`}>
                    <div className="text-[11px] font-oswald uppercase tracking-wider text-gray-400">
                      Meta de Faturamento Sugerida
                    </div>
                    <div className="font-oswald text-2xl font-bold text-[#d10a0a] mt-1">
                      {formatarBRL(metaInteligente.metaSugeridaFaturamento)}
                    </div>
                    <div className="text-[10px] font-barlow text-gray-400 mt-1">
                      Fator Sazonal: <strong className={metaInteligente.sazonalidadeFator >= 1 ? 'text-emerald-400' : 'text-amber-400'}>
                        {((metaInteligente.sazonalidadeFator - 1) * 100).toFixed(0)}%
                      </strong> ({metaInteligente.sazonalidadeDescricao})
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-white shadow-sm' : 'bg-black/40'}`}>
                    <div className="text-[11px] font-oswald uppercase tracking-wider text-gray-400">
                      Meta de Clientes / Entradas
                    </div>
                    <div className="font-oswald text-2xl font-bold text-white mt-1">
                      {metaInteligente.metaSugeridaClientes} <span className="text-xs text-gray-400 font-normal">clientes</span>
                    </div>
                    <div className="text-[10px] font-barlow text-gray-400 mt-1">
                      Ticket Médio Geral: <strong className="text-emerald-400 font-medium">{formatarBRL(ticketMesSimulado.ticketMedioGeral)}</strong>
                      <span className="text-gray-500 block text-[9px]">Entrada: {formatarBRL(ticketMesSimulado.ticketMedioEntrada)} • Consumo: {formatarBRL(ticketMesSimulado.ticketMedioConsumo)}</span>
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-white shadow-sm' : 'bg-black/40'}`}>
                    <div className="text-[11px] font-oswald uppercase tracking-wider text-gray-400">
                      Mix Previsto na Meta
                    </div>
                    <div className="space-y-1 mt-1 text-xs font-barlow">
                      <div className="flex justify-between">
                        <span className="text-[#d10a0a] font-semibold">🎟️ Ingressos (66%):</span>
                        <strong className="font-oswald text-[#d10a0a]">{formatarBRL(metaInteligente.participacaoEsperada.entradasValor)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-amber-400 font-semibold">🍺 Bar (34%):</span>
                        <strong className="font-oswald text-amber-400">{formatarBRL(metaInteligente.participacaoEsperada.barValor)}</strong>
                      </div>
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-white shadow-sm' : 'bg-black/40'}`}>
                    <div className="text-[11px] font-oswald uppercase tracking-wider text-gray-400">
                      Distribuição Diária Recomendada
                    </div>
                    <div className="space-y-0.5 mt-1 text-[11px] font-barlow text-gray-300">
                      <div className="flex justify-between"><span>Quarta:</span> <strong className="font-oswald text-[#d10a0a]">{formatarBRL(metaInteligente.metaDiariaSugerida.quarta)}</strong></div>
                      <div className="flex justify-between"><span>Quinta:</span> <strong className="font-oswald text-amber-400">{formatarBRL(metaInteligente.metaDiariaSugerida.quinta)}</strong></div>
                      <div className="flex justify-between"><span>Sexta:</span> <strong className="font-oswald text-purple-400">{formatarBRL(metaInteligente.metaDiariaSugerida.sexta)}</strong></div>
                      <div className="flex justify-between"><span>Sábado:</span> <strong className="font-oswald text-emerald-400 font-bold">{formatarBRL(metaInteligente.metaDiariaSugerida.sabado)}</strong></div>
                      <div className="flex justify-between"><span>Domingo:</span> <strong className="font-oswald text-blue-400 font-bold">{formatarBRL(metaInteligente.metaDiariaSugerida.domingo)}</strong></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* GRÁFICO COMPARATIVO POR DIA DA SEMANA (FATURAMENTO VS PÚBLICO) */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-oswald text-sm uppercase tracking-wider font-bold">
                      {graficoDiasModo === 'faturamento' ? 'Faturamento por Dia da Semana (2022 a 2026)' : 'Evolução do Público por Dia da Semana (2022 a 2026)'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className={`flex p-1 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-100' : 'bg-black/40'}`}>
                      <button
                        onClick={() => setGraficoDiasModo('faturamento')}
                        className={`px-3 py-1 rounded-lg text-xs font-oswald uppercase transition-all cursor-pointer ${
                          graficoDiasModo === 'faturamento'
                            ? 'bg-[#d10a0a] text-white font-bold'
                            : isLight ? 'text-slate-600' : 'text-gray-400'
                        }`}
                      >
                        Faturamento (R$)
                      </button>
                      <button
                        onClick={() => setGraficoDiasModo('publico')}
                        className={`px-3 py-1 rounded-lg text-xs font-oswald uppercase transition-all cursor-pointer ${
                          graficoDiasModo === 'publico'
                            ? 'bg-[#d10a0a] text-white font-bold'
                            : isLight ? 'text-slate-600' : 'text-gray-400'
                        }`}
                      >
                        Público (Clientes)
                      </button>
                    </div>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border ${borderLight} h-80 w-full`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={graficoDiasModo === 'faturamento' ? chartDataFaturamentoDias : chartDataPublicoDias} 
                      margin={{ top: 15, right: 20, left: 15, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                      <XAxis dataKey="dia" stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 12, fontWeight: 'bold' }} />
                      <YAxis 
                        stroke={isLight ? '#64748b' : '#666'} 
                        tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }}
                        tickFormatter={(val) => graficoDiasModo === 'faturamento' ? `R$ ${(val / 1000).toFixed(0)}k` : `${val}`}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                          borderColor: isLight ? '#cbd5e1' : '#333', 
                          color: isLight ? '#0f172a' : '#ffffff',
                          fontSize: '12px',
                          borderRadius: '8px'
                        }}
                        formatter={(val: any) => [
                          graficoDiasModo === 'faturamento' ? formatarBRL(Number(val)) : `${Number(val)} clientes`,
                          ''
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                      <Bar dataKey="2022" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="2023" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="2024" fill="#a855f7" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="2025" fill="#10b981" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="2026*" fill="#d10a0a" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* TABELA DE FATURAMENTO POR DIA DA SEMANA */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-barlow border-collapse">
                  <thead>
                    <tr className={`border-b ${borderLight} ${headerBg} font-oswald uppercase text-[11px] tracking-wider`}>
                      <th className="py-2.5 px-3">Dia da Semana</th>
                      <th className="py-2.5 px-3">Evento / Correlação</th>
                      <th className="py-2.5 px-3 text-right">2022</th>
                      <th className="py-2.5 px-3 text-right">2023</th>
                      <th className="py-2.5 px-3 text-right">2024</th>
                      <th className="py-2.5 px-3 text-right">2025</th>
                      <th className="py-2.5 px-3 text-right text-[#d10a0a]">2026* (Parcial)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {HISTORICO_DIAS_SEMANA.map((d) => (
                      <tr key={d.diaId} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-2.5 px-3 font-semibold font-oswald text-sm">
                          {d.diaNome}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            d.diaId === 'sab' 
                              ? 'bg-[#d10a0a]/20 text-[#d10a0a] border border-[#d10a0a]/30' 
                              : d.diaId === 'qui'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : d.diaId === 'qua'
                              ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                              : 'bg-white/10 text-gray-300'
                          }`}>
                            {d.correlacaoTema}
                          </span>
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(d.f2022)}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(d.f2023)}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(d.f2024)}
                        </td>
                        <td className={`py-2.5 px-3 text-right ${isLight ? 'text-slate-600' : 'text-gray-300'}`}>
                          {formatarBRL(d.f2025)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#d10a0a] font-oswald text-sm">
                          {formatarBRL(d.f2026)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className={`border-t-2 ${borderLight} font-oswald uppercase text-xs font-bold ${isLight ? 'bg-slate-100' : 'bg-white/5'}`}>
                      <td className="py-3 px-3" colSpan={2}>Total dos Produtos Classificados</td>
                      <td className="py-3 px-3 text-right">{formatarBRL(172196.75)}</td>
                      <td className="py-3 px-3 text-right">{formatarBRL(244662.68)}</td>
                      <td className="py-3 px-3 text-right">{formatarBRL(279968.76)}</td>
                      <td className="py-3 px-3 text-right">{formatarBRL(324587.58)}</td>
                      <td className="py-3 px-3 text-right text-[#d10a0a] text-sm">
                        {formatarBRL(327134.11)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* SEÇÃO INGRESSOS VS BAR POR DIA DA SEMANA */}
              <div className={`p-4 md:p-5 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'} space-y-4`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-oswald text-sm uppercase tracking-wider font-bold flex items-center gap-2">
                      <Ticket size={18} className="text-[#d10a0a]" />
                      Divisão Entradas vs Bar por Dia da Semana
                    </h4>
                    <p className="text-xs font-barlow text-gray-400">
                      Veja a proporção de bilheteria e consumo de bar em cada dia da semana ao longo dos anos.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 bg-black/30 p-1 rounded-xl border border-white/10">
                    {(['2026', '2025', '2024', '2023', '2022'] as const).map((ano) => (
                      <button
                        key={ano}
                        onClick={() => setAnoDiasMix(ano)}
                        className={`px-3 py-1 rounded-lg text-xs font-oswald font-bold transition-all cursor-pointer ${
                          anoDiasMix === ano
                            ? 'bg-[#d10a0a] text-white shadow-sm'
                            : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {ano}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-barlow border-collapse">
                    <thead>
                      <tr className={`border-b ${borderLight} font-oswald uppercase text-[10px] text-gray-400`}>
                        <th className="py-2 px-3">Dia</th>
                        <th className="py-2 px-3 text-right text-[#d10a0a]">Entradas (R$)</th>
                        <th className="py-2 px-3 text-right text-amber-500">Bar (R$)</th>
                        {anoDiasMix === '2026' && (
                          <th className="py-2 px-3 text-right text-blue-400">Balcão PDV (30%)</th>
                        )}
                        <th className="py-2 px-3 text-right">Total (R$)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {chartDataEntradasBarDias.map((item) => (
                        <tr key={item.dia} className="hover:bg-white/[0.02]">
                          <td className="py-2 px-3 font-semibold">{item.dia}</td>
                          <td className="py-2 px-3 text-right font-medium text-[#d10a0a]">{formatarBRL(item.entradas)}</td>
                          <td className="py-2 px-3 text-right font-medium text-amber-500">{formatarBRL(item.bar)}</td>
                          {anoDiasMix === '2026' && (
                            <td className="py-2 px-3 text-right font-medium text-blue-400">{formatarBRL((item as any).pdv || 0)}</td>
                          )}
                          <td className="py-2 px-3 text-right font-bold">{formatarBRL(item.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: TIPOS DE INGRESSO (CANAIS DE VENDA) */}
          {subTab === 'tipos_ingresso' && (
            <div className="space-y-6">
              {/* CARDS DOS 4 CANAIS OFICIAIS (2026 CONSOLIDADO - 100% CLASSIFICADO) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* BALCÃO */}
                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-indigo-50/60' : 'bg-[#d10a0a]/10 border-[#d10a0a]/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-[#d10a0a] font-bold flex items-center gap-1.5">
                      <Ticket size={16} weight="bold" /> Balcão / Portaria
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#d10a0a] text-white">
                      {(PARTICIPACAO_CANAIS_2026?.balcao?.percentual ?? 69.6).toFixed(1)}%
                    </span>
                  </div>
                  <div className="font-oswald text-2xl font-bold text-[#d10a0a] mt-2">
                    {(PARTICIPACAO_CANAIS_2026?.balcao?.total ?? 2301).toLocaleString('pt-BR')} <span className="text-xs text-gray-400 font-normal">entradas</span>
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Entrada comum na portaria física. Continua sendo o maior canal da casa.
                  </p>
                </div>

                {/* SITE / ONLINE */}
                <div className={`p-4 rounded-xl border border-blue-500/40 ${isLight ? 'bg-blue-50/60' : 'bg-blue-500/10'} shadow-sm`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-blue-400 font-bold flex items-center gap-1.5">
                      <Globe size={16} weight="bold" /> Site / Antecipado
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500 text-white">
                      {(PARTICIPACAO_CANAIS_2026?.site?.percentual ?? 22.6).toFixed(1)}%
                    </span>
                  </div>
                  <div className="font-oswald text-2xl font-bold text-blue-400 mt-2">
                    {(PARTICIPACAO_CANAIS_2026?.site?.total ?? 747).toLocaleString('pt-BR')} <span className="text-xs text-gray-400 font-normal">entradas</span>
                  </div>
                  <p className="text-[11px] font-barlow text-blue-300/80 mt-1">
                    Alta de <strong>+638%</strong> vs 2022 (de 90 para 747 online em 2026).
                  </p>
                </div>

                {/* VIP / CORTESIA */}
                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-purple-50/60' : 'bg-purple-500/10 border-purple-500/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-purple-400 font-bold flex items-center gap-1.5">
                      <Crown size={16} weight="bold" /> VIP / Cortesia
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-400">
                      {(PARTICIPACAO_CANAIS_2026?.vip?.percentual ?? 4.0).toFixed(1)}%
                    </span>
                  </div>
                  <div className="font-oswald text-2xl font-bold text-purple-400 mt-2">
                    {(PARTICIPACAO_CANAIS_2026?.vip?.total ?? 133)} <span className="text-xs text-gray-400 font-normal">entradas</span>
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Convidados, aniversariantes e cortesias estratégicas do clube.
                  </p>
                </div>

                {/* PROMO / LISTAS */}
                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-amber-50/60' : 'bg-amber-500/10 border-amber-500/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-amber-500 font-bold flex items-center gap-1.5">
                      <Tag size={16} weight="bold" /> Promocional / Lista
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-400">
                      {(PARTICIPACAO_CANAIS_2026.promo?.percentual || PARTICIPACAO_CANAIS_2026.promocional?.percentual || 3.8).toFixed(1)}%
                    </span>
                  </div>
                  <div className="font-oswald text-2xl font-bold text-amber-500 mt-2">
                    {PARTICIPACAO_CANAIS_2026.promo?.total || PARTICIPACAO_CANAIS_2026.promocional?.total || 125} <span className="text-xs text-gray-400 font-normal">entradas</span>
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Listas com desconto e ações promocionais de portaria.
                  </p>
                </div>

                {/* BANNER INFORMATIVO: 100% CLASSIFICADO & ITENS ANULADOS */}
                <div className={`col-span-full p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-barlow ${isLight ? 'bg-slate-100/70 border-slate-200 text-slate-700' : 'bg-white/[0.02] border-white/5 text-gray-400'}`}>
                  <span className="flex items-center gap-1.5 font-medium">
                    <Info size={16} className="text-[#d10a0a]" />
                    <strong>Base 100% Classificada:</strong> 3.306 entradas oficiais apuradas nos 4 canais de venda.
                  </span>
                  <span className="text-[11px] text-gray-400">
                    Itens sem classificação ou dados incompletos nos relatórios do DataCaixa foram <strong>anulados</strong>.
                  </span>
                </div>
              </div>

              {/* GRÁFICO 1: EVOLUÇÃO MULTIANUAL DOS TIPOS DE INGRESSO */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-barlow text-gray-400">
                  <span className="font-semibold uppercase tracking-wider text-gray-300">
                    Evolução das Modalidades de Entrada (2022 a 2026)
                  </span>
                  <span className="text-emerald-400 font-bold">Salto do Canal Online: de 90 un. (2022) para 747 un. (2026)</span>
                </div>
                <div className={`p-4 rounded-xl border ${borderLight} h-80 w-full`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartDataTiposAnual} margin={{ top: 15, right: 20, left: 15, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                      <XAxis dataKey="ano" stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 12, fontWeight: 'bold' }} />
                      <YAxis stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                          borderColor: isLight ? '#cbd5e1' : '#333', 
                          color: isLight ? '#0f172a' : '#ffffff',
                          fontSize: '12px',
                          borderRadius: '8px'
                        }}
                        formatter={(val: any) => [`${Number(val)} ingressos`, '']}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                      <Bar dataKey="Balcão" fill="#d10a0a" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="Site / Online" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="VIP / Cortesia" fill="#a855f7" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="Promocional" fill="#eab308" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* SEÇÃO INTERATIVA: ANÁLISE POR DIA DA SEMANA DO ANO SELECIONADO */}
              <div className={`p-4 md:p-5 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'} space-y-4`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-oswald text-sm uppercase tracking-wider font-bold flex items-center gap-2">
                      <Calendar size={18} className="text-[#d10a0a]" />
                      Distribuição por Dia da Semana ({anoTiposIngresso})
                    </h4>
                    <p className="text-xs font-barlow text-gray-400">
                      Veja quais dias da semana mais vendem online, no balcão ou concentram cortesias.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 bg-black/30 p-1 rounded-xl border border-white/10">
                    {(['2026', '2025', '2024', '2023', '2022'] as const).map((ano) => (
                      <button
                        key={ano}
                        onClick={() => setAnoTiposIngresso(ano)}
                        className={`px-3 py-1 rounded-lg text-xs font-oswald font-bold transition-all cursor-pointer ${
                          anoTiposIngresso === ano
                            ? 'bg-[#d10a0a] text-white shadow-sm'
                            : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {ano}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartDataTiposDia} margin={{ top: 10, right: 15, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                      <XAxis dataKey="dia" stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 11 }} />
                      <YAxis stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                          borderColor: isLight ? '#cbd5e1' : '#333', 
                          color: isLight ? '#0f172a' : '#ffffff',
                          fontSize: '12px',
                          borderRadius: '8px'
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                      <Bar dataKey="balcao" name="Balcão" fill="#d10a0a" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="site" name="Site / Online" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="vip" name="VIP" fill="#a855f7" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="promo" name="Promo" fill="#eab308" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* METAS PROPORCIONAIS SUGERIDAS PARA O PDV (CALCULADAS EM 2026) */}
              <div className={`p-5 rounded-2xl border ${borderLight} ${isLight ? 'bg-white shadow-sm' : 'bg-black/30'} space-y-3`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-oswald text-sm uppercase tracking-wider text-[#d10a0a] font-bold flex items-center gap-1.5">
                      <Target size={18} weight="bold" /> Metas Diárias Proporcionais por Tipo de Ingresso
                    </h4>
                    <p className="text-xs font-barlow text-gray-400">
                      Calculadas com base na frequência real comprovada de 2026 para calibrar o indicador de metas da tabela do PDV.
                    </p>
                  </div>
                  <span className="text-[10px] font-oswald uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                    CALIBRAGEM 2026
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-barlow border-collapse">
                    <thead>
                      <tr className={`border-b ${borderLight} font-oswald uppercase text-[10px] ${headerBg}`}>
                        <th className="py-2 px-3">Dia da Semana</th>
                        <th className="py-2 px-3 text-center text-[#d10a0a]">Meta Balcão</th>
                        <th className="py-2 px-3 text-center text-blue-400">Meta Site</th>
                        <th className="py-2 px-3 text-center text-amber-500">Meta Promo</th>
                        <th className="py-2 px-3 text-center text-purple-400">Meta VIP</th>
                        <th className="py-2 px-3 text-center font-bold">Meta Total Clientes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-oswald text-sm">
                      <tr className="hover:bg-white/[0.02]">
                        <td className="py-2 px-3 font-semibold font-barlow">Quarta-feira (Hot Men)</td>
                        <td className="py-2 px-3 text-center font-bold text-[#d10a0a]">5</td>
                        <td className="py-2 px-3 text-center text-blue-400">1</td>
                        <td className="py-2 px-3 text-center text-amber-500">2</td>
                        <td className="py-2 px-3 text-center text-purple-400">1</td>
                        <td className="py-2 px-3 text-center font-bold">9 clientes</td>
                      </tr>
                      <tr className="hover:bg-white/[0.02]">
                        <td className="py-2 px-3 font-semibold font-barlow">Quinta-feira (Stank Gear)</td>
                        <td className="py-2 px-3 text-center font-bold text-[#d10a0a]">10</td>
                        <td className="py-2 px-3 text-center text-blue-400">3</td>
                        <td className="py-2 px-3 text-center text-amber-500">0</td>
                        <td className="py-2 px-3 text-center text-purple-400">1</td>
                        <td className="py-2 px-3 text-center font-bold">14 clientes</td>
                      </tr>
                      <tr className="hover:bg-white/[0.02]">
                        <td className="py-2 px-3 font-semibold font-barlow">Sexta-feira (Temáticas)</td>
                        <td className="py-2 px-3 text-center font-bold text-[#d10a0a]">12</td>
                        <td className="py-2 px-3 text-center text-blue-400">3</td>
                        <td className="py-2 px-3 text-center text-amber-500">1</td>
                        <td className="py-2 px-3 text-center text-purple-400">1</td>
                        <td className="py-2 px-3 text-center font-bold">17 clientes</td>
                      </tr>
                      <tr className="hover:bg-white/[0.02] bg-[#d10a0a]/5 font-bold">
                        <td className="py-2 px-3 font-semibold font-barlow text-[#d10a0a]">Sábado (Mega Eventos)</td>
                        <td className="py-2 px-3 text-center font-bold text-[#d10a0a]">23</td>
                        <td className="py-2 px-3 text-center text-blue-400">11</td>
                        <td className="py-2 px-3 text-center text-amber-500">1</td>
                        <td className="py-2 px-3 text-center text-purple-400">2</td>
                        <td className="py-2 px-3 text-center font-bold text-[#d10a0a]">37 clientes</td>
                      </tr>
                      <tr className="hover:bg-white/[0.02]">
                        <td className="py-2 px-3 font-semibold font-barlow">Domingo (Matinê/Day)</td>
                        <td className="py-2 px-3 text-center font-bold text-[#d10a0a]">14</td>
                        <td className="py-2 px-3 text-center text-blue-400">4</td>
                        <td className="py-2 px-3 text-center text-amber-500">1</td>
                        <td className="py-2 px-3 text-center text-purple-400">1</td>
                        <td className="py-2 px-3 text-center font-bold">20 clientes</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* NOTA DE AUDITORIA FINANCEIRA */}
              <div className="p-4 rounded-xl border border-blue-500/30 bg-blue-500/10 flex items-start gap-3">
                <Info size={20} className="text-blue-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs font-barlow text-gray-300">
                  <div className="font-oswald text-xs uppercase tracking-wider text-blue-400 font-bold">
                    Conciliação de Metas & Canais Oficiais
                  </div>
                  <p className="leading-relaxed">
                    As metas diárias acima calibram automaticamente o painel do PDV quando o caixa está aberto para cada dia da semana. A base oficial conta com <strong>3.306 entradas 100% classificadas</strong> entre Balcão, Site, VIP e Promo, com itens sem classificação prévia devidamente anulados.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: MIX DE FATURAMENTO (ENTRADAS VS BAR & CONSUMAÇÃO) */}
          {subTab === 'entradas_bar' && (
            <div className="space-y-6">
              {/* CARDS DE DESTAQUE DO MIX */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-indigo-50/60' : 'bg-[#d10a0a]/10 border-[#d10a0a]/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-[#d10a0a] font-bold flex items-center gap-1.5">
                      <Ticket size={16} weight="bold" /> Ingressos / Entradas
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#d10a0a] text-white">
                      66,2% DO MIX
                    </span>
                  </div>
                  <div className="font-oswald text-xl font-bold text-[#d10a0a] mt-2">
                    R$ 881.793,65
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Total apurado de 2022 a 2026 no grupo ENTRADAS dos PDFs do DataCaixa (~2/3 do faturamento).
                  </p>
                </div>

                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-amber-50/60' : 'bg-amber-500/10 border-amber-500/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-amber-500 font-bold flex items-center gap-1.5">
                      <BeerBottle size={16} weight="bold" /> Bar / Consumação
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-black">
                      33,8% DO MIX
                    </span>
                  </div>
                  <div className="font-oswald text-xl font-bold text-amber-500 mt-2">
                    R$ 446.169,23
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Bebidas, combos, porções, tabacaria e produtos comercializados fora de entradas (~1/3).
                  </p>
                </div>

                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-blue-50/60' : 'bg-blue-500/10 border-blue-500/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-blue-400 font-bold flex items-center gap-1.5">
                      <Coins size={16} weight="bold" /> Complemento Balcão PDV (2026)
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-400">
                      30% PDV
                    </span>
                  </div>
                  <div className="font-oswald text-xl font-bold text-blue-400 mt-2">
                    R$ 20.520,30
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Complemento apurado (jun a out/2026). Não dividido entre ingressos e bar por falta de extrato.
                  </p>
                </div>

                <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-emerald-50/60' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-oswald text-xs uppercase text-emerald-400 font-bold flex items-center gap-1.5">
                      <Percent size={16} weight="bold" /> Proporção Estratégica
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                      PROPORÇÃO 2:1
                    </span>
                  </div>
                  <div className="font-oswald text-xl font-bold text-emerald-400 mt-2">
                    2 Ingressos : 1 Bar
                  </div>
                  <p className="text-[11px] font-barlow text-gray-400 mt-1">
                    Para cada R$ 100,00 faturados pelo clube, em média R$ 66 vêm de Ingressos e R$ 34 de Bar.
                  </p>
                </div>
              </div>

              {/* GRÁFICO 1: EVOLUÇÃO ANUAL ENTRADAS VS BAR */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-barlow text-gray-400">
                  <span className="font-semibold uppercase tracking-wider text-gray-300">
                    Composição Anual das Receitas Identificadas (PDFs DataCaixa)
                  </span>
                  <span className="text-gray-500">Valores em R$ (Exclui projeções e Balcão PDV)</span>
                </div>
                <div className={`p-4 rounded-xl border ${borderLight} h-72 w-full`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartDataEntradasBar} margin={{ top: 15, right: 20, left: 15, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                      <XAxis dataKey="ano" stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 12, fontWeight: 'bold' }} />
                      <YAxis stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }} tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                          borderColor: isLight ? '#cbd5e1' : '#333', 
                          color: isLight ? '#0f172a' : '#ffffff',
                          fontSize: '12px',
                          borderRadius: '8px'
                        }}
                        formatter={(val: any, name: any) => [
                          formatarBRL(Number(val)), 
                          name === 'entradas' ? 'Ingressos / Entradas' : 'Bar & Produtos'
                        ]}
                      />
                      <Legend 
                        formatter={(val) => val === 'entradas' ? 'Ingressos / Entradas (66%)' : 'Bar e Produtos (34%)'}
                        wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                      />
                      <Bar dataKey="entradas" fill="#d10a0a" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="bar" fill="#eab308" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* TABELA DE COMPOSIÇÃO ANUAL */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-barlow border-collapse">
                  <thead>
                    <tr className={`border-b ${borderLight} ${headerBg} font-oswald uppercase text-[11px] tracking-wider`}>
                      <th className="py-2.5 px-3">Ano</th>
                      <th className="py-2.5 px-3 text-right text-[#d10a0a]">Entradas (R$)</th>
                      <th className="py-2.5 px-3 text-right text-[#d10a0a]">Part. Entradas (%)</th>
                      <th className="py-2.5 px-3 text-right text-amber-500">Bar e Produtos (R$)</th>
                      <th className="py-2.5 px-3 text-right text-amber-500">Part. Bar (%)</th>
                      <th className="py-2.5 px-3 text-right">Total Classificado (R$)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {COMPOSICAO_ANUAL.map((item) => (
                      <tr key={String(item.ano)} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-2.5 px-3 font-semibold font-oswald text-sm">
                          {item.ano}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#d10a0a]">
                          {formatarBRL(item.entradas)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#d10a0a]">
                          {item.participacaoEntradasPct.toFixed(2)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-500">
                          {formatarBRL(item.barEProdutos)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-500">
                          {item.participacaoBarPct.toFixed(2)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold">
                          {formatarBRL(item.totalClassificado)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className={`border-t-2 ${borderLight} font-oswald uppercase text-xs font-bold ${isLight ? 'bg-slate-100' : 'bg-white/5'}`}>
                      <td className="py-3 px-3">Total Acumulado</td>
                      <td className="py-3 px-3 text-right text-[#d10a0a]">{formatarBRL(881793.65)}</td>
                      <td className="py-3 px-3 text-right text-[#d10a0a]">66,17%</td>
                      <td className="py-3 px-3 text-right text-amber-500">{formatarBRL(446169.23)}</td>
                      <td className="py-3 px-3 text-right text-amber-500">33,83%</td>
                      <td className="py-3 px-3 text-right">{formatarBRL(1327962.88)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* SEÇÃO INTERATIVA: ANÁLISE MÊS A MÊS DE ENTRADAS VS BAR POR ANO */}
              <div className={`p-4 md:p-5 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'} space-y-4`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-oswald text-sm uppercase tracking-wider font-bold flex items-center gap-2">
                      <Calendar size={18} className="text-[#d10a0a]" />
                      Análise Mensal Entradas vs Bar
                    </h4>
                    <p className="text-xs font-barlow text-gray-400">
                      Selecione o ano para comparar a distribuição mês a mês das receitas.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 bg-black/30 p-1 rounded-xl border border-white/10">
                    {(['2026', '2025', '2024', '2023', '2022'] as const).map((ano) => (
                      <button
                        key={ano}
                        onClick={() => setAnoSelecionadoMix(ano)}
                        className={`px-3 py-1 rounded-lg text-xs font-oswald font-bold transition-all cursor-pointer ${
                          anoSelecionadoMix === ano
                            ? 'bg-[#d10a0a] text-white shadow-sm'
                            : isLight ? 'text-slate-600 hover:text-black' : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {ano}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartDataMixMeses} margin={{ top: 10, right: 15, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                      <XAxis dataKey="mes" stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 11 }} />
                      <YAxis stroke={isLight ? '#64748b' : '#666'} tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }} tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                          borderColor: isLight ? '#cbd5e1' : '#333', 
                          color: isLight ? '#0f172a' : '#ffffff',
                          fontSize: '12px',
                          borderRadius: '8px'
                        }}
                        formatter={(val: any, name: any) => [
                          formatarBRL(Number(val)), 
                          name === 'entradas' ? 'Ingressos' : name === 'bar' ? 'Bar e Consumação' : 'Faturamento Total Ajustado'
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                      <Bar dataKey="entradas" fill="#d10a0a" name="Ingressos" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="bar" fill="#eab308" name="Bar / Consumação" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* DETALHAMENTO DO BALCÃO PDV 2026 */}
              <div className={`p-4 rounded-xl border ${borderLight} ${isLight ? 'bg-slate-50' : 'bg-white/[0.02]'} space-y-3`}>
                <div className="flex items-center justify-between">
                  <h4 className="font-oswald text-xs uppercase tracking-wider text-blue-400 font-bold flex items-center gap-1.5">
                    <Coins size={16} /> Detalhamento do Complemento Balcão PDV (2026)
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/20 text-blue-400">
                    Regra: 30% sobre o informado
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-barlow border-collapse">
                    <thead>
                      <tr className={`border-b ${borderLight} font-oswald uppercase text-[10px] text-gray-400`}>
                        <th className="py-2 px-3">Mês</th>
                        <th className="py-2 px-3 text-right">Balcão PDV Informado</th>
                        <th className="py-2 px-3 text-right">% Considerado</th>
                        <th className="py-2 px-3 text-right text-blue-400">Acréscimo no Caixa (30%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {BALCAO_PDV_2026_DETALHE.meses.map((m) => (
                        <tr key={m.mes} className="hover:bg-white/[0.02]">
                          <td className="py-2 px-3 font-semibold">{m.mes}</td>
                          <td className="py-2 px-3 text-right">{formatarBRL(m.informado)}</td>
                          <td className="py-2 px-3 text-right">{m.percentual}%</td>
                          <td className="py-2 px-3 text-right font-bold text-blue-400">{formatarBRL(m.valor30Pct)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className={`border-t font-oswald uppercase text-xs font-bold ${isLight ? 'bg-slate-100' : 'bg-white/5'}`}>
                        <td className="py-2.5 px-3">Total Distribuído</td>
                        <td className="py-2.5 px-3 text-right">{formatarBRL(BALCAO_PDV_2026_DETALHE.totalInformado)}</td>
                        <td className="py-2.5 px-3 text-right">30%</td>
                        <td className="py-2.5 px-3 text-right text-blue-400">{formatarBRL(BALCAO_PDV_2026_DETALHE.totalDistribuido30Pct)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                <p className="text-[11px] font-barlow text-gray-400 italic">
                  * Os R$ 219,00 restantes do relatório do Balcão PDV referem-se a um acerto operacional avulso (segunda-feira) sem mês discriminado e não foram distribuídos na grade mensal.
                </p>
              </div>

              {/* NOTA DE CONCILIAÇÃO FINANCEIRA */}
              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-3">
                <WarningCircle size={20} className="text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-oswald text-xs uppercase tracking-wider text-amber-400 font-bold">
                    Atenção à Conciliação Financeira
                  </div>
                  <p className="text-xs font-barlow text-gray-300 leading-relaxed">
                    Existe uma diferença entre a soma das receitas classificadas em ingressos e bar e o faturamento geral extraído dos fechamentos, sobretudo em 2024 e 2026. Por isso, as tabelas ainda refletem a apuração de produtos do DataCaixa. No caso de 2026, a parcela de R$ 20.520,30 do Balcão PDV compõe o faturamento geral, mas permanece discriminada à parte até que haja a abertura individual entre ingressos e consumação.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ABA 5: GRÁFICO DE CURVAS MENSAIS MULTIANUAIS */}
          {subTab === 'grafico_linhas' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs font-barlow text-gray-500">
                <span>Evolução comparativa da sazonalidade de Janeiro a Dezembro para cada ano (R$).</span>
                <span className="text-[#d10a0a] font-bold">Destaque 2026: pico histórico em Agosto (R$ 43.251,45)</span>
              </div>
              <div className={`p-4 rounded-xl border ${borderLight} h-80 w-full`}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartDataMeses} margin={{ top: 15, right: 20, left: 15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                    <XAxis 
                      dataKey="mes" 
                      stroke={isLight ? '#64748b' : '#666'} 
                      tick={{ fill: isLight ? '#475569' : '#888', fontSize: 11 }} 
                    />
                    <YAxis 
                      stroke={isLight ? '#64748b' : '#666'} 
                      tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }}
                      tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                        borderColor: isLight ? '#cbd5e1' : '#333', 
                        color: isLight ? '#0f172a' : '#ffffff',
                        fontSize: '12px',
                        borderRadius: '8px'
                      }}
                      formatter={(value: any) => [formatarBRL(Number(value)), '']}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                    <Line type="monotone" dataKey="2022" stroke="#94a3b8" strokeWidth={1.5} dot={{ r: 2 }} />
                    <Line type="monotone" dataKey="2023" stroke="#3b82f6" strokeWidth={1.5} dot={{ r: 2 }} />
                    <Line type="monotone" dataKey="2024" stroke="#a855f7" strokeWidth={1.5} dot={{ r: 2 }} />
                    <Line type="monotone" dataKey="2025" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="2026 Ajustado" stroke="#d10a0a" strokeWidth={3.5} dot={{ r: 4, fill: '#d10a0a' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ABA 6: GRÁFICO DE CRESCIMENTO ANUAL */}
          {subTab === 'grafico_anos' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs font-barlow text-gray-500">
                <span>Crescimento anual do faturamento acumulado de 2022 a 2026 (R$).</span>
                <span className="text-emerald-500 font-bold">+135,46% de crescimento total acumulado desde 2022</span>
              </div>
              <div className={`p-4 rounded-xl border ${borderLight} h-80 w-full`}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartDataAnos} margin={{ top: 15, right: 20, left: 15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#222'} vertical={false} />
                    <XAxis 
                      dataKey="ano" 
                      stroke={isLight ? '#64748b' : '#666'} 
                      tick={{ fill: isLight ? '#475569' : '#888', fontSize: 12, fontWeight: 'bold' }} 
                    />
                    <YAxis 
                      stroke={isLight ? '#64748b' : '#666'} 
                      tick={{ fill: isLight ? '#475569' : '#888', fontSize: 10 }}
                      tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: isLight ? '#ffffff' : '#0d0d0d', 
                        borderColor: isLight ? '#cbd5e1' : '#333', 
                        color: isLight ? '#0f172a' : '#ffffff',
                        fontSize: '12px',
                        borderRadius: '8px'
                      }}
                      formatter={(val: any) => [formatarBRL(Number(val)), 'Faturamento Anual']}
                    />
                    <Bar 
                      dataKey="faturamento" 
                      fill="#d10a0a" 
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          
        </div>
      )}
    </div>
  );
}
