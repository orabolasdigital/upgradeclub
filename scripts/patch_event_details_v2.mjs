import fs from 'fs';

process.chdir('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub');

let content = fs.readFileSync('src/pages/EventDetails.tsx', 'utf8');

// 1. Adicionar getEventScheduleFormatted antes do return de EventDetails
const scheduleHelperCode = `
  const getEventScheduleFormatted = () => {
    let start = (event?.startTime || '').trim();
    let end = (event?.endTime || '').trim();

    if (!start && event?.time) {
      const timeMatch = event.time.match(/(\\d{1,2}(?::\\d{2}|h)?)/gi);
      if (timeMatch && timeMatch.length >= 1) {
        start = timeMatch[0];
        if (!end && timeMatch.length >= 2) {
          end = timeMatch[1];
        }
      }
    }

    start = start || '18:00';
    end = end || '23:00';

    const formatTimeItem = (t: string) => {
      const clean = t.toLowerCase().replace('h', '').trim();
      if (!clean.includes(':')) {
        return \`\${clean.padStart(2, '0')}:00\`;
      }
      const [h, m] = clean.split(':');
      return \`\${h.padStart(2, '0')}:\${(m || '00').padEnd(2, '0')}\`;
    };

    return \`\${formatTimeItem(start)} às \${formatTimeItem(end)}\`;
  };
`;

if (!content.includes('getEventScheduleFormatted')) {
  content = content.replace('const resolvedEventImage = sanitizeImageUrl', `${scheduleHelperCode}\n  const resolvedEventImage = sanitizeImageUrl`);
  console.log('✓ Added getEventScheduleFormatted helper');
}

// 2. Atualizar Hero section para ter altura auto e padding ajustado
content = content.replace(
  '<section className="relative w-full h-auto md:h-[100vh] min-h-[400px] md:min-h-[600px] flex flex-col items-center justify-center pt-[92px] pb-12 md:pt-24 md:pb-24 px-4 overflow-hidden shadow-[0_10px_60px_rgba(0,0,0,1)]">',
  '<section className="relative w-full h-auto min-h-[420px] md:min-h-[520px] flex flex-col items-center justify-center pt-[92px] pb-8 md:pt-24 md:pb-12 px-4 overflow-hidden shadow-[0_10px_60px_rgba(0,0,0,1)]">'
);

// 3. Atualizar Subtitle / Details com horário aumentado, frase correta e tag de frequência destacada
const oldSubtitleTarget = `{/* Subtitle / Details */}
          <p className="font-oswald text-gray-300 text-sm md:text-base uppercase tracking-widest text-center mb-8 bg-black/60 backdrop-blur-sm border border-white/10 py-3 px-6 rounded-md shadow-[0_0_20px_rgba(0,0,0,1)] flex flex-col md:flex-row items-center justify-center gap-2">
            <span>{event.time || event.startTime} às {event.endTime || '23:00'} | Entrada até {event.endTime ? parseInt(event.endTime.split(':')[0]) - 1 + ':00' : '22:00'}</span>
            <span className="hidden md:inline opacity-50 mx-2">|</span>
            <span className="text-rg-orange font-bold tracking-widest" style={{ color: event.color || '#ff4d00' }}>{frequencyText || new Date(passedDate || event.date || new Date()).toLocaleDateString('pt-BR', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          </p>`;

const newSubtitleReplacement = `{/* Subtitle / Details com horário aumentado e tag de frequência destacada */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-4 mb-8 bg-black/75 backdrop-blur-md border border-white/15 py-3.5 px-6 rounded-lg shadow-[0_4px_30px_rgba(0,0,0,0.8)]">
            <div className="flex flex-wrap items-center justify-center gap-2 text-white font-oswald uppercase tracking-wider">
              <i className="ph ph-clock text-xl md:text-2xl text-rg-orange shrink-0" style={{ color: event.color || '#ff4d00' }}></i>
              <span className="font-bold text-white text-base md:text-xl">
                {getEventScheduleFormatted()}
              </span>
              <span className="text-white/40 text-sm md:text-base mx-1 hidden sm:inline">•</span>
              <span className="text-gray-300 text-sm md:text-base normal-case tracking-normal">
                Entrada até 1 hora antes de fechar
              </span>
            </div>

            <span className="hidden md:inline text-white/30 text-lg">|</span>

            {/* Tag destacada com a frequência */}
            <div 
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs md:text-sm font-oswald uppercase font-bold tracking-widest shadow-md border"
              style={{
                backgroundColor: \`\${event.color || '#ff4d00'}25\`,
                borderColor: event.color || '#ff4d00',
                color: '#ffffff',
                boxShadow: \`0 0 15px \${event.color || '#ff4d00'}30\`
              }}
            >
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: event.color || '#ff4d00' }}></span>
              <span>{frequencyText || new Date(passedDate || event.date || new Date()).toLocaleDateString('pt-BR', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>`;

if (content.includes(oldSubtitleTarget)) {
  content = content.replace(oldSubtitleTarget, newSubtitleReplacement);
  console.log('✓ Replaced Subtitle / Details');
} else {
  console.warn('⚠️ oldSubtitleTarget not found directly, using regex replacement');
  content = content.replace(
    /\{\/\* Subtitle \/ Details \*\/\}[\s\S]*?\{frequencyText[\s\S]*?<\/p>/,
    newSubtitleReplacement
  );
}

// 4. Remover a seção "Informações da Noite" e ajustar a section de conteúdo para ficar bem próxima do botão
// Procurar a section com mt-[-180px] e a div Informações da Noite
const oldSectionStart = '<section className="w-full max-w-[1000px] mx-auto px-4 py-6 md:py-16 flex flex-col gap-6 md:gap-12 relative z-20 mt-6 md:mt-[-180px]">';
const newSectionStart = '<section className="w-full max-w-[1000px] mx-auto px-4 py-4 md:py-6 flex flex-col gap-6 md:gap-10 relative z-20 mt-2 md:mt-4">';

content = content.replace(oldSectionStart, newSectionStart);

// Remover o bloco Informações da Noite
const regexInformacoesDaNoite = /\{\/\* DETALHES DO EVENTO \(Ficha Técnica & Conteúdo do Evento Cadastrado\) \*\/\}[\s\S]*?\{\/\* Row 1: Included & Separated \*\/\}/;
if (regexInformacoesDaNoite.test(content)) {
  content = content.replace(regexInformacoesDaNoite, '{/* Row 1: Included & Separated */}');
  console.log('✓ Removed Informações da Noite block');
} else {
  console.warn('⚠️ regexInformacoesDaNoite did not match directly');
}

// 5. Aumentar fontes de descrição:
// 5a. Incluso e Pago à parte
content = content.replace(
  'font-barlow text-gray-400 text-sm md:text-base',
  'font-barlow text-gray-300 text-base md:text-lg'
);
content = content.replace(
  'font-barlow text-gray-400 text-sm md:text-base',
  'font-barlow text-gray-300 text-base md:text-lg'
);

// 5b. Entrada Antecipada (Checkout Section)
content = content.replace(
  'text-gray-400 font-barlow text-xs md:text-sm mt-1 md:mt-3 flex flex-col gap-1 md:gap-1.5 italic w-full text-center md:text-left',
  'text-gray-300 font-barlow text-sm md:text-base mt-2 md:mt-3 flex flex-col gap-1.5 md:gap-2 italic w-full text-center md:text-left'
);
content = content.replace(
  'text-gray-500 font-barlow text-[11px] md:text-xs mt-2 italic text-center md:text-left',
  'text-gray-400 font-barlow text-xs md:text-sm mt-2.5 italic text-center md:text-left'
);

// 5c. Estrutura do Clube
content = content.replace(
  'grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 font-barlow text-gray-400 text-sm md:text-base',
  'grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 font-barlow text-gray-200 text-base md:text-lg'
);

// 5d. Onde Estamos
content = content.replace(
  'grid grid-cols-1 font-barlow text-gray-400 text-sm md:text-base',
  'grid grid-cols-1 font-barlow text-gray-200 text-base md:text-lg'
);

// 5e. Avisos Importantes
content = content.replace(
  'grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 font-barlow text-gray-400 text-sm md:text-base',
  'grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 font-barlow text-gray-200 text-base md:text-lg'
);

// 5f. Restrições do Clube
content = content.replace(
  'grid grid-cols-1 md:grid-cols-3 gap-6 font-barlow text-gray-300 text-sm md:text-base',
  'grid grid-cols-1 md:grid-cols-3 gap-6 font-barlow text-gray-200 text-base md:text-lg'
);

// 6. Atualizar botão de Vantagens de Membros para redirecionar para /promocoes
content = content.replace(
  '<Link to="/membros" className="w-full flex items-center justify-center gap-3 border border-rg-orange/30 hover:border-rg-orange bg-rg-orange/5 hover:bg-rg-orange text-rg-orange hover:text-black font-alfa py-5 uppercase tracking-widest transition-all duration-300 shadow-lg">',
  '<Link to="/promocoes" className="w-full flex items-center justify-center gap-3 border border-rg-orange/30 hover:border-rg-orange bg-rg-orange/5 hover:bg-rg-orange text-rg-orange hover:text-black font-alfa py-5 uppercase tracking-widest transition-all duration-300 shadow-lg">'
);

fs.writeFileSync('src/pages/EventDetails.tsx', content, 'utf8');
console.log('✓ EventDetails.tsx successfully patched!');
