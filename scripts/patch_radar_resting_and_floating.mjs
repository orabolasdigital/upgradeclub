import fs from 'fs';

process.chdir('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub');

// 1. PATCH src/lib/homeLogic.ts
let hl = fs.readFileSync('src/lib/homeLogic.ts', 'utf8');

// Atualizar radarStates para remover todas as segundas frases (sub: '') e atualizar RESTING
hl = hl.replace(
  `  const radarStates = {
      MAINTENANCE: { icon: 'gear', title: 'FECHADO PARA MANUTENÇÃO', sub: '', color: '#666' },
      PREPARING: { icon: 'gear', title: 'ESTAMOS NOS PREPARANDO', sub: 'ORGANIZANDO O CLUBE PARA MAIS TARDE', color: '#ff4d00' },
      OPENING: { icon: 'gear', title: 'DAQUI A POUCO ABRIMOS!', sub: 'QUASE TUDO PRONTO PARA RECEBER VOCÊ', color: '#ff9b0d' },
      OPERATING: { icon: 'graph', title: 'CLUBE EM OPERAÇÃO', sub: 'O CLIMA ESTÁ PEGANDO FOGO', color: '#ff4d00' },
      CLOSING: { icon: 'sleep', title: 'ORGANIZANDO PARA AMANHÃ', sub: 'ATÉ BREVE! ESTAMOS ORGANIZANDO A CASA', color: '#e67e22' },
      RESTING: { icon: 'battery', title: 'ESTAMOS DESCANSANDO', sub: 'RECARREGANDO AS ENERGIAS', color: '#333' }
  };`,
  `  const radarStates = {
      MAINTENANCE: { icon: 'gear', title: 'FECHADO PARA MANUTENÇÃO', sub: '', color: '#666' },
      PREPARING: { icon: 'gear', title: 'ESTAMOS NOS PREPARANDO', sub: '', color: '#ff4d00' },
      OPENING: { icon: 'gear', title: 'DAQUI A POUCO ABRIMOS!', sub: '', color: '#ff9b0d' },
      OPERATING: { icon: 'graph', title: 'CLUBE EM OPERAÇÃO', sub: '', color: '#ff4d00' },
      CLOSING: { icon: 'sleep', title: 'ORGANIZANDO PARA AMANHÃ', sub: '', color: '#e67e22' },
      RESTING: { icon: 'battery', title: 'ABRIREMOS EM BREVE', sub: '', color: '#ff4d00' }
  };`
);

// Atualizar restCfg fallback
hl = hl.replace(
  "const restCfg = w.HOME_CONFIG?.radarResting || { text: 'ESTAMOS DESCANSANDO', icon: 'battery' };",
  "const restCfg = w.HOME_CONFIG?.radarResting || { text: 'ABRIREMOS EM BREVE', icon: 'battery' };"
);

// Atualizar currentState nas condicionais de horários (remover sub)
hl = hl.replace(
  "sub: 'ORGANIZANDO O CLUBE PARA MAIS TARDE',",
  "sub: '',"
);
hl = hl.replace(
  "sub: 'ATÉ BREVE! ESTAMOS ORGANIZANDO A CASA',",
  "sub: '',"
);
hl = hl.replace(
  `              currentState = {
                  icon: restCfg.icon || 'battery',
                  title: restCfg.text || 'ESTAMOS DESCANSANDO',
                  sub: 'RECARREGANDO AS ENERGIAS',
                  color: '#ff4d00'
              };`,
  `              currentState = {
                  icon: restCfg.icon || 'battery',
                  title: restCfg.text || 'ABRIREMOS EM BREVE',
                  sub: '',
                  color: '#ff4d00'
              };`
);

// Atualizar bloco de renderização do estado estático para NÃO resetar o DOM a cada 1 segundo (evitando fricção na animação)
// e remover a segunda frase
const oldStaticBlock = `      if (!showGraph) {
          // ============================================
          // ESTADO ESTÁTICO (SEM O GRÁFICO DE BARRAS)
          // ============================================
          if (dot) dot.style.display = 'none';

          if (tag) {
              tag.classList.add('static-radar');
              tag.innerText = currentState.title;
              tag.style.setProperty('--status-color', currentState.color || '#ff4d00');
          }

          let iconKey = currentState.icon || 'gear';
          let svgIcon = radarSvgs[iconKey as keyof typeof radarSvgs] || radarSvgs.gear;

          main.innerHTML = \`
              <div class="state-content flex flex-col items-center justify-center w-full max-w-lg mx-auto py-6">
                  <div style="transform: scale(1.3); margin-bottom: 25px; filter: drop-shadow(0 0 12px \${currentState.color}60);">
                      \${svgIcon}
                  </div>
                  <div class="font-oswald font-light text-xl md:text-2xl lg:text-3xl text-center uppercase tracking-[0.18em]" style="color: \${currentState.color}; line-height: 1.3; font-weight: 300;">
                      \${currentState.title}
                  </div>
                  \${currentState.sub ? \`
                  <div class="font-oswald uppercase text-xs md:text-sm lg:text-base mt-4 text-center tracking-widest text-gray-400 font-light">
                      \${currentState.sub}
                  </div>\` : ''}
              </div>
          \`;

          w._lastRadarActiveIndex = -1;
          w.currentRadarVibeText = currentState.title;
          return;
      }`;

const newStaticBlock = `      if (!showGraph) {
          // ============================================
          // ESTADO ESTÁTICO (SEM O GRÁFICO DE BARRAS)
          // ============================================
          if (dot) dot.style.display = 'none';

          if (tag) {
              tag.classList.add('static-radar');
              tag.innerText = currentState.title;
              tag.style.setProperty('--status-color', currentState.color || '#ff4d00');
          }

          let iconKey = currentState.icon || 'gear';
          let svgIcon = radarSvgs[iconKey as keyof typeof radarSvgs] || radarSvgs.gear;

          // Trava de estabilidade: só recria o DOM se o estado ou título mudou, garantindo animação de floating 100% fluida e contínua
          const stateKey = \`static_\${iconKey}_\${currentState.title}_\${currentState.color}\`;
          if (w._lastRadarStaticKey !== stateKey || !main.querySelector('.state-content')) {
              w._lastRadarStaticKey = stateKey;
              main.innerHTML = \`
                  <div class="state-content flex flex-col items-center justify-center w-full max-w-lg mx-auto py-6">
                      <div class="radar-floating-icon" style="transform: scale(1.3); margin-bottom: 25px; filter: drop-shadow(0 0 12px \${currentState.color}60);">
                          \${svgIcon}
                      </div>
                      <div class="font-oswald font-light text-xl md:text-2xl lg:text-3xl text-center uppercase tracking-[0.18em]" style="color: \${currentState.color}; line-height: 1.3; font-weight: 300;">
                          \${currentState.title}
                      </div>
                  </div>
              \`;
          }

          w._lastRadarActiveIndex = -1;
          w.currentRadarVibeText = currentState.title;
          return;
      }

      // Resetar chave estática quando entrar em modo gráfico
      w._lastRadarStaticKey = null;`;

if (hl.includes(oldStaticBlock)) {
  hl = hl.replace(oldStaticBlock, newStaticBlock);
  console.log('✓ Replaced static block in homeLogic.ts');
} else {
  console.warn('⚠️ oldStaticBlock not matched directly in homeLogic.ts, using regex');
  hl = hl.replace(
    /if \(!showGraph\) \{[\s\S]*?w\.currentRadarVibeText = currentState\.title;\s*return;\s*\}/,
    newStaticBlock
  );
  console.log('✓ Replaced static block via regex in homeLogic.ts');
}

fs.writeFileSync('src/lib/homeLogic.ts', hl, 'utf8');
console.log('✓ src/lib/homeLogic.ts updated');

// 2. PATCH src/components/admin/AdminHomeConfig.tsx
let admin = fs.readFileSync('src/components/admin/AdminHomeConfig.tsx', 'utf8');

admin = admin.replace(
  "radarResting: { text: 'ESTAMOS DESCANSANDO', icon: 'battery' },",
  "radarResting: { text: 'ABRIREMOS EM BREVE', icon: 'battery' },"
);
admin = admin.replace(
  "data.radarResting = { text: 'ESTAMOS DESCANSANDO', icon: 'battery' };",
  "data.radarResting = { text: 'ABRIREMOS EM BREVE', icon: 'battery' };"
);
admin = admin.replace(
  '<label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Aviso Base (ex: Estamos descansando)</label>',
  '<label className="block font-oswald text-gray-500 uppercase text-[10px] mb-1">Aviso Base (ex: Abriremos em breve)</label>'
);

fs.writeFileSync('src/components/admin/AdminHomeConfig.tsx', admin, 'utf8');
console.log('✓ src/components/admin/AdminHomeConfig.tsx updated');

// 3. PATCH src/index.css
let css = fs.readFileSync('src/index.css', 'utf8');

css = css.replace(
  '.float { animation: floatIcon 3s ease-in-out infinite; }',
  '.float { animation: floatIcon 4.5s ease-in-out infinite; will-change: transform; }'
);

css = css.replace(
  '@keyframes floatIcon { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }',
  '@keyframes floatIcon { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }'
);

fs.writeFileSync('src/index.css', css, 'utf8');
console.log('✓ src/index.css updated');
