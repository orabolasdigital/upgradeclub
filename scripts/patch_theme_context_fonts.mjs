import fs from 'fs';

const filePath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/src/contexts/ThemeContext.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const target = "    root.style.setProperty('--font-barlow', bodyFont);";
const replacement = `    root.style.setProperty('--font-barlow', bodyFont);
    root.style.setProperty('--theme-font-h1', theme.fonts?.h1?.family || headingFont);
    root.style.setProperty('--theme-font-h2', theme.fonts?.h2?.family || headingFont);
    root.style.setProperty('--theme-font-h3', theme.fonts?.h3?.family || headingFont);`;

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('ThemeContext updated with h1/h2/h3 vars');
} else {
  console.log('Target not found in ThemeContext');
}
