import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';

async function check() {
  if (!getApps().length) {
    const credsPath = '/app/firebase-admin-creds.json';
    if (fs.existsSync(credsPath)) {
        initializeApp({ credential: cert(require(credsPath)) });
    } else {
        initializeApp({ projectId: "gen-lang-client-0089905952" });
    }
  }
  const db = getFirestore(undefined, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");
  
  const snapComandas = await db.collection("comandas").limit(5).get();
  console.log("Comandas dates:");
  snapComandas.forEach(doc => {
    const data = doc.data();
    console.log(doc.id, "dataPagamento:", data.dataPagamento, "dataFechamento:", data.dataFechamento, "dataHora:", data.dataHora, "createdAt:", data.createdAt);
  });
  
  const snapCompras = await db.collection("compras").limit(5).get();
  console.log("Compras dates:");
  snapCompras.forEach(doc => {
    const data = doc.data();
    console.log(doc.id, "dataHora:", data.dataHora, "createdAt:", data.createdAt);
  });
}
check().catch(console.error);
