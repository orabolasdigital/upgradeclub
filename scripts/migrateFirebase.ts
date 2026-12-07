 // Hack removed
import { initializeApp as initFirebase } from 'firebase/app';
import { getFirestore, collection, getDocs, setDoc, doc } from 'firebase/firestore';

const oldConfig = {
  projectId: "gen-lang-client-0089905952",
  appId: "1:458369863669:web:08a366eab59b2cc7dcdabc",
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "gen-lang-client-0089905952.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6",
  storageBucket: "gen-lang-client-0089905952.firebasestorage.app",
  messagingSenderId: "458369863669",
};

const newConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};

const oldApp = initFirebase(oldConfig, 'old');
const newApp = initFirebase(newConfig, 'new');

const oldDb = getFirestore(oldApp, oldConfig.firestoreDatabaseId);
const newDb = getFirestore(newApp, "rgbarclub");

const collectionsToMigrate = [
  'events',
  'guides',
  'menuItems',
  'accessories',
  'rules',
  'leads',
  'compras',
  'termos',
  'tax_categories',
  'admin_users',
  'media',
  'drive_files',
  'crm_contatos',
  'products',
  'settings',
  'system_settings',
  'site-content',
  'crm_config',
  'orders_store',
  'store_products', // Just in case
];

async function migrate() {
  console.log('Starting migration...');
  let totalDocs = 0;

  for (const collName of collectionsToMigrate) {
    try {
      console.log(`Migrating collection: ${collName}`);
      const oldSnap = await getDocs(collection(oldDb, collName));
      if (oldSnap.empty) {
        console.log(`  - No documents found in ${collName}`);
        continue;
      }
      
      console.log(`  - Found ${oldSnap.size} documents in ${collName}`);
      
      for (const d of oldSnap.docs) {
        const data = d.data();
        await setDoc(doc(newDb, collName, d.id), data);
        totalDocs++;
      }
      console.log(`  - Migrated ${collName} successfully!`);
    } catch (err: any) {
      console.error(`  - Failed to migrate ${collName}:`, err.message);
    }
  }

  console.log(`\nMigration completed! Total documents migrated: ${totalDocs}`);
  process.exit(0);
}

migrate();
