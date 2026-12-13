import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

if (!getApps().length) {
  const rawProjectId = process.env.FIREBASE_PROJECT_ID;
  const projectId =
    rawProjectId && (rawProjectId.includes(':') || rawProjectId.startsWith('1:'))
      ? firebaseConfig.projectId
      : rawProjectId || firebaseConfig.projectId;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (projectId && clientEmail && privateKey) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
    });
  } else {
    initializeApp({
      projectId,
    });
  }
}

export const adminAuth = getAuth();
