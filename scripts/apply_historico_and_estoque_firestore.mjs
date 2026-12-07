import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, doc, setDoc, updateDoc, getDocs } from 'firebase/firestore';
import fs from 'fs';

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
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

// Carregar histórico e produtos atuais
const histList = JSON.parse(fs.readFileSync('scripts/historico_produtos_consolidado.json', 'utf8'));
const currentProds = JSON.parse(fs.readFileSync('scripts/current_pdv_produtos_utf8.json', 'utf8'));

// Normalizar strings
function normalize(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findHist(p) {
  const normP = normalize(p.nome);
  if (normP === 'quepes luvas') {
    return histList.find(h => normalize(h.nomeOriginal).includes('cuecas luvas'));
  }
  if (normP === 'plugs dildos g') {
    return histList.find(h => normalize(h.nomeOriginal).includes('plugs dildos g'));
  }

  let m = histList.find(h => normalize(h.nomeOriginal) === normP);
  if (m) return m;

  const cleanP = normP.replace(/\b(350ml|500ml|280ml|330ml|lata|long neck)\b/gi, '').trim();
  m = histList.find(h => {
    const cleanH = normalize(h.nomeOriginal).replace(/\b(350ml|500ml|280ml|330ml|lata|long neck)\b/gi, '').trim();
    return cleanH === cleanP;
  });
  if (m) return m;

  m = histList.find(h => {
    const normH = normalize(h.nomeOriginal);
    return (normH.includes(cleanP) || cleanP.includes(normH)) && cleanP.length >= 4;
  });
  return m;
}

function computeSeasonalStock(histItem, currentMin = 0, currentMax = 0) {
  const seasonal = {};
  for (let m = 1; m <= 12; m++) {
    const key = `m${m}`;
    const total5y = histItem?.mensal ? (histItem.mensal[key] || 0) : 0;
    const mediaMensal = Number((total5y / 5).toFixed(1));
    let maxMensal = Math.ceil(mediaMensal);
    let minSemanal = Math.ceil(mediaMensal / 4.33);

    if (total5y === 0 && histItem?.anual?.total > 0) {
      const mediaAnoGeral = (histItem.anual.total / 5) / 12;
      maxMensal = Math.max(1, Math.ceil(mediaAnoGeral));
      minSemanal = Math.max(1, Math.ceil(maxMensal / 4.33));
    } else if (total5y === 0 && (!histItem || histItem.anual?.total === 0)) {
      minSemanal = currentMin || 1;
      maxMensal = currentMax || Math.max(minSemanal * 4, 10);
    }

    if (maxMensal < minSemanal) {
      maxMensal = minSemanal;
    }

    seasonal[m] = {
      total5Anos: total5y,
      mediaMensal,
      minSemanal,
      maxMensal
    };
  }
  return seasonal;
}

async function runMigration() {
  console.log('=== 1. GRAVANDO HISTÓRICO COMPLETO EM FIRESTORE ===');
  
  // A. Gravar consolidado em system_settings/historico_produtos_bar
  const historicoDocRef = doc(db, 'system_settings', 'historico_produtos_bar');
  const payloadDoc = {
    atualizadoEm: new Date().toISOString(),
    origem: 'Fechamentos de Caixa 2022-2026 (Consolidado 3 Tabelas)',
    totalProdutos: histList.length,
    descricao: 'Histórico de vendas por Ano, por Mês e por Dia da Semana para inteligência de estoque e sazonalidade.',
    produtos: histList
  };
  await setDoc(historicoDocRef, payloadDoc);
  console.log('✓ Documento system_settings/historico_produtos_bar salvo com sucesso!');

  // B. Gravar também na coleção dedicada historico_consumo_produtos (para cada produto ter seu registro permanente e consultável)
  console.log('Gravando documentos individuais na coleção historico_consumo_produtos...');
  let histCount = 0;
  for (const item of histList) {
    const safeDocId = normalize(item.nomeOriginal).replace(/\s+/g, '_') || `item_${histCount}`;
    await setDoc(doc(db, 'historico_consumo_produtos', safeDocId), {
      ...item,
      safeDocId,
      atualizadoEm: new Date().toISOString()
    });
    histCount++;
  }
  console.log(`✓ Gravados ${histCount} produtos na coleção historico_consumo_produtos com sucesso!`);

  // === 2. ATUALIZAR ESTOQUE MÍNIMO E MÁXIMO DOS PRODUTOS CADASTRADOS EM pdv_produtos ===
  console.log('\n=== 2. ATUALIZANDO PRODUTOS ATUAIS EM pdv_produtos (SEM ADICIONAR NENHUM NOVO) ===');
  const mesAtual = 10; // Outubro (mês vigente)
  let updatedCount = 0;
  let skippedCount = 0;

  for (const p of currentProds) {
    if (!p.id) continue;
    const hist = findHist(p);
    const seasonal = computeSeasonalStock(hist, p.estoqueMinimo, p.estoqueMaximo);
    const dadosMesAtual = seasonal[mesAtual];

    // Atualização
    const updates = {
      estoqueMinimo: dadosMesAtual.minSemanal,
      estoqueMaximo: dadosMesAtual.maxMensal,
      estoqueSazonalMeses: seasonal,
      historicoConsumo: hist ? {
        nomeHistorico: hist.nomeOriginal,
        total5Anos: hist.anual?.total || 0,
        mediaMensalOutubro: dadosMesAtual.mediaMensal,
        minSemanalOutubro: dadosMesAtual.minSemanal,
        maxMensalOutubro: dadosMesAtual.maxMensal,
        diasSemana: hist.diasSemana || null
      } : null,
      atualizadoPorInteligenciaEstoque: true,
      dataAtualizacaoEstoque: new Date().toISOString()
    };

    try {
      await updateDoc(doc(db, 'pdv_produtos', p.id), updates);
      console.log(`[ATUALIZADO] "${p.nome}" | Min Semanal: ${updates.estoqueMinimo} | Max Mensal: ${updates.estoqueMaximo} (Hist: ${hist?.nomeOriginal || 'sem histórico'})`);
      updatedCount++;
    } catch (e) {
      console.error(`Erro ao atualizar produto ${p.id} (${p.nome}):`, e.message);
      skippedCount++;
    }
  }

  console.log(`\n=== CONCLUÍDO COM SUCESSO! ===`);
  console.log(`- Produtos atualizados em pdv_produtos: ${updatedCount}`);
  console.log(`- Produtos com erro: ${skippedCount}`);
  console.log(`- NENHUM produto adicional foi criado no cardápio de pdv_produtos.`);
  process.exit(0);
}

runMigration().catch(err => {
  console.error('Falha geral na migração:', err);
  process.exit(1);
});
