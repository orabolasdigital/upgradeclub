import fs from 'fs';

console.log('Iniciando aplicação das correções da auditoria...');

// Helper para substituir com segurança independente de CRLF
function replaceInFile(filePath, searchStr, replaceStr) {
  let content = fs.readFileSync(filePath, 'utf-8');
  const isCRLF = content.includes('\r\n');
  const normalize = (s) => s.replace(/\r\n/g, '\n');
  
  let normContent = normalize(content);
  let normSearch = normalize(searchStr);
  let normReplace = normalize(replaceStr);

  if (normContent.includes(normSearch)) {
    normContent = normContent.replace(normSearch, normReplace);
    const finalContent = isCRLF ? normContent.replace(/\n/g, '\r\n') : normContent;
    fs.writeFileSync(filePath, finalContent, 'utf-8');
    console.log(`[OK] Corrigido com sucesso em: ${filePath}`);
    return true;
  } else {
    console.warn(`[WARN] Trecho não encontrado em: ${filePath}`);
    return false;
  }
}

// 1. AdminBarberConfig.tsx: trocar crm-contacts por crm_contatos
replaceInFile(
  'src/components/admin/AdminBarberConfig.tsx',
  `collection(db, 'crm-contacts')`,
  `collection(db, 'crm_contatos')`
);
replaceInFile(
  'src/components/admin/AdminBarberConfig.tsx',
  `doc(db, 'crm-contacts', contactId)`,
  `doc(db, 'crm_contatos', contactId)`
);

// 2. AdminLocationConfig.tsx: trocar crm-contacts por crm_contatos
replaceInFile(
  'src/components/admin/AdminLocationConfig.tsx',
  `collection(db, 'crm-contacts')`,
  `collection(db, 'crm_contatos')`
);
replaceInFile(
  'src/components/admin/AdminLocationConfig.tsx',
  `doc(db, 'crm-contacts', contactId)`,
  `doc(db, 'crm_contatos', contactId)`
);

// 3. AdminTributacaoConfig.tsx: trocar products por pdv_produtos
replaceInFile(
  'src/components/admin/AdminTributacaoConfig.tsx',
  `const prodSnap = await getDocs(query(collection(db, 'products')));
      const allCats = Array.from(new Set(prodSnap.docs.map(d => d.data().category).filter(Boolean))) as string[];`,
  `const prodSnap = await getDocs(query(collection(db, 'pdv_produtos')));
      const allCats = Array.from(new Set(prodSnap.docs.map(d => d.data().categoria || d.data().category).filter(Boolean))) as string[];`
);

// 4. server.ts: trocar pdv_comandas por comandas
replaceInFile(
  'server.ts',
  `console.log("[PADRONIZAÇÃO] Carregando 'pdv_comandas'...");
    try {
      const comandasSnap = await db.collection("pdv_comandas").get();`,
  `console.log("[PADRONIZAÇÃO] Carregando 'comandas'...");
    try {
      const comandasSnap = await db.collection("comandas").get();`
);

// 5. Input.tsx: tornar borda e foco aderentes ao tema
replaceInFile(
  'src/components/ui/Input.tsx',
  `className={\`bg-[#050505] border \${error ? 'border-red-500' : 'border-white/15 focus:border-[#ff4d00]'} px-3.5 py-3 min-h-[46px] rounded-lg text-white font-barlow text-base md:text-sm placeholder:text-gray-600 focus:shadow-[0_0_12px_rgba(255,77,0,0.2)] outline-none transition-all \${inputClassName}\`}`,
  `className={\`bg-[#050505] border \${error ? 'border-red-500' : 'border-white/15 focus:border-rg-orange'} px-3.5 py-3 min-h-[46px] rounded-lg text-white font-barlow text-base md:text-sm placeholder:text-gray-600 focus:shadow-[0_0_12px_rgba(255,77,0,0.2)] outline-none transition-all \${inputClassName}\`}`
);
replaceInFile(
  'src/components/ui/Input.tsx',
  `className={\`bg-[#050505] border \${error ? 'border-red-500' : 'border-white/15 focus:border-[#ff4d00]'} px-3.5 py-3 rounded-lg text-white font-barlow text-base md:text-sm placeholder:text-gray-600 focus:shadow-[0_0_12px_rgba(255,77,0,0.2)] outline-none transition-all min-h-[120px] \${inputClassName}\`}`,
  `className={\`bg-[#050505] border \${error ? 'border-red-500' : 'border-white/15 focus:border-rg-orange'} px-3.5 py-3 rounded-lg text-white font-barlow text-base md:text-sm placeholder:text-gray-600 focus:shadow-[0_0_12px_rgba(255,77,0,0.2)] outline-none transition-all min-h-[120px] \${inputClassName}\`}`
);

console.log('Processo de correções finalizado!');
