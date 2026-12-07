import fs from 'fs';

process.chdir('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub');

// 1. PATCH src/pages/Sobre.tsx
let sobre = fs.readFileSync('src/pages/Sobre.tsx', 'utf8');

const oldImpactPhraseBlock = `// Componente para a Frase de Impacto
const ImpactPhrase = ({ 
  text, 
  subtitle, 
  bgImage, 
  animate = true 
}: { 
  text: string; 
  subtitle?: string; 
  bgImage?: string; 
  animate?: boolean; 
}) => {
  const parts = text.split('\\n');

  return (
    <div className="relative w-full py-24 md:py-36 border-y border-white/10 flex items-center justify-center px-4 overflow-hidden bg-[#020202]">
       {/* Background Image with elegant overlay */}
       {bgImage && (
         <div className="absolute inset-0 z-0">
           <img 
             src={bgImage} 
             alt="" 
             className="w-full h-full object-cover opacity-30" 
           />
           <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black z-10" />
         </div>
       )}

       {/* Background animado que se move */}
       {animate && (
         <motion.div
           className="absolute inset-0 opacity-20 z-10 pointer-events-none"
           animate={{
             backgroundPosition: ['0% 0%', '100% 100%', '0% 0%'],
             scale: [1, 1.05, 1],
           }}
           transition={{
             duration: 20,
             ease: "linear",
             repeat: Infinity
           }}
           style={{
             backgroundImage: 'radial-gradient(circle at center, #ff4d00 0%, transparent 60%), radial-gradient(circle at 100% 100%, #1a0800 0%, transparent 60%)',
             backgroundSize: '200% 200%'
           }}
         />
       )}
       
       <motion.div
         className="text-center max-w-5xl mx-auto relative z-20 flex flex-col items-center gap-3"
         initial={{ scale: 0.95, opacity: 0 }}
         whileInView={{ scale: 1, opacity: 1 }}
         transition={{ duration: 1.0, ease: "easeOut" }}
         viewport={{ once: true }}
       >
          <motion.h2 
            initial={{ y: 30, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
            className="font-alfa font-bold text-4xl md:text-6xl lg:text-8xl text-white tracking-tighter drop-shadow-[0_0_20px_rgba(255,255,255,0.1)] cursor-default leading-none uppercase"
          >
             {parts[0]}
          </motion.h2>
          {parts.length > 1 && (
            <motion.h2 
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              viewport={{ once: true }}
              className="font-alfa font-bold text-4xl md:text-6xl lg:text-8xl text-[#ff4d00] tracking-tighter title-glow-hover cursor-default mt-2 drop-shadow-[0_0_25px_rgba(255,77,0,0.6)] leading-none uppercase"
            >
               {parts[1]}
            </motion.h2>
          )}

          {subtitle && (
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              viewport={{ once: true }}
              className="font-oswald text-gray-400 text-sm md:text-base lg:text-lg uppercase tracking-[0.25em] mt-6 max-w-xl text-center"
            >
              {subtitle}
            </motion.p>
          )}
       </motion.div>
    </div>
  );
};`;

const newImpactPhraseBlock = `// Efeito Máquina de Escrever para a Frase de Impacto
const TypewriterText = ({ text }: { text: string }) => {
  const [displayedIndex, setDisplayedIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setDisplayedIndex(0);
    setIsDeleting(false);
  }, [text]);

  useEffect(() => {
    let timer: any;
    const cleanText = text.trim();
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
  }, [displayedIndex, isDeleting, text]);

  const currentString = text.trim().slice(0, displayedIndex);

  return (
    <span className="relative inline-block whitespace-pre-wrap leading-tight">
      {currentString}
      <span className="inline-block w-2.5 md:w-3.5 h-[0.85em] bg-[#ff4d00] ml-2 align-middle animate-pulse shadow-[0_0_15px_#ff4d00]"></span>
    </span>
  );
};

// Componente para a Frase de Impacto com Luzes em Movimento e Fonte dos Títulos (Oswald)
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
    <div className="relative w-full py-24 md:py-36 border-y border-white/10 flex items-center justify-center px-4 overflow-hidden bg-[#030303]">
       {/* Feixes de luzes dinâmicos passando no fundo (Sweeping Club Lights) */}
       <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          {/* Feixe 1: luz ampla atravessando da esquerda para a direita */}
          <div className="absolute -inset-y-24 -left-1/2 w-3/4 opacity-30 bg-gradient-to-r from-transparent via-[#ff4d00]/30 to-transparent transform -skew-x-20 animate-light-beam-1 blur-3xl"></div>

          {/* Feixe 2: luz âmbar em contra-fluxo mais lenta */}
          <div className="absolute -inset-y-24 -right-1/2 w-2/3 opacity-25 bg-gradient-to-r from-transparent via-[#ff8800]/25 to-transparent transform skew-x-20 animate-light-beam-2 blur-3xl"></div>

          {/* Spotlights focais pulsando em movimento */}
          <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-80 h-80 rounded-full bg-[#ff4d00]/15 blur-[100px] animate-club-spotlight"></div>
          <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-96 h-96 rounded-full bg-[#ff3300]/10 blur-[110px] animate-club-spotlight-alt"></div>
          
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

       <div className="text-center max-w-5xl mx-auto relative z-20 flex flex-col items-center gap-4">
          <h2 className="font-oswald font-bold text-3xl sm:text-5xl md:text-6xl lg:text-7xl text-white tracking-wider drop-shadow-[0_4px_30px_rgba(255,77,0,0.6)] cursor-default leading-tight uppercase max-w-4xl px-4 min-h-[1.4em]">
             <TypewriterText text={text} />
          </h2>

          {subtitle && (
            <p className="font-oswald text-gray-300 text-sm md:text-base lg:text-lg uppercase tracking-[0.25em] mt-4 max-w-xl text-center">
              {subtitle}
            </p>
          )}
       </div>
    </div>
  );
};`;

if (sobre.includes(oldImpactPhraseBlock)) {
  sobre = sobre.replace(oldImpactPhraseBlock, newImpactPhraseBlock);
  fs.writeFileSync('src/pages/Sobre.tsx', sobre, 'utf8');
  console.log('✓ src/pages/Sobre.tsx updated with TypewriterText, Oswald font and moving club lights');
} else {
  console.warn('⚠️ oldImpactPhraseBlock not matched directly, checking replacement via regex');
  sobre = sobre.replace(
    /\/\/ Componente para a Frase de Impacto[\s\S]*?export function Sobre\(\)/,
    `${newImpactPhraseBlock}\n\nexport function Sobre()`
  );
  fs.writeFileSync('src/pages/Sobre.tsx', sobre, 'utf8');
  console.log('✓ src/pages/Sobre.tsx updated via regex');
}

// 2. PATCH src/index.css com as animações de luzes
let css = fs.readFileSync('src/index.css', 'utf8');

const lightAnimationStyles = `
/* Animação de luzes passando no fundo (Sweeping Club Lights) */
@keyframes lightBeam1 {
  0% { transform: translateX(-150%) skewX(-20deg); opacity: 0; }
  20% { opacity: 0.4; }
  80% { opacity: 0.4; }
  100% { transform: translateX(350%) skewX(-20deg); opacity: 0; }
}

@keyframes lightBeam2 {
  0% { transform: translateX(150%) skewX(20deg); opacity: 0; }
  20% { opacity: 0.3; }
  80% { opacity: 0.3; }
  100% { transform: translateX(-350%) skewX(20deg); opacity: 0; }
}

@keyframes clubSpotlight {
  0%, 100% { transform: translate(-30%, -20%) scale(1); opacity: 0.15; }
  50% { transform: translate(30%, 20%) scale(1.35); opacity: 0.35; }
}

@keyframes clubSpotlightAlt {
  0%, 100% { transform: translate(25%, 25%) scale(1.25); opacity: 0.25; }
  50% { transform: translate(-25%, -25%) scale(0.9); opacity: 0.10; }
}

.animate-light-beam-1 {
  animation: lightBeam1 7s ease-in-out infinite;
  will-change: transform, opacity;
}

.animate-light-beam-2 {
  animation: lightBeam2 9s ease-in-out infinite 2.5s;
  will-change: transform, opacity;
}

.animate-club-spotlight {
  animation: clubSpotlight 6s ease-in-out infinite alternate;
  will-change: transform, opacity;
}

.animate-club-spotlight-alt {
  animation: clubSpotlightAlt 8s ease-in-out infinite alternate;
  will-change: transform, opacity;
}
`;

if (!css.includes('animate-light-beam-1')) {
  css += '\n' + lightAnimationStyles;
  fs.writeFileSync('src/index.css', css, 'utf8');
  console.log('✓ src/index.css updated with light animations');
} else {
  console.log('src/index.css already has light animations');
}
