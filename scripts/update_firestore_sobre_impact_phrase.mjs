import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc, getDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: 'rgbarclub.firebaseapp.com',
  projectId: 'rgbarclub',
  storageBucket: 'rgbarclub.firebasestorage.app',
  messagingSenderId: '714023951034',
  appId: '1:714023951034:web:90fd7f32d3fc148f0dc083',
  measurementId: 'G-5MN6Q706MV'
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, 'rgbarclub');

async function main() {
  console.log('Lendo settings/sobre_config...');
  const docRef = doc(db, 'settings', 'sobre_config');
  const snap = await getDoc(docRef);

  if (!snap.exists()) {
    console.log('Documento sobre_config não existe!');
    process.exit(1);
  }

  const current = snap.data();
  console.log('impactPhrase atual:', current.impactPhrase);

  // Remove aspas
  const cleanPhrase = (current.impactPhrase || 'O QUE ACONTECE AQUI, FICA AQUI.')
    .replace(/^["'“”«»]+|["'“”«»]+$/g, '')
    .trim();

  console.log('Nova impactPhrase:', cleanPhrase);

  await updateDoc(docRef, {
    impactPhrase: cleanPhrase
  });

  console.log('✅ settings/sobre_config atualizado com sucesso no Firestore!');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
