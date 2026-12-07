import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { porDentroDoRgGuide } from './guides_content/por_dentro_do_rg.mjs';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "rgbarclub");

async function main() {
  console.log('Atualizando guia POR DENTRO DO RG BAR CLUB (BnTPYsEIzCk5TUMTXtrb)...');
  const guideRef = doc(db, 'guides', porDentroDoRgGuide.id);

  await updateDoc(guideRef, {
    content: porDentroDoRgGuide.content.trim(),
    excerpt: porDentroDoRgGuide.excerpt,
    dataUltimaAtualizacao: new Date('2026-10-25T14:00:00Z').getTime()
  });

  console.log('✅ Guia atualizado com sucesso no Firestore!');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
