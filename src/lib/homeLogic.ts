import {
  resolveLinkedInterativos,
  getInterativoSocialDisplay,
  getInterativoPhotoUrl,
  escapeHtml,
} from '../utils/interativos';
import {
  OFFICIAL_EVENTS,
  OFFICIAL_RADAR_SCHEDULE,
  OFFICIAL_RADAR_CLOSED_DAYS,
  OFFICIAL_EVENT_GRADIENT,
  OFFICIAL_EVENT_TINT_GRADIENT,
  getInterativosWindowForDay,
  getOfficialEventColor,
} from '../data/officialSchedule';
import { BRAND_LOGOS } from '../data/assets';

export function initHomeLogic() {
  // CÉREBRO DE EVENTOS
  const w = window as any;

  w.SPECIAL_TAGS = {};
  w.EDITION_TAGS = {};

  w.EVENTS_DB = OFFICIAL_EVENTS.reduce((acc: Record<string, any>, ev) => {
    acc[ev.title] = {
      id: ev.id,
      emoji: ev.emoji,
      freq: ev.infoFrequencia,
      entry: ev.entryLimit,
      color: ev.color,
      price: `R$${ev.priceAdvance} | R$${ev.priceDoor}`,
      priceAdvance: ev.priceAdvance,
      priceDoor: ev.priceDoor,
      time: ev.time,
      startTime: ev.startTime,
      endTime: ev.endTime,
      img: ev.imageUrl,
      imageUrl: ev.imageUrl,
      highlight: ev.highlight,
      audience: ev.audience,
      desc: ev.description,
      promo: ev.promo,
      desafio: ev.desafio,
      interativosCount: ev.interativosCount,
      interativosSchedule: ev.interativosSchedule,
      estimatedAudience: ev.estimatedAudience,
      rawEvent: ev,
    };
    return acc;
  }, {});

  if (!w.getEventForDate) {
    w.getEventForDate = function(day: number, month: number, year: number) {
      const dStrRecess = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      if (dStrRecess >= '2026-12-24' && dStrRecess <= '2027-01-01') return null; // Recesso de Fim de Ano
      const date = new Date(year, month, day, 12, 0, 0);
      const wd = date.getDay();
      if (wd === 2 || wd === 3 || wd === 4) return null; // Terça, Quarta e Quinta fechados
      const occ = Math.ceil(day / 7);

      let key: string | null = null;
      if (wd === 1) {
        key = 'REPLAY';
      } else if (wd === 5) {
        if (occ === 1 || occ === 5) key = 'MANO BLACK';
        else if (occ === 2) key = 'DEPÓSITO';
        else if (occ === 3) key = 'GULOSO';
        else if (occ === 4) key = 'NO SIGILO';
      } else if (wd === 6) {
        if (occ === 1 || occ === 5) key = 'MACHOLOKO';
        else if (occ === 2) key = 'MEGA MILK';
        else if (occ === 3) key = 'TESTOSTERONA';
        else if (occ === 4) key = 'A MEIA LUZ';
      } else if (wd === 0) {
        if (occ === 1 || occ === 5) key = 'XXL';
        else if (occ === 2) key = 'EXAGERO';
        else if (occ === 3) key = 'ELITE BOYS';
        else if (occ === 4) key = 'DOT/ADÕES';
      }

      if (key && w.EVENTS_DB[key]) {
        const base = w.EVENTS_DB[key];
        return {
          title: key,
          y: year,
          m: month,
          d: day,
          ...base,
        };
      }
      return null;
    };
  }

  w.generateWixEventUrl = function(ev: any, dateObj: Date) {
      if (!ev || !ev.title) return '/agenda';
      const pad = (n: number) => n.toString().padStart(2, '0');
      const weekDays = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
      const dow = weekDays[dateObj.getDay()];
      const day = dateObj.getDate();
      const month = dateObj.getMonth();
      const year = dateObj.getFullYear();
      const yearStr = year.toString();
      const monthStr = pad(month+1);
      const dayStr = pad(day);
      const cleanTitle = ev.title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
      const slug = `${cleanTitle}${dow}${yearStr}${monthStr}${dayStr}`;
      return `/agenda/evento/${slug}`;
  };

  const radarStates = {
      MAINTENANCE: { icon: 'gear', title: 'FECHADO PARA MANUTENÇÃO', sub: '', color: '#666' },
      PREPARING: { icon: 'gear', title: 'ESTAMOS NOS PREPARANDO', sub: '', color: '#3b4cff' },
      OPENING: { icon: 'gear', title: 'DAQUI A POUCO ABRIMOS!', sub: '', color: '#d10a0a' },
      OPERATING: { icon: 'graph', title: 'CLUBE EM OPERAÇÃO', sub: '', color: '#3b4cff' },
      CLOSING: { icon: 'sleep', title: 'ORGANIZANDO PARA AMANHÃ', sub: '', color: '#d10a0a' },
      RESTING: { icon: 'battery', title: 'ABRIREMOS EM BREVE', sub: '', color: '#3b4cff' }
  };

  const radarSvgs = {
      gear: `<svg class="svg-icon rotate" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>`,
      worker: `<svg class="svg-icon pulse-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.5 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/></svg>`,
      battery: `<svg class="svg-icon float" viewBox="0 0 24 24" fill="currentColor"><path d="M16.67 4H7.33C6.04 4 5 5.04 5 6.33v11.34C5 18.96 6.04 20 7.33 20h9.34C17.96 20 19 18.96 19 17.67V6.33C19 5.04 17.96 4 16.67 4zM11 16v-4.5H9L13 8v4.5h2L11 16z"/></svg>`,
      sleep: `<svg class="svg-icon float" viewBox="0 0 24 24" fill="currentColor"><path d="M20.32 17.53A10.02 10.02 0 0 1 5.38 5.48a9.98 9.98 0 0 0 14.94 12.05Z"/></svg>`,
      graph: `<svg class="svg-icon pulse-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><path d="M7 17v-4"></path><path d="M12 17v-8"></path><path d="M17 17v-12"></path></svg>`
  };

  w.updateRadarUI = function() {
      // REGRA: Quando houver comunicado especial na seção Evento do Dia, o radar fica 100% oculto e nenhuma mensagem é exibida
      if (w.HOME_CONFIG?.maintenanceNotice?.enabled) {
          const radarSec = document.getElementById('radar-section');
          if (radarSec) radarSec.style.display = 'none';
          const main = document.getElementById('main-content-radar');
          if (main) main.innerHTML = '';
          return;
      }

      const parseTimeString = (tString: string) => {
          if (!tString) return 0;
          const parts = tString.split(':');
          return parseInt(parts[0], 10) + parseInt(parts[1] || '0', 10) / 60;
      };

      const formatHourLabel = (dec: number) => {
          const norm = ((dec % 24) + 24) % 24;
          const h = Math.floor(norm);
          const m = Math.round((norm - h) * 60);
          return m > 0
            ? `${String(h).padStart(2, '0')}H${String(m).padStart(2, '0')}`
            : `${String(h).padStart(2, '0')}H`;
      };

      const now = new Date();
      const rawDay = now.getDay();
      const rawDecimal = now.getHours() + (now.getMinutes() / 60);

      // Nightlife adjustment: Horas da madrugada antes das 06:00 pertencem ao expediente do dia anterior
      const day = (rawDecimal < 6) ? (rawDay === 0 ? 6 : rawDay - 1) : rawDay;
      const effectiveDecimal = (rawDecimal < 6) ? rawDecimal + 24 : rawDecimal;

      const timeEl = document.getElementById('time-display');
      if (timeEl) timeEl.innerText = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

      const dateEl = document.getElementById('date-display');
      if (dateEl) dateEl.innerText = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

      const main = document.getElementById('main-content-radar');
      const tag = document.getElementById('live-status-tag');
      const dot = document.getElementById('live-dot');

      if (!main) return;

      const officialHoursSummary =
        'SEXTA E SÁBADO: 21H ÀS 05H (INTERATIVOS 00H30 ÀS 02H) • DOMINGO E SEGUNDA: 16H ÀS 23H (INTERATIVOS 20H30 ÀS 22H)';

      const renderStaticState = (
        stateKey: string,
        tagText: string,
        titleText: string,
        subtitleText: string,
        iconKey: string,
        accentColor: string
      ) => {
        if (dot) dot.style.display = 'none';
        if (tag) {
          tag.classList.add('static-radar');
          tag.innerText = tagText;
          tag.style.setProperty('--status-color', accentColor);
        }

        const iconSvg = (radarSvgs as Record<string, string>)[iconKey] || radarSvgs.gear;
        if (w._lastRadarStaticKey !== stateKey || !main.querySelector('.state-content')) {
          w._lastRadarStaticKey = stateKey;
          w._lastRadarRenderSignature = null;
          main.innerHTML = `
            <div class="state-content flex flex-col items-center justify-center w-full max-w-lg mx-auto py-6">
              <div class="radar-floating-icon" style="transform: scale(1.25); margin-bottom: 22px; color: ${accentColor};">
                ${iconSvg}
              </div>
              <div class="font-oswald font-medium text-xl md:text-2xl text-center uppercase tracking-[0.16em]" style="color: #ffffff; line-height: 1.35;">
                ${escapeHtml(titleText)}
              </div>
              <div class="mt-4 font-oswald text-xs md:text-sm uppercase tracking-[0.18em] text-[#9eb0dc] text-center leading-relaxed">
                ${escapeHtml(subtitleText)}
              </div>
            </div>
          `;
        }

        w._lastRadarActiveIndex = -1;
        w.currentRadarVibeText = titleText;
      };

      const maintenanceTextCfg =
        w.HOME_CONFIG?.maintenanceText ||
        'TERÇA, QUARTA E QUINTA FECHADOS PARA DESCANSO';

      // Dias fechados oficiais: Terça (2), Quarta (3) e Quinta (4)
      const isClosed = w.HOME_CONFIG?.radarClosedDays
        ? !!w.HOME_CONFIG.radarClosedDays[day]
        : !!OFFICIAL_RADAR_CLOSED_DAYS[day];

      if (isClosed) {
        renderStaticState(
          `closed_${day}_${maintenanceTextCfg}`,
          'ESTAMOS FECHADOS',
          maintenanceTextCfg,
          officialHoursSummary,
          'gear',
          '#3b4cff'
        );
        return;
      }

      const isNightWeekend = day === 5 || day === 6; // Sexta e Sábado: 21h às 05h
      const targetDowStr = day.toString();
      const configuredDaySchedule =
        w.HOME_CONFIG?.radarWeeklySchedule &&
        (w.HOME_CONFIG.radarWeeklySchedule[targetDowStr] || w.HOME_CONFIG.radarWeeklySchedule[day]);

      // Usa a grade proporcional oficial (Sexta/Sábado 21h às 05h, Domingo/Segunda 16h às 23h) se o admin ainda não salvou uma customizada válida para o dia
      const customRadarParamsRaw =
        Array.isArray(configuredDaySchedule) && configuredDaySchedule.length > 0
          ? configuredDaySchedule
          : (OFFICIAL_RADAR_SCHEDULE[day] || OFFICIAL_RADAR_SCHEDULE[6]);

      const customRadarParams = customRadarParamsRaw.map((p: any) => {
        let val = p.val;
        const time = p.time || p.start_time;
        if (val === undefined && p.start_time) {
          val = parseTimeString(p.start_time);
        }
        const sortVal = val < 6 ? val + 24 : val;
        // Detecta automaticamente a janela dos interativos caso o item venha sem a flag explícita
        const autoInterativos = isNightWeekend
          ? (sortVal >= 24.5 && sortVal < 26.0)
          : (sortVal >= 20.5 && sortVal < 22.0);
        return {
          ...p,
          val,
          time,
          sortVal,
          isInterativos: p.isInterativos !== undefined ? Boolean(p.isInterativos) : autoInterativos,
        };
      }).sort((a: any, b: any) => a.sortVal - b.sortVal);

      // Define horário real de abertura e fechamento respeitando grade customizada (se houver) ou grade oficial
      const defaultOperStart = isNightWeekend ? 21.0 : 16.0;
      const defaultOperEnd = isNightWeekend ? 29.0 : 23.0; // 29.0 = 05:00 da madrugada

      const operStart = customRadarParams.length > 0 ? customRadarParams[0].sortVal : defaultOperStart;
      let operEnd = defaultOperEnd;
      if (customRadarParams.length > 0) {
        const lastSlot = customRadarParams[customRadarParams.length - 1];
        if (lastSlot.end_time) {
          const parsedEnd = parseTimeString(lastSlot.end_time);
          operEnd = parsedEnd < 6 ? parsedEnd + 24 : parsedEnd;
        } else {
          operEnd = Math.max(lastSlot.sortVal + 1.0, defaultOperEnd);
        }
      }

      // Janela de preparação (padrão 2h antes da abertura; respeita duração configurada no admin)
      let prepLeadHours = 2.0;
      const beforeCfg = w.HOME_CONFIG?.radarBeforeOpen;
      if (beforeCfg?.startTime && beforeCfg?.endTime) {
        let bStart = parseTimeString(beforeCfg.startTime);
        let bEnd = parseTimeString(beforeCfg.endTime);
        if (bEnd <= bStart) bEnd += 24;
        const cfgLead = bEnd - bStart;
        if (cfgLead >= 0.5 && cfgLead <= 4.0) prepLeadHours = cfgLead;
      }
      const preStart = operStart - prepLeadHours;

      // Janela pós-fechamento (padrão 1h30 após fechar)
      let closeTailHours = 1.5;
      const afterCfg = w.HOME_CONFIG?.radarAfterClose;
      if (afterCfg?.startTime && afterCfg?.endTime) {
        let aStart = parseTimeString(afterCfg.startTime);
        let aEnd = parseTimeString(afterCfg.endTime);
        if (aEnd <= aStart) aEnd += 24;
        const cfgTail = aEnd - aStart;
        if (cfgTail >= 0.5 && cfgTail <= 3.0) closeTailHours = cfgTail;
      }
      const closingEnd = Math.min(30.0, operEnd + closeTailHours);

      const isOperatingNow = effectiveDecimal >= operStart && effectiveDecimal < operEnd;
      const isPreparingNow = effectiveDecimal >= preStart && effectiveDecimal < operStart;
      const isClosingNow = effectiveDecimal >= operEnd && effectiveDecimal < closingEnd;

      const interativosWin = getInterativosWindowForDay(day);
      const todayScheduleSubtitle = interativosWin.label
        ? `ABRIMOS HOJE ÀS ${formatHourLabel(operStart)} • INTERATIVOS ${interativosWin.label.toUpperCase()}`
        : `ABRIMOS HOJE ÀS ${formatHourLabel(operStart)} ATÉ ${formatHourLabel(operEnd)}`;

      // REGRA RG: O gráfico interativo só é revelado enquanto a casa estiver aberta (isOperatingNow === true)
      if (!isOperatingNow) {
        if (isPreparingNow) {
          const prepText = beforeCfg?.text || w.HOME_CONFIG?.radarText || 'ESTAMOS NOS PREPARANDO';
          const prepIcon = beforeCfg?.icon || 'gear';
          renderStaticState(
            `preparing_${day}_${prepText}_${prepIcon}`,
            prepText,
            prepText,
            todayScheduleSubtitle,
            prepIcon,
            '#d10a0a'
          );
          return;
        }

        if (isClosingNow) {
          const closeText = afterCfg?.text || 'ORGANIZANDO PARA O PRÓXIMO EVENTO';
          const closeIcon = afterCfg?.icon || 'sleep';
          renderStaticState(
            `closing_${day}_${closeText}_${closeIcon}`,
            'ESTAMOS FECHADOS',
            closeText,
            officialHoursSummary,
            closeIcon,
            '#3b4cff'
          );
          return;
        }

        const isAfterCloseToday = effectiveDecimal >= operEnd;
        const restingCfg = w.HOME_CONFIG?.radarResting;
        const restingText = restingCfg?.text || 'ESTAMOS FECHADOS';
        const restingIcon = isAfterCloseToday ? 'sleep' : (restingCfg?.icon || 'battery');
        const restingSub = isAfterCloseToday ? officialHoursSummary : todayScheduleSubtitle;

        renderStaticState(
          `resting_${day}_${isAfterCloseToday ? 'post' : 'pre'}_${restingText}_${restingIcon}`,
          'ESTAMOS FECHADOS',
          restingText,
          restingSub,
          restingIcon,
          '#3b4cff'
        );
        return;
      }

      // Casa ABERTA: reseta estado estático e revela o gráfico interativo ao vivo
      w._lastRadarStaticKey = null;

      if (tag) tag.classList.remove('static-radar');
      if (dot) {
        dot.style.display = 'block';
        dot.style.backgroundColor = '#d10a0a';
      }

      const endT = operEnd;
      const renderSignature = `${day}_${customRadarParams.map((p: any) => `${p.time}:${p.pct}:${p.isInterativos ? 1 : 0}`).join('|')}`;
      const existingContainer = document.getElementById('radar-inner-container');

      if (!existingContainer || w._lastRadarRenderSignature !== renderSignature) {
        w._lastRadarRenderSignature = renderSignature;
        const interativosLegendText = interativosWin.label
          ? `★ HORÁRIO DOS INTERATIVOS (${interativosWin.label.toUpperCase()})`
          : '★ HORÁRIO DOS INTERATIVOS';

        main.innerHTML = `
          <div class="radar-chart-area w-full" id="chart-bars-radar">
            <div class="radar-inner" id="radar-inner-container" style="position: relative; display: flex; align-items: stretch; gap: inherit; height: 100%; width: max-content; margin: 0 auto; min-width: 100%;">
              <div class="timeline-container" style="bottom: 0px;">
                <div class="timeline-fill" id="timeline-fill-radar" style="width: 0%;">
                  <span class="timeline-fire">🔥</span>
                </div>
              </div>
            </div>
          </div>
          <div class="radar-legend-bar">
            <span class="radar-legend-item">
              <span class="radar-legend-swatch-normal"></span>
              <span>MOVIMENTAÇÃO (${isNightWeekend ? '21H ÀS 05H' : '16H ÀS 23H'})</span>
            </span>
            <span class="radar-legend-item" style="color: #ff4d4d; font-weight: 700;">
              <span class="radar-legend-swatch-interativos"></span>
              <span>${escapeHtml(interativosLegendText)}</span>
            </span>
          </div>
        `;

        const area = document.getElementById('radar-inner-container');
        if (area) {
          customRadarParams.forEach((p: any, index: number) => {
            const web = document.createElement('div');
            web.className = p.isInterativos ? 'radar-bar-wrapper interativos-slot' : 'radar-bar-wrapper';
            web.id = `radar-wrap-${index}`;
            const showTopTag = p.isInterativos && (index === 0 || !customRadarParams[index - 1]?.isInterativos);
            const tooltipPrefix = p.isInterativos ? '⭐ INTERATIVOS • ' : '';
            const lotacaoText = p.lotacao !== undefined ? `${p.lotacao}% • ` : '';
            const vibeText = escapeHtml(p.vibe || 'Movimento ativo');
            web.innerHTML = `
              <div class="radar-bar-group" style="height:${parseFloat(p.pct) || 20}%">
                ${showTopTag ? '<span class="radar-interativos-pill">★ INTERATIVOS</span>' : ''}
                <div class="radar-tooltip">
                  <div class="tooltip-text">${tooltipPrefix}${lotacaoText}${vibeText}</div>
                </div>
                <div class="radar-bar" style="min-height: 10px;"></div>
              </div>
              <div class="radar-time-label">${escapeHtml(p.time)}</div>
            `;
            area.appendChild(web);
          });
        }
        w._lastRadarActiveIndex = -1;
      }

      let activeIndex = -1;
      if (isOperatingNow) {
        for (let i = 0; i < customRadarParams.length; i++) {
          const currentSort = customRadarParams[i].sortVal;
          const nextSort = (i + 1 < customRadarParams.length) ? customRadarParams[i + 1].sortVal : endT;
          if (effectiveDecimal >= currentSort && effectiveDecimal < nextSort) {
            activeIndex = i;
            break;
          }
        }
        if (activeIndex === -1 && effectiveDecimal >= customRadarParams[customRadarParams.length - 1].sortVal) {
          activeIndex = customRadarParams.length - 1;
        }
      }

      document.querySelectorAll('.radar-bar-wrapper').forEach((el, index) => {
        if (index === activeIndex) {
          el.classList.add('current-time');
          if (w._lastRadarActiveIndex !== activeIndex) {
            w._lastRadarActiveIndex = activeIndex;
            setTimeout(() => {
              const areaInner = document.getElementById('chart-bars-radar');
              if (areaInner && window.innerWidth <= 768) {
                const offsetLeft = (el as HTMLElement).offsetLeft;
                areaInner.scrollTo({
                  left: offsetLeft - (areaInner.clientWidth / 2) + (el.clientWidth / 2),
                  behavior: 'smooth',
                });
              }
            }, 300);
          }
        } else {
          el.classList.remove('current-time');
        }
      });

      const timelineFill = document.getElementById('timeline-fill-radar');
      if (timelineFill) {
        if (activeIndex !== -1) {
          timelineFill.style.display = 'block';
          const bars = document.querySelectorAll('.radar-bar-wrapper');
          if (bars.length > 0 && activeIndex < bars.length) {
            const currentBar = bars[activeIndex] as HTMLElement;
            const container = document.getElementById('radar-inner-container');
            if (container) {
              const containerWidth = container.clientWidth;
              const val1 = customRadarParams[activeIndex].sortVal;
              const val2 = (activeIndex + 1 < customRadarParams.length)
                ? customRadarParams[activeIndex + 1].sortVal
                : endT;
              const nextBar = (activeIndex + 1 < customRadarParams.length)
                ? (bars[activeIndex + 1] as HTMLElement)
                : null;

              const duration = Math.max(0.1, val2 - val1);
              const elapsed = effectiveDecimal - val1;
              const fraction = Math.max(0, Math.min(1, elapsed / duration));

              const center1 = currentBar.offsetLeft + currentBar.clientWidth / 2;
              const targetPx = nextBar
                ? center1 + fraction * ((nextBar.offsetLeft + nextBar.clientWidth / 2) - center1)
                : center1 + fraction * (currentBar.clientWidth / 2);

              const progress = containerWidth > 0 ? targetPx / containerWidth : 0;
              timelineFill.style.width = `${Math.max(0, Math.min(1, progress)) * 100}%`;
            }
          }
        } else {
          timelineFill.style.width = '0%';
          timelineFill.style.display = 'none';
        }
      }

      // Tag de status dinâmica do Radar (exibida apenas com a casa aberta)
      const displayTagText =
        activeIndex !== -1
          ? (customRadarParams[activeIndex].vibe || 'CLUBE EM OPERAÇÃO')
          : 'CLUBE EM OPERAÇÃO';

      if (tag) {
        tag.innerText = displayTagText;
        tag.style.setProperty('--status-color', '#d10a0a');
      }
      w.currentRadarVibeText = displayTagText;
  };

  w.loadBannerData = function() {
      const today = new Date();
      let targetDate = new Date(today);
      let ev = null; let diasAvanco = 0;

      while (diasAvanco < 7) {
          ev = w.getEventForDate(targetDate.getDate(), targetDate.getMonth(), targetDate.getFullYear());
          if (ev) break;
          targetDate.setDate(targetDate.getDate() + 1); diasAvanco++;
      }

      if (!ev) return;

      const m = targetDate.getMonth(); const d = targetDate.getDate();
      const dateKey = `${m}-${d}`;
      const dStr = `${targetDate.getFullYear()}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const special = (ev.dateTags && (ev.dateTags[dStr] || ev.dateTags[`${targetDate.getFullYear()}-${m+1}-${d}`])) ? { text: ev.dateTags[dStr] || ev.dateTags[`${targetDate.getFullYear()}-${m+1}-${d}`], anim: null } : w.SPECIAL_TAGS[dateKey];
      const edition = w.EDITION_TAGS[`${m+1}-${d}`];

      const diasNomes = ["DOMINGO", "SEGUNDA-FEIRA", "TERÇA-FEIRA", "QUARTA-FEIRA", "QUINTA-FEIRA", "SEXTA-FEIRA", "SÁBADO"];
      let textoDia = diasNomes[targetDate.getDay()];

      const resolvedEventColor = getOfficialEventColor(targetDate.getDay(), targetDate, ev.color);
      ev.color = resolvedEventColor;
      document.documentElement.style.setProperty('--evento-cor-atual', resolvedEventColor);

      const imgEv = document.getElementById('imgEvento') as HTMLImageElement; if(imgEv) imgEv.src = ev.img;
      const imgEvRev = document.getElementById('imgEventoReveal') as HTMLImageElement; if(imgEvRev) imgEvRev.src = ev.img;

      const rawBannerEventId = ev.rawEvent?.id || ev.id;
      const bannerLinkedInterativos = resolveLinkedInterativos(
          rawBannerEventId,
          dStr,
          w.RAW_EVENT_INTERATIVOS,
          w.RAW_INTERATIVOS
      );
      ev.linkedInterativos = bannerLinkedInterativos;
      ev.resolvedDateYMD = dStr;

      if (typeof w.setHomeBannerData === 'function') {
          w.setHomeBannerData({ ...ev });
      }
      // Tag PRÓXIMO EVENTO: fundo degradê vermelho -> azul com texto branco
      const proximoBadge = diasAvanco > 0 
          ? `<span class="px-2.5 py-0.5 font-oswald text-[11px] font-bold tracking-wider uppercase inline-flex items-center rounded-[4px]" style="background: ${OFFICIAL_EVENT_GRADIENT}; color: #ffffff; border: 1px solid rgba(59, 76, 255, 0.55);">PRÓXIMO EVENTO</span>` 
          : '';

      // txtDia contém apenas Data, Dia da Semana e Tag PRÓXIMO EVENTO (sem a tag da edição ao lado)
      const txtDia = document.getElementById('txtDia'); 
      if(txtDia) {
          txtDia.innerHTML = `<div class="flex items-center flex-wrap gap-x-3 gap-y-1 w-full"><span class="bg-transparent text-[15px] md:text-[16px] font-bold tracking-wider shrink-0" style="color: ${resolvedEventColor}">${String(d).padStart(2,'0')}/${String(m+1).padStart(2,'0')}</span><span class="text-white tracking-widest text-[15px] md:text-[16px] shrink-0 uppercase">${textoDia}</span>${proximoBadge}</div>`;
      }

      // Bloco EDIÇÃO ESPECIAL centralizado sobre a imagem
      const specialEditionWrapper = document.getElementById('bannerSpecialEditionWrapper');
      const specialEditionText = document.getElementById('bannerSpecialEditionText');
      const editionBadge = document.getElementById('bannerEditionBadge');

      const dTags = ev.dateTags || ev.rawEvent?.dateTags || {};
      const foundSpecialText = dTags[dStr] || dTags[`${targetDate.getFullYear()}-${m+1}-${d}`] || (special && special.text ? special.text : null);

      if (foundSpecialText && String(foundSpecialText).trim()) {
          const rawTagUpper = String(foundSpecialText).trim().toUpperCase();
          if (specialEditionWrapper) specialEditionWrapper.style.display = 'flex';
          if (specialEditionText) {
              specialEditionText.innerText = rawTagUpper;
              specialEditionText.style.color = '#ffffff';
          }
          if (editionBadge) {
              editionBadge.style.backgroundColor = 'transparent';
              editionBadge.style.color = '#ffffff';
              editionBadge.style.borderColor = '#d10a0a';
          }
      } else {
          if (specialEditionWrapper) specialEditionWrapper.style.display = 'none';
      }
      const emojiStr = ev.emoji ? `${ev.emoji} ` : (ev.rawEvent?.emoji ? `${ev.rawEvent.emoji} ` : '');
       const txtTit = document.getElementById('txtTitulo'); if(txtTit) txtTit.innerText = `${emojiStr}${ev.title}`;
      const txtDesc = document.getElementById('txtDescricao'); if(txtDesc) txtDesc.innerText = ev.desc;
      
      const txtHor = document.getElementById('txtHorario'); if(txtHor) {
          let limitTimeStr = '';
          if (ev.endTime) {
              const parts = ev.endTime.split(':');
              if (parts.length === 2) {
                  let limitH = parseInt(parts[0], 10) - 1;
                  if (limitH < 0) limitH += 24;
                  limitTimeStr = `${String(limitH).padStart(2,'0')}:${parts[1]}`;
              }
          }
          const cleanEventTime = String(ev.time || '').replace(/23[:h]59/gi, '00h');
          const cleanLimitTime = String(limitTimeStr || '').replace(/23[:h]59/gi, '00h');
          txtHor.innerHTML = `
              ${cleanEventTime}
              ${cleanLimitTime ? `<br><span class="text-gray-500 font-oswald text-[10px] md:text-[11px] uppercase tracking-wider font-normal mt-1 block leading-tight">ENTRADA PERMITIDA ATÉ AS ${cleanLimitTime}</span>` : ''}
          `;
      }
      
      const pAdv = ev.priceAdvance || ev.rawEvent?.priceAdvance;
      const pDoor = ev.priceDoor || ev.rawEvent?.priceDoor;
      const txtVB = document.getElementById('txtValorBalcao'); 
      if(txtVB) {
          const valDoor = pDoor ? Number(pDoor) : 60;
          txtVB.innerHTML = `R$ ${valDoor.toFixed(2).replace('.', ',')} <span class="text-[11px] font-bold uppercase tracking-widest ml-1.5">NO BALCÃO</span>`;
      }
      const txtVS = document.getElementById('txtValorSite'); 
      if(txtVS) {
          const valAdv = pAdv ? Number(pAdv) : 50;
          txtVS.innerHTML = `Antecipado R$ ${valAdv.toFixed(2).replace('.', ',')}`;
      }

      const stripCrowdPeak = (text: string) =>
          String(text || '')
              .replace(/\b(pico|m[ée]dia)\s+de\s+\d+[\w\s+]*pessoas?\b/gi, '')
              .replace(/\s{2,}/g, ' ')
              .trim();

      const txtDest = document.getElementById('txtDestaque'); if(txtDest) txtDest.innerText = stripCrowdPeak(ev.highlight || '') || '--';
      const txtPub = document.getElementById('txtPublico'); if(txtPub) txtPub.innerText = stripCrowdPeak(ev.audience || '') || '--';
      
      const desafioWrap = document.getElementById('desafio-info-wrapper');
      const txtDesafio = document.getElementById('txtDesafio');
      const interativosInfo = getInterativosWindowForDay(targetDate.getDay());
      const scheduleLabel = ev.interativosSchedule || ev.rawEvent?.interativosSchedule || interativosInfo.label;
      const expectedCount = ev.interativosCount || ev.rawEvent?.interativosCount || interativosInfo.count;

      const bannerDjTimeEl = document.getElementById('bannerDjTimeInline');
      if (bannerDjTimeEl) {
          bannerDjTimeEl.innerText = scheduleLabel ? ` • ${scheduleLabel}` : '';
      }

      if (txtDesafio && desafioWrap) {
          if (scheduleLabel || bannerLinkedInterativos.length > 0) {
              desafioWrap.style.display = 'block';
              const handlesHtml = bannerLinkedInterativos
                  .map((person) => {
                      const social = getInterativoSocialDisplay(person);
                      const label = social.handle || person.apelido || person.nome || '';
                      if (!label) return '';
                      const safeLabel = escapeHtml(label);
                      if (social.url) {
                          const safeUrl = escapeHtml(social.url);
                          return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="text-white hover:text-[var(--evento-cor-atual)] underline decoration-white/30 underline-offset-2 transition-colors font-semibold">${safeLabel}</a>`;
                      }
                      return `<span class="text-white font-semibold">${safeLabel}</span>`;
                  })
                  .filter(Boolean)
                  .join(' <span class="text-gray-500 mx-1">•</span> ');

              const schedulePill = scheduleLabel
                  ? `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[5px] bg-[#d10a0a]/20 border border-[#d10a0a]/60 text-[#ff4d4d] font-oswald text-[11px] uppercase tracking-wider font-bold">★ ${expectedCount ? `${expectedCount} interativos • ` : ''}das ${escapeHtml(scheduleLabel)}</span>`
                  : '';

              txtDesafio.innerHTML = handlesHtml
                  ? `${handlesHtml} <span class="ml-2 inline-block align-middle">${schedulePill}</span>`
                  : schedulePill;
          } else {
              desafioWrap.style.display = 'none';
          }
      }

      const promoInfoWrap = document.getElementById('promo-info-wrapper');
      const txtPromo = document.getElementById('txtPromo');
      const promoVal = ev.promo || ev.rawEvent?.promo;
      if (promoInfoWrap && txtPromo) {
          if (promoVal && promoVal.trim() && promoVal !== '--') {
              promoInfoWrap.style.display = 'block';
              txtPromo.innerText = promoVal;
          } else {
              promoInfoWrap.style.display = 'none';
          }
      }
      
      const promoWrapper = document.getElementById('containerPromoWrapper');
      let promoHTML = "";
      const day = targetDate.getDay();

      const tagTop = document.getElementById('tagTop');
      if (special && special.text) {
          if (tagTop) {
              tagTop.innerText = special.text;
              tagTop.style.display = 'inline-flex';
          }
      } else {
          if (tagTop) tagTop.style.display = 'none';
      }

      function makePromoItem(iconClass: string, label: string, text: string, labelColor: string) {
          return `<div class="flex items-start gap-3">
              <i class="${iconClass} text-lg md:text-xl flex-shrink-0 mt-0.5"></i>
              <span class="font-barlow text-[13px] md:text-[15px] text-gray-200 leading-snug text-left"><strong class="${labelColor} font-oswald uppercase tracking-wide font-normal text-[12px] md:text-[14px] mr-1">${label}:</strong> ${text}</span>
          </div>`;
      }

      if (day === 1) {
          promoHTML += makePromoItem('ph ph-arrows-clockwise text-[#3b4cff]', 'Replay VIP', 'Entrada VIP para quem veio na sexta, sábado ou domingo passado', 'text-[#3b4cff]');
          promoHTML += makePromoItem('ph ph-star text-[#ff4d4d]', 'First Time', 'R$35 das 16h às 18h fazendo cadastro no balcão', 'text-[#ff4d4d]');
      } else if (day === 0) {
          promoHTML += makePromoItem('ph ph-star text-[#ff4d4d]', 'First Time', 'R$35 das 16h às 18h fazendo cadastro no balcão', 'text-[#ff4d4d]');
      } else if (day === 5 || day === 6) {
          promoHTML += makePromoItem('ph ph-star text-[#ff4d4d]', 'Novatos', 'Entrada promocional R$45 para primeiro cadastro', 'text-[#ff4d4d]');
      }

      if (promoHTML !== "") {
          if (promoWrapper) {
              promoWrapper.innerHTML = promoHTML;
              promoWrapper.style.display = 'flex';
          }
      } else {
          if (promoWrapper) promoWrapper.style.display = 'none';
      }
      
      const btnBanner = document.getElementById('btnBannerLink') as HTMLAnchorElement;
      if (btnBanner) {
          const generatedUrl = w.generateWixEventUrl(ev, targetDate);
          btnBanner.href = generatedUrl;
          w.CURRENT_EVENT_URL = generatedUrl;
      }

      const animContainer = document.getElementById('animacao-container');
      if (animContainer) {
          animContainer.style.display = 'none'; animContainer.innerHTML = '';
          if (special && special.anim) {
              animContainer.style.display = 'block';
              if (special.anim === 'confetti' || special.anim === 'pride') {
                  const cores = special.anim === 'pride' ? ['#FF0018', '#FFA52C', '#FFFF41', '#008018', '#0000F9', '#86007D'] : ['#3b4cff', '#d10a0a', '#39b54a', '#e81e85', '#50b8e9'];
                  for (let i = 0; i < 70; i++) {
                      const el = document.createElement('div'); el.classList.add('banner-confetti');
                      el.style.left = Math.random() * 100 + '%'; el.style.backgroundColor = cores[Math.floor(Math.random() * cores.length)];
                      el.style.animationDuration = (Math.random() * 3 + 2) + 's'; el.style.animationDelay = (Math.random() * 3) + 's';
                      animContainer.appendChild(el);
                  }
              } else if (special.anim === 'hearts') {
                  const cores = ['#e81e85', '#d10a0a', '#ffffff'];
                  for (let i = 0; i < 40; i++) {
                      const el = document.createElement('div'); el.classList.add('banner-heart');
                      el.innerHTML = '❤'; el.style.left = Math.random() * 100 + '%'; el.style.color = cores[Math.floor(Math.random() * cores.length)];
                      el.style.animationDuration = (Math.random() * 3 + 3) + 's'; el.style.animationDelay = (Math.random() * 3) + 's';
                      el.style.fontSize = (Math.random() * 15 + 15) + 'px';
                      animContainer.appendChild(el);
                  }
              }
          }
      }
      const startParts = String(ev.startTime || ev.rawEvent?.startTime || (day === 5 || day === 6 ? '21:00' : '16:00')).split(':');
      const startH = parseInt(startParts[0], 10) || (day === 5 || day === 6 ? 21 : 16);
      const startM = parseInt(startParts[1], 10) || 0;
      w.bannerEventDateISO = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), startH, startM, 0).toISOString();
      w.bannerEventData = ev;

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

      // Execução imediata da contagem regressiva e prova social no banner principal
      const targetDateBanner = new Date(w.bannerEventDateISO);
      const nowB = new Date();
      const initialTimeStr = getDetailedCountdownText(targetDateBanner, nowB);

      const cdEl = document.getElementById('countdownBanner');
      if (cdEl) cdEl.innerText = initialTimeStr;
      const cdMobEl = document.getElementById('countdownBannerMobile');
      if (cdMobEl) cdMobEl.innerText = initialTimeStr;

      // Prova social imediata
      const dayOfWeekB = targetDateBanner.getDay();
      const targetTimeBanner = targetDateBanner.getTime();
      const rawAudienceB = ev.estimatedAudience || ev.rawEvent?.estimatedAudience;
      const maxAtB = (rawAudienceB && !isNaN(Number(rawAudienceB)) && Number(rawAudienceB) > 0)
          ? Number(rawAudienceB)
          : (w.HOME_CONFIG?.socialProofConfig?.[dayOfWeekB] ?? (dayOfWeekB === 6 ? 60 : (dayOfWeekB === 3 || dayOfWeekB === 4 ? 20 : 30)));

      const startProofB = targetTimeBanner - (3 * 86400000);
      const endProofB = targetTimeBanner + 18000000;
      const isProofActiveB = nowB.getTime() >= startProofB && nowB.getTime() <= endProofB;

      const pTag = document.getElementById('proofTagBannerWrapper');
      if (pTag) pTag.style.display = isProofActiveB ? 'flex' : 'none';

      if (isProofActiveB) {
          const basePctB = 0.60;
          let atB = maxAtB;
          if (nowB.getTime() < targetTimeBanner) {
              const progressB = Math.min(1, Math.max(0, (nowB.getTime() - startProofB) / (targetTimeBanner - startProofB)));
              atB = Math.floor(maxAtB * (basePctB + ((1 - basePctB) * Math.pow(progressB, 1.2))));
              atB = Math.min(maxAtB, Math.max(Math.floor(maxAtB * basePctB), atB));
          }
          const pText = document.getElementById('proofTextBanner');
          if (pText) {
              pText.innerHTML = `<span id="p-num-banner" style="display:inline-block; transition: transform 0.5s ease, opacity 0.5s ease;">${atB}</span> INTERESSADOS`;
          }
          w.currentBannerAt = atB;
      }
  };

  w.renderCarousel = function() {
      const container = document.getElementById('carousel-container');
      if(!container) return;
      
      let carouselEvents = [];
      let checkDate = w.bannerEventDateISO ? new Date(w.bannerEventDateISO) : new Date();
      checkDate.setDate(checkDate.getDate() + 1);
      
      let advanceLimit = 0;
      const cfg = w.HOME_CONFIG || {};
      
      // Carrossel de eventos (Madrugada Upgrade): exibir EXCLUSIVAMENTE os próximos eventos de Sexta (5) e Sábado (6)
      const targetLimit = 4;
      while (carouselEvents.length < targetLimit && advanceLimit < 90) {
          const dow = checkDate.getDay();
          // Apenas Sexta (5) e Sábado (6)
          if (dow === 5 || dow === 6) {
              const ev = w.getEventForDate(checkDate.getDate(), checkDate.getMonth(), checkDate.getFullYear());
              if (ev) {
                  const freq = ev.rawEvent?.frequencyType?.toLowerCase() || '';
                  const infoF = (ev.rawEvent?.infoFrequencia || '').toLowerCase();
                  const isBimestral = freq === 'bimestral' || infoF.includes('bimestral');
                  const isMensal = freq === 'mensal' || infoF.includes('mensal') || (Array.isArray(ev.rawEvent?.selectedDates) && ev.rawEvent.selectedDates.length > 0);
                  const isWeekendEligible = isMensal || isBimestral || freq === 'semanal' || freq === 'especial' || true;

                  if (isWeekendEligible && !carouselEvents.find((existing: any) => existing.rawEventId === (ev.rawEvent?.id || ev.id))) {
                      const cStartParts = String(ev.startTime || ev.rawEvent?.startTime || '21:00').split(':');
                      const cStartH = parseInt(cStartParts[0], 10) || 21;
                      const cStartM = parseInt(cStartParts[1], 10) || 0;
                      ev.dateISO = new Date(checkDate.getFullYear(), checkDate.getMonth(), checkDate.getDate(), cStartH, cStartM, 0).toISOString();
                      const m = checkDate.getMonth(); const d = checkDate.getDate();
                      const dStr = `${checkDate.getFullYear()}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                      ev.specialTag = (ev.dateTags && (ev.dateTags[dStr] || ev.dateTags[`${checkDate.getFullYear()}-${m+1}-${d}`])) ? { text: (ev.dateTags[dStr] || ev.dateTags[`${checkDate.getFullYear()}-${m+1}-${d}`]) } : w.SPECIAL_TAGS[`${m}-${d}`];
                      ev.editionTag = w.EDITION_TAGS[`${m+1}-${d}`];
                      ev.dateStr = `${String(d).padStart(2, '0')} DE ${["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"][m]}`;
                      ev.isBimestral = isBimestral;
                      ev.rawEventId = ev.rawEvent?.id || ev.id;
                      ev.dateYMD = dStr;
                      ev.color = getOfficialEventColor(dow, checkDate, ev.color);
                      // Evita ids duplicados que possam quebrar seletores
                      ev.id = `${ev.id}_${checkDate.getTime()}`;
                      carouselEvents.push(ev);
                  }
              }
          }
          checkDate.setDate(checkDate.getDate() + 1);
          advanceLimit++;
      }
      
      w.carouselEventsData = carouselEvents;

      container.innerHTML = carouselEvents.map((event: any) => {
          const special = event.editionTag ? `EDIÇÃO ${event.editionTag}` : null;
          const eventUrl = w.generateWixEventUrl(event, new Date(event.dateISO));
          
          let freqStr = event.freq;
          if (event.rawEvent) {
              const r = event.rawEvent;
              const dateObj = new Date(event.dateISO);
              const day = dateObj.getDay();
              const weekNum = Math.ceil(dateObj.getDate() / 7);
              const titleL = r.title ? r.title.toLowerCase() : '';
              const isScatRaw = titleL.includes('scat raw') || titleL.includes('pig rush');
              
              if (r.infoFrequencia && r.infoFrequencia.trim() !== '') {
                  freqStr = r.infoFrequencia;
              } else if (r.tags && r.tags.trim() !== '') {
                  freqStr = r.tags;
              } else if (r.frequencyType === 'especial') {
                  freqStr = 'EVENTO ESPECIAL';
              } else if (r.frequencyType === 'semanal') {
                  if (day === 0) freqStr = 'Todo Domingo';
                  else if (day === 1) freqStr = 'Toda Segunda-Feira';
                  else if (day === 2) freqStr = 'Toda Terça-Feira';
                  else if (day === 3) freqStr = 'Toda Quarta-Feira';
                  else if (day === 4) freqStr = 'Toda Quinta-Feira';
                  else if (day === 5) freqStr = 'Toda Sexta-Feira';
                  else if (day === 6) freqStr = 'Todo Sábado';
              } else if (r.frequencyType === 'mensal' || r.frequencyType === 'bimestral') {
                  if (isScatRaw && day === 6 && weekNum === 4) {
                      freqStr = 'Todo 4º Sábado Bimestral';
                  } else if (day === 5) {
                      freqStr = `Toda ${weekNum}ª Sexta do Mês`;
                  } else if (day === 6) {
                      freqStr = `Todo ${weekNum}º Sábado do Mês`;
                  } else if (day === 0) {
                      freqStr = `Todo ${weekNum}º Domingo do Mês`;
                  } else {
                      const diasW = ["Domingo", "Segunda-Feira", "Terça-Feira", "Quarta-Feira", "Quinta-Feira", "Sexta-Feira", "Sábado"];
                      freqStr = `Toda ${weekNum}ª ${diasW[day]}`;
                  }
              }
              freqStr = freqStr.replace('Toda 4º Sábado Bimestral', 'Todo 4º Sábado Bimestral');
          }

          const specialTagText = event.specialTag?.text ? String(event.specialTag.text).trim() : '';
          const isPeriodic = specialTagText.toUpperCase() === 'MENSAL' || specialTagText.toUpperCase() === 'BIMESTRAL';
          const validSpecialTag = specialTagText && !isPeriodic ? specialTagText : null;
          const cardImg = event.img || event.rawEvent?.imageUrl || event.rawEvent?.image || event.rawEvent?.img || event.rawEvent?.socialShareImage || BRAND_LOGOS.squareColor;
          const cardInterativos = resolveLinkedInterativos(
              event.rawEventId || event.rawEvent?.id,
              event.dateYMD,
              w.RAW_EVENT_INTERATIVOS,
              w.RAW_INTERATIVOS
          );
          const cardDateObj = new Date(event.dateISO);
          const cardInterativosWin = getInterativosWindowForDay(cardDateObj.getDay());
          const cardDjSchedule = event.interativosSchedule || event.rawEvent?.interativosSchedule || cardInterativosWin.label || '';
          const cardInterativosHtml = cardInterativos.length > 0
              ? `<div class="absolute inset-x-0 top-0 bottom-[74px] md:bottom-[80px] z-20 flex items-end justify-center pointer-events-none overflow-hidden">
                  <div class="absolute bottom-4 left-1/2 -translate-x-1/2 w-[72%] h-[58%] rounded-full blur-2xl opacity-35 pointer-events-none" style="background: radial-gradient(circle, ${escapeHtml(event.color || '#d10a0a')} 0%, rgba(28,26,143,0.4) 55%, transparent 80%);"></div>
                  ${cardInterativos.slice(0, 2).map((p, idx) => {
                      const pImg = escapeHtml(getInterativoPhotoUrl(p));
                      const pName = escapeHtml(p.apelido || p.nome || '');
                      const layerClass = idx === 0
                          ? 'z-20 h-[88%] max-w-[90%]'
                          : 'z-10 h-[72%] max-w-[80%] opacity-70 -translate-y-[20%]';
                      return `<div class="absolute bottom-0 left-1/2 -translate-x-1/2 flex items-end justify-center ${layerClass}">
                          <img src="${pImg}" alt="${pName}" onError="this.src='${BRAND_LOGOS.squareColor}'" class="h-full w-auto max-w-none object-contain object-bottom dj-tv-cutout" />
                          <div class="absolute inset-0 dj-tv-scanlines" style="-webkit-mask-image: url('${pImg}'); mask-image: url('${pImg}');"></div>
                      </div>`;
                  }).join('')}
                  <div class="absolute inset-x-0 bottom-0 h-[54%] z-[25] bg-gradient-to-t from-[#02040a] via-[#02040a]/75 to-transparent pointer-events-none"></div>
                </div>`
              : '';

          return `
              <div class="group relative min-w-[80vw] w-[80vw] shrink-0 md:min-w-0 md:w-auto h-[380px] md:h-[420px] snap-center flex flex-col event-neon-card overflow-hidden transition-all duration-300">
                  <div class="absolute inset-0 w-full h-[45%] md:h-[55%] overflow-hidden bg-black flex-1">
                      <img src="${cardImg}" onError="this.src='${BRAND_LOGOS.squareColor}'" class="w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-105" />
                      <div class="absolute inset-0 pointer-events-none mix-blend-color" style="background: ${OFFICIAL_EVENT_TINT_GRADIENT}; opacity: 0.45;"></div>
                      <div class="absolute inset-0 pointer-events-none" style="background: linear-gradient(135deg, rgba(209, 10, 10, 0.22) 0%, rgba(28, 26, 143, 0.25) 45%, #000000 92%);"></div>
                      
                      <div class="absolute top-3 left-0 right-3 flex justify-between gap-2 z-20 pointer-events-none">
                          <div id="proof-tag-car-${event.id}" class="bg-[#0c0c0c]/90 backdrop-blur-sm border border-white/5 px-2.5 py-1.5 flex items-center gap-2 ml-3" style="display: flex">
                              <span class="w-1.5 h-1.5 rounded-full bg-[#39b54a] animate-pulse"></span>
                              <span class="font-oswald text-[9px] text-white tracking-wider uppercase mt-[1px]"><span id="p-num-car-${event.id}" class="carousel-num-roll" style="display:inline-block; transition: transform 0.5s ease, opacity 0.5s ease;">0</span> INTERESSADOS</span>
                          </div>
                          <div class="bg-[#0c0c0c]/90 backdrop-blur-sm border border-white/5 px-2.5 py-1.5 flex items-center gap-2 ml-auto">
                              <span class="w-1.5 h-1.5 rounded-full animate-pulse" style="background: ${OFFICIAL_EVENT_GRADIENT}"></span>
                              <span id="countdown-car-${event.id}" class="font-oswald text-[9px] text-white tracking-wider uppercase mt-[1px]">--</span>
                          </div>
                      </div>
                      ${cardInterativosHtml}
                      ${special ? `<div class="absolute bottom-6 md:bottom-10 left-1/2 -translate-x-1/2 border px-3 py-1 font-alfa text-[10px] uppercase z-20 whitespace-nowrap rounded-[6px]" style="border-color: #d10a0a; color: #ffffff; background: rgba(2,4,10,0.85)">${special}</div>` : ''}
                  </div>
                  
                  <div class="flex flex-col h-full relative z-20 justify-end pb-5 pt-[100px] md:pt-[140px]">
                      <div class="flex flex-col items-center w-full px-5 pb-0">
                          ${validSpecialTag ? `
                              <div class="flex items-center gap-1.5 mb-1.5 flex-wrap justify-center">
                                  <span class="px-2 py-0.5 bg-black/60 font-oswald text-[9px] tracking-widest uppercase border inline-block whitespace-nowrap" style="border-color: #3b4cff; color: white; border-width: 0.5px;">${validSpecialTag}</span>
                              </div>
                          ` : ''}
                          <span class="font-oswald text-gray-400 text-[10px] uppercase tracking-[0.15em] mb-1">${event.dateStr} • ${event.time}</span>
                          <h3 class="font-alfa text-[1.4rem] md:text-[1.6rem] tracking-tighter text-center leading-none uppercase mb-1" style="color: #3b4cff">${event.title}</h3>
                          <span class="font-oswald text-[9px] md:text-[10px] uppercase tracking-wider text-center mb-1 text-[#d10a0a]">${freqStr}</span>
                          
                          ${(() => {
                              const parts: string[] = [];
                              if (cardInterativos.length > 0) {
                                  const first = cardInterativos[0];
                                  const social = getInterativoSocialDisplay(first);
                                  const name = escapeHtml(first.apelido || first.nome || '');
                                  if (name) parts.push(name);
                                  if (social.handle) parts.push(escapeHtml(social.handle));
                                  if (cardInterativos.length > 1) {
                                      const second = cardInterativos[1];
                                      const secondName = escapeHtml(second.apelido || second.nome || '');
                                      if (secondName) parts.push(`+ ${secondName}`);
                                  }
                              } else {
                                  parts.push('DJ + Interativo');
                              }
                              if (cardDjSchedule) {
                                  parts.push(escapeHtml(cardDjSchedule));
                              }
                              const pillText = parts.join(' • ');
                              return `<div class="flex items-center justify-center mt-2 mb-1 w-full px-1">
                                  <span class="inline-flex items-center justify-center px-2.5 py-1 rounded-[6px] bg-[#02040a]/85 border border-white/15 font-oswald text-[9px] md:text-[10px] uppercase tracking-wider text-gray-200 max-w-full truncate">
                                      ${pillText}
                                  </span>
                              </div>`;
                          })()}
                      </div>
                      <div class="mt-4 px-5 flex flex-col gap-2 relative z-30">
                          <a href="${eventUrl}" class="w-full btn-ingresso-hover text-center py-4 font-oswald text-[14px] md:text-[15px] font-bold uppercase tracking-widest rounded-[10px] flex items-center justify-center gap-2" style="border-width: 1px;">
                              COMPRAR INGRESSO &rarr;
                          </a>
                      </div>
                  </div>
              </div>
          `;
      }).join('');
  };

  w.renderGradePromos = function() {
      const today = new Date();
      for(let i=0; i<7; i++) {
          let targetDate = new Date(today);
          targetDate.setDate(today.getDate() + i);
          const wd = targetDate.getDay();
          const ev = w.getEventForDate(targetDate.getDate(), targetDate.getMonth(), targetDate.getFullYear());
          
          if (wd === 5 && ev) { 
              const promoSexta = document.getElementById('promo-sexta');
              if (promoSexta) {
                  if (ev.title === 'Full Fisters') {
                      promoSexta.innerHTML = `<div class="flex items-start gap-2"><i class="ph ph-star text-[#3b4cff] mt-0.5"></i><p class="font-barlow text-gray-300 text-xs leading-tight"><strong class="text-[#3b4cff] uppercase tracking-wider">Entrada Promocional:</strong><br>R$ 50 Grupo FIST</p></div>`;
                  } else if (ev.title === 'All Leather') {
                      promoSexta.innerHTML = `<div class="flex items-start gap-2"><i class="ph ph-star text-[#3b4cff] mt-0.5"></i><p class="font-barlow text-gray-300 text-xs leading-tight"><strong class="text-[#3b4cff] uppercase tracking-wider">Entrada Promocional:</strong><br>VIP Dress Code Total Leather</p></div>`;
                  } else {
                      promoSexta.innerHTML = '';
                  }
              }
          } else if (wd === 6 && ev) { 
              const promoSabado = document.getElementById('promo-sabado');
              if (promoSabado) {
                  if (ev.title === 'Fisting Night') {
                      promoSabado.innerHTML = `<div class="flex items-start gap-2"><i class="ph ph-star text-[#3b4cff] mt-0.5"></i><p class="font-barlow text-gray-300 text-xs leading-tight"><strong class="text-[#3b4cff] uppercase tracking-wider">Entrada Promocional:</strong><br>R$ 50 Grupo FIST</p></div>`;
                  } else {
                      promoSabado.innerHTML = '';
                  }
              }
          }
      }
  };

  w.scrollCarousel = function(id: string, dir: number) {
      const el = document.getElementById(id);
      if (el) {
          const scrollAmount = el.clientWidth * 0.8;
          el.scrollBy({ left: dir * scrollAmount, behavior: 'smooth' });
      }
  };
}
