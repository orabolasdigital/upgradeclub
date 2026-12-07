import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, writeBatch } from 'firebase/firestore';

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
const db = getFirestore(app, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");

// Standardized cleaning of strings
const normalizeString = (str: string | undefined): string => {
  if (!str) return '';
  return String(str).toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
};

const sanitizePhone = (str: string | undefined): string => {
  if (!str) return '';
  return String(str).replace(/\D/g, '');
};

// standard formatting functions
const formatCPF = (v: string): string => {
  const digits = v.replace(/\D/g, '');
  if (digits.length <= 11) {
    let formatted = digits;
    if (digits.length > 3) formatted = digits.substring(0, 3) + '.' + digits.substring(3);
    if (digits.length > 6) formatted = formatted.substring(0, 7) + '.' + formatted.substring(7);
    if (digits.length > 9) formatted = formatted.substring(0, 11) + '-' + formatted.substring(11);
    return formatted;
  }
  return v;
};

const formatVoucherCode = (createdAtStr: string | undefined, documentStr: string | undefined): string => {
  let dateObj = new Date();
  if (createdAtStr) {
    try {
      const d = new Date(createdAtStr);
      if (!isNaN(d.getTime())) dateObj = d;
    } catch(e){}
  }
  const yy = dateObj.getFullYear().toString().substring(2);
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const first3Cpf = documentStr ? documentStr.replace(/\D/g, '').substring(0, 3) : '';
  const first3 = first3Cpf.length === 3 ? first3Cpf : '999';
  return `RG${yy}${mm}${dd}-${first3}V`;
};

// Date helper for validation (dd/mm/yyyy)
const isVoucherExpired = (validityStr: string | undefined): boolean => {
  if (!validityStr) return true;
  const parts = validityStr.split('/');
  if (parts.length === 3) {
    const d = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const y = parseInt(parts[2], 10);
    // Base comparison date: today is June 18, 2026
    const validDate = new Date(y, m, d, 23, 59, 59);
    const today = new Date(2026, 5, 18); // 18 June 2026
    return validDate.getTime() < today.getTime();
  }
  return true;
};

// Map of event titles to tags
const getEventTags = (eventStr: string | undefined): string[] => {
  if (!eventStr) return [];
  const ev = eventStr.toUpperCase();
  const tags: string[] = [];
  if (ev.includes('HOT MAN') || ev.includes('STANK GEAR') || ev.includes('HARD PLAY')) tags.push('FRQ');
  if (ev.includes('FULL FISTERS') || ev.includes('FISTING NIGHT') || ev.includes('FIST')) tags.push('FIST');
  if (ev.includes('ALL LEATHER') || ev.includes('LEATHER')) tags.push('LEATHER');
  if (ev.includes('PISS PARTY') || ev.includes('PIG RUSH') || ev.includes('PISS')) tags.push('PISS');
  if (ev.includes('SCAT RAW') || ev.includes('SCAT')) tags.push('SCAT');
  if (ev.includes('BLIND CONTROL') || ev.includes('THE HUNTERS') || ev.includes('BDSM')) tags.push('BDSM');
  if (ev.includes('TRUCK BEERS') || ev.includes('BEAR')) tags.push('BEAR');
  return tags;
};

async function runConsolidation() {
  console.log("=== INICIANDO ROTINA DE CONSOLIDAÇÃO DA BASE DE DADOS ===");
  const crmColl = collection(db, 'crm_contatos');
  const snapshot = await getDocs(crmColl);
  console.log(`Lidos ${snapshot.size} contatos do crm_contatos.`);

  const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as any));
  
  // Track merged/updated and deleted IDs
  const uniques: any[] = [];
  const toDeleteIds: string[] = [];
  const toUpdateMap = new Map<string, any>();

  let duplicatesMerged = 0;

  for (const c of list) {
    // 1. Sanitize identification fields
    const currentWpp = sanitizePhone(c.whatsapp);
    const currentDoc = sanitizePhone(c.documento || c.cpf || '');
    const currentEmail = String(c.email || '').toLowerCase().trim();
    const currentNome = normalizeString(c.nome);
    const currentSobrenome = normalizeString(c.sobrenome);

    // 2. Find if this contact matches any already seen unique contact
    let matchedUnique: any = null;
    for (const u of uniques) {
      const uWpp = sanitizePhone(u.whatsapp);
      const uDoc = sanitizePhone(u.documento || u.cpf || '');
      const uEmail = String(u.email || '').toLowerCase().trim();
      const uNome = normalizeString(u.nome);

      if (currentWpp && uWpp && currentWpp === uWpp) { matchedUnique = u; break; }
      if (currentDoc && uDoc && currentDoc === uDoc) { matchedUnique = u; break; }
      if (currentEmail && uEmail && currentEmail === uEmail) { matchedUnique = u; break; }
      if (currentNome && currentWpp && uNome === currentNome && uWpp === currentWpp) { matchedUnique = u; break; }
    }

    if (matchedUnique) {
      // Duplicate found! Merge current (c) into matchedUnique (u)
      duplicatesMerged++;
      toDeleteIds.push(c.id);

      // Merge tags & canals
      matchedUnique.tags = Array.from(new Set([...(matchedUnique.tags || []), ...(c.tags || [])]));
      matchedUnique.canais = Array.from(new Set([...(matchedUnique.canais || []), ...(c.canais || [])]));

      // Merge total spending
      matchedUnique.valorTotalGasto = (Number(matchedUnique.valorTotalGasto) || 0) + (Number(c.valorTotalGasto) || 0);

      // Merge empty files
      if (!matchedUnique.nome && c.nome) matchedUnique.nome = c.nome;
      if (!matchedUnique.sobrenome && c.sobrenome) matchedUnique.sobrenome = c.sobrenome;
      if (!matchedUnique.whatsapp && c.whatsapp) matchedUnique.whatsapp = c.whatsapp;
      if (!matchedUnique.email && c.email) matchedUnique.email = c.email;
      if (!matchedUnique.documento && (c.documento || c.cpf)) matchedUnique.documento = c.documento || c.cpf;
      if (!matchedUnique.assuntoWhatsApp && c.assuntoWhatsApp) matchedUnique.assuntoWhatsApp = c.assuntoWhatsApp;
      if (!matchedUnique.codigoVoucher && c.codigoVoucher) matchedUnique.codigoVoucher = c.codigoVoucher;
      if (!matchedUnique.validadeVoucher && c.validadeVoucher) matchedUnique.validadeVoucher = c.validadeVoucher;
      if (!matchedUnique.eventoNome && c.eventoNome) matchedUnique.eventoNome = c.eventoNome;
      if (!matchedUnique.eventoData && c.eventoData) matchedUnique.eventoData = c.eventoData;

      // Merge history entries
      const combinedHistory = [...(matchedUnique.historico || []), ...(c.historico || [])];
      // Deduplicate history by checking description & date
      const seenHist = new Set<string>();
      const dedupedHistory = combinedHistory.filter(h => {
        if (!h) return false;
        const key = `${h.date}_${h.description}`;
        if (seenHist.has(key)) return false;
        seenHist.add(key);
        return true;
      });
      matchedUnique.historico = dedupedHistory;

      // Mark matchedUnique for update
      toUpdateMap.set(matchedUnique.id, matchedUnique);
    } else {
      // First time seeing this contact. Keep it.
      uniques.push(c);
    }
  }

  console.log(`\nTriado: ${duplicatesMerged} duplicatas encontradas para mesclagem.`);

  // 3. Now apply standardizations & rules to all unique records
  let updatedCount = 0;
  for (const c of uniques) {
    let changed = false;
    const origTags = [...(c.tags || [])];
    const origCanais = [...(c.canais || [])];

    // Ensure array initializations
    if (!Array.isArray(c.tags)) c.tags = [];
    if (!Array.isArray(c.canais)) c.canais = [];
    if (!Array.isArray(c.historico)) c.historico = [];

    // Force "ATIVO" base state if active status is missing or set to "Ativo"
    if (!c.status) {
      c.status = 'Ativo';
      changed = true;
    }

    // A. WhatsApp Channel Rules
    const hasZapTag = c.tags.includes('ZAP');
    const hasZapCanal = c.canais.includes('WhatsApp');
    const hasPhone = !!sanitizePhone(c.whatsapp);
    if (hasPhone || hasZapTag || hasZapCanal) {
      if (!c.canais.includes('WhatsApp')) {
        c.canais.push('WhatsApp');
      }
      if (!c.tags.includes('ZAP')) {
        c.tags.push('ZAP');
      }
    }

    // B. Voucher Channel Rules
    // Check if the contact is in Voucher channel or has voucher data
    const hasVoucherCanal = c.canais.includes('Voucher');
    const hasNewTag = c.tags.includes('NEW');
    const hasVoucherCode = !!c.codigoVoucher;
    if (hasVoucherCanal || hasNewTag || hasVoucherCode) {
      if (!c.canais.includes('Voucher')) {
        c.canais.push('Voucher');
      }
      if (!c.tags.includes('NEW')) {
        c.tags.push('NEW');
      }

      // Standardize Voucher Format
      // If code is not standardized (e.g., doesn't start with RG), generate a standardized one
      if (!c.codigoVoucher || !c.codigoVoucher.startsWith('RG')) {
        c.codigoVoucher = formatVoucherCode(c.createdAt || c.historico[0]?.date || new Date().toISOString(), c.documento || c.cpf);
        changed = true;
      }

      // Standardize Validity Date: default to 7 days from creation if empty
      if (!c.validadeVoucher) {
        const createDate = c.createdAt ? new Date(c.createdAt) : new Date();
        const validDate = new Date(createDate.getTime() + 7 * 24 * 60 * 60 * 1000);
        c.validadeVoucher = String(validDate.getDate()).padStart(2, '0') + '/' + String(validDate.getMonth() + 1).padStart(2, '0') + '/' + validDate.getFullYear();
        changed = true;
      }

      // Validate Voucher Expiration Date
      const expired = isVoucherExpired(c.validadeVoucher);
      if (c.voucherStatus !== 'Utilizado') {
        const newVStatus = expired ? 'Inativo' : 'Ativo';
        if (c.voucherStatus !== newVStatus) {
          c.voucherStatus = newVStatus;
          changed = true;
        }
        // General status is inativo if expired
        const newStatus = expired ? 'Inativo' : 'Ativo';
        if (c.status !== newStatus) {
          c.status = newStatus;
          changed = true;
        }
      }
    }

    // C. Ingressos Channel Rules
    const hasIngressoCanal = c.canais.includes('Ingressos');
    const hasSiteTag = c.tags.includes('SITE');
    const hasEventInfo = !!c.eventoNome;
    if (hasIngressoCanal || hasSiteTag || hasEventInfo) {
      if (!c.canais.includes('Ingressos')) {
        c.canais.push('Ingressos');
      }
      if (!c.tags.includes('SITE')) {
        c.tags.push('SITE');
      }

      // Check event and apply corresponding tags dynamically
      if (c.eventoNome) {
        const evTags = getEventTags(c.eventoNome);
        evTags.forEach(t => {
          if (!c.tags.includes(t)) {
            c.tags.push(t);
          }
        });
        
        // Ensure ticket details are saved in c.historico
        const eventDesc = `Ingresso comprado para o evento: ${c.eventoNome} em ${c.eventoData || 'Data não informada'}. Valor: R$ ${c.valorTotalGasto || 0}`;
        const hasHistoryEntry = c.historico.some((h: any) => h.description && h.description.includes(c.eventoNome));
        if (!hasHistoryEntry) {
          c.historico.unshift({
            date: c.eventoData ? new Date().toISOString() : new Date().toISOString(),
            description: eventDesc,
            canal: 'Ingressos'
          });
        }
      }
    }

    // D. PDV Channel Rules
    const hasPDVCanal = c.canais.includes('PDV');
    const hasBalcaoTag = c.tags.includes('BALCÃO');
    if (hasPDVCanal || hasBalcaoTag) {
      if (!c.canais.includes('PDV')) {
        c.canais.push('PDV');
      }
      if (!c.tags.includes('BALCÃO')) {
        c.tags.push('BALCÃO');
      }

      // Map observations/assuntos to correct standardized tags
      if (c.assuntoWhatsApp) {
        const obs = c.assuntoWhatsApp.toLowerCase();
        let derivedTag = '';
        if (obs.includes('balcão cadastro') || obs.includes('balcao')) derivedTag = 'PDV';
        else if (obs.includes('bkp')) derivedTag = 'BKP';
        else if (obs.includes('zap') || obs.includes('whatsapp')) derivedTag = 'ZAP';
        else if (obs.includes('site voucher') || obs.includes('voucher')) derivedTag = 'Voucher';
        else if (obs.includes('site ingresso') || obs.includes('ingresso')) derivedTag = 'Ingresso';
        else if (obs.includes('site cadastro') || obs.includes('cadastro')) derivedTag = 'Membros';

        if (derivedTag && !c.tags.includes(derivedTag)) {
          c.tags.push(derivedTag);
        }
      }
    }

    // Clean up "Planilha" channel from unique contacts if they now belong to correct tags/channels
    if (c.canais.includes('Planilha') && c.canais.length > 1) {
      c.canais = c.canais.filter((ch: string) => ch !== 'Planilha');
    }

    // Check if tags or channels actually changed
    const tagsChanged = JSON.stringify(origTags.sort()) !== JSON.stringify(c.tags.sort());
    const canaisChanged = JSON.stringify(origCanais.sort()) !== JSON.stringify(c.canais.sort());
    
    if (tagsChanged || canaisChanged) {
      changed = true;
    }

    if (changed) {
      toUpdateMap.set(c.id, c);
      updatedCount++;
    }
  }

  console.log(`Páginas tratadas. Total de atualizações necessárias: ${toUpdateMap.size}.`);
  console.log(`Total de exclusões necessárias (duplicatas): ${toDeleteIds.length}.`);

  // 4. Batch write database actions
  let batch = writeBatch(db);
  let batchCount = 0;

  console.log("\n=== EXECUTANDO ATUALIZAÇÕES NO FIRESTORE ===");

  // Perform updates
  for (const [id, data] of toUpdateMap.entries()) {
    const ref = doc(db, 'crm_contatos', id);
    
    // Clean document undefined values to prevent Firestore error
    const cleaned: any = {};
    for (const [key, val] of Object.entries(data)) {
      if (val !== undefined && val !== null) {
        cleaned[key] = val;
      }
    }

    batch.update(ref, cleaned);
    batchCount++;

    if (batchCount >= 400) {
      process.stdout.write(".");
      await batch.commit();
      batch = writeBatch(db);
      batchCount = 0;
    }
  }

  // Perform deletions
  for (const id of toDeleteIds) {
    const ref = doc(db, 'crm_contatos', id);
    batch.delete(ref);
    batchCount++;

    if (batchCount >= 400) {
      process.stdout.write("x");
      await batch.commit();
      batch = writeBatch(db);
      batchCount = 0;
    }
  }

  if (batchCount > 0) {
    await batch.commit();
  }

  console.log("\n\n=== CONSOLIDAÇÃO CONCLUÍDA COM SUCESSO ===");
  console.log(`- Contatos examinados: ${snapshot.size}`);
  console.log(`- Duplicatas mescladas e removidas: ${toDeleteIds.length}`);
  console.log(`- Contatos corrigidos e atualizados: ${toUpdateMap.size}`);
}

runConsolidation().catch(console.error);
