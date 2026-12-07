import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import * as fs from 'fs';

const firebaseFileContent = fs.readFileSync('./src/lib/firebase.ts', 'utf8');
const apiKeyMatch = firebaseFileContent.match(/apiKey:\s*"([^"]+)"/);
const projectIdMatch = firebaseFileContent.match(/projectId:\s*"([^"]+)"/);
const databaseIdMatch = firebaseFileContent.match(/getFirestore\(app,\s*"([^"]+)"\)/);

const app = initializeApp({
  apiKey: apiKeyMatch ? apiKeyMatch[1] : "",
  projectId: projectIdMatch ? projectIdMatch[1] : "",
});
const databaseId = databaseIdMatch ? databaseIdMatch[1] : undefined;
const db = getFirestore(app, databaseId);

async function backup() {
  console.log("Iniciando backup da coleção crm_contatos...");
  const colRef = collection(db, 'crm_contatos');
  const snap = await getDocs(colRef);
  const docs = snap.docs.map(d => ({id: d.id, ...d.data()}));
  
  fs.writeFileSync('backup_crm_contatos.json', JSON.stringify(docs, null, 2));
  console.log(`Backup concluído! Total: ${docs.length} registros exportados.`);
  process.exit(0);
}

backup().catch(console.error);
