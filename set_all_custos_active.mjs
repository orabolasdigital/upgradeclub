import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs, doc, updateDoc } from 'firebase/firestore';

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
  console.log(`Setting ativo: true for ${snap.size} custos in firestore...`);
  
  let total = 0;
  for (const d of snap.docs) {
    const data = d.data();
    await updateDoc(doc(db, "custos", d.id), {
      ativo: true,
      updatedAt: new Date().toISOString()
    });
    total += Number(data.valor) || 0;
    console.log(` - [${data.categoria}] ${data.nome}: R$ ${Number(data.valor || 0).toFixed(2)} (ativo: true)`);
  }
  
  console.log(`Total mensal dos custos: R$ ${total.toFixed(2)}`);
}

main().catch(console.error);
