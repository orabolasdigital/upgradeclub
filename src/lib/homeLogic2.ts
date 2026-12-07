import { initHomeLogic } from './homeLogic';

export function runHomeLogic() {
  const w = window as any;
  initHomeLogic();

  const NOTICIAS_DB = [
      { 
          title: "Guia da Primeira Vez", 
          url: "/guias", 
          img: "/media/wix_1781725028862_zm73bs.png", 
          excerpt: "Tudo o que você precisa saber antes de visitar o clube pela primeira vez. Dicas práticas, regras de convivência e como aproveitar ao máximo.",
          portalLogo: "https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png",
          date: "GUIA OFICIAL",
          portalName: "RG Bar Club",
          portalColor: "#3b4cff"
      },
      { 
          title: "Código de Conduta e Sigilo", 
          url: "/guias", 
          img: "/media/wix_1781725028955_atmrp.png", 
          excerpt: "O que acontece aqui, fica aqui. Conheça as regras essenciais de respeito, sigilo e consentimento obrigatórios dentro do nosso espaço.",
          portalLogo: "https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png",
          date: "LEITURA OBRIGATÓRIA",
          portalName: "RG Bar Club",
          portalColor: "#d10a0a"
      },
      { 
          title: "Dicionário de Fetiches", 
          url: "/guias", 
          img: "/media/wix_1781725029001_oc3drq.png", 
          excerpt: "Leather, Gear, Scat, Piss, Pig e muito mais. Entenda os termos, códigos e dinâmicas das nossas noites temáticas para escolher a sua.",
          portalLogo: "https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png",
          date: "GUIA TEMÁTICO",
          portalName: "RG Bar Club",
          portalColor: "#3b4cff"
      },
      { 
          title: "RG Bar Club Quinta", 
          url: "https://www.guiagaysaopaulo.com.br/agenda/hot/rg-bar-club-quinta", 
          img: "/media/wix_1781725029058_4mtyg.png", 
          excerpt: "Confira a programação imperdível das quintas-feiras no RG Bar Club. Uma noite pensada para quem busca conexões reais e muita intensidade.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "12 MAR 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Fist Club", 
          url: "https://www.guiagaysaopaulo.com.br/agenda/hot/fist-club", 
          img: "/media/wix_1781725029146_kxdzl.png", 
          excerpt: "A noite exclusiva para os amantes e curiosos da prática. Saiba tudo sobre o encontro oficial da comunidade fisting no RG Bar.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "05 MAR 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Petplay", 
          url: "https://www.guiagaysaopaulo.com.br/agenda/hot/petplay", 
          img: "/media/wix_1781725029202_l15vhc.png", 
          excerpt: "Liberdade e instinto: conheça a festa dedicada ao universo petplay que está a agitar a cena underground paulistana.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "28 FEV 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Encontro BZR Pig Fetish", 
          url: "https://www.guiagaysaopaulo.com.br/agenda/hot/encontro-bzr-pig-fetish", 
          img: "/media/wix_1781725029297_v1dnzc.png", 
          excerpt: "O lema é prazer sem discriminação. Explore o fetiche pig no ambiente mais seguro e preparado de São Paulo.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "15 FEV 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Clube de sexo de São Paulo aluga consolos", 
          url: "https://www.guiagaysaopaulo.com.br/noticias/acontece/clube-de-sexo-de-sao-paulo-aluga-consolos.-tem-ate-de-40-cm", 
          img: "/media/wix_1781725029353_qluh2q.png", 
          excerpt: "Inovação no prazer: o clube inova ao oferecer um acervo impressionante para os frequentadores mais exigentes.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "02 FEV 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Prazer pig: clube de sexo tem festa de scat", 
          url: "https://www.guiagaysaopaulo.com.br/noticias/acontece/prazer-pig-clube-de-sexo-de-sao-paulo-tem-festa-de-scat", 
          img: "/media/wix_1781725029434_edgsd.png", 
          excerpt: "Atendendo a pedidos, o clube oficializa a sua noite dedicada a práticas extremas, garantindo infraestrutura e sigilo total.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "20 JAN 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Cena Leather de São Paulo é avaliada como positiva", 
          url: "https://www.guiagaysaopaulo.com.br/noticias//mesmo-restrita-cena-leather-de-sao-paulo-e-avaliada-como-positiva", 
          img: "/media/wix_1781725028862_zm73bs.png", 
          excerpt: "Uma análise aprofundada sobre a força e resistência da cultura do couro na noite e nos clubes fetichistas da capital.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "10 JAN 2026",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Leitores escolhem os melhores de 2014", 
          url: "https://www.guiagaysaopaulo.com.br/noticias//leitores-do-guia-gay-sao-paulo-escolhem-os-melhores-de-2014", 
          img: "/media/wix_1781725029498_v36mhb.png", 
          excerpt: "Relembre os destaques e os nomes que marcaram época na cena arco-íris, segundo a votação exclusiva do público.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "DEZ 2014",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Veja os melhores locais e eventos de 2015", 
          url: "https://www.guiagaysaopaulo.com.br/noticias//veja-os-melhores-locais-eventos-e-obras-lgbt-de-sao-paulo-em-2015", 
          img: "/media/wix_1781725028955_atmrp.png", 
          excerpt: "O roteiro definitivo com os clubes, bares e eventos que dominaram a cena paulistana num ano inesquecível.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "DEZ 2015",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      },
      { 
          title: "Vote no prêmio Melhores do Guia Gay", 
          url: "https://www.guiagaysaopaulo.com.br/noticias/acontece/vote-no-premio-melhores-2025-do-guia-gay-sao-paulo", 
          img: "/media/wix_1781725029001_oc3drq.png", 
          excerpt: "Participe e decida que nomes fizeram por merecer estar no topo de um dos maiores roteiros arco-íris do mundo.",
          portalLogo: "https://ui-avatars.com/api/?name=Guia+Gay&background=e81e85&color=fff&bold=true",
          date: "NOV 2025",
          portalName: "Guia Gay São Paulo",
          portalColor: "#e81e85"
      }
  ];

  w.renderNoticias = function() {
      const container = document.getElementById('noticiasScroll');
      if(!container) return;

      const defaultImg = "/media/wix_1781725028692_2z4obl.jpg";

      container.innerHTML = NOTICIAS_DB.map(noticia => {
          const img = noticia.img || defaultImg;
          const pName = noticia.portalName || "Guia Gay São Paulo";
          const pColor = noticia.portalColor || "#e81e85";
          const target = noticia.url.startsWith('/') ? '' : 'target="_blank"';
          
          return `
              <a href="${noticia.url}" ${target} class="relative min-w-[85vw] md:min-w-[340px] h-[360px] snap-center flex flex-col bg-[#0a0a0a] border border-[#3b4cff]/25 hover:border-[#d10a0a] transition-colors duration-300 rounded-none overflow-hidden group">
                  <div class="absolute inset-0 w-full h-full bg-black">
                      <img src="${img}" class="w-full h-full object-cover grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-80 group-hover:scale-105 transition-all duration-700" alt="Capa da Matéria">
                      <div class="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent opacity-90"></div>
                  </div>
                  <div class="relative z-10 p-6 flex flex-col h-full justify-end">
                      <div class="mt-auto text-left">
                          <div class="flex items-center gap-3 mb-4">
                              <div class="w-10 h-10 md:w-11 md:h-11 rounded-full bg-gradient-to-tr from-[#3b4cff] to-[#d10a0a] p-[2px] flex-shrink-0 shadow-lg" style="background-image: linear-gradient(to top right, #3b4cff, ${pColor}, #d10a0a)">
                                  <img src="${noticia.portalLogo}" class="w-full h-full rounded-full border-2 border-black object-cover bg-black" alt="Logo Portal">
                              </div>
                              <div class="flex flex-col">
                                  <span class="text-white font-oswald text-[11px] md:text-[13px] font-bold uppercase tracking-widest leading-none mb-1">${pName}</span>
                                  <span class="text-gray-400 font-barlow text-[10px] md:text-[11px] uppercase tracking-wider leading-none">${noticia.date}</span>
                              </div>
                          </div>
                          <h3 class="font-oswald font-medium text-[1.3rem] md:text-[1.5rem] text-white uppercase tracking-wide mb-3 leading-tight line-clamp-3 group-hover:text-[#d10a0a] transition-colors duration-300">${noticia.title}</h3>
                          <p class="font-barlow text-gray-300 text-[13px] md:text-[15px] mb-2 line-clamp-3 leading-relaxed">${noticia.excerpt}</p>
                      </div>
                  </div>
              </a>
          `;
      }).join('');
  };

  w.criarCarrosselInfinito = function(containerId: string, hideOnDesktop = false) {
      const container = document.getElementById(containerId);
      if (!container) return;
      const items = Array.from(container.children);
      if (items.length === 0) return;
      for (let i = 0; i < 4; i++) {
          items.forEach(item => {
              let clone = item.cloneNode(true) as HTMLElement;
              clone.removeAttribute('id');
              if (hideOnDesktop) clone.classList.add('lg:hidden');
              container.appendChild(clone);
          });
      }
  };

  w.appLogicStart = function() {
    if(w.updateRadarUI) w.updateRadarUI();
    if(w.loadBannerData) w.loadBannerData();
    if(w.renderCarousel) w.renderCarousel();
    if(w.renderNoticias) w.renderNoticias();
    if(w.renderGradePromos) w.renderGradePromos();

    const diaAtual = new Date().getDay();
    document.querySelectorAll('#gradeScroll .dia-card').forEach(card => {
        if (parseInt(card.getAttribute('data-dia') || '-1') === diaAtual) {
            card.classList.add('card-hoje');
        }
    });

    if (new Date() >= new Date('2026-04-01T00:00:00-03:00')) {
        document.querySelectorAll('.bloco-promo').forEach(b => b.classList.remove('hidden'));
    }

    w.criarCarrosselInfinito('gradeScroll', true);
    // w.criarCarrosselInfinito('comunidadesScroll', false); // Removido conforme pedido do usuario
    // w.criarCarrosselInfinito('noticiasScroll', false); // Removido para usar grid fixo de 4 noticias

    setTimeout(() => {
        const gradeScroll = document.getElementById('gradeScroll');
        if (gradeScroll) {
            const hojes = gradeScroll.querySelectorAll('.card-hoje');
            if (hojes.length > 0) {
                const meio = hojes[Math.floor(hojes.length / 2)] as HTMLElement;
                gradeScroll.scrollTo({ left: meio.offsetLeft - (gradeScroll.clientWidth / 2) + (meio.clientWidth / 2), behavior: 'auto' });
            }
        }
    }, 300);

    w.carouselCurrentAt = {};
            
    function getDetailedCountdownText(targetDate: Date, now: Date) {
        const isToday = targetDate.getFullYear() === now.getFullYear() &&
                        targetDate.getMonth() === now.getMonth() &&
                        targetDate.getDate() === now.getDate();
        const targetMidnight = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()).getTime();
        const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const diffDays = Math.round((targetMidnight - todayMidnight) / 86400000);
        const diff = targetDate.getTime() - now.getTime();

        if (diff < -18000000) return 'ENCERRADO';
        if (diff < 0) return 'EVENTO EM ANDAMENTO';

        if (isToday) {
            const h = Math.floor(diff / 3600000).toString().padStart(2, '0');
            const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
            const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');

            return `ABRIMOS EM: ${h}:${m}:${s}`;
        } else {
            if (diffDays <= 1) return 'FALTA 1 DIA';
            return `FALTAM ${diffDays} DIAS`;
        }
    }

    const runTimerLogic = () => {
        if (w.HOME_CONFIG?.maintenanceNotice?.enabled) {
            const radarSec = document.getElementById('radar-section');
            if (radarSec) radarSec.style.display = 'none';
            const main = document.getElementById('main-content-radar');
            if (main) main.innerHTML = '';
        }

        if(!w.carouselEventsData) return;
        const now = new Date();
        
        w.updateRadarUI && w.updateRadarUI();
        
        w.carouselEventsData.forEach((event: any) => {
            const targetDate = new Date(event.dateISO);
            const timeStr = getDetailedCountdownText(targetDate, now);
            document.querySelectorAll(`[id="countdown-car-${event.id}"]`).forEach(el => (el as any).innerText = timeStr);
            
            const targetTime = targetDate.getTime();
            const dayOfWeek = targetDate.getDay();
            
            const rawAudience = event.estimatedAudience || event.rawEvent?.estimatedAudience;
            const maxAt = (rawAudience && !isNaN(Number(rawAudience)) && Number(rawAudience) > 0)
                ? Number(rawAudience)
                : (w.HOME_CONFIG?.socialProofConfig?.[dayOfWeek] ?? (dayOfWeek === 6 ? 60 : 30));

            // REGRA OFICIAL DE PROVA SOCIAL: ativa apenas 3 dias antes do evento
            const startProof = targetTime - (3 * 86400000);
            const endProof = targetTime + 18000000;

            const isProofActive = now.getTime() >= startProof && now.getTime() <= endProof;
            document.querySelectorAll(`[id="proof-tag-car-${event.id}"]`).forEach(proofTag => {
                (proofTag as any).style.display = isProofActive ? 'flex' : 'none';
            });

            if (isProofActive) {
                const basePct = 0.60;
                let at = maxAt;
                if (now.getTime() < targetTime) {
                    const progress = Math.min(1, Math.max(0, (now.getTime() - startProof) / (targetTime - startProof)));
                    at = Math.floor(maxAt * (basePct + ((1 - basePct) * Math.pow(progress, 1.2))));
                    at = Math.min(maxAt, Math.max(Math.floor(maxAt * basePct), at));
                }
                const prevAt = w.carouselCurrentAt[event.id] || -1;
                if (at > 0 && prevAt !== at) {
                    document.querySelectorAll(`[id="p-num-car-${event.id}"]`).forEach(n => {
                        (n as any).innerText = at;
                    });
                    w.carouselCurrentAt[event.id] = at;
                }
            }
        });

        if (w.bannerEventDateISO && w.bannerEventData) {
            const targetDateBanner = new Date(w.bannerEventDateISO);
            
            const timeStrB = getDetailedCountdownText(targetDateBanner, now);

            const updateEl = (id: string) => {
                const el = document.getElementById(id);
                if (el) el.innerText = timeStrB;
            };
            updateEl('countdownBanner');
            updateEl('countdownBannerMobile');

            const dayOfWeekB = targetDateBanner.getDay();
            const targetTimeBanner = targetDateBanner.getTime();
            const rawAudienceB = w.bannerEventData?.estimatedAudience || w.bannerEventData?.rawEvent?.estimatedAudience;
            const maxAtB = (rawAudienceB && !isNaN(Number(rawAudienceB)) && Number(rawAudienceB) > 0)
                ? Number(rawAudienceB)
                : (w.HOME_CONFIG?.socialProofConfig?.[dayOfWeekB] ?? (dayOfWeekB === 6 ? 60 : (dayOfWeekB === 3 || dayOfWeekB === 4 ? 20 : 30)));

            // REGRA OFICIAL DE PROVA SOCIAL: ativa apenas 3 dias antes do evento
            const startProofB = targetTimeBanner - (3 * 86400000);
            const endProofB = targetTimeBanner + 18000000;

            const isProofActiveB = now.getTime() >= startProofB && now.getTime() <= endProofB;
            const pTag = document.getElementById('proofTagBannerWrapper');
            if (pTag) pTag.style.display = isProofActiveB ? 'flex' : 'none';

            if (isProofActiveB) {
                const basePctB = 0.60;
                let atB = maxAtB;
                if (now.getTime() < targetTimeBanner) {
                    const progressB = Math.min(1, Math.max(0, (now.getTime() - startProofB) / (targetTimeBanner - startProofB)));
                    atB = Math.floor(maxAtB * (basePctB + ((1 - basePctB) * Math.pow(progressB, 1.2))));
                    atB = Math.min(maxAtB, Math.max(Math.floor(maxAtB * basePctB), atB));
                }

                const pText = document.getElementById('proofTextBanner');
                if (pText) {
                    pText.innerHTML = `<span id="p-num-banner" style="display:inline-block; transition: transform 0.5s ease, opacity 0.5s ease;">${atB}</span> INTERESSADOS`;
                }
                w.currentBannerAt = atB;
            }
        }
    };
    
    runTimerLogic();
    setInterval(runTimerLogic, 1000);
  }
}
