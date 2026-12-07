import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc } from 'firebase/firestore';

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
const db = getFirestore(app, 'rgbarclub');

async function checkAndFixHomeConfig() {
  const ref = doc(db, 'settings', 'home_config');
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data();
    console.log('radarResting atual:', data.radarResting);
    
    // Atualizar para 'Abriremos em breve'
    const newRadarResting = {
      ...(data.radarResting || {}),
      text: 'Abriremos em breve',
      icon: data.radarResting?.icon || 'battery'
    };

    await updateDoc(ref, {
      radarResting: newRadarResting
    });
    console.log('✓ settings/home_config atualizado com sucesso:', newRadarResting);
  } else {
    console.log('Documento settings/home_config não existe');
  }
  process.exit(0);
}

checkAndFixHomeConfig().catch(e => { console.error(e); process.exit(1); });
