import fs from 'fs';
import path from 'path';

const filePath = path.resolve('src/pages/GuideDetails.tsx');
let content = fs.readFileSync(filePath, 'utf-8');

// 1. Add import
if (!content.includes('ClubFrequencyChart')) {
  content = content.replace(
    "import { ClubGalleryCarousel } from '../components/ClubGalleryCarousel';",
    "import { ClubGalleryCarousel } from '../components/ClubGalleryCarousel';\r\nimport { ClubFrequencyChart } from '../components/ClubFrequencyChart';"
  );
}

// 2. Add state & useEffect
const stateTarget = "  const [carouselTarget, setCarouselTarget] = useState<HTMLElement | null>(null);";
const stateReplacement = `  const [carouselTarget, setCarouselTarget] = useState<HTMLElement | null>(null);
  const [frequencyChartTarget, setFrequencyChartTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (guide?.slug === 'osmelhoresdiasehorarios' || guide?.id === 'LyNieoNDlhLov4ZQr2bv') {
      const timer = setTimeout(() => {
        const el = document.getElementById('rgFrequencyChartPortal');
        if (el) setFrequencyChartTarget(el);
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setFrequencyChartTarget(null);
    }
  }, [guide]);`;

if (content.includes(stateTarget) && !content.includes('frequencyChartTarget')) {
  content = content.replace(stateTarget, stateReplacement);
}

// 3. Add portal & fallback rendering
const jsxTarget = `{(!carouselTarget && (guide.slug === 'pordentrodorgbarclub' || guide.id === 'BnTPYsEIzCk5TUMTXtrb')) && (
                      <div className="my-8 w-full not-prose">
                         <ClubGalleryCarousel />
                      </div>
                   )}`;

const jsxReplacement = `{(!carouselTarget && (guide.slug === 'pordentrodorgbarclub' || guide.id === 'BnTPYsEIzCk5TUMTXtrb')) && (
                      <div className="my-8 w-full not-prose">
                         <ClubGalleryCarousel />
                      </div>
                   )}
                   {frequencyChartTarget && createPortal(<ClubFrequencyChart />, frequencyChartTarget)}
                   {(!frequencyChartTarget && (guide.slug === 'osmelhoresdiasehorarios' || guide.id === 'LyNieoNDlhLov4ZQr2bv')) && (
                      <div className="my-8 w-full not-prose">
                         <ClubFrequencyChart />
                      </div>
                   )}`;

// Normalize newlines in content for matching if needed
const contentNormalized = content.replace(/\r\n/g, '\n');
const jsxTargetNormalized = jsxTarget.replace(/\r\n/g, '\n');
const jsxReplacementNormalized = jsxReplacement.replace(/\r\n/g, '\n');

if (contentNormalized.includes(jsxTargetNormalized) && !contentNormalized.includes('ClubFrequencyChart />')) {
  const updatedNormalized = contentNormalized.replace(jsxTargetNormalized, jsxReplacementNormalized);
  fs.writeFileSync(filePath, updatedNormalized, 'utf-8');
  console.log('✅ GuideDetails.tsx atualizado com sucesso com ClubFrequencyChart!');
} else {
  console.log('⚠️ Verificando se já foi aplicado ou se padrão difere...');
  if (content.includes('ClubFrequencyChart />')) {
    console.log('ClubFrequencyChart já está presente em GuideDetails.tsx.');
  } else {
    console.error('Falha ao encontrar alvo JSX em GuideDetails.tsx');
  }
}
