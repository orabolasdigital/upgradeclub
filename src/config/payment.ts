/**
 * FLUXO DE PAGAMENTO ESTÁVEL — NÃO ALTERAR SEM AUTORIZAÇÃO
 * 
 * Configuração central do Checkout Bricks do Mercado Pago.
 * Garantir que os métodos de pagamento habilitados/desabilitados sejam mantidos globais.
 */

export const ENABLED_PAYMENT_METHODS: any = {
  creditCard: "all" as const,
  debitCard: "all" as const,
  bankTransfer: "all" as const,
  types: {
    excluded: ["ticket", "atm", "digital_currency"]
  }
};
