import * as fs from 'fs';
import * as path from 'path';

// Parse raw text records from spreadsheet parts
interface ParsedRow {
  cadastroRaw: string;
  cadastroDate: Date;
  nome: string;
  sobrenome: string;
  whatsapp: string;
  email: string;
  assunto: string;
  classificacao: string;
}

// Custom normalization helper for identification
const normalizeStr = (str: string | undefined): string => {
  if (!str) return '';
  return str.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
};

const cleanPhoneNum = (str: string | undefined): string => {
  if (!str) return '';
  return str.replace(/\D/g, '');
};

const cleanEmailAddress = (str: string | undefined): string => {
  if (!str) return '';
  return str.toLowerCase().trim();
};

function parseCadastroDate(dateStr: string): Date {
  const clean = dateStr.trim();
  if (!clean) return new Date(0);
  if (clean.includes('T')) {
    const d = new Date(clean);
    if (!isNaN(d.getTime())) return d;
  }
  const parts = clean.split('/');
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d;
  }
  const d = new Date(clean);
  if (!isNaN(d.getTime())) return d;
  return new Date(0);
}

// Read and parse all parts
function readParts(): ParsedRow[] {
  const rows: ParsedRow[] = [];
  const files = ['/contacts_part1.txt', '/contacts_part2.txt', '/contacts_part3.txt'];

  for (const filename of files) {
    const filePath = path.join(process.cwd(), filename);
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found: ${filePath}`);
      continue;
    }
    
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');
    
    for (const line of lines) {
      if (!line.trim()) continue;
      
      const cols = line.split('\t').map(c => c.trim());
      
      // Ignore header line if any
      if (cols[0] === 'CADASTRO' || cols[1] === 'NOME' || cols[3] === 'WHATSAPP') {
        continue;
      }
      
      const cadastroRaw = cols[0] || '';
      const nome = cols[1] || '';
      const sobrenome = cols[2] || '';
      const whatsapp = cols[3] || '';
      const email = cols[4] || '';
      const assunto = cols[5] || '';
      const classificacaoRaw = cols[6] || '';
      
      const cadastroDate = parseCadastroDate(cadastroRaw);
      
      rows.push({
        cadastroRaw,
        cadastroDate,
        nome,
        sobrenome,
        whatsapp,
        email,
        assunto,
        classificacao: classificacaoRaw
      });
    }
  }
  return rows;
}

// Deduplicate and group rows in memory
interface ContactGroup {
  id: number;
  rows: ParsedRow[];
}

function groupParsedRows(rows: ParsedRow[]): ContactGroup[] {
  const groups: ContactGroup[] = [];
  let groupIdCounter = 1;
  
  for (const row of rows) {
    const rWp = cleanPhoneNum(row.whatsapp);
    const rEmail = cleanEmailAddress(row.email);
    const rNome = normalizeStr(row.nome);
    const rSobrenome = normalizeStr(row.sobrenome);
    
    let matchedGroup: ContactGroup | null = null;
    
    for (const g of groups) {
      // Check if any row in group matches the current row
      const isMatch = g.rows.some(existing => {
        const eWp = cleanPhoneNum(existing.whatsapp);
        const eEmail = cleanEmailAddress(existing.email);
        const eNome = normalizeStr(existing.nome);
        const eSobrenome = normalizeStr(existing.sobrenome);
        
        // 1. WhatsApp Match
        if (rWp && eWp && rWp === eWp) return true;
        // 2. Email Match
        if (rEmail && eEmail && rEmail === eEmail) return true;
        // 3. Name + Surname Match
        if (rNome && rSobrenome && eNome && eSobrenome && rNome === eNome && rSobrenome === eSobrenome) return true;
        
        return false;
      });
      
      if (isMatch) {
        matchedGroup = g;
        break;
      }
    }
    
    if (matchedGroup) {
      matchedGroup.rows.push(row);
    } else {
      groups.push({
        id: groupIdCounter++,
        rows: [row]
      });
    }
  }
  
  return groups;
}

// Convert a deduplicated group into a singular merged CRM contact object
function mergeGroup(g: ContactGroup): any {
  // Sort rows in ascending order of cadastroDate, so the last is the latest (most recent)
  const sorted = [...g.rows].sort((a, b) => a.cadastroDate.getTime() - b.cadastroDate.getTime());
  const newest = sorted[sorted.length - 1];
  
  // Find consolidated values, prioritizing newest
  // Backfill empty values from older rows if needed
  let nome = newest.nome;
  let sobrenome = newest.sobrenome;
  let whatsapp = newest.whatsapp;
  let email = newest.email;
  let assuntoWhatsApp = newest.assunto;
  
  for (let i = sorted.length - 2; i >= 0; i--) {
    const prev = sorted[i];
    if (!nome && prev.nome) nome = prev.nome;
    if (!sobrenome && prev.sobrenome) sobrenome = prev.sobrenome;
    if (!whatsapp && prev.whatsapp) whatsapp = prev.whatsapp;
    if (!email && prev.email) email = prev.email;
    if (!assuntoWhatsApp && prev.assunto) assuntoWhatsApp = prev.assunto;
  }
  
  // Map classifications into tags & logs
  const tagsSet = new Set<string>(['ATIVO', 'ZAP']);
  
  // Collect all subjects & classifications from all rows in the group
  const historico: any[] = [];
  
  for (const row of sorted) {
    const rawClass = row.classificacao.toLowerCase();
    
    // Check if empty classification
    if (!rawClass || rawClass.trim() === '') {
      tagsSet.add('BACKUP');
    } else if (rawClass.includes('membro') || rawClass.includes('member')) {
      tagsSet.add('MEMBRO');
    } else if (rawClass.includes('novo') || rawClass.includes('cliente')) {
      tagsSet.add('CLIENTE NOVO');
      tagsSet.add('NOVO');
    } else {
      tagsSet.add(row.classificacao.toUpperCase().trim());
    }
    
    // Add row to history
    const dateStr = row.cadastroDate.getTime() > 0 ? row.cadastroDate.toISOString() : new Date().toISOString();
    let desc = `Entrou em contato via WhatsApp.`;
    if (row.assunto) desc += ` Assunto: ${row.assunto}.`;
    if (row.classificacao) desc += ` Classificação: ${row.classificacao}.`;
    
    historico.unshift({
      date: dateStr,
      description: desc,
      canal: 'WhatsApp'
    });
  }
  
  // Deduplicate and sanitize tags
  const tags = Array.from(tagsSet).filter(Boolean);
  
  // Generate voucher
  const isNovo = tags.includes('CLIENTE NOVO') || tags.includes('NOVO');
  
  // Generates a random alphanumeric 6-digit code for the voucher
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let randomCode = '';
  for (let i = 0; i < 6; i++) {
    randomCode += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  const codigoVoucher = `RG-${randomCode}`;
  
  // Validade for the voucher is 30/12/2026? Let's use 31/12/2026 as an expiration for these, or 3 months from now.
  const validadeVoucher = '31/12/2026';
  
  return {
    nome: nome || 'Contato',
    sobrenome: sobrenome || '',
    whatsapp: cleanPhoneNum(whatsapp),
    email: cleanEmailAddress(email),
    documento: '',
    tags,
    canais: ['WhatsApp'],
    valorTotalGasto: 0,
    historico,
    status: 'Ativo',
    assuntoWhatsApp: assuntoWhatsApp || '',
    codigoVoucher,
    validadeVoucher,
    voucherStatus: 'Disponível',
    createdAt: sorted[0].cadastroDate.getTime() > 0 ? sorted[0].cadastroDate : new Date(),
    updatedAt: newest.cadastroDate.getTime() > 0 ? newest.cadastroDate : new Date(),
  };
}

async function runImport() {
  console.log("=== STARTING WHATSAPP CONTACTS DEDUPLICATION & IMPORT ===");
  const parsedRows = readParts();
  console.log(`Successfully read ${parsedRows.length} lines from the fragments.`);
  
  const groups = groupParsedRows(parsedRows);
  console.log(`Deduplicated into ${groups.length} unique contact groups.`);
  
  const mergedContacts = groups.map(g => mergeGroup(g));
  console.log(`Merged contacts generated in memory: ${mergedContacts.length}.`);
  
  // Initialize Client-side Firebase Setup using the config file of the active app
  const firebaseFileContent = fs.readFileSync(path.join(process.cwd(), 'src/lib/firebase.ts'), 'utf8');
  
  // Extract configuration from firebase.ts
  const apiKeyMatch = firebaseFileContent.match(/apiKey:\s*"([^"]+)"/);
  const authDomainMatch = firebaseFileContent.match(/authDomain:\s*"([^"]+)"/);
  const projectIdMatch = firebaseFileContent.match(/projectId:\s*"([^"]+)"/);
  const storageBucketMatch = firebaseFileContent.match(/storageBucket:\s*"([^"]+)"/);
  const messagingSenderIdMatch = firebaseFileContent.match(/messagingSenderId:\s*"([^"]+)"/);
  const appIdMatch = firebaseFileContent.match(/appId:\s*"([^"]+)"/);
  const databaseIdMatch = firebaseFileContent.match(/getFirestore\(app,\s*"([^"]+)"\)/);
  
  const firebaseConfig = {
    apiKey: apiKeyMatch ? apiKeyMatch[1] : "",
    authDomain: authDomainMatch ? authDomainMatch[1] : "",
    projectId: projectIdMatch ? projectIdMatch[1] : "",
    storageBucket: storageBucketMatch ? storageBucketMatch[1] : "",
    messagingSenderId: messagingSenderIdMatch ? messagingSenderIdMatch[1] : "",
    appId: appIdMatch ? appIdMatch[1] : "",
  };
  
  const databaseId = databaseIdMatch ? databaseIdMatch[1] : undefined;
  
  console.log("Extracted Config:", {
    projectId: firebaseConfig.projectId,
    databaseId: databaseId || "default",
  });
  
  const { initializeApp: initFirebase } = await import('firebase/app');
  const { getFirestore, collection, getDocs, doc, updateDoc, addDoc, query, where, limit } = await import('firebase/firestore');
  
  const app = initFirebase(firebaseConfig);
  const db = getFirestore(app, databaseId);
  
  const colRef = collection(db, 'crm_contatos');
  
  let newInserts = 0;
  let updates = 0;
  let processed = 0;
  
  fs.writeFileSync('./import_progress.log', `${new Date().toISOString()} - Starting import of ${mergedContacts.length} groups\n`);

  // We are going to do batch writes
  const { writeBatch } = await import('firebase/firestore');

  const chunkArray = (arr: any[], size: number) => {
    const res = [];
    for (let i = 0; i < arr.length; i += size) {
      res.push(arr.slice(i, i + size));
    }
    return res;
  };

  const chunks = chunkArray(mergedContacts, 200); // 200 items per chunk
  
  for (let c = 0; c < chunks.length; c++) {
    const chunk = chunks[c];
    let batch = writeBatch(db);
    
    // For each item in chunk, we still need to query?
    // Since we deleted them, let's assume they don't exist, OR we can query them Promise.all
    // Let's do parallel queries
    await Promise.all(chunk.map(async (cItem: any) => {
        const cWp = cleanPhoneNum(cItem.whatsapp);
        const cEmail = cleanEmailAddress(cItem.email);
        
        let match: any = null;
        if (cWp) {
            const q = query(colRef, where("whatsapp", "==", cWp), limit(1));
            const snap = await getDocs(q);
            if (!snap.empty) {
                match = { id: snap.docs[0].id, ...snap.docs[0].data() };
            }
        }
        
        // Let's assume most are deleted and just create a new doc ref
        if (match) {
            // Update
            const consolidatedTags = Array.from(new Set([...(match.tags || []), ...(cItem.tags || [])]));
            const consolidatedCanais = Array.from(new Set([...(match.canais || []), ...(cItem.canais || [])]));
            
            const mergedHist = [...(cItem.historico || []), ...(match.historico || [])];
            const seenHistKeys = new Set<string>();
            const dedupedHist = mergedHist.filter((h: any) => {
              const key = `${h.date}_${h.description}`;
              if (seenHistKeys.has(key)) return false;
              seenHistKeys.add(key);
              return true;
            });
            
            const updatePayload: any = {
              updatedAt: new Date().toISOString(),
              tags: consolidatedTags,
              canais: consolidatedCanais,
              historico: dedupedHist,
            };
            if (cItem.nome && !match.nome) updatePayload.nome = cItem.nome;
            if (cItem.sobrenome && !match.sobrenome) updatePayload.sobrenome = cItem.sobrenome;
            if (cItem.email && !match.email) updatePayload.email = cItem.email;
            
            if (!match.codigoVoucher) {
              updatePayload.codigoVoucher = cItem.codigoVoucher;
              updatePayload.validadeVoucher = cItem.validadeVoucher;
              updatePayload.voucherStatus = 'Disponível';
            }
            batch.update(doc(db, 'crm_contatos', match.id), updatePayload);
            updates++;
        } else {
            const contactPayload = {
              ...cItem,
              createdAt: cItem.createdAt instanceof Date ? cItem.createdAt.toISOString() : new Date().toISOString(),
              updatedAt: cItem.updatedAt instanceof Date ? cItem.updatedAt.toISOString() : new Date().toISOString()
            };
            const newRef = doc(colRef);
            batch.set(newRef, contactPayload);
            newInserts++;
        }
        processed++;
    }));
    
    await batch.commit();
    console.log(`Committed chunk ${c+1}/${chunks.length}. Processed: ${processed}`);
  }
  
  console.log(`\n=== IMPORT CONCLUDED SUCCESSFULLY ===`);
  console.log(`Total New Contacts Registered: ${newInserts}`);
  console.log(`Total Existing Contacts Refreshed: ${updates}`);
  console.log(`Total Handled Records: ${newInserts + updates}`);
}

runImport().catch(err => {
  console.error("Execution failure:", err);
  process.exit(1);
});
