import fs from 'fs';

const hankyFile = 'scripts/build_full_hanky_guide.mjs';
const code = fs.readFileSync(hankyFile, 'utf8');

// Extract fullHankyContent
const match = code.match(/const fullHankyContent = `([\s\S]*?)`;/);
if (match) {
  const fileContent = `export const codigoHankyGuide = {
  id: 'wlVam7tbatiDCF9QDhvD',
  title: 'CÓDIGO HANKY: LINGUAGEM SECRETA',
  dataUltimaAtualizacao: new Date('2026-10-25T14:00:00Z').getTime(),
  excerpt: 'Guia definitivo e atualizado do Código Hanky no Brasil e no RG Bar Club: história, matriz de 52 cores e padrões, busca dinâmica e conexão com as noites temáticas.',
  content: \`${match[1]}\`
};
`;
  fs.writeFileSync('scripts/guides_content/codigo_hanky.mjs', fileContent, 'utf8');
  console.log('Synchronized scripts/guides_content/codigo_hanky.mjs!');
}
