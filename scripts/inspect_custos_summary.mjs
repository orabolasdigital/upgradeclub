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
  const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  
  const byCat = {};
  let totalGeral = 0;
  for (const item of list) {
    const cat = item.categoria || 'SEM_CATEGORIA';
    if (!byCat[cat]) byCat[cat] = [];
    const val = Number(item.valor) || 0;
    byCat[cat].push({ nome: item.nome, valor: val, frequencia: item.frequencia, id: item.id });
    totalGeral += val;
  }

  for (const cat in byCat) {
    const subtotal = byCat[cat].reduce((acc, x) => acc + x.valor, 0);
    console.log(`\n=== ${cat} (Subtotal: R$ ${subtotal.toFixed(2)}) ===`);
    byCat[cat].forEach(x => {
      console.log(` - ${x.nome}: R$ ${x.valor.toFixed(2)} (${x.frequencia}) [id: ${x.id}]`);
    });
  }
  console.log(`\n>>> TOTAL GERAL CUSTOS FIXOS: R$ ${totalGeral.toFixed(2)} <<<`);
}

main().catch(console.error);
