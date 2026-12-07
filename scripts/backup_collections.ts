import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import * as fs from 'fs';
import * as path from 'path';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};

const collectionsToBackup = [
  'crm_contatos',
  'pedidos',
  'tickets',
  'comandas',
  'caixas',
  'fechamentos',
  'caixas_fechados',
  'pdv',
  'pdv_produtos',
  'menuItems',
  'accessories',
  'vouchers',
  'promotion_history',
  'automation_logs',
  'message_logs',
  'relatorios',
  'entradas',
  'reservas',
  'estoque',
  'compras',
  'orders_store',
  'leads',
  'page_views',
  'guides_comments',
  'promocoes',
  'events'
];

async function runBackup() {
  console.log("Starting full database backup...");
  const app = initializeApp(firebaseConfig, 'backuper');
  const db = getFirestore(app, "rgbarclub");

  const backupData: Record<string, any[]> = {};
  let totalDocsCount = 0;

  for (const collName of collectionsToBackup) {
    try {
      console.log(`Backing up collection: ${collName}...`);
      const snap = await getDocs(collection(db, collName));
      const list: any[] = [];
      snap.forEach(doc => {
        list.push({
          _id: doc.id,
          ...doc.data()
        });
      });
      backupData[collName] = list;
      totalDocsCount += list.length;
      console.log(`  - Backed up ${list.length} documents from '${collName}'`);
    } catch (err: any) {
      console.error(`  - Error backing up '${collName}':`, err.message);
      backupData[collName] = [{ _error: err.message }];
    }
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFilename = `backup_production_${timestamp}.json`;
  const backupPath = path.resolve('.', backupFilename);

  fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));

  console.log(`\n========================================`);
  console.log(`BACKUP COMPLETED SUCCESSFULLY!`);
  console.log(`File saved to: ${backupPath}`);
  console.log(`Total collections backed up: ${collectionsToBackup.length}`);
  console.log(`Total documents saved: ${totalDocsCount}`);
  console.log(`File size: ${(fs.statSync(backupPath).size / 1024 / 1024).toFixed(2)} MB`);
  console.log(`========================================\n`);

  process.exit(0);
}

runBackup();
