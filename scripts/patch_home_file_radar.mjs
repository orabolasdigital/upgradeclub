import fs from 'fs';

const homePath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/src/pages/Home.tsx';
let homeContent = fs.readFileSync(homePath, 'utf8');

const sIdx = homeContent.indexOf('// Sincronizar radar do mês corrente baseado nos fechamentos de caixa');
if (sIdx !== -1) {
  const eIdx = homeContent.indexOf("recalcularRadarMovimento()).catch(() => {});", sIdx);
  if (eIdx !== -1) {
    // encontrar o fechamento do else
    const closeBrace = homeContent.indexOf("}", eIdx);
    const fullBlock = homeContent.slice(sIdx, closeBrace + 1);
    homeContent = homeContent.replace(
      fullBlock,
      '// Radar com dados fixos oficiais conforme proporção da tabela do cliente (recálculo dinâmico desativado)'
    );
    fs.writeFileSync(homePath, homeContent, 'utf8');
    console.log('Home.tsx patched successfully!');
  }
}
