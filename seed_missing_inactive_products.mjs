import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, doc, setDoc, getDocs } from 'firebase/firestore';
import { HISTORICO_PRODUTOS_BAR } from '../src/data/historicoProdutosBar.ts';
import fs from 'fs';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: 'rgbarclub.firebaseapp.com',
  projectId: 'rgbarclub',
  storageBucket: 'rgbarclub.firebasestorage.app',
  messagingSenderId: '714023951034',
  appId: '1:714023951034:web:90fd7f32d3fc148f0dc083'
};
const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

// Mapeamento de Categoria Histórica -> Categoria Oficial no PDV
const CATEGORIA_MAP = {
  'CERVEJAS': 'Cervejas',
  'REFRIGERANTES': 'Refrigerantes',
  'SUCOS E AGUAS': 'Sucos e Águas',
  'ENERGETICOS': 'Energéticos',
  'DRINKS': 'Drinks',
  'DOSES': 'Doses',
  'COQUETEIS': 'Coquetéis',
  'AUTORAIS': 'Autorais',
  'COMBOS': 'Combos',
  'OUTROS': 'Outros',
  'SERVICOS': 'Serviços',
  'TOYS': 'Toys',
  'LOJA': 'Loja'
};

const GRUPO_MAP = {
  'Cervejas': '/cardápio, PDV',
  'Refrigerantes': '/cardápio, PDV',
  'Sucos e Águas': '/cardápio, PDV',
  'Energéticos': '/cardápio, PDV',
  'Drinks': '/cardápio, PDV',
  'Doses': '/cardápio, PDV',
  'Coquetéis': '/cardápio, PDV',
  'Autorais': '/combos, PDV',
  'Combos': '/combos, PDV',
  'Outros': '/cardápio, PDV',
  'Serviços': '/cardápio, PDV',
  'Toys': '/toys, PDV',
  'Loja': '/loja, PDV'
};

const TRIBUTACAO_MAP = {
  'Cervejas': '01 - Tributada Integralmente (0%)',
  'Refrigerantes': '01 - Tributada Integralmente (0%)',
  'Sucos e Águas': '01 - Tributada Integralmente (0%)',
  'Energéticos': '01 - Tributada Integralmente (0%)',
  'Drinks': '01 - Tributada Integralmente (0%)',
  'Doses': '01 - Tributada Integralmente (0%)',
  'Coquetéis': '01 - Tributada Integralmente (0%)',
  'Autorais': '01 - Tributada Integralmente (0%)',
  'Combos': '01 - Tributada Integralmente (0%)',
  'Outros': '01 - Tributada Integralmente (0%)',
  'Serviços': '05 - Isenta / Não Tributada (Serviço)',
  'Toys': '01 - Tributada Integralmente (0%)',
  'Loja': '01 - Tributada Integralmente (0%)'
};

const normalize = (s) => (s || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

async function run() {
  console.log("1. Buscando pdv_produtos do Firestore...");
  const snap = await getDocs(collection(db, 'pdv_produtos'));
  const dbProds = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  console.log(`Total existente no Firestore: ${dbProds.length}`);

  // Encontrar o maior código numérico
  const codigos = dbProds
    .map(p => parseInt(String(p.codigo || '0').replace(/\D/g, ''), 10))
    .filter(n => !isNaN(n) && n > 0);
  let nextCodigo = codigos.length > 0 ? Math.max(...codigos) + 1 : 1100;

  console.log(`Próximo código inicial: ${nextCodigo}`);

  // Identificar quais dos 125 itens históricos estão faltando
  const missingItems = [];
  for (const item of HISTORICO_PRODUTOS_BAR) {
    const norm = normalize(item.nomeOriginal);
    const found = dbProds.find(p => {
      const pNorm = normalize(p.nome || p.name);
      return pNorm === norm || pNorm.includes(norm) || norm.includes(pNorm);
    });

    if (!found) {
      missingItems.push(item);
    }
  }

  console.log(`Total de produtos históricos faltantes: ${missingItems.length}`);

  const added = [];

  for (const item of missingItems) {
    const cat = CATEGORIA_MAP[item.categoria] || 'Outros';
    const idSlug = `prod_hist_${slugify(item.nomeOriginal)}`;
    const codigoStr = String(nextCodigo++).padStart(4, '0');

    // Preço estimado de venda baseado na categoria
    let precoVenda = 15;
    let precoCusto = 5;
    if (cat === 'Cervejas') { precoVenda = 15; precoCusto = 6; }
    else if (cat === 'Refrigerantes') { precoVenda = 8; precoCusto = 3; }
    else if (cat === 'Sucos e Águas') { precoVenda = 7; precoCusto = 2; }
    else if (cat === 'Energéticos') { precoVenda = 18; precoCusto = 8; }
    else if (cat === 'Drinks' || cat === 'Coquetéis') { precoVenda = 30; precoCusto = 9; }
    else if (cat === 'Doses') { precoVenda = 20; precoCusto = 6; }
    else if (cat === 'Combos') { precoVenda = 120; precoCusto = 40; }
    else if (cat === 'Autorais') { precoVenda = 35; precoCusto = 10; }
    else if (cat === 'Outros') { precoVenda = 10; precoCusto = 4; }

    const docPayload = {
      codigo: codigoStr,
      nome: item.nomeOriginal,
      descricao: `${item.nomeOriginal} (Item histórico catalogado)`,
      categoria: cat,
      grupo: GRUPO_MAP[cat] || '/cardápio, PDV',
      tipo_produto: 'Consumível',
      custo: precoCusto,
      venda: precoVenda,
      estoqueAtual: 0,
      estoqueMinimo: 1,
      estoqueMaximo: 10,
      tributacao: TRIBUTACAO_MAP[cat] || '01 - Tributada Integralmente (0%)',
      ativo: false,            // INATIVO por padrão
      oculto: true,            // OCULTO por padrão
      status: 'inativo',       // STATUS inativo
      hideFromPDV: true,       // Não aparece no balcão PDV enquanto inativo
      hideFromSite: true,      // Não aparece no cardápio/site enquanto inativo
      showOnSite: false,       // Não aparece no cardápio/site enquanto inativo
      cadastradoHistorico: true,
      totalVendasHistorico: item.anual?.total || 0,
      origemHistorica: 'DataCaixa 2022-2026'
    };

    console.log(`Criando: [${codigoStr}] ${item.nomeOriginal} (${cat}) -> Inativo`);
    await setDoc(doc(db, 'pdv_produtos', idSlug), docPayload);
    added.push({ id: idSlug, ...docPayload });
  }

  console.log(`\nSucesso! ${added.length} produtos adicionados ao Firestore com status INATIVO.`);
  fs.writeFileSync('scripts/produtos_inativos_adicionados.json', JSON.stringify(added, null, 2));
}

run().catch(err => {
  console.error("Erro ao rodar seed:", err);
  process.exit(1);
});
