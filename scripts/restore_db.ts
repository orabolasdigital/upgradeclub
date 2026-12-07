import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, writeBatch } from 'firebase/firestore';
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

async function restore() {
  if (!fs.existsSync('backup_crm_contatos.json')) {
      console.log("ERRO: Arquivo backup_crm_contatos.json não encontrado.");
      process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync('backup_crm_contatos.json', 'utf8'));
  console.log(`Iniciando restauração de ${data.length} contatos...`);
  
  let batch = writeBatch(db);
  let count = 0;
  let resCount = 0;
  
  for (const item of data) {
      const id = item.id;
      delete item.id; // O ID não vai no corpo do doc
      
      const docRef = doc(db, 'crm_contatos', id);
      batch.set(docRef, item);
      
      count++;
      resCount++;
      
      if (count >= 200 || resCount === data.length) {
          await batch.commit();
          console.log(`Progresso: ${resCount}/${data.length} registros restaurados...`);
          batch = writeBatch(db);
          count = 0;
      }
  }
  console.log(`Restauração finalizada com sucesso! Todos os ${resCount} registros foram recuperados.`);
  process.exit(0);
}

restore().catch(console.error);
