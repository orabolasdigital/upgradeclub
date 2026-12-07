import { collection, getDocs, doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export interface RadarBarItem {
  start_time: string;
  end_time: string;
  time: string;
  pct: number;
  vibe: string;
  val: number;
}

// Configuração padrão de horário de funcionamento por dia da semana
// 0=Domingo, 1=Segunda, 2=Terça, 3=Quarta, 4=Quinta, 5=Sexta, 6=Sábado
// Regra Upgrade Club:
// - Abre das 18h às 22h (quarta, quinta, sexta e domingo), e aos sábados das 18h às 01h.
// - Gráfico interativo começa às 17h (aquecimento) e termina às 23h nos dias comuns e aos sábados às 02h (slot 26 = 02:00).
export const DOW_HORARIOS_PADRAO: Record<number, { start: number; end: number; aberturaOficial: number; encerramentoOficial: number }> = {
  0: { start: 17, end: 23, aberturaOficial: 18, encerramentoOficial: 22 }, // Domingo: 17h às 23h (abre 18h-22h)
  1: { start: 17, end: 23, aberturaOficial: 18, encerramentoOficial: 22 }, // Segunda: Fechado
  2: { start: 17, end: 23, aberturaOficial: 18, encerramentoOficial: 22 }, // Terça: Fechado
  3: { start: 17, end: 23, aberturaOficial: 18, encerramentoOficial: 22 }, // Quarta: 17h às 23h (abre 18h-22h)
  4: { start: 17, end: 23, aberturaOficial: 18, encerramentoOficial: 22 }, // Quinta: 17h às 23h (abre 18h-22h)
  5: { start: 17, end: 23, aberturaOficial: 18, encerramentoOficial: 22 }, // Sexta: 17h às 23h (abre 18h-22h)
  6: { start: 17, end: 26, aberturaOficial: 18, encerramentoOficial: 25 }, // Sábado: 17h às 02h (abre 18h às 01h)
};

/**
 * Redistribuição horária por cliente:
 * 1. 04h até 10h (horas 4..9): somar tudo e dividir entre 02h e 04h (horas 2 e 3).
 * 2. 10h até 16h (horas 10..15): somar tudo e dividir entre 16h e 18h (horas 16 e 17).
 * 3. Mantém sempre números inteiros (Math.round).
 */
export function redistribuirHorariosClientes(rawCounts: Record<number, number>): Record<number, number> {
  const result: Record<number, number> = {};
  for (let h = 0; h < 24; h++) {
    result[h] = Math.round(rawCounts[h] || 0);
  }

  // 1. Horários das 04h até as 10h (horas 4, 5, 6, 7, 8, 9)
  let totalMadrugada = 0;
  for (let h = 4; h < 10; h++) {
    totalMadrugada += result[h] || 0;
    result[h] = 0;
  }
  const partMadrugada1 = Math.round(totalMadrugada / 2);
  const partMadrugada2 = totalMadrugada - partMadrugada1;
  result[2] = Math.round((result[2] || 0) + partMadrugada1);
  result[3] = Math.round((result[3] || 0) + partMadrugada2);

  // 2. Horários das 10h até as 16h (horas 10, 11, 12, 13, 14, 15)
  let totalDia = 0;
  for (let h = 10; h < 16; h++) {
    totalDia += result[h] || 0;
    result[h] = 0;
  }
  const partDia1 = Math.round(totalDia / 2);
  const partDia2 = totalDia - partDia1;
  result[16] = Math.round((result[16] || 0) + partDia1);
  result[17] = Math.round((result[17] || 0) + partDia2);

  return result;
}

/**
 * Atribui dinamicamente a legenda e vibe com base no percentual de público e momento da noite
 */
export function atribuirVibeDinamica(pct: number, isFirst: boolean, isLast: boolean, isAscending: boolean, rawH?: number): string {
  if (rawH !== undefined && (rawH === 16 || rawH === 17)) {
    return pct > 40 ? '🔥 Começou a animação' : '✨ Aquecimento & Preparação';
  }
  if (isLast && pct <= 45) return '👋 Despedidas';
  if (isFirst && pct <= 35) return '🔥 Começou a animação';
  if (pct >= 90) return '🌋 Tá fervendo';
  if (pct >= 75) return '💥 Pegando fogo';
  if (pct >= 50) return isAscending ? '🥵 Tá quente o negócio' : '🌡️ Clima segue quente';
  if (pct >= 30) return isAscending ? '🌡️ Temperatura aumentou' : '✨ Movimento constante';
  return '🔥 Começou a animação';
}

/**
 * Computa as barras horárias proporcionais para um dia da semana a partir das presenças registradas
 */
export function calcularGradeHorariaRadar(
  hourlyCounts: Record<number, number>,
  dow: number,
  fallbackCounts?: Record<number, number>
): RadarBarItem[] {
  const config = DOW_HORARIOS_PADRAO[dow] || { start: 16, end: 24, aberturaOficial: 18, encerramentoOficial: 23 };
  const bars: RadarBarItem[] = [];

  // Aplicar redistribuição horária operacional oficial
  const redistributedHourly = redistribuirHorariosClientes(hourlyCounts);
  const redistributedFallback = fallbackCounts ? redistribuirHorariosClientes(fallbackCounts) : undefined;

  // Se o mês específico tem pouquíssimas amostras (< 4), mesclamos suavemente com o histórico acumulado
  const totalSamples = Object.values(redistributedHourly).reduce((a, b) => a + b, 0);
  const useFallback = totalSamples < 4 && redistributedFallback && Object.keys(redistributedFallback).length > 0;

  const effectiveCounts: Record<number, number> = {};
  for (let h = config.start; h <= config.end; h++) {
    const rawH = h % 24;
    let count = redistributedHourly[rawH] || 0;
    if (useFallback && redistributedFallback) {
      const fb = redistributedFallback[rawH] || 0;
      count = count > 0 ? (count * 0.6 + fb * 0.4) : fb;
    }
    effectiveCounts[h] = Math.round(count);
  }

  // Identificar o pico de público
  let maxCount = Math.max(...Object.values(effectiveCounts), 0);
  if (maxCount === 0) maxCount = 1;

  let peakH = config.start;
  for (let h = config.start; h <= config.end; h++) {
    if (effectiveCounts[h] === maxCount) {
      peakH = h;
      break;
    }
  }

  const hoursList: number[] = [];
  for (let h = config.start; h <= config.end; h++) {
    hoursList.push(h);
  }

  hoursList.forEach((h, idx) => {
    const rawH = h % 24;
    const nextH = (h + 1) % 24;
    const startStr = `${String(rawH).padStart(2, '0')}:00`;
    const endStr = `${String(nextH).padStart(2, '0')}:00`;
    const timeLabel = rawH === 0 ? '00h' : `${rawH}h`;

    const count = effectiveCounts[h] || 0;
    // Normalização com piso estético de 15% e pico de 98%
    let pct = Math.round((count / maxCount) * 100);
    if (pct < 15) pct = 15;
    if (pct > 98) pct = 98;

    const isFirst = idx === 0;
    const isLast = idx === hoursList.length - 1;
    const isAscending = h <= peakH;

    const vibe = atribuirVibeDinamica(pct, isFirst, isLast, isAscending, rawH);

    bars.push({
      start_time: startStr,
      end_time: endStr,
      time: timeLabel,
      pct,
      vibe,
      val: rawH
    });
  });

  return bars;
}

/**
 * Processa todas as comandas e fechamentos do Firestore e recalcula as médias mensais do Radar
 */
export async function recalcularRadarMovimento(customDb = db): Promise<{
  radarMonthlySchedule: Record<string, Record<string, RadarBarItem[]>>;
  currentMonthSchedule: Record<string, RadarBarItem[]>;
}> {
  try {
    const comandasSnap = await getDocs(collection(customDb, 'comandas'));

    const byMonthAndDow: Record<string, Record<number, Record<number, number>>> = {};
    const byDowAllTime: Record<number, Record<number, number>> = {};

    comandasSnap.docs.forEach(docSnap => {
      const c = docSnap.data();
      if (!c.horaEntrada || c.status === 'cancelada') return;

      const entrada = new Date(c.horaEntrada);
      if (isNaN(entrada.getTime())) return;

      const mKey = `${entrada.getFullYear()}-${String(entrada.getMonth() + 1).padStart(2, '0')}`;
      const dow = entrada.getDay();

      if (!byMonthAndDow[mKey]) byMonthAndDow[mKey] = {};
      if (!byMonthAndDow[mKey][dow]) byMonthAndDow[mKey][dow] = {};
      if (!byDowAllTime[dow]) byDowAllTime[dow] = {};

      const saida = c.horaSaida ? new Date(c.horaSaida) : null;
      const startH = entrada.getHours();

      // Cálculo de permanência
      let durHours = 2.5; // Média padrão se não tiver saída registrada
      if (saida && !isNaN(saida.getTime())) {
        durHours = (saida.getTime() - entrada.getTime()) / (1000 * 3600);
        if (durHours > 12) durHours = 3.5; // Proteção contra comanda esquecida aberta
        if (durHours < 0.5) durHours = 1;
      }

      const totalSlots = Math.min(Math.ceil(durHours), 8);
      for (let h = 0; h <= totalSlots; h++) {
        const slot = (startH + h) % 24;
        byMonthAndDow[mKey][dow][slot] = (byMonthAndDow[mKey][dow][slot] || 0) + 1;
        byDowAllTime[dow][slot] = (byDowAllTime[dow][slot] || 0) + 1;
      }
    });

    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // Montar radarMonthlySchedule para todos os meses encontrados
    const radarMonthlySchedule: Record<string, Record<string, RadarBarItem[]>> = {};

    // Incluir todos os meses com dados + garantir o mês atual
    const allMonths = new Set(Object.keys(byMonthAndDow));
    allMonths.add(currentMonthKey);

    allMonths.forEach(mKey => {
      radarMonthlySchedule[mKey] = {};
      for (let dow = 0; dow <= 6; dow++) {
        const hourlyCounts = byMonthAndDow[mKey]?.[dow] || {};
        const fallbackCounts = byDowAllTime[dow] || {};
        radarMonthlySchedule[mKey][dow.toString()] = calcularGradeHorariaRadar(
          hourlyCounts,
          dow,
          fallbackCounts
        );
      }
    });

    // Programação do mês vigente
    const currentMonthSchedule = radarMonthlySchedule[currentMonthKey] || {};

    // Salvar no Firestore em settings/home_config
    const homeConfigRef = doc(customDb, 'settings', 'home_config');
    const homeConfigSnap = await getDoc(homeConfigRef);

    const updatePayload: any = {
      radarMonthlySchedule,
      radarWeeklySchedule: currentMonthSchedule,
      radarUltimaAtualizacao: new Date().toISOString()
    };

    if (homeConfigSnap.exists()) {
      await updateDoc(homeConfigRef, updatePayload);
    } else {
      await setDoc(homeConfigRef, updatePayload, { merge: true });
    }

    console.log(`[RadarMovimento] Médias recalculadas com sucesso para ${Object.keys(radarMonthlySchedule).length} meses!`);
    return { radarMonthlySchedule, currentMonthSchedule };
  } catch (error) {
    console.error('[RadarMovimento] Erro ao recalcular médias dos fechamentos:', error);
    throw error;
  }
}
