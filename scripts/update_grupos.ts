import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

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

const officialGroups = [
  {
    title: '[RG] AGENDA (Comunidade)',
    link: 'https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5',
    desc: 'Canal de divulgação semanal dos eventos e recados do RG Bar Club, aberto a todos, só os administradores podem postar!',
    icon: 'calendar',
    status: 'ativo',
    category: 'Comunidades Oficiais'
  },
  {
    title: '[RG] CLUBE SP',
    link: 'https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha',
    desc: '',
    icon: 'chat',
    status: 'ativo',
    category: 'Comunidades Oficiais'
  },
  {
    title: '[RG] MEMBROS',
    link: 'https://chat.whatsapp.com/Kl21PU5wDqI8FNmAJw350n',
    desc: 'Apenas frequentadores e membros de São Paulo. Grupo destinado a conversas quentes entre homens e que curtem todos os tipos de fetiche e que frequentam o RG. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.',
    icon: 'chat',
    status: 'ativo',
    category: 'Comunidades Oficiais'
  },
  {
    title: '[RG] PIG & PISS',
    link: 'https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1',
    desc: 'Apenas frequentadores e membros que residem em São Paulo. Grupo destinado para quem curte pig, piss, spit e fluidos corporais. Qualquer compartilhamento inadequado ou ofensa resulta em remoção e bloqueio imediato.',
    icon: 'pig',
    status: 'ativo',
    category: 'Comunidades Oficiais'
  },
  {
    title: '[RG] FIST CLUB',
    link: 'https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ',
    desc: 'Apenas frequentadores e membros das noites de Fisting do clube. Grupo destinado para quem é praticante e frequentador de fist. Saiu por qualquer motivo, só entra fazendo cadastro presencialmente no evento de fisting',
    icon: 'fist',
    status: 'ativo',
    category: 'Comunidades Oficiais'
  },
  {
    title: '[RG] SCAT CLUB',
    link: 'https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6',
    desc: 'Apenas frequentadores e membros do evento Scat Raw do clube. Grupo destinado para quem é praticante de scat e praticas extremas. Saiu por qualquer motivo, só entra com o próximo voucher de compra do evento.',
    icon: 'poop',
    status: 'ativo',
    category: 'Comunidades Oficiais'
  },
  {
    title: '[RG] BRASIL',
    link: 'https://www.rgbarclub.com/guias/gruposwhatsapprgbarclub',
    desc: 'Lista de links de grupos de whatsapp do Brasil todo',
    icon: 'whatsapp',
    status: 'ativo',
    category: 'Comunidades Oficiais'
  }
];

const footerSocials = [
  { id: '1', type: 'whatsapp', link: 'https://wa.me/5511926596659' },
  { id: '2', type: 'instagram', link: 'https://www.instagram.com/rgbarclubleathers' },
  { id: '3', type: 'twitter', link: 'https://x.com/rgbarclub' },
  { id: '4', type: 'facebook', link: 'https://www.facebook.com/rgbarclubleatherss' },
  { id: '5', type: 'google', link: 'https://g.page/r/Cb9UOnX4uUusEAE/review' }
];

async function update() {
  try {
    const homeRef = doc(db, 'settings', 'home_config');
    const snap = await getDoc(homeRef);
    console.log("home_config exists:", snap.exists());
    if (snap.exists()) {
      console.log("Previous communities count:", snap.data().communities?.length);
    }

    await setDoc(homeRef, {
      communities: officialGroups,
      grupoCategories: ['Comunidades Oficiais', 'Grupos Facebook', 'Outros'],
      footerSocials: footerSocials
    }, { merge: true });

    console.log("✅ SUCCESS: Firestore settings/home_config updated with 7 deduplicated groups and updated socials!");
    process.exit(0);
  } catch (err) {
    console.error("❌ ERROR updating Firestore:", err);
    process.exit(1);
  }
}

update();
