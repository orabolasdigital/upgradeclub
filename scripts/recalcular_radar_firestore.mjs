import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, getDoc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "rgbarclub");

// Regra do gráfico interativo atualizada:
// - Abre às 18h e vai até 23h (domingo a sexta) -> gráfico começa às 17h e vai até 24h (00h)
// - Aos sábados vai até 02h -> gráfico começa às 17h e vai até as 03h (slot 27)
const DOW_HORARIOS_PADRAO = {
  0: { start: 17, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Domingo: 17h às 00h
  1: { start: 17, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Segunda: 17h às 00h
  2: { start: 17, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Terça: 17h às 00h
  3: { start: 17, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Quarta: 17h às 00h
  4: { start: 17, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Quinta: 17h às 00h
  5: { start: 17, end: 24, aberturaOficial: 18, encerramentoOficial: 23 }, // Sexta: 17h às 00h
  6: { start: 17, end: 27, aberturaOficial: 18, encerramentoOficial: 26 }, // Sábado: 17h às 03h (27 = 03:00)
};

function redistribuirHorariosClientes(rawCounts) {
  const result = {};
  for (let h = 0; h < 24; h++) {
    result[h] = Math.round(rawCounts[h] || 0);
  }

  // 1. Horários das 04h até as 10h (horas 4..9) -> dividir entre 02h e 04h (horas 2 e 3)
  let totalMadrugada = 0;
  for (let h = 4; h < 10; h++) {
    totalMadrugada += result[h] || 0;
    result[h] = 0;
  }
  const partMadrugada1 = Math.round(totalMadrugada / 2);
  const partMadrugada2 = totalMadrugada - partMadrugada1;
  result[2] = Math.round((result[2] || 0) + partMadrugada1);
  result[3] = Math.round((result[3] || 0) + partMadrugada2);

  // 2. Horários das 10h até as 16h (horas 10..15) -> dividir entre 16h e 18h (horas 16 e 17)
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

function atribuirVibeDinamica(pct, isFirst, isLast, isAscending, rawH) {
  if (rawH === 17) {
    return '✨ Aquecimento & Preparação';
  }
  if (isLast && pct <= 45) return '👋 Despedidas';
  if (isFirst && pct <= 35) return '🔥 Começou a animação';
  if (pct >= 90) return '🌋 Tá fervendo';
  if (pct >= 75) return '💥 Pegando fogo';
  if (pct >= 50) return isAscending ? '🥵 Tá quente o negócio' : '🌡️ Clima segue quente';
  if (pct >= 30) return isAscending ? '🌡️ Temperatura aumentou' : '✨ Movimento constante';
  return '🔥 Começou a animação';
}

function calcularGradeHoraria(hourlyCounts, dow, fallbackCounts) {
  const config = DOW_HORARIOS_PADRAO[dow] || { start: 17, end: 24, aberturaOficial: 18, encerramentoOficial: 23 };
  const bars = [];

  const redistributedHourly = redistribuirHorariosClientes(hourlyCounts);
  const redistributedFallback = fallbackCounts ? redistribuirHorariosClientes(fallbackCounts) : undefined;

  const totalSamples = Object.values(redistributedHourly).reduce((a, b) => a + b, 0);
  const useFallback = totalSamples < 4 && redistributedFallback && Object.keys(redistributedFallback).length > 0;

  const effectiveCounts = {};
  for (let h = config.start; h <= config.end; h++) {
    const rawH = h % 24;
    let count = redistributedHourly[rawH] || 0;
    if (useFallback && redistributedFallback) {
      const fb = redistributedFallback[rawH] || 0;
      count = count > 0 ? (count * 0.6 + fb * 0.4) : fb;
    }
    effectiveCounts[h] = Math.round(count);
  }

  let maxCount = Math.max(...Object.values(effectiveCounts), 0);
  if (maxCount === 0) maxCount = 1;

  let peakH = config.start;
  for (let h = config.start; h <= config.end; h++) {
    if (effectiveCounts[h] === maxCount) {
      peakH = h;
      break;
    }
  }

  const hoursList = [];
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

async function run() {
  console.log("Iniciando recalculo do Radar e liberacao do banner no Firestore...");

  // 1. Obter config atual de settings/home_config
  const homeRef = doc(db, 'settings', 'home_config');
  const homeSnap = await getDoc(homeRef);
  if (!homeSnap.exists()) {
    console.error("settings/home_config nao encontrado!");
    return;
  }
  const homeData = homeSnap.data();
  console.log("Estado atual de maintenanceNotice:", homeData.maintenanceNotice);

  // 2. Coletar comandas para recalcular horários
  console.log("Buscando comandas no Firestore...");
  const comandasSnap = await getDocs(collection(db, 'comandas'));
  console.log(`Total de comandas encontradas: ${comandasSnap.size}`);

  const byMonthAndDow = {};
  const byDowAllTime = {};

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

    let durHours = 2.5;
    if (saida && !isNaN(saida.getTime())) {
      durHours = (saida.getTime() - entrada.getTime()) / (1000 * 3600);
      if (durHours > 12) durHours = 3.5;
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

  const radarMonthlySchedule = {};
  const allMonths = new Set(Object.keys(byMonthAndDow));
  allMonths.add(currentMonthKey);

  allMonths.forEach(mKey => {
    radarMonthlySchedule[mKey] = {};
    for (let dow = 0; dow <= 6; dow++) {
      const hourlyCounts = byMonthAndDow[mKey]?.[dow] || {};
      const fallbackCounts = byDowAllTime[dow] || {};
      radarMonthlySchedule[mKey][dow.toString()] = calcularGradeHoraria(
        hourlyCounts,
        dow,
        fallbackCounts
      );
    }
  });

  const currentMonthSchedule = radarMonthlySchedule[currentMonthKey] || {};

  // Atualizar maintenanceNotice para disabled e gravar as novas grades de radar
  const maintenanceUpdate = {
    ...(homeData.maintenanceNotice || {}),
    enabled: false,
    mode: 'off',
    updatedAt: new Date().toISOString()
  };

  const updatePayload = {
    maintenanceNotice: maintenanceUpdate,
    radarMonthlySchedule,
    radarWeeklySchedule: currentMonthSchedule,
    radarScheduleData: currentMonthSchedule["3"] || [], // fallback padrão: quarta-feira
    radarUltimaAtualizacao: new Date().toISOString()
  };

  await updateDoc(homeRef, updatePayload);
  console.log("settings/home_config atualizado com sucesso!");
  console.log("maintenanceNotice agora esta:", maintenanceUpdate);
  console.log("Exemplo de grade calculada para Quarta-feira (dow 3):", currentMonthSchedule["3"]?.map(b => `${b.time} (${b.pct}%) - ${b.vibe}`));
  console.log("Exemplo de grade calculada para Sabado (dow 6):", currentMonthSchedule["6"]?.map(b => `${b.time} (${b.pct}%) - ${b.vibe}`));
}

run().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
