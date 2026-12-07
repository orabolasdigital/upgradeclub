import React, { useEffect, useState } from 'react';
import { SEO } from '../components/seo/SEO';
import { motion } from 'framer-motion';
import { collection, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import confetti from 'canvas-confetti';
import { UPGRADE_CLUB_COMPANY_INFO, calculateCompanyAgeYears, resolveOfficialOpeningDate } from '../data/companyInfo';

const RODRIGO_CAMILO_IMAGE = 'https://static.wixstatic.com/media/02c8e0_5fcb275076e74ac7ad00f2ec9daa5b66~mv2.png';

interface Space {
  name: string;
  description: string;
  image: string;
}

interface TeamMember {
  name: string;
  role: string;
  description: string;
  image: string;
}

interface SobreConfig {
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  seoImage?: string;
  ogTitle?: string;
  ogDescription?: string;
  seoNoindex?: boolean;
  introText1: string;
  introText2: string;
  historyTitle: string;
  historyText: string;
  historyImage: string;
  discreteTitle: string;
  discreteText: string;
  discreteImage: string | string[];
  legacyTitle: string;
  legacyText: string;
  impactPhrase: string;
  impactSubtitle?: string;
  impactBgImage?: string;
  impactAnimate?: boolean;
  openingDate: string;
  spacesTitle: string;
  spaces: Space[];
  teamTitle: string;
  teamSubtitle: string;
  team: TeamMember[];
}

const DEFAULT_CONFIG: SobreConfig = {
  seoTitle: 'Sobre | Upgrade Club',
  seoDescription: 'Conheça o Upgrade Club: sex club moderno, seguro e higiênico em São Paulo com 400m², labirinto cruising, 4 slings, equipamentos BDSM, Upgrade Boys e festas temáticas.',
  seoKeywords: 'upgrade club, sex club são paulo, cruising bar, fetiche, upgrade boys, clube gay sp',
  introText1: 'O Upgrade Club é um sex club com ambiente pensado em proporcionar prazer e realizar fetiches. Moderno, seguro e higiênico, é o local ideal para fodas sem compromisso, fazer amizades e quem sabe encontrar o boy sacana que você sempre quis.',
  introText2: 'Eleito o melhor sex club no Guia Gay São Paulo, une estrutura completa de 400m², programação eclética e noites temáticas com foco total em liberdade, discrição e conforto.',
  historyTitle: 'NOSSA HISTÓRIA E CONCEITO',
  historyText: 'Inaugurado em 2009 e eleito o melhor sex club no Guia Gay São Paulo, o Upgrade Club consolidou-se como referência em São Paulo para homens gays e bi maiores de 18 anos que buscam viver seus desejos e fetiches sem tabus, em um espaço moderno, seguro e higiênico.\n\nFomos pioneiros ao introduzir o conceito de Boys Interativos (Upgrade Boys), inspirado nas festas europeias “GUYS GO CRAZY”, onde o elenco de boys do clube faz apresentações e dá aquele esquenta para apimentar as noites.\n\nNossa programação é eclética e pensada para dar espaço a diversos públicos: contamos com noites temáticas fixas durante a semana e festas com temáticas variadas às sextas e sábados, acesse a agenda e fique por dentro da programação.',
  historyImage: 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg',
  discreteTitle: '400M² DE ESTRUTURA, DISCRIÇÃO E PRAZER',
  discreteText: 'São 400m² com ambientes amplos, arejados e climatizados, projetados para oferecer segurança, discrição e conforto do início ao fim da sua visita.\n\nNossa estrutura reúne bar completo, fumódromo, lounge com TVs, vestiário com armários individuais, chuveiros e duchas higiênicas, além de um completo labirinto cruising (darkroom) equipado com camão, pissing zone, 4 slings e equipamentos BDSM para você explorar seus fetiches com total liberdade.',
  discreteImage: [
    'https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg',
    'https://static.wixstatic.com/media/02c8e0_b4dc28b2a5c44268b8099fa9708a3363~mv2.jpg',
    'https://static.wixstatic.com/media/02c8e0_b492c3b4949345cc86a7195f6092d712~mv2.jpg'
  ],
  legacyTitle: '',
  legacyText: '',
  impactPhrase: 'Sem Patrulhamento\nViva o Prazer',
  impactSubtitle: '',
  impactBgImage: '',
  impactAnimate: false,
  openingDate: UPGRADE_CLUB_COMPANY_INFO.openingDateISO,
  spacesTitle: 'OS ESPAÇOS',
  spaces: [
      { name: 'BAR E FUMÓDROMO', description: 'Bar completo com drinks, cervejas e ambiente climatizado, além de fumódromo amplo e arejado para socializar.', image: 'https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg' },
      { name: 'LOUNGE E TVs', description: 'Espaço confortável com TVs, loja e clima convidativo para quebrar o gelo, fazer amizades e entrar no clima da noite.', image: 'https://static.wixstatic.com/media/02c8e0_b492c3b4949345cc86a7195f6092d712~mv2.jpg' },
      { name: 'LABIRINTO CRUISING (4 SLINGS & BDSM)', description: 'Darkroom completo com labirinto cruising, camão, pissing zone, 4 slings e equipamentos BDSM.', image: 'https://static.wixstatic.com/media/02c8e0_b4dc28b2a5c44268b8099fa9708a3363~mv2.jpg' },
      { name: 'VESTIÁRIO E DUCHAS', description: 'Vestiário equipado com armários individuais com chave, chuveiros e duchas higiênicas para seu conforto.', image: 'https://static.wixstatic.com/media/02c8e0_71a3f0104a9c44cabd0ef65fe5d4114c~mv2.jpg' },
  ],
  teamTitle: 'QUEM FAZ A UPGRADE CLUB',
  teamSubtitle: 'Conheça quem lidera o clube e cuida do seu atendimento digital antes mesmo de você cruzar a porta.',
  team: [
      { name: 'RODRIGO CAMILO', role: 'PROPRIETÁRIO', description: 'À frente da direção do Upgrade Club, conduzindo a evolução da casa como o melhor sex club de São Paulo com foco em estrutura, liberdade e experiências fetichistas.', image: RODRIGO_CAMILO_IMAGE },
      { name: 'UEL GAMA', role: 'ASSISTENTE VIRTUAL', description: 'Responsável pelo atendimento digital do clube, tirando dúvidas sobre festas, ingressos antecipados, promoções e orientações para sua visita.', image: 'https://static.wixstatic.com/media/02c8e0_e9877defceb0441da3b0ed92ba454b59~mv2.png' }
  ]
};

// Constante da Idade calculada pela data de abertura do CNPJ (26/02/2009)
const calculateAge = (openingDate?: string) => calculateCompanyAgeYears(openingDate);

// Componente estático para a Frase de Impacto em duas linhas na fonte primária sobre fundo degradê azul -> vermelho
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
  const clean = (text || '').replace(/^["'“”«»]+|["'“”«»]+$/g, '').trim();
  const rawLines = clean.includes('\n')
    ? clean.split('\n').map(l => l.trim()).filter(Boolean)
    : clean.split(/\.\s+/).map(l => l.replace(/\.$/, '').trim()).filter(Boolean);
  const line1 = rawLines[0] || 'Sem Patrulhamento';
  const line2 = rawLines.slice(1).join(' ') || 'Viva o Prazer';

  return (
    <div className="relative w-full py-12 md:py-16 border-y border-white/15 flex items-center justify-center px-4 overflow-hidden bg-gradient-to-br from-[#1c1a8f] via-[#701254] to-[#d10a0a]">
       {bgImage && (
         <div className="absolute inset-0 z-0 pointer-events-none opacity-15 mix-blend-overlay">
           <img 
             src={bgImage} 
             alt="" 
             className="w-full h-full object-cover" 
           />
         </div>
       )}

       <div className="text-center w-full max-w-7xl mx-auto relative z-20 flex flex-col items-center justify-center">
          <h2 className="font-alfa font-normal text-3xl sm:text-5xl md:text-6xl lg:text-7xl text-white tracking-wider leading-[1.08] uppercase flex flex-col items-center gap-2 md:gap-3 drop-shadow-[0_2px_14px_rgba(0,0,0,0.4)]">
             <span className="font-alfa font-normal text-white">{line1}</span>
             <span className="font-alfa font-normal text-white">{line2}</span>
          </h2>

          {subtitle && (
            <p className="font-oswald text-white/90 text-xs sm:text-sm md:text-base uppercase tracking-[0.25em] mt-4 max-w-xl text-center">
              {subtitle}
            </p>
          )}
       </div>
    </div>
  );
};

export function Sobre() {
  const [config, setConfig] = useState<SobreConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);

  const age = calculateAge(config.openingDate);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const duration = 2000;
    let startTime: number | null = null;
    const animate = (time: number) => {
      if (!startTime) startTime = time;
      const progress = time - startTime;
      const current = Math.min(Math.floor((progress / duration) * age), age);
      setCount(current);
      if (progress < duration) {
        requestAnimationFrame(animate);
      } else {
        setCount(age);
      }
    };
    requestAnimationFrame(animate);
  }, [age]);

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchData = async () => {
      try {
        const docRef = doc(db, 'settings', 'sobre_config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as SobreConfig;
          
          if (data.historyImage && (data.historyImage.includes('/images/@rgbarclub') || data.historyImage.includes('unsplash.com') || data.historyImage.includes('c90f85f3ee824087b9ceecf8f898c700'))) {
             data.historyImage = 'https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png';
          }
          if (data.discreteImage && !Array.isArray(data.discreteImage) && data.discreteImage.includes('/images/@rgbarclub')) {
             data.discreteImage = [
                'https://static.wixstatic.com/media/02c8e0_315abb343fa74b1dae3922ea8364d6af~mv2.png',
                'https://static.wixstatic.com/media/02c8e0_2fb0db76e43c4895a48a66a2f3b5aa6e~mv2.png',
                'https://static.wixstatic.com/media/02c8e0_c30174535e184b948c2e19308f081809~mv2.png'
             ];
          }
          data.openingDate = resolveOfficialOpeningDate(data.openingDate);

          if (data.team) {
              data.team = data.team.map(member => {
                  if (member.name?.toUpperCase().includes('RODRIGO CAMILO') && !member.image) {
                      member.image = RODRIGO_CAMILO_IMAGE;
                  } else if (member.image && member.image.includes('anderson')) member.image = 'https://static.wixstatic.com/media/02c8e0_81be3184fe70431095ba6d6100713ea3~mv2.png';
                  else if (member.image && member.image.includes('marcelo')) member.image = 'https://static.wixstatic.com/media/02c8e0_47958aeb77974790b407fb4e8dbc991e~mv2.png';
                  else if (member.image && member.image.includes('rick')) member.image = 'https://static.wixstatic.com/media/02c8e0_00bf771362cf4af1a8dfe92399626435~mv2.png';
                  return member;
              });
          }
          if (data.spaces) {
              data.spaces = data.spaces.map(space => {
                  if (space.image && space.image.includes('barsocial')) space.image = 'https://static.wixstatic.com/media/02c8e0_e88b81dc357943d0b27b38d3876e5c54~mv2.png';
                  else if (space.image && space.image.includes('loungeprive')) space.image = 'https://static.wixstatic.com/media/02c8e0_d4b76df9a44944b2af8d31518f8e0258~mv2.png';
                  else if (space.image && space.image.includes('arenasling')) space.image = 'https://static.wixstatic.com/media/02c8e0_a30647cbf2bd4999ab5ab7e1b9bbf5cb~mv2.png';
                  else if (space.image && space.image.includes('arenahard')) space.image = 'https://static.wixstatic.com/media/02c8e0_7431c4f51e5f410aba0dae3b6ebf4e66~mv2.png';
                  return space;
              });
          }

          setConfig({ ...DEFAULT_CONFIG, ...data });
        }
      } catch (error) {
        console.error("Erro ao carregar configurações da página sobre:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    const today = new Date();
    // 1 = Fevereiro (0-indexado) — Data de abertura CNPJ: 26/02/2009
    if (today.getMonth() === 1 && today.getDate() === 26) {
        const duration = 5 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000, colors: ['#d10a0a', '#ffffff', '#eab308'] };

        const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

        const interval: any = setInterval(function() {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
            confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
        }, 250);
    }
  }, []);

  if (loading) {
     return (
        <div className="min-h-screen bg-black flex items-center justify-center text-[#d10a0a] font-oswald uppercase tracking-widest">
           Carregando...
        </div>
     );
  }

  // Helper para preservar as quebras de linha do texto (Markdown simplificado)
  const formatText = (text: string) => {
      if (!text) return null;
      return text.split('\n').map((item, key) => {
          return <span key={key}>{item}<br/></span>
      });
  };

  return (
    <>
      <SEO 
        title={config.seoTitle || "Sobre | Upgrade Club"}
        description={config.seoDescription}
        keywords={config.seoKeywords}
        image={config.seoImage}
        ogTitle={config.ogTitle}
        noindex={config?.seoNoindex || false}
         ogDescription={config.ogDescription}
      />

      <div className="w-full bg-[#050505] min-h-screen text-white overflow-hidden">
        
        {/* HEADER ESPAÇO */}
        <div className="pt-10 md:pt-20"></div>

        {/* LOGO TITLE - INSPIRADO NO DESIGN */}
        <div
          className="w-full flex justify-center mb-10 mt-10 md:mt-0"
        >
            <h1 className="font-alfa text-4xl md:text-6xl text-[#d10a0a] uppercase tracking-tighter text-center max-w-4xl px-4 drop-shadow-[0_0_20px_rgba(209, 10, 10,0.3)] flex flex-col items-center">
                UPGRADE CLUB
                <span className="font-alfa text-white mt-1 text-3xl md:text-5xl tracking-tighter">{count} ANOS</span>
            </h1>
        </div>

        {/* INTRO TEXTS */}
        <div className="w-full max-w-[900px] mx-auto px-4 md:px-8 mb-20 md:mb-28 text-center flex flex-col gap-6">
            <p
              className="font-oswald text-gray-200 text-lg md:text-xl font-light tracking-wide uppercase leading-relaxed"
            >
                {config.introText1}
            </p>
            <p
              className="font-barlow text-gray-400 text-base md:text-lg italic"
            >
                {config.introText2}
            </p>
        </div>

        {/* HISTÓRIA (IMAGEM ESQUERDA, TEXTO DIREITA) */}
        <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 mb-24 md:mb-32">
            <div className="flex flex-col lg:flex-row gap-10 lg:gap-12 items-center">
                <div
                   className="w-full lg:w-[46%] p-2 border border-white/10 bg-black"
                >
                    <div className="relative aspect-[4/3] overflow-hidden group">
                       <img src={config.historyImage || ''} alt="Entrada e Escadaria do Upgrade Club" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />
                    </div>
                </div>
                
                <div
                   className="w-full lg:w-[54%] flex flex-col text-left"
                >
                    <div className="flex items-center gap-2.5 mb-5">
                        <i className="ph ph-clock-counter-clockwise text-xl md:text-2xl text-[#d10a0a] shrink-0"></i>
                        <h2 className="font-alfa font-normal text-[13px] min-[400px]:text-[15px] sm:text-lg md:text-xl lg:text-[17px] xl:text-[21px] text-[#d10a0a] uppercase tracking-wide whitespace-nowrap">{config.historyTitle}</h2>
                    </div>
                    <p className="font-barlow text-gray-300 text-base md:text-lg leading-relaxed text-justify">
                        {formatText(config.historyText)}
                    </p>
                </div>
            </div>
        </div>

        {/* DISCRETO (TEXTO ESQUERDA, IMAGEM DIREITA) */}
        <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 mb-24 md:mb-32">
            <div className="flex flex-col-reverse lg:flex-row gap-10 lg:gap-12 items-center">
                <div
                   className="w-full lg:w-[54%] flex flex-col text-left"
                >
                    <div className="flex items-center gap-2.5 mb-5">
                        <i className="ph ph-shield-check text-xl md:text-2xl text-[#d10a0a] shrink-0"></i>
                        <h2 className="font-alfa font-normal text-[11.5px] min-[400px]:text-[13px] sm:text-lg md:text-xl lg:text-[17px] xl:text-[21px] text-[#d10a0a] uppercase tracking-wide whitespace-nowrap">{config.discreteTitle}</h2>
                    </div>
                    <p className="font-barlow text-gray-300 text-base md:text-lg leading-relaxed text-justify">
                        {formatText(config.discreteText)}
                    </p>
                </div>

                <div
                   className="w-full lg:w-[46%] flex flex-col gap-4"
                >
                    {Array.isArray(config.discreteImage) ? (
                        <div className="grid grid-cols-2 gap-2">
                           <div className="col-span-2 relative aspect-[2/1] overflow-hidden group p-1 border border-[#d10a0a]/30 bg-black">
                               <img src={config.discreteImage[0]} alt="Bar do Upgrade Club" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />
                           </div>
                           <div className="relative aspect-[4/3] overflow-hidden group p-1 border border-[#d10a0a]/30 bg-black">
                               <img src={config.discreteImage[1]} alt="Labirinto Cruising e Darkroom do Upgrade Club" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />
                           </div>
                           <div className="relative aspect-[4/3] overflow-hidden group p-1 border border-[#d10a0a]/30 bg-black">
                               <img src={config.discreteImage[2]} alt="Lounge do Upgrade Club" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />
                           </div>
                        </div>
                    ) : (
                        <div className="p-2 border border-[#d10a0a]/30 bg-black">
                            <div className="relative aspect-[4/3] overflow-hidden group">
                               <img src={config.discreteImage || ''} alt="Estrutura do Upgrade Club" className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700" />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* FRASE DE IMPACTO */}
        {config.impactPhrase && (
            <ImpactPhrase 
              text={config.impactPhrase} 
              subtitle={config.impactSubtitle}
              bgImage={config.impactBgImage}
              animate={false}
            />
        )}

        {/* QUEM FAZ A UPGRADE CLUB */}
        {config.team && config.team.length > 0 && (
          <div className="w-full bg-[#0A0A0A] border-t border-white/5 py-24 md:py-32">
            <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 text-center">
                <div className="flex justify-center items-center gap-2.5 mb-6">
                    <i className="ph ph-users-three text-xl md:text-2xl text-[#d10a0a] shrink-0"></i>
                    <h2 className="font-alfa font-normal text-[15px] min-[400px]:text-lg sm:text-xl md:text-2xl xl:text-[26px] text-[#d10a0a] uppercase tracking-wide whitespace-nowrap">{config.teamTitle}</h2>
                </div>
                {config.teamSubtitle && (
                   <p className="font-barlow text-gray-400 text-lg max-w-3xl mx-auto mb-16 italic">
                      {config.teamSubtitle}
                   </p>
                )}

                <div className="w-full flex justify-center">
                    <div className="flex flex-wrap justify-center items-start gap-10 md:gap-16 max-w-4xl mx-auto w-full" id="teamScroll">
                       {config.team.map((member, idx) => (
                          <div 
                             key={idx}
                             className="flex flex-col items-center w-full max-w-[300px] pb-4"
                          >
                             <div className="w-56 aspect-[3/4] md:w-64 md:aspect-[3/4] rounded-sm overflow-hidden mb-6 border-4 border-[#111] group relative">
                                {member.image ? (
                                   <img src={member.image} alt={member.name} className="w-full h-full object-cover transition-all duration-500 group-hover:scale-105" />
                                ) : (
                                   <div className="w-full h-full bg-[#111] flex items-center justify-center text-gray-700">
                                       <i className="ph ph-user text-5xl"></i>
                                   </div>
                                )}
                                <div className="absolute inset-0 ring-2 ring-[#d10a0a] scale-[1.02] opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                             </div>
                             
                             <h3 className="font-oswald font-bold text-2xl text-white uppercase tracking-wider mb-2">{member.name}</h3>
                             <span className="font-oswald text-[#d10a0a] text-sm tracking-widest uppercase mb-4">{member.role}</span>
                             <p className="font-barlow text-gray-400 text-sm leading-relaxed text-center">
                                 {member.description}
                             </p>
                          </div>
                       ))}
                    </div>
                </div>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
