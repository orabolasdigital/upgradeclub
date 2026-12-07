/**
 * Inicializa o novo banco Firestore (upgradeclub-cloud) sem puxar dados do banco anterior:
 * 1. Cria todas as coleções com os mesmos nomes do projeto (estrutura limpa para integridade).
 * 2. Copia EXCLUSIVAMENTE o cadastro do cliente Cristiano Garcia (crm_contatos) do banco anterior.
 * 3. Configura admin_users com SUPORTE, Rodrigo (substituindo Anderson), Barman (substituindo Marcelo) e Freela.
 *
 * Uso: npx tsx scripts/init_upgradeclub_db.ts
 * Obs: Requer que as regras do Firestore em upgradeclub-cloud permitam escrita (ou credenciais Admin SDK no .env).
 */
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDocs, query, where, deleteDoc } from 'firebase/firestore';
import fs from 'fs';

const ALL_COLLECTIONS = [
  'admins',
  'admin_users',
  'admin_config',
  'admin_notifications',
  'acumulados_mensais',
  'agenda',
  'accessories',
  'automation_logs',
  'bar_items',
  'caixas_fechados',
  'comandas',
  'communities',
  'compras',
  'contas_pagar',
  'contas_receber',
  'crm_config',
  'crm_contatos',
  'custos',
  'drive_files',
  'email_flows',
  'events',
  'event_interativos',
  'gallery',
  'guides',
  'guides_comments',
  'interativos',
  'layout_presets',
  'leads',
  'loja',
  'media',
  'menuItems',
  'orders',
  'orders_store',
  'page_views',
  'pdv_armarios',
  'pdv_logs',
  'pdv_produtos',
  'products',
  'promocoes',
  'rentals',
  'rules',
  'settings',
  'site-content',
  'system_settings',
  'tax_categories',
  'toys_items',
  'users',
  'vinculacoes'
];

async function fetchCristianoFromOldDb(): Promise<{ id: string; data: Record<string, any> } | null> {
  try {
    const oldApp = initializeApp({
      apiKey: process.env.FIREBASE_API_KEY || '',
      authDomain: 'rgbarclub.firebaseapp.com',
      projectId: 'rgbarclub',
      storageBucket: 'rgbarclub.firebasestorage.app',
      messagingSenderId: '714023951034',
      appId: '1:714023951034:web:90fd7f32d3fc148f0dc083'
    }, 'source-rgbarclub');

    const oldDb = getFirestore(oldApp, 'rgbarclub');
    const q = query(collection(oldDb, 'crm_contatos'), where('email', '==', 'ocristianogarcia@gmail.com'));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const first = snap.docs[0];
      return { id: first.id, data: first.data() };
    }
  } catch (err: any) {
    console.warn('Não foi possível consultar banco anterior ao vivo, usando fallback do cadastro Cristiano Garcia:', err?.message);
  }
  return {
    id: '8w3smk50hvm',
    data: {
      nome: 'Cristiano',
      sobrenome: 'Garcia',
      email: 'ocristianogarcia@gmail.com',
      whatsapp: '11980295452',
      cpf: '23017607828',
      documento: '23017607828',
      classificacao: 'PARCEIRO',
      status: 'ATIVO',
      isParceiro: true,
      isVip: true,
      hasVip: true,
      vipVitalicio: true,
      tipoVip: 'vitalicio',
      pontos: 0,
      saldoPontos: 0,
      points: 0,
      valorTotalGasto: 0,
      valorTotalConsumo: 0,
      tags: ['PARCEIRO', 'VIP VITALÍCIO', 'VIP', 'ATIVO', 'MEMBRO'],
      canais: ['Site / Painel'],
      vouchers: [],
      historico: [],
      dataCadastro: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  };
}

async function run() {
  const newConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
  console.log(`Conectando ao novo projeto Firebase: ${newConfig.projectId} (db: ${newConfig.firestoreDatabaseId || '(default)'})`);

  const newApp = initializeApp(newConfig, 'target-upgradeclub');
  const dbId = newConfig.firestoreDatabaseId && newConfig.firestoreDatabaseId !== '(default)'
    ? newConfig.firestoreDatabaseId
    : undefined;
  const newDb = dbId ? getFirestore(newApp, dbId) : getFirestore(newApp);

  // 1. Garantir todas as coleções com os mesmos nomes (sem puxar registros do banco anterior)
  for (const colName of ALL_COLLECTIONS) {
    if (colName === 'admin_users' || colName === 'crm_contatos') continue;
    await setDoc(doc(newDb, colName, '_schema_init'), {
      _initialized: true,
      collection: colName,
      createdAt: new Date().toISOString()
    }, { merge: true });
    console.log(`[OK] Coleção inicializada: ${colName}`);
  }

  // 2. Migrar EXCLUSIVAMENTE o cliente Cristiano Garcia para crm_contatos
  const cristiano = await fetchCristianoFromOldDb();
  if (cristiano) {
    await setDoc(doc(newDb, 'crm_contatos', cristiano.id), cristiano.data, { merge: true });
    console.log(`[OK] Cliente Cristiano Garcia migrado para crm_contatos/${cristiano.id}`);
  }

  // 3. Configurar usuários do painel de controle (SUPORTE, Rodrigo, Barman, Freela)
  try {
    const existingUsers = await getDocs(collection(newDb, 'admin_users'));
    for (const d of existingUsers.docs) {
      const n = String(d.data()?.name || '').toLowerCase();
      if (n.includes('anderson') || n.includes('marcelo')) {
        await deleteDoc(doc(newDb, 'admin_users', d.id));
        console.log(`[OK] Removido acesso legado: ${d.data()?.name}`);
      }
    }
  } catch {
    // coleção vazia
  }

  const adminUsers = [
    {
      id: 'suporte',
      name: 'SUPORTE',
      email: 'orabolasdigital',
      password: '63adb1da46afbcbaa2ca380e7fdd116644d94a42f20b8b56d9436a5aac18d080',
      role: 'admin',
      accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas', 'crm', 'pdv', 'fluxos', 'site'],
      createdAt: new Date().toISOString()
    },
    {
      id: 'rodrigo',
      name: 'Rodrigo',
      email: 'Rodrigo',
      password: 'c9fd92c735c7609969a0ab48b6dc2fda85a06e135196571c06708222baf5a2e7',
      role: 'custom',
      accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas', 'fluxos'],
      createdAt: new Date().toISOString()
    },
    {
      id: 'barman',
      name: 'Barman',
      email: 'Barman',
      password: 'd7fa96b0923a796d06f7c732d3cc3a8b6579b9e4c921748fd3d93ded5e673aff',
      role: 'custom',
      accessLevels: ['operacoes'],
      createdAt: new Date().toISOString()
    },
    {
      id: 'freela',
      name: 'Freela',
      email: 'Freela',
      password: '4667cf662263d2f492de87781643ea9c2c0e2ca0775cd5abdf2b1d62d785c514',
      role: 'custom',
      accessLevels: ['operacoes'],
      createdAt: new Date().toISOString()
    }
  ];

  for (const u of adminUsers) {
    await setDoc(doc(newDb, 'admin_users', u.id), u);
    console.log(`[OK] Usuário do painel criado/atualizado: ${u.name}`);
  }

  console.log('\nInicialização concluída com sucesso em upgradeclub-cloud!');
  process.exit(0);
}

run().catch((err) => {
  console.error('\nERRO ao inicializar upgradeclub-cloud:', err?.code || '', err?.message || err);
  if (err?.code === 'permission-denied') {
    console.error('\nAs regras do Firestore em upgradeclub-cloud estão bloqueando leitura/escrita (allow read, write: if false;).');
    console.error('Publique as regras do projeto no Console do Firebase (Firestore Database > Regras) ou configure FIREBASE_PRIVATE_KEY no .env e execute novamente.');
  }
  process.exit(1);
});
