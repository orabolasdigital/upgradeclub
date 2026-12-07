import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:94580691752:web:7ccd6621ec048f0bdeb61d"
};

const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

async function main() {
  const snap = await getDocs(collection(db, "custos"));
  console.log(`Total custos in firestore: ${snap.size}`);
  const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  console.log(JSON.stringify(list, null, 2));
}

main().catch(console.error);
