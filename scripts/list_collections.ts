import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';

dotenv.config();

const serviceAccountStr = process.env.FIREBASE_PRIVATE_KEY || '{}';
let serviceAccount;
try {
  serviceAccount = JSON.parse(serviceAccountStr);
} catch (e) {
  console.log("Error parsing service account", e);
}

if (serviceAccount && serviceAccount.project_id) {
  initializeApp({
    credential: cert(serviceAccount)
  });

  const db = getFirestore();

  async function run() {
    const collections = await db.listCollections();
    console.log("Collections:", collections.map(c => c.id));
  }
  run();
} else {
  console.log("No valid service account found in env");
}
