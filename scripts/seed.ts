import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import * as fs from 'fs';
import * as path from 'path';

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const produtos = [
  // Cervejas
  { nome: "Brahma Duplo Malte 350ml", categoria: "cervejas", venda: 15 },
  { nome: "Budweiser 350ml", categoria: "cervejas", venda: 15 },
  { nome: "Budweiser Zero 350ml", categoria: "cervejas", venda: 15 },
  { nome: "Heineken 350ml", categoria: "cervejas", venda: 15 },
  { nome: "Heineken Zero 350ml", categoria: "cervejas", venda: 15 },
  { nome: "Original 350ml", categoria: "cervejas", venda: 15 },
  { nome: "Skol Puro Malte 350ml", categoria: "cervejas", venda: 15 },
  { nome: "Stella Artois 350ml", categoria: "cervejas", venda: 15 },
  { nome: "Heineken Long Neck", categoria: "cervejas", venda: 20 },
  { nome: "Budweiser Long Neck", categoria: "cervejas", venda: 20 },
  { nome: "Stella Artois Long Neck", categoria: "cervejas", venda: 15 },

  // Refrigerantes
  { nome: "Água Tônica 350ml", categoria: "refrigerantes", venda: 10 },
  { nome: "Água Tônica Zero 350ml", categoria: "refrigerantes", venda: 10 },
  { nome: "Coca-Cola 350ml", categoria: "refrigerantes", venda: 10 },
  { nome: "Coca-Cola Zero", categoria: "refrigerantes", venda: 10 },
  { nome: "Fanta Laranja 350ml", categoria: "refrigerantes", venda: 10 },
  { nome: "Fanta Uva 350ml", categoria: "refrigerantes", venda: 10 },
  { nome: "Guaraná 350ml", categoria: "refrigerantes", venda: 10 },
  { nome: "Guaraná Zero", categoria: "refrigerantes", venda: 10 },
  { nome: "H2OH! Limão 500ml", categoria: "refrigerantes", venda: 10 },
  { nome: "Schweppes 350ml", categoria: "refrigerantes", venda: 10 },
  { nome: "Sprite Limão 350ml", categoria: "refrigerantes", venda: 10 },

  // Doses (Shots)
  { nome: "Velho Barreiro", categoria: "doses", venda: 15, descricao: "Cachaça forte e tradicional do Brasil." },
  { nome: "Cachaça 51", categoria: "doses", venda: 15, descricao: "Cachaça tradicional brasileira, sabor leve." },
  { nome: "Amarula", categoria: "doses", venda: 30, descricao: "Licor cremoso sul-africano, doce e suave." },
  { nome: "Bacardi", categoria: "doses", venda: 30, descricao: "Rum branco leve, base de drinks clássicos." },
  { nome: "Red Label", categoria: "doses", venda: 40, descricao: "Whisky suave com leve toque defumado." },
  { nome: "Black Label", categoria: "doses", venda: 50, descricao: "Whisky 12 anos, sabor encorpado e elegante." },

  // Drinques (Drinks)
  { nome: "Soda Italiana 280ml", categoria: "drinques", venda: 15, descricao: "Xarope de fruta, água com gás, gelo" },
  { nome: "Caipirinha Pinga 280ml", categoria: "drinques", venda: 20, descricao: "Cachaça, limão, açúcar, gelo" },
  { nome: "Caipiroska Vodka 280ml", categoria: "drinques", venda: 20, descricao: "Vodka, limão, açúcar, gelo" },
  { nome: "Aperol Spritz 280ml", categoria: "drinques", venda: 30, descricao: "Aperol, vodka, água com gás, laranja, gelo" },

  // Águas Energéticos (Águas & Energéticos + Café expresso)
  { nome: "Água Sem Gás 500ml", categoria: "águas energéticos", venda: 10 },
  { nome: "Água Com Gás 500ml", categoria: "águas energéticos", venda: 10 },
  { nome: "Água de Coco 200ml", categoria: "águas energéticos", venda: 10 },
  { nome: "Guaraviton 500ml", categoria: "águas energéticos", venda: 10 },
  { nome: "Gatorade 500ml", categoria: "águas energéticos", venda: 15 },
  { nome: "Red Bull 355ml", categoria: "águas energéticos", venda: 20 },
  { nome: "Red Bull Zero 355ml", categoria: "águas energéticos", venda: 20 },
  { nome: "Café Expresso", categoria: "águas energéticos", venda: 10 },

  // Serviços
  { nome: "Snacks", categoria: "serviços", venda: 10, descricao: "Porção de amendoim, jujubas, pipoca" },
  { nome: "Chinelo", categoria: "serviços", venda: 5 },
  { nome: "Toalha de Banho", "categoria": "serviços", venda: 10 },

  // Coquetéis (Cocktails)
  { nome: "Catuaba 280ml", categoria: "coquetéis", venda: 10, descricao: "Bebida doce e suave à base de vinho." },
  { nome: "Lambe Lambe 350ml", categoria: "coquetéis", venda: 15, descricao: "Cerveja com rum doce e energética." },
  { nome: "Xeque Mate 355ml", categoria: "coquetéis", venda: 15, descricao: "Rum com chá mate e limão" },
  { nome: "Smirnoff Ice Long Neck", categoria: "coquetéis", venda: 20 },
  { nome: "Campari 280ml", categoria: "coquetéis", venda: 20, descricao: "Aperitivo amargo e aromático, base de drinks." },
  { nome: "Vodka Askov 280ml", categoria: "coquetéis", venda: 15 },
  { nome: "Vodka Absolut 280ml", categoria: "coquetéis", venda: 20 },
  { nome: "Vodka Smirnoff 280ml", categoria: "coquetéis", venda: 20 },
  { nome: "Gin Eternity 280ml", categoria: "coquetéis", venda: 15, descricao: "Gin saborizado, suave e aromático." },
  { nome: "Gin Beefeater 280ml", categoria: "coquetéis", venda: 30, descricao: "Gin importado, sabor clássico." },
  { nome: "Gin Tanqueray 280ml", categoria: "coquetéis", venda: 30, descricao: "Gin importado premium, sabor intenso." }
];

const GRUPOS_MAP: Record<string, string> = {
  'cervejas': '/cardápio',
  'refrigerantes': '/cardápio',
  'coquetéis': '/cardápio',
  'doses': '/cardápio',
  'drinques': '/cardápio',
  'águas energéticos': '/cardápio',
  'serviços': '/cardápio',
  'combos': '/combos',
  'autorais': '/combos',
  'toys': '/acessórios',
  'dress': '/acessórios',
  'camisetas': '/loja',
  'bonés': '/loja',
  'brindes': '/loja'
};

async function seed() {
  console.log("Seeding products to Firestore...");
  let count = 0;
  for (const p of produtos) {
    const id = `prod_${Date.now()}_${count}`;
    const docData = {
        codigo: (count + 1).toString().padStart(4, '0'),
        nome: p.nome,
        descricao: (p as any).descricao || '',
        categoria: p.categoria,
        grupo: GRUPOS_MAP[p.categoria] || '',
        custo: 0,
        venda: p.venda,
        estoqueAtual: 0,
        estoqueMinimo: 0,
        estoqueMaximo: 0,
        tributacao: ''
    };
    await setDoc(doc(db, 'pdv_produtos', id), docData);
    count++;
  }
  console.log(`Successfully added ${count} products.`);
  process.exit(0);
}

seed().catch(err => {
    console.error(err);
    process.exit(1);
});
