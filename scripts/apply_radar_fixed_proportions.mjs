import { initializeApp } from 'firebase/app';
import { initializeFirestore, doc, getDoc, updateDoc } from 'firebase/firestore';
import fs from 'fs';

const envContent = fs.readFileSync('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/.env', 'utf8');
const envLines = envContent.split('\n');
const env = {};
for (const line of envLines) {
  const [k, ...v] = line.split('=');
  if (k && v) env[k.trim()] = v.join('=').trim().replace(/^["']|["']$/g, '');
}

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'rgbarclub',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID
});

const db = initializeFirestore(app, {}, 'rgbarclub');

// Tabela oficial exata enviada pelo usuário
export const RADAR_PROPORCOES_OFICIAIS = {
  // Domingo (0): 17h a 00h (Pico: 30% às 20h)
  0: [
    { time: "17h", val: 17.0, lotacao: 2,  pct: 9,  vibe: "✨ Aquecimento & Preparação", start_time: "17:00", end_time: "18:00" },
    { time: "18h", val: 18.0, lotacao: 8,  pct: 26, vibe: "🔥 Começou a animação", start_time: "18:00", end_time: "19:00" },
    { time: "19h", val: 19.0, lotacao: 20, pct: 64, vibe: "🥵 Tá esquentando", start_time: "19:00", end_time: "20:00" },
    { time: "20h", val: 20.0, lotacao: 30, pct: 95, vibe: "🌋 Tá fervendo", start_time: "20:00", end_time: "21:00" },
    { time: "21h", val: 21.0, lotacao: 20, pct: 64, vibe: "💥 Clima super quente", start_time: "21:00", end_time: "22:00" },
    { time: "22h", val: 22.0, lotacao: 12, pct: 38, vibe: "🌡️ Movimento constante", start_time: "22:00", end_time: "23:00" },
    { time: "23h", val: 23.0, lotacao: 5,  pct: 17, vibe: "✨ Clima agradável", start_time: "23:00", end_time: "00:00" },
    { time: "00h", val: 0.0,  lotacao: 3,  pct: 10, vibe: "👋 Despedidas", start_time: "00:00", end_time: "01:00" }
  ],
  // Segunda (1): Fechado
  1: [],
  // Terça (2): Fechado
  2: [],
  // Quarta (3): 17h a 00h (Pico: 30% às 20h)
  3: [
    { time: "17h", val: 17.0, lotacao: 1,  pct: 8,  vibe: "✨ Aquecimento & Preparação", start_time: "17:00", end_time: "18:00" },
    { time: "18h", val: 18.0, lotacao: 5,  pct: 17, vibe: "🔥 Começou a animação", start_time: "18:00", end_time: "19:00" },
    { time: "19h", val: 19.0, lotacao: 18, pct: 60, vibe: "🥵 Tá esquentando", start_time: "19:00", end_time: "20:00" },
    { time: "20h", val: 20.0, lotacao: 30, pct: 95, vibe: "🌋 Tá fervendo", start_time: "20:00", end_time: "21:00" },
    { time: "21h", val: 21.0, lotacao: 25, pct: 80, vibe: "💥 Pegando fogo", start_time: "21:00", end_time: "22:00" },
    { time: "22h", val: 22.0, lotacao: 13, pct: 42, vibe: "🌡️ Clima segue quente", start_time: "22:00", end_time: "23:00" },
    { time: "23h", val: 23.0, lotacao: 5,  pct: 17, vibe: "✨ Movimento constante", start_time: "23:00", end_time: "00:00" },
    { time: "00h", val: 0.0,  lotacao: 2,  pct: 9,  vibe: "👋 Despedidas", start_time: "00:00", end_time: "01:00" }
  ],
  // Quinta (4): 17h a 00h (Pico: 30% às 21h)
  4: [
    { time: "17h", val: 17.0, lotacao: 1,  pct: 8,  vibe: "✨ Aquecimento & Preparação", start_time: "17:00", end_time: "18:00" },
    { time: "18h", val: 18.0, lotacao: 10, pct: 32, vibe: "🔥 Começou a animação", start_time: "18:00", end_time: "19:00" },
    { time: "19h", val: 19.0, lotacao: 14, pct: 45, vibe: "🌡️ Temperatura aumentou", start_time: "19:00", end_time: "20:00" },
    { time: "20h", val: 20.0, lotacao: 25, pct: 80, vibe: "🥵 Tá quente o negócio", start_time: "20:00", end_time: "21:00" },
    { time: "21h", val: 21.0, lotacao: 30, pct: 95, vibe: "🌋 Tá fervendo", start_time: "21:00", end_time: "22:00" },
    { time: "22h", val: 22.0, lotacao: 14, pct: 45, vibe: "💥 Clima segue quente", start_time: "22:00", end_time: "23:00" },
    { time: "23h", val: 23.0, lotacao: 5,  pct: 17, vibe: "✨ Movimento constante", start_time: "23:00", end_time: "00:00" },
    { time: "00h", val: 0.0,  lotacao: 1,  pct: 8,  vibe: "👋 Despedidas", start_time: "00:00", end_time: "01:00" }
  ],
  // Sexta (5): 17h a 00h (Pico: 28% às 21h)
  5: [
    { time: "17h", val: 17.0, lotacao: 1,  pct: 8,  vibe: "✨ Aquecimento & Preparação", start_time: "17:00", end_time: "18:00" },
    { time: "18h", val: 18.0, lotacao: 5,  pct: 18, vibe: "🔥 Começou a animação", start_time: "18:00", end_time: "19:00" },
    { time: "19h", val: 19.0, lotacao: 10, pct: 34, vibe: "🌡️ Temperatura aumentou", start_time: "19:00", end_time: "20:00" },
    { time: "20h", val: 20.0, lotacao: 19, pct: 65, vibe: "🥵 Tá quente o negócio", start_time: "20:00", end_time: "21:00" },
    { time: "21h", val: 21.0, lotacao: 28, pct: 95, vibe: "🌋 Tá fervendo", start_time: "21:00", end_time: "22:00" },
    { time: "22h", val: 22.0, lotacao: 20, pct: 68, vibe: "💥 Pegando fogo", start_time: "22:00", end_time: "23:00" },
    { time: "23h", val: 23.0, lotacao: 15, pct: 51, vibe: "✨ Clima segue quente", start_time: "23:00", end_time: "00:00" },
    { time: "00h", val: 0.0,  lotacao: 2,  pct: 9,  vibe: "👋 Despedidas", start_time: "00:00", end_time: "01:00" }
  ],
  // Sábado (6): 18h a 02h (Pico: 27% às 22h)
  6: [
    { time: "18h", val: 18.0, lotacao: 3,  pct: 12, vibe: "✨ Início da noite", start_time: "18:00", end_time: "19:00" },
    { time: "19h", val: 19.0, lotacao: 5,  pct: 18, vibe: "🔥 Começou a animação", start_time: "19:00", end_time: "20:00" },
    { time: "20h", val: 20.0, lotacao: 10, pct: 35, vibe: "🌡️ Temperatura aumentou", start_time: "20:00", end_time: "21:00" },
    { time: "21h", val: 21.0, lotacao: 20, pct: 70, vibe: "🥵 Tá quente o negócio", start_time: "21:00", end_time: "22:00" },
    { time: "22h", val: 22.0, lotacao: 27, pct: 95, vibe: "🌋 Tá fervendo", start_time: "22:00", end_time: "23:00" },
    { time: "23h", val: 23.0, lotacao: 18, pct: 64, vibe: "💥 Pegando fogo", start_time: "23:00", end_time: "00:00" },
    { time: "00h", val: 0.0,  lotacao: 10, pct: 35, vibe: "✨ Pista a mil", start_time: "00:00", end_time: "01:00" },
    { time: "01h", val: 1.0,  lotacao: 5,  pct: 18, vibe: "🔥 Madrugada quente", start_time: "01:00", end_time: "02:00" },
    { time: "02h", val: 2.0,  lotacao: 2,  pct: 9,  vibe: "👋 Saideira & Despedidas", start_time: "02:00", end_time: "03:00" }
  ]
};

async function execute() {
  const ref = doc(db, 'settings', 'home_config');
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    console.log('home_config not found!');
    return;
  }

  // Prepara objeto com radarWeeklySchedule fixo e limpa radarMonthlySchedule
  await updateDoc(ref, {
    radarWeeklySchedule: RADAR_PROPORCOES_OFICIAIS,
    radarMonthlySchedule: null // Limpa o cronograma dinâmico que distorceu as barras
  });

  console.log('home_config updated with fixed radar proportions successfully!');
}

execute().catch(console.error);
