import { getFirestore, doc, setDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { initializeApp } from 'firebase/app';
import fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const dbId = config.firestoreDatabaseId && config.firestoreDatabaseId !== '(default)' ? config.firestoreDatabaseId : undefined;
const db = dbId ? getFirestore(app, dbId) : getFirestore(app);

async function seed() {
  // Remove legados Anderson / Marcelo se existirem
  try {
    const existing = await getDocs(collection(db, 'admin_users'));
    for (const d of existing.docs) {
      const n = String(d.data()?.name || '').toLowerCase();
      if (n.includes('anderson') || n.includes('marcelo')) {
        await deleteDoc(doc(db, 'admin_users', d.id));
        console.log('Removed legacy user:', d.id, d.data()?.name);
      }
    }
  } catch (e) {
    // ignore if empty
  }

  const users = [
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

  for (const u of users) {
    await setDoc(doc(db, 'admin_users', u.id), u);
    console.log('Seeded:', u.name);
  }
}

seed()
  .then(() => {
    console.log('Done');
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
