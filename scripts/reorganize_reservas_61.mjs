import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs, doc, updateDoc, query, where, getDoc } from 'firebase/firestore';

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

async function run() {
  console.log('=== 1. FINALIZANDO RESERVA DE WAGNER (ARMÁRIO 050) ===');
  // 1. Atualizar compras de Wagner
  const qWagner = query(collection(db, 'compras'), where('codigoIngresso', '==', 'RG261115-001E'));
  const snapW = await getDocs(qWagner);
  snapW.forEach(async d => {
    console.log('Baixando compra de Wagner:', d.id);
    await updateDoc(d.ref, {
      usado: true,
      status: 'usado',
      validadoNoPDV: true,
      dataUso: new Date().toISOString(),
      motivoBaixa: 'Usado no sábado (baixa manual solicitada pelo operador)',
      armarioAlocado: null
    });
  });

  // Liberar armário 050
  await updateDoc(doc(db, 'pdv_armarios', '050'), {
    status: 'livre',
    clienteNome: '',
    clienteEmail: '',
    clienteWhatsapp: '',
    clienteCpf: '',
    codigoSite: null,
    codigoConsumacao: null,
    codigoVoucherAplicado: null,
    creditoVoucher: 0,
    voucherConsumacao: 0,
    reservadoEm: null,
    eventDate: null,
    eventoNome: null,
    comandaAtualId: '',
    horaEntrada: null,
    tipoIngresso: null,
    subTipoIngresso: null,
    isNovoCliente: false,
    primeiroCadastro: false,
    isAntecipado: false,
    isPromo: false
  });
  console.log('Armário 050 liberado com sucesso.');

  console.log('\n=== 2. ORGANIZANDO DEMAIS RESERVAS A PARTIR DO ARMÁRIO 061 ===');
  // Coletar as reservas ativas atuais (exceto Wagner)
  const snapArm = await getDocs(collection(db, 'pdv_armarios'));
  const reservasAtivas = [];
  snapArm.forEach(d => {
    const data = d.data();
    if (data.status === 'reservado' && data.numero !== '050' && !data.comandaAtualId) {
      reservasAtivas.push({ oldId: d.id, ...data });
    }
  });

  // Ordenar por número antigo
  reservasAtivas.sort((a, b) => parseInt(a.numero) - parseInt(b.numero));
  console.log(`Total de reservas ativas encontradas: ${reservasAtivas.length}`);

  let currentTargetNum = 61;
  for (const r of reservasAtivas) {
    const targetStr = String(currentTargetNum).padStart(3, '0');
    console.log(`Movendo reserva de ${r.clienteNome} (#${r.numero}) -> #${targetStr}`);

    const newResPayload = {
      status: 'reservado',
      clienteNome: r.clienteNome || '',
      clienteEmail: r.clienteEmail || '',
      clienteWhatsapp: r.clienteWhatsapp || '',
      clienteCpf: r.clienteCpf || '',
      codigoSite: r.codigoSite || '',
      eventoNome: r.eventoNome || null,
      eventDate: r.eventDate || null,
      reservadoEm: r.reservadoEm || new Date().toISOString(),
      isAntecipado: true,
      primeiroCadastro: !!r.primeiroCadastro,
      creditoVoucher: r.creditoVoucher || 0,
      voucherConsumacao: r.voucherConsumacao || 0,
      codigoConsumacao: r.codigoConsumacao || null
    };

    // Atualiza novo armário
    await updateDoc(doc(db, 'pdv_armarios', targetStr), newResPayload);

    // Se o armário antigo não for o mesmo que o novo, limpa o antigo
    if (r.oldId !== targetStr) {
      await updateDoc(doc(db, 'pdv_armarios', r.oldId), {
        status: 'livre',
        clienteNome: '',
        clienteEmail: '',
        clienteWhatsapp: '',
        clienteCpf: '',
        codigoSite: null,
        codigoConsumacao: null,
        codigoVoucherAplicado: null,
        creditoVoucher: 0,
        voucherConsumacao: 0,
        reservadoEm: null,
        eventDate: null,
        eventoNome: null,
        comandaAtualId: '',
        horaEntrada: null,
        tipoIngresso: null,
        subTipoIngresso: null,
        isNovoCliente: false,
        primeiroCadastro: false,
        isAntecipado: false,
        isPromo: false
      });
    }

    // Sincronizar em compras
    if (r.codigoSite) {
      const qComp = query(collection(db, 'compras'), where('codigoIngresso', '==', r.codigoSite.trim()));
      const snapC = await getDocs(qComp);
      snapC.forEach(async cd => {
        await updateDoc(cd.ref, { armarioAlocado: targetStr });
      });
    }

    currentTargetNum++;
  }

  console.log('\n=== REORGANIZAÇÃO CONCLUÍDA! ===');
}

run().then(() => process.exit(0)).catch(e => {
  console.error(e);
  process.exit(1);
});
