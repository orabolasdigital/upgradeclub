import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, deleteDoc } from 'firebase/firestore';
import * as dotenv from 'dotenv';
import { DEFAULT_MENU_DATA } from './src/data/defaultMenu';

dotenv.config();

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function sync() {
  try {
    await deleteDoc(doc(db, 'system_settings', 'menu'));
    console.log('Successfully deleted the bad menu config. App will now fallback to the new DEFAULT_MENU_DATA.');
    process.exit(0);
  } catch (err) {
    console.error('Error', err);
    process.exit(1);
  }
}

sync();
