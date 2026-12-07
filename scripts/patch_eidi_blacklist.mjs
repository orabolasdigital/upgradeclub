import fs from 'fs';

process.chdir('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub');

// 1. PATCH src/utils/formValidation.ts
let formVal = fs.readFileSync('src/utils/formValidation.ts', 'utf8');

if (!formVal.includes('simplyeidi@yahoo.com')) {
  formVal = formVal.replace(
    "'victorlamotta@hotmail.com'",
    "'victorlamotta@hotmail.com',\n  'simplyeidi@yahoo.com',\n  'simplyeidi@gmail.com'"
  );
  formVal = formVal.replace(
    "clean.includes('victorlamotta')",
    "clean.includes('victorlamotta') || clean.includes('simplyeidi')"
  );
  formVal = formVal.replace(
    "'933145051'",
    "'933145051',\n  '11988675200',\n  '5511988675200',\n  '988675200'"
  );
  formVal = formVal.replace(
    "'victor lamotta'",
    "'victor lamotta',\n  'eidi',\n  'eidi san'"
  );
  formVal = formVal.replace(
    "if (clean.includes('victor') && clean.includes('motta')) return true;",
    "if (clean.includes('victor') && clean.includes('motta')) return true;\n  if (clean === 'eidi' || clean.includes('eidi san') || (clean.startsWith('eidi ') && clean.length < 15)) return true;"
  );
  fs.writeFileSync('src/utils/formValidation.ts', formVal, 'utf8');
  console.log('✓ src/utils/formValidation.ts updated for Eidi San');
} else {
  console.log('src/utils/formValidation.ts already updated');
}

// 2. PATCH server.ts
let server = fs.readFileSync('server.ts', 'utf8');

if (!server.includes('simplyeidi@yahoo.com')) {
  server = server.replace(
    "'victorlamotta@hotmail.com'",
    "'victorlamotta@hotmail.com',\n  'simplyeidi@yahoo.com',\n  'simplyeidi@gmail.com'"
  );
  server = server.replace(
    "'933145051'",
    "'933145051',\n  '11988675200',\n  '5511988675200',\n  '988675200'"
  );
  server = server.replace(
    "if (email.includes('jornalistarogeraugusto') || email.includes('jornalisstarogeraugusto')) {",
    "if (email.includes('jornalistarogeraugusto') || email.includes('jornalisstarogeraugusto') || email.includes('simplyeidi')) {"
  );
  server = server.replace(
    "if (phone.includes('19996806912') || phone.endsWith('996806912')) {",
    "if (phone.includes('19996806912') || phone.endsWith('996806912') || phone.includes('988675200')) {"
  );
  server = server.replace(
    "if (fullName.includes('victor') && fullName.includes('motta')) {",
    "if (fullName === 'eidi' || fullName.includes('eidi san') || (fullName.startsWith('eidi ') && fullName.length < 15)) {\n    return { blocked: true, reason: 'Cadastro/Compra não autorizada no sistema (Blacklist).' };\n  }\n\n  if (fullName.includes('victor') && fullName.includes('motta')) {"
  );
  fs.writeFileSync('server.ts', server, 'utf8');
  console.log('✓ server.ts updated for Eidi San');
} else {
  console.log('server.ts already updated');
}

// 3. PATCH src/utils/crm.ts
let crm = fs.readFileSync('src/utils/crm.ts', 'utf8');

if (!crm.includes('simplyeidi')) {
  crm = crm.replace(
    "if (norm.includes('victor') && norm.includes('motta')) return true;",
    "if (norm.includes('victor') && norm.includes('motta')) return true;\n    if (norm === 'eidi' || norm.includes('eidi san') || (norm.startsWith('eidi ') && norm.length < 15)) return true;"
  );
  crm = crm.replace(
    "eNorm.includes('victorlamotta')",
    "eNorm.includes('victorlamotta') || eNorm.includes('simplyeidi')"
  );
  crm = crm.replace(
    "digits.includes('933145051')",
    "digits.includes('933145051') || digits.includes('988675200') || digits.includes('11988675200')"
  );
  fs.writeFileSync('src/utils/crm.ts', crm, 'utf8');
  console.log('✓ src/utils/crm.ts updated for Eidi San');
} else {
  console.log('src/utils/crm.ts already updated');
}

// 4. PATCH src/services/membroOuroService.ts
let ouro = fs.readFileSync('src/services/membroOuroService.ts', 'utf8');

if (!ouro.includes('simplyeidi')) {
  ouro = ouro.replace(
    "'victor lamotta'",
    "'victor lamotta',\n    'eidi',\n    'eidi san'"
  );
  ouro = ouro.replace(
    "(nomeLower.includes('victor') && nomeLower.includes('motta'))",
    "(nomeLower.includes('victor') && nomeLower.includes('motta')) || nomeLower === 'eidi' || nomeLower.includes('eidi san')"
  );
  ouro = ouro.replace(
    "'victorlamotta@hotmail.com'",
    "'victorlamotta@hotmail.com',\n    'simplyeidi@yahoo.com',\n    'simplyeidi@gmail.com'"
  );
  ouro = ouro.replace(
    "'933145051'",
    "'933145051',\n    '11988675200',\n    '5511988675200',\n    '988675200'"
  );
  fs.writeFileSync('src/services/membroOuroService.ts', ouro, 'utf8');
  console.log('✓ src/services/membroOuroService.ts updated for Eidi San');
} else {
  console.log('src/services/membroOuroService.ts already updated');
}
