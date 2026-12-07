import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';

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
  'wandersonsilvacorrea23@gmail.com',
  'francisco.cardoso.antonelli@gmail.com',
  'euguioliver@gmail.com',
  'prof.daniel.ctba@gmail.com',
  'aloisiosoares7@gmail.com',
  'klayserton@gmail.com',
  'yamauti2007@gmail.com',
  'wendellmpi@gmail.com',
  'ruijdb@gmail.com',
  'raphaelsneves@gmail.com'
].map(e => e.trim().toLowerCase());

async function run() {
  console.log("=== PROCESSANDO LISTA DE E-MAILS COM ERRO (15/11) ===");

  const crmSnap = await getDocs(collection(db, 'crm_contatos'));
  let updatedCount = 0;
  let deletedCount = 0;

  for (const d of crmSnap.docs) {
    const data = d.data();
    const docEmail = (data.email || '').trim().toLowerCase();

    if (docEmail && targetEmails.includes(docEmail)) {
      const phoneDigits = (data.whatsapp || data.telefone || data.phone || '').replace(/\D/g, '');
      const cpfDigits = (data.cpf || data.documento || '').replace(/\D/g, '');
      const hasPhone = phoneDigits.length >= 10;
      const hasCpf = cpfDigits.length >= 11;
      const name = `${data.nome || ''} ${data.sobrenome || ''}`.trim() || data.name || 'Sem Nome';

      if (!hasPhone && !hasCpf) {
        await deleteDoc(doc(db, 'crm_contatos', d.id));
        deletedCount++;
        console.log(`[EXCLUÍDO] crm_contatos/${d.id} - ${name} (${docEmail})`);
      } else {
        const existingTags = Array.isArray(data.tags) ? data.tags : [];
        if (!existingTags.includes('EMAIL_REMOVIDO')) existingTags.push('EMAIL_REMOVIDO');

        await updateDoc(doc(db, 'crm_contatos', d.id), {
          email: '',
          emailRemovidoEm: new Date().toISOString(),
          historicoEmailRemovido: docEmail,
          tags: existingTags,
          updatedAt: new Date().toISOString()
        });
        updatedCount++;
        console.log(`[E-MAIL REMOVIDO / CONTATO PRESERVADO] crm_contatos/${d.id} - ${name} | WhatsApp: ${data.whatsapp || data.telefone}`);
      }
    }
  }

  // Verificar leads
  const leadsSnap = await getDocs(collection(db, 'leads'));
  for (const d of leadsSnap.docs) {
    const data = d.data();
    const docEmail = (data.email || '').trim().toLowerCase();

    if (docEmail && targetEmails.includes(docEmail)) {
      const phoneDigits = (data.whatsapp || data.phone || '').replace(/\D/g, '');
      const cpfDigits = (data.cpf || data.documento || '').replace(/\D/g, '');
      const hasPhone = phoneDigits.length >= 10;
      const hasCpf = cpfDigits.length >= 11;
      const name = data.name || 'Sem Nome';

      if (!hasPhone && !hasCpf) {
        await deleteDoc(doc(db, 'leads', d.id));
        deletedCount++;
        console.log(`[EXCLUÍDO] leads/${d.id} - ${name} (${docEmail})`);
      } else {
        const existingTags = Array.isArray(data.tags) ? data.tags : [];
        if (!existingTags.includes('EMAIL_REMOVIDO')) existingTags.push('EMAIL_REMOVIDO');

        await updateDoc(doc(db, 'leads', d.id), {
          email: '',
          emailRemovidoEm: new Date().toISOString(),
          historicoEmailRemovido: docEmail,
          tags: existingTags,
          updatedAt: new Date().toISOString()
        });
        updatedCount++;
        console.log(`[E-MAIL REMOVIDO / LEAD PRESERVADO] leads/${d.id} - ${name}`);
      }
    }
  }

  console.log(`\n=== FIM DO PROCESSAMENTO: ${updatedCount} contatos preservados com e-mail limpo, ${deletedCount} excluídos ===`);
}

run().then(() => process.exit(0)).catch(e => {
  console.error(e);
  process.exit(1);
});
