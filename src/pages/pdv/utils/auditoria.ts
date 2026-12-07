import { addDoc, collection } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

export type AuditActionType =
  | 'checkin'
  | 'checkout'
  | 'transfer_comanda'
  | 'abertura_caixa'
  | 'fechamento_caixa'
  | 'fechamento_caixa_auditoria'
  | 'cadastro_cliente'
  | 'adicionar_item'
  | 'remover_item'
  | 'validacao_reserva'
  | 'dar_baixa_reserva'
  | 'restaurar_caixa'
  | 'abertura_comanda_manual'
  | 'abertura_caixa_locacao'
  | 'atualizacao_crm';

export interface AuditLogEntry {
  tipoAcao: AuditActionType;
  usuario: string;
  timestamp: string;
  detalhes: Record<string, any>;
  status?: 'ativo' | 'restaurado';
}

const getOperador = () =>
  sessionStorage.getItem('pdv_funcionarioCaixa') ||
  localStorage.getItem('pdv_funcionarioCaixa') ||
  sessionStorage.getItem('adminUsername') ||
  localStorage.getItem('adminUsername') ||
  'Operador';

export async function registrarAuditoria(
  tipoAcao: AuditActionType,
  detalhes: Record<string, any>,
  usuario?: string
): Promise<void> {
  try {
    const entry: AuditLogEntry = {
      tipoAcao,
      usuario: usuario || getOperador(),
      timestamp: new Date().toISOString(),
      detalhes,
      status: 'ativo',
    };
    await addDoc(collection(db, 'pdv_logs'), entry);
  } catch (e) {
    console.error('[Auditoria] Erro ao registrar log:', e);
  }
}
