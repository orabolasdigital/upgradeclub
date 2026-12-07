import fs from 'fs';

const filePath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/src/data/defaultMenu.ts';
let content = fs.readFileSync(filePath, 'utf-8');
content = content.replace(/\r?\n\s*\{\s*name:\s*['"]Brahma Duplo Malte 350ml['"],\s*price:\s*15\s*\},?/, '');
fs.writeFileSync(filePath, content, 'utf-8');
console.log('Successfully updated defaultMenu.ts');
