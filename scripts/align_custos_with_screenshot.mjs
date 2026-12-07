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
  for (const d of snap.docs) {
    const data = d.data();
    if (d.id === "F0mTmieICnGmZdWf8zvI" || data.nome?.includes("SIISTEMA") || data.nome === "SITE / SIISTEMA") {
      console.log(`Updating ${d.id}: was ${data.nome} (${data.valor}) -> now SITE (100)`);
      await updateDoc(doc(db, "custos", d.id), {
        nome: "SITE",
        valor: 100
      });
    }
  }
  console.log("Done aligning custos with screenshot.");
}

main().catch(console.error);
