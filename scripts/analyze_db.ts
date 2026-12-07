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

async function analyze() {
  const snap = await getDocs(collection(db, 'crm_contatos'));
  const docs = snap.docs.map(d => ({id: d.id, ...d.data()}));

  let total = docs.length;
  let testImportCount = 0;
  let fromPlanilha = 0;
  
  let tagsCount: Record<string, number> = {};
  let historicoIngressosCount = 0;
  let voucherAtivoCount = 0;
  let pdvCount = 0;

  docs.forEach((d: any) => {
    // Check imported
    if (d.sourceFile || d.source === 'crm_contatos' || (d.historico && d.historico.some((h:any) => h.canal === 'Planilha'))) {
        testImportCount++;
    }

    if (d.tags && Array.isArray(d.tags)) {
       d.tags.forEach((t: string) => {
           tagsCount[t] = (tagsCount[t] || 0) + 1;
       });
    }

    if (d.historico && Array.isArray(d.historico)) {
       if (d.historico.some((h: any) => h.canal === 'Ingressos' || (h.description && h.description.includes('evento:')))) {
           historicoIngressosCount++;
       }
    }

    if (d.voucherStatus === 'Ativo') {
       voucherAtivoCount++;
    }

    if ((d.tags && d.tags.includes('PDV')) || (d.canais && d.canais.includes('PDV')) || d.classificacao === 'PDV') {
       pdvCount++;
    }
  });

  console.log("=== RELATORIO DE BANCO DE DADOS ===");
  console.log("Total de registros:", total);
  console.log("Registros vindos de importação/testes:", testImportCount);
  console.log("Registros com Histórico de Ingressos:", historicoIngressosCount);
  console.log("Registros com Voucher Ativo:", voucherAtivoCount);
  console.log("Registros relacionados ao PDV:", pdvCount);
  console.log("Tags na base:", tagsCount);
  process.exit(0);
}

analyze().catch(console.error);
