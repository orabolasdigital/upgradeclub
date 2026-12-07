import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs, doc, updateDoc, deleteDoc, setDoc } from 'firebase/firestore';
import fs from 'fs';
import Papa from 'papaparse';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:94580691752:web:7ccd6621ec048f0bdeb61d"
};

const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

const csvContent = fs.readFileSync('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/produtos_pdv_1793206263692.csv', 'utf8');
const parsed = Papa.parse(csvContent, { header: true, skipEmptyLines: true });

function norm(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

function matchCode(c1, c2) {
  if (!c1 || !c2) return false;
  const s1 = String(c1).trim().replace(/^0+/, '');
  const s2 = String(c2).trim().replace(/^0+/, '');
  return s1 === s2;
}

async function run() {
  const snap = await getDocs(collection(db, 'pdv_produtos'));
  const dbDocs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  console.log(`Loaded ${dbDocs.length} docs from Firestore pdv_produtos.`);

  let deletedCount = 0;
  let updatedCount = 0;
  let createdCount = 0;

  // Track unmatched DB docs to inspect
  const unmatchedDbDocs = [...dbDocs];

  // 1. Process deletions for category EXCLUIR
  const excludeRows = parsed.data.filter(r => (r.categoria || '').trim().toUpperCase() === 'EXCLUIR');
  console.log(`Found ${excludeRows.length} items to EXCLUDE.`);

  for (const row of excludeRows) {
    const csvCode = (row.codigo || '').trim();
    const csvNomeNorm = norm(row.nome);

    let foundIdx = unmatchedDbDocs.findIndex(d => matchCode(d.codigo, csvCode));
    if (foundIdx === -1 && csvNomeNorm) {
      foundIdx = unmatchedDbDocs.findIndex(d => norm(d.nome) === csvNomeNorm);
    }
    if (foundIdx === -1 && csvNomeNorm) {
      foundIdx = unmatchedDbDocs.findIndex(d => norm(d.nome).includes(csvNomeNorm) || csvNomeNorm.includes(norm(d.nome)));
    }

    if (foundIdx !== -1) {
      const targetDoc = unmatchedDbDocs[foundIdx];
      unmatchedDbDocs.splice(foundIdx, 1);
      console.log(`[DELETING] ${targetDoc.nome} (id: ${targetDoc.id}, codigo: ${targetDoc.codigo})`);
      await deleteDoc(doc(db, 'pdv_produtos', targetDoc.id));
      deletedCount++;
    } else {
      console.warn(`[WARN NOT FOUND TO DELETE] ${row.nome} (codigo: ${row.codigo})`);
    }
  }

  // 2. Process active products (111 rows)
  const activeRows = parsed.data.filter(r => (r.categoria || '').trim().toUpperCase() !== 'EXCLUIR');
  console.log(`Processing ${activeRows.length} active products...`);

  for (const row of activeRows) {
    const cat = (row.categoria || '').trim();
    const code = (row.codigo || '').trim();
    const nome = (row.nome || '').trim();

    const slug = (cat + '_' + (code ? code + '_' : '') + nome)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') + '.png';

    const localImgPath = `/products/${slug}`;

    const custo = Number(row.custo || 0);
    const venda = Number(row.venda || 0);
    const estoqueAtual = Number(row.estoqueAtual || 0);
    const estoqueMinimo = Number(row.estoqueMinimo || 0);
    const estoqueMaximo = Number(row.estoqueMaximo || 0);
    const tributacao = (row.tributacao || cat).trim();
    const grupo = (row.grupo || '/cardápio, PDV').trim();
    const tipo_produto = (row.tipo_produto || 'Consumível').trim();
    const hideFromPDV = String(row.hideFromPDV).trim().toUpperCase() === 'TRUE';
    const showOnSite = String(row.showOnSite).trim().toUpperCase() === 'TRUE';
    const descricao = (row.descricao || '').trim();

    // Match in unmatchedDbDocs
    const csvNomeNorm = norm(nome);
    let foundIdx = -1;

    // Disambiguate Corona vs Monster Energy if code is 20
    if (csvNomeNorm.includes('corona')) {
      foundIdx = unmatchedDbDocs.findIndex(d => norm(d.nome).includes('corona'));
    } else if (csvNomeNorm.includes('monster')) {
      foundIdx = unmatchedDbDocs.findIndex(d => norm(d.nome).includes('monster'));
    }

    if (foundIdx === -1 && code) {
      foundIdx = unmatchedDbDocs.findIndex(d => matchCode(d.codigo, code));
    }
    if (foundIdx === -1 && csvNomeNorm) {
      foundIdx = unmatchedDbDocs.findIndex(d => norm(d.nome) === csvNomeNorm);
    }
    if (foundIdx === -1 && csvNomeNorm) {
      foundIdx = unmatchedDbDocs.findIndex(d => norm(d.nome).includes(csvNomeNorm) || csvNomeNorm.includes(norm(d.nome)));
    }

    const payload = {
      codigo: code || '',
      nome: nome,
      name: nome,
      descricao: descricao,
      categoria: cat,
      category: cat.toLowerCase(),
      custo: custo,
      venda: venda,
      preco: venda,
      price: venda,
      estoqueAtual: estoqueAtual,
      estoque: estoqueAtual,
      estoqueMinimo: estoqueMinimo,
      estoqueMaximo: estoqueMaximo,
      tributacao: tributacao,
      grupo: grupo,
      tipo_produto: tipo_produto,
      hideFromPDV: hideFromPDV,
      showOnSite: showOnSite,
      hideFromSite: !showOnSite,
      imagem: localImgPath,
      image: localImgPath,
      imagemPDV: localImgPath,
      dataAtualizacaoEstoque: new Date().toISOString()
    };

    if (foundIdx !== -1) {
      const targetDoc = unmatchedDbDocs[foundIdx];
      unmatchedDbDocs.splice(foundIdx, 1);
      await updateDoc(doc(db, 'pdv_produtos', targetDoc.id), payload);
      updatedCount++;
    } else {
      // Create new document
      console.log(`[CREATING NEW DOC] ${nome} (cod: ${code})`);
      const newRef = doc(collection(db, 'pdv_produtos'));
      await setDoc(newRef, { id: newRef.id, ...payload });
      createdCount++;
    }
  }

  console.log(`\n===========================================`);
  console.log(`Deleted (EXCLUIR): ${deletedCount}`);
  console.log(`Updated: ${updatedCount}`);
  console.log(`Created: ${createdCount}`);
  console.log(`Unmatched remaining DB docs: ${unmatchedDbDocs.length}`);
  if (unmatchedDbDocs.length > 0) {
    unmatchedDbDocs.forEach(d => console.log(`REMAINING UNMATCHED: ${d.nome} (id: ${d.id}, cod: ${d.codigo})`));
  }
  console.log(`===========================================`);

  process.exit(0);
}

run();
