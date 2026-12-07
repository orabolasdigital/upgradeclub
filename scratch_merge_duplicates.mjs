import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, writeBatch } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "rgbarclub");

function normalizeEmail(email) {
  if (!email || typeof email !== 'string') return null;
  const cleaned = email.trim().toLowerCase();
  if (!cleaned || !cleaned.includes('@') || cleaned === 'andergomes.sp@gmail.com') return null;
  return cleaned;
}

function normalizePhone(phone) {
  if (!phone || typeof phone !== 'string') return null;
  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.includes('11983353793') || digits.includes('983353793')) return null;
  
  // Standardize Brazilian mobile: strip leading 55 if length is 12 or 13
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    digits = digits.slice(2);
  }
  if (digits.length < 8) return null;
  return digits;
}

function parseDate(d) {
  if (!d) return 0;
  if (typeof d === 'number') return d;
  if (typeof d === 'string') {
    const t = new Date(d).getTime();
    return isNaN(t) ? 0 : t;
  }
  if (d.seconds) return d.seconds * 1000;
  return 0;
}

class UnionFind {
  constructor(size) {
    this.parent = Array.from({ length: size }, (_, i) => i);
  }
  find(i) {
    if (this.parent[i] === i) return i;
    this.parent[i] = this.find(this.parent[i]);
    return this.parent[i];
  }
  union(i, j) {
    const rootI = this.find(i);
    const rootJ = this.find(j);
    if (rootI !== rootJ) {
      this.parent[rootI] = rootJ;
    }
  }
}

async function runAnalysis(isDryRun = true) {
  console.log(`\n==================================================`);
  console.log(`ANALISANDO BANCO DE DADOS (crm_contatos) - MODE: ${isDryRun ? 'DRY-RUN (SIMULAÇÃO)' : 'EXECUÇÃO REAL'}`);
  console.log(`==================================================\n`);

  console.log("Buscando todos os contatos do CRM...");
  const snap = await getDocs(collection(db, 'crm_contatos'));
  const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  console.log(`Total de contatos encontrados no banco: ${docs.length}`);

  const n = docs.length;
  const uf = new UnionFind(n);

  const emailToIndices = new Map();
  const phoneToIndices = new Map();

  for (let i = 0; i < n; i++) {
    const docData = docs[i];
    const email = normalizeEmail(docData.email);
    const phone = normalizePhone(docData.whatsapp);

    if (email) {
      if (!emailToIndices.has(email)) emailToIndices.set(email, []);
      emailToIndices.get(email).push(i);
    }
    if (phone) {
      if (!phoneToIndices.has(phone)) phoneToIndices.set(phone, []);
      phoneToIndices.get(phone).push(i);
    }
  }

  // Union indices with matching emails
  for (const [email, indices] of emailToIndices.entries()) {
    if (indices.length > 1) {
      for (let k = 1; k < indices.length; k++) {
        uf.union(indices[0], indices[k]);
      }
    }
  }

  // Union indices with matching phones
  for (const [phone, indices] of phoneToIndices.entries()) {
    if (indices.length > 1) {
      for (let k = 1; k < indices.length; k++) {
        uf.union(indices[0], indices[k]);
      }
    }
  }

  // Group by root index
  const clustersMap = new Map();
  for (let i = 0; i < n; i++) {
    const root = uf.find(i);
    if (!clustersMap.has(root)) clustersMap.set(root, []);
    clustersMap.get(root).push(docs[i]);
  }

  const clustersToMerge = [];
  let totalDocsToBeMerged = 0;
  let totalDocsToBeDeleted = 0;

  for (const [root, cluster] of clustersMap.entries()) {
    if (cluster.length > 1) {
      clustersToMerge.push(cluster);
      totalDocsToBeMerged += cluster.length;
      totalDocsToBeDeleted += (cluster.length - 1);
    }
  }

  console.log(`\n--------------------------------------------------`);
  console.log(`RESULTADO DA ANÁLISE DE DUPLICADOS:`);
  console.log(`- Grupos de contatos duplicados encontrados: ${clustersToMerge.length}`);
  console.log(`- Total de cadastros envolvidos em duplicidades: ${totalDocsToBeMerged}`);
  console.log(`- Total de cadastros que serão EXCLUÍDOS (unificados): ${totalDocsToBeDeleted}`);
  console.log(`- Total de contatos finais no CRM após unificação: ${n - totalDocsToBeDeleted}`);
  console.log(`--------------------------------------------------\n`);

  // Display top 10 examples of clusters to merge
  console.log("EXEMPLOS DE GRUPOS QUE SERÃO MESCLADOS:\n");
  const sampleLimit = Math.min(10, clustersToMerge.length);

  for (let c = 0; c < sampleLimit; c++) {
    const cluster = clustersToMerge[c];
    // Sort cluster by date (newest first)
    cluster.sort((a, b) => {
      const timeA = Math.max(parseDate(a.updatedAt), parseDate(a.createdAt), parseDate(a.dataUltimaCompra));
      const timeB = Math.max(parseDate(b.updatedAt), parseDate(b.createdAt), parseDate(b.dataUltimaCompra));
      return timeB - timeA;
    });

    const primary = cluster[0];
    const secondaries = cluster.slice(1);

    console.log(`--- Grupo #${c + 1} (${cluster.length} perfis) ---`);
    console.log(`  ⭐ PRINCIPAL (Mantido - Mais recente): ID=${primary.id} | Nome: "${primary.nome || ''} ${primary.sobrenome || ''}" | Email: ${primary.email || '-'} | Wpp: ${primary.whatsapp || '-'}`);
    secondaries.forEach((sec, sIdx) => {
      console.log(`  ❌ SECUNDÁRIO (Mesclado & Excluído #${sIdx+1}): ID=${sec.id} | Nome: "${sec.nome || ''} ${sec.sobrenome || ''}" | Email: ${sec.email || '-'} | Wpp: ${sec.whatsapp || '-'}`);
    });
  }

  if (isDryRun) {
    console.log(`\nℹ️ Modo Simulação (Dry-Run) concluído com sucesso. Nenhum dado foi alterado no Firebase.`);
    console.log(`Para executar a mesclagem real no banco de dados, passe o argumento '--execute'.`);
    return;
  }

  // EXECUTION REAL MERGE
  console.log(`\n🚀 INICIANDO MESCLAGEM REAL NO BANCO DE DADOS...`);
  let mergedGroupCount = 0;
  let batch = writeBatch(db);
  let batchOpCount = 0;

  const commitBatchIfNeeded = async () => {
    if (batchOpCount >= 400) {
      await batch.commit();
      console.log(`[Batch Commit] ${batchOpCount} operações gravadas no Firestore.`);
      batch = writeBatch(db);
      batchOpCount = 0;
    }
  };

  for (let c = 0; c < clustersToMerge.length; c++) {
    const cluster = clustersToMerge[c];

    // Sort by timestamp (newest first) to pick primary
    cluster.sort((a, b) => {
      const timeA = Math.max(parseDate(a.updatedAt), parseDate(a.createdAt), parseDate(a.dataUltimaCompra));
      const timeB = Math.max(parseDate(b.updatedAt), parseDate(b.createdAt), parseDate(b.dataUltimaCompra));
      return timeB - timeA;
    });

    const primary = cluster[0];
    const secondaries = cluster.slice(1);

    // Merge data from secondaries into primary
    let totalGastoMerged = primary.valorTotalGasto || 0;
    let pontosMerged = primary.pontos || primary.saldoPontos || 0;
    let combinedTags = new Set(primary.tags || []);
    let combinedCanais = new Set(primary.canais || []);
    
    // Vouchers deduped by code
    const voucherMap = new Map();
    (primary.vouchers || []).forEach(v => { if (v && v.code) voucherMap.set(v.code, v); });

    // Historico entries
    let combinedHistorico = [...(primary.historico || [])];

    const secondaryIds = secondaries.map(s => s.id);

    for (const sec of secondaries) {
      totalGastoMerged += (sec.valorTotalGasto || 0);
      pontosMerged += (sec.pontos || sec.saldoPontos || 0);

      (sec.tags || []).forEach(t => combinedTags.add(t));
      (sec.canais || []).forEach(c => combinedCanais.add(c));
      (sec.vouchers || []).forEach(v => {
        if (v && v.code && !voucherMap.has(v.code)) {
          voucherMap.set(v.code, v);
        }
      });

      if (Array.isArray(sec.historico)) {
        combinedHistorico.push(...sec.historico);
      }
    }

    // Add merge record to historico
    const agoraStr = new Date().toISOString();
    const mergeLog = {
      date: agoraStr,
      description: `Cadastro mesclado automaticamente. Histórico de compras e pontuação combinados dos perfis anteriores: ${secondaryIds.join(', ')}.`,
      canal: "SISTEMA_CRM"
    };
    combinedHistorico.unshift(mergeLog);

    // Documento: keep primary or fallback to secondary non-empty
    let documentMerged = primary.documento || primary.cpf || '';
    if (!documentMerged) {
      const secDoc = secondaries.find(s => s.documento || s.cpf);
      if (secDoc) documentMerged = secDoc.documento || secDoc.cpf || '';
    }

    // Email: keep primary or fallback
    let emailMerged = primary.email || '';
    if (!emailMerged) {
      const secEmail = secondaries.find(s => s.email);
      if (secEmail) emailMerged = secEmail.email || '';
    }

    // Whatsapp: keep primary or fallback
    let wppMerged = primary.whatsapp || '';
    if (!wppMerged) {
      const secWpp = secondaries.find(s => s.whatsapp);
      if (secWpp) wppMerged = secWpp.whatsapp || '';
    }

    const primaryRef = doc(db, 'crm_contatos', primary.id);
    const updatePayload = {
      updatedAt: agoraStr,
      nome: primary.nome || '',
      sobrenome: primary.sobrenome || '',
      email: emailMerged,
      whatsapp: wppMerged,
      documento: documentMerged,
      cpf: documentMerged,
      valorTotalGasto: totalGastoMerged,
      pontos: pontosMerged,
      saldoPontos: pontosMerged,
      tags: Array.from(combinedTags),
      canais: Array.from(combinedCanais),
      vouchers: Array.from(voucherMap.values()),
      historico: combinedHistorico
    };

    batch.update(primaryRef, updatePayload);
    batchOpCount++;
    await commitBatchIfNeeded();

    // Delete secondary docs
    for (const sec of secondaries) {
      const secRef = doc(db, 'crm_contatos', sec.id);
      batch.delete(secRef);
      batchOpCount++;
      await commitBatchIfNeeded();
    }

    mergedGroupCount++;
  }

  if (batchOpCount > 0) {
    await batch.commit();
    console.log(`[Batch Final Commit] ${batchOpCount} operações finais gravadas no Firestore.`);
  }

  console.log(`\n==================================================`);
  console.log(`✅ SUCESSO TOTAL! ${mergedGroupCount} grupos de contatos unificados com sucesso.`);
  console.log(`==================================================`);
}

const isDryRunArg = process.argv[2] !== '--execute';
runAnalysis(isDryRunArg).catch(console.error);
