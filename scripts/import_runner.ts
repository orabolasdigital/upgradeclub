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
  }
  return Timestamp.now();
}

async function run() {
    const mode = process.argv[2]; // whatsapp | voucher | ingressos | pdv
    const execute = process.argv[3] === 'execute'; // se 'execute' é dry_run = false

    console.log(`Iniciando processamento: ${mode} (Dry Run: ${!execute})`);

    // Fetch existing docs
    const existingSnap = await getDocs(collection(db, 'crm_contatos'));
    const existingDocs = existingSnap.docs.map(d => ({id: d.id, ...d.data()}));
    
    // Helper para achar contato existente
    // Regra: 1. WhatsApp, 2. CPF, 3. E-mail
    const findExisting = (wpp: string, cpf: string, email: string) => {
        let match = existingDocs.find((d:any) => d.whatsapp && d.whatsapp === wpp);
        if (!match && cpf) match = existingDocs.find((d:any) => d.documento && d.documento === cpf);
        if (!match && email) match = existingDocs.find((d:any) => d.email && d.email.toLowerCase() === email.toLowerCase());
        return match;
    };

    let readCount = 0;
    let newCount = 0;
    let updatedCount = 0;
    let mergedCount = 0;
    let discardedCount = 0;
    let detectedTags = new Set<string>();

    const toWrite = new Map<string, any>(); // Map for updates/inserts

    if (mode === 'whatsapp') {
        if (!fs.existsSync('whatsapp.csv')) {
            console.log('Arquivo whatsapp.csv não encontrado.');
            return;
        }
        
        const lines = fs.readFileSync('whatsapp.csv', 'utf8').split(/\r?\n/);
        console.log(`Validação: arquivo whatsapp.csv lido com ${lines.length} linhas.`);
        
        // Deduplicate in memory first based on most recent
        const inMemory = new Map<string, any>();
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (!line.trim() || line.startsWith('CADASTRO')) continue;
            readCount++;
            
            const cols = line.split('\t');
            const colsCsv = line.split(',');
            const finalCols = cols.length > colsCsv.length ? cols : colsCsv;
            
            if (finalCols.length < 5) {
                discardedCount++;
                continue;
            }
            
            const wpp = sanitizeNumber(finalCols[3]);
            if (!wpp) {
                discardedCount++;
                continue;
            }

            const parsedDate = parseDate(finalCols[0]);

            // Deduplicate by wpp keeping the most recent
            if (inMemory.has(wpp)) {
                const existingRec = inMemory.get(wpp);
                if (parsedDate.toMillis() > existingRec.createdAt.toMillis()) {
                    // Substitui pq eh mais recente
                } else {
                    discardedCount++;
                    continue; // Skip se o atual é mais antigo
                }
            }
            
            inMemory.set(wpp, {
                createdAt: parsedDate,
                nome: finalCols[1],
                sobrenome: finalCols[2],
                whatsapp: wpp,
                email: finalCols[4] || '',
                assuntoWhatsApp: finalCols[5] || '',
                classificacao: finalCols[6] || ''
            });
        }

        console.log(`Lidos válidos após deduplicação própria do arquivo: ${inMemory.size}`);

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
                detectedTags.add('ZAP');
                
                if (!updatedDoc.canais.includes('WhatsApp')) {
                    updatedDoc.canais.push('WhatsApp');
                    changed = true;
                }

                // Preserve other fields but add what we have if missing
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
                    updatedCount++; // We consider this an update/enrichment
                    mergedCount++;
                    toWrite.set(match.id, updatedDoc);
                } else {
                    // Nothing to update
                    mergedCount++; // Already merged and updated recently
                }
            } else {
                newCount++;
                detectedTags.add('ZAP');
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

    console.log(`\n=== RELATÓRIO: ${mode.toUpperCase()} ===`);
    console.log(`Registros Total Lidos (incluindo deduplicação do CSV): ${readCount}`);
    console.log(`Registros Descartados (por duplicação ou falta de dados): ${discardedCount}`);
    console.log(`Registros Novos (Serão criados): ${newCount}`);
    console.log(`Registros Atualizados/Mesclados (Já existiam, e serão alterados): ${updatedCount}`);
    console.log(`Registros Encontrados na base (Merge total - inclui sem alteração): ${mergedCount}`);
    console.log(`Tags detectadas para aplicação: ${Array.from(detectedTags).join(', ')}`);

    if (execute) {
        console.log(`Executando gravação no Firestore em lotes...`);
        let batch = writeBatch(db);
        let count = 0;
        let totalSalvos = 0;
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
                totalSalvos += count;
                console.log(`Lote gravado: ${totalSalvos} registros`);
                batch = writeBatch(db);
                count = 0;
            }
        }
        if (count > 0) {
            await batch.commit();
            totalSalvos += count;
            console.log(`Lote final gravado: ${totalSalvos} registros`);
        }
        console.log(`Operação completa. Gravados ${totalSalvos} registros.`);
    } else {
        console.log(`\nDRY RUN CONCLUÍDO. Nenhuma alteração foi salva no banco de dados.`);
        console.log(`Utilize o modo 'execute' para gravar.`);
    }

    process.exit(0);
}
run().catch(console.error);
