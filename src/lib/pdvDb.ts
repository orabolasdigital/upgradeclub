import { db, auth, storage, OperationType, handleFirestoreError } from './firebase';

/**
 * Camada centralizada de acesso ao Firestore para PDV, Admin e CRM.
 * Garante que todas as leituras, escritas e resolução de campos administrativos
 * utilizem exclusivamente a mesma instância do projeto atual.
 */
export { db, auth, storage, OperationType, handleFirestoreError };
export const pdvDb = db;

export {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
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
