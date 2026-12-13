/**
 * HISTÓRICO DE PRODUTOS DE BAR — UPGRADE CLUB
 * Zerado para isolamento multi-projeto: o estoque e os relatórios de bar do PDV
 * consomem exclusivamente os dados reais do Firestore deste projeto.
 */

export interface HistoricoProdutoAnual {
  '2022': number;
  '2023': number;
  '2024': number;
  '2025': number;
  '2026': number;
  total: number;
}

export interface HistoricoProdutoMensal {
  m1: number;
  m2: number;
  m3: number;
  m4: number;
  m5: number;
  m6: number;
  m7: number;
  m8: number;
  m9: number;
  m10: number;
  m11: number;
  m12: number;
  total: number;
}

export interface HistoricoProdutoDiaSemana {
  seg: number;
  ter: number;
  qua: number;
  qui: number;
  sex: number;
  sab: number;
  dom: number;
  total: number;
}

export interface ItemHistoricoProduto {
  nomeOriginal: string;
  categoria: string;
  anual: HistoricoProdutoAnual;
  mensal: HistoricoProdutoMensal;
  diasSemana: HistoricoProdutoDiaSemana;
}

export const HISTORICO_PRODUTOS_BAR: ItemHistoricoProduto[] = [];

export const MESES_NOMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export function normalizarNome(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buscarHistoricoProduto(_nomeProduto: string): ItemHistoricoProduto | undefined {
  return undefined;
}

export interface MetricasEstoqueSazonal {
  mesNumero: number;
  mesNome: string;
  totalHistorico5Anos: number;
  mediaMensal: number;
  estoqueMinimoSemanal: number;
  estoqueMaximoMensal: number;
}

export function getMetricasEstoqueSazonal(
  _nomeProduto: string,
  mes: number = new Date().getMonth() + 1,
  defaultMin: number = 0,
  defaultMax: number = 0
): MetricasEstoqueSazonal {
  const mIndex = Math.max(1, Math.min(12, mes));
  const mesNome = MESES_NOMES[mIndex - 1];
  const minSemanal = defaultMin || 0;
  const maxMensal = Math.max(defaultMax || 0, minSemanal);
  return {
    mesNumero: mIndex,
    mesNome,
    totalHistorico5Anos: 0,
    mediaMensal: 0,
    estoqueMinimoSemanal: minSemanal,
    estoqueMaximoMensal: maxMensal,
  };
}

export function getTodosMesesEstoque(
  nomeProduto: string,
  defaultMin: number = 0,
  defaultMax: number = 0
): Record<number, MetricasEstoqueSazonal> {
  const result: Record<number, MetricasEstoqueSazonal> = {};
  for (let m = 1; m <= 12; m++) {
    result[m] = getMetricasEstoqueSazonal(nomeProduto, m, defaultMin, defaultMax);
  }
  return result;
}

export function getDemandaPorDiaSemana(_nomeProduto: string): {
  qua: number;
  qui: number;
  sex: number;
  sab: number;
  dom: number;
  totalSemana: number;
} {
  return { qua: 0, qui: 0, sex: 0, sab: 0, dom: 0, totalSemana: 0 };
}
