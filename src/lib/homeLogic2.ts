import { initHomeLogic } from './homeLogic';

export function runHomeLogic() {
  const w = window as any;
  initHomeLogic();

  const NOTICIAS_DB = [
      {
          title: "Primeira vez no Upgrade Club: o que esperar, dress code e dicas",
          url: "/guias/primeira-vez-no-upgrade-club",
          img: "https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg",
          excerpt: "Confira como funciona o acesso, vestiário com armários, dress code livre, uso de celular e o clima sem patrulhamento na Vila Buarque.",
          portalLogo: "https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png",
          date: "GUIA DO CLUBE",
          portalName: "Upgrade Club",
          portalColor: "#3b4cff"
      },
      {
          title: "Upgrade Boys: como funciona o conceito de Boys Interativos do clube",
          url: "/guias/upgrade-boys-como-funciona-a-experiencia",
          img: "https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg",
          excerpt: "Entenda o formato inspirado nas festas europeias que apimenta as noites do Upgrade Club com apresentações e interação respeitosa.",
          portalLogo: "https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png",
          date: "INTERATIVOS",
          portalName: "Upgrade Club",
          portalColor: "#d10a0a"
      },
      {
          title: "Por dentro dos 400m²: bar, lounge, labirinto cruising, 4 slings e BDSM",
          url: "/guias/estrutura-400m2-cruising-slings-bar-bdsm",
          img: "https://static.wixstatic.com/media/02c8e0_b492c3b4949345cc86a7195f6092d712~mv2.jpg",
          excerpt: "Conheça cada ambiente climatizado do Upgrade Club em São Paulo, eleito o melhor sex club no Guia Gay São Paulo.",
          portalLogo: "https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png",
          date: "ESTRUTURA",
          portalName: "Upgrade Club",
          portalColor: "#3b4cff"
      }
  ];

  w.renderNoticias = function() {
      const container = document.getElementById('noticiasScroll');
      if(!container) return;

      const defaultImg = "https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg";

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
