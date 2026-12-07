import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
if (!fs.existsSync(configPath)) {
  console.error("Erro: O arquivo 'firebase-applet-config.json' não existe. Por favor, configure o Firebase primeiro.");
  process.exit(1);
}

const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || "");

// 1. Configurações de Temas e Layout (Estrutural)
const defaultLayout = {
  preset: 'orange-black-straight-line',
  colors: {
    primary: '#ff4d00',
    secondary: '#ff002c',
    backgroundPrimary: '#000000',
    backgroundSecondary: '#0a0a0a',
    textPrimary: '#ffffff',
    textSecondary: '#cccccc',
    lines: '#333333',
  },
  fonts: {
    h1: { family: 'Oswald, sans-serif', weight: '700', style: 'normal' },
    h2: { family: 'Oswald, sans-serif', weight: '600', style: 'normal' },
    h3: { family: 'Oswald, sans-serif', weight: '500', style: 'normal' },
    body: { family: 'Barlow Condensed, sans-serif', weight: '400', style: 'normal' },
    heading: 'Oswald, sans-serif',
  },
  buttons: {
    primary: { shape: 'straight', radius: '0px', fill: 'solid', outlineThickness: '0px', outlineColor: '#ff4d00', border: 'none', bg: '#ff4d00', text: '#000000', hoverBg: '#ffffff', hoverText: '#000000' },
    secondary: { shape: 'straight', radius: '0px', fill: 'solid', outlineThickness: '1px', outlineColor: '#ff4d00', border: '1px solid #ff4d00', bg: 'transparent', text: '#ff4d00', hoverBg: '#ff4d00', hoverText: '#000000' },
  },
  icons: {
    style: 'outline'
  },
  boxes: {
    radius: '0px',
    fillType: 'solid',
    fillColor: '#0a0a0a',
    borderThickness: '0px',
    borderColor: '#333333'
  },
  panels: {
    theme: 'dark'
  },
  animations: {
    transition: 'none',
  },
  background: {
    type: 'dark',
    value: '#000000',
  }
};

// 2. Módulos comerciais padrão
const defaultCommercialModules = {
  presenca: { active: true, price: 2500, status: "ativo" },
  operacoes: { active: true, price: 3000, status: "ativo" },
  retencao: { active: true, price: 2500, status: "ativo" },
  expansao: { active: true, price: 2000, status: "ativo" }
};

// 3. Configurações padrão do PDV
const defaultPdvConfig = {
  entradas: [],
  armarios: [
     { nome: 'Fumante', quantidade: 10, icone: 'Wind', cor: '#164e63', valor: 0, regras: '' },
     { nome: 'Armário', quantidade: 60, icone: 'LockKey', cor: '#713f12', valor: 0, regras: '' },
     { nome: 'Grande', quantidade: 10, icone: 'Backpack', cor: '#881337', valor: 0, regras: '' },
     { nome: 'Extra', quantidade: 20, icone: 'Package', cor: '#3b0764', valor: 0, regras: '' }
  ],
  pagamentos: [
     { categoria: 'Dinheiro', icone: 'Money', cor: '#14532d' },
     { categoria: 'Pix', icone: 'QrCode', cor: '#164e63' },
     { categoria: 'Débito', icone: 'CreditCard', cor: '#1e3a8a' },
     { categoria: 'Crédito', icone: 'CreditCard', cor: '#4c1d95' }
  ],
  sistema: {
    fechamentoAutomatico: false,
    tempoLimiteComanda: 12
  },
  estimativas: {
     tempoMedioConsumo: 45
  },
  categorias: [
    "Cervejas", "Refrigerantes", "Sucos e Águas", "Energéticos", "Doses", "Drinks", 
    "Coquetéis", "Autorais", "Combos", "Loja", "Toys", "Serviços", "Locação", 
    "Barbearia", "Massagem"
  ],
  tributacao: {
    "Cervejas": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Bebidas Frias (ICMS-ST / PIS-COFINS Monofásico)", ncm: "2203.00.00", cest: "03.021.00", cfop: "5405", csosn: "0500", cstIcms: "060", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#ca8a04", exibirNaComanda: "true" },
    "Refrigerantes": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Bebidas Frias (ICMS-ST / PIS-COFINS Monofásico)", ncm: "2202.10.00", cest: "03.011.00", cfop: "5405", csosn: "0500", cstIcms: "060", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#16a34a", exibirNaComanda: "true" },
    "Sucos e Águas": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Bebidas Não Alcoólicas (ICMS-ST)", ncm: "2201.10.00", cest: "03.001.00", cfop: "5405", csosn: "0500", cstIcms: "060", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#3b82f6", exibirNaComanda: "true" },
    "Energéticos": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Bebidas Energéticas (ICMS-ST)", ncm: "2202.99.00", cest: "03.007.00", cfop: "5405", csosn: "0500", cstIcms: "060", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#2563eb", exibirNaComanda: "true" },
    "Doses": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Bebidas Destiladas (ICMS-ST)", ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", csosn: "0500", cstIcms: "060", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#ea580c", exibirNaComanda: "true" },
    "Drinks": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Coquetéis e Drinques", ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", csosn: "0500", cstIcms: "060", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#ec4899", exibirNaComanda: "true" },
    "Coquetéis": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Coquetéis Especiais", ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", csosn: "0500", cstIcms: "060", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#d97706", exibirNaComanda: "true" },
    "Autorais": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Drinques da Casa", ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", csosn: "0500", cstIcms: "060", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#7c3aed", exibirNaComanda: "true" },
    "Combos": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Combos de Bebidas", ncm: "2208.90.00", cest: "02.024.00", cfop: "5405", csosn: "0500", cstIcms: "060", cstPis: "04", cstCofins: "04", cstIpi: "99", cor: "#4f46e5", exibirNaComanda: "true" },
    "Loja": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Vestuário e Acessórios", ncm: "6109.10.00", cest: "28.038.00", cfop: "5102", csosn: "102", cstIcms: "000", cstPis: "49", cstCofins: "49", cstIpi: "99", cor: "#f22288", exibirNaComanda: "true" },
    "Toys": { tipo: "produto", aliquota: 4.0, descricao: "Simples Nacional - Artigos Gerais", ncm: "9503.00.99", cest: "28.038.00", cfop: "5102", csosn: "102", cstIcms: "000", cstPis: "49", cstCofins: "49", cstIpi: "99", cor: "#e11d48", exibirNaComanda: "true" },
    "Serviços": { tipo: "servico", aliquota: 6.0, descricao: "Simples Nacional Anexo III - Prestação de Serviços (ISSQN)", ncm: "0000.00.00", cest: "00.000.00", cfop: "5933", csosn: "0400", cstIcms: "041", cstPis: "49", cstCofins: "49", cstIpi: "99", cor: "#9333ea", exibirNaComanda: "true" },
    "Locação": { tipo: "servico", aliquota: 6.0, descricao: "Simples Nacional Anexo III - Locação de Espaço (ISSQN)", ncm: "0000.00.00", cest: "00.000.00", cfop: "5933", csosn: "0400", cstIcms: "041", cstPis: "49", cstCofins: "49", cstIpi: "99", cor: "#333333", exibirNaComanda: "false" },
    "Barbearia": { tipo: "servico", aliquota: 6.0, descricao: "Simples Nacional Anexo III - Barbearia e Estética (ISSQN)", ncm: "0000.00.00", cest: "00.000.00", cfop: "5933", csosn: "0400", cstIcms: "041", cstPis: "49", cstCofins: "49", cstIpi: "99", cor: "#475569", exibirNaComanda: "false" },
    "Massagem": { tipo: "servico", aliquota: 6.0, descricao: "Simples Nacional Anexo III - Massoterapia (ISSQN)", ncm: "0000.00.00", cest: "00.000.00", cfop: "5933", csosn: "0400", cstIcms: "041", cstPis: "49", cstCofins: "49", cstIpi: "99", cor: "#0d9488", exibirNaComanda: "false" }
  }
};

// 4. Configuração Padrão do Mercado Pago
const defaultMercadoPagoConfig = {
  publicKey: process.env.MERCADOPAGO_PUBLIC_KEY || "",
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || "",
  clientId: process.env.MERCADOPAGO_CLIENT_ID || "",
  clientSecret: process.env.MERCADOPAGO_CLIENT_SECRET || "",
  webhookSecret: process.env.MERCADOPAGO_WEBHOOK_SECRET || "",
  splitCollectorId: "",
  splitFeePercentage: "0",
  adminFeePercentage: "5",
  splitMode: "percentage",
  splitGoalAmount: "",
  splitAccumulatedAmount: "0",
  modules: {
    site: true,
    crm: true,
    pdv: true,
    fluxos: true
  }
};

// 5. Configurações gerais da loja
const defaultStoreConfig = {
  mpPublicKey: process.env.MERCADOPAGO_PUBLIC_KEY || "",
  projectName: process.env.PROJECT_NAME || "Novo Template Duplicado",
  logoUrl: "",
  theme: "dark",
  primaryColor: "#ff4d00"
};

// 6. Páginas padrão (Guias)
const defaultGuides = [
  {
    title: "Quem Somos",
    slug: "quem-somos",
    excerpt: "Conheça mais sobre nossa história e valores.",
    content: "<h1>Quem Somos</h1><p>Esta é uma página institucional do seu novo clube ou estabelecimento. Você pode editar este conteúdo livremente no painel administrativo.</p>",
    imageUrl: "https://orabolasdigital.wixsite.com/rgbarclub/media/placeholder.jpg",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    title: "Termos de Uso",
    slug: "termos-de-uso",
    excerpt: "Termos e condições gerais de uso da plataforma.",
    content: "<h1>Termos de Uso</h1><p>Esta página descreve os termos e condições aplicáveis ao uso do nosso serviço e estabelecimento. Edite as regras de acordo com as necessidades do seu estabelecimento.</p>",
    imageUrl: "https://orabolasdigital.wixsite.com/rgbarclub/media/placeholder.jpg",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    title: "Política de Privacidade",
    slug: "politica-privacidade",
    excerpt: "Sua privacidade é importante para nós. Leia nossa política.",
    content: "<h1>Política de Privacidade</h1><p>Esta página estabelece os termos de proteção de dados pessoais para os seus clientes, em conformidade com as leis vigentes (LGPD). Por favor, customize este documento antes do lançamento.</p>",
    imageUrl: "https://orabolasdigital.wixsite.com/rgbarclub/media/placeholder.jpg",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// 7. Usuário Suporte Inicial
const adminUsername = process.env.ADMIN_USER || "suporte";
const adminPasswordRaw = process.env.ADMIN_PASSWORD || "Suporte123";
const adminPasswordHash = crypto.createHash("sha256").update(adminPasswordRaw).digest("hex");

const initialAdmin = {
  name: adminUsername.toUpperCase(),
  email: adminUsername.toLowerCase(),
  password: adminPasswordHash,
  role: "suporte",
  createdAt: new Date().toISOString()
};

async function seedClient() {
  console.log("=========================================");
  console.log(" INICIANDO SEED DE CLIENTE LIMPO (WHITE-LABEL) ");
  console.log("=========================================");
  console.log(`Firebase Project ID: ${firebaseConfig.projectId}`);
  console.log(`Database ID: ${firebaseConfig.firestoreDatabaseId || "(default)"}`);
  console.log("-----------------------------------------");

  try {
    // 1. Criar layout padrão
    console.log("[-] Salvando configurações de layout padrão...");
    await setDoc(doc(db, 'settings', 'layout_config'), defaultLayout);

    // 2. Criar módulos comerciais
    console.log("[-] Salvando módulos comerciais padrão...");
    await setDoc(doc(db, 'settings', 'commercial_modules'), defaultCommercialModules);

    // 3. Criar configurações do PDV
    console.log("[-] Salvando configurações de PDV...");
    await setDoc(doc(db, 'system_settings', 'pdv'), defaultPdvConfig);

    // 4. Criar configurações gerais da loja
    console.log("[-] Salvando configurações gerais da loja...");
    await setDoc(doc(db, 'settings', 'store_config'), defaultStoreConfig);

    // 5. Criar configurações padrão do Mercado Pago no Admin
    console.log("[-] Salvando credenciais do Mercado Pago compartilhadas...");
    await setDoc(doc(db, 'admin_config', 'mercadopago'), defaultMercadoPagoConfig);

    // 6. Criar páginas de exemplo (Guias)
    console.log("[-] Criando páginas padrão de guias...");
    for (const guide of defaultGuides) {
      await setDoc(doc(db, 'guides', guide.slug), guide);
    }

    // 7. Criar usuário administrador de suporte padrão
    console.log(`[-] Criando usuário suporte inicial: '${adminUsername}' com a senha fornecida...`);
    await setDoc(doc(db, 'admin_users', 'suporte'), initialAdmin);

    // 8. Inicializar pdv_caixa_atual como fechado
    console.log("[-] Inicializando status de caixa fechado em admin_config/pdv_caixa_atual...");
    await setDoc(doc(db, 'admin_config', 'pdv_caixa_atual'), {
      aberto: false,
      dataFechamento: new Date().toISOString(),
      funcionarioFechamento: "Inicialização do Sistema"
    });

    // 9. Inicializar visibilidade padrão das páginas
    console.log("[-] Inicializando visibilidade das páginas em system_settings/page_visibility...");
    await setDoc(doc(db, 'system_settings', 'page_visibility'), {
      home: true,
      agenda: true,
      cardapio: true,
      combos: true,
      promocoes: true,
      loja: true,
      guias: true,
      sobre: true,
      galeria: true,
      regras: true,
      politicas: true,
      barbearia: true,
      massagem: true,
      locacao: true
    });

    // 10. Inicializar 100 armários oficiais com status 'livre'
    console.log("[-] Criando 100 armários oficiais numerados (001 a 100) com status 'livre'...");
    for (let i = 1; i <= 100; i++) {
      const numStr = String(i).padStart(3, '0');
      let cat = 'Armário';
      if (i <= 10) cat = 'Fumante';
      else if (i <= 70) cat = 'Armário';
      else if (i <= 80) cat = 'Grande';
      else cat = 'Extra';

      const armId = `arm_${numStr}`;
      await setDoc(doc(db, 'pdv_armarios', armId), {
        id: armId,
        numero: numStr,
        status: "livre",
        categoria: cat,
        clienteNome: "",
        clienteId: "",
        createdAt: new Date().toISOString()
      });
    }

    console.log("=========================================");
    console.log(" SEED DE TEMPLATE LIMPO CONCLUÍDO COM SUCESSO! ");
    console.log(`Usuário Admin: ${adminUsername}`);
    console.log(`Senha Admin: ${adminPasswordRaw}`);
    console.log("=========================================");
    process.exit(0);

  } catch (err) {
    console.error("\n❌ FALHA NO SEED DE CLIENTE:");
    console.error(err);
    process.exit(1);
  }
}

seedClient();
