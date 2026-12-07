import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, updateDoc, collection, getDocs, arrayUnion } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:94580691752:web:7ccd6621ec048f0bdeb61d",
  measurementId: "G-5MN6Q706MV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, 'rgbarclub');

// 1. Nomes bloqueados
const BLOCKED_NAMES = [
  'Anderson Alberto Gomes',
  'Anderson Gomes',
  'Marcelo Dogão',
  'Marcelo Dogao',
  'Rogério Augusto Filgueiras',
  'Rogerio Augusto Filgueiras',
  'Rogerio Filgueiras'
];

// 2. E-mails bloqueados
const BLOCKED_EMAILS = [
  'andergomessp@gmail.com',
  'andergomes.sp@gmail.com',
  'andergomes.sp@gmail',
  'andersogmesx@gmail.com',
  'andergomesx@gmail.com',
  'rgbarclub@gmail.com',
  'rgbarclub33@gmail.com',
  'rgbarclubleathers@gmail.com',
  'rgbarclubleather@gmail.com',
  'jornalistarogeraugusto@hotmail.com',
  'jornalisstarogeraugusto@hotmail.com'
];

// 3. WhatsApps bloqueados (dígitos com e sem DDI 55)
const BLOCKED_WHATSAPPS = [
  '11983353793',
  '5511983353793',
  '13992000505',
  '5513992000505',
  '19996806912',
  '5519996806912'
];

// 4. CPFs bloqueados
const BLOCKED_CPFS = [
  '10213960877',
  '29597096838'
];

function normalizeStr(str) {
  if (!str) return '';
  return str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function normalizeDigits(str) {
  if (!str) return '';
  return String(str).replace(/\D/g, '');
}

function isPhoneBlocked(phoneStr) {
  if (!phoneStr) return false;
  const digits = normalizeDigits(phoneStr);
  if (digits.length < 8) return false;
  return BLOCKED_WHATSAPPS.some(bw => digits === bw || digits.endsWith(bw) || bw.endsWith(digits));
}

function isEmailBlocked(emailStr) {
  if (!emailStr) return false;
  const clean = normalizeStr(emailStr);
  if (clean.length < 5) return false;
  if (BLOCKED_EMAILS.some(be => clean === normalizeStr(be))) return true;
  if (clean.startsWith('andergomessp@') || clean.startsWith('andergomes.sp@') || clean.startsWith('andersogmesx@') || clean.startsWith('andergomesx@')) return true;
  if (clean.startsWith('rgbarclub') && clean.includes('@')) return true;
  return false;
}

function isNameBlocked(nameStr) {
  if (!nameStr) return false;
  const clean = normalizeStr(nameStr);
  if (clean.length < 3) return false;
  if (clean === 'anderson alberto gomes' || clean === 'anderson gomes' || clean === 'marcelo dogao' || clean === 'rogerio filgueiras' || clean === 'rogerio augusto filgueiras') {
    return true;
  }
  if (clean.includes('marcelo') && clean.includes('dogao')) return true;
  if (clean.includes('anderson') && clean.includes('alberto') && clean.includes('gomes')) return true;
  return false;
}

function isCpfBlocked(cpfStr) {
  if (!cpfStr) return false;
  const digits = normalizeDigits(cpfStr);
  if (digits.length !== 11) return false;
  return BLOCKED_CPFS.includes(digits);
}

async function run() {
  console.log('[BLACKLIST] Gravando configuracoes/blacklist no Firestore...');
  const blacklistData = {
    nomes: BLOCKED_NAMES,
    emails: BLOCKED_EMAILS,
    whatsapps: [
      '+55 11 98335-3793',
      '+55 13 99200-0505',
      '+55 19 99680-6912'
    ],
    whatsappsDigits: BLOCKED_WHATSAPPS,
    cpfs: BLOCKED_CPFS,
    descricao: "Contatos e dados administrativos do sistema, proprietário, barman e equipe bloqueados para abertura de comanda e cadastro de clientes.",
    updatedAt: new Date().toISOString()
  };

  await setDoc(doc(db, 'configuracoes', 'blacklist'), blacklistData, { merge: true });
  await setDoc(doc(db, 'blacklist', 'regras_gerais'), blacklistData, { merge: true });
  console.log('[BLACKLIST] Documentos de blacklist salvos no Firestore com sucesso!');

  console.log('\n[BLACKLIST] Verificando crm_contatos existentes...');
  const crmSnap = await getDocs(collection(db, 'crm_contatos'));
  let crmBlockedCount = 0;

  for (const d of crmSnap.docs) {
    const data = d.data();
    const fullName = `${data.nome || ''} ${data.sobrenome || ''}`.trim();
    const rawEmail = data.email || '';
    const rawPhone = data.whatsapp || data.telefone || '';
    const rawCpf = data.documento || data.cpf || '';

    let matchReason = null;
    if (isNameBlocked(fullName)) {
      matchReason = `Nome bloqueado (${fullName})`;
    } else if (isEmailBlocked(rawEmail)) {
      matchReason = `E-mail bloqueado (${rawEmail})`;
    } else if (isPhoneBlocked(rawPhone)) {
      matchReason = `WhatsApp bloqueado (${rawPhone})`;
    } else if (isCpfBlocked(rawCpf)) {
      matchReason = `CPF bloqueado (${rawCpf})`;
    }

    if (matchReason) {
      console.log(`[CRM MATCH] Doc ${d.id} (${fullName} | ${rawEmail} | ${rawPhone}): ${matchReason}`);
      await updateDoc(d.ref, {
        status: 'BLOCK',
        bloqueado: true,
        motivoBloqueio: matchReason,
        tags: arrayUnion('BLOCK', 'BLACKLIST', 'ADMIN_STAFF'),
        updatedAt: new Date().toISOString()
      });
      crmBlockedCount++;
    }
  }
  console.log(`Total de contatos em crm_contatos bloqueados/sinalizados: ${crmBlockedCount}`);

  console.log('\n[BLACKLIST] Verificando leads existentes...');
  const leadsSnap = await getDocs(collection(db, 'leads'));
  let leadsBlockedCount = 0;

  for (const d of leadsSnap.docs) {
    const data = d.data();
    const fullName = (data.name || '').trim();
    const rawEmail = data.email || '';
    const rawPhone = data.whatsapp || data.phone || '';
    const rawCpf = data.cpf || data.documento || '';

    let matchReason = null;
    if (isNameBlocked(fullName)) {
      matchReason = `Nome bloqueado (${fullName})`;
    } else if (isEmailBlocked(rawEmail)) {
      matchReason = `E-mail bloqueado (${rawEmail})`;
    } else if (isPhoneBlocked(rawPhone)) {
      matchReason = `WhatsApp bloqueado (${rawPhone})`;
    } else if (isCpfBlocked(rawCpf)) {
      matchReason = `CPF bloqueado (${rawCpf})`;
    }

    if (matchReason) {
      console.log(`[LEADS MATCH] Doc ${d.id} (${fullName} | ${rawEmail} | ${rawPhone}): ${matchReason}`);
      await updateDoc(d.ref, {
        status: 'BLOCK',
        bloqueado: true,
        motivoBloqueio: matchReason,
        tags: arrayUnion('BLOCK', 'BLACKLIST', 'ADMIN_STAFF'),
        updatedAt: new Date().toISOString()
      });
      leadsBlockedCount++;
    }
  }
  console.log(`Total de leads bloqueados/sinalizados: ${leadsBlockedCount}`);
  console.log('\n[BLACKLIST] Processo concluído com sucesso!');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
