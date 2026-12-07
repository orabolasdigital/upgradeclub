import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, doc, updateDoc, getDoc, getDocs, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:94580691752:web:7ccd6621ec048f0bdeb61d",
  measurementId: "G-5MN6Q706MV"
};

const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

async function migrateSucosEAguas() {
  console.log('=== ATUALIZANDO CATEGORIA NO FIRESTORE: Sucos e Águas ===');

  // 1. Atualizar produtos em pdv_produtos
  const snap = await getDocs(collection(db, 'pdv_produtos'));
  const targetProducts = [
    'ÁGUA SEM GÁS',
    'Água Com Gás',
    'ÁGUA DE COCO',
    'SUCO LARANJA',
    'SUCO MARACUJÁ',
    'SUCO UVA'
  ];

  let updatedCount = 0;
  for (const d of snap.docs) {
    const data = d.data();
    const nome = (data.nome || '').trim();
    const cat = (data.categoria || '').trim();

    // Se o produto for um dos sucos ou qualquer item que estiver na categoria "Águas"
    const isTarget = targetProducts.some(t => t.toLowerCase() === nome.toLowerCase()) || 
                     cat.toLowerCase() === 'águas' || 
                     cat.toLowerCase() === 'aguas' || 
                     cat.toLowerCase() === 'água' || 
                     cat.toLowerCase() === 'agua';

    if (isTarget) {
      console.log(`Atualizando produto ${d.id} ("${nome}"): Categoria antiga "${cat}" -> "Sucos e Águas"`);
      await updateDoc(doc(db, 'pdv_produtos', d.id), {
        categoria: 'Sucos e Águas',
        updatedAt: new Date().toISOString()
      });
      updatedCount++;
    }
  }
  console.log(`✓ Total de produtos atualizados em pdv_produtos: ${updatedCount}`);

  // 2. Atualizar system_settings/pdv
  const pdvConfigRef = doc(db, 'system_settings', 'pdv');
  const pdvConfigSnap = await getDoc(pdvConfigRef);
  if (pdvConfigSnap.exists()) {
    const data = pdvConfigSnap.data();
    const cats = data.categorias || [];
    const newCats = cats.map(c => {
      if (c === 'Águas' || c === 'águas' || c === 'Aguas' || c === 'aguas') {
        return 'Sucos e Águas';
      }
      return c;
    });

    if (!newCats.includes('Sucos e Águas')) {
      newCats.push('Sucos e Águas');
    }

    const payload = {
      categorias: Array.from(new Set(newCats))
    };

    if (data.tributacao) {
      const trib = { ...data.tributacao };
      if (trib['Águas'] && !trib['Sucos e Águas']) {
        trib['Sucos e Águas'] = { ...trib['Águas'] };
      }
      payload.tributacao = trib;
    }

    await setDoc(pdvConfigRef, payload, { merge: true });
    console.log('✓ system_settings/pdv atualizado com categoria "Sucos e Águas"!');
  }

  console.log('\n=== MIGRAÇÃO CONCLUÍDA COM SUCESSO! ===');
  process.exit(0);
}

migrateSucosEAguas().catch(err => {
  console.error('Erro na migração:', err);
  process.exit(1);
});
