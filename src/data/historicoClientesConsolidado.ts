/**
 * HISTÓRICO CONSOLIDADO DE CLIENTES — UPGRADE CLUB
 * Zerado para isolamento multi-projeto: o ranking de clientes do PDV
 * consome exclusivamente os dados reais do Firestore deste projeto.
 */

export interface ClienteConsolidado {
  posicao: number;
  nome: string;
  email: string;
  whatsapp: string;
  gastoTotal: number;
  visitas: number;
  anos: string;
  voucherConsumoCode: string;
  voucherEntradaCode: string;
  crmDocId: string;
}

export const TOP_30_CLIENTES_CONSOLIDADOS: ClienteConsolidado[] = [];

export const TOP_10_CLIENTES_OFICIAIS: Array<{
  posicao: number;
  name: string;
  nome: string;
  email: string;
  whatsapp: string;
  total: number;
  gastoTotal: number;
  totalGasto: number;
  visitas: number;
  eventosCount: number;
  ticketMedio: number;
  anos: string;
  voucherConsumoCode: string;
  voucherEntradaCode: string;
  crmDocId: string;
}> = [];

export const TOP_5_CLIENTES_OFICIAIS = TOP_10_CLIENTES_OFICIAIS.slice(0, 5);
