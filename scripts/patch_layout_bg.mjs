import fs from 'fs';
import path from 'path';

const layoutPath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/src/components/layout/Layout.tsx';
let layoutContent = fs.readFileSync(layoutPath, 'utf8');

// Replace bg-[#050505] in Layout
layoutContent = layoutContent.replace(
  "(isPDV || isPainelSubdomain) ? 'bg-[#050505]' : 'pt-20'",
  "(isPDV || isPainelSubdomain) ? 'bg-[var(--theme-bg-primary,#000000)]' : 'pt-20 bg-[var(--theme-bg-primary,#000000)]'"
);

layoutContent = layoutContent.replace(
  "style={(!isPDV && bgType === 'color' && bgValue) ? { backgroundColor: bgValue } : undefined}",
  "style={(bgType === 'color' && bgValue) ? { backgroundColor: bgValue } : { backgroundColor: 'var(--theme-bg-primary, #000000)' }}"
);

fs.writeFileSync(layoutPath, layoutContent, 'utf8');
console.log('Layout patched successfully!');
