import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc, setDoc, collection, getDocs, query, where } from 'firebase/firestore';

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

async function applyEidiBlacklist() {
  console.log('--- APLICANDO BLACKLIST EM EIDI SAN NO FIRESTORE ---');

  const targetIds = ['3qi4jtbx0ou', '2yl6ieyndjf'];

  for (const id of targetIds) {
    const crmRef = doc(db, 'crm_contatos', id);
    const crmSnap = await getDoc(crmRef);

    if (crmSnap.exists()) {
      const data = crmSnap.data();
      const existingTags = Array.isArray(data.tags) ? data.tags : [];
      const cleanTags = existingTags.filter(t => t !== 'ATIVO' && t !== 'MEMBRO' && t !== 'MEMBROS' && t !== 'VIP' && t !== 'OURO');
      if (!cleanTags.includes('BLACKLIST')) cleanTags.unshift('BLACKLIST');
      if (!cleanTags.includes('BLOQUEADO')) cleanTags.push('BLOQUEADO');
      if (!cleanTags.includes('PROIBIDO SITE')) cleanTags.push('PROIBIDO SITE');
      if (!cleanTags.includes('RESTRITO')) cleanTags.push('RESTRITO');

      const existingHist = Array.isArray(data.historico) ? data.historico : [];
      existingHist.unshift({
        date: new Date().toISOString(),
        canal: 'SISTEMA',
        description: 'Cliente incluído na lista de Blacklist/Restrito por determinação da administração. Bloqueado em todos os canais do RG, site, PDV balcão e vouchers.'
      });

      await updateDoc(crmRef, {
        status: 'BLACKLIST',
        tags: cleanTags,
        bloqueado: true,
        blacklisted: true,
        bloqueadoSite: true,
        bloqueadoPdv: true,
        motivoBloqueio: 'Bloqueado por determinação da administração (Blacklist/Restrito). Proibido acesso ao site, PDV e canais.',
        historico: existingHist,
        updatedAt: new Date().toISOString()
      });

      console.log(`✓ CRM Contato ${id} (${data.nome || ''} - ${data.email || ''}) atualizado com sucesso como BLACKLIST.`);
    } else {
      console.warn(`⚠️ CRM Contato ${id} não encontrado!`);
    }
  }

  // 2. Registrar na coleção blocked_invalid_emails
  const blockEntries = [
    {
      id: 'simplyeidi_yahoo_com',
      email: 'simplyeidi@yahoo.com',
      nome: 'Eidi San',
      whatsapp: '11988675200',
      reason: 'Blacklist definitiva - Proibido acesso a todos os canais do RG, compras no site e cadastro no PDV'
    },
    {
      id: 'simplyeidi_gmail_com',
      email: 'simplyeidi@gmail.com',
      nome: 'Eidi San',
      whatsapp: '11988675200',
      reason: 'Blacklist definitiva - Proibido acesso a todos os canais do RG, compras no site e cadastro no PDV'
    }
  ];

  for (const entry of blockEntries) {
    const blockEmailRef = doc(db, 'blocked_invalid_emails', entry.id);
    await setDoc(blockEmailRef, {
      email: entry.email,
      nome: entry.nome,
      whatsapp: entry.whatsapp,
      reason: entry.reason,
      blockedAt: new Date().toISOString(),
      source: 'ADMIN_BLACKLIST'
    }, { merge: true });
    console.log(`✓ E-mail ${entry.email} registrado em blocked_invalid_emails no Firestore.`);
  }

  // 3. Varredura adicional por segurança: buscar se existe mais algum documento com simplyeidi ou 988675200
  console.log('Varrendo crm_contatos para verificar outros registros...');
  const allContactsSnap = await getDocs(collection(db, 'crm_contatos'));
  let extraFound = 0;
  for (const d of allContactsSnap.docs) {
    if (targetIds.includes(d.id)) continue;
    const c = d.data();
    const e = (c.email || '').toLowerCase();
    const w = (c.whatsapp || c.telefone || '').replace(/\D/g, '');
    const n = (c.nome || '').toLowerCase();

    if (e.includes('simplyeidi') || w.includes('988675200') || (n === 'eidi' || n === 'eidi san')) {
      console.log(`Encontrado registro adicional: ${d.id} (${c.nome} - ${c.email} - ${c.whatsapp})`);
      const existingTags = Array.isArray(c.tags) ? c.tags : [];
      const cleanTags = existingTags.filter(t => t !== 'ATIVO' && t !== 'MEMBRO' && t !== 'MEMBROS');
      if (!cleanTags.includes('BLACKLIST')) cleanTags.unshift('BLACKLIST');
      if (!cleanTags.includes('BLOQUEADO')) cleanTags.push('BLOQUEADO');

      await updateDoc(doc(db, 'crm_contatos', d.id), {
        status: 'BLACKLIST',
        tags: cleanTags,
        bloqueado: true,
        blacklisted: true,
        bloqueadoSite: true,
        bloqueadoPdv: true,
        motivoBloqueio: 'Bloqueado por determinação da administração (Blacklist/Restrito)',
        updatedAt: new Date().toISOString()
      });
      extraFound++;
    }
  }
  console.log(`Registros extras atualizados: ${extraFound}`);

  console.log('--- OPERAÇÃO CONCLUÍDA COM SUCESSO ---');
  process.exit(0);
}

applyEidiBlacklist().catch(err => {
  console.error('Erro ao aplicar blacklist:', err);
  process.exit(1);
});
