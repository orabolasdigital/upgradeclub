import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc, collection, getDocs } from 'firebase/firestore';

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
  console.log('[FIX DUPLICATES] Verificando todos os armários reservados em pdv_armarios...');
  const snap = await getDocs(collection(db, 'pdv_armarios'));
  
  const reservedByCode = new Map();
  const allReserved = [];

  for (const d of snap.docs) {
    const data = d.data();
    if (data.status === 'reservado' || data.isAntecipado) {
      allReserved.push({ id: d.id, ...data });
      const code = data.codigoSite || data.codigoIngresso || data.codigoVoucher;
      if (code) {
        if (!reservedByCode.has(code)) {
          reservedByCode.set(code, []);
        }
        reservedByCode.get(code).push({ id: d.id, ...data });
      }
    }
  }

  console.log(`Total de armários reservados no banco: ${allReserved.length}`);

  for (const [code, lockers] of reservedByCode.entries()) {
    console.log(`\nCódigo ${code} -> ${lockers.length} armário(s): ${lockers.map(l => l.numero || l.id).join(', ')}`);
    if (lockers.length > 1) {
      console.log(`[ALERTA DUPLICADO] Código ${code} está em múltiplos armários!`);

      // Verificar na collection compras qual é o armário oficial
      const comprasSnap = await getDocs(collection(db, 'compras'));
      let oficialLocker = null;
      for (const cd of comprasSnap.docs) {
        const cData = cd.data();
        if (cData.codigoIngresso === code || cData.codigoSite === code || cd.id === code) {
          oficialLocker = cData.armarioAlocado;
          console.log(`Compra oficial encontrada (${cd.id}): armarioAlocado = ${oficialLocker}`);
          break;
        }
      }

      // Se não achou na compra, mantém o primeiro e libera os outros
      const keepLockerId = oficialLocker 
        ? (lockers.find(l => (l.numero || l.id) === String(oficialLocker))?.id || lockers[0].id)
        : lockers[0].id;

      for (const l of lockers) {
        if (l.id !== keepLockerId) {
          console.log(`-> LIBERANDO armário duplicado ${l.id} (${l.numero || l.id})...`);
          await updateDoc(doc(db, 'pdv_armarios', l.id), {
            status: 'livre',
            clienteNome: '',
            clienteEmail: '',
            clienteWhatsapp: '',
            clienteCpf: '',
            clienteSobrenome: '',
            codigoSite: '',
            codigoVoucher: '',
            comandaAtualId: '',
            horaEntrada: null,
            eventDate: null,
            eventoNome: '',
            isAntecipado: false,
            isPromo: false,
            isVipCortesia: false,
            isAniversariante: false,
            isNovoCliente: false,
            reservadoEm: null,
            totalVisitas: 0,
            visitas90Dias: 0,
            temEstrelaVisitas: false,
            subTipoIngresso: null
          });
          console.log(`Armário ${l.id} liberado com sucesso!`);
        } else {
          console.log(`-> MANTENDO armário oficial ${l.id} (${l.numero || l.id}) para ${l.clienteNome}`);
          // Garantir que isAntecipado seja true para manter o crachá ANTECIPADO correto
          await updateDoc(doc(db, 'pdv_armarios', l.id), {
            isAntecipado: true,
            status: 'reservado'
          });
        }
      }
    }
  }

  // Verificação específica para Nathan Viveiros (garantir 031 como oficial e 032 como livre)
  const arm031 = await getDoc(doc(db, 'pdv_armarios', '031'));
  const arm032 = await getDoc(doc(db, 'pdv_armarios', '032'));
  console.log('\nStatus final armário 031:', arm031.data()?.status, arm031.data()?.clienteNome, arm031.data()?.codigoSite);
  console.log('Status final armário 032:', arm032.data()?.status, arm032.data()?.clienteNome, arm032.data()?.codigoSite);

  console.log('\n[FIX DUPLICATES] Concluído!');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
