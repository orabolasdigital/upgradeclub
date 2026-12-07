import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs } from 'firebase/firestore';
import { HISTORICO_PRODUTOS_BAR } from '../src/data/historicoProdutosBar.ts';
import fs from 'fs';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: 'rgbarclub.firebaseapp.com',
  projectId: 'rgbarclub',
  storageBucket: 'rgbarclub.firebasestorage.app',
  messagingSenderId: '714023951034',
  appId: '1:714023951034:web:90fd7f32d3fc148f0dc083'
};
const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

async function run() {
  console.log("Fetching pdv_produtos from Firestore...");
  const snap = await getDocs(collection(db, 'pdv_produtos'));
  const dbProds = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  console.log(`Total pdv_produtos in Firestore: ${dbProds.length}`);

  // Dump to inspect
  fs.writeFileSync('scripts/firestore_pdv_produtos_dump.json', JSON.stringify(dbProds, null, 2));

  // Check how many of the 125 items from HISTORICO_PRODUTOS_BAR are in Firestore
  console.log(`Total items in HISTORICO_PRODUTOS_BAR: ${HISTORICO_PRODUTOS_BAR.length}`);

  const normalize = (s) => (s || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');

  const matched = [];
  const missing = [];

  for (const item of HISTORICO_PRODUTOS_BAR) {
    const normName = normalize(item.nomeOriginal);
    const found = dbProds.find(p => {
      const pName = normalize(p.nome || p.name);
      return pName === normName || pName.includes(normName) || normName.includes(pName);
    });

    if (found) {
      matched.push({ item, found });
    } else {
      missing.push(item);
    }
  }

  console.log(`\nMatched products: ${matched.length}`);
  console.log(`Missing products: ${missing.length}`);

  if (missing.length > 0) {
    console.log("\n--- SAMPLES OF MISSING PRODUCTS ---");
    for (const m of missing.slice(0, 20)) {
      console.log(`- "${m.nomeOriginal}" (Categoria: ${m.categoria}) [Total: ${m.anual.total}]`);
    }
  }

  console.log("\n--- ACTIVE VS INACTIVE IN FIRESTORE ---");
  let activeCount = 0;
  let inactiveCount = 0;
  for (const p of dbProds) {
    if (p.ativo === false || p.status === 'inativo' || p.oculto === true) {
      inactiveCount++;
    } else {
      activeCount++;
    }
  }
  console.log(`Active: ${activeCount}`);
  console.log(`Inactive / Hidden: ${inactiveCount}`);
}

run().catch(console.error);
