import { db, auth, storage, OperationType, handleFirestoreError } from './firebase';

/**
 * Camada centralizada de acesso ao Firestore para PDV, Admin e CRM.
 * Garante que todas as leituras, escritas e resolução de campos administrativos
 * utilizem exclusivamente a mesma instância do projeto atual.
 */
export { db, auth, storage, OperationType, handleFirestoreError };
export const pdvDb = db;

import {
  setDoc as rawSetDoc,
  addDoc as rawAddDoc,
  updateDoc as rawUpdateDoc,
  deleteDoc as rawDeleteDoc,
} from 'firebase/firestore';

function isPainelDemoReadOnly(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname.startsWith('/painel') &&
    sessionStorage.getItem('adminDemoReadOnly') === 'true'
  );
}

function throwDemoReadOnly(action: string): never {
  const message = `Modo Degustação (somente leitura): não é possível ${action}. Contrate os módulos com o Suporte para liberar gravação.`;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('admin-demo-blocked', { detail: { message } }));
  }
  throw new Error(message);
}

export const setDoc: typeof rawSetDoc = ((...args: any[]) => {
  if (isPainelDemoReadOnly()) throwDemoReadOnly('salvar alterações');
  return (rawSetDoc as any)(...args);
}) as typeof rawSetDoc;

export const addDoc: typeof rawAddDoc = ((...args: any[]) => {
  if (isPainelDemoReadOnly()) throwDemoReadOnly('criar registros');
  return (rawAddDoc as any)(...args);
}) as typeof rawAddDoc;

export const updateDoc: typeof rawUpdateDoc = ((...args: any[]) => {
  if (isPainelDemoReadOnly()) throwDemoReadOnly('atualizar registros');
  return (rawUpdateDoc as any)(...args);
}) as typeof rawUpdateDoc;

export const deleteDoc: typeof rawDeleteDoc = ((...args: any[]) => {
  if (isPainelDemoReadOnly()) throwDemoReadOnly('excluir registros');
  return (rawDeleteDoc as any)(...args);
}) as typeof rawDeleteDoc;

export {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  startAt,
  startAfter,
  endAt,
  endBefore,
  writeBatch,
  runTransaction,
  serverTimestamp,
  increment,
  arrayUnion,
  arrayRemove,
  deleteField,
  Timestamp,
  documentId,
  getCountFromServer,
} from 'firebase/firestore';
