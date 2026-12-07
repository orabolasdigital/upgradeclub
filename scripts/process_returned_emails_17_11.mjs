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

const targetEmails = Array.from(new Set([
  'wiltonnunes632@gmail.com',
  'iagorsergio@gmail.com',
  'wesleydelrioalbernaz@gmail.com',
  'hugocmedeiros6@gmail.com',
  'paixaopedrocarloslimadapaixao@gmail.com',
  'prof.daniel.ctba@gmail.com',
  'yamauti2007@gmail.com',
  'aloisiosoares7@gmail.com',
  'francisco.cardoso.antonelli@gmail.com',
  'wendellmpi@gmail.com',
  'ruijdb@gmail.com',
  'raphaelsneves@gmail.com'
].map(e => e.trim().toLowerCase())));

async function run() {
  console.log("=== PROCESSANDO LISTA DE E-MAILS COM ERRO (17/11) ===");
  console.log(`Total de e-mails únicos: ${targetEmails.length}`);
  console.log(targetEmails);

  let removedEmailCount = 0;
  let deletedContactCount = 0;
  const report = [];

  // 1. Processar crm_contatos
  console.log("\n--- 1. Verificando crm_contatos ---");
  const crmSnap = await getDocs(collection(db, 'crm_contatos'));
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
        // EXCLUIR CONTATO
        await deleteDoc(doc(db, 'crm_contatos', d.id));
        deletedContactCount++;
        report.push({
          collection: 'crm_contatos',
          id: d.id,
          name,
          email: docEmail,
          action: 'CONTATO_EXCLUIDO',
          reason: 'Sem WhatsApp e sem CPF válido'
        });
        console.log(`[EXCLUÍDO] crm_contatos/${d.id} - ${name} (${docEmail}) - Sem telefone/CPF`);
      } else {
        // MANTER CONTATO E LIMPAR E-MAIL
        const existingTags = Array.isArray(data.tags) ? data.tags : [];
        if (!existingTags.includes('EMAIL_REMOVIDO')) existingTags.push('EMAIL_REMOVIDO');

        await updateDoc(doc(db, 'crm_contatos', d.id), {
          email: '',
          emailRemovidoEm: new Date().toISOString(),
          historicoEmailRemovido: docEmail,
          tags: existingTags,
          updatedAt: new Date().toISOString()
        });
        removedEmailCount++;
        report.push({
          collection: 'crm_contatos',
          id: d.id,
          name,
          email: docEmail,
          action: 'EMAIL_REMOVIDO_CONTATO_MANTIDO',
          phone: data.whatsapp || data.telefone || null,
          cpf: data.documento || data.cpf || null
        });
        console.log(`[E-MAIL REMOVIDO] crm_contatos/${d.id} - ${name} mantido com WhatsApp/CPF (${data.whatsapp || data.telefone || data.cpf})`);
      }
    }
  }

  // 2. Processar leads
  console.log("\n--- 2. Verificando leads ---");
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
        deletedContactCount++;
        report.push({
          collection: 'leads',
          id: d.id,
          name,
          email: docEmail,
          action: 'LEAD_EXCLUIDO',
          reason: 'Sem WhatsApp e sem CPF válido'
        });
        console.log(`[EXCLUÍDO] leads/${d.id} - ${name} (${docEmail}) - Sem telefone/CPF`);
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
        removedEmailCount++;
        report.push({
          collection: 'leads',
          id: d.id,
          name,
          email: docEmail,
          action: 'EMAIL_REMOVIDO_LEAD_MANTIDO',
          phone: data.whatsapp || data.phone || null,
          cpf: data.cpf || null
        });
        console.log(`[E-MAIL REMOVIDO] leads/${d.id} - ${name} mantido com telefone/CPF`);
      }
    }
  }

  // 3. Processar usuarios
  console.log("\n--- 3. Verificando usuarios ---");
  const usersSnap = await getDocs(collection(db, 'usuarios'));
  for (const d of usersSnap.docs) {
    const data = d.data();
    const docEmail = (data.email || '').trim().toLowerCase();

    if (docEmail && targetEmails.includes(docEmail)) {
      const phoneDigits = (data.whatsapp || data.telefone || '').replace(/\D/g, '');
      const cpfDigits = (data.cpf || data.documento || '').replace(/\D/g, '');
      const hasPhone = phoneDigits.length >= 10;
      const hasCpf = cpfDigits.length >= 11;

      if (!hasPhone && !hasCpf) {
        await deleteDoc(doc(db, 'usuarios', d.id));
        deletedContactCount++;
        console.log(`[EXCLUÍDO] usuarios/${d.id} - (${docEmail})`);
      } else {
        await updateDoc(doc(db, 'usuarios', d.id), {
          email: '',
          emailRemovidoEm: new Date().toISOString(),
          historicoEmailRemovido: docEmail,
          updatedAt: new Date().toISOString()
        });
        removedEmailCount++;
        console.log(`[E-MAIL REMOVIDO] usuarios/${d.id} - (${docEmail}) mantido com telefone/CPF`);
      }
    }
  }

  console.log("\n==========================================");
  console.log("=== RELATÓRIO FINAL DE HIGIENIZAÇÃO ===");
  console.log(`E-mails únicos da lista: ${targetEmails.length}`);
  console.log(`Contatos mantidos (e-mail limpo / preservados por tel/cpf): ${removedEmailCount}`);
  console.log(`Contatos excluídos (sem WhatsApp nem CPF): ${deletedContactCount}`);
  console.log("==========================================\n");
  console.log(JSON.stringify(report, null, 2));

  process.exit(0);
}

run().catch(err => {
  console.error("Erro na execução:", err);
  process.exit(1);
});
