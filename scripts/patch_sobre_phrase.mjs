import fs from 'fs';
import path from 'path';

const filePath = path.resolve('src/pages/Sobre.tsx');
let content = fs.readFileSync(filePath, 'utf-8');

// 1. Atualizar DEFAULT_CONFIG.impactPhrase
content = content.replace(
  "impactPhrase: 'O que se faz aqui, \\nfica aqui',",
  "impactPhrase: 'O QUE ACONTECE AQUI, FICA AQUI.',"
);

// 2. Atualizar TypewriterText para sanitizar aspas e garantir whitespace-nowrap
const oldTypewriterRegex = /\/\/ Efeito Máquina de Escrever para a Frase de Impacto[\s\S]*?const ImpactPhrase =/m;

const newTypewriterAndImpact = `// Efeito Máquina de Escrever para a Frase de Impacto
const TypewriterText = ({ text }: { text: string }) => {
  const [displayedIndex, setDisplayedIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  // Remove aspas do início e do fim caso existam
  const cleanText = (text || '').replace(/^["'“”«»]+|["'“”«»]+$/g, '').trim();

  useEffect(() => {
    setDisplayedIndex(0);
    setIsDeleting(false);
  }, [cleanText]);

  useEffect(() => {
    let timer: any;
    const targetLength = cleanText.length;

    if (!isDeleting) {
      if (displayedIndex < targetLength) {
        timer = setTimeout(() => {
          setDisplayedIndex(prev => prev + 1);
        }, 75);
      } else {
        // Pausa de leitura antes de reiniciar
        timer = setTimeout(() => {
          setIsDeleting(true);
        }, 4500);
      }
    } else {
      if (displayedIndex > 0) {
        timer = setTimeout(() => {
          setDisplayedIndex(prev => prev - 1);
        }, 35);
      } else {
        timer = setTimeout(() => {
          setIsDeleting(false);
        }, 600);
      }
    }

    return () => clearTimeout(timer);
  }, [displayedIndex, isDeleting, cleanText]);

  const currentString = cleanText.slice(0, displayedIndex);

  return (
    <span className="relative inline-block whitespace-nowrap leading-none tracking-wider">
      {currentString}
      <span className="inline-block w-2 sm:w-2.5 md:w-3.5 h-[0.8em] bg-[#ff4d00] ml-1.5 md:ml-2 align-baseline animate-pulse shadow-[0_0_15px_#ff4d00]"></span>
    </span>
  );
};

// Componente para a Frase de Impacto com Luzes em Movimento e Faixa Estreita de Linha Única
const ImpactPhrase = ({ 
  text, 
  subtitle, 
  bgImage
}: { 
  text: string; 
  subtitle?: string; 
  bgImage?: string; 
  animate?: boolean; 
}) => {
  return (
    <div className="relative w-full py-10 md:py-14 border-y border-white/10 flex items-center justify-center px-4 overflow-hidden bg-[#030303]">
       {/* Feixes de luzes dinâmicos passando no fundo (Sweeping Club Lights) */}
       <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          {/* Feixe 1: luz ampla atravessando da esquerda para a direita */}
          <div className="absolute -inset-y-16 -left-1/2 w-3/4 opacity-30 bg-gradient-to-r from-transparent via-[#ff4d00]/30 to-transparent transform -skew-x-20 animate-light-beam-1 blur-3xl"></div>

          {/* Feixe 2: luz âmbar em contra-fluxo mais lenta */}
          <div className="absolute -inset-y-16 -right-1/2 w-2/3 opacity-25 bg-gradient-to-r from-transparent via-[#ff8800]/25 to-transparent transform skew-x-20 animate-light-beam-2 blur-3xl"></div>

          {/* Spotlights focais pulsando em movimento */}
          <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-72 h-72 rounded-full bg-[#ff4d00]/15 blur-[90px] animate-club-spotlight"></div>
          <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-80 h-80 rounded-full bg-[#ff3300]/10 blur-[100px] animate-club-spotlight-alt"></div>
          
          {/* Linhas luminosas nas bordas superior e inferior */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#ff4d00] to-transparent animate-pulse opacity-50"></div>
          <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#ff4d00] to-transparent animate-pulse opacity-50"></div>
       </div>

       {/* Background Image opcional com overlay */}
       {bgImage && (
         <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
           <img 
             src={bgImage} 
             alt="" 
             className="w-full h-full object-cover" 
           />
           <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black" />
         </div>
       )}

       <div className="text-center w-full max-w-7xl mx-auto relative z-20 flex flex-col items-center justify-center">
          <h2 className="font-oswald font-bold text-2xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl text-white tracking-wider drop-shadow-[0_4px_30px_rgba(255,77,0,0.6)] cursor-default leading-none uppercase w-full px-2 whitespace-nowrap overflow-hidden text-ellipsis flex items-center justify-center min-h-[1.2em]">
             <TypewriterText text={text} />
          </h2>

          {subtitle && (
            <p className="font-oswald text-gray-300 text-xs sm:text-sm md:text-base uppercase tracking-[0.25em] mt-3 max-w-xl text-center">
              {subtitle}
            </p>
          )}
       </div>
    </div>
  );
};`;

// Replace from typewriter comment to end of ImpactPhrase
const oldFullBlockRegex = /\/\/ Efeito Máquina de Escrever para a Frase de Impacto[\s\S]*?export function Sobre/m;
content = content.replace(oldFullBlockRegex, `${newTypewriterAndImpact}\n\nexport function Sobre`);

fs.writeFileSync(filePath, content, 'utf-8');
console.log('✅ Sobre.tsx atualizado com sucesso!');
