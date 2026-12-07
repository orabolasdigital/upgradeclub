import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

async function count() {
  try {
    const config = JSON.parse(fs.readFileSync('firebase-applet-config.json', 'utf8'));
    const app = initializeApp(config);
    const db = getFirestore(app); // Defaults to (default)
    console.log("Fetching from (default) database...");
    const snap = await getDocs(collection(db, 'crm_contatos'));
    console.log("SUCCESS on (default) database!");
    console.log("Total unique contacts currently in (default) crm_contatos:", snap.size);
    process.exit(0);
  } catch (e: any) {
    console.error("FAILED on (default) database:", e.message);
    process.exit(1);
  }
}
count();
