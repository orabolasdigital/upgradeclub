/**
 * HISTÓRICO CONSOLIDADO DE FATURAMENTO — UPGRADE CLUB
 * Zerado para isolamento multi-projeto: o Dashboard e os relatórios do PDV
 * devem consumir exclusivamente os registros reais do Firestore deste projeto
 * (comandas, caixas_fechados, pdv_produtos, pdv_metricas).
 */

export interface MesHistorico {
  mesNumero: number;
  mesNome: string;
  mesAbrev: string;
  faturamento2022: number;
  faturamento2023: number;
  faturamento2024: number | null;
  faturamento2025: number;
  faturamento2026: number;
  is2026Projecao?: boolean;
  is2026ComplementadoPDV?: boolean;
  obs?: string;
}

export interface AnoResumo {
  ano: number | string;
  faturamentoTotal: number;
  crescimentoPercentual: number | null;
  variacaoValor: number | null;
  nota?: string;
}

export interface ComposicaoAnualItem {
  ano: number | string;
  entradas: number;
  barEProdutos: number;
  totalClassificado: number;
  participacaoEntradasPct: number;
  participacaoBarPct: number;
  nota?: string;
}

export interface MesCategoriaHistorico {
  mesNumero: number;
  mesNome: string;
  mesAbrev: string;
  entradas: { 2022: number; 2023: number; 2024: number | null; 2025: number; 2026: number | null };
  bar: { 2022: number; 2023: number; 2024: number | null; 2025: number; 2026: number | null };
  pdv2026?: { informado: number; trintaPct: number };
  totalGeralAjustado: { 2022: number; 2023: number; 2024: number | null; 2025: number; 2026: number };
}

export const HISTORICO_MESES: MesHistorico[] = [];
export const HISTORICO_ANOS: AnoResumo[] = [];
export const COMPOSICAO_ANUAL: ComposicaoAnualItem[] = [];
export const HISTORICO_CATEGORIAS_MES: MesCategoriaHistorico[] = [];

export const BALCAO_PDV_2026_DETALHE = {
  regra: 'Dados reais exclusivamente do Firestore do Upgrade Club',
  meses: [] as Array<{ mes: string; informado: number; percentual: number; valor30Pct: number }>,
  totalInformado: 0,
  totalDistribuido30Pct: 0,
  acertoOperacionalAvulso: 0,
};

export const METADADOS_HISTORICO = {
  ultimaAtualizacao: new Date().toISOString(),
  totalAnos: 0,
  faturamentoAcumuladoTotal: 0,
  proporcaoMixHistorico: {
    entradasPercentual: 0,
    barPercentual: 0,
    regra: 'Calculado a partir das movimentações reais no Firestore',
  },
  melhorAno: {
    ano: '-',
    valor: 0,
    crescimentoVsAnterior: '0%',
  },
  melhoresMesesHistorico: [] as Array<{ mesAno: string; valor: number; destaque: string }>,
  regrasAplicadas2026: [] as string[],
};

export function formatarBRL(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || isNaN(valor)) return 'N/D';
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarNumeroBRL(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || isNaN(valor)) return 'N/D';
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function getChartDataMesAMes() {
  return [];
}

export function getChartDataCrescimentoAnual() {
  return [];
}

export function getChartDataEntradasVsBar() {
  return [];
}

export function getChartDataMesAMesEntradasBar(_ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return [];
}

export interface DiaSemanaFaturamento {
  diaId: 'qua' | 'qui' | 'sex' | 'sab' | 'dom';
  diaNome: string;
  diaAbrev: string;
  diaNum: number;
  temaPrincipal: string;
  correlacaoTema?: string;
  f2022?: number;
  f2023?: number;
  f2024?: number;
  f2025?: number;
  f2026?: number;
  faturamento: { 2022: number; 2023: number; 2024: number; 2025: number; 2026: number };
  publico: { 2022: number; 2023: number; 2024: number; 2025: number; 2026: number };
  ticketMedio2026: number;
}

export const CORRELACOES_TEMAS = {
  qua: { eventoPrincipal: '-', descricao: '' },
  qui: { eventoPrincipal: '-', descricao: '' },
  sex: { eventoPrincipal: '-', descricao: '' },
  sab: { eventoPrincipal: '-', descricao: '' },
  dom: { eventoPrincipal: '-', descricao: '' },
};

export const HISTORICO_DIAS_SEMANA: DiaSemanaFaturamento[] = [];

export interface DiaSemanaEntradasBarItem {
  dia: string;
  entradas: number;
  bar: number;
  total: number;
}

export const HISTORICO_DIAS_ENTRADAS_BAR: Record<'2022' | '2023' | '2024' | '2025' | '2026', DiaSemanaEntradasBarItem[]> = {
  '2022': [],
  '2023': [],
  '2024': [],
  '2025': [],
  '2026': [],
};

const ZERO_MEDIA_NOITE = {
  diasApurados: 0,
  faturamentoTotal: 0,
  mediaPorNoite: 0,
  publicoTotal: 0,
  mediaPublicoPorNoite: 0,
  ticketMedio: 0,
  fatiaPercentualFaturamento: 0,
  fatiaPercentualPublico: 0,
  temaPrincipal: '-',
  faixaPrecoIngressoSugerida: '-',
};

export const MEDIAS_NOITE_2026 = {
  quarta: { ...ZERO_MEDIA_NOITE },
  quinta: { ...ZERO_MEDIA_NOITE },
  sexta: { ...ZERO_MEDIA_NOITE },
  sabado: { ...ZERO_MEDIA_NOITE },
  domingo: { ...ZERO_MEDIA_NOITE },
};

const makeZeroMetaDia = (diaNome: string, diaKey: string) => ({
  diaNome,
  diaKey,
  tema: '-',
  faturamentoBase: 0,
  metaFinanceira: 0,
  publicoBase: 0,
  metaClientes: 0,
  novos: 0,
  membros: 0,
  balcao: 0,
  promo: 0,
  vip: 0,
  site: 0,
  ticketMedioEsperado: 0,
});

export const METAS_DIARIAS_CRESCIMENTO_30: Record<
  number,
  {
    diaNome: string;
    diaKey: string;
    tema: string;
    faturamentoBase: number;
    metaFinanceira: number;
    publicoBase: number;
    metaClientes: number;
    novos: number;
    membros: number;
    balcao: number;
    promo: number;
    vip: number;
    site: number;
    ticketMedioEsperado: number;
  }
> = {
  0: makeZeroMetaDia('Domingo', 'domingo'),
  1: makeZeroMetaDia('Segunda-feira', 'segunda'),
  2: makeZeroMetaDia('Terça-feira', 'terca'),
  3: makeZeroMetaDia('Quarta-feira', 'quarta'),
  4: makeZeroMetaDia('Quinta-feira', 'quinta'),
  5: makeZeroMetaDia('Sexta-feira', 'sexta'),
  6: makeZeroMetaDia('Sábado', 'sabado'),
};

export interface MetaInteligenteResult {
  mesNumero: number;
  ano: number;
  diasNoMes: { quartas: number; quintas: number; sextas: number; sabados: number; domingos: number };
  metaBaseFaturamento: number;
  sazonalidadeFator: number;
  sazonalidadeDescricao: string;
  metaSugeridaFaturamento: number;
  metaSugeridaClientes: number;
  ticketMedioEsperado: number;
  metaDiariaSugerida: {
    quarta: number;
    quinta: number;
    sexta: number;
    sabado: number;
    domingo: number;
  };
  participacaoEsperada: {
    entradasValor: number;
    barValor: number;
  };
  distribuicaoDias: {
    quarta: { percentual: number; metaTotal: number; metaPorNoite: number; publicoEsperadoNoite: number };
    quinta: { percentual: number; metaTotal: number; metaPorNoite: number; publicoEsperadoNoite: number };
    sexta: { percentual: number; metaTotal: number; metaPorNoite: number; publicoEsperadoNoite: number };
    sabado: { percentual: number; metaTotal: number; metaPorNoite: number; publicoEsperadoNoite: number };
    domingo: { percentual: number; metaTotal: number; metaPorNoite: number; publicoEsperadoNoite: number };
  };
}

export function calcularMetaInteligenteMes(mesNumero: number, ano: number = new Date().getFullYear()): MetaInteligenteResult {
  const ultimoDia = new Date(ano, mesNumero, 0).getDate();
  const diasNoMes = { quartas: 0, quintas: 0, sextas: 0, sabados: 0, domingos: 0 };
  for (let dia = 1; dia <= ultimoDia; dia++) {
    const d = new Date(ano, mesNumero - 1, dia).getDay();
    if (d === 3) diasNoMes.quartas++;
    if (d === 4) diasNoMes.quintas++;
    if (d === 5) diasNoMes.sextas++;
    if (d === 6) diasNoMes.sabados++;
    if (d === 0) diasNoMes.domingos++;
  }
  const emptyDist = { percentual: 0, metaTotal: 0, metaPorNoite: 0, publicoEsperadoNoite: 0 };
  return {
    mesNumero,
    ano,
    diasNoMes,
    metaBaseFaturamento: 0,
    sazonalidadeFator: 1,
    sazonalidadeDescricao: 'Aguardando histórico real no Firestore',
    metaSugeridaFaturamento: 0,
    metaSugeridaClientes: 0,
    ticketMedioEsperado: 0,
    metaDiariaSugerida: { quarta: 0, quinta: 0, sexta: 0, sabado: 0, domingo: 0 },
    participacaoEsperada: { entradasValor: 0, barValor: 0 },
    distribuicaoDias: {
      quarta: { ...emptyDist },
      quinta: { ...emptyDist },
      sexta: { ...emptyDist },
      sabado: { ...emptyDist },
      domingo: { ...emptyDist },
    },
  };
}

export function getChartDataFaturamentoDias() {
  return [];
}

export function getChartDataPublicoDias() {
  return [];
}

export function getChartDataEntradasBarDia(_ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return [];
}

export interface TipoIngressoDiaItem {
  dia: string;
  balcao: number;
  promo: number;
  vip: number;
  site: number;
  aConferir: number;
  total: number;
}

export const HISTORICO_TIPOS_INGRESSO_POR_ANO: Record<'2022' | '2023' | '2024' | '2025' | '2026', TipoIngressoDiaItem[]> = {
  '2022': [],
  '2023': [],
  '2024': [],
  '2025': [],
  '2026': [],
};

export const RESUMO_ANUAL_TIPOS_INGRESSO: Array<{
  ano: string;
  balcao: number;
  promo: number;
  vip: number;
  site: number;
  aConferir: number;
  total: number;
}> = [];

export const PARTICIPACAO_CANAIS_2026 = {
  balcao: { total: 0, percentual: 0, descricao: 'Portaria / Recepção direta' },
  site: { total: 0, percentual: 0, descricao: 'Vendas Antecipadas Online' },
  vip: { total: 0, percentual: 0, descricao: 'Cortesias, Aniversariantes e Convidados VIP' },
  promo: { total: 0, percentual: 0, descricao: 'Promoções, Listas e Descontos' },
  promocional: { total: 0, percentual: 0, descricao: 'Promoções, Listas e Descontos' },
  anulados: { total: 0, descricao: 'Sem registros anulados' },
  totalGeral: 0,
};

const ZERO_PROP = { balcao: 0, promo: 0, vip: 0, site: 0, novos: 0, membros: 0, total: 0, metaFinanceira: 0 };
export const METAS_PROPORCIONAIS_TIPOS_2026 = {
  quarta: { ...ZERO_PROP },
  quinta: { ...ZERO_PROP },
  sexta: { ...ZERO_PROP },
  sabado: { ...ZERO_PROP },
  domingo: { ...ZERO_PROP },
};

export function getChartDataTiposIngressosAnual() {
  return [];
}

export function getChartDataTiposIngressosDia(_ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return [];
}

export const TICKETS_MEDIOS_5_ANOS = {
  ticketMedioEntrada: 0,
  ticketMedioConsumo: 0,
  ticketMedioGeral: 0,
  totalFaturamento5Anos: 0,
  totalPublico5Anos: 0,
  totalEntradas5Anos: 0,
  totalBar5Anos: 0,
};

export interface MetaMesSazonal {
  mesNumero: number;
  mesNome: string;
  mesAbrev: string;
  mediaFaturamento5Anos: number;
  metaFaturamento30: number;
  mediaPublico5Anos: number;
  metaClientes30: number;
  ticketMedioEsperado: number;
  pesoAnualPct: number;
}

export const METAS_FIXAS_MENSAIS: Record<number, number> = {};

export function getMetaFixaMes(_mesNumero: number): number {
  return 0;
}

export const METAS_MENSAIS_SAZONAIS: MetaMesSazonal[] = [];

export interface TicketMedioMensal {
  mesNumero: number;
  mesNome: string;
  mesAbrev: string;
  ticketMedioEntrada: number;
  ticketMedioConsumo: number;
  ticketMedioGeral: number;
  mediaFaturamentoMensal: number;
  mediaPublicoMensal: number;
  mediaEntradasMensal: number;
  mediaConsumoMensal: number;
}

export const TICKETS_MEDIOS_MENSAIS_HISTORICO: TicketMedioMensal[] = [];

const MESES_NOMES_LOCAL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const MESES_ABREV_LOCAL = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function getTicketsMediosMes(mesNumero?: number): TicketMedioMensal {
  const mes = Math.max(1, Math.min(12, mesNumero || new Date().getMonth() + 1));
  return {
    mesNumero: mes,
    mesNome: MESES_NOMES_LOCAL[mes - 1],
    mesAbrev: MESES_ABREV_LOCAL[mes - 1],
    ticketMedioEntrada: 0,
    ticketMedioConsumo: 0,
    ticketMedioGeral: 0,
    mediaFaturamentoMensal: 0,
    mediaPublicoMensal: 0,
    mediaEntradasMensal: 0,
    mediaConsumoMensal: 0,
  };
}

export const ULTIMOS_12_MESES_HISTORICO: Array<{ mes: string; ano: number; mesNum: number; receita: number }> = [];
export const DIAS_SEMANA_FATURAMENTO_GRAFICO: Array<{ dia: string; faturamento: number; tema: string }> = [];

export interface EventoTopHistorico {
  name: string;
  diaSemana: string;
  total: number;
  edicoes: number;
  mediaTotal: number;
  clientes: number;
  mediaClientes: number;
  ticketMedio: number;
}

export const TOP_10_EVENTOS_OFICIAIS: EventoTopHistorico[] = [];
export const TOP_5_EVENTOS_OFICIAIS: EventoTopHistorico[] = [];

export interface MesMeioPagamentoItem {
  mesNumero: number;
  mesNome: string;
  mesAbrev: string;
  credito: number;
  debito: number;
  pix: number;
  dinheiro: number;
  siteAntecipado: number;
  totalMes: number;
  isFuturo?: boolean;
}

export interface AnoMeiosPagamentoData {
  ano: '2022' | '2023' | '2024' | '2025' | '2026';
  meses: MesMeioPagamentoItem[];
  totais: {
    credito: number;
    debito: number;
    pix: number;
    dinheiro: number;
    siteAntecipado: number;
    totalGeral: number;
  };
  participacaoPct: {
    credito: number;
    debito: number;
    pix: number;
    dinheiro: number;
    siteAntecipado: number;
  };
  adiantamentosNaoDistribuidos?: number;
  observacoes?: string;
}

const emptyAnoPagamento = (ano: '2022' | '2023' | '2024' | '2025' | '2026'): AnoMeiosPagamentoData => ({
  ano,
  meses: [],
  totais: { credito: 0, debito: 0, pix: 0, dinheiro: 0, siteAntecipado: 0, totalGeral: 0 },
  participacaoPct: { credito: 0, debito: 0, pix: 0, dinheiro: 0, siteAntecipado: 0 },
});

export const HISTORICO_MEIOS_PAGAMENTO_POR_ANO: Record<'2022' | '2023' | '2024' | '2025' | '2026', AnoMeiosPagamentoData> = {
  '2022': emptyAnoPagamento('2022'),
  '2023': emptyAnoPagamento('2023'),
  '2024': emptyAnoPagamento('2024'),
  '2025': emptyAnoPagamento('2025'),
  '2026': emptyAnoPagamento('2026'),
};

export const RESUMO_MEIOS_PAGAMENTO_5_ANOS: Array<{
  ano: string;
  credito: number;
  debito: number;
  pix: number;
  dinheiro: number;
  siteAntecipado: number;
  total: number;
}> = [];

export const RANKING_MEIOS_PAGAMENTO_5_ANOS: Array<{
  posicao: number;
  nome: string;
  total: number;
  percentual: number;
  cor: string;
  descricao: string;
}> = [];

export function getChartDataMeiosPagamentoAnual() {
  return [];
}

export function getChartDataMeiosPagamentoMesAMes(_ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return [];
}
