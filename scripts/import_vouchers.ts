import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, setDoc, query, where, limit, updateDoc, doc, Timestamp, writeBatch } from 'firebase/firestore';
import * as fs from 'fs';

const firebaseFileContent = fs.readFileSync('./src/lib/firebase.ts', 'utf8');
const apiKeyMatch = firebaseFileContent.match(/apiKey:\s*"([^"]+)"/);
const projectIdMatch = firebaseFileContent.match(/projectId:\s*"([^"]+)"/);
const databaseIdMatch = firebaseFileContent.match(/getFirestore\(app,\s*"([^"]+)"\)/);

if (!apiKeyMatch || !projectIdMatch) {
  console.error("Valores de Firebase não encontrados.");
  process.exit(1);
}

const app = initializeApp({
  apiKey: apiKeyMatch[1],
  projectId: projectIdMatch[1],
});
const databaseId = databaseIdMatch ? databaseIdMatch[1] : undefined;
const db = getFirestore(app, databaseId);

const sanitizeNumber = (phone: string) => phone.replace(/\D/g, '');
const sanitizeDoc = (doc: string) => doc.replace(/\D/g, '');

const tsvData = fs.readFileSync('contacts_new.tsv', 'utf-8');
const lines = tsvData.split('\n');
lines.shift(); // Remove header

async function importContacts() {
  console.log("Iniciando importação de", lines.length, "contatos...");
  let criados = 0;
  let rejeitados = 0;
  let atualizados = 0;

  let batch = writeBatch(db);
  let batchSize = 0;

  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i].split('\t');
    if (cols.length < 8) continue;
    
    // Columns: CADASTRO	NOME	SOBRENOME	WHATSAPP	EMAIL	CPF	VOUCHER	VALIDADE
    let rawCadastro = cols[0] ? cols[0].trim() : '';
    let nome = cols[1] ? cols[1].trim() : '';
    let sobrenome = cols[2] ? cols[2].trim() : '';
    let rawWhatsapp = cols[3] ? cols[3].trim() : '';
    let email = cols[4] ? cols[4].trim() : '';
    let rawCpf = cols[5] ? cols[5].trim() : '';
    let codigoVoucher = cols[6] ? cols[6].trim() : '';
    let validadeVoucher = cols[7] ? cols[7].trim() : '';

    const whatsapp = sanitizeNumber(rawWhatsapp);
    const cpf = sanitizeDoc(rawCpf);

    if (!whatsapp && !cpf && !email) {
      rejeitados++;
      continue;
    }

    if (!codigoVoucher) {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let r = '';
      for(let j=0; j<6; j++) r += chars.charAt(Math.floor(Math.random() * chars.length));
      codigoVoucher = `RG30-${r}`;
    }

    if (!validadeVoucher) validadeVoucher = '31/12/2026';

    let createdAt = Timestamp.now();
    if (rawCadastro && rawCadastro.includes('/')) {
        const parts = rawCadastro.split('/');
        if (parts.length >= 3) {
            const date = new Date(parseInt(parts[2]), parseInt(parts[1])-1, parseInt(parts[0]), 12, 0, 0);
            if (!isNaN(date.getTime())) {
                createdAt = Timestamp.fromDate(date);
            }
        }
    }

    let matchedDoc = null;
    
    if (cpf) {
        const docRefByCpf = query(collection(db, 'crm_contatos'), where('documento', '==', cpf), limit(1));
        const snapCpf = await getDocs(docRefByCpf);
        if (!snapCpf.empty) matchedDoc = snapCpf.docs[0];
    }
    
    if (!matchedDoc && whatsapp) {
        const docRefByWpp = query(collection(db, 'crm_contatos'), where('whatsapp', '==', whatsapp), limit(1));
        const snapWpp = await getDocs(docRefByWpp);
        if (!snapWpp.empty) matchedDoc = snapWpp.docs[0];
    }

    if (!matchedDoc && email) {
        const docRefByEm = query(collection(db, 'crm_contatos'), where('email', '==', email), limit(1));
        const snapEm = await getDocs(docRefByEm);
        if (!snapEm.empty) matchedDoc = snapEm.docs[0];
    }

    if (matchedDoc) {
      const data = matchedDoc.data();
      const tags = Array.from(new Set([...(data.tags || []), 'NEW']));
      const canais = Array.from(new Set([...(data.canais || []), 'Voucher']));
      const updatePayload: any = { tags, canais };
      
      if (!data.codigoVoucher) {
         updatePayload.codigoVoucher = codigoVoucher;
         updatePayload.validadeVoucher = validadeVoucher;
         updatePayload.voucherStatus = 'Disponível';
      }
      
      batch.update(doc(db, 'crm_contatos', matchedDoc.id), updatePayload);
      atualizados++;
      batchSize++;
    } else {
      const newRef = doc(collection(db, 'crm_contatos'));
      batch.set(newRef, {
        nome,
        sobrenome,
        whatsapp,
        email,
        documento: cpf,
        tags: ['NEW'],
        canais: ['Voucher'],
        historico: [],
        status: 'Ativo',
        assuntoWhatsApp: '',
        codigoVoucher,
        validadeVoucher,
        voucherStatus: 'Disponível',
        createdAt,
        updatedAt: Timestamp.now(),
        source: 'crm_contatos'
      });
      criados++;
      batchSize++;
    }

    if (batchSize >= 200) {
        await batch.commit();
        batch = writeBatch(db);
        batchSize = 0;
        console.log(`Commit batch. Importados ${i}/${lines.length}...`);
    }
  }

  if (batchSize > 0) await batch.commit();

  console.log("Importação concluída!");
  console.log(`Criados: ${criados}, Atualizados: ${atualizados}, Rejeitados: ${rejeitados}`);
}

importContacts().catch(console.error);
