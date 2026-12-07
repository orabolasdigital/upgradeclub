import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import * as fs from 'fs';
import * as path from 'path';

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const produtos = [
  // Autorais
  { nome: "RG KIWIR", categoria: "autorais", venda: 30, descricao: "Água tônica, licor saborizado, gelo e um toque especial. Nascido nas noites de Pissing. Refrescante, dourado e cheio de intenções líquidas." },
  { nome: "RG SEMEW", categoria: "autorais", venda: 30, descricao: "Espesso, esbranquiçado e com gosto levemente familiar. Gim nacional, Yakult, gelo e aquele ingrediente opcional pros íntimos." },
  { nome: "RG DOGÃO", categoria: "autorais", venda: 30, descricao: "O nosso barman mistura gin com o que tiver de mais fresco: fruta, suco, desejo e criatividade. Abre a boca e deixa caprichar." },
  { nome: "RG MONTE", categoria: "autorais", venda: 30, descricao: "Vodka ASVOK saborizada, energético e gelo. Uma explosão de presença pra quem quer dominar a pista. Toma e sobe no salto." },

  // Combos
  { nome: "COMBO PISS", categoria: "combos", venda: 70, descricao: "6 cervejas de 350ml - Amarelo é ouro! O esquenta perfeito pra quem gosta de mijar e ser mijado com estilo. Vem gelado, mas te deixa quente." },
  { nome: "COMBO HOT", categoria: "combos", venda: 40, descricao: "2 Refris + 1 Smirnoff Ice + Amendoim - A introdução perfeita. Você finge que tá de boa, mas quando vê já tá de quatro no escuro. Energia pra entrar no jogo." },
  { nome: "COMBO FIST", categoria: "combos", venda: 80, descricao: "2 Absolut + 1 Red Bull - Pra quem gosta de ser invadido até a alma. Dose de coragem, energia pra durar, e um caminho sem volta pro prazer extremo." },
  { nome: "COMBO HARD", categoria: "combos", venda: 90, descricao: "2 Tanqueray + 1 Xeque-Mate - Se você já chega armado até os dentes e quer dar trabalho. Amargo, potente e cheio de personalidade - igual ao tranco que gosta de levar." },
  { nome: "COMBO DOM", categoria: "combos", venda: 60, descricao: "2 Pingas com Limão + 1 Schweppes - Forte, direto. Esse combo é pra quem entra, pega o cinto e assume o comando da noite. Já começa dominando no copo." },
  { nome: "COMBO SUB", categoria: "combos", venda: 50, descricao: "2 Caipiroskas Saborizadas + 1 H2OH - Pra você que adora dizer \"sim, senhor!\". Leve e perfeito pra deixar sua língua solta e a resistência baixa. Bebe, abaixa e obedece." }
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
  console.log("Seeding autorais e combos...");
  let count = 54;
  for (const p of produtos) {
    const id = `prod_autorais_${Date.now()}_${count}`;
    const docData = {
        codigo: (count + 1).toString().padStart(4, '0'),
        nome: p.nome,
        descricao: p.descricao || '',
        categoria: p.categoria,
        grupo: GRUPOS_MAP[p.categoria] || '',
        custo: 0,
        venda: p.venda,
        estoqueAtual: 0,
        estoqueMinimo: 0,
        estoqueMaximo: 0,
        tributacao: '',
        isCombo: p.categoria === 'combos',
        comboItems: p.categoria === 'combos' ? p.descricao.split(' - ')[0] : ''
    };
    await setDoc(doc(db, 'pdv_produtos', id), docData);
    count++;
  }
  console.log(`Successfully added ${produtos.length} products.`);
  process.exit(0);
}

seed().catch(err => {
    console.error(err);
    process.exit(1);
});
