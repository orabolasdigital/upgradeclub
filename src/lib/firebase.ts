import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// @ts-ignore
import appletConfig from "../../firebase-applet-config.json";

const metaEnv = (import.meta as any).env || {};
const cfg = (appletConfig || {}) as Record<string, any>;

const hasExplicitEnvConfig = Boolean(metaEnv.VITE_FIREBASE_PROJECT_ID && metaEnv.VITE_FIREBASE_API_KEY);

const rawProjectId = hasExplicitEnvConfig
  ? metaEnv.VITE_FIREBASE_PROJECT_ID
  : (cfg.projectId || metaEnv.VITE_FIREBASE_PROJECT_ID || "");
const cleanProjectId = (rawProjectId && (rawProjectId.includes(':') || rawProjectId.startsWith('1:')))
  ? (cfg.projectId || "")
  : rawProjectId;

const firebaseConfig = {
  apiKey: (hasExplicitEnvConfig ? metaEnv.VITE_FIREBASE_API_KEY : cfg.apiKey) || metaEnv.VITE_FIREBASE_API_KEY || "",
  authDomain: (hasExplicitEnvConfig ? metaEnv.VITE_FIREBASE_AUTH_DOMAIN : cfg.authDomain) || metaEnv.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: cleanProjectId,
  storageBucket: (hasExplicitEnvConfig ? metaEnv.VITE_FIREBASE_STORAGE_BUCKET : cfg.storageBucket) || metaEnv.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: (hasExplicitEnvConfig ? metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID : cfg.messagingSenderId) || metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: (hasExplicitEnvConfig ? metaEnv.VITE_FIREBASE_APP_ID : cfg.appId) || metaEnv.VITE_FIREBASE_APP_ID || "",
  measurementId: (hasExplicitEnvConfig ? metaEnv.VITE_FIREBASE_MEASUREMENT_ID : cfg.measurementId) || metaEnv.VITE_FIREBASE_MEASUREMENT_ID || ""
};

const dbId = hasExplicitEnvConfig
  ? (metaEnv.VITE_FIREBASE_DATABASE_ID || "")
  : (cfg.firestoreDatabaseId || cfg.databaseId || metaEnv.VITE_FIREBASE_DATABASE_ID || "");

const app = initializeApp(firebaseConfig);
export const db = (dbId && dbId !== "(default)")
  ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true }, dbId)
  : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
export const auth = getAuth(app);
export const storage = getStorage(app);

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
}


export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo, null, 2));
  throw new Error(JSON.stringify(errInfo));
}
