export interface RelatoriosData {
  start: Date;
  end: Date;
  prevStart: Date;
  prevEnd: Date;
  comandas: any[];
  prevComandas: any[];
  caixas: any[];
  compras: any[];
  clientesCriados: any[];
  allComandas: any[];
  allCaixas: any[];
  allProdutos: any[];
  allClientes: any[];
  allEventos: any[];
  allCompras: any[];
  allContasPagar: any[];
  allContasReceber: any[];
  allCustos: any[];
  config: any;

  // Dados consolidados históricos (2022, 2023, 2024 e projeções)
  historicoMeses?: any[];
  composicaoAnual?: any[];
  ticketsMedios5Anos?: any;
  metasMensaisSazonais?: any;
  top5EventosOficiais?: any[];
  historicoProdutosBar?: any[];
  historicoMeiosPagamento?: any;
  rankingMeiosPagamento?: any[];
  resumoMeiosPagamento5Anos?: any[];
  onNavigateToBar?: () => void;
}

export interface TabProps {
  data: RelatoriosData;
  setTab?: (tab: string) => void;
  onNavigateToBar?: () => void;
}
