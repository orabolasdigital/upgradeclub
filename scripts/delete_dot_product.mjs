import { initializeApp } from 'firebase/app';
import { initializeFirestore, doc, deleteDoc, getDoc, collection, getDocs } from 'firebase/firestore';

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

async function removeDotProduct() {
  console.log('Buscando produto "." em pdv_produtos...');
  const snap = await getDocs(collection(db, 'pdv_produtos'));
  let deletedCount = 0;

  for (const d of snap.docs) {
    const data = d.data();
    const nome = (data.nome || '').trim();
    if (nome === '.' || d.id === 'prod_cardapio_1781711603565_1019') {
      console.log(`Encontrado produto para remover: ID=${d.id}, Nome="${data.nome}", Categoria="${data.categoria}"`);
      await deleteDoc(doc(db, 'pdv_produtos', d.id));
      console.log(`✓ Documento ${d.id} excluído com sucesso de pdv_produtos!`);
      deletedCount++;
    }
  }

  // Verificar se existe em outras coleções
  const extraCollections = ['produtos', 'bar_produtos', 'estoque'];
  for (const col of extraCollections) {
    try {
      const extraSnap = await getDocs(collection(db, col));
      for (const d of extraSnap.docs) {
        const data = d.data();
        if ((data.nome || '').trim() === '.') {
          console.log(`Encontrado em ${col}: ID=${d.id}`);
          await deleteDoc(doc(db, col, d.id));
          console.log(`✓ Documento ${d.id} excluído de ${col}!`);
          deletedCount++;
        }
      }
    } catch (e) {
      // Coleção não existe ou vazia
    }
  }

  console.log(`\nTotal de itens removidos: ${deletedCount}`);
  process.exit(0);
}

removeDotProduct().catch(e => {
  console.error('Erro ao remover produto:', e);
  process.exit(1);
});
