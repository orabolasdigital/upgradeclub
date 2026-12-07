import fs from 'fs';

const filePath = 'src/pages/GuideDetails.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add imports
const importTarget = `import { useTranslation } from '../contexts/LanguageContext';`;
const importReplacement = `import { useTranslation } from '../contexts/LanguageContext';
import { createPortal } from 'react-dom';
import { ClubGalleryCarousel } from '../components/ClubGalleryCarousel';`;

// 2. Add state and effect for carouselTarget
const stateTarget = `  const contentRef = useRef<HTMLDivElement>(null);`;
const stateReplacement = `  const contentRef = useRef<HTMLDivElement>(null);
  const [carouselTarget, setCarouselTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (guide?.slug === 'pordentrodorgbarclub' || guide?.id === 'BnTPYsEIzCk5TUMTXtrb') {
      const timer = setTimeout(() => {
        const el = document.getElementById('rgClubGalleryCarousel');
        if (el) setCarouselTarget(el);
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setCarouselTarget(null);
    }
  }, [guide]);`;

// 3. Add portal rendering inside GuideDetails JSX
const jsxTarget = `<div 
                      className="prose prose-invert prose-p:font-barlow prose-p:text-gray-300 prose-p:text-lg prose-p:leading-relaxed prose-headings:font-alfa prose-headings:text-rg-orange prose-a:text-rg-orange max-w-none prose-img:rounded-md prose-img:border prose-img:border-white/10 mt-4 custom-wysiwyg-content"
                      dangerouslySetInnerHTML={{ __html: guide.content }} 
                   />`;

const jsxReplacement = `<div 
                      className="prose prose-invert prose-p:font-barlow prose-p:text-gray-300 prose-p:text-lg prose-p:leading-relaxed prose-headings:font-alfa prose-headings:text-rg-orange prose-a:text-rg-orange max-w-none prose-img:rounded-md prose-img:border prose-img:border-white/10 mt-4 custom-wysiwyg-content"
                      dangerouslySetInnerHTML={{ __html: guide.content }} 
                   />
                   {carouselTarget && createPortal(<ClubGalleryCarousel />, carouselTarget)}
                   {(!carouselTarget && (guide.slug === 'pordentrodorgbarclub' || guide.id === 'BnTPYsEIzCk5TUMTXtrb')) && (
                      <div className="my-8 w-full not-prose">
                         <ClubGalleryCarousel />
                      </div>
                   )}`;

let normalized = content.replace(/\r\n/g, '\n');

if (normalized.includes(importTarget) && normalized.includes(stateTarget) && normalized.includes(jsxTarget)) {
  normalized = normalized.replace(importTarget, importReplacement);
  normalized = normalized.replace(stateTarget, stateReplacement);
  normalized = normalized.replace(jsxTarget, jsxReplacement);
  fs.writeFileSync(filePath, normalized.replace(/\n/g, '\r\n'), 'utf8');
  console.log('Successfully patched GuideDetails.tsx for ClubGalleryCarousel!');
} else {
  console.error('Failed to find targets in GuideDetails.tsx');
  console.log('importTarget found:', normalized.includes(importTarget));
  console.log('stateTarget found:', normalized.includes(stateTarget));
  console.log('jsxTarget found:', normalized.includes(jsxTarget));
  process.exit(1);
}
