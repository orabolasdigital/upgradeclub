import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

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

// Tabela oficial padronizada conforme a legislação brasileira (Simples Nacional Simplificado)
// - Venda de Mercadorias (Bebidas com Substituição Tributária e Monofásicas de PIS/COFINS): Alíquota Simples Anexo I (4,0%)
// - Venda de Artigos Gerais (Loja, Toys): Alíquota Simples Anexo I (4,0%)
// - Prestação de Serviços (Locação, Barbearia, Massagem, Serviços): Alíquota Simples Anexo III - ISSQN (6,0%)
const defaultTributacaoCategorias = {
  "Cervejas": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Bebidas Frias (ICMS-ST / PIS-COFINS Monofásico)",
    ncm: "2203.00.00",
    cest: "03.021.00",
    cfop: "5405",
    csosn: "0500",
    cstIcms: "060",
    cstPis: "04",
    cstCofins: "04",
    cstIpi: "99",
    cor: "#ca8a04",
    exibirNaComanda: "true"
  },
  "Refrigerantes": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Bebidas Frias (ICMS-ST / PIS-COFINS Monofásico)",
    ncm: "2202.10.00",
    cest: "03.011.00",
    cfop: "5405",
    csosn: "0500",
    cstIcms: "060",
    cstPis: "04",
    cstCofins: "04",
    cstIpi: "99",
    cor: "#16a34a",
    exibirNaComanda: "true"
  },
  "Sucos e Águas": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Bebidas Não Alcoólicas (ICMS-ST / PIS-COFINS Monofásico)",
    ncm: "2201.10.00",
    cest: "03.001.00",
    cfop: "5405",
    csosn: "0500",
    cstIcms: "060",
    cstPis: "04",
    cstCofins: "04",
    cstIpi: "99",
    cor: "#3b82f6",
    exibirNaComanda: "true"
  },
  "Energéticos": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Bebidas Energéticas (ICMS-ST / PIS-COFINS Monofásico)",
    ncm: "2202.99.00",
    cest: "03.007.00",
    cfop: "5405",
    csosn: "0500",
    cstIcms: "060",
    cstPis: "04",
    cstCofins: "04",
    cstIpi: "99",
    cor: "#2563eb",
    exibirNaComanda: "true"
  },
  "Doses": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Bebidas Destiladas (ICMS-ST / PIS-COFINS Monofásico)",
    ncm: "2208.90.00",
    cest: "02.024.00",
    cfop: "5405",
    csosn: "0500",
    cstIcms: "060",
    cstPis: "04",
    cstCofins: "04",
    cstIpi: "99",
    cor: "#ea580c",
    exibirNaComanda: "true"
  },
  "Drinks": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Coquetéis e Drinques Preparados",
    ncm: "2208.90.00",
    cest: "02.024.00",
    cfop: "5405",
    csosn: "0500",
    cstIcms: "060",
    cstPis: "04",
    cstCofins: "04",
    cstIpi: "99",
    cor: "#ec4899",
    exibirNaComanda: "true"
  },
  "Coquetéis": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Coquetéis Alcoólicos e Especiais",
    ncm: "2208.90.00",
    cest: "02.024.00",
    cfop: "5405",
    csosn: "0500",
    cstIcms: "060",
    cstPis: "04",
    cstCofins: "04",
    cstIpi: "99",
    cor: "#d97706",
    exibirNaComanda: "true"
  },
  "Autorais": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Drinques e Receitas da Casa",
    ncm: "2208.90.00",
    cest: "02.024.00",
    cfop: "5405",
    csosn: "0500",
    cstIcms: "060",
    cstPis: "04",
    cstCofins: "04",
    cstIpi: "99",
    cor: "#7c3aed",
    exibirNaComanda: "true"
  },
  "Combos": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Combos de Bebidas (Garrafas + Energéticos)",
    ncm: "2208.90.00",
    cest: "02.024.00",
    cfop: "5405",
    csosn: "0500",
    cstIcms: "060",
    cstPis: "04",
    cstCofins: "04",
    cstIpi: "99",
    cor: "#4f46e5",
    exibirNaComanda: "true"
  },
  "Loja": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Comércio Varejista de Vestuário e Acessórios",
    ncm: "6109.10.00",
    cest: "28.038.00",
    cfop: "5102",
    csosn: "102",
    cstIcms: "000",
    cstPis: "49",
    cstCofins: "49",
    cstIpi: "99",
    cor: "#f22288",
    exibirNaComanda: "true"
  },
  "Toys": {
    tipo: "produto",
    aliquota: 4.0,
    descricao: "Simples Nacional - Artigos e Acessórios Gerais",
    ncm: "9503.00.99",
    cest: "28.038.00",
    cfop: "5102",
    csosn: "102",
    cstIcms: "000",
    cstPis: "49",
    cstCofins: "49",
    cstIpi: "99",
    cor: "#e11d48",
    exibirNaComanda: "true"
  },
  "Serviços": {
    tipo: "servico",
    aliquota: 6.0,
    descricao: "Simples Nacional Anexo III - Prestação de Serviços (Tributado pelo ISSQN)",
    ncm: "0000.00.00",
    cest: "00.000.00",
    cfop: "5933",
    csosn: "0400",
    cstIcms: "041",
    cstPis: "49",
    cstCofins: "49",
    cstIpi: "99",
    cor: "#9333ea",
    exibirNaComanda: "true"
  },
  "Serviços adicionais": {
    tipo: "servico",
    aliquota: 6.0,
    descricao: "Simples Nacional Anexo III - Prestação de Serviços Adicionais (ISSQN)",
    ncm: "0000.00.00",
    cest: "00.000.00",
    cfop: "5933",
    csosn: "0400",
    cstIcms: "041",
    cstPis: "49",
    cstCofins: "49",
    cstIpi: "99",
    cor: "#9333ea",
    exibirNaComanda: "false"
  },
  "Locação": {
    tipo: "servico",
    aliquota: 6.0,
    descricao: "Simples Nacional Anexo III - Locação de Espaço e Serviços Vinculados",
    ncm: "0000.00.00",
    cest: "00.000.00",
    cfop: "5933",
    csosn: "0400",
    cstIcms: "041",
    cstPis: "49",
    cstCofins: "49",
    cstIpi: "99",
    cor: "#333333",
    exibirNaComanda: "false"
  },
  "Barbearia": {
    tipo: "servico",
    aliquota: 6.0,
    descricao: "Simples Nacional Anexo III - Serviços de Barbearia e Estética (ISSQN)",
    ncm: "0000.00.00",
    cest: "00.000.00",
    cfop: "5933",
    csosn: "0400",
    cstIcms: "041",
    cstPis: "49",
    cstCofins: "49",
    cstIpi: "99",
    cor: "#475569",
    exibirNaComanda: "false"
  },
  "Massagem": {
    tipo: "servico",
    aliquota: 6.0,
    descricao: "Simples Nacional Anexo III - Serviços de Massoterapia e Relaxamento (ISSQN)",
    ncm: "0000.00.00",
    cest: "00.000.00",
    cfop: "5933",
    csosn: "0400",
    cstIcms: "041",
    cstPis: "49",
    cstCofins: "49",
    cstIpi: "99",
    cor: "#0d9488",
    exibirNaComanda: "false"
  }
};

async function updateTributacao() {
  console.log("Atualizando tributação das categorias em system_settings/pdv...");
  const docRef = doc(db, 'system_settings', 'pdv');
  const snap = await getDoc(docRef);

  let currentData = snap.exists() ? snap.data() : {};
  let currentTrib = currentData.tributacao || {};

  // Mesclar preservando ou preenchendo os dados fiscais e as alíquotas oficiais
  const mergedTrib = { ...currentTrib };
  for (const [catName, config] of Object.entries(defaultTributacaoCategorias)) {
    mergedTrib[catName] = {
      ...(mergedTrib[catName] || {}),
      ...config,
      // Se já tinha alguma cor personalizada, preserva; se não, usa a nova
      cor: mergedTrib[catName]?.cor || config.cor
    };
  }

  // Lista unificada e limpa de categorias oficiais
  const categoriasOficiais = Object.keys(defaultTributacaoCategorias);

  await setDoc(docRef, {
    tributacao: mergedTrib,
    categorias: categoriasOficiais
  }, { merge: true });

  console.log("✅ Tributação das categorias atualizada com sucesso no Firestore!");
  console.log(`Total de categorias configuradas: ${categoriasOficiais.length}`);
  for (const cat of categoriasOficiais) {
    const item = mergedTrib[cat];
    console.log(` - ${cat}: [${item.tipo.toUpperCase()}] Alíquota: ${item.aliquota}% | CFOP: ${item.cfop} | CSOSN: ${item.csosn} | NCM: ${item.ncm}`);
  }
  process.exit(0);
}

updateTributacao().catch(err => {
  console.error("Erro ao atualizar tributação:", err);
  process.exit(1);
});
