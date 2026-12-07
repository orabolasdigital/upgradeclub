import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, Timestamp, writeBatch, doc } from 'firebase/firestore';
import * as fs from 'fs';

// Initialize Firebase
const firebaseFileContent = fs.readFileSync('./src/lib/firebase.ts', 'utf8');
const apiKeyMatch = firebaseFileContent.match(/apiKey:\s*"([^"]+)"/);
const projectIdMatch = firebaseFileContent.match(/projectId:\s*"([^"]+)"/);
const databaseIdMatch = firebaseFileContent.match(/getFirestore\(app,\s*"([^"]+)"\)/);

const app = initializeApp({
  apiKey: apiKeyMatch ? apiKeyMatch[1] : "",
  projectId: projectIdMatch ? projectIdMatch[1] : "",
});
const databaseId = databaseIdMatch && databaseIdMatch[1] ? databaseIdMatch[1] : undefined;
const db = getFirestore(app, databaseId);

function sanitizeNumber(num: string) {
  if (!num) return '';
  return num.replace(/\D/g, '');
}

function parseDate(dateStr: string) {
  if (!dateStr) return Timestamp.now();
  if (dateStr.includes('/')) {
    const parts = dateStr.split('/');
    if (parts.length >= 3) {
      let yearStr = parts[2].split(' ')[0];
      if (yearStr.length === 4) {
          const d = new Date(parseInt(yearStr), parseInt(parts[1]) - 1, parseInt(parts[0]), 12, 0, 0);
          if (!isNaN(d.getTime())) return Timestamp.fromDate(d);
      }
    }
  } else if (dateStr.includes('-')) {
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length >= 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]), 12, 0, 0);
        if (!isNaN(d.getTime())) return Timestamp.fromDate(d);
    }
  }
  return Timestamp.now();
}

async function run() {
    const filePath = process.argv[2];
    const mode = process.argv[3] || 'whatsapp'; // whatsapp | voucher | ingressos | pdv

    if (!filePath || !fs.existsSync(filePath)) {
        console.error(`Arquivo ${filePath} não encontrado.`);
        process.exit(1);
    }

    console.log(`Iniciando importação definitiva: ${filePath} (Modo: ${mode})`);

    // Fetch existing docs
    const existingSnap = await getDocs(collection(db, 'crm_contatos'));
    const existingDocs = existingSnap.docs.map(d => ({id: d.id, ...d.data()}));
    
    // Helper para achar contato existente
    const findExisting = (wpp: string, cpf: string, email: string) => {
        let match = existingDocs.find((d:any) => d.whatsapp && d.whatsapp === wpp);
        if (!match && cpf) match = existingDocs.find((d:any) => d.documento && d.documento === cpf);
        if (!match && email) match = existingDocs.find((d:any) => d.email && d.email.toLowerCase() === email.toLowerCase());
        return match;
    };

    let newCount = 0;
    let updatedCount = 0;
    let ignoredCount = 0;

    const toWrite = new Map<string, any>(); 
    
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split(/\r?\n/);
    
    const inMemory = new Map<string, any>();
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim() || line.startsWith('CADASTRO') || line.startsWith('Data') || line.startsWith('Nome')) continue;
        
        const cols = line.split('\t');
        const colsCsv = line.split(',');
        const finalCols = cols.length > colsCsv.length ? cols : colsCsv;
        
        if (mode === 'whatsapp') {
            if (finalCols.length < 5) continue;
            
            let dataStr = finalCols[0] || '';
            let nomeStr = finalCols[1] || '';
            let sobreNomeStr = finalCols[2] || '';
            let foneStr = finalCols[3] || '';
            let emailStr = finalCols[4] || '';
            let assuntoStr = finalCols[5] || '';
            let classStr = finalCols[6] || '';
            
            const wpp = sanitizeNumber(foneStr);
            if (!wpp) continue;

            const parsedDate = parseDate(dataStr);

            if (inMemory.has(wpp)) {
                const existingRec = inMemory.get(wpp);
                if (parsedDate.toMillis() > existingRec.createdAt.toMillis()) {
                    // Substitui (mais recente)
                } else {
                    continue; 
                }
            }
            
            inMemory.set(wpp, {
                createdAt: parsedDate,
                nome: nomeStr,
                sobrenome: sobreNomeStr,
                whatsapp: wpp,
                email: emailStr,
                assuntoWhatsApp: assuntoStr,
                classificacao: classStr
            });
        }
    }

    if (mode === 'whatsapp') {
        for (const [wpp, rec] of inMemory.entries()) {
            const match = findExisting(rec.whatsapp, '', rec.email);
            
            if (match) {
                let changed = false;
                let updatedDoc = { ...match };

                if (!updatedDoc.tags) updatedDoc.tags = [];
                if (!updatedDoc.canais) updatedDoc.canais = [];

                if (!updatedDoc.tags.includes('ZAP')) {
                    updatedDoc.tags.push('ZAP');
                    changed = true;
                }
                
                if (!updatedDoc.canais.includes('WhatsApp')) {
                    updatedDoc.canais.push('WhatsApp');
                    changed = true;
                }

                if (!updatedDoc.assuntoWhatsApp && rec.assuntoWhatsApp) {
                    updatedDoc.assuntoWhatsApp = rec.assuntoWhatsApp;
                    changed = true;
                }
                if (!updatedDoc.classificacao && rec.classificacao) {
                    updatedDoc.classificacao = rec.classificacao;
                    changed = true;
                }
                if (!updatedDoc.email && rec.email) {
                    updatedDoc.email = rec.email;
                    changed = true;
                }
                if (!updatedDoc.nome && rec.nome) {
                    updatedDoc.nome = rec.nome;
                    changed = true;
                }
                if (!updatedDoc.sobrenome && rec.sobrenome) {
                    updatedDoc.sobrenome = rec.sobrenome;
                    changed = true;
                }

                if (changed) {
                    updatedCount++;
                    toWrite.set(match.id, updatedDoc);
                } else {
                    ignoredCount++;
                }
            } else {
                newCount++;
                const newDoc = {
                    createdAt: rec.createdAt,
                    nome: rec.nome,
                    sobrenome: rec.sobrenome,
                    whatsapp: rec.whatsapp,
                    email: rec.email,
                    assuntoWhatsApp: rec.assuntoWhatsApp,
                    classificacao: rec.classificacao,
                    tags: ['ZAP'],
                    canais: ['WhatsApp'],
                    status: 'Ativo',
                    historico: [],
                    valorTotalGasto: 0
                };
                toWrite.set(`new_${wpp}`, newDoc);
            }
        }
    }

    console.log(`=== RESUMO DA IMPORTAÇÃO (${filePath}) ===`);
    console.log(`Registros criados: ${newCount}`);
    console.log(`Registros atualizados: ${updatedCount}`);
    console.log(`Registros ignorados (sem alterações/duplicados): ${ignoredCount}`);

    let batch = writeBatch(db);
    let count = 0;
    for (const [key, value] of toWrite.entries()) {
        let ref;
        if (key.startsWith('new_')) {
            ref = doc(collection(db, 'crm_contatos'));
        } else {
            ref = doc(db, 'crm_contatos', key);
        }
        batch.set(ref, value, { merge: true });
        count++;
        if (count === 250) {
            await batch.commit();
            batch = writeBatch(db);
            count = 0;
        }
    }
    if (count > 0) {
        await batch.commit();
    }
    console.log(`Processamento concluído com sucesso.`);

    process.exit(0);
}
run().catch(console.error);
