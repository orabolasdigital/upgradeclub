import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';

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

async function run() {
  const guideRef = doc(db, 'guides', 'desafios_rg_bar_club');
  const slingImage = 'https://static.wixstatic.com/media/02c8e0_aab9a0ac7cee49f9871f231f7d1963c0~mv2.png';

  await updateDoc(guideRef, {
    title: 'Desafios da Noite do RGBARCLUB',
    seoTitle: 'Desafios da Noite do RGBARCLUB | RG Bar Club',
    imageUrl: slingImage,
    socialShareImage: slingImage,
    slugHistory: [
      'desafios-rg-bar-club',
      'desafiosrg',
      'desafios-rg',
      'desafios',
      'desafiosrgbarclub',
      'desafiosdanoitedorgbarclub'
    ],
    dataUltimaAtualizacao: Date.now()
  });

  console.log('GUIA DESAFIOS ATUALIZADO COM SUCESSO!');
}

run().catch(console.error);
