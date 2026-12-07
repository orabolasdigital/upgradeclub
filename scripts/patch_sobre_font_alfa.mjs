import fs from 'fs';

process.chdir('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub');

// 1. Update src/pages/Sobre.tsx
let sobre = fs.readFileSync('src/pages/Sobre.tsx', 'utf8');

const targetSpan = '<span className="text-white mt-1">{count} ANOS</span>';
const replacementSpan = '<span className="font-alfa text-white mt-1 text-3xl md:text-5xl tracking-tighter" style={{ fontFamily: "var(--font-alfa, \'Alfa Slab One\', cursive)" }}>{count} ANOS</span>';

if (sobre.includes(targetSpan)) {
  sobre = sobre.replace(targetSpan, replacementSpan);
  fs.writeFileSync('src/pages/Sobre.tsx', sobre, 'utf8');
  console.log('✓ src/pages/Sobre.tsx updated with font-alfa on {count} ANOS');
} else {
  console.warn('⚠️ targetSpan not found directly, checking regex');
  sobre = sobre.replace(
    /<span className="text-white mt-1">\{count\} ANOS<\/span>/,
    replacementSpan
  );
  fs.writeFileSync('src/pages/Sobre.tsx', sobre, 'utf8');
  console.log('✓ src/pages/Sobre.tsx updated via regex');
}

// 2. Ensure .font-alfa has explicit support in src/index.css
let css = fs.readFileSync('src/index.css', 'utf8');
if (!css.includes('.font-alfa, [class*="font-alfa"]')) {
  css = css.replace(
    '.font-alfa { font-family: var(--font-alfa) !important; }',
    '.font-alfa, [class*="font-alfa"] { font-family: var(--font-alfa, "Alfa Slab One", cursive) !important; }'
  );
  fs.writeFileSync('src/index.css', css, 'utf8');
  console.log('✓ src/index.css updated with enhanced .font-alfa selector');
} else {
  console.log('src/index.css already enhanced');
}
