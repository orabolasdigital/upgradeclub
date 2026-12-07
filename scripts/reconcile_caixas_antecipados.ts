import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: 'rgbarclub.firebaseapp.com',
  projectId: 'rgbarclub',
  storageBucket: 'rgbarclub.firebasestorage.app',
  messagingSenderId: '714023951034',
  appId: '1:714023951034:web:90fd7f32d3fc148f0dc083'
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, 'rgbarclub');

function getLocalDateStr(iso: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    const d = new Date(iso);
    // Em horário de São Paulo (UTC-3)
    // d.getTime() - 3 horas
    const brTime = new Date(d.getTime() - 3 * 3600000);
    return brTime.toISOString().split('T')[0];
  } catch {
    return null;
  }
}

function normalizeTicketDate(raw: any): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const clean = raw.split(/[\s,T]+/)[0].trim();
  if (clean.includes('/')) {
    const parts = clean.split('/');
    if (parts.length === 3) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  } else if (clean.includes('-')) {
    const parts = clean.split('-');
    if (parts.length === 3) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
  }
  return null;
}

export async function runReconcile(dryRun = true) {
  console.log(`=== RECONCILIAÇÃO DE CAIXAS COM INGRESSOS ANTECIPADOS (DryRun: ${dryRun}) ===\n`);

  const [caixasSnap, comprasSnap, ordersSnap, eventsSnap] = await Promise.all([
    getDocs(collection(db, 'caixas_fechados')),
    getDocs(collection(db, 'compras')),
    getDocs(collection(db, 'orders')),
    getDocs(collection(db, 'events'))
  ]);

  const caixas = caixasSnap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
  const compras = comprasSnap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
  const orders = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];

  // Mapear eventos por id e título
  const eventDateMap: Record<string, string> = {};
  eventsSnap.docs.forEach(d => {
    const ed = d.data();
    if (ed.title && ed.date) {
      eventDateMap[ed.title.toLowerCase().trim()] = ed.date;
    }
  });

  // Coletar ingressos válidos
  interface TicketInfo {
    id: string;
    date: string;
    val: number;
    eventName: string;
    clientName: string;
    source: string;
  }

  const allTickets: TicketInfo[] = [];

  compras.forEach(c => {
    if (c.status === 'cancelado' || c.status === 'cancelled') return;
    const st = (c.statusPagamento || c.status || '').toLowerCase();
    const isApproved = ['approved', 'aprovado', 'pago', 'usado', 'concluido'].includes(st) || c.usado === true;
    if (!isApproved) return;

    let dt = normalizeTicketDate(c.eventDate || c.dateStr || c.dataEvento || c.date || c.ingresso?.dateStr || c.ingresso?.eventDate || c.ingresso?.dataEvento);
    const evName = (c.nomeEvento || c.title || c.items?.title || c.ingresso?.eventoNome || '').replace(/^Antecipado:\s*/i, '').trim();
    if (!dt && evName && eventDateMap[evName.toLowerCase()]) {
      dt = eventDateMap[evName.toLowerCase()];
    }
    if (!dt) {
      dt = getLocalDateStr(c.dataCompra || c.createdAt || c.dataHora);
    }
    if (!dt) return;

    const val = Number(c.valorTotal || c.total || c.totalAmount || c.price || c.valor || c.ingresso?.valor || 0);
    allTickets.push({
      id: c.id,
      date: dt,
      val,
      eventName: evName,
      clientName: c.clienteNome || c.nome || 'Cliente',
      source: 'compras'
    });
  });

  orders.forEach(o => {
    if (o.status === 'cancelado' || o.status === 'cancelled') return;
    const isTicket = o.type === 'evento' || o.items?.title?.toLowerCase()?.includes('ingresso') || o.ingresso;
    const st = (o.status || '').toLowerCase();
    const isApproved = isTicket && ['approved', 'aprovado', 'pago', 'paid'].includes(st);
    if (!isApproved) return;

    let dt = normalizeTicketDate(o.eventDate || o.dateStr || o.dataEvento || o.date || o.ingresso?.dateStr || o.ingresso?.eventDate || o.ingresso?.dataEvento);
    const evName = (o.items?.title || o.nomeEvento || o.title || '').replace(/^Antecipado:\s*/i, '').trim();
    if (!dt && evName && eventDateMap[evName.toLowerCase()]) {
      dt = eventDateMap[evName.toLowerCase()];
    }
    if (!dt) {
      dt = getLocalDateStr(o.createdAt || o.data || o.dataHora);
    }
    if (!dt) return;

    const val = Number(o.total || o.totalAmount || o.price || o.valor || 0);
    allTickets.push({
      id: o.id,
      date: dt,
      val,
      eventName: evName,
      clientName: o.customerDetails?.firstName || o.clienteNome || 'Cliente',
      source: 'orders'
    });
  });

  console.log(`Total de ingressos antecipados elegíveis: ${allTickets.length}`);

  // Ordenar caixas
  caixas.sort((a, b) => new Date(a.dataAbertura || 0).getTime() - new Date(b.dataAbertura || 0).getTime());

  let totalUpdated = 0;
  let somaTotalAntecipados = 0;

  for (const cx of caixas) {
    const cxDate = getLocalDateStr(cx.dataAbertura) || getLocalDateStr(cx.dataFechamento);
    const cxEvent = (cx.evento || '').toLowerCase().trim();

    // Encontrar ingressos correspondentes
    const matchedTickets = allTickets.filter(t => {
      if (t.date === cxDate) {
        if (cxEvent && cxEvent !== 'sem evento' && t.eventName) {
          const tEv = t.eventName.toLowerCase();
          return cxEvent.includes(tEv) || tEv.includes(cxEvent);
        }
        return true;
      }
      return false;
    });

    const antecipadoVal = matchedTickets.reduce((acc, t) => acc + t.val, 0);
    const qtdAntecipados = matchedTickets.length;

    const fatDin = Number(cx.totalDinheiroSistema || 0);
    const fatMaq = Number(cx.totalMaquininhaSistema || 0);
    const fatBalcao = fatDin + fatMaq;

    // Novo faturamento total = balcão (dinheiro + maquininha) + antecipado
    const novoFaturamentoTotal = fatBalcao + antecipadoVal;
    const novoFaturamentoLiquido = novoFaturamentoTotal; // mantendo proporcional

    const alterou = Math.abs(Number(cx.faturamentoTotal || 0) - novoFaturamentoTotal) > 0.01 || Number(cx.totalAntecipado || 0) !== antecipadoVal;

    if (antecipadoVal > 0 || alterou) {
      totalUpdated++;
      somaTotalAntecipados += antecipadoVal;
      console.log(`[${cx.id}] Data: ${cxDate} | Evento: "${cx.evento}"`);
      console.log(`   -> Balcão (Din: R$ ${fatDin.toFixed(2)}, Maq: R$ ${fatMaq.toFixed(2)}) = R$ ${fatBalcao.toFixed(2)}`);
      console.log(`   -> Ingressos Antecipados (${qtdAntecipados}): +R$ ${antecipadoVal.toFixed(2)} [${matchedTickets.map(m => m.clientName).join(', ')}]`);
      console.log(`   -> Faturamento Anterior: R$ ${Number(cx.faturamentoTotal || 0).toFixed(2)} => NOVO FATURAMENTO: R$ ${novoFaturamentoTotal.toFixed(2)}\n`);

      if (!dryRun) {
        await updateDoc(doc(db, 'caixas_fechados', cx.id), {
          totalAntecipado: antecipadoVal,
          qtdIngressosAntecipados: qtdAntecipados,
          faturamentoTotal: novoFaturamentoTotal,
          faturamentoLiquido: novoFaturamentoLiquido,
          faturamentoBalcao: fatBalcao,
          updatedAt: new Date().toISOString()
        });
      }
    }
  }

  console.log(`\n=== CONCLUÍDO ===`);
  console.log(`Caixas com antecipados atualizados: ${totalUpdated}`);
  console.log(`Valor total de ingressos antecipados somados aos caixas: R$ ${somaTotalAntecipados.toFixed(2)}`);
}

// Executar
const isApply = process.argv.includes('--apply');
runReconcile(!isApply)
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Erro na reconciliação:', err);
    process.exit(1);
  });
