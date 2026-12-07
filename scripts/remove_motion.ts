import fs from 'fs';

const filePath = 'src/pages/Sobre.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// Replace motion.div, motion.h2, motion.p with div, h2, p
content = content.replace(/<motion\.([a-zA-Z0-9]+)/g, '<$1');
content = content.replace(/<\/motion\.([a-zA-Z0-9]+)>/g, '</$1>');

// Remove motion props
content = content.replace(/\s*initial=\{[^}]+\}/g, '');
content = content.replace(/\s*animate=\{[^}]+\}/g, '');
content = content.replace(/\s*whileInView=\{[^}]+\}/g, '');
content = content.replace(/\s*transition=\{[^}]+\}/g, '');
content = content.replace(/\s*viewport=\{[^}]+\}/g, '');

// remove Os Espaços from Sobre.tsx
// It's probably easier to do this if I just find the spaces section.
fs.writeFileSync(filePath, content);
console.log('Done');
