import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs, doc, updateDoc, deleteDoc, setDoc } from 'firebase/firestore';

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
  'hnrqalmada@gmail.com',
  'tomrufino2018@gmail.com',
  'arquomedesborges58@gmail.com',
  'eduardo@gmail.com',
  'jhon@uol.com.br',
  'arnaldogula13@gmail.com',
  'wadsonsmachado@gmail.com',
  'ocris@gmail.com',
  'edsongeraldo2025@gmail.com',
  'jhsnajed@gmail.com',
  'rosariooliveirarosario0333@gmail.com',
  'izaquelosblanco@usp.br'
].map(e => e.trim().toLowerCase());

async function run() {
  console.log('--- 1. Analisando contatos no CRM ---');
  const snap = await getDocs(collection(db, 'crm_contatos'));
  
  let deletedCount = 0;
  let clearedEmailCount = 0;
  let notFound = [...targetEmails];

  for (const docSnap of snap.docs) {
    const data = docSnap.data();
    const currentEmail = (data.email || '').trim().toLowerCase();

    if (targetEmails.includes(currentEmail)) {
      notFound = notFound.filter(e => e !== currentEmail);
      
      const phoneDigits = (data.whatsapp || data.telefone || data.phone || '').replace(/\D/g, '');
      const cpfDigits = (data.cpf || data.documento || '').replace(/\D/g, '');
      
      const hasValidPhone = phoneDigits.length >= 10;
      const hasValidCpf = cpfDigits.length >= 5;

      console.log(`\nDoc ID: ${docSnap.id} | Nome: "${data.nome || data.name || ''}" | Email: "${currentEmail}"`);
      console.log(`   Telefone/WhatsApp: "${data.whatsapp || data.telefone || ''}" (dígitos: ${phoneDigits})`);
      console.log(`   CPF/Doc: "${data.cpf || data.documento || ''}" (dígitos: ${cpfDigits})`);
      console.log(`   Has valid phone? ${hasValidPhone} | Has valid CPF? ${hasValidCpf}`);

      if (!hasValidPhone && !hasValidCpf) {
        console.log(`   -> AÇÃO: EXCLUIR CONTATO (sem WhatsApp e sem CPF)`);
        await deleteDoc(doc(db, 'crm_contatos', docSnap.id));
        deletedCount++;
      } else {
        console.log(`   -> AÇÃO: MANTER CONTATO E LIMPAR E-MAIL (possui WhatsApp ou CPF cadastrado)`);
        await updateDoc(doc(db, 'crm_contatos', docSnap.id), {
          email: '',
          email_removido_motivo: 'BOUNCE_CAMPANHA_INVALIDO',
          updatedAt: new Date().toISOString()
        });
        clearedEmailCount++;
      }
    }
  }

  console.log('\n--- 2. Resumo das Ações no CRM ---');
  console.log(`Contatos excluídos por não terem WhatsApp nem CPF: ${deletedCount}`);
  console.log(`Contatos mantidos com e-mail limpo por terem WhatsApp ou CPF: ${clearedEmailCount}`);
  if (notFound.length > 0) {
    console.log(`E-mails que não foram encontrados no crm_contatos (já não existiam ou já removidos):`, notFound);
  }

  console.log('\n--- 3. Gravando todos os 12 e-mails na coleção blocked_invalid_emails (Blacklist) ---');
  for (const email of targetEmails) {
    const docKey = email.replace(/[/.]/g, '_');
    await setDoc(doc(db, 'blocked_invalid_emails', docKey), {
      email,
      reason: 'E-mail com erro de entrega/bounce (domínio ou endereço inválido)',
      source: 'BOUNCE_CAMPANHA',
      blockedAt: new Date().toISOString()
    }, { merge: true });
    console.log(`[BLACKLIST SALVA] ${email} registrado com sucesso em blocked_invalid_emails`);
  }

  console.log('\nFinalizado com sucesso.');
  process.exit(0);
}

run().catch(err => {
  console.error('Erro:', err);
  process.exit(1);
});
