import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs, doc, updateDoc, query, where, writeBatch } from 'firebase/firestore';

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
  console.log('=== 1. SANITIZANDO VOUCHERS EM COMANDAS ABERTAS ===');
  const qComandas = query(collection(db, 'comandas'), where('status', '==', 'aberta'));
  const snapComandas = await getDocs(qComandas);
  
  let totalComandasAbertas = snapComandas.size;
  let expurgados = 0;

  for (const cDoc of snapComandas.docs) {
    const c = cDoc.data();
    const isPromo = c.isPromo === true;
    const isNovoBalcao = c.isNovoCliente === true;
    const isPrimeiroSite = c.primeiroCadastro === true;

    const temDireito = !isPromo && (isNovoBalcao || isPrimeiroSite);

    if (!temDireito && (Number(c.creditoVoucher || 0) > 0 || Number(c.voucherConsumacao || 0) > 0 || c.codigoVoucherAplicado)) {
      console.log(`Expurgando voucher indevido de ${c.clienteNome} (Arm ${c.armarioNumero})`);
      await updateDoc(cDoc.ref, {
        creditoVoucher: 0,
        voucherConsumacao: 0,
        codigoVoucherAplicado: null
      });

      if (c.armarioNumero || c.armarioId) {
        const armId = String(c.armarioNumero || c.armarioId).padStart(3, '0');
        await updateDoc(doc(db, 'pdv_armarios', armId), {
          creditoVoucher: 0,
          voucherConsumacao: 0,
          codigoConsumacao: null,
          codigoVoucherAplicado: null
        }).catch(() => {});
      }
      expurgados++;
    }
  }
  console.log(`Total comandas analisadas: ${totalComandasAbertas}, Vouchers expurgados: ${expurgados}`);

  console.log('\n=== 2. REMANEJANDO RESERVAS < 50 PARA ARMÁRIOS >= 50 ===');
  const snapArm = await getDocs(collection(db, 'pdv_armarios'));
  const armarios = [];
  snapArm.forEach(d => armarios.push({ id: d.id, ...d.data() }));

  // Armários livres disponíveis a partir de 50
  const free50Plus = armarios
    .filter(a => a.categoria === 'Armário' && a.status === 'livre' && parseInt(a.numero) >= 50 && parseInt(a.numero) <= 100)
    .sort((a, b) => parseInt(a.numero) - parseInt(b.numero));

  console.log(`Armários livres disponíveis >= 50: ${free50Plus.length}`);

  // Reservas presas em armários < 50 sem comanda ativa
  const misplacedReservas = armarios
    .filter(a => a.status === 'reservado' && parseInt(a.numero) < 50 && !a.comandaAtualId)
    .sort((a, b) => parseInt(a.numero) - parseInt(b.numero));

  console.log(`Reservas presas em armários < 50: ${misplacedReservas.length}`);

  for (const oldArm of misplacedReservas) {
    const dest = free50Plus.shift();
    if (dest) {
      console.log(`Remanejando reserva #${oldArm.numero} (${oldArm.clienteNome}) -> #${dest.numero}`);
      
      const reservedData = {
        status: 'reservado',
        clienteNome: oldArm.clienteNome || '',
        clienteEmail: oldArm.clienteEmail || '',
        clienteWhatsapp: oldArm.clienteWhatsapp || '',
        clienteCpf: oldArm.clienteCpf || '',
        codigoSite: oldArm.codigoSite || '',
        eventoNome: oldArm.eventoNome || null,
        eventDate: oldArm.eventDate || null,
        reservadoEm: oldArm.reservadoEm || new Date().toISOString(),
        isAntecipado: true,
        primeiroCadastro: !!oldArm.primeiroCadastro,
        creditoVoucher: oldArm.creditoVoucher || 0,
        voucherConsumacao: oldArm.voucherConsumacao || 0,
        codigoConsumacao: oldArm.codigoConsumacao || null
      };

      await updateDoc(doc(db, 'pdv_armarios', dest.id), reservedData);

      // Se havia compra vinculada, atualiza armarioAlocado
      if (oldArm.codigoSite) {
        const qComp = query(collection(db, 'compras'), where('codigoIngresso', '==', oldArm.codigoSite.trim()));
        const snapC = await getDocs(qComp);
        snapC.forEach(async cd => {
          await updateDoc(cd.ref, { armarioAlocado: dest.numero });
        });
      }

      // Liberar armário antigo completamente
      await updateDoc(doc(db, 'pdv_armarios', oldArm.id), {
        status: 'livre',
        clienteNome: '',
        clienteEmail: '',
        clienteWhatsapp: '',
        clienteCpf: '',
        codigoSite: '',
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
    } else {
      console.log(`Não há armários livres >= 50 para remanejar #${oldArm.numero}`);
    }
  }

  console.log('\n=== SANITIZAÇÃO CONCLUÍDA COM SUCESSO! ===');
}

run().then(() => process.exit(0)).catch(e => {
  console.error(e);
  process.exit(1);
});
