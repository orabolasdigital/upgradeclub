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
  'isaacporpinobraz@yahoo.com',
  'adrianonegreiros@icloud.com',
  'guztavosilva@icloud.com',
  'smauelsme@hormail.com',
  'leandrocarmostro@gmail.com',
  'kayguy97@gmail.com',
  'carlos.pirespanzarini@gmail.com',
  'gabriel.albiere91@gmail.com',
  'costamarron076@gmail.com'
].map(e => e.trim().toLowerCase());

async function run() {
  console.log('=== REMOÇÃO DE E-MAILS COM ERRO DE DISPARO (BOUNCES) ===');
  console.log('Total de e-mails alvo:', targetEmails.length);

  // 1. Gravar todos em blocked_invalid_emails
  console.log('\n1. Gravando em blocked_invalid_emails...');
  for (const email of targetEmails) {
    const docKey = email.replace(/[@.]/g, '_');
    await setDoc(doc(db, 'blocked_invalid_emails', docKey), {
      email,
      reason: 'Erro de entrega no disparo de campanha (E-mail inexistente ou inválido)',
      blockedAt: new Date().toISOString(),
      source: 'BOUNCE_CAMPANHA'
    }, { merge: true });
    console.log(`✓ Bloqueado permanentemente: ${email} -> blocked_invalid_emails/${docKey}`);
  }

  // 2. Buscar em crm_contatos e remover o e-mail mantendo o cadastro
  console.log('\n2. Atualizando crm_contatos...');
  const crmSnap = await getDocs(collection(db, 'crm_contatos'));
  let updatedCount = 0;

  for (const d of crmSnap.docs) {
    const data = d.data();
    const docEmail = (data.email || '').trim().toLowerCase();

    if (docEmail && targetEmails.includes(docEmail)) {
      const hist = Array.isArray(data.historico) ? [...data.historico] : [];
      hist.unshift({
        date: new Date().toISOString(),
        canal: 'SISTEMA_EMAIL',
        description: `E-mail ${docEmail} removido automaticamente do cadastro por falha de entrega no disparo de campanha. Cadastro e histórico preservados.`
      });

      await updateDoc(doc(db, 'crm_contatos', d.id), {
        email: '',
        ultimoEmailInvalidoRemovido: docEmail,
        emailRemovidoEm: new Date().toISOString(),
        historico: hist,
        updatedAt: new Date().toISOString()
      });

      console.log(`✓ CRM Contato ${d.id} (${data.nome || data.name}) atualizado: e-mail ${docEmail} removido.`);
      updatedCount++;
    }
  }

  console.log(`\n=== CONCLUÍDO ===`);
  console.log(`Total de e-mails adicionados à blacklist de e-mails: ${targetEmails.length}`);
  console.log(`Total de cadastros atualizados em crm_contatos: ${updatedCount}`);
  process.exit(0);
}

run().catch(err => {
  console.error('Erro:', err);
  process.exit(1);
});
