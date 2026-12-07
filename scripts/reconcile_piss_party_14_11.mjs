import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, query, where } from 'firebase/firestore';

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

// 1. Catálogo dos produtos do bar com quantidades vendidas no DataCaixa
const barProductsSold = [
  { nome: 'ÁGUA COM GÁS 510ML', qtd: 9, precoUnit: 9.30, total: 83.68 },
  { nome: 'AGUA S/ GÁS', qtd: 14, precoUnit: 10.00, total: 140.00 },
  { nome: 'GATORADE', qtd: 5, precoUnit: 15.00, total: 75.00 },
  { nome: 'RED BULL 355ML', qtd: 1, precoUnit: 25.00, total: 25.00 },
  { nome: 'RED BULL ZERO 355ML', qtd: 1, precoUnit: 25.00, total: 25.00 },
  { nome: 'BRAHMA DUPLO MALTE 350ML', qtd: 1, precoUnit: 15.00, total: 15.00 },
  { nome: 'BUDWEISER 350ML', qtd: 2, precoUnit: 15.00, total: 30.00 },
  { nome: 'HEINEKEN 350ML', qtd: 22, precoUnit: 14.10, total: 310.26 },
  { nome: 'HEINEKEN ZERO 350ML', qtd: 1, precoUnit: 15.00, total: 15.00 },
  { nome: 'ORIGINAL 350ML', qtd: 4, precoUnit: 15.00, total: 60.00 },
  { nome: 'STELLA ARTOIS 350ML', qtd: 4, precoUnit: 15.00, total: 60.00 },
  { nome: 'STELLA ARTOIS GOLD 350ML', qtd: 1, precoUnit: 15.00, total: 15.00 },
  { nome: 'SCHWEPPES CITRUS', qtd: 2, precoUnit: 12.00, total: 24.00 },
  { nome: 'COCA-COLA 350ML', qtd: 5, precoUnit: 11.65, total: 58.24 },
  { nome: 'COCA-COLA ZERO 350ML', qtd: 2, precoUnit: 12.00, total: 24.00 },
  { nome: 'H2OH! LIMÃO 500ML', qtd: 4, precoUnit: 12.00, total: 48.00 },
  { nome: 'GIN TANQUERAY COPO', qtd: 1, precoUnit: 35.00, total: 35.00 },
  { nome: 'SMIRNOFF ICE LONG NECK', qtd: 6, precoUnit: 25.00, total: 150.00 },
  { nome: 'XEQUE MATE 355ML', qtd: 5, precoUnit: 25.00, total: 125.00 },
  { nome: 'VODKA ABSOLUT DOSE', qtd: 5, precoUnit: 40.00, total: 200.00 },
  { nome: 'VODKA SMIRNOFF DOSE', qtd: 1, precoUnit: 30.00, total: 30.00 },
  { nome: 'CHINELO', qtd: 6, precoUnit: 5.00, total: 30.00 },
  { nome: 'TOALHA BANHO', qtd: 6, precoUnit: 10.00, total: 60.00 }
];

// 2. Lista completa dos 45 clientes e suas vendas no DataCaixa (Caixa 1495)
const dataCaixaClients = [
  // Adiantamentos Débito + Antecipado
  { venda: 24944, tipo: 'adiantamento', nome: 'IGOR TETSUO PIG', forma: 'Débito', valorBalcao: 25.00, valorAntecipado: 60.00, total: 85.00, tipoIngresso: 'site' },
  { venda: 24932, tipo: 'adiantamento', nome: 'DANIEL SILVA', forma: 'Débito', valorBalcao: 30.00, valorAntecipado: 60.00, total: 90.00, tipoIngresso: 'site' },
  { venda: 24930, tipo: 'adiantamento', nome: 'HENDERSON SOUSA PIG', forma: 'Débito', valorBalcao: 45.00, valorAntecipado: 60.00, total: 105.00, tipoIngresso: 'site' },

  // Vendas Débito
  { venda: 25091, tipo: 'venda', nome: 'JONAS SOUZA', forma: 'Débito', valorBalcao: 70.00, valorAntecipado: 0, total: 70.00, tipoIngresso: 'balcao' },
  { venda: 25098, tipo: 'venda', nome: 'LUCAS GUSTAVO', forma: 'Débito', valorBalcao: 95.00, valorAntecipado: 0, total: 95.00, tipoIngresso: 'balcao' },
  { venda: 25104, tipo: 'venda', nome: 'EDUARDO SANTOS', forma: 'Débito', valorBalcao: 95.00, valorAntecipado: 0, total: 95.00, tipoIngresso: 'balcao' },
  { venda: 25107, tipo: 'venda', nome: 'WHASHINGTON TOLEDO', forma: 'Débito', valorBalcao: 10.00, valorAntecipado: 60.00, total: 70.00, tipoIngresso: 'site' },
  { venda: 25112, tipo: 'venda', nome: 'NELIO', forma: 'Débito', valorBalcao: 15.00, valorAntecipado: 60.00, total: 75.00, tipoIngresso: 'site' },
  { venda: 25115, tipo: 'venda', nome: 'SAMUEL ROSA', forma: 'Débito', valorBalcao: 225.00, valorAntecipado: 60.00, total: 285.00, tipoIngresso: 'site' },
  { venda: 25117, tipo: 'venda', nome: 'EDUARDO SOUZA PIG', forma: 'Débito', valorBalcao: 12.00, valorAntecipado: 60.00, total: 72.00, tipoIngresso: 'site' },
  { venda: 25120, tipo: 'venda', nome: 'RODRIGO ROCHA PIG', forma: 'Débito', valorBalcao: 80.00, valorAntecipado: 0, total: 80.00, tipoIngresso: 'balcao' },
  { venda: 25124, tipo: 'venda', nome: 'MAGNES ENRIQUE PIG', forma: 'Débito', valorBalcao: 75.00, valorAntecipado: 60.00, total: 135.00, tipoIngresso: 'site' },
  { venda: 25126, tipo: 'venda', nome: 'CRISTIANO GARCIA GARCIA ZAP', forma: 'Débito', valorBalcao: 60.00, valorAntecipado: 0, total: 60.00, tipoIngresso: 'balcao' },
  { venda: 25127, tipo: 'venda', nome: 'GIOVANI RIOS FRQ', forma: 'Débito', valorBalcao: 130.00, valorAntecipado: 0, total: 130.00, tipoIngresso: 'balcao' },
  { venda: 25130, tipo: 'venda', nome: 'FELIPE CAVALCANTE', forma: 'Débito', valorBalcao: 80.00, valorAntecipado: 0, total: 80.00, tipoIngresso: 'balcao' },

  // Vendas Crédito
  { venda: 25088, tipo: 'venda', nome: 'THIAGO FERNANDES FRQ', forma: 'Crédito', valorBalcao: 70.00, valorAntecipado: 0, total: 70.00, tipoIngresso: 'balcao' },
  { venda: 25092, tipo: 'venda', nome: 'MOISES FERREIRA', forma: 'Crédito', valorBalcao: 70.00, valorAntecipado: 0, total: 70.00, tipoIngresso: 'balcao' },
  { venda: 25093, tipo: 'venda', nome: 'MARCOS AUGUSTO LETTY', forma: 'Crédito', valorBalcao: 25.00, valorAntecipado: 60.00, total: 85.00, tipoIngresso: 'site' },
  { venda: 25094, tipo: 'venda', nome: 'FELIPE OLIVEIRA', forma: 'Crédito', valorBalcao: 34.00, valorAntecipado: 60.00, total: 94.00, tipoIngresso: 'site' },
  { venda: 25095, tipo: 'venda', nome: 'THIAGO MELLO FRQ', forma: 'Crédito', valorBalcao: 152.00, valorAntecipado: 0, total: 152.00, tipoIngresso: 'balcao' },
  { venda: 25097, tipo: 'venda', nome: 'ENIO SUGIYAMA PIG', forma: 'Crédito', valorBalcao: 5.00, valorAntecipado: 60.00, total: 65.00, tipoIngresso: 'site' },
  { venda: 25100, tipo: 'venda', nome: 'JOAO XAVIER', forma: 'Crédito', valorBalcao: 35.00, valorAntecipado: 60.00, total: 95.00, tipoIngresso: 'site' },
  { venda: 25101, tipo: 'venda', nome: 'CAIO TASSO FRQ', forma: 'Crédito', valorBalcao: 12.00, valorAntecipado: 60.00, total: 72.00, tipoIngresso: 'site' },
  { venda: 25102, tipo: 'venda', nome: 'MICHAELL ZAP', forma: 'Crédito', valorBalcao: 70.00, valorAntecipado: 0, total: 70.00, tipoIngresso: 'balcao' },
  { venda: 25106, tipo: 'venda', nome: 'TIAGO HUMMEL', forma: 'Crédito', valorBalcao: 100.00, valorAntecipado: 0, total: 100.00, tipoIngresso: 'balcao' },
  { venda: 25109, tipo: 'venda', nome: 'JOILSON RODRIGUES', forma: 'Crédito', valorBalcao: 50.00, valorAntecipado: 60.00, total: 110.00, tipoIngresso: 'site' },
  { venda: 25113, tipo: 'venda', nome: 'JONAS', forma: 'Crédito', valorBalcao: 145.00, valorAntecipado: 0, total: 145.00, tipoIngresso: 'balcao' },
  { venda: 25114, tipo: 'venda', nome: 'DENIS ACTOR', forma: 'Crédito', valorBalcao: 67.00, valorAntecipado: 0, total: 67.00, tipoIngresso: 'balcao' },
  { venda: 25116, tipo: 'venda', nome: 'RENATO CARVALHO PIG', forma: 'Crédito', valorBalcao: 130.00, valorAntecipado: 0, total: 130.00, tipoIngresso: 'balcao' },
  { venda: 25119, tipo: 'venda', nome: 'MOACIR BARBARA', forma: 'Crédito', valorBalcao: 180.00, valorAntecipado: 0, total: 180.00, tipoIngresso: 'balcao' },
  { venda: 25121, tipo: 'venda', nome: 'DANIEL DIAS PIG', forma: 'Crédito', valorBalcao: 130.00, valorAntecipado: 0, total: 130.00, tipoIngresso: 'balcao' },
  { venda: 25122, tipo: 'venda', nome: 'GLAUCO BARRETO DE OLIVEIRA MACHADO', forma: 'Crédito', valorBalcao: 70.00, valorAntecipado: 0, total: 70.00, tipoIngresso: 'balcao' },
  { venda: 25123, tipo: 'venda', nome: 'STHEVEN BURCK', forma: 'Crédito', valorBalcao: 112.00, valorAntecipado: 0, total: 112.00, tipoIngresso: 'balcao' },
  { venda: 25128, tipo: 'venda', nome: 'RAFAEL BRANDAO BKP', forma: 'Crédito', valorBalcao: 22.00, valorAntecipado: 60.00, total: 82.00, tipoIngresso: 'site' },
  { venda: 25129, tipo: 'venda', nome: 'CASSIO ROCHA SCAT', forma: 'Crédito', valorBalcao: 94.00, valorAntecipado: 0, total: 94.00, tipoIngresso: 'balcao' },
  { venda: 25131, tipo: 'venda', nome: 'IVAN FERREIRA', forma: 'Crédito', valorBalcao: 127.00, valorAntecipado: 0, total: 127.00, tipoIngresso: 'balcao' },

  // Vendas Dinheiro
  { venda: 25090, tipo: 'venda', nome: 'CARLOS JUNIOR', forma: 'Dinheiro', valorBalcao: 80.00, valorAntecipado: 0, total: 80.00, tipoIngresso: 'balcao' },
  { venda: 25103, tipo: 'venda', nome: 'LORHAN HENRIQUE', forma: 'Dinheiro', valorBalcao: 70.00, valorAntecipado: 0, total: 70.00, tipoIngresso: 'balcao' },
  { venda: 25105, tipo: 'venda', nome: 'CARLOS EDUARDO ABUD', forma: 'Dinheiro', valorBalcao: 25.00, valorAntecipado: 60.00, total: 85.00, tipoIngresso: 'site' },
  { venda: 25133, tipo: 'venda', nome: 'ANDERSON A. GOMES', forma: 'Dinheiro', valorBalcao: 0.00, valorAntecipado: 0, total: 0.00, tipoIngresso: 'vip' },

  // Vendas PIX
  { venda: 25096, tipo: 'venda', nome: 'KENNEDY SANTOS NEW', forma: 'PIX', valorBalcao: 100.00, valorAntecipado: 0, total: 100.00, tipoIngresso: 'balcao' },
  { venda: 25099, tipo: 'venda', nome: 'JEFERSON JOAQUIM SILVA', forma: 'PIX', valorBalcao: 97.00, valorAntecipado: 0, total: 97.00, tipoIngresso: 'balcao' },
  { venda: 25125, tipo: 'venda', nome: 'ANCELMO RJ ZAP', forma: 'PIX', valorBalcao: 80.00, valorAntecipado: 0, total: 80.00, tipoIngresso: 'balcao' },
  { venda: 25132, tipo: 'venda', nome: 'THIAGO BEZERRA PIG', forma: 'PIX', valorBalcao: 145.00, valorAntecipado: 0, total: 145.00, tipoIngresso: 'balcao' },

  // Antecipados 100% (Site, sem consumo no balcão)
  { venda: 25111, tipo: 'venda', nome: 'LUIS SILVA FRQ', forma: 'Antecipado', valorBalcao: 0.00, valorAntecipado: 60.00, total: 60.00, tipoIngresso: 'site' },
  { venda: 25118, tipo: 'venda', nome: 'JOÃO DYEGO PIG', forma: 'Antecipado', valorBalcao: 0.00, valorAntecipado: 60.00, total: 60.00, tipoIngresso: 'site' }
];

async function main() {
  console.log('=== TESTE DE VALIDAÇÃO DOS DADOS DO DATACAIXA ===');
  console.log(`Total de clientes mapeados: ${dataCaixaClients.length}`);

  let sumDebito = 0;
  let sumCredito = 0;
  let sumDinheiro = 0;
  let sumPix = 0;
  let sumAntecipado = 0;

  for (const c of dataCaixaClients) {
    if (c.forma === 'Débito') sumDebito += c.valorBalcao;
    if (c.forma === 'Crédito') sumCredito += c.valorBalcao;
    if (c.forma === 'Dinheiro') sumDinheiro += c.valorBalcao;
    if (c.forma === 'PIX') sumPix += c.valorBalcao;
    sumAntecipado += c.valorAntecipado;
  }

  console.log(`Débito Balcão: R$ ${sumDebito.toFixed(2)} (Esperado: 1047.00)`);
  console.log(`Crédito Balcão: R$ ${sumCredito.toFixed(2)} (Esperado: 1700.00)`);
  console.log(`Dinheiro Balcão: R$ ${sumDinheiro.toFixed(2)} (Esperado: 175.00)`);
  console.log(`PIX Balcão: R$ ${sumPix.toFixed(2)} (Esperado: 422.00)`);
  console.log(`Antecipado Total: R$ ${sumAntecipado.toFixed(2)} (Esperado: 1080.00)`);
  const totalBalcao = sumDebito + sumCredito + sumDinheiro + sumPix;
  console.log(`Total Balcão: R$ ${totalBalcao.toFixed(2)} (Esperado: 3344.00)`);
  console.log(`Total Geral: R$ ${(totalBalcao + sumAntecipado).toFixed(2)} (Esperado: 4424.00)`);

  const totalBarProducts = barProductsSold.reduce((acc, p) => acc + p.total, 0);
  const qtdBarProducts = barProductsSold.reduce((acc, p) => acc + p.qtd, 0);
  console.log(`Total Bar: R$ ${totalBarProducts.toFixed(2)}, Quantidade: ${qtdBarProducts}`);

  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
