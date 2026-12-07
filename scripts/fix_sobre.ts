import fs from 'fs';

const filePath = 'src/pages/Sobre.tsx';
let content = fs.readFileSync(filePath, 'utf8');

content = content.replace(/div}}}/g, 'div');
content = content.replace(/div}}/g, 'div');
content = content.replace(/p}}}}/g, 'p');
content = content.replace(/p}}}/g, 'p');

fs.writeFileSync(filePath, content);
console.log('Fixed Sobre.tsx');
