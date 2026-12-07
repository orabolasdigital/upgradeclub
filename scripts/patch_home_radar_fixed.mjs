import fs from 'fs';

// 1. ATUALIZAR src/lib/homeLogic.ts
const homeLogicPath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/src/lib/homeLogic.ts';
let homeLogic = fs.readFileSync(homeLogicPath, 'utf8');

const targetRadarSection = `      const currentMonthKey = \`\${now.getFullYear()}-\${String(now.getMonth() + 1).padStart(2, '0')}\`;
      const targetDowStr = targetDow.toString();
      let customRadarParamsRaw = (w.HOME_CONFIG?.radarMonthlySchedule && w.HOME_CONFIG.radarMonthlySchedule[currentMonthKey] && (w.HOME_CONFIG.radarMonthlySchedule[currentMonthKey][targetDowStr] || w.HOME_CONFIG.radarMonthlySchedule[currentMonthKey][targetDow])) ||
          (w.HOME_CONFIG?.radarWeeklySchedule && (w.HOME_CONFIG.radarWeeklySchedule[targetDowStr] || w.HOME_CONFIG.radarWeeklySchedule[targetDow])) || 
          (w.HOME_CONFIG?.radarScheduleData) || 
          [
           { time: "17h", val: 17.0, pct: 15, vibe: "✨ Aquecimento & Preparação" },
           { time: "18h", val: 18.0, pct: 20, vibe: "🔥 Começou a animação" },
           { time: "19h", val: 19.0, pct: 60, vibe: "🥵 Tá quente o negócio" },
           { time: "20h", val: 20.0, pct: 95, vibe: "🌋 Tá fervendo" },
           { time: "21h", val: 21.0, pct: 85, vibe: "💥 Pegando fogo" },
           { time: "22h", val: 22.0, pct: 50, vibe: "🌡️ Clima segue quente" },
           { time: "23h", val: 23.0, pct: 30, vibe: "✨ Movimento constante" },
           { time: "00h", val: 0.0, pct: 15, vibe: "👋 Despedidas" }
          ];`;

const replacementRadarSection = `      // TABELA OFICIAL FIXA DE PROPORÇÕES DO RADAR (ENVIADA PELO CLIENTE)
      const RADAR_FIXO_CLIENTE: Record<number, any[]> = {
        // Domingo (0): 17h a 00h (Pico: 30% às 20h)
        0: [
          { time: "17h", val: 17.0, lotacao: 2,  pct: 9,  vibe: "✨ Aquecimento & Preparação" },
          { time: "18h", val: 18.0, lotacao: 8,  pct: 26, vibe: "🔥 Começou a animação" },
          { time: "19h", val: 19.0, lotacao: 20, pct: 64, vibe: "🥵 Tá esquentando" },
          { time: "20h", val: 20.0, lotacao: 30, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "21h", val: 21.0, lotacao: 20, pct: 64, vibe: "💥 Clima super quente" },
          { time: "22h", val: 22.0, lotacao: 12, pct: 38, vibe: "🌡️ Movimento constante" },
          { time: "23h", val: 23.0, lotacao: 5,  pct: 17, vibe: "✨ Clima agradável" },
          { time: "00h", val: 0.0,  lotacao: 3,  pct: 10, vibe: "👋 Despedidas" }
        ],
        // Segunda (1): Fechado
        1: [],
        // Terça (2): Fechado
        2: [],
        // Quarta (3): 17h a 00h (Pico: 30% às 20h)
        3: [
          { time: "17h", val: 17.0, lotacao: 1,  pct: 8,  vibe: "✨ Aquecimento & Preparação" },
          { time: "18h", val: 18.0, lotacao: 5,  pct: 17, vibe: "🔥 Começou a animação" },
          { time: "19h", val: 19.0, lotacao: 18, pct: 60, vibe: "🥵 Tá esquentando" },
          { time: "20h", val: 20.0, lotacao: 30, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "21h", val: 21.0, lotacao: 25, pct: 80, vibe: "💥 Pegando fogo" },
          { time: "22h", val: 22.0, lotacao: 13, pct: 42, vibe: "🌡️ Clima segue quente" },
          { time: "23h", val: 23.0, lotacao: 5,  pct: 17, vibe: "✨ Movimento constante" },
          { time: "00h", val: 0.0,  lotacao: 2,  pct: 9,  vibe: "👋 Despedidas" }
        ],
        // Quinta (4): 17h a 00h (Pico: 30% às 21h)
        4: [
          { time: "17h", val: 17.0, lotacao: 1,  pct: 8,  vibe: "✨ Aquecimento & Preparação" },
          { time: "18h", val: 18.0, lotacao: 10, pct: 32, vibe: "🔥 Começou a animação" },
          { time: "19h", val: 19.0, lotacao: 14, pct: 45, vibe: "🌡️ Temperatura aumentou" },
          { time: "20h", val: 20.0, lotacao: 25, pct: 80, vibe: "🥵 Tá quente o negócio" },
          { time: "21h", val: 21.0, lotacao: 30, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "22h", val: 22.0, lotacao: 14, pct: 45, vibe: "💥 Clima segue quente" },
          { time: "23h", val: 23.0, lotacao: 5,  pct: 17, vibe: "✨ Movimento constante" },
          { time: "00h", val: 0.0,  lotacao: 1,  pct: 8,  vibe: "👋 Despedidas" }
        ],
        // Sexta (5): 17h a 00h (Pico: 28% às 21h)
        5: [
          { time: "17h", val: 17.0, lotacao: 1,  pct: 8,  vibe: "✨ Aquecimento & Preparação" },
          { time: "18h", val: 18.0, lotacao: 5,  pct: 18, vibe: "🔥 Começou a animação" },
          { time: "19h", val: 19.0, lotacao: 10, pct: 34, vibe: "🌡️ Temperatura aumentou" },
          { time: "20h", val: 20.0, lotacao: 19, pct: 65, vibe: "🥵 Tá quente o negócio" },
          { time: "21h", val: 21.0, lotacao: 28, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "22h", val: 22.0, lotacao: 20, pct: 68, vibe: "💥 Pegando fogo" },
          { time: "23h", val: 23.0, lotacao: 15, pct: 51, vibe: "✨ Clima segue quente" },
          { time: "00h", val: 0.0,  lotacao: 2,  pct: 9,  vibe: "👋 Despedidas" }
        ],
        // Sábado (6): 18h a 02h (Pico: 27% às 22h)
        6: [
          { time: "18h", val: 18.0, lotacao: 3,  pct: 12, vibe: "✨ Início da noite" },
          { time: "19h", val: 19.0, lotacao: 5,  pct: 18, vibe: "🔥 Começou a animação" },
          { time: "20h", val: 20.0, lotacao: 10, pct: 35, vibe: "🌡️ Temperatura aumentou" },
          { time: "21h", val: 21.0, lotacao: 20, pct: 70, vibe: "🥵 Tá quente o negócio" },
          { time: "22h", val: 22.0, lotacao: 27, pct: 95, vibe: "🌋 Tá fervendo" },
          { time: "23h", val: 23.0, lotacao: 18, pct: 64, vibe: "💥 Pegando fogo" },
          { time: "00h", val: 0.0,  lotacao: 10, pct: 35, vibe: "✨ Pista a mil" },
          { time: "01h", val: 1.0,  lotacao: 5,  pct: 18, vibe: "🔥 Madrugada quente" },
          { time: "02h", val: 2.0,  lotacao: 2,  pct: 9,  vibe: "👋 Saideira & Despedidas" }
        ]
      };

      const targetDowStr = targetDow.toString();
      // Prioridade absoluta para a tabela fixa de dados oficiais
      let customRadarParamsRaw = (w.HOME_CONFIG?.radarWeeklySchedule && (w.HOME_CONFIG.radarWeeklySchedule[targetDowStr] || w.HOME_CONFIG.radarWeeklySchedule[targetDow])) ||
          RADAR_FIXO_CLIENTE[targetDow] ||
          RADAR_FIXO_CLIENTE[3];`;

if (homeLogic.includes(targetRadarSection)) {
  homeLogic = homeLogic.replace(targetRadarSection, replacementRadarSection);
  console.log('homeLogic: fixed radar proportions updated');
} else {
  console.log('homeLogic: target not found');
}

// Atualizar tooltip para exibir lotação e vibe
const oldTooltip = 'web.innerHTML = `<div class="radar-bar-group" style="height:${parseFloat(p.pct) || 20}%"><div class="radar-tooltip"><div class="tooltip-text">${p.vibe || \'Sem info\'}</div></div><div class="radar-bar" style="min-height: 10px;"></div></div><div class="radar-time-label">${p.time}</div>`;';
const newTooltip = 'web.innerHTML = `<div class="radar-bar-group" style="height:${parseFloat(p.pct) || 20}%"><div class="radar-tooltip"><div class="tooltip-text">${p.lotacao !== undefined ? p.lotacao + \'% • \' : \'\'}${p.vibe || \'Sem info\'}</div></div><div class="radar-bar" style="min-height: 10px;"></div></div><div class="radar-time-label">${p.time}</div>`;';

if (homeLogic.includes(oldTooltip)) {
  homeLogic = homeLogic.replace(oldTooltip, newTooltip);
  console.log('homeLogic: tooltip updated with lotacao');
}

fs.writeFileSync(homeLogicPath, homeLogic, 'utf8');

// 2. ATUALIZAR src/pages/Home.tsx (Remover recálculo dinâmico indesejado)
const homePath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/src/pages/Home.tsx';
let homeContent = fs.readFileSync(homePath, 'utf8');

const oldHomeSync = `          // Sincronizar radar do mês corrente baseado nos fechamentos de caixa
          const now = new Date();
          const currentMonthKey = \`\${now.getFullYear()}-\${String(now.getMonth() + 1).padStart(2, '0')}\`;
          if (cfg?.radarMonthlySchedule && cfg.radarMonthlySchedule[currentMonthKey]) {
              cfg.radarWeeklySchedule = cfg.radarMonthlySchedule[currentMonthKey];
          } else {
              // Recálculo automático em background caso seja a virada do mês ou inicialização
              import('../lib/radarMovementService').then(m => m.recalcularRadarMovimento()).catch(() => {});
          }`;

const newHomeSync = `          // Radar com dados fixos oficiais conforme proporção da tabela do cliente
          // (Recálculo dinâmico desativado a pedido do cliente para preservar proporções reais)`;

if (homeContent.includes(oldHomeSync)) {
  homeContent = homeContent.replace(oldHomeSync, newHomeSync);
  console.log('Home.tsx: automatic radar recalculation removed');
  fs.writeFileSync(homePath, homeContent, 'utf8');
}

// 3. ATUALIZAR src/pages/pdv/tabs/PDVFechamento.tsx (Remover recálculo dinâmico ao fechar caixa)
const fechamentoPath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/src/pages/pdv/tabs/PDVFechamento.tsx';
let fechamentoContent = fs.readFileSync(fechamentoPath, 'utf8');

const oldFechamentoRecalc = `      // Recalcular dinamicamente as médias horárias do Radar da Home cruzando os fechamentos
      try {
        const { recalcularRadarMovimento } = await import("../../../lib/radarMovementService");
        recalcularRadarMovimento(db).catch(err => console.error("[Fechamento] Erro ao recalcular radar da Home:", err));
      } catch (err) {
        console.error("[Fechamento] Erro importando radarMovementService:", err);
      }`;

const newFechamentoRecalc = `      // Radar da Home mantido com dados fixos oficiais proporcionais fornecidos pelo cliente`;

if (fechamentoContent.includes(oldFechamentoRecalc)) {
  fechamentoContent = fechamentoContent.replace(oldFechamentoRecalc, newFechamentoRecalc);
  console.log('PDVFechamento.tsx: radar recalculation on caixa close removed');
  fs.writeFileSync(fechamentoPath, fechamentoContent, 'utf8');
}

console.log('All radar patches completed!');
