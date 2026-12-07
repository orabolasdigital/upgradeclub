import fs from 'fs';

process.chdir('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub');

let sobre = fs.readFileSync('src/pages/Sobre.tsx', 'utf8');

// 1. Nossa História: remover grayscale e overlay bg-black/30
sobre = sobre.replace(
  '<img src={config.historyImage || null} alt="História do RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\n                       <div className="absolute inset-0 bg-black/30 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.historyImage || null} alt="História do RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);

// Fallback caso CRLF
sobre = sobre.replace(
  '<img src={config.historyImage || null} alt="História do RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\r\n                       <div className="absolute inset-0 bg-black/30 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.historyImage || null} alt="História do RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);

// 2. Discreto por Fora: remover grayscale e overlays bg-[#ff4d00]/10
sobre = sobre.replace(
  '<img src={config.discreteImage[0]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\n                               <div className="absolute inset-0 bg-[#ff4d00]/10 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.discreteImage[0]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);
sobre = sobre.replace(
  '<img src={config.discreteImage[0]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\r\n                               <div className="absolute inset-0 bg-[#ff4d00]/10 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.discreteImage[0]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);

sobre = sobre.replace(
  '<img src={config.discreteImage[1]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\n                               <div className="absolute inset-0 bg-[#ff4d00]/10 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.discreteImage[1]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);
sobre = sobre.replace(
  '<img src={config.discreteImage[1]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\r\n                               <div className="absolute inset-0 bg-[#ff4d00]/10 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.discreteImage[1]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);

sobre = sobre.replace(
  '<img src={config.discreteImage[2]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\n                               <div className="absolute inset-0 bg-[#ff4d00]/10 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.discreteImage[2]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);
sobre = sobre.replace(
  '<img src={config.discreteImage[2]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\r\n                               <div className="absolute inset-0 bg-[#ff4d00]/10 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.discreteImage[2]} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);

sobre = sobre.replace(
  '<img src={config.discreteImage || \'\'} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\n                               <div className="absolute inset-0 bg-[#ff4d00]/10 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.discreteImage || \'\'} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);
sobre = sobre.replace(
  '<img src={config.discreteImage || \'\'} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700 grayscale group-hover:grayscale-0" />\r\n                               <div className="absolute inset-0 bg-[#ff4d00]/10 group-hover:bg-transparent transition-colors duration-500"></div>',
  '<img src={config.discreteImage || \'\'} alt="Discrição RG" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />'
);

// 3. Quem Faz o RG (Equipe): remover grayscale
sobre = sobre.replace(
  '<img src={member.image} alt={member.name} className="w-full h-full object-cover grayscale transition-all duration-500 group-hover:grayscale-0 group-hover:scale-105" />',
  '<img src={member.image} alt={member.name} className="w-full h-full object-cover transition-all duration-500 group-hover:scale-105" />'
);

// Garantia genérica: remover qualquer grayscale residual em Sobre.tsx
sobre = sobre.replace(/\bgrayscale\b\s*/g, '');
sobre = sobre.replace(/\bgroup-hover:grayscale-0\b\s*/g, '');

fs.writeFileSync('src/pages/Sobre.tsx', sobre, 'utf8');
console.log('✓ src/pages/Sobre.tsx updated to display full native color images without grayscale or color overlays');
