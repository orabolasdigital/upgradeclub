import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, writeBatch, doc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "rgbarclub");

function formatBrazilianPhoneDigits(digits: string): string {
  const clean = digits.substring(0, 11);
  if (clean.length === 0) return '';
  if (clean.length === 1) return `(${clean}`;
  if (clean.length === 2) return `(${clean}) `;
  if (clean.length <= 6) return `(${clean.substring(0, 2)}) ${clean.substring(2)}`;
  if (clean.length <= 10) {
    return `(${clean.substring(0, 2)}) ${clean.substring(2, 6)}-${clean.substring(6)}`;
  }
  return `(${clean.substring(0, 2)}) ${clean.substring(2, 7)}-${clean.substring(7, 11)}`;
}

function formatPhone(phone: any): string {
  if (!phone) return '';
  const trimmed = String(phone).trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('+')) {
    const rawDigits = trimmed.replace(/\D/g, '');
    if (rawDigits.startsWith('55') && (rawDigits.length === 12 || rawDigits.length === 13)) {
      return formatBrazilianPhoneDigits(rawDigits.substring(2));
    }
    return trimmed;
  }

  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    digits = digits.substring(2);
  }

  if (digits.length === 10 || digits.length === 11) {
    return formatBrazilianPhoneDigits(digits);
  }

  if (digits.length > 11) {
    return `+${digits}`;
  }

  return formatBrazilianPhoneDigits(digits);
}

async function migrateCollection(collectionName: string, phoneFields: string[]) {
  console.log(`\n--- Verificando coleção: ${collectionName} ---`);
  try {
    const snap = await getDocs(collection(db, collectionName));
    console.log(`Encontrados ${snap.docs.length} documentos em ${collectionName}.`);

    let updatedCount = 0;
    let batch = writeBatch(db);
    let batchOps = 0;

    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      const updates: Record<string, any> = {};
      let needsUpdate = false;

      for (const field of phoneFields) {
        const val = data[field];
        if (typeof val === 'string' && val.trim() !== '') {
          const formatted = formatPhone(val);
          if (formatted && formatted !== val) {
            updates[field] = formatted;
            needsUpdate = true;
          }
        }
      }

      if (needsUpdate) {
        batch.update(doc(db, collectionName, docSnap.id), updates);
        batchOps++;
        updatedCount++;

        if (batchOps >= 450) {
          await batch.commit();
          console.log(`[${collectionName}] Lote de ${batchOps} documentos gravado...`);
          batch = writeBatch(db);
          batchOps = 0;
        }
      }
    }

    if (batchOps > 0) {
      await batch.commit();
    }

    console.log(`[${collectionName}] Total de documentos atualizados: ${updatedCount} de ${snap.docs.length}`);
  } catch (err: any) {
    console.error(`Erro ao processar coleção ${collectionName}:`, err.message || err);
  }
}

async function main() {
  console.log("Iniciando migração de números de WhatsApp/telefone no Firestore...");
  
  await migrateCollection('crm_contatos', ['whatsapp', 'telefone', 'phone']);
  await migrateCollection('comandas', ['clienteWhatsapp']);
  await migrateCollection('pdv_armarios', ['clienteWhatsapp']);
  await migrateCollection('users', ['whatsapp', 'phone', 'telefone']);
  await migrateCollection('leads', ['whatsapp', 'phone', 'telefone']);
  await migrateCollection('compras', ['whatsapp', 'telefone', 'customerCel', 'celular']);
  await migrateCollection('vouchers', ['whatsapp', 'telefone']);

  console.log("\nMigração concluída com sucesso!");
  process.exit(0);
}

main().catch(err => {
  console.error("Falha fatal na migração:", err);
  process.exit(1);
});
