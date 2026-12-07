import fs from 'fs';

const filePath = 'src/pages/Rules.tsx';
let content = fs.readFileSync(filePath, 'utf8');

content = content.replace(/<motion\.([a-zA-Z0-9]+)/g, '<$1');
content = content.replace(/<\/motion\.([a-zA-Z0-9]+)>/g, '</$1>');
content = content.replace(/\s*initial=\{[^}]+\}/g, '');
content = content.replace(/\s*animate=\{[^}]+\}/g, '');
content = content.replace(/\s*whileInView=\{[^}]+\}/g, '');
content = content.replace(/\s*transition=\{[^}]+\}/g, '');
content = content.replace(/\s*viewport=\{[^}]+\}/g, '');
content = content.replace(/div}}}/g, 'div');
content = content.replace(/div}}/g, 'div');
content = content.replace(/p}}}}/g, 'p');
content = content.replace(/p}}}/g, 'p');
content = content.replace(/h3}}}/g, 'h3');

fs.writeFileSync(filePath, content);
console.log('Removed motion from Rules.tsx');
