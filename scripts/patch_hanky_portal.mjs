import fs from 'fs';
import path from 'path';

const filePath = path.resolve('scripts/guides_content/codigo_hanky.mjs');
let content = fs.readFileSync(filePath, 'utf-8');

const startMarker = '<!-- FILTROS E BUSCA DINÂMICA DA TABELA -->';
const endMarker = '<h2 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white uppercase tracking-wider mt-14 mb-6 border-b border-white/10 pb-3">\n    🔐 O Lenço Abre Portas';

const startIdx = content.indexOf(startMarker);
const endIdx = content.indexOf(endMarker);

if (startIdx !== -1 && endIdx !== -1) {
  const replacement = `<!-- Portal Interativo da Tabela do Código Hanky -->\n  <div id="rgHankyTablePortal"></div>\n\n  `;
  content = content.substring(0, startIdx) + replacement + content.substring(endIdx);
  fs.writeFileSync(filePath, content, 'utf-8');
  console.log('✅ codigo_hanky.mjs atualizado com o portal da tabela!');
} else {
  console.error('Marcadores não encontrados em codigo_hanky.mjs!', { startIdx, endIdx });
}
