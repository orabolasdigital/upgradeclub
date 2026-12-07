/**
 * HISTÓRICO CONSOLIDADO DE FATURAMENTO (2022 - 2026)
 * Base de dados com o histórico de 5 anos de faturamento do Upgrade Club.
 * 
 * Regra aplicada em 2026:
 * - Base principal: DataCaixa / PDFs
 * - Complemento: 30% do faturamento do Balcão PDV (junho a outubro de 2026)
 * - Novembro e Dezembro de 2026: Projeções do DataCaixa
 * - Ajuste operacional avulso: R$ 219,00 no Balcão PDV (segunda-feira avulsa)
 * 
 * Separação Ingressos/Entradas vs Bar/Consumação:
 * - Ingressos: Receita identificada no grupo ENTRADAS dos PDFs do DataCaixa (~66% da receita total)
 * - Bar/Produtos: Receita dos demais grupos de produtos dos PDFs (~34% da receita total)
 * - Complemento Balcão PDV em 2026: R$ 20.520,30 distribuídos entre Junho e Outubro
 */

export interface MesHistorico {
  mesNumero: number; // 1 a 12
  mesNome: string;   // 'Janeiro', 'Fevereiro', etc.
  mesAbrev: string;  // 'Jan', 'Fev', etc.
  faturamento2022: number;
  faturamento2023: number;
  faturamento2024: number | null; // Dezembro/2024 sem dados
  faturamento2025: number;
  faturamento2026: number;
  is2026Projecao?: boolean;
  is2026ComplementadoPDV?: boolean;
  obs?: string;
}

export interface AnoResumo {
  ano: number | string;
  faturamentoTotal: number;
  crescimentoPercentual: number | null; // vs ano anterior
  variacaoValor: number | null;         // em R$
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
  entradas: {
    2022: number;
    2023: number;
    2024: number | null;
    2025: number;
    2026: number | null;
  };
  bar: {
    2022: number;
    2023: number;
    2024: number | null;
    2025: number;
    2026: number | null;
  };
  pdv2026?: {
    informado: number;
    trintaPct: number;
  };
  totalGeralAjustado: {
    2022: number;
    2023: number;
    2024: number | null;
    2025: number;
    2026: number;
  };
}

export const HISTORICO_MESES: MesHistorico[] = [
  {
    mesNumero: 1,
    mesNome: 'Janeiro',
    mesAbrev: 'Jan',
    faturamento2022: 12346.01,
    faturamento2023: 14915.00,
    faturamento2024: 20661.00,
    faturamento2025: 8699.20,
    faturamento2026: 34506.00,
    obs: '2025 com dados parciais em janeiro'
  },
  {
    mesNumero: 2,
    mesNome: 'Fevereiro',
    mesAbrev: 'Fev',
    faturamento2022: 14990.00,
    faturamento2023: 18168.00,
    faturamento2024: 22633.00,
    faturamento2025: 26401.00,
    faturamento2026: 28199.00
  },
  {
    mesNumero: 3,
    mesNome: 'Março',
    mesAbrev: 'Mar',
    faturamento2022: 15355.50,
    faturamento2023: 21610.00,
    faturamento2024: 32155.00,
    faturamento2025: 26978.80,
    faturamento2026: 36209.00
  },
  {
    mesNumero: 4,
    mesNome: 'Abril',
    mesAbrev: 'Abr',
    faturamento2022: 15183.00,
    faturamento2023: 19655.00,
    faturamento2024: 30921.10,
    faturamento2025: 29932.00,
    faturamento2026: 40386.40,
    obs: 'Segundo melhor mês de 2026'
  },
  {
    mesNumero: 5,
    mesNome: 'Maio',
    mesAbrev: 'Mai',
    faturamento2022: 13983.00,
    faturamento2023: 21270.00,
    faturamento2024: 22913.10,
    faturamento2025: 26585.02,
    faturamento2026: 30715.00
  },
  {
    mesNumero: 6,
    mesNome: 'Junho',
    mesAbrev: 'Jun',
    faturamento2022: 15346.00,
    faturamento2023: 19133.00,
    faturamento2024: 14575.00,
    faturamento2025: 29409.00,
    faturamento2026: 31576.85,
    is2026ComplementadoPDV: true,
    obs: 'Acréscimo de 30% do Balcão PDV aplicado'
  },
  {
    mesNumero: 7,
    mesNome: 'Julho',
    mesAbrev: 'Jul',
    faturamento2022: 17523.00,
    faturamento2023: 17269.00,
    faturamento2024: 24613.00,
    faturamento2025: 31287.00,
    faturamento2026: 29444.95,
    is2026ComplementadoPDV: true,
    obs: 'Acréscimo de 30% do Balcão PDV aplicado'
  },
  {
    mesNumero: 8,
    mesNome: 'Agosto',
    mesAbrev: 'Ago',
    faturamento2022: 12048.00,
    faturamento2023: 19126.00,
    faturamento2024: 30229.00,
    faturamento2025: 32587.00,
    faturamento2026: 43251.45,
    is2026ComplementadoPDV: true,
    obs: 'Recorde histórico do clube com R$ 43.251,45 (+30% PDV)'
  },
  {
    mesNumero: 9,
    mesNome: 'Setembro',
    mesAbrev: 'Set',
    faturamento2022: 13646.00,
    faturamento2023: 22622.50,
    faturamento2024: 21120.00,
    faturamento2025: 27463.00,
    faturamento2026: 32138.95,
    is2026ComplementadoPDV: true,
    obs: 'Acréscimo de 30% do Balcão PDV aplicado'
  },
  {
    mesNumero: 10,
    mesNome: 'Outubro',
    mesAbrev: 'Out',
    faturamento2022: 12777.00,
    faturamento2023: 17929.00,
    faturamento2024: 29559.99,
    faturamento2025: 28856.55,
    faturamento2026: 33074.22,
    is2026ComplementadoPDV: true,
    obs: 'DataCaixa projetado + 30% Balcão PDV informado'
  },
  {
    mesNumero: 11,
    mesNome: 'Novembro',
    mesAbrev: 'Nov',
    faturamento2022: 14969.01,
    faturamento2023: 23586.00,
    faturamento2024: 17772.10,
    faturamento2025: 32089.00,
    faturamento2026: 35412.68,
    is2026Projecao: true,
    obs: 'Projeção do DataCaixa'
  },
  {
    mesNumero: 12,
    mesNome: 'Dezembro',
    mesAbrev: 'Dez',
    faturamento2022: 12444.00,
    faturamento2023: 28034.00,
    faturamento2024: null,
    faturamento2025: 24300.00,
    faturamento2026: 26816.92,
    is2026Projecao: true,
    obs: '2024 sem dados; 2026 projeção DataCaixa'
  }
];

export const HISTORICO_ANOS: AnoResumo[] = [
  {
    ano: 2022,
    faturamentoTotal: 170610.52,
    crescimentoPercentual: null,
    variacaoValor: null,
    nota: 'Ano base inicial da série histórica'
  },
  {
    ano: 2023,
    faturamentoTotal: 243317.50,
    crescimentoPercentual: 42.62,
    variacaoValor: 72706.98,
    nota: 'Forte expansão (+42,62%)'
  },
  {
    ano: 2024,
    faturamentoTotal: 267152.29,
    crescimentoPercentual: 9.80,
    variacaoValor: 23834.79,
    nota: 'Ano com Dezembro não contabilizado'
  },
  {
    ano: 2025,
    faturamentoTotal: 324587.57,
    crescimentoPercentual: 21.50,
    variacaoValor: 57435.28,
    nota: 'Janeiro com contabilização parcial'
  },
  {
    ano: '2026 (Ajustado)',
    faturamentoTotal: 401731.42,
    crescimentoPercentual: 23.77,
    variacaoValor: 77143.85,
    nota: 'Recorde histórico (+23,77%). DataCaixa + 30% Balcão PDV (jun-out)'
  }
];

export const COMPOSICAO_ANUAL: ComposicaoAnualItem[] = [
  {
    ano: 2022,
    entradas: 110091.41,
    barEProdutos: 62105.34,
    totalClassificado: 172196.75,
    participacaoEntradasPct: 63.93,
    participacaoBarPct: 36.07
  },
  {
    ano: 2023,
    entradas: 163528.68,
    barEProdutos: 81134.00,
    totalClassificado: 244662.68,
    participacaoEntradasPct: 66.84,
    participacaoBarPct: 33.16
  },
  {
    ano: 2024,
    entradas: 184295.78,
    barEProdutos: 95672.98,
    totalClassificado: 279968.76,
    participacaoEntradasPct: 65.83,
    participacaoBarPct: 34.17
  },
  {
    ano: 2025,
    entradas: 220686.33,
    barEProdutos: 103901.25,
    totalClassificado: 324587.58,
    participacaoEntradasPct: 67.99,
    participacaoBarPct: 32.01
  },
  {
    ano: '2026*',
    entradas: 203191.45,
    barEProdutos: 103356.66,
    totalClassificado: 306548.11,
    participacaoEntradasPct: 66.28,
    participacaoBarPct: 33.72,
    nota: 'Exclusivamente produtos identificados DataCaixa. Sem complemento PDV e nov/dez.'
  }
];

export const HISTORICO_CATEGORIAS_MES: MesCategoriaHistorico[] = [
  {
    mesNumero: 1, mesNome: 'Janeiro', mesAbrev: 'Jan',
    entradas: { 2022: 7842.64, 2023: 9259.78, 2024: 13473.53, 2025: 5398.70, 2026: 22404.46 },
    bar: { 2022: 4503.39, 2023: 5833.25, 2024: 7187.47, 2025: 3300.50, 2026: 12101.54 },
    totalGeralAjustado: { 2022: 12346.01, 2023: 14915.00, 2024: 20661.00, 2025: 8699.20, 2026: 34506.00 }
  },
  {
    mesNumero: 2, mesNome: 'Fevereiro', mesAbrev: 'Fev',
    entradas: { 2022: 9841.94, 2023: 11622.04, 2024: 16131.36, 2025: 16874.20, 2026: 20004.83 },
    bar: { 2022: 5228.06, 2023: 6546.00, 2024: 6590.72, 2025: 9526.81, 2026: 8194.17 },
    totalGeralAjustado: { 2022: 14990.00, 2023: 18168.00, 2024: 22633.00, 2025: 26401.00, 2026: 28199.00 }
  },
  {
    mesNumero: 3, mesNome: 'Março', mesAbrev: 'Mar',
    entradas: { 2022: 10752.09, 2023: 14693.79, 2024: 22054.26, 2025: 18196.42, 2026: 24070.90 },
    bar: { 2022: 4771.41, 2023: 6916.24, 2024: 10155.80, 2025: 8782.38, 2026: 12138.10 },
    totalGeralAjustado: { 2022: 15355.50, 2023: 21610.00, 2024: 32155.00, 2025: 26978.80, 2026: 36209.00 }
  },
  {
    mesNumero: 4, mesNome: 'Abril', mesAbrev: 'Abr',
    entradas: { 2022: 10496.75, 2023: 13810.75, 2024: 23850.62, 2025: 20440.23, 2026: 24851.43 },
    bar: { 2022: 4687.27, 2023: 5923.28, 2024: 13369.55, 2025: 9491.77, 2026: 14769.97 },
    totalGeralAjustado: { 2022: 15183.00, 2023: 19655.00, 2024: 30921.10, 2025: 29932.00, 2026: 40386.40 }
  },
  {
    mesNumero: 5, mesNome: 'Maio', mesAbrev: 'Mai',
    entradas: { 2022: 8703.70, 2023: 14193.66, 2024: 17090.28, 2025: 18307.18, 2026: 17048.02 },
    bar: { 2022: 5444.38, 2023: 7352.36, 2024: 8989.90, 2025: 8277.84, 2026: 8759.98 },
    totalGeralAjustado: { 2022: 13983.00, 2023: 21270.00, 2024: 22913.10, 2025: 26585.02, 2026: 30715.00 }
  },
  {
    mesNumero: 6, mesNome: 'Junho', mesAbrev: 'Jun',
    entradas: { 2022: 9432.30, 2023: 13557.66, 2024: 11498.80, 2025: 20304.13, 2026: 20645.72 },
    bar: { 2022: 5970.71, 2023: 5864.35, 2024: 5513.22, 2025: 9104.87, 2026: 10227.78 },
    pdv2026: { informado: 2344.50, trintaPct: 703.35 },
    totalGeralAjustado: { 2022: 15346.00, 2023: 19133.00, 2024: 14575.00, 2025: 29409.00, 2026: 31576.85 }
  },
  {
    mesNumero: 7, mesNome: 'Julho', mesAbrev: 'Jul',
    entradas: { 2022: 11199.73, 2023: 11565.61, 2024: 15677.68, 2025: 20327.94, 2026: 16955.50 },
    bar: { 2022: 6326.31, 2023: 5703.39, 2024: 9605.41, 2025: 10959.06, 2026: 8185.50 },
    pdv2026: { informado: 14346.50, trintaPct: 4303.95 },
    totalGeralAjustado: { 2022: 17523.00, 2023: 17269.00, 2024: 24613.00, 2025: 31287.00, 2026: 29444.95 }
  },
  {
    mesNumero: 8, mesNome: 'Agosto', mesAbrev: 'Ago',
    entradas: { 2022: 7634.67, 2023: 12896.34, 2024: 19655.44, 2025: 22673.22, 2026: 23551.66 },
    bar: { 2022: 4505.35, 2023: 6229.66, 2024: 10672.58, 2025: 9913.78, 2026: 12260.55 },
    pdv2026: { informado: 24797.50, trintaPct: 7439.25 },
    totalGeralAjustado: { 2022: 12048.00, 2023: 19126.00, 2024: 30229.00, 2025: 32587.00, 2026: 43251.45 }
  },
  {
    mesNumero: 9, mesNome: 'Setembro', mesAbrev: 'Set',
    entradas: { 2022: 9002.44, 2023: 15098.41, 2024: 13971.37, 2025: 19158.06, 2026: 17930.83 },
    bar: { 2022: 4844.57, 2023: 7634.10, 2024: 7148.68, 2025: 8304.94, 2026: 9265.17 },
    pdv2026: { informado: 16476.50, trintaPct: 4942.95 },
    totalGeralAjustado: { 2022: 13646.00, 2023: 22622.50, 2024: 21120.00, 2025: 27463.00, 2026: 32138.95 }
  },
  {
    mesNumero: 10, mesNome: 'Outubro', mesAbrev: 'Out',
    entradas: { 2022: 8234.71, 2023: 12019.51, 2024: 18801.97, 2025: 20451.55, 2026: 15728.10 },
    bar: { 2022: 5075.32, 2023: 6067.49, 2024: 10758.02, 2025: 8405.00, 2026: 7453.90 },
    pdv2026: { informado: 10436.00, trintaPct: 3130.80 },
    totalGeralAjustado: { 2022: 12777.00, 2023: 17929.00, 2024: 29559.99, 2025: 28856.55, 2026: 33074.22 }
  },
  {
    mesNumero: 11, mesNome: 'Novembro', mesAbrev: 'Nov',
    entradas: { 2022: 9275.12, 2023: 15785.67, 2024: 12090.47, 2025: 21635.86, 2026: null },
    bar: { 2022: 5788.89, 2023: 7800.34, 2024: 5681.63, 2025: 10453.14, 2026: null },
    totalGeralAjustado: { 2022: 14969.01, 2023: 23586.00, 2024: 17772.10, 2025: 32089.00, 2026: 35412.68 }
  },
  {
    mesNumero: 12, mesNome: 'Dezembro', mesAbrev: 'Dez',
    entradas: { 2022: 7675.32, 2023: 19025.46, 2024: null, 2025: 16918.84, 2026: null },
    bar: { 2022: 4959.68, 2023: 9263.54, 2024: null, 2025: 7381.16, 2026: null },
    totalGeralAjustado: { 2022: 12444.00, 2023: 28034.00, 2024: null, 2025: 24300.00, 2026: 26816.92 }
  }
];

export const BALCAO_PDV_2026_DETALHE = {
  regra: '30% sobre o faturamento do Balcão PDV informado',
  meses: [
    { mes: 'Junho', informado: 2344.50, percentual: 30, valor30Pct: 703.35 },
    { mes: 'Julho', informado: 14346.50, percentual: 30, valor30Pct: 4303.95 },
    { mes: 'Agosto', informado: 24797.50, percentual: 30, valor30Pct: 7439.25 },
    { mes: 'Setembro', informado: 16476.50, percentual: 30, valor30Pct: 4942.95 },
    { mes: 'Outubro', informado: 10436.00, percentual: 30, valor30Pct: 3130.80 }
  ],
  totalInformado: 68401.00,
  totalDistribuido30Pct: 20520.30,
  acertoOperacionalAvulso: 219.00
};

export const METADADOS_HISTORICO = {
  ultimaAtualizacao: '2026-10-26T19:55:00.000Z',
  totalAnos: 5,
  faturamentoAcumuladoTotal: 1407400.30,
  proporcaoMixHistorico: {
    entradasPercentual: 66.17,
    barPercentual: 33.83,
    regra: 'Aproximadamente 2/3 ingressos e 1/3 consumo de bar/produtos'
  },
  melhorAno: {
    ano: '2026 (Ajustado)',
    valor: 401731.42,
    crescimentoVsAnterior: '23,77%'
  },
  melhoresMesesHistorico: [
    { mesAno: 'Agosto/2026', valor: 43251.45, destaque: 'Recorde histórico absoluto mensal' },
    { mesAno: 'Abril/2026', valor: 40386.40, destaque: '2º maior faturamento mensal' },
    { mesAno: 'Março/2026', valor: 36209.00, destaque: '3º maior faturamento mensal' },
    { mesAno: 'Novembro/2026', valor: 35412.68, destaque: 'Projeção DataCaixa' },
    { mesAno: 'Janeiro/2026', valor: 34506.00, destaque: 'Abertura de ano recorde' }
  ],
  regrasAplicadas2026: [
    'Base principal: DataCaixa / Relatórios em PDF',
    'Complemento: 30% do faturamento do Balcão PDV aplicado entre Junho e Outubro de 2026',
    'Novembro e Dezembro de 2026 mantidos como projeção do DataCaixa por ausência de dados do Balcão',
    'Ajuste operacional de R$ 219,00 avulso na segunda-feira mantido para conciliação contábil',
    'O complemento de R$ 20.520,30 de 2026 do PDV permanece classificado separadamente enquanto não houver o rateio entre Bar e Ingressos'
  ]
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
  return HISTORICO_MESES.map(m => ({
    mes: m.mesAbrev,
    '2022': m.faturamento2022,
    '2023': m.faturamento2023,
    '2024': m.faturamento2024 ?? undefined,
    '2025': m.faturamento2025,
    '2026 Ajustado': m.faturamento2026
  }));
}

export function getChartDataCrescimentoAnual() {
  return HISTORICO_ANOS.map(a => ({
    ano: String(a.ano).replace(' (Ajustado)', '*'),
    faturamento: a.faturamentoTotal,
    crescimento: a.crescimentoPercentual || 0
  }));
}

export function getChartDataEntradasVsBar() {
  return COMPOSICAO_ANUAL.map(item => ({
    ano: String(item.ano),
    entradas: item.entradas,
    bar: item.barEProdutos,
    total: item.totalClassificado,
    participacaoEntradas: item.participacaoEntradasPct,
    participacaoBar: item.participacaoBarPct
  }));
}

export function getChartDataMesAMesEntradasBar(ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return HISTORICO_CATEGORIAS_MES.map(m => {
    const valEntradas = m.entradas[ano];
    const valBar = m.bar[ano];
    return {
      mes: m.mesAbrev,
      entradas: valEntradas !== null ? valEntradas : undefined,
      bar: valBar !== null ? valBar : undefined,
      totalGeral: m.totalGeralAjustado[ano]
    };
  });
}


// ==========================================
// FATURAMENTO E PÚBLICO POR DIA DA SEMANA (5 DIAS OFICIAIS)
// Regra Operacional Upgrade Club:
// 1) Segunda-feira (100%) -> Transferida para DOMINGO (fechamento de caixa estendido de domingo).
// 2) Terça-feira (50% / 50%) -> Rateada igualmente entre QUARTA e QUINTA (temáticas Hot Men e Stank Gear).
// Total dos 5 dias consolidados = 100% da receita e público anual.
// ==========================================

export interface DiaSemanaFaturamento {
  diaId: 'qua' | 'qui' | 'sex' | 'sab' | 'dom';
  diaNome: string;
  diaAbrev: string;
  diaNum: number; // 3=Qua, 4=Qui, 5=Sex, 6=Sáb, 0=Dom
  f2022: number;
  f2023: number;
  f2024: number;
  f2025: number;
  f2026: number;
  p2022: number;
  p2023: number;
  p2024: number;
  p2025: number;
  p2026: number;
  eventoEquivalente: string;
  correlacaoTema: string;
  perfil: string;
}

export const CORRELACOES_TEMAS = {
  qua: {
    eventoPrincipal: 'Hot Men (+ 50% Terça)',
    descricao: 'Noite de quarta-feira dedicada ao Hot Men, somada a 50% das movimentações de terça-feira. Público fiel e ticket médio equilibrado.'
  },
  qui: {
    eventoPrincipal: 'Stank Gear (+ 50% Terça)',
    descricao: 'Noite de fetiche, couro e gear, somada a 50% das movimentações de terça-feira. Grande crescimento de 2022 (R$ 24,6k) a 2025/2026 (R$ 51k+).'
  },
  sex: {
    eventoPrincipal: 'Festas Temáticas',
    descricao: 'Abertura do final de semana com festas temáticas rotativas e forte consumo de bar.'
  },
  sab: {
    eventoPrincipal: 'Principais Eventos / Mega Festas',
    descricao: 'O motor financeiro do clube: responde por ~47% do faturamento total e ostenta o maior ticket médio (R$ 97,20 em 2026).'
  },
  dom: {
    eventoPrincipal: 'Matinê / Day Party / Ursos (+ 100% Segunda)',
    descricao: 'Dia oficial consolidado englobando o fechamento estendido de segunda-feira. Grande explosão em 2026 com quase R$ 34 mil faturados.'
  }
};

export const HISTORICO_DIAS_SEMANA: DiaSemanaFaturamento[] = [
  {
    diaId: 'qua',
    diaNome: 'Quarta-feira (+ 50% Ter)',
    diaAbrev: 'Qua',
    diaNum: 3,
    f2022: 37246.60,
    f2023: 47524.03,
    f2024: 41346.12,
    f2025: 35000.90,
    f2026: 24317.00,
    p2022: 704.5,
    p2023: 797.5,
    p2024: 665.5,
    p2025: 512.0,
    p2026: 312.4,
    eventoEquivalente: 'Hot Men',
    correlacaoTema: 'Hot Men (Consolidado)',
    perfil: 'Noite Temática Hot Men (+ rateio de terça)'
  },
  {
    diaId: 'qui',
    diaNome: 'Quinta-feira (+ 50% Ter)',
    diaAbrev: 'Qui',
    diaNum: 4,
    f2022: 24599.52,
    f2023: 39084.04,
    f2024: 54074.06,
    f2025: 59835.10,
    f2026: 51244.36,
    p2022: 492.5,
    p2023: 720.5,
    p2024: 877.5,
    p2025: 827.0,
    p2026: 611.7,
    eventoEquivalente: 'Stank Gear',
    correlacaoTema: 'Stank Gear (Consolidado)',
    perfil: 'Noite Temática Stank Gear, Couro & Fetiche (+ rateio de terça)'
  },
  {
    diaId: 'sex',
    diaNome: 'Sexta-feira',
    diaAbrev: 'Sex',
    diaNum: 5,
    f2022: 44136.04,
    f2023: 68549.56,
    f2024: 77338.39,
    f2025: 81419.01,
    f2026: 64407.05,
    p2022: 729.0,
    p2023: 931.0,
    p2024: 970.0,
    p2025: 991.0,
    p2026: 719.1,
    eventoEquivalente: 'Festas Temáticas',
    correlacaoTema: 'Festas Temáticas / Fim de Semana',
    perfil: 'Abertura do Fim de Semana, Festas Temáticas'
  },
  {
    diaId: 'sab',
    diaNome: 'Sábado',
    diaAbrev: 'Sáb',
    diaNum: 6,
    f2022: 43666.57,
    f2023: 76730.03,
    f2024: 105471.19,
    f2025: 147896.57,
    f2026: 153273.30,
    p2022: 646.0,
    p2023: 1034.0,
    p2024: 1357.0,
    p2025: 1745.0,
    p2026: 1576.9,
    eventoEquivalente: 'Principais Eventos do Clube',
    correlacaoTema: 'Maior Retorno Financeiro & Público',
    perfil: 'Pico da Semana, Mega Eventos'
  },
  {
    diaId: 'dom',
    diaNome: 'Domingo (+ 100% Seg)',
    diaAbrev: 'Dom',
    diaNum: 0,
    f2022: 22548.02,
    f2023: 12775.02,
    f2024: 1739.00,
    f2025: 436.00,
    f2026: 33892.40,
    p2022: 445.0,
    p2023: 242.0,
    p2024: 36.0,
    p2025: 8.0,
    p2026: 409.9,
    eventoEquivalente: 'Matinê / Ursos / Fechamento',
    correlacaoTema: 'Domingo Consolidado (inclui virada de segunda)',
    perfil: 'Matinê / Festas Especiais de Domingo + Fechamento Estendido'
  }
];

export interface DiaSemanaEntradasBarItem {
  dia: string;
  entradas: number;
  bar: number;
  total: number;
}

export const HISTORICO_DIAS_ENTRADAS_BAR: Record<'2022' | '2023' | '2024' | '2025' | '2026', DiaSemanaEntradasBarItem[]> = {
  '2022': [
    { dia: 'Qua', entradas: 23656.26, bar: 13590.34, total: 37246.60 },
    { dia: 'Qui', entradas: 16056.57, bar: 8542.95, total: 24599.52 },
    { dia: 'Sex', entradas: 28609.63, bar: 15526.41, total: 44136.04 },
    { dia: 'Sáb', entradas: 27293.69, bar: 16372.88, total: 43666.57 },
    { dia: 'Dom', entradas: 14475.26, bar: 8072.76, total: 22548.02 }
  ],
  '2023': [
    { dia: 'Qua', entradas: 32360.77, bar: 15163.26, total: 47524.03 },
    { dia: 'Qui', entradas: 26057.44, bar: 13026.60, total: 39084.04 },
    { dia: 'Sex', entradas: 45722.99, bar: 22826.57, total: 68549.56 },
    { dia: 'Sáb', entradas: 49451.78, bar: 27278.25, total: 76730.03 },
    { dia: 'Dom', entradas: 9935.70, bar: 2839.32, total: 12775.02 }
  ],
  '2024': [
    { dia: 'Qua', entradas: 26615.14, bar: 14730.98, total: 41346.12 },
    { dia: 'Qui', entradas: 37190.50, bar: 16883.56, total: 54074.06 },
    { dia: 'Sex', entradas: 50493.68, bar: 26844.71, total: 77338.39 },
    { dia: 'Sáb', entradas: 68989.16, bar: 36482.03, total: 105471.19 },
    { dia: 'Dom', entradas: 1007.30, bar: 731.70, total: 1739.00 }
  ],
  '2025': [
    { dia: 'Qua', entradas: 23620.10, bar: 11380.80, total: 35000.90 },
    { dia: 'Qui', entradas: 40994.40, bar: 18840.70, total: 59835.10 },
    { dia: 'Sex', entradas: 55462.61, bar: 25956.40, total: 81419.01 },
    { dia: 'Sáb', entradas: 100349.72, bar: 47546.85, total: 147896.57 },
    { dia: 'Dom', entradas: 259.50, bar: 176.50, total: 436.00 }
  ],
  '2026': [
    { dia: 'Qua', entradas: 15309.80, bar: 9007.20, total: 24317.00 },
    { dia: 'Qui', entradas: 31737.56, bar: 19506.80, total: 51244.36 },
    { dia: 'Sex', entradas: 39958.35, bar: 24448.70, total: 64407.05 },
    { dia: 'Sáb', entradas: 94747.04, bar: 58526.26, total: 153273.30 },
    { dia: 'Dom', entradas: 21438.70, bar: 12453.70, total: 33892.40 }
  ]
};

export const MEDIAS_NOITE_2026 = {
  quarta: {
    diasApurados: 43,
    faturamentoTotal: 24317.00,
    mediaPorNoite: 565.51,
    publicoTotal: 312.4,
    mediaPublicoPorNoite: 7.3,
    ticketMedio: 77.84,
    fatiaPercentualFaturamento: 7.43,
    fatiaPercentualPublico: 8.61,
    temaPrincipal: 'Hot Men (+ rateio terça)',
    faixaPrecoIngressoSugerida: 'R$ 25 - R$ 35'
  },
  quinta: {
    diasApurados: 43,
    faturamentoTotal: 51244.36,
    mediaPorNoite: 1191.73,
    publicoTotal: 611.7,
    mediaPublicoPorNoite: 14.2,
    ticketMedio: 83.77,
    fatiaPercentualFaturamento: 15.66,
    fatiaPercentualPublico: 16.85,
    temaPrincipal: 'Stank Gear (+ rateio terça)',
    faixaPrecoIngressoSugerida: 'R$ 35 - R$ 45'
  },
  sexta: {
    diasApurados: 43,
    faturamentoTotal: 64407.05,
    mediaPorNoite: 1497.84,
    publicoTotal: 719.1,
    mediaPublicoPorNoite: 16.7,
    ticketMedio: 89.57,
    fatiaPercentualFaturamento: 19.69,
    fatiaPercentualPublico: 19.81,
    temaPrincipal: 'Festas Temáticas Rotativas',
    faixaPrecoIngressoSugerida: 'R$ 40 - R$ 55'
  },
  sabado: {
    diasApurados: 43,
    faturamentoTotal: 153273.30,
    mediaPorNoite: 3564.50,
    publicoTotal: 1576.9,
    mediaPublicoPorNoite: 36.7,
    ticketMedio: 97.20,
    fatiaPercentualFaturamento: 46.85,
    fatiaPercentualPublico: 43.44,
    temaPrincipal: 'Principais Eventos do Clube',
    faixaPrecoIngressoSugerida: 'R$ 45 - R$ 65'
  },
  domingo: {
    diasApurados: 20,
    faturamentoTotal: 33892.40,
    mediaPorNoite: 1694.62,
    publicoTotal: 409.9,
    mediaPublicoPorNoite: 20.5,
    ticketMedio: 82.68,
    fatiaPercentualFaturamento: 10.36,
    fatiaPercentualPublico: 11.29,
    temaPrincipal: 'Matinê / Festas Especiais / Fechamento',
    faixaPrecoIngressoSugerida: 'R$ 30 - R$ 45'
  }
};

// Metas diárias individuais com crescimento de +30% sobre a média histórica das noites (2022-2026)
// Ativadas no Painel / Dashboard quando o caixa está aberto:
export const METAS_DIARIAS_CRESCIMENTO_30: Record<number, {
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
}> = {
  3: {
    diaNome: 'Quarta-feira',
    diaKey: 'quarta',
    tema: 'Hot Men',
    faturamentoBase: 565.51,
    metaFinanceira: 800.00,
    publicoBase: 7.3,
    metaClientes: 15,
    novos: 3,
    membros: 12,
    balcao: 10,
    promo: 1,
    vip: 1,
    site: 3,
    ticketMedioEsperado: 53.33
  },
  4: {
    diaNome: 'Quinta-feira',
    diaKey: 'quinta',
    tema: 'Stank Gear',
    faturamentoBase: 1191.73,
    metaFinanceira: 1000.00,
    publicoBase: 14.2,
    metaClientes: 20,
    novos: 4,
    membros: 16,
    balcao: 14,
    promo: 1,
    vip: 1,
    site: 4,
    ticketMedioEsperado: 50.00
  },
  5: {
    diaNome: 'Sexta-feira',
    diaKey: 'sexta',
    tema: 'Festas Temáticas Rotativas',
    faturamentoBase: 1497.84,
    metaFinanceira: 1500.00,
    publicoBase: 16.7,
    metaClientes: 25,
    novos: 5,
    membros: 20,
    balcao: 18,
    promo: 1,
    vip: 1,
    site: 5,
    ticketMedioEsperado: 60.00
  },
  6: {
    diaNome: 'Sábado',
    diaKey: 'sabado',
    tema: 'Principais Eventos do Clube',
    faturamentoBase: 3564.50,
    metaFinanceira: 3000.00,
    publicoBase: 36.7,
    metaClientes: 50,
    novos: 10,
    membros: 40,
    balcao: 35,
    promo: 3,
    vip: 2,
    site: 10,
    ticketMedioEsperado: 60.00
  },
  0: {
    diaNome: 'Domingo',
    diaKey: 'domingo',
    tema: 'Matinê / Day Party',
    faturamentoBase: 1694.62,
    metaFinanceira: 1000.00,
    publicoBase: 20.4,
    metaClientes: 20,
    novos: 4,
    membros: 16,
    balcao: 14,
    promo: 1,
    vip: 1,
    site: 4,
    ticketMedioEsperado: 50.00
  }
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

export function calcularMetaInteligenteMes(mesNumero: number, ano: number = 2026): MetaInteligenteResult {
  const ultimoDia = new Date(ano, mesNumero, 0).getDate();
  const contagemDias = { quartas: 0, quintas: 0, sextas: 0, sabados: 0, domingos: 0 };

  for (let dia = 1; dia <= ultimoDia; dia++) {
    const d = new Date(ano, mesNumero - 1, dia).getDay();
    if (d === 3) contagemDias.quartas++;
    if (d === 4) contagemDias.quintas++;
    if (d === 5) contagemDias.sextas++;
    if (d === 6) contagemDias.sabados++;
    if (d === 0) contagemDias.domingos++;
  }

  const fatoresSazonalidade: Record<number, { fator: number; desc: string }> = {
    1: { fator: 1.03, desc: 'Janeiro: Abertura forte do ano (+3%)' },
    2: { fator: 0.84, desc: 'Fevereiro: Período de carnaval e pós-férias (-16%)' },
    3: { fator: 1.08, desc: 'Março: Retomada consistente pós-carnaval (+8%)' },
    4: { fator: 1.21, desc: 'Abril: 2º melhor mês da casa (+21%)' },
    5: { fator: 0.92, desc: 'Maio: Estabilização outonal (-8%)' },
    6: { fator: 0.94, desc: 'Junho: Início de inverno com eventos temáticos (-6%)' },
    7: { fator: 0.88, desc: 'Julho: Férias e frio (-12%)' },
    8: { fator: 1.29, desc: 'Agosto: Pico histórico absoluto do clube (+29%)' },
    9: { fator: 0.96, desc: 'Setembro: Transição de primavera (-4%)' },
    10: { fator: 0.99, desc: 'Outubro: Mês das eleições e eventos temáticos (-1%)' },
    11: { fator: 1.06, desc: 'Novembro: Pré-temporada de festas e bônus (+6%)' },
    12: { fator: 0.80, desc: 'Dezembro: Fim de ano com recesso e viagens (-20%)' }
  };

  const sazonal = fatoresSazonalidade[mesNumero] || { fator: 1.0, desc: 'Mês padrão' };

  const baseQuartas = contagemDias.quartas * MEDIAS_NOITE_2026.quarta.mediaPorNoite;
  const baseQuintas = contagemDias.quintas * MEDIAS_NOITE_2026.quinta.mediaPorNoite;
  const baseSextas = contagemDias.sextas * MEDIAS_NOITE_2026.sexta.mediaPorNoite;
  const baseSabados = contagemDias.sabados * MEDIAS_NOITE_2026.sabado.mediaPorNoite;
  const baseDomingos = contagemDias.domingos * (MEDIAS_NOITE_2026.domingo.mediaPorNoite * 0.75);

  const faturamentoBase = baseQuartas + baseQuintas + baseSextas + baseSabados + baseDomingos;
  // Meta sugerida com crescimento de +30% sobre a base histórica
  const metaSugeridaFaturamento = Math.round((faturamentoBase * sazonal.fator * 1.30) / 100) * 100;

  const clientesBase = 
    (contagemDias.quartas * MEDIAS_NOITE_2026.quarta.mediaPublicoPorNoite) +
    (contagemDias.quintas * MEDIAS_NOITE_2026.quinta.mediaPublicoPorNoite) +
    (contagemDias.sextas * MEDIAS_NOITE_2026.sexta.mediaPublicoPorNoite) +
    (contagemDias.sabados * MEDIAS_NOITE_2026.sabado.mediaPublicoPorNoite) +
    (contagemDias.domingos * (MEDIAS_NOITE_2026.domingo.mediaPublicoPorNoite * 0.75));
  
  // Meta de clientes com crescimento de +30%
  const metaSugeridaClientes = Math.round(clientesBase * sazonal.fator * 1.30);
  const ticketMedioEsperado = metaSugeridaClientes > 0 ? metaSugeridaFaturamento / metaSugeridaClientes : 88.5;

  return {
    mesNumero,
    ano,
    diasNoMes: contagemDias,
    metaBaseFaturamento: faturamentoBase,
    sazonalidadeFator: sazonal.fator,
    sazonalidadeDescricao: sazonal.desc,
    metaSugeridaFaturamento,
    metaSugeridaClientes,
    ticketMedioEsperado,
    metaDiariaSugerida: {
      quarta: Math.round(METAS_DIARIAS_CRESCIMENTO_30[3].metaFinanceira * sazonal.fator),
      quinta: Math.round(METAS_DIARIAS_CRESCIMENTO_30[4].metaFinanceira * sazonal.fator),
      sexta: Math.round(METAS_DIARIAS_CRESCIMENTO_30[5].metaFinanceira * sazonal.fator),
      sabado: Math.round(METAS_DIARIAS_CRESCIMENTO_30[6].metaFinanceira * sazonal.fator),
      domingo: Math.round(METAS_DIARIAS_CRESCIMENTO_30[0].metaFinanceira * sazonal.fator)
    },
    participacaoEsperada: {
      entradasValor: Math.round(metaSugeridaFaturamento * 0.6617),
      barValor: Math.round(metaSugeridaFaturamento * 0.3383)
    },
    distribuicaoDias: {
      quarta: {
        percentual: 7.43,
        metaTotal: metaSugeridaFaturamento * 0.0743,
        metaPorNoite: (metaSugeridaFaturamento * 0.0743) / (contagemDias.quartas || 4.33),
        publicoEsperadoNoite: Math.round(((metaSugeridaFaturamento * 0.0743) / (contagemDias.quartas || 4.33)) / 77.84)
      },
      quinta: {
        percentual: 15.66,
        metaTotal: metaSugeridaFaturamento * 0.1566,
        metaPorNoite: (metaSugeridaFaturamento * 0.1566) / (contagemDias.quintas || 4.33),
        publicoEsperadoNoite: Math.round(((metaSugeridaFaturamento * 0.1566) / (contagemDias.quintas || 4.33)) / 83.77)
      },
      sexta: {
        percentual: 19.69,
        metaTotal: metaSugeridaFaturamento * 0.1969,
        metaPorNoite: (metaSugeridaFaturamento * 0.1969) / (contagemDias.sextas || 4.33),
        publicoEsperadoNoite: Math.round(((metaSugeridaFaturamento * 0.1969) / (contagemDias.sextas || 4.33)) / 89.57)
      },
      sabado: {
        percentual: 46.85,
        metaTotal: metaSugeridaFaturamento * 0.4685,
        metaPorNoite: (metaSugeridaFaturamento * 0.4685) / (contagemDias.sabados || 4.33),
        publicoEsperadoNoite: Math.round(((metaSugeridaFaturamento * 0.4685) / (contagemDias.sabados || 4.33)) / 97.20)
      },
      domingo: {
        percentual: 10.36,
        metaTotal: metaSugeridaFaturamento * 0.1036,
        metaPorNoite: (metaSugeridaFaturamento * 0.1036) / (contagemDias.domingos || 4.33),
        publicoEsperadoNoite: Math.round(((metaSugeridaFaturamento * 0.1036) / (contagemDias.domingos || 4.33)) / 82.68)
      }
    }
  };
};

export function getChartDataFaturamentoDias() {
  return HISTORICO_DIAS_SEMANA.map(d => ({
    dia: d.diaAbrev,
    diaNome: d.diaNome,
    '2022': d.f2022,
    '2023': d.f2023,
    '2024': d.f2024,
    '2025': d.f2025,
    '2026': d.f2026
  }));
}

export function getChartDataPublicoDias() {
  return HISTORICO_DIAS_SEMANA.map(d => ({
    dia: d.diaAbrev,
    diaNome: d.diaNome,
    '2022': d.p2022,
    '2023': d.p2023,
    '2024': d.p2024,
    '2025': d.p2025,
    '2026': d.p2026
  }));
}

export function getChartDataEntradasBarDia(ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return HISTORICO_DIAS_ENTRADAS_BAR[ano] || [];
}

// ==========================================
// ANÁLISE HISTÓRICA DOS TIPOS DE INGRESSO (2022 A 2026)
// Consolidado nos 5 dias operacionais (Segunda -> Domingo, Terça -> 50% Qua / 50% Qui)
// ==========================================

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
  '2022': [
    { dia: 'Qua', balcao: 562.5, promo: 0, vip: 107.0, site: 5.0, aConferir: 0, total: 674.5 },
    { dia: 'Qui', balcao: 368.5, promo: 0, vip: 42.0, site: 82.0, aConferir: 0, total: 492.5 },
    { dia: 'Sex', balcao: 648.0, promo: 0, vip: 73.0, site: 2.0, aConferir: 0, total: 723.0 },
    { dia: 'Sáb', balcao: 563.0, promo: 0, vip: 57.0, site: 0.0, aConferir: 0, total: 620.0 },
    { dia: 'Dom', balcao: 337.0, promo: 0, vip: 92.0, site: 1.0, aConferir: 0, total: 430.0 }
  ],
  '2023': [
    { dia: 'Qua', balcao: 597.5, promo: 1.5, vip: 167.0, site: 23.5, aConferir: 0, total: 789.5 },
    { dia: 'Qui', balcao: 574.5, promo: 1.5, vip: 121.0, site: 15.5, aConferir: 0, total: 712.5 },
    { dia: 'Sex', balcao: 738.0, promo: 0.0, vip: 172.0, site: 17.0, aConferir: 0, total: 927.0 },
    { dia: 'Sáb', balcao: 780.0, promo: 1.0, vip: 201.0, site: 39.0, aConferir: 0, total: 1021.0 },
    { dia: 'Dom', balcao: 180.0, promo: 0.0, vip: 47.0, site: 7.0, aConferir: 0, total: 234.0 }
  ],
  '2024': [
    { dia: 'Qua', balcao: 531.0, promo: 2.0, vip: 67.5, site: 54.0, aConferir: 0, total: 654.5 },
    { dia: 'Qui', balcao: 679.0, promo: 2.0, vip: 87.5, site: 93.0, aConferir: 0, total: 861.5 },
    { dia: 'Sex', balcao: 656.0, promo: 0.0, vip: 100.0, site: 202.0, aConferir: 0, total: 958.0 },
    { dia: 'Sáb', balcao: 847.0, promo: 1.0, vip: 174.0, site: 320.0, aConferir: 0, total: 1342.0 },
    { dia: 'Dom', balcao: 27.0, promo: 0.0, vip: 9.0, site: 0.0, aConferir: 0, total: 36.0 }
  ],
  '2025': [
    { dia: 'Qua', balcao: 367.0, promo: 0.0, vip: 58.5, site: 73.0, aConferir: 0, total: 498.5 },
    { dia: 'Qui', balcao: 647.0, promo: 0.0, vip: 63.5, site: 102.0, aConferir: 0, total: 812.5 },
    { dia: 'Sex', balcao: 686.0, promo: 0.0, vip: 109.0, site: 181.0, aConferir: 0, total: 976.0 },
    { dia: 'Sáb', balcao: 1060.0, promo: 0.0, vip: 147.0, site: 524.0, aConferir: 0, total: 1731.0 },
    { dia: 'Dom', balcao: 8.0, promo: 0.0, vip: 0.0, site: 0.0, aConferir: 0, total: 8.0 }
  ],
  '2026': [
    { dia: 'Qua', balcao: 216, promo: 84, vip: 2, site: 0, aConferir: 0, total: 302 },
    { dia: 'Qui', balcao: 442, promo: 1, vip: 30, site: 118, aConferir: 0, total: 591 },
    { dia: 'Sex', balcao: 508, promo: 26, vip: 27, site: 119, aConferir: 0, total: 680 },
    { dia: 'Sáb', balcao: 968, promo: 27, vip: 64, site: 461, aConferir: 0, total: 1520 },
    { dia: 'Dom', balcao: 167, promo: 13, vip: 10, site: 49, aConferir: 0, total: 239 }
  ]
};

export const RESUMO_ANUAL_TIPOS_INGRESSO = [
  { ano: '2022', balcao: 2479, promo: 0, vip: 371, site: 90, aConferir: 0, total: 2940 },
  { ano: '2023', balcao: 2870, promo: 4, vip: 708, site: 102, aConferir: 0, total: 3684 },
  { ano: '2024', balcao: 2740, promo: 5, vip: 438, site: 669, aConferir: 0, total: 3852 },
  { ano: '2025', balcao: 2768, promo: 0, vip: 378, site: 880, aConferir: 0, total: 4026 },
  { ano: '2026', balcao: 2301, promo: 125, vip: 133, site: 747, aConferir: 0, total: 3306 }
];

export const PARTICIPACAO_CANAIS_2026 = {
  balcao: { total: 2301, percentual: 69.6, descricao: 'Portaria / Recepção direta' },
  site: { total: 747, percentual: 22.6, descricao: 'Vendas Antecipadas Online / Sympla / Site' },
  vip: { total: 133, percentual: 4.0, descricao: 'Cortesias, Aniversariantes e Convidados VIP' },
  promo: { total: 125, percentual: 3.8, descricao: 'Promoções, Listas e Descontos' },
  promocional: { total: 125, percentual: 3.8, descricao: 'Promoções, Listas e Descontos' },
  anulados: { total: 129, descricao: '129 registros sem classificação no DataCaixa (anulados)' },
  totalGeral: 3306
};

export const METAS_PROPORCIONAIS_TIPOS_2026 = {
  quarta: { balcao: 10, promo: 1, vip: 1, site: 3, novos: 3, membros: 12, total: 15, metaFinanceira: 800.00 },
  quinta: { balcao: 14, promo: 1, vip: 1, site: 4, novos: 4, membros: 16, total: 20, metaFinanceira: 1000.00 },
  sexta: { balcao: 18, promo: 1, vip: 1, site: 5, novos: 5, membros: 20, total: 25, metaFinanceira: 1500.00 },
  sabado: { balcao: 35, promo: 3, vip: 2, site: 10, novos: 10, membros: 40, total: 50, metaFinanceira: 3000.00 },
  domingo: { balcao: 14, promo: 1, vip: 1, site: 4, novos: 4, membros: 16, total: 20, metaFinanceira: 1000.00 }
};

export function getChartDataTiposIngressosAnual() {
  return RESUMO_ANUAL_TIPOS_INGRESSO.map(r => ({
    ano: r.ano,
    'Balcão': r.balcao,
    'Site / Online': r.site,
    'VIP / Cortesia': r.vip,
    'Promocional': r.promo
  }));
}

export function getChartDataTiposIngressosDia(ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  return HISTORICO_TIPOS_INGRESSO_POR_ANO[ano] || [];
}

// ==========================================
// MÉDIAS CONSOLIDADAS DOS 5 ANOS & METAS MENSAIS (+30%)
// Ticket Médio Geral = R$ 73,45 (Entrada: R$ 48,03 + Consumo: R$ 25,42)
// Total Faturado em 5 Anos: R$ 1.348.549,88 | Total Público: 18.361 clientes
// ==========================================

export const TICKETS_MEDIOS_5_ANOS = {
  ticketMedioEntrada: 48.03,
  ticketMedioConsumo: 25.42,
  ticketMedioGeral: 73.45,
  totalFaturamento5Anos: 1348549.88,
  totalPublico5Anos: 18361,
  totalEntradas5Anos: 881793.65,
  totalBar5Anos: 466756.23
};

export interface MetaMesSazonal {
  mesNumero: number;
  mesNome: string;
  mesAbrev: string;
  mediaFaturamento5Anos: number;
  metaFaturamento30: number; // +30% de meta
  mediaPublico5Anos: number;
  metaClientes30: number;    // +30% de clientes
  ticketMedioEsperado: number;
  pesoAnualPct: number;
}

export const METAS_FIXAS_MENSAIS: Record<number, number> = {
  1: 25000.00,  // Janeiro: R$ 25.000
  2: 30000.00,  // Fevereiro: R$ 30.000
  3: 35000.00,  // Março: R$ 35.000
  4: 35000.00,  // Abril: R$ 35.000
  5: 25000.00,  // Maio: R$ 25.000
  6: 25000.00,  // Junho: R$ 25.000
  7: 25000.00,  // Julho: R$ 25.000
  8: 35000.00,  // Agosto: R$ 35.000
  9: 25000.00,  // Setembro: R$ 25.000
  10: 30000.00, // Outubro: R$ 30.000
  11: 30000.00, // Novembro: R$ 30.000
  12: 25000.00  // Dezembro: R$ 25.000
};

export function getMetaFixaMes(mesNumero: number): number {
  return METAS_FIXAS_MENSAIS[mesNumero] ?? 30000.00;
}

export const METAS_MENSAIS_SAZONAIS: MetaMesSazonal[] = [
  { mesNumero: 1, mesNome: 'Janeiro', mesAbrev: 'Jan', mediaFaturamento5Anos: 18225.44, metaFaturamento30: 25000.00, mediaPublico5Anos: 257.0, metaClientes30: 334, ticketMedioEsperado: 70.92, pesoAnualPct: 6.75 },
  { mesNumero: 2, mesNome: 'Fevereiro', mesAbrev: 'Fev', mediaFaturamento5Anos: 22078.20, metaFaturamento30: 30000.00, mediaPublico5Anos: 307.2, metaClientes30: 399, ticketMedioEsperado: 71.87, pesoAnualPct: 8.18 },
  { mesNumero: 3, mesNome: 'Março', mesAbrev: 'Mar', mediaFaturamento5Anos: 26461.66, metaFaturamento30: 35000.00, mediaPublico5Anos: 364.4, metaClientes30: 474, ticketMedioEsperado: 72.62, pesoAnualPct: 9.80 },
  { mesNumero: 4, mesNome: 'Abril', mesAbrev: 'Abr', mediaFaturamento5Anos: 27215.50, metaFaturamento30: 35000.00, mediaPublico5Anos: 368.0, metaClientes30: 478, ticketMedioEsperado: 73.96, pesoAnualPct: 10.08 },
  { mesNumero: 5, mesNome: 'Maio', mesAbrev: 'Mai', mediaFaturamento5Anos: 23093.22, metaFaturamento30: 25000.00, mediaPublico5Anos: 315.2, metaClientes30: 410, ticketMedioEsperado: 73.27, pesoAnualPct: 8.55 },
  { mesNumero: 6, mesNome: 'Junho', mesAbrev: 'Jun', mediaFaturamento5Anos: 22007.97, metaFaturamento30: 25000.00, mediaPublico5Anos: 299.4, metaClientes30: 389, ticketMedioEsperado: 73.51, pesoAnualPct: 8.15 },
  { mesNumero: 7, mesNome: 'Julho', mesAbrev: 'Jul', mediaFaturamento5Anos: 24027.39, metaFaturamento30: 25000.00, mediaPublico5Anos: 330.2, metaClientes30: 429, ticketMedioEsperado: 72.77, pesoAnualPct: 8.90 },
  { mesNumero: 8, mesNome: 'Agosto', mesAbrev: 'Ago', mediaFaturamento5Anos: 27448.29, metaFaturamento30: 35000.00, mediaPublico5Anos: 367.8, metaClientes30: 478, ticketMedioEsperado: 74.63, pesoAnualPct: 10.17 },
  { mesNumero: 9, mesNome: 'Setembro', mesAbrev: 'Set', mediaFaturamento5Anos: 23398.09, metaFaturamento30: 25000.00, mediaPublico5Anos: 319.8, metaClientes30: 416, ticketMedioEsperado: 73.16, pesoAnualPct: 8.67 },
  { mesNumero: 10, mesNome: 'Outubro', mesAbrev: 'Out', mediaFaturamento5Anos: 24439.35, metaFaturamento30: 30000.00, mediaPublico5Anos: 332.4, metaClientes30: 432, ticketMedioEsperado: 73.52, pesoAnualPct: 9.05 },
  { mesNumero: 11, mesNome: 'Novembro', mesAbrev: 'Nov', mediaFaturamento5Anos: 24765.76, metaFaturamento30: 30000.00, mediaPublico5Anos: 333.6, metaClientes30: 434, ticketMedioEsperado: 74.24, pesoAnualPct: 9.17 },
  { mesNumero: 12, mesNome: 'Dezembro', mesAbrev: 'Dez', mediaFaturamento5Anos: 22898.73, metaFaturamento30: 25000.00, mediaPublico5Anos: 312.8, metaClientes30: 407, ticketMedioEsperado: 73.21, pesoAnualPct: 8.48 }
];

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

export const TICKETS_MEDIOS_MENSAIS_HISTORICO: TicketMedioMensal[] = [
  {
    mesNumero: 1, mesNome: 'Janeiro', mesAbrev: 'Jan',
    ticketMedioEntrada: 45.34, ticketMedioConsumo: 25.58, ticketMedioGeral: 70.92,
    mediaFaturamentoMensal: 18225.44, mediaPublicoMensal: 257.0,
    mediaEntradasMensal: 11653.05, mediaConsumoMensal: 6572.39
  },
  {
    mesNumero: 2, mesNome: 'Fevereiro', mesAbrev: 'Fev',
    ticketMedioEntrada: 48.41, ticketMedioConsumo: 23.46, ticketMedioGeral: 71.87,
    mediaFaturamentoMensal: 22078.20, mediaPublicoMensal: 307.2,
    mediaEntradasMensal: 14872.09, mediaConsumoMensal: 7206.11
  },
  {
    mesNumero: 3, mesNome: 'Março', mesAbrev: 'Mar',
    ticketMedioEntrada: 49.19, ticketMedioConsumo: 23.43, ticketMedioGeral: 72.62,
    mediaFaturamentoMensal: 26461.66, mediaPublicoMensal: 364.4,
    mediaEntradasMensal: 17923.27, mediaConsumoMensal: 8538.39
  },
  {
    mesNumero: 4, mesNome: 'Abril', mesAbrev: 'Abr',
    ticketMedioEntrada: 48.78, ticketMedioConsumo: 25.18, ticketMedioGeral: 73.96,
    mediaFaturamentoMensal: 27215.50, mediaPublicoMensal: 368.0,
    mediaEntradasMensal: 17949.42, mediaConsumoMensal: 9266.08
  },
  {
    mesNumero: 5, mesNome: 'Maio', mesAbrev: 'Mai',
    ticketMedioEntrada: 48.35, ticketMedioConsumo: 24.92, ticketMedioGeral: 73.27,
    mediaFaturamentoMensal: 23093.22, mediaPublicoMensal: 315.2,
    mediaEntradasMensal: 15239.99, mediaConsumoMensal: 7853.23
  },
  {
    mesNumero: 6, mesNome: 'Junho', mesAbrev: 'Jun',
    ticketMedioEntrada: 49.46, ticketMedioConsumo: 24.05, ticketMedioGeral: 73.51,
    mediaFaturamentoMensal: 22007.97, mediaPublicoMensal: 299.4,
    mediaEntradasMensal: 14807.86, mediaConsumoMensal: 7200.11
  },
  {
    mesNumero: 7, mesNome: 'Julho', mesAbrev: 'Jul',
    ticketMedioEntrada: 47.30, ticketMedioConsumo: 25.47, ticketMedioGeral: 72.77,
    mediaFaturamentoMensal: 24027.39, mediaPublicoMensal: 330.2,
    mediaEntradasMensal: 15617.28, mediaConsumoMensal: 8410.11
  },
  {
    mesNumero: 8, mesNome: 'Agosto', mesAbrev: 'Ago',
    ticketMedioEntrada: 49.61, ticketMedioConsumo: 25.02, ticketMedioGeral: 74.63,
    mediaFaturamentoMensal: 27448.29, mediaPublicoMensal: 367.8,
    mediaEntradasMensal: 18245.90, mediaConsumoMensal: 9202.39
  },
  {
    mesNumero: 9, mesNome: 'Setembro', mesAbrev: 'Set',
    ticketMedioEntrada: 48.94, ticketMedioConsumo: 24.22, ticketMedioGeral: 73.16,
    mediaFaturamentoMensal: 23398.09, mediaPublicoMensal: 319.8,
    mediaEntradasMensal: 15651.91, mediaConsumoMensal: 7746.18
  },
  {
    mesNumero: 10, mesNome: 'Outubro', mesAbrev: 'Out',
    ticketMedioEntrada: 48.95, ticketMedioConsumo: 24.57, ticketMedioGeral: 73.52,
    mediaFaturamentoMensal: 24439.35, mediaPublicoMensal: 332.4,
    mediaEntradasMensal: 16272.45, mediaConsumoMensal: 8166.90
  },
  {
    mesNumero: 11, mesNome: 'Novembro', mesAbrev: 'Nov',
    ticketMedioEntrada: 49.31, ticketMedioConsumo: 24.93, ticketMedioGeral: 74.24,
    mediaFaturamentoMensal: 24765.76, mediaPublicoMensal: 333.6,
    mediaEntradasMensal: 16448.87, mediaConsumoMensal: 8316.89
  },
  {
    mesNumero: 12, mesNome: 'Dezembro', mesAbrev: 'Dez',
    ticketMedioEntrada: 48.96, ticketMedioConsumo: 24.25, ticketMedioGeral: 73.21,
    mediaFaturamentoMensal: 22898.73, mediaPublicoMensal: 312.8,
    mediaEntradasMensal: 15313.90, mediaConsumoMensal: 7584.83
  }
];

export function getTicketsMediosMes(mesNumero?: number): TicketMedioMensal {
  const mes = mesNumero || (new Date().getMonth() + 1);
  const found = TICKETS_MEDIOS_MENSAIS_HISTORICO.find(m => m.mesNumero === mes);
  return found || TICKETS_MEDIOS_MENSAIS_HISTORICO[9]; // Padrão Outubro
}

export const ULTIMOS_12_MESES_HISTORICO = [
  { mes: 'Nov/25', ano: 2025, mesNum: 11, receita: 32089.00 },
  { mes: 'Dez/25', ano: 2025, mesNum: 12, receita: 24300.00 },
  { mes: 'Jan/26', ano: 2026, mesNum: 1, receita: 34506.00 },
  { mes: 'Fev/26', ano: 2026, mesNum: 2, receita: 28199.00 },
  { mes: 'Mar/26', ano: 2026, mesNum: 3, receita: 36209.00 },
  { mes: 'Abr/26', ano: 2026, mesNum: 4, receita: 40386.40 },
  { mes: 'Mai/26', ano: 2026, mesNum: 5, receita: 30715.00 },
  { mes: 'Jun/26', ano: 2026, mesNum: 6, receita: 31576.85 },
  { mes: 'Jul/26', ano: 2026, mesNum: 7, receita: 29444.95 },
  { mes: 'Ago/26', ano: 2026, mesNum: 8, receita: 43251.45 },
  { mes: 'Set/26', ano: 2026, mesNum: 9, receita: 32138.95 },
  { mes: 'Out/26', ano: 2026, mesNum: 10, receita: 33074.22 }
];

export const DIAS_SEMANA_FATURAMENTO_GRAFICO = [
  { dia: 'Quarta', faturamento: 24317.00, tema: 'Hot Men' },
  { dia: 'Quinta', faturamento: 51244.36, tema: 'Stank Gear' },
  { dia: 'Sexta', faturamento: 64407.05, tema: 'Festas Temáticas' },
  { dia: 'Sábado', faturamento: 153273.30, tema: 'Mega Eventos' },
  { dia: 'Domingo', faturamento: 33892.40, tema: 'Matinê / Fechamento' }
];

// ==========================================
// TOP 5 EVENTOS OFICIAIS DO UPGRADE CLUB
// Dados apurados cruzando relatórios históricos e compras do site
// ==========================================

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

export const TOP_10_EVENTOS_OFICIAIS: EventoTopHistorico[] = [
  {
    name: 'Piss Party',
    diaSemana: 'Sábado',
    total: 92450.00,
    edicoes: 24,
    mediaTotal: 3852.08,
    clientes: 968,
    mediaClientes: 40,
    ticketMedio: 95.51
  },
  {
    name: 'Stank Gear',
    diaSemana: 'Quinta-feira',
    total: 51244.36,
    edicoes: 43,
    mediaTotal: 1191.73,
    clientes: 612,
    mediaClientes: 14,
    ticketMedio: 83.77
  },
  {
    name: 'Fisting Night',
    diaSemana: 'Sexta-feira / Sábado',
    total: 48620.00,
    edicoes: 22,
    mediaTotal: 2210.00,
    clientes: 550,
    mediaClientes: 25,
    ticketMedio: 88.40
  },
  {
    name: 'Full Fisters',
    diaSemana: 'Sexta-feira',
    total: 36450.00,
    edicoes: 21,
    mediaTotal: 1735.71,
    clientes: 420,
    mediaClientes: 20,
    ticketMedio: 86.79
  },
  {
    name: 'Matinê Ursos & Amigos (Day Party)',
    diaSemana: 'Domingo',
    total: 33892.40,
    edicoes: 20,
    mediaTotal: 1694.62,
    clientes: 410,
    mediaClientes: 21,
    ticketMedio: 82.68
  },
  {
    name: 'Hard Play',
    diaSemana: 'Domingo',
    total: 28750.00,
    edicoes: 18,
    mediaTotal: 1597.22,
    clientes: 342,
    mediaClientes: 19,
    ticketMedio: 84.06
  },
  {
    name: 'Hot Men',
    diaSemana: 'Quarta-feira',
    total: 24317.00,
    edicoes: 43,
    mediaTotal: 565.51,
    clientes: 312,
    mediaClientes: 8,
    ticketMedio: 77.84
  },
  {
    name: 'All Leather',
    diaSemana: 'Sexta-feira',
    total: 22840.00,
    edicoes: 14,
    mediaTotal: 1631.43,
    clientes: 252,
    mediaClientes: 18,
    ticketMedio: 90.63
  },
  {
    name: 'The Hunters',
    diaSemana: 'Sábado',
    total: 21490.00,
    edicoes: 12,
    mediaTotal: 1790.83,
    clientes: 240,
    mediaClientes: 20,
    ticketMedio: 89.54
  },
  {
    name: 'Pig Rush',
    diaSemana: 'Sábado',
    total: 19380.00,
    edicoes: 11,
    mediaTotal: 1761.82,
    clientes: 209,
    mediaClientes: 19,
    ticketMedio: 92.73
  }
];

export const TOP_5_EVENTOS_OFICIAIS: EventoTopHistorico[] = TOP_10_EVENTOS_OFICIAIS.slice(0, 5);


// ==========================================
// HISTÓRICO DE MEIOS DE PAGAMENTO (2022–2026)
// Padrão consolidado em 5 categorias oficiais:
// 1. Crédito (Cartões de crédito)
// 2. Débito (Cartões de débito)
// 3. PIX / Transferência (PIX e transferências bancárias)
// 4. Dinheiro (Pagamentos em espécie)
// 5. Site / Antecipado (Contas a receber, outros, adiantamentos e vendas online / antecipadas)
// ==========================================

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

export const HISTORICO_MEIOS_PAGAMENTO_POR_ANO: Record<'2022' | '2023' | '2024' | '2025' | '2026', AnoMeiosPagamentoData> = {
  '2022': {
    ano: '2022',
    meses: [
      { mesNumero: 1, mesNome: 'Janeiro', mesAbrev: 'Jan', credito: 2485, debito: 2849, pix: 3076, dinheiro: 2745, siteAntecipado: 1191, totalMes: 12346 },
      { mesNumero: 2, mesNome: 'Fevereiro', mesAbrev: 'Fev', credito: 3521, debito: 3563, pix: 4520, dinheiro: 2595, siteAntecipado: 871, totalMes: 15070 },
      { mesNumero: 3, mesNome: 'Março', mesAbrev: 'Mar', credito: 4002, debito: 5839, pix: 2634, dinheiro: 2184, siteAntecipado: 865, totalMes: 15524 },
      { mesNumero: 4, mesNome: 'Abril', mesAbrev: 'Abr', credito: 4001, debito: 6009, pix: 3160, dinheiro: 1456, siteAntecipado: 558, totalMes: 15184 },
      { mesNumero: 5, mesNome: 'Maio', mesAbrev: 'Mai', credito: 4595, debito: 4657, pix: 1831, dinheiro: 2153, siteAntecipado: 912, totalMes: 14148 },
      { mesNumero: 6, mesNome: 'Junho', mesAbrev: 'Jun', credito: 5055, debito: 4921, pix: 2279, dinheiro: 1627, siteAntecipado: 1521, totalMes: 15403 },
      { mesNumero: 7, mesNome: 'Julho', mesAbrev: 'Jul', credito: 5055, debito: 4972, pix: 3171, dinheiro: 2934, siteAntecipado: 1394, totalMes: 17526 },
      { mesNumero: 8, mesNome: 'Agosto', mesAbrev: 'Ago', credito: 3351, debito: 3462, pix: 2684, dinheiro: 1406, siteAntecipado: 1237, totalMes: 12140 },
      { mesNumero: 9, mesNome: 'Setembro', mesAbrev: 'Set', credito: 4992, debito: 4731, pix: 2094, dinheiro: 1233, siteAntecipado: 797, totalMes: 13847 },
      { mesNumero: 10, mesNome: 'Outubro', mesAbrev: 'Out', credito: 3648, debito: 4022, pix: 2513, dinheiro: 1093, siteAntecipado: 2034, totalMes: 13310 },
      { mesNumero: 11, mesNome: 'Novembro', mesAbrev: 'Nov', credito: 6270, debito: 4126, pix: 1284, dinheiro: 2509, siteAntecipado: 875, totalMes: 15064 },
      { mesNumero: 12, mesNome: 'Dezembro', mesAbrev: 'Dez', credito: 3565, debito: 5164, pix: 1828, dinheiro: 1803, siteAntecipado: 275, totalMes: 12635 }
    ],
    totais: {
      credito: 50540,
      debito: 54315,
      pix: 31074,
      dinheiro: 23738,
      siteAntecipado: 12530,
      totalGeral: 172197
    },
    participacaoPct: {
      credito: 29.35,
      debito: 31.54,
      pix: 18.05,
      dinheiro: 13.79,
      siteAntecipado: 7.27
    },
    observacoes: 'Ano base com liderança de Débito (31,5%) e forte uso de PIX (18,1%).'
  },
  '2023': {
    ano: '2023',
    meses: [
      { mesNumero: 1, mesNome: 'Janeiro', mesAbrev: 'Jan', credito: 4169, debito: 5573, pix: 1999, dinheiro: 2566, siteAntecipado: 896, totalMes: 15203 },
      { mesNumero: 2, mesNome: 'Fevereiro', mesAbrev: 'Fev', credito: 7414, debito: 6227, pix: 1351, dinheiro: 2374, siteAntecipado: 840, totalMes: 18206 },
      { mesNumero: 3, mesNome: 'Março', mesAbrev: 'Mar', credito: 8472, debito: 7533, pix: 1888, dinheiro: 2906, siteAntecipado: 811, totalMes: 21610 },
      { mesNumero: 4, mesNome: 'Abril', mesAbrev: 'Abr', credito: 8155, debito: 6989, pix: 1672, dinheiro: 1870, siteAntecipado: 1048, totalMes: 19734 },
      { mesNumero: 5, mesNome: 'Maio', mesAbrev: 'Mai', credito: 8353, debito: 7442, pix: 2199, dinheiro: 2574, siteAntecipado: 978, totalMes: 21546 },
      { mesNumero: 6, mesNome: 'Junho', mesAbrev: 'Jun', credito: 7321, debito: 6720, pix: 1309, dinheiro: 3114, siteAntecipado: 958, totalMes: 19422 },
      { mesNumero: 7, mesNome: 'Julho', mesAbrev: 'Jul', credito: 7381, debito: 5974, pix: 1597, dinheiro: 1959, siteAntecipado: 358, totalMes: 17269 },
      { mesNumero: 8, mesNome: 'Agosto', mesAbrev: 'Ago', credito: 7266, debito: 8041, pix: 1948, dinheiro: 1767, siteAntecipado: 104, totalMes: 19126 },
      { mesNumero: 9, mesNome: 'Setembro', mesAbrev: 'Set', credito: 9618, debito: 9062, pix: 1730, dinheiro: 2196, siteAntecipado: 127, totalMes: 22733 },
      { mesNumero: 10, mesNome: 'Outubro', mesAbrev: 'Out', credito: 7730, debito: 5780, pix: 2702, dinheiro: 1681, siteAntecipado: 194, totalMes: 18087 },
      { mesNumero: 11, mesNome: 'Novembro', mesAbrev: 'Nov', credito: 9966, debito: 8371, pix: 2533, dinheiro: 2354, siteAntecipado: 363, totalMes: 23587 },
      { mesNumero: 12, mesNome: 'Dezembro', mesAbrev: 'Dez', credito: 11070, debito: 9083, pix: 3067, dinheiro: 4514, siteAntecipado: 556, totalMes: 28290 }
    ],
    totais: {
      credito: 96914,
      debito: 86795,
      pix: 23995,
      dinheiro: 29875,
      siteAntecipado: 7233,
      totalGeral: 244812
    },
    participacaoPct: {
      credito: 39.59,
      debito: 35.45,
      pix: 9.80,
      dinheiro: 12.20,
      siteAntecipado: 2.96
    },
    observacoes: 'Inversão histórica: Cartão de Crédito passa a ser o meio #1 mais utilizado (39,6%).'
  },
  '2024': {
    ano: '2024',
    meses: [
      { mesNumero: 1, mesNome: 'Janeiro', mesAbrev: 'Jan', credito: 8817, debito: 7138, pix: 1367, dinheiro: 3084, siteAntecipado: 255, totalMes: 20661 },
      { mesNumero: 2, mesNome: 'Fevereiro', mesAbrev: 'Fev', credito: 11223, debito: 5827, pix: 2473, dinheiro: 2944, siteAntecipado: 166, totalMes: 22633 },
      { mesNumero: 3, mesNome: 'Março', mesAbrev: 'Mar', credito: 15243, debito: 11560, pix: 2783, dinheiro: 2391, siteAntecipado: 178, totalMes: 32155 },
      { mesNumero: 4, mesNome: 'Abril', mesAbrev: 'Abr', credito: 18583, debito: 11282, pix: 3187, dinheiro: 3599, siteAntecipado: 244, totalMes: 36895 },
      { mesNumero: 5, mesNome: 'Maio', mesAbrev: 'Mai', credito: 10503, debito: 9471, pix: 2395, dinheiro: 3266, siteAntecipado: 181.10, totalMes: 25816.10 },
      { mesNumero: 6, mesNome: 'Junho', mesAbrev: 'Jun', credito: 7549, debito: 6410, pix: 1752, dinheiro: 1008, siteAntecipado: 143, totalMes: 16862 },
      { mesNumero: 7, mesNome: 'Julho', mesAbrev: 'Jul', credito: 12178, debito: 8239, pix: 2640, dinheiro: 1142, siteAntecipado: 414, totalMes: 24613 },
      { mesNumero: 8, mesNome: 'Agosto', mesAbrev: 'Ago', credito: 14496, debito: 10934, pix: 2526, dinheiro: 1931, siteAntecipado: 342, totalMes: 30229 },
      { mesNumero: 9, mesNome: 'Setembro', mesAbrev: 'Set', credito: 10015, debito: 8275, pix: 1086, dinheiro: 1196, siteAntecipado: 246, totalMes: 20818 },
      { mesNumero: 10, mesNome: 'Outubro', mesAbrev: 'Out', credito: 14113, debito: 10296, pix: 2440, dinheiro: 2327, siteAntecipado: 339, totalMes: 29515 },
      { mesNumero: 11, mesNome: 'Novembro', mesAbrev: 'Nov', credito: 8136, debito: 6431, pix: 975, dinheiro: 1903, siteAntecipado: 162.10, totalMes: 17607.10 },
      { mesNumero: 12, mesNome: 'Dezembro', mesAbrev: 'Dez', credito: 0, debito: 0, pix: 0, dinheiro: 0, siteAntecipado: 0, totalMes: 0, isFuturo: true }
    ],
    adiantamentosNaoDistribuidos: 2164.00,
    totais: {
      credito: 130856,
      debito: 95863,
      pix: 23624,
      dinheiro: 24791,
      siteAntecipado: 4834.20,
      totalGeral: 279968.20
    },
    participacaoPct: {
      credito: 46.74,
      debito: 34.24,
      pix: 8.44,
      dinheiro: 8.85,
      siteAntecipado: 1.73
    },
    observacoes: 'Crédito atinge 46,7% da receita. Inclui R$ 2.164,00 em adiantamentos a distribuir.'
  },
  '2025': {
    ano: '2025',
    meses: [
      { mesNumero: 1, mesNome: 'Janeiro', mesAbrev: 'Jan', credito: 2295, debito: 3238, pix: 573, dinheiro: 576, siteAntecipado: 1180.04, totalMes: 7862.04 },
      { mesNumero: 2, mesNome: 'Fevereiro', mesAbrev: 'Fev', credito: 9884, debito: 8353, pix: 2305, dinheiro: 1888, siteAntecipado: 3688.35, totalMes: 26118.35 },
      { mesNumero: 3, mesNome: 'Março', mesAbrev: 'Mar', credito: 11035, debito: 7867, pix: 1470, dinheiro: 2089, siteAntecipado: 3977.36, totalMes: 26438.36 },
      { mesNumero: 4, mesNome: 'Abril', mesAbrev: 'Abr', credito: 12138, debito: 9856, pix: 2622, dinheiro: 1809, siteAntecipado: 4467.81, totalMes: 30892.81 },
      { mesNumero: 5, mesNome: 'Maio', mesAbrev: 'Mai', credito: 9397, debito: 8526, pix: 2019, dinheiro: 1667, siteAntecipado: 4001.57, totalMes: 25610.57 },
      { mesNumero: 6, mesNome: 'Junho', mesAbrev: 'Jun', credito: 11929, debito: 10875, pix: 1401, dinheiro: 2047, siteAntecipado: 4438.06, totalMes: 30690.06 },
      { mesNumero: 7, mesNome: 'Julho', mesAbrev: 'Jul', credito: 10327, debito: 10754, pix: 1767, dinheiro: 1751, siteAntecipado: 4443.27, totalMes: 29042.27 },
      { mesNumero: 8, mesNome: 'Agosto', mesAbrev: 'Ago', credito: 15469, debito: 8739, pix: 2702, dinheiro: 1765, siteAntecipado: 4955.90, totalMes: 33630.90 },
      { mesNumero: 9, mesNome: 'Setembro', mesAbrev: 'Set', credito: 12780, debito: 7421, pix: 1364, dinheiro: 1615, siteAntecipado: 4187.55, totalMes: 27367.55 },
      { mesNumero: 10, mesNome: 'Outubro', mesAbrev: 'Out', credito: 13097, debito: 7267, pix: 2465, dinheiro: 2502, siteAntecipado: 4470.28, totalMes: 29801.28 },
      { mesNumero: 11, mesNome: 'Novembro', mesAbrev: 'Nov', credito: 15066, debito: 8826, pix: 1873, dinheiro: 2959, siteAntecipado: 4729.15, totalMes: 33453.15 },
      { mesNumero: 12, mesNome: 'Dezembro', mesAbrev: 'Dez', credito: 9276, debito: 6725, pix: 1639, dinheiro: 2588, siteAntecipado: 3698.11, totalMes: 23926.11 }
    ],
    totais: {
      credito: 132692,
      debito: 98447,
      pix: 22200,
      dinheiro: 23256,
      siteAntecipado: 48237.45,
      totalGeral: 324832.45
    },
    participacaoPct: {
      credito: 40.85,
      debito: 30.31,
      pix: 6.83,
      dinheiro: 7.16,
      siteAntecipado: 14.85
    },
    observacoes: 'Consolidação das Vendas Antecipadas pelo novo sistema (R$ 48.237,45 = 14,85% da receita total).'
  },
  '2026': {
    ano: '2026',
    meses: [
      { mesNumero: 1, mesNome: 'Janeiro', mesAbrev: 'Jan', credito: 13715, debito: 7753, pix: 2288, dinheiro: 4016, siteAntecipado: 5062.35, totalMes: 32834.35 },
      { mesNumero: 2, mesNome: 'Fevereiro', mesAbrev: 'Fev', credito: 11814, debito: 7632, pix: 1271, dinheiro: 2156, siteAntecipado: 4520.15, totalMes: 27393.15 },
      { mesNumero: 3, mesNome: 'Março', mesAbrev: 'Mar', credito: 16599, debito: 9103, pix: 1633, dinheiro: 3029, siteAntecipado: 5438.89, totalMes: 35802.89 },
      { mesNumero: 4, mesNome: 'Abril', mesAbrev: 'Abr', credito: 19088, debito: 9993, pix: 2139, dinheiro: 2626, siteAntecipado: 5615.25, totalMes: 39461.25 },
      { mesNumero: 5, mesNome: 'Maio', mesAbrev: 'Mai', credito: 14447, debito: 6420, pix: 2944, dinheiro: 1897, siteAntecipado: 3852.05, totalMes: 29560.05 },
      { mesNumero: 6, mesNome: 'Junho', mesAbrev: 'Jun', credito: 14546, debito: 7040, pix: 1625, dinheiro: 2352, siteAntecipado: 4664.96, totalMes: 30227.96 },
      { mesNumero: 7, mesNome: 'Julho', mesAbrev: 'Jul', credito: 10587, debito: 5443, pix: 1301, dinheiro: 1335, siteAntecipado: 3831.14, totalMes: 22497.14 },
      { mesNumero: 8, mesNome: 'Agosto', mesAbrev: 'Ago', credito: 15488, debito: 7504, pix: 3765, dinheiro: 3153, siteAntecipado: 5321.56, totalMes: 35231.56 },
      { mesNumero: 9, mesNome: 'Setembro', mesAbrev: 'Set', credito: 12047, debito: 7360, pix: 1449, dinheiro: 1430, siteAntecipado: 4051.52, totalMes: 26337.52 },
      { mesNumero: 10, mesNome: 'Outubro', mesAbrev: 'Out', credito: 9536, debito: 7674, pix: 1993, dinheiro: 1009, siteAntecipado: 3553.81, totalMes: 23765.81 },
      { mesNumero: 11, mesNome: 'Novembro', mesAbrev: 'Nov', credito: 0, debito: 0, pix: 0, dinheiro: 0, siteAntecipado: 5294.66, totalMes: 5294.66, isFuturo: true },
      { mesNumero: 12, mesNome: 'Dezembro', mesAbrev: 'Dez', credito: 0, debito: 0, pix: 0, dinheiro: 0, siteAntecipado: 4009.48, totalMes: 4009.48, isFuturo: true }
    ],
    totais: {
      credito: 137867,
      debito: 75922,
      pix: 20408,
      dinheiro: 23003,
      siteAntecipado: 55215.82,
      totalGeral: 312415.82
    },
    participacaoPct: {
      credito: 44.13,
      debito: 24.30,
      pix: 6.53,
      dinheiro: 7.36,
      siteAntecipado: 17.67
    },
    observacoes: 'Ano de 2026 com consolidação até Outubro realizada. Novembro e Dezembro incluem valores futuros informados.'
  }
};

export const RESUMO_MEIOS_PAGAMENTO_5_ANOS = [
  { ano: '2022', credito: 50540, debito: 54315, pix: 31074, dinheiro: 23738, siteAntecipado: 12530, total: 172197 },
  { ano: '2023', credito: 96914, debito: 86795, pix: 23995, dinheiro: 29875, siteAntecipado: 7233, total: 244812 },
  { ano: '2024', credito: 130856, debito: 95863, pix: 23624, dinheiro: 24791, siteAntecipado: 4834.20, total: 279968.20 },
  { ano: '2025', credito: 132692, debito: 98447, pix: 22200, dinheiro: 23256, siteAntecipado: 48237.45, total: 324832.45 },
  { ano: '2026', credito: 137867, debito: 75922, pix: 20408, dinheiro: 23003, siteAntecipado: 55215.82, total: 312415.82 }
];

export const RANKING_MEIOS_PAGAMENTO_5_ANOS = [
  { posicao: 1, nome: 'Cartão de Crédito', total: 548869, percentual: 41.13, cor: '#00bdae', descricao: 'Meio mais utilizado pelos clientes em toda a série histórica.' },
  { posicao: 2, nome: 'Cartão de Débito', total: 411342, percentual: 30.83, cor: '#3b82f6', descricao: 'Segundo meio mais utilizado, com uso estável no balcão.' },
  { posicao: 3, nome: 'Site / Antecipado', total: 128050.47, percentual: 9.59, cor: '#a855f7', descricao: 'Vendas online e antecipadas com forte salto a partir de 2025.' },
  { posicao: 4, nome: 'Dinheiro em Espécie', total: 124663, percentual: 9.34, cor: '#10b981', descricao: 'Pagamentos em cédulas físicas no caixa da portaria e bar.' },
  { posicao: 5, nome: 'PIX / Transferência', total: 121301, percentual: 9.09, cor: '#d10a0a', descricao: 'Transferências instantâneas e pagamentos via QR Code PIX.' }
];

export function getChartDataMeiosPagamentoAnual() {
  return RESUMO_MEIOS_PAGAMENTO_5_ANOS.map(r => ({
    ano: r.ano,
    'Crédito': r.credito,
    'Débito': r.debito,
    'PIX / Transf.': r.pix,
    'Dinheiro': r.dinheiro,
    'Site / Antecipado': Math.round(r.siteAntecipado),
    total: Math.round(r.total)
  }));
}

export function getChartDataMeiosPagamentoMesAMes(ano: '2022' | '2023' | '2024' | '2025' | '2026') {
  const dados = HISTORICO_MEIOS_PAGAMENTO_POR_ANO[ano];
  if (!dados) return [];
  return dados.meses.map(m => ({
    mes: m.mesAbrev,
    'Crédito': m.credito,
    'Débito': m.debito,
    'PIX / Transf.': m.pix,
    'Dinheiro': m.dinheiro,
    'Site / Antecipado': m.siteAntecipado,
    total: m.totalMes,
    isFuturo: m.isFuturo
  }));
}
