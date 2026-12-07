import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { melhoresDiasHorariosGuide } from './guides_content/melhores_dias_horarios.mjs';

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
  console.log('Atualizando guia OS MELHORES DIAS E HORÁRIOS DO RG BAR CLUB (LyNieoNDlhLov4ZQr2bv)...');
  const guideRef = doc(db, 'guides', melhoresDiasHorariosGuide.id);

  await updateDoc(guideRef, {
    content: melhoresDiasHorariosGuide.content.trim(),
    excerpt: melhoresDiasHorariosGuide.excerpt,
    dataUltimaAtualizacao: new Date('2026-10-25T14:00:00Z').getTime()
  });

  console.log('✅ Guia de Melhores Dias e Horários atualizado com sucesso no Firestore!');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
