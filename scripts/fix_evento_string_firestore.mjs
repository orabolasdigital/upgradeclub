import { initializeApp } from 'firebase/app';
import { initializeFirestore, doc, getDoc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: 'rgbarclub.firebaseapp.com',
  projectId: 'rgbarclub',
  storageBucket: 'rgbarclub.firebasestorage.app',
  messagingSenderId: '714023951034',
  appId: '1:94580691752:web:7ccd6621ec048f0bdeb61d',
  measurementId: 'G-5MN6Q706MV'
};

const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

async function fix() {
  const ref = doc(db, 'caixas_fechados', 'cx_20261114203708');
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    console.error('Doc not found!');
    process.exit(1);
  }

  const data = snap.data();
  const eventoObj = typeof data.evento === 'object' ? data.evento : null;
  const eventName = eventoObj?.title || eventoObj?.originalTitle || 'PISS PARTY';

  await updateDoc(ref, {
    evento: eventName,
    eventoNome: eventName,
    eventoDetalhes: eventoObj,
    eventoObj: eventoObj
  });

  console.log(`[SUCESSO] cx_20261114203708 atualizado! evento agora é string: "${eventName}", eventoDetalhes preservado.`);
  process.exit(0);
}

fix().catch(e => { console.error(e); process.exit(1); });
