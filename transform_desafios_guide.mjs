import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc } from 'firebase/firestore';
import fs from 'fs';
import path from 'path';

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

const STANDARD_FOOTER = `    <div class="mt-14 pt-8 border-t border-white/15 not-prose">
      <div class="p-6 md:p-8 rounded-2xl bg-black/80 border border-[#ff4d00]/30 shadow-[0_4px_30px_rgba(255,77,0,0.1)]">
        <div class="flex items-center gap-3 mb-4">
          <span class="text-2xl">📍</span>
          <h4 class="font-oswald font-bold text-xl md:text-2xl text-white uppercase tracking-wider">
            RG BAR CLUB • SÃO PAULO
          </h4>
        </div>
        
        <div class="space-y-3 font-barlow text-base md:text-lg text-gray-200 leading-relaxed">
          <p class="flex items-start gap-2">
            <span class="text-[#ff4d00] font-bold">📍</span>
            <span><strong>Endereço:</strong> Rua Rio Grande, 33 - Vila Mariana, São Paulo/SP (A 500m do Metrô Ana Rosa).</span>
          </p>
          <p class="flex items-start gap-2">
            <span class="text-[#ff4d00] font-bold">⏰</span>
            <span><strong>Funcionamento:</strong> Quarta a Domingo a partir das 18h.<br/>
            <span class="text-gray-400 text-sm md:text-base">• Quartas, Quintas e Sextas: 18h às 23h (Entrada até 22h)<br/>
            • Sábados: 18h às 02h (Entrada até 01h)<br/>
            • Domingos: 18h às 02h (Entrada até 21h)<br/>
            • Segundas e Terças: Fechado para manutenção e higienização.</span>
            </span>
          </p>
          <p class="flex items-start gap-2">
            <span class="text-[#ff4d00] font-bold">💬</span>
            <span><strong>WhatsApp Oficial:</strong> <a href="https://wa.me/5511926596659" target="_blank" rel="noopener noreferrer" class="text-[#ff4d00] hover:underline font-bold">(11) 92659-6659</a></span>
          </p>
          <p class="flex items-start gap-2">
            <span class="text-[#ff4d00] font-bold">✉️</span>
            <span><strong>E-mail:</strong> <a href="mailto:rgbarclubleather@gmail.com" class="text-[#ff4d00] hover:underline">rgbarclubleather@gmail.com</a></span>
          </p>
          <p class="flex items-start gap-2">
            <span class="text-[#ff4d00] font-bold">🌐</span>
            <span><strong>Programação & Regras:</strong> <a href="/agenda" class="text-[#ff4d00] hover:underline font-bold">Agenda Completa</a> • <a href="/regras" class="text-[#ff4d00] hover:underline font-bold">Regras do Clube</a></span>
          </p>
        </div>

        <div class="mt-6 pt-4 border-t border-white/10 text-xs md:text-sm text-gray-500 font-barlow italic">
          Conteúdo revisado e atualizado em outubro de 2026 • RG Bar Club — Tradição, Liberdade e Discrição.
        </div>
      </div>
    </div>`;

async function main() {
  console.log('Baixando e transformando guia desafios_rg_bar_club...');
  const docRef = doc(db, 'guides', 'desafios_rg_bar_club');
  const snap = await getDoc(docRef);

  if (!snap.exists()) {
    console.error('desafios_rg_bar_club não encontrado!');
    process.exit(1);
  }

  let content = snap.data().content || '';

  // 1. font-alfa para font-oswald
  content = content.replace(/font-alfa/g, 'font-oswald font-bold uppercase tracking-wider');

  // 2. Aumentar tamanhos de texto para mobile
  content = content.replace(/text-base md:text-lg font-barlow/g, 'text-lg sm:text-xl font-barlow');
  content = content.replace(/text-sm md:text-base font-barlow/g, 'text-base md:text-lg font-barlow');
  content = content.replace(/text-sm font-barlow leading-relaxed/g, 'text-base md:text-lg font-barlow leading-relaxed');
  content = content.replace(/text-xs font-barlow text-\[#ff4d00\]/g, 'text-sm sm:text-base font-barlow text-[#ff4d00]');
  content = content.replace(/text-gray-300 leading-relaxed mb-6/g, 'text-gray-200 leading-relaxed mb-6');

  // 3. Atualizar Botão de Ação
  content = content.replace(
    /<div class="my-8 text-center">([\s\S]*?)<\/div>/g,
    (match, inner) => {
      const aMatch = inner.match(/<a\s+([^>]*?)href="([^"]+)"([^>]*?)>([\s\S]*?)<\/a>/);
      if (!aMatch) return match;

      const href = aMatch[2];
      let innerText = aMatch[4].replace(/<\/?span[^>]*>/g, '').trim();

      return `<div class="my-10 text-center not-prose">
      <a 
        href="${href}"
        target="_blank"
        rel="noopener noreferrer"
        class="btn-action inline-flex items-center justify-center gap-2 bg-[#ff4d00] text-black font-oswald uppercase tracking-widest font-black py-4 px-8 rounded-xl border-2 border-[#ff4d00] hover:bg-black hover:text-[#ff4d00] hover:border-[#ff4d00] transition-all text-base md:text-lg shadow-[0_0_25px_rgba(255,77,0,0.35)] active:scale-95 cursor-pointer select-none"
      >
        <span>${innerText}</span>
      </a>
    </div>`;
    }
  );

  // 4. Rodapé padrão
  const footerStart = content.lastIndexOf('<div class="mt-14');
  if (footerStart !== -1) {
    content = content.substring(0, footerStart) + STANDARD_FOOTER;
  } else {
    content += '\n' + STANDARD_FOOTER;
  }

  // Salvar no arquivo local
  const fileContent = `export const desafiosRgGuide = {\n  id: 'desafios_rg_bar_club',\n  title: ${JSON.stringify(snap.data().title)},\n  dataUltimaAtualizacao: new Date('2026-10-25T14:00:00Z').getTime(),\n  excerpt: ${JSON.stringify(snap.data().excerpt || '')},\n  content: \`\n${content}\n  \`\n};\n`;
  fs.writeFileSync(path.resolve('scripts/guides_content/desafios_rg.mjs'), fileContent, 'utf-8');

  // Salvar no Firestore
  await updateDoc(docRef, {
    content: content.trim(),
    dataUltimaAtualizacao: new Date('2026-10-25T14:00:00Z').getTime()
  });

  console.log('✅ Guia desafios_rg_bar_club transformado e atualizado no Firestore e salvo localmente!');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
