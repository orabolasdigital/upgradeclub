import { db } from '../lib/firebase';
import { collection, query, getDocs, doc, setDoc, updateDoc, addDoc, serverTimestamp, where, limit } from 'firebase/firestore';
import { isBlockedEmail, isBlockedPhone, isBlockedCPF, isBlockedName } from './formValidation';

export interface CRMContact {
  id?: string;
  createdAt?: any;
  updatedAt?: any;
  nome: string;
  sobrenome?: string;
  whatsapp?: string;
  email?: string;
  documento?: string; // CPF or Passaporte
  instagram?: string;
  comoNosConheceu?: string;
  tags: string[];
  canais: string[];
  valorTotalGasto: number;
  historico: { date: string; description: string; canal?: string }[];
  status: string;
  assuntoWhatsApp?: string;
  codigoVoucher?: string;
  validadeVoucher?: string;
  eventoNome?: string;
  eventoData?: string;
  produtoComprado?: string;
  dataAgendamento?: string;
  tipoAgendamento?: string;
  [key: string]: any;
}

// Normalized search fields
const normalize = (str: string | undefined) => {
  if (!str) return '';
  return str.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
};

// Standardization logic for Name and Surname
export function standardizeNameAndSurname(fullName: string | undefined): { nome: string; sobrenome: string } {
  if (!fullName) return { nome: '', sobrenome: '' };
  
  const cleaned = fullName.replace(/[^a-zA-Z\u00C0-\u00FF\s]/g, '');
  const trimmed = cleaned.trim().replace(/\s+/g, ' ');
  
  const connectors = new Set(['de', 'da', 'do', 'das', 'dos', 'des']);
  
  const words = trimmed.split(' ');
  const filteredWords = words
    .map(w => w.toLowerCase())
    .filter(w => !connectors.has(w))
    .map(w => {
      if (w.length === 0) return '';
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .filter(Boolean);
    
  if (filteredWords.length === 0) {
    return { nome: '', sobrenome: '' };
  }
  
  let nome = filteredWords[0] || '';
  let sobrenome = filteredWords.slice(1).join(' ') || '';
  
  if (nome.length > 15) nome = nome.substring(0, 15);
  if (sobrenome.length > 15) sobrenome = sobrenome.substring(0, 15);
  
  return { nome, sobrenome };
}

// Standardization logic for Phone / WhatsApp
export function standardizeWhatsApp(phone: string | undefined): string {
  if (!phone) return '';
  let cleaned = phone.replace(/\D/g, '');
  if (!cleaned) return '';
  
  if ((cleaned.length === 10 || cleaned.length === 11) && !cleaned.startsWith('55')) {
    cleaned = '55' + cleaned;
  }
  return cleaned;
}

// Standardization logic for Email
export function standardizeEmail(email: string | undefined): string {
  if (!email) return '';
  return email.trim().toLowerCase();
}

// Validate basic email structure
export function isBasicEmailValid(email: string | undefined): boolean {
  if (!email) return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// Helper to fully standardize a CRM Contact state
export function standardizeContactData(contact: Partial<CRMContact>): Partial<CRMContact> {
  let nomeCompleto = '';
  if (contact.nome) {
    nomeCompleto += contact.nome;
  }
  if (contact.sobrenome) {
    nomeCompleto += ' ' + contact.sobrenome;
  }
  
  const { nome, sobrenome } = standardizeNameAndSurname(nomeCompleto || contact.nome);
  const whatsapp = standardizeWhatsApp(contact.whatsapp);
  const email = standardizeEmail(contact.email);
  const documento = contact.documento ? contact.documento.trim().replace(/\D/g, '') : '';
  
  return {
    ...contact,
    nome,
    sobrenome,
    whatsapp,
    email,
    documento
  };
}

// Phone equivalence comparison (handles with/without 55, DDD matching, last 8/9 digits)
export function arePhonesEquivalent(p1?: string, p2?: string): boolean {
  if (!p1 || !p2) return false;
  const d1 = p1.replace(/\D/g, '');
  const d2 = p2.replace(/\D/g, '');
  if (!d1 || !d2) return false;
  if (d1 === d2) return true;
  
  const l1 = d1.startsWith('55') && (d1.length === 12 || d1.length === 13) ? d1.substring(2) : d1;
  const l2 = d2.startsWith('55') && (d2.length === 12 || d2.length === 13) ? d2.substring(2) : d2;
  if (l1 === l2) return true;

  // Comparison for Brazilian phone numbers with same DDD
  if (l1.length >= 10 && l2.length >= 10) {
    const ddd1 = l1.substring(0, 2);
    const ddd2 = l2.substring(0, 2);
    if (ddd1 === ddd2) {
      const n1 = l1.substring(2);
      const n2 = l2.substring(2);
      if (n1 === n2) return true;
      if (n1.slice(-8) === n2.slice(-8)) return true;
    }
  }
  return false;
}

// CPF / Document equivalence comparison
export function areCpfsEquivalent(c1?: string, c2?: string): boolean {
  if (!c1 || !c2) return false;
  const d1 = c1.replace(/\D/g, '');
  const d2 = c2.replace(/\D/g, '');
  if (!d1 || !d2) return false;
  return d1 === d2;
}

// Email equivalence comparison (case-insensitive trim)
export function areEmailsEquivalent(e1?: string, e2?: string): boolean {
  if (!e1 || !e2) return false;
  return e1.trim().toLowerCase() === e2.trim().toLowerCase();
}

// Name equivalence comparison (handles accents, punctuation, extra spaces, and variations like Jr/Filho)
export function areNamesEquivalent(nameA?: string, nameB?: string): boolean {
  if (!nameA || !nameB) return false;
  const clean = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .trim()
      .replace(/\s+/g, " ");

  const sA = clean(nameA);
  const sB = clean(nameB);
  if (!sA || !sB) return false;
  if (sA === sB) return true;

  const wordsA = sA.split(' ').filter(w => w.length > 1);
  const wordsB = sB.split(' ').filter(w => w.length > 1);

  if (wordsA.length >= 2 && wordsB.length >= 2) {
    const firstA = wordsA[0];
    const firstB = wordsB[0];
    const lastA = wordsA[wordsA.length - 1];
    const lastB = wordsB[wordsB.length - 1];

    if (firstA === firstB) {
      if (lastA === lastB) return true;
      const suffixes = new Set(['filho', 'junior', 'jr', 'neto', 'sobrinho']);
      const effectiveLastA = suffixes.has(lastA) && wordsA.length > 2 ? wordsA[wordsA.length - 2] : lastA;
      const effectiveLastB = suffixes.has(lastB) && wordsB.length > 2 ? wordsB[wordsB.length - 2] : lastB;
      if (effectiveLastA === effectiveLastB) return true;
    }

    const shorter = wordsA.length <= wordsB.length ? wordsA : wordsB;
    const longer = wordsA.length > wordsB.length ? wordsA : wordsB;
    const allIncluded = shorter.every(w => longer.includes(w));
    if (allIncluded) return true;
  }

  return false;
}


export interface DuplicateCheckResult {
  hasDuplicate: boolean;
  field?: 'whatsapp' | 'email' | 'documento';
  fieldLabel?: string;
  matchedValue?: string;
  existingContact?: CRMContact;
  reason?: string;
}

export const checkStrictContactDuplicate = async (
  contact: { email?: string; whatsapp?: string; documento?: string; cpf?: string; id?: string },
  excludeId?: string
): Promise<DuplicateCheckResult> => {
  const cleanEmail = contact.email ? contact.email.trim().toLowerCase() : '';
  const cleanPhone = contact.whatsapp ? contact.whatsapp.replace(/\D/g, '') : '';
  const cleanDoc = (contact.documento || contact.cpf || '').replace(/\D/g, '');
  const targetExcludeId = excludeId || contact.id;

  if (!cleanEmail && !cleanPhone && !cleanDoc) {
    return { hasDuplicate: false };
  }

  try {
    // 1. Check in crm_contatos using targeted queries
    const candidateDocs = new Map<string, CRMContact>();
    if (cleanDoc) {
      try {
        const q1 = query(collection(db, 'crm_contatos'), where('documento', '==', cleanDoc));
        const s1 = await getDocs(q1);
        s1.forEach(d => candidateDocs.set(d.id, { id: d.id, ...d.data() } as CRMContact));
        const q2 = query(collection(db, 'crm_contatos'), where('cpf', '==', cleanDoc));
        const s2 = await getDocs(q2);
        s2.forEach(d => candidateDocs.set(d.id, { id: d.id, ...d.data() } as CRMContact));
      } catch (eDoc) {}
    }
    if (cleanEmail) {
      try {
        const q3 = query(collection(db, 'crm_contatos'), where('email', '==', cleanEmail));
        const s3 = await getDocs(q3);
        s3.forEach(d => candidateDocs.set(d.id, { id: d.id, ...d.data() } as CRMContact));
      } catch (eEm) {}
    }
    if (cleanPhone) {
      try {
        const p55 = cleanPhone.startsWith('55') ? cleanPhone : '55' + cleanPhone;
        const pNo55 = cleanPhone.startsWith('55') ? cleanPhone.substring(2) : cleanPhone;
        const q4 = query(collection(db, 'crm_contatos'), where('whatsapp', '==', p55));
        const s4 = await getDocs(q4);
        s4.forEach(d => candidateDocs.set(d.id, { id: d.id, ...d.data() } as CRMContact));
        const q5 = query(collection(db, 'crm_contatos'), where('whatsapp', '==', pNo55));
        const s5 = await getDocs(q5);
        s5.forEach(d => candidateDocs.set(d.id, { id: d.id, ...d.data() } as CRMContact));
      } catch (ePh) {}
    }

    for (const [id, c] of candidateDocs.entries()) {
      if (targetExcludeId && id === targetExcludeId) continue;
      const cEmail = (c.email || '').trim().toLowerCase();
      const cPhone = (c.whatsapp || c.telefone || '').replace(/\D/g, '');
      const cDoc = (c.documento || c.cpf || '').replace(/\D/g, '');

      if (cleanEmail && cEmail && areEmailsEquivalent(cleanEmail, cEmail)) {
        return {
          hasDuplicate: true,
          field: 'email',
          fieldLabel: 'E-mail',
          matchedValue: cleanEmail,
          existingContact: c,
          reason: `Já existe um cadastro no sistema com o E-mail informado (${cleanEmail}) em nome de ${c.nome} ${c.sobrenome || ''}.`
        };
      }
      if (cleanPhone && cPhone && arePhonesEquivalent(cleanPhone, cPhone)) {
        return {
          hasDuplicate: true,
          field: 'whatsapp',
          fieldLabel: 'WhatsApp',
          matchedValue: cleanPhone,
          existingContact: c,
          reason: `Já existe um cadastro no sistema com o WhatsApp informado (${contact.whatsapp}) em nome de ${c.nome} ${c.sobrenome || ''}.`
        };
      }
      if (cleanDoc && cDoc && areCpfsEquivalent(cleanDoc, cDoc)) {
        return {
          hasDuplicate: true,
          field: 'documento',
          fieldLabel: 'CPF / Documento',
          matchedValue: cleanDoc,
          existingContact: c,
          reason: `Já existe um cadastro no sistema com o CPF/Documento informado em nome de ${c.nome} ${c.sobrenome || ''}.`
        };
      }
    }

    // 2. Check in leads
    const snapLeads = await getDocs(collection(db, 'leads'));
    for (const d of snapLeads.docs) {
      if (targetExcludeId && d.id === targetExcludeId) continue;
      const l = { id: d.id, ...d.data() } as any;
      const lEmail = (l.email || '').trim().toLowerCase();
      const lPhone = (l.whatsapp || l.phone || '').replace(/\D/g, '');
      const lDoc = (l.cpf || l.documento || '').replace(/\D/g, '');
      const leadName = l.name || l.nome || 'Lead';

      if (cleanEmail && lEmail && areEmailsEquivalent(cleanEmail, lEmail)) {
        return {
          hasDuplicate: true,
          field: 'email',
          fieldLabel: 'E-mail',
          matchedValue: cleanEmail,
          existingContact: { id: d.id, nome: leadName, ...l, tags: l.tags || [], canais: ['Leads'], valorTotalGasto: 0, historico: [], status: 'Ativo' },
          reason: `Já existe um cadastro com o E-mail informado (${cleanEmail}) em nome de ${leadName}.`
        };
      }
      if (cleanPhone && lPhone && arePhonesEquivalent(cleanPhone, lPhone)) {
        return {
          hasDuplicate: true,
          field: 'whatsapp',
          fieldLabel: 'WhatsApp',
          matchedValue: cleanPhone,
          existingContact: { id: d.id, nome: leadName, ...l, tags: l.tags || [], canais: ['Leads'], valorTotalGasto: 0, historico: [], status: 'Ativo' },
          reason: `Já existe um cadastro com o WhatsApp informado (${contact.whatsapp}) em nome de ${leadName}.`
        };
      }
      if (cleanDoc && lDoc && areCpfsEquivalent(cleanDoc, lDoc)) {
        return {
          hasDuplicate: true,
          field: 'documento',
          fieldLabel: 'CPF / Documento',
          matchedValue: cleanDoc,
          existingContact: { id: d.id, nome: leadName, ...l, tags: l.tags || [], canais: ['Leads'], valorTotalGasto: 0, historico: [], status: 'Ativo' },
          reason: `Já existe um cadastro com o CPF/Documento informado em nome de ${leadName}.`
        };
      }
    }
  } catch (err) {
    console.error("Erro ao verificar duplicidade estrita de contato:", err);
  }

  return { hasDuplicate: false };
};

export const findContactDuplicate = async (contact: Partial<CRMContact>): Promise<CRMContact | null> => {
  try {
    const strictResult = await checkStrictContactDuplicate(contact);
    if (strictResult.hasDuplicate && strictResult.existingContact) {
      return strictResult.existingContact;
    }

    if (contact.nome) {
      const qName = query(collection(db, 'crm_contatos'), where('nome', '==', contact.nome), limit(50));
      const snapshot = await getDocs(qName);
      const allContacts = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as CRMContact));

      const w1 = normalize(contact.whatsapp);
      const e1 = normalize(contact.email);
      const d1 = normalize(contact.documento);
      const n1 = normalize(contact.nome);
      const s1 = normalize(contact.sobrenome);
      
      for (const c of allContacts) {
        const w2 = normalize(c.whatsapp);
        const e2 = normalize(c.email);
        const d2 = normalize(c.documento);
        const n2 = normalize(c.nome);
        const s2 = normalize(c.sobrenome);

        if (arePhonesEquivalent(contact.whatsapp, c.whatsapp)) return c;
        if (areEmailsEquivalent(contact.email, c.email)) return c;
        if (areCpfsEquivalent(contact.documento, c.documento)) return c;
        if (n1 && w1 && n1 === n2 && (w1 === w2 || arePhonesEquivalent(contact.whatsapp, c.whatsapp))) return c;
        if (e1 && d1 && (e1 === e2 || areEmailsEquivalent(contact.email, c.email)) && (d1 === d2 || areCpfsEquivalent(contact.documento, c.documento))) return c;
        if (n1 && s1 && n2 && s2 && n1 === n2 && s1 === s2 && !d1 && !d2) return c;
      }
    }
  } catch(e) {
    console.error("Error finding duplicate", e);
  }
  return null;
};

export function isStaffOrBlockedAdminContact(nome?: string, email?: string, phone?: string, cpfOrDoc?: string): boolean {
  if (nome && isBlockedName(nome)) return true;
  if (email && isBlockedEmail(email)) return true;
  if (phone && isBlockedPhone(phone)) return true;
  if (cpfOrDoc && (isBlockedCPF(cpfOrDoc) || cpfOrDoc.replace(/\D/g, '').includes('37626480856'))) return true;

  if (nome) {
    const norm = nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    if (norm.includes('anderson') && norm.includes('gomes')) return true;
    if (norm.includes('marcelo') && norm.includes('dogao')) return true;
    if (norm.includes('rogerio') && norm.includes('filgueiras')) return true;
    if (norm.includes('victor') && norm.includes('motta')) return true;
    if (norm === 'eidi' || norm.includes('eidi san') || (norm.startsWith('eidi ') && norm.length < 15)) return true;
  }
  if (email) {
    const eNorm = email.trim().toLowerCase();
    if (eNorm.includes('andergomes') || eNorm.includes('andersogmes') || eNorm.includes('rgbarclub') || eNorm.includes('victorlamotta') || eNorm.includes('simplyeidi') || eNorm.includes('multimaxmkt')) return true;
  }
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length >= 8 && (digits.includes('11983353793') || digits.includes('13992000505') || digits.includes('19996806912') || digits.includes('983353793') || digits.includes('992000505') || digits.includes('933145051') || digits.includes('988675200') || digits.includes('11988675200'))) {
      return true;
    }
  }
  return false;
}

export const isAndersonProprietario = isStaffOrBlockedAdminContact;

export function isVipVitalicio(clientOrData?: any): boolean {
  if (!clientOrData) return false;
  const n = `${clientOrData.nome || clientOrData.name || ''} ${clientOrData.sobrenome || ''}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const e = (clientOrData.email || clientOrData.clienteEmail || '').trim().toLowerCase();
  const p = (clientOrData.whatsapp || clientOrData.clienteWhatsapp || clientOrData.telefone || clientOrData.phone || '').replace(/\D/g, '');
  const c = (clientOrData.cpf || clientOrData.clienteCpf || clientOrData.documento || '').replace(/\D/g, '');

  if (clientOrData.vipVitalicio === true || clientOrData.isVitalicio === true || clientOrData.tipoVip === 'vitalicio') return true;
  if (Array.isArray(clientOrData.tags) && clientOrData.tags.some((t: string) => t.toUpperCase().includes('VITALÍCIO') || t.toUpperCase().includes('VITALICIO'))) return true;

  // Checagem do cliente Cristiano Garcia
  if (e === 'ocristianogarcia@gmail.com' || e === 'ocristianogarciax@gmail.com') return true;
  if (p.includes('980295452') || p.includes('11980295452')) return true;
  if (c === '23017607828') return true;
  if (n.includes('cristiano') && n.includes('garcia')) return true;

  return false;
}

export const addOrUpdateCRMContact = async (data: Partial<CRMContact>, originCanal: string, historyDesc: string, addValue: number = 0) => {
    try {
        // Strip Anderson's staff credentials if passed
        if (data.email && data.email.trim().toLowerCase() === 'andergomes.sp@gmail.com') {
          data.email = '';
        }
        if (data.whatsapp && (data.whatsapp.replace(/\D/g, '').includes('11983353793') || data.whatsapp.replace(/\D/g, '').includes('983353793'))) {
          data.whatsapp = '';
        }

        if (
          (data.email && isBlockedEmail(data.email)) ||
          (data.whatsapp && isBlockedPhone(data.whatsapp)) ||
          (data.documento && isBlockedCPF(data.documento)) ||
          (data.cpf && isBlockedCPF(data.cpf)) ||
          isBlockedName(`${data.nome || ''} ${data.sobrenome || ''}`)
        ) {
          console.warn('[CRM BLOCKED] Tentativa de cadastro/contato com dados bloqueados ignorada:', data.email || data.whatsapp || data.documento || data.nome);
          return null;
        }

        // Standardize Name, Sobrenome, WhatsApp, Email, Documento
        const standardized = standardizeContactData(data);
        data.nome = standardized.nome;
        data.sobrenome = standardized.sobrenome;
        data.whatsapp = standardized.whatsapp;
        data.email = standardized.email;
        data.documento = standardized.documento;

        const existing = await findContactDuplicate(data);
        const agora = new Date().toISOString();
        
        const historicoEntry = {
            date: agora,
            description: historyDesc,
            canal: originCanal
        };

        // Compute implicit tags based on current data
        let implicit: string[] = [];
        const originUpper = originCanal.toUpperCase();
        
        let targetCanal = originCanal;
        if (originUpper === 'WHATSAPP') {
          implicit.push('WHATSAPP');
          implicit.push('ZAP');
          targetCanal = 'WhatsApp';
        } else if (originUpper === 'VOUCHER') {
          implicit.push('NEW');
          targetCanal = 'Voucher';
        } else if (originUpper === 'INGRESSOS' || originUpper === 'INGRESSO') {
          implicit.push('SITE');
          targetCanal = 'Ingresso';
        } else if (originUpper === 'PDV' || originUpper === 'BALCÃO' || originUpper === 'BALCAO') {
          implicit.push('BALCÃO');
          targetCanal = 'Balcão (pdv)';
        } else if (originUpper === 'LOCAÇÃO' || originUpper === 'LOCACAO') {
          implicit.push('LOCAÇÃO');
          implicit.push('SITE');
          implicit.push('LOC');
          targetCanal = 'Locação';
        } else if (originUpper === 'LOJA') {
          implicit.push('SITE');
          implicit.push('LOJA');
          targetCanal = 'Loja';
        } else if (originUpper === 'BARBEARIA') {
          implicit.push('SITE');
          implicit.push('BARBER');
          targetCanal = 'Barbearia';
        } else if (originUpper === 'MASSAGEM') {
          implicit.push('SITE');
          implicit.push('MASS');
          targetCanal = 'Massagem';
        } else if (originUpper === 'TOYS') {
          implicit.push('TOYS');
          targetCanal = 'Toys';
        }

        const ev = (data.eventoNome || '').trim().toUpperCase();
        if (ev) {
          implicit.push(ev); // Add exact event name as tag
          if (ev.includes('HOT MAN') || ev.includes('STANK GEAR') || ev.includes('FEET')) implicit.push('FRQ');
          else if (ev.includes('FULL FISTERS') || ev.includes('FISTING NIGHT')) implicit.push('FIST');
          else if (ev.includes('BLIND CONTROL') || ev.includes('HARD PLAY')) implicit.push('BDSM');
          else if (ev.includes('ALL LEATHER') || ev.includes('THE HUNTERS')) implicit.push('LEATHER');
          else if (ev.includes('TRUCK BEERS') || ev.includes('TRUCK & BEER')) implicit.push('BEAR');
          else if (ev.includes('PISS PARTY')) implicit.push('PISS');
          else if (ev.includes('PIG RUSH')) implicit.push('PIG');
          else if (ev.includes('SCAT RAW')) implicit.push('SCAT');
          else implicit.push('FRQ');
        }

        // Sanitize tag list while preserving custom event names, LOCAÇÃO, WHATSAPP, etc.
        const sanitizeTagList = (tgList: string[]) => {
          return tgList
            .map(t => t.trim().toUpperCase())
            .filter(t => t.length > 0 && t !== 'ATIVO' && t !== 'INATIVO');
        };

        // Any explicitly passed tag
        let explicitlyPassed = (data.tags || []).map(t => String(t).toUpperCase());
        if (explicitlyPassed.includes('NOVO') || explicitlyPassed.includes('VOUCHER CLIENTE NOVO')) explicitlyPassed.push('NEW');
        if (explicitlyPassed.includes('CLIENTE') || explicitlyPassed.includes('MEMBRO')) explicitlyPassed.push('MEMBROS');
        if (explicitlyPassed.includes('BACKUP')) explicitlyPassed.push('BKP');

        const cleanedExplicitTags = sanitizeTagList(explicitlyPassed);
        const cleanedImplicit = sanitizeTagList(implicit);

        // Status rule validation
        // ATIVO se tem WhatsApp ou Email AND (Nome e Sobrenome). But user said: "com nome, sobrenome, whatsapp e email (podendo ser só whatsapp ou só email)"
        // Let's implement function to get status. We recalculate it.
        const determineStatus = (currentData: any) => {
           if (currentData.status === 'BLOCK') return 'BLOCK';
           if (currentData.status === 'OPTOUT' || currentData.status === 'DESCADASTRADO') return 'OPTOUT';
           const hasRequired = !!(currentData.nome && currentData.sobrenome && (currentData.whatsapp || currentData.email));
           
           // Inactivity 6 months? We will just keep it Ativo right now, and a cron can switch to Inativo. Let's just set to 'Ativo' or 'Inativo' based on missing data.
           // Because we are updating this contact NOW, the activity is recent!
           if (!hasRequired) return 'INATIVO';
           return 'ATIVO';
        };

        if (existing) {
          // Update
          const newCanais = Array.from(new Set([...(existing.canais || []), targetCanal]));
          const combinedTags = Array.from(new Set([...(existing.tags || []), ...cleanedExplicitTags, ...cleanedImplicit]))
            .map(t => t.toUpperCase());
            
          const newTotal = (existing.valorTotalGasto || 0) + addValue;
          
          let proposedStatus = existing.status || 'ATIVO';
          if (proposedStatus === 'Ativo') proposedStatus = 'ATIVO';

          const updates: any = {
              updatedAt: serverTimestamp(),
              canais: newCanais.filter(ch => ch !== 'Planilha'),
              tags: combinedTags,
              valorTotalGasto: newTotal,
              historico: [historicoEntry, ...(existing.historico || [])]
          };

          // Merge fields if empty in existing
          if (data.nome && !existing.nome) updates.nome = data.nome;
          if (data.sobrenome && !existing.sobrenome) updates.sobrenome = data.sobrenome;
          if (data.whatsapp && !existing.whatsapp) updates.whatsapp = data.whatsapp;
          if (data.email && !existing.email) updates.email = data.email;
          if (data.documento && !existing.documento) updates.documento = data.documento;

          if (data.codigoVoucher) {
              updates.codigoVoucher = data.codigoVoucher;
              updates.validadeVoucher = data.validadeVoucher || '';
              updates.voucherStatus = data.voucherStatus || 'Ativo';
          }

          if (data.dataAgendamento !== undefined) updates.dataAgendamento = data.dataAgendamento;
          if (data.horaAgendamento !== undefined) updates.horaAgendamento = data.horaAgendamento;
          if (data.tipoAgendamento !== undefined) updates.tipoAgendamento = data.tipoAgendamento;
          if (data.concluido !== undefined) updates.concluido = data.concluido;
          if (data.profissional !== undefined) updates.profissional = data.profissional;
          if (data.comissao !== undefined) updates.comissao = data.comissao;
          if (data.valorNumerico !== undefined) updates.valorNumerico = data.valorNumerico;

          const testObj = { ...existing, ...updates };
          updates.status = determineStatus(testObj);

          await updateDoc(doc(db, 'crm_contatos', existing.id!), updates);
          return { ...testObj, status: updates.status };
        } else {
          // Insert
          const combinedTags = Array.from(new Set([...cleanedExplicitTags, ...cleanedImplicit]))
            .map(t => t.toUpperCase());

          const testObj = {
              nome: data.nome || '',
              sobrenome: data.sobrenome || '',
              whatsapp: data.whatsapp || '',
              email: data.email || ''
          };

          let proposedStatus = determineStatus(testObj);

          const newContact = {
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
              nome: data.nome || '',
              sobrenome: data.sobrenome || '',
              whatsapp: data.whatsapp || '',
              email: data.email || '',
              documento: data.documento || '',
              tags: combinedTags,
              canais: [targetCanal],
              valorTotalGasto: addValue,
              historico: [historicoEntry],
              status: proposedStatus,
              codigoVoucher: data.codigoVoucher || '',
              validadeVoucher: data.validadeVoucher || '',
              voucherStatus: data.codigoVoucher ? (data.voucherStatus || 'Ativo') : '',
              dataAgendamento: data.dataAgendamento || '',
              horaAgendamento: data.horaAgendamento || '',
              tipoAgendamento: data.tipoAgendamento || '',
              concluido: data.concluido !== undefined ? data.concluido : false,
              profissional: data.profissional || '',
              comissao: data.comissao !== undefined ? data.comissao : 0,
              valorNumerico: data.valorNumerico !== undefined ? data.valorNumerico : 0
          };
          const docRef = await addDoc(collection(db, 'crm_contatos'), newContact);
          return { id: docRef.id, ...newContact };
        }
    } catch(e) {
        console.error("Error adding/update CRM contact", e);
        return null;
    }
};

export const calculateAndSyncPoints = async (
  emailStr: string | undefined, 
  whatsappStr: string | undefined, 
  nameStr: string | undefined
): Promise<number> => {
  if (!emailStr && !whatsappStr && !nameStr) {
    return 0;
  }

  try {
    let emailLower = emailStr?.toLowerCase().trim() || "";
    const wpClean = whatsappStr?.replace(/\D/g, "") || "";
    const nameNorm = nameStr?.toLowerCase().trim() || "";

    // If email is missing, resolve it from crm_contatos first
    if (!emailLower) {
      let resolvedContact: any = null;
      if (wpClean) {
        const qCrm = query(collection(db, "crm_contatos"), where("whatsapp", "==", wpClean), limit(1));
        const snapCrm = await getDocs(qCrm);
        if (!snapCrm.empty) {
          resolvedContact = snapCrm.docs[0].data();
        }
      }
      if (!resolvedContact && nameNorm) {
        const qCrm = query(collection(db, "crm_contatos"));
        const snapCrm = await getDocs(qCrm);
        const fbDoc = snapCrm.docs.find(d => {
          const dData = d.data();
          const dName = `${dData.nome || ""} ${dData.sobrenome || ""}`.toLowerCase().trim();
          return dName === nameNorm || (dData.nome || "").toLowerCase().trim() === nameNorm;
        });
        if (fbDoc) {
          resolvedContact = fbDoc.data();
        }
      }
      if (resolvedContact && resolvedContact.email) {
        emailLower = resolvedContact.email.toLowerCase().trim();
      }
    }

    // 1. Fetch online tickets from "compras"
    let ticketsList: any[] = [];
    if (emailLower) {
      const qTickets = query(collection(db, "compras"), where("email", "==", emailLower));
      const snapTickets = await getDocs(qTickets);
      ticketsList = snapTickets.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    // 2. Fetch products from "orders_store"
    let productsList: any[] = [];
    if (emailLower) {
      const qProducts = query(collection(db, "orders_store"), where("customerDetails.email", "==", emailLower));
      const snapProducts = await getDocs(qProducts);
      productsList = snapProducts.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    // 3. Fetch comandas from "comandas" with status == "paga"
    let comandasList: any[] = [];
    const qComm = query(collection(db, "comandas"), where("status", "==", "paga"));
    const snapComm = await getDocs(qComm);
    comandasList = snapComm.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter((c: any) => {
      const cEmail = c.clienteEmail?.toLowerCase().trim() || "";
      const cWp = c.clienteWhatsapp?.replace(/\D/g, "") || "";
      const cName = c.clienteNome?.toLowerCase().trim() || "";
      
      if (emailLower && cEmail === emailLower) return true;
      if (wpClean && cWp === wpClean) return true;
      if (nameNorm && cName === nameNorm) return true;
      return false;
    });

    // Fetch promotions
    const snapPromos = await getDocs(query(collection(db, "promocoes"), where("status", "==", "Ativa")));
    const promocoes = snapPromos.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];

    const junteEGanhe = promocoes.find(p => p.tipo === 'Pontos');
    const vipSemanal = promocoes.find(p => p.tipo === 'Recorrencia');

    let crmDoc: any = null;
    let finalVouchers: any[] = [];
    
    if (emailLower) {
      const qCrm = query(collection(db, "crm_contatos"), where("email", "==", emailLower), limit(1));
      const snapCrm = await getDocs(qCrm);
      if (!snapCrm.empty) {
        crmDoc = snapCrm.docs[0];
        finalVouchers = crmDoc.data().vouchers || [];
      }
    }
    if (!crmDoc && wpClean) {
      const qCrm = query(collection(db, "crm_contatos"), where("whatsapp", "==", wpClean), limit(1));
      const snapCrm = await getDocs(qCrm);
      if (!snapCrm.empty) {
        crmDoc = snapCrm.docs[0];
        finalVouchers = crmDoc.data().vouchers || [];
      }
    }

    // 4. Calculate earned points:
    let earnedPoints = 0;
    
    if (junteEGanhe && junteEGanhe.regras) {
       const regras = junteEGanhe.regras;
       const approvedTickets = ticketsList.filter(t => t.statusPagamento === "approved" || t.statusPagamento === "confirmed" || t.statusPagamento === "aprovado");
       earnedPoints += approvedTickets.length * (regras.pontosAntecipado || 0);

       const approvedProducts = productsList.filter(p => p.status === "approved" || p.status === "confirmed" || p.status === "success");
       // For products, rule says "por compras na loja". Assuming points per order or points per money spent? 
       // The prompt says "Quantos pontos ganha por compras na loja. (Padrão = 1)". If 1, let's treat it as per order or money? Let's treat it as per R$ if specified, or per order. 
       // We'll treat it as per R$ spent.
       const totalLoja = approvedProducts.reduce((acc, p) => acc + Number(p.totalAmount || p.total || 0), 0);
       earnedPoints += totalLoja * (regras.pontosLoja || 0);

       const pdvComandas = comandasList.filter(c => c.ingresso?.tipo !== "site");
       
       for (const c of pdvComandas) {
          const ingressoSub = c.ingresso?.subTipo?.toLowerCase() || '';
          if (ingressoSub.includes('vip') || ingressoSub.includes('cortesia')) {
             earnedPoints += (regras.pontosVip || 0);
          } else if (ingressoSub.includes('promo')) {
             earnedPoints += (regras.pontosPromo || 0);
          } else {
             earnedPoints += (regras.pontosBalcao || 0);
          }
          
          const barTotal = c.itens?.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0) || 0;
          earnedPoints += barTotal * (regras.pontosBar || 0);
       }
    }

    // 5. Subtract redeemed vouchers
    let redeemedPoints = 0;
    if (junteEGanhe && junteEGanhe.regras) {
       const redeemedVouchersCount = finalVouchers.filter((v: any) => v.promoId === junteEGanhe.id || v.code?.startsWith("RGVIP")).length;
       redeemedPoints = redeemedVouchersCount * (junteEGanhe.regras.pontosResgate || 100);
    }
    
    const finalPoints = Math.max(0, earnedPoints - redeemedPoints);

    // 6. Calculate REPLAY (Recorrencia): Compra/entrada paga em Sex/Sáb/Dom -> 1 VIP automático para a próxima Segunda-feira (não cumulativo)
    let replayUpdateObj: any = null;
    let updatedVouchersForReplay: any[] | null = null;
    if (crmDoc) {
       const { getNextReplayMondayYMD, getSaoPauloYMD, buildReplayVipRecord, upsertNonCumulativeReplayVoucher } = await import("./promocoes");
       const todayYMD = getSaoPauloYMD();
       const existingData = crmDoc.data() || {};

       // Reunir entradas qualificadas (ingressos aprovados ou comandas pagas no balcão, exceto VIP/Cortesia)
       const qualifiedEntries: { date: Date; title: string; canal: 'site' | 'balcao' }[] = [];

       for (const t of ticketsList) {
          const st = String(t.statusPagamento || t.status || '').toLowerCase();
          if (st === "approved" || st === "confirmed" || st === "aprovado") {
             const dt = new Date(t.date || t.eventDate || t.dataCompra || t.createdAt);
             if (!isNaN(dt.getTime())) {
                qualifiedEntries.push({ date: dt, title: t.eventoNome || t.title || 'Evento Fim de Semana', canal: 'site' });
             }
          }
       }

       for (const c of comandasList) {
          const tipo = String(c.ingresso?.tipo || '').toLowerCase();
          const sub = String(c.ingresso?.subTipo || '').toLowerCase();
          const isVipOrCortesia = tipo === 'vip' || sub.includes('vip') || sub.includes('cortesia') || sub.includes('replay') || sub.includes('upgrade boy');
          if (!isVipOrCortesia) {
             const dt = new Date(c.horaEntrada || c.createdAt);
             if (!isNaN(dt.getTime())) {
                qualifiedEntries.push({ date: dt, title: c.eventoNome || 'Balcão PDV', canal: 'balcao' });
             }
          }
       }

       // Encontrar a próxima segunda-feira válida (futura ou hoje) a partir das entradas de Sex/Sáb/Dom
       let bestReplayCandidate: { validMondayYMD: string; title: string; canal: 'site' | 'balcao' } | null = null;
       for (const entry of qualifiedEntries) {
          const mondayYMD = getNextReplayMondayYMD(entry.date);
          if (mondayYMD && mondayYMD >= todayYMD) {
             if (!bestReplayCandidate || mondayYMD > bestReplayCandidate.validMondayYMD) {
                bestReplayCandidate = { validMondayYMD: mondayYMD, title: entry.title, canal: entry.canal };
             }
          }
       }

       if (bestReplayCandidate) {
          const alreadyHasForThisMonday =
             existingData.replayVip && existingData.replayVip.validMondayYMD === bestReplayCandidate.validMondayYMD;

          if (!alreadyHasForThisMonday) {
             const newReplay = buildReplayVipRecord({
                cpfOrDoc: existingData.documento || existingData.cpf || "",
                validMondayYMD: bestReplayCandidate.validMondayYMD,
                origemEvento: bestReplayCandidate.title,
                origemCanal: bestReplayCandidate.canal,
             });
             replayUpdateObj = newReplay;
             updatedVouchersForReplay = upsertNonCumulativeReplayVoucher(finalVouchers, newReplay);
          }
       }
    }

    // 7. Update crm_contatos doc
    if (crmDoc) {
      const updateData: any = { points: finalPoints };
      if (replayUpdateObj && updatedVouchersForReplay) {
         updateData.replayVip = replayUpdateObj;
         updateData.vouchers = updatedVouchersForReplay;
      }
      await updateDoc(doc(db, "crm_contatos", crmDoc.id), updateData);
    }
    
    return finalPoints;
  } catch (err) {
    console.error("Erro no cálculo de pontos:", err);
    return 0;
  }
};
