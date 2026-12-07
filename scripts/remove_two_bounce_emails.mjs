import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs, doc, updateDoc, setDoc } from 'firebase/firestore';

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

const targetEmails = [
  'smauelsme@hormail.com',
  'fabriciocardoso2025@putlook.com'
].map(e => e.trim().toLowerCase());

async function run() {
  console.log('--- Buscando contatos no CRM para remoção de e-mail inválido ---');
  
  const snap = await getDocs(collection(db, 'crm_contatos'));
  let updatedCount = 0;

  for (const docSnap of snap.docs) {
    const data = docSnap.data();
    const currentEmail = (data.email || '').trim().toLowerCase();
    
    if (targetEmails.includes(currentEmail)) {
      console.log(`[ENCONTRADO] Doc ID: ${docSnap.id} | Nome: ${data.nome || data.name} | E-mail: ${currentEmail}`);
      
      await updateDoc(doc(db, 'crm_contatos', docSnap.id), {
        email: '',
        email_removido_motivo: 'BOUNCE_CAMPANHA_INVALIDO',
        updatedAt: new Date().toISOString()
      });
      console.log(`[ATUALIZADO] Campo email limpo com sucesso para doc: ${docSnap.id}`);
      updatedCount++;
    }
  }

  console.log(`Total de cadastros com e-mail limpo no CRM: ${updatedCount}`);

  console.log('--- Gravando na coleção blocked_invalid_emails ---');
  for (const email of targetEmails) {
    const docKey = email.replace(/[/.]/g, '_');
    await setDoc(doc(db, 'blocked_invalid_emails', docKey), {
      email,
      reason: 'E-mail com erro de entrega/bounce (domínio ou endereço inválido)',
      source: 'BOUNCE_CAMPANHA',
      blockedAt: new Date().toISOString()
    }, { merge: true });
    console.log(`[BLOQUEADO NO BANCO] ${email} gravado em blocked_invalid_emails`);
  }

  console.log('Concluído com sucesso.');
  process.exit(0);
}

run().catch(err => {
  console.error('Erro na execução:', err);
  process.exit(1);
});
