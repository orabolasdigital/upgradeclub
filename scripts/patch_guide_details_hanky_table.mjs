import fs from 'fs';
import path from 'path';

const filePath = path.resolve('src/pages/GuideDetails.tsx');
let content = fs.readFileSync(filePath, 'utf-8');

// 1. Adicionar import
if (!content.includes('HankyCodeTable')) {
  content = content.replace(
    "import { ClubFrequencyChart } from '../components/ClubFrequencyChart';",
    "import { ClubFrequencyChart } from '../components/ClubFrequencyChart';\r\nimport { HankyCodeTable } from '../components/HankyCodeTable';"
  );
}

// 2. Adicionar estado hankyTableTarget e seu useEffect
const stateTarget = "  const [frequencyChartTarget, setFrequencyChartTarget] = useState<HTMLElement | null>(null);";
const stateReplacement = `  const [frequencyChartTarget, setFrequencyChartTarget] = useState<HTMLElement | null>(null);
  const [hankyTableTarget, setHankyTableTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (guide?.slug === 'codigohankylinguagemsecreta' || guide?.id === 'wlVam7tbatiDCF9QDhvD') {
      const timer = setTimeout(() => {
        const el = document.getElementById('rgHankyTablePortal');
        if (el) setHankyTableTarget(el);
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setHankyTableTarget(null);
    }
  }, [guide]);`;

if (content.includes(stateTarget) && !content.includes('hankyTableTarget')) {
  content = content.replace(stateTarget, stateReplacement);
}

// 3. Remover o antigo useEffect de hanky search que usava getElementById
const oldEffectRegex = /\/\/ Suporte interativo a busca e filtros rápidos da Tabela do Código Hanky[\s\S]*?return \(\) => clearTimeout\(timer\);\s*\}, \[guide\]\);/m;
if (oldEffectRegex.test(content)) {
  content = content.replace(oldEffectRegex, '// Tabela do Código Hanky agora gerenciada nativamente via componente React HankyCodeTable');
  console.log('✅ Antigo useEffect imperativo removido!');
}

// 4. Renderizar Portal no JSX
const jsxTarget = `{(!frequencyChartTarget && (guide.slug === 'osmelhoresdiasehorarios' || guide.id === 'LyNieoNDlhLov4ZQr2bv')) && (
                      <div className="my-8 w-full not-prose">
                         <ClubFrequencyChart />
                      </div>
                   )}`;

const jsxReplacement = `{(!frequencyChartTarget && (guide.slug === 'osmelhoresdiasehorarios' || guide.id === 'LyNieoNDlhLov4ZQr2bv')) && (
                      <div className="my-8 w-full not-prose">
                         <ClubFrequencyChart />
                      </div>
                   )}
                   {hankyTableTarget && createPortal(<HankyCodeTable />, hankyTableTarget)}
                   {(!hankyTableTarget && (guide.slug === 'codigohankylinguagemsecreta' || guide.id === 'wlVam7tbatiDCF9QDhvD')) && (
                      <div className="my-8 w-full not-prose">
                         <HankyCodeTable />
                      </div>
                   )}`;

// Normalize newlines
const contentNorm = content.replace(/\r\n/g, '\n');
const jsxTargetNorm = jsxTarget.replace(/\r\n/g, '\n');
const jsxReplacementNorm = jsxReplacement.replace(/\r\n/g, '\n');

if (contentNorm.includes(jsxTargetNorm) && !contentNorm.includes('HankyCodeTable />')) {
  const updatedNorm = contentNorm.replace(jsxTargetNorm, jsxReplacementNorm);
  fs.writeFileSync(filePath, updatedNorm, 'utf-8');
  console.log('✅ GuideDetails.tsx atualizado com HankyCodeTable!');
} else {
  console.log('Verificando se HankyCodeTable já estava no JSX...');
  if (content.includes('HankyCodeTable />')) {
    console.log('HankyCodeTable já presente no JSX.');
  } else {
    console.error('Falha ao encontrar ponto de inserção JSX em GuideDetails.tsx');
  }
}
