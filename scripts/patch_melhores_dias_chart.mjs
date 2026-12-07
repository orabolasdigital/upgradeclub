import fs from 'fs';
import path from 'path';

const filePath = path.resolve('scripts/guides_content/melhores_dias_horarios.mjs');
let content = fs.readFileSync(filePath, 'utf-8');

const target = `    <div class="my-8 p-6 rounded-2xl bg-[#0F0F0F] border border-[#ff4d00]/30 shadow-[0_4px_25px_rgba(255,77,0,0.15)]">`;

const replacement = `    <!-- Portal do Gráfico de Frequência por Dia e Horário -->
    <div id="rgFrequencyChartPortal" class="my-8"></div>

    <div class="my-8 p-6 rounded-2xl bg-[#0F0F0F] border border-[#ff4d00]/30 shadow-[0_4px_25px_rgba(255,77,0,0.15)]">`;

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync(filePath, content, 'utf-8');
  console.log('✅ melhores_dias_horarios.mjs atualizado com o portal do gráfico!');
} else {
  console.error('❌ Alvo não encontrado em melhores_dias_horarios.mjs');
}
