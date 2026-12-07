import fs from 'fs';

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' && (i === 0 || line[i - 1] !== '\\')) {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result.map(s => s.replace(/^"|"$/g, '').trim());
}

function cleanStr(s) {
  return (s || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Normalizador fonético conservador
function phoneticTransform(str) {
  return str
    .replace(/\bTHIAGO\b/g, 'TIAGO')
    .replace(/\bMOACYR\b/g, 'MOACIR')
    .replace(/\bGIOVANNI\b/g, 'GIOVANI')
    .replace(/\bMATHEUS\b/g, 'MATEUS')
    .replace(/\bLUCAS\b/g, 'LUCAS')
    .replace(/\bFELIPPE\b/g, 'FELIPE')
    .replace(/\bRAPHAEL\b/g, 'RAFAEL')
    .replace(/\bARTHUR\b/g, 'ARTUR')
    .replace(/\bERICK\b/g, 'ERIC')
    .replace(/\bERIC\b/g, 'ERIC')
    .replace(/Y/g, 'I')
    .replace(/PH/g, 'F')
    .replace(/NN/g, 'N')
    .replace(/LL/g, 'L')
    .replace(/TT/g, 'T')
    .replace(/CC/g, 'C')
    .replace(/SS/g, 'S')
    .replace(/ZZ/g, 'Z');
}

const rawLines = fs.readFileSync('scripts/RG_Clientes_Consolidado.csv', 'utf8')
  .split('\n')
  .map(l => l.trim())
  .filter(Boolean);

const rawRecords = [];
for (let i = 1; i < rawLines.length; i++) {
  const cols = parseCSVLine(rawLines[i]);
  if (!cols[0]) continue;
  
  const nomeOriginal = cols[0];
  const vendasDistintas = parseInt(cols[1], 10) || 0;
  const gastoStr = cols[2].replace('.', '').replace(',', '.');
  const gastoTotal = parseFloat(gastoStr) || 0;
  const linhasPgto = parseInt(cols[3], 10) || 0;
  const nomesEncontrados = cols[4] || cols[0];
  const anos = cols[5] || '';

  rawRecords.push({
    nomeOriginal,
    vendasDistintas,
    gastoTotal,
    linhasPgto,
    nomesEncontrados,
    anos
  });
}

console.log(`Carregados ${rawRecords.length} registros brutos.`);

// Mapas explícitos de mesclagem para clientes de alto valor / variações claras
const ALIASES = {
  // MARCIO GIACOMASSI
  'MARCIO GIACOMASSI MARIDO': 'MARCIO GIACOMASSI',
  'MARCIO GIACOMASSI PIG': 'MARCIO GIACOMASSI',
  'MARCIO GIACOMASSI': 'MARCIO GIACOMASSI',

  // MOACIR BARBARA
  'MOACYR BARBARA': 'MOACIR BARBARA',
  'MOACIR BARBARA': 'MOACIR BARBARA',

  // NATAN RUIVO
  'NATAN MON RUIVO': 'NATAN RUIVO',
  'NATAN RUIVO': 'NATAN RUIVO',

  // GIOVANI RIOS
  'GIOVANI RIOS FRQ': 'GIOVANI RIOS',
  'GIOVANNI RIOS': 'GIOVANI RIOS',
  'GIOVANI RIOS': 'GIOVANI RIOS',

  // OSMAR ROSSI
  'OSMAR ROSSI LEATHER HARLEY': 'OSMAR ROSSI',
  'OSMAR ROSSI': 'OSMAR ROSSI',

  // MILTON G
  'MILTON G.': 'MILTON G',
  'MILTON G': 'MILTON G',

  // DENIS ATOR
  'DENIS (ATOR)': 'DENIS ATOR',
  'DENIS ATOR': 'DENIS ATOR',

  // DJALMA JORGE
  'DJALMA JORGE SHOW': 'DJALMA JORGE',
  'DJALMA JORGE': 'DJALMA JORGE',

  // EDVALDO COSTA
  'EDVALDO COSTA LEATHER': 'EDVALDO COSTA',

  // MARCOS LEATHER
  'MARCOS LEATHER RJ': 'MARCOS LEATHER',

  // PAULO LEATHER
  'PAULO LEATHER RS': 'PAULO LEATHER'
};

// Algoritmo de agrupamento
const clusters = new Map(); // canonicalName -> { canonicalName, vendasDistintas, gastoTotal, linhasPgto, nomesEncontrados: Set, anos: Set }

function getClusterKey(rawName) {
  const cleaned = cleanStr(rawName);
  
  // 1. Alias explícito
  if (ALIASES[cleaned]) {
    return ALIASES[cleaned];
  }

  // Se tiver parênteses ou apelido conhecido removível
  let simplified = cleaned
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\b(MARIDO|PIG|LEATHER HARLEY|FRQ|SHOW|OFT|ATOR)\b/g, '')
    .trim()
    .replace(/\s+/g, ' ');

  if (ALIASES[simplified]) {
    return ALIASES[simplified];
  }

  // 2. Fonética em nomes compostos (2 ou mais palavras)
  const words = cleaned.split(' ');
  if (words.length >= 2) {
    const pFirst = phoneticTransform(words[0]);
    const pLast = phoneticTransform(words[words.length - 1]);
    
    // Verificamos se há algum cluster já registrado com mesma combinação fonética primeiro + último
    for (const [key] of clusters.entries()) {
      const cWords = key.split(' ');
      if (cWords.length >= 2) {
        const cpFirst = phoneticTransform(cWords[0]);
        const cpLast = phoneticTransform(cWords[cWords.length - 1]);
        if (cpFirst === pFirst && cpLast === pLast) {
          // Se o nome do meio for apenas uma variação ou um for subconjunto do outro
          return key;
        }
      }
    }
  }

  return cleaned;
}

let mergeCount = 0;

for (const rec of rawRecords) {
  const targetKey = getClusterKey(rec.nomeOriginal);
  
  if (!clusters.has(targetKey)) {
    const anosSet = new Set(rec.anos.split(',').map(s => s.trim()).filter(Boolean));
    const nomesSet = new Set(rec.nomesEncontrados.split('|').map(s => s.trim()).filter(Boolean));
    nomesSet.add(rec.nomeOriginal);

    clusters.set(targetKey, {
      nomeConsolidado: targetKey,
      vendasDistintas: rec.vendasDistintas,
      gastoTotal: rec.gastoTotal,
      linhasPgto: rec.linhasPgto,
      nomesEncontrados: nomesSet,
      anos: anosSet
    });
  } else {
    mergeCount++;
    const existing = clusters.get(targetKey);
    existing.vendasDistintas += rec.vendasDistintas;
    existing.gastoTotal += rec.gastoTotal;
    existing.linhasPgto += rec.linhasPgto;
    
    rec.anos.split(',').map(s => s.trim()).filter(Boolean).forEach(a => existing.anos.add(a));
    rec.nomesEncontrados.split('|').map(s => s.trim()).filter(Boolean).forEach(n => existing.nomesEncontrados.add(n));
    existing.nomesEncontrados.add(rec.nomeOriginal);
  }
}

console.log(`Total de registros consolidados: ${clusters.size} (Mesclagens realizadas: ${mergeCount})`);

// Converter para array e filtrar "CONSUMIDOR NAO IDENTIFICADO" e proprietário
const consolidatedList = Array.from(clusters.values()).map(c => ({
  ...c,
  nomesEncontrados: Array.from(c.nomesEncontrados).join(' | '),
  anos: Array.from(c.anos).sort().join(',')
}));

const filteredForRanking = consolidatedList.filter(c => {
  const norm = cleanStr(c.nomeConsolidado);
  if (norm.includes('CONSUMIDOR NAO IDENTIFICADO') || norm.includes('CONSUMIDOR')) return false;
  if (norm.includes('CLIENTE AVULSO') || norm === 'AVULSO') return false;
  if (norm.includes('ANDERSON ALBERTO GOMES') || norm === 'ANDERSON') {
    // Verificar se é o proprietário Anderson Alberto Gomes
    if (norm.includes('ALBERTO') || norm.includes('GOMES')) return false;
  }
  return true;
});

// Ordenar ranking por gasto total e número de visitas
filteredForRanking.sort((a, b) => {
  if (b.gastoTotal !== a.gastoTotal) {
    return b.gastoTotal - a.gastoTotal;
  }
  return b.vendasDistintas - a.vendasDistintas;
});

console.log('\n======================================================');
console.log('--- TOP 35 CLIENTES CONSOLIDADOS DO RG BAR CLUB ---');
console.log('======================================================');
const top35 = filteredForRanking.slice(0, 35);
top35.forEach((c, idx) => {
  console.log(`${(idx + 1).toString().padStart(2, ' ')}. ${c.nomeConsolidado.padEnd(25, ' ')} | R$ ${c.gastoTotal.toFixed(2).padStart(9, ' ')} | ${c.vendasDistintas.toString().padStart(3, ' ')} visitas | Anos: ${c.anos}`);
});

fs.writeFileSync('scripts/clientes_consolidados.json', JSON.stringify(consolidatedList, null, 2));
fs.writeFileSync('scripts/top35_clientes.json', JSON.stringify(top35, null, 2));
console.log('\nArquivos scripts/clientes_consolidados.json e scripts/top35_clientes.json salvos com sucesso!');
