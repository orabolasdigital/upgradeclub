import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();

// ==========================================
// 1. UPDATE src/utils/formValidation.ts
// ==========================================
const formValidationPath = path.join(rootDir, 'src', 'utils', 'formValidation.ts');
let formValidationContent = fs.readFileSync(formValidationPath, 'utf8');

// Update BLOCKED_EMAILS
const newBlockedEmailsBlock = `export const BLOCKED_EMAILS = [
  'andergomessp@gmail.com',
  'andergomes.sp@gmail.com',
  'andergomes.sp@gmail',
  'andersogmesx@gmail.com',
  'andergomesx@gmail.com',
  'rgbarclub@gmail.com',
  'rgbarclub33@gmail.com',
  'rgbarclubleathers@gmail.com',
  'rgbarclubleather@gmail.com',
  // Contatos e e-mails bloqueados para cadastro e acesso:
  'aaa@yahoo.com',`;

formValidationContent = formValidationContent.replace(
  /export const BLOCKED_EMAILS = \[\r?\n\s*'andergomes\.sp@gmail\.com',\r?\n\s*'andergomes\.sp@gmail',\r?\n\s*'andergomesx@gmail\.com',\r?\n\s*'rgbarclubleather@gmail\.com',\r?\n\s*\/\/ Contatos e e-mails bloqueados para cadastro e acesso:\r?\n\s*'aaa@yahoo\.com',/,
  newBlockedEmailsBlock
);

// Update isBlockedEmail
const newIsBlockedEmail = `export function isBlockedEmail(email: string): boolean {
  if (!email) return false;
  const clean = email.toLowerCase().trim();
  if (BLOCKED_EMAILS.includes(clean)) return true;
  if (clean.startsWith('andergomessp@') || clean.startsWith('andergomes.sp@') || clean.startsWith('andersogmesx@') || clean.startsWith('andergomesx@')) return true;
  if (clean.startsWith('rgbarclub') && clean.includes('@')) return true;
  if (clean.includes('jornalistarogeraugusto') || clean.includes('jornalisstarogeraugusto')) return true;
  return false;
}`;

formValidationContent = formValidationContent.replace(
  /export function isBlockedEmail\(email: string\): boolean {[\s\S]*?return false;\r?\n}/,
  newIsBlockedEmail
);

// Update BLOCKED_PHONES
const newBlockedPhonesBlock = `export const BLOCKED_PHONES = [
  '11983353793',
  '5511983353793',
  '983353793',
  '13992000505',
  '5513992000505',
  '992000505',
  '19996806912',
  '5519996806912',
  '996806912'
];

export function isBlockedPhone(phone: string): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\\D/g, '');
  if (digits.length < 8) return false;
  if (BLOCKED_PHONES.some(p => digits === p || digits.endsWith(p) || p.endsWith(digits))) return true;
  return false;
}`;

formValidationContent = formValidationContent.replace(
  /export const BLOCKED_PHONES = \[[\s\S]*?export function isBlockedPhone\(phone: string\): boolean {[\s\S]*?return false;\r?\n}/,
  newBlockedPhonesBlock
);

// Update BLOCKED_NAMES & isBlockedName
const newBlockedNamesBlock = `export const BLOCKED_NAMES = [
  'anderson alberto gomes',
  'anderson gomes',
  'marcelo dogao',
  'marcelo dogão',
  'rogerio augusto filgueiras',
  'rogerio filgueiras'
];

export function isBlockedName(name: string): boolean {
  if (!name) return false;
  const clean = name.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").trim();
  if (clean.length < 3) return false;
  if (BLOCKED_NAMES.some(bn => clean === bn)) return true;
  if (clean.includes('anderson') && clean.includes('alberto') && clean.includes('gomes')) return true;
  if (clean.includes('anderson') && clean.includes('gomes') && (clean.length < 25)) return true;
  if (clean.includes('marcelo') && (clean.includes('dogao') || clean.includes('dogão'))) return true;
  if (clean.includes('rogerio') && clean.includes('filgueiras')) return true;
  return false;
}`;

formValidationContent = formValidationContent.replace(
  /export function isBlockedName\(name: string\): boolean {[\s\S]*?return false;\r?\n}/,
  newBlockedNamesBlock
);

// Update formatEmail to sanitize strange characters and spaces
const newFormatEmail = `export function formatEmail(email: string): string {
  if (!email) return '';
  return email.trim().toLowerCase().replace(/[^a-z0-9._%+-@]/g, '');
}`;

formValidationContent = formValidationContent.replace(
  /export function formatEmail\(email: string\): string {\r?\n\s*return email\.trim\(\)\.toLowerCase\(\);\r?\n}/,
  newFormatEmail
);

fs.writeFileSync(formValidationPath, formValidationContent, 'utf8');
console.log('src/utils/formValidation.ts atualizado com sucesso!');

// ==========================================
// 2. UPDATE src/utils/crm.ts
// ==========================================
const crmPath = path.join(rootDir, 'src', 'utils', 'crm.ts');
let crmContent = fs.readFileSync(crmPath, 'utf8');

const newStaffBlockedLogic = `export function isStaffOrBlockedAdminContact(nome?: string, email?: string, phone?: string, cpfOrDoc?: string): boolean {
  if (nome && isBlockedName(nome)) return true;
  if (email && isBlockedEmail(email)) return true;
  if (phone && isBlockedPhone(phone)) return true;
  if (cpfOrDoc && isBlockedCPF(cpfOrDoc)) return true;

  if (nome) {
    const norm = nome.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").trim();
    if (norm.includes('anderson') && norm.includes('gomes')) return true;
    if (norm.includes('marcelo') && norm.includes('dogao')) return true;
    if (norm.includes('rogerio') && norm.includes('filgueiras')) return true;
  }
  if (email) {
    const eNorm = email.trim().toLowerCase();
    if (eNorm.includes('andergomes') || eNorm.includes('andersogmes') || eNorm.includes('rgbarclub')) return true;
  }
  if (phone) {
    const digits = phone.replace(/\\D/g, '');
    if (digits.length >= 8 && (digits.includes('11983353793') || digits.includes('13992000505') || digits.includes('19996806912') || digits.includes('983353793') || digits.includes('992000505'))) {
      return true;
    }
  }
  return false;
}

export const isAndersonProprietario = isStaffOrBlockedAdminContact;`;

crmContent = crmContent.replace(
  /export function isAndersonCredential\(email\?: string, phone\?: string\): boolean {[\s\S]*?export function isAndersonProprietario\(nome\?: string, email\?: string, phone\?: string, cpfOrDoc\?: string\): boolean {[\s\S]*?return false;\r?\n}/,
  newStaffBlockedLogic
);

fs.writeFileSync(crmPath, crmContent, 'utf8');
console.log('src/utils/crm.ts atualizado com sucesso!');
