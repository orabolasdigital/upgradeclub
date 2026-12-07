import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const config = JSON.parse(fs.readFileSync('firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app);

async function check() {
  const q = await getDocs(collection(db, 'guides'));
  console.log('Total guides:', q.docs.length);
  process.exit(0);
}

check().catch(console.error);
