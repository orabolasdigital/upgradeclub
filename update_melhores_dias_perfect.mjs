import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: 'rgbarclub.firebaseapp.com',
  projectId: 'rgbarclub',
  storageBucket: 'rgbarclub.firebasestorage.app',
  messagingSenderId: '714023951034',
  appId: '1:94580691752:web:7ccd6621ec048f0bdeb61d',
  measurementId: 'G-5MN6Q706MV'
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, 'rgbarclub');

function buildMelhoresDiasContent() {
  return `
    <p class="text-gray-200 leading-relaxed mb-6 text-base md:text-lg font-barlow">
      Uma das perguntas mais frequentes que recebemos em nossos canais de atendimento é: <em>"Qual é o melhor dia e horário para ir ao RG Bar Club?"</em> A resposta mais honesta sempre é: <strong>o melhor dia é aquele em que a proposta da noite combina exatamente com a sua vontade</strong>.
    </p>

    <p class="text-gray-200 leading-relaxed mb-6 text-base md:text-lg font-barlow">
      Como a casa conta com uma programação temática rotativa e públicos fiéis a cada estilo de fetiche, preparamos este roteiro atualizado com os horários oficiais de funcionamento, características de fluxo, horários de pico e a atmosfera de cada noite.
    </p>

    <!-- GRÁFICO INTERATIVO DE FREQUÊNCIA E HORÁRIOS DE PICO -->
    <div id="rgFrequencyChartPortal" class="my-8"></div>

    <h2 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white uppercase tracking-wider mt-12 mb-6 border-b border-white/10 pb-3">
      🔥 Escolha o Dia Perfeito Para o Seu Perfil
    </h2>

    <div class="space-y-6">
      <!-- QUARTAS: HOT ROUND -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#ff4d00] uppercase tracking-widest mb-1">
          <span>Quartas • Hot Round • 18:00 às 23:00 (Entrada até 22:00)</span>
        </div>
        <h3 class="font-oswald font-bold uppercase tracking-wider text-xl text-white uppercase tracking-wide mb-2">
          Quarta-Feira: O Clássico After-Work dos Executivos e Discretos
        </h3>
        <p class="text-gray-300 font-barlow text-base md:text-lg leading-relaxed mb-3">
          Ideal para quem tem compromissos no dia seguinte e quer uma fuga rápida, sigilosa e com muita testosterona logo após o expediente de trabalho. Ambiente direto, sem rodeios e frequentado por muitos homens casados, comerciantes, executivos engravatados e discretos.
        </p>
        <p class="text-base font-barlow text-[#ff4d00]">
          <strong>Melhor Horário de Chegada:</strong> entre 18h30 e 19h30 para aproveitar a primeira onda de movimento e o pico das 20h.
        </p>
      </div>

      <!-- QUINTAS: STANK GEAR -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#22c55e] uppercase tracking-widest mb-1">
          <span>Quintas • Stank Gear & Feet Sniffer • 18:00 às 23:00 (Entrada até 22:00)</span>
        </div>
        <h3 class="font-oswald font-bold uppercase tracking-wider text-xl text-white uppercase tracking-wide mb-2">
          Quinta-Feira: Pegada Esportiva, Roupas de Treino e Fetiche de Pés
        </h3>
        <p class="text-gray-300 font-barlow text-base md:text-lg leading-relaxed mb-3">
          A noite favorita de quem frequenta academia e curte a energia viril de homens em roupas esportivas, jockstraps, meias cano alto e a tradicional dinâmica de cheirar e lamber pés. Clima descontraído, interativo e com bastante troca de olhares nos darkrooms e no bar.
        </p>
        <p class="text-base font-barlow text-[#22c55e]">
          <strong>Melhor Horário de Chegada:</strong> por volta das 19h00 para conferir a movimentação esportiva e o pico às 21h.
        </p>
      </div>

      <!-- SEXTAS: TEMÁTICAS -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#a855f7] uppercase tracking-widest mb-1">
          <span>Sextas • Noites Temáticas Rotativas • 18:00 às 23:00 (Entrada até 22:00)</span>
        </div>
        <h3 class="font-oswald font-bold uppercase tracking-wider text-xl text-white uppercase tracking-wide mb-2">
          Sexta-Feira: O Início do Fim de Semana em Clima de Fetiche Intenso
        </h3>
        <p class="text-gray-300 font-barlow text-base md:text-lg leading-relaxed mb-3">
          A cada sexta do mês um tema exclusivo domina a casa: Full Fisters (1ª sexta), Blind Control (2ª sexta), Leather Code (3ª sexta), Big Bears (4ª sexta) e The Hunters (5ª sexta). O público chega mais relaxado, pronto para estender o bate-papo no bar ou se entregar às brincadeiras no labirinto.
        </p>
        <p class="text-base font-barlow text-[#a855f7]">
          <strong>Melhor Horário de Chegada:</strong> entre 19h00 e 20h00 para pegar a casa já aquecida rumo ao pico das 21h.
        </p>
      </div>

      <!-- SÁBADOS: NOITE PRINCIPAL -->
      <div class="p-6 rounded-xl bg-black/60 border border-[#ff4d00]/40 hover:border-[#ff4d00] transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#ff4d00] uppercase tracking-widest mb-1">
          <span>Sábados • Noite Principal • 18:00 às 02:00 (Entrada até 01:00)</span>
        </div>
        <h3 class="font-oswald font-bold uppercase tracking-wider text-xl text-white uppercase tracking-wide mb-2">
          Sábado: A Noite Mais Longa, Fervilhante e Tradicional do Clube
        </h3>
        <p class="text-gray-300 font-barlow text-base md:text-lg leading-relaxed mb-3">
          O sábado é o ápice da programação do RG Bar Club, com funcionamento estendido até as 02h da madrugada. O primeiro sábado do mês traz a icônica festa <strong>Horny Gang</strong> (com foco em fetiches intensos e público numeroso), seguido pela Piss Party (2º sábado), Fisting Night (3º sábado), Pig Rush (4º sábado) e Noite dos Novatos (5º sábado).
        </p>
        <p class="text-base font-barlow text-[#ff4d00]">
          <strong>Melhor Horário de Chegada:</strong> chegue entre 19h30 e 20h30 para garantir locker privativo sem filas antes da superlotação do pico das 22h.
        </p>
      </div>

      <!-- DOMINGOS: HARD PLAY -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#f43f5e] uppercase tracking-widest mb-1">
          <span>Domingos • Hard Play • 18:00 às 23:00 (Entrada até 22:00)</span>
        </div>
        <h3 class="font-oswald font-bold uppercase tracking-wider text-xl text-white uppercase tracking-wide mb-2">
          Domingo: Hard Play, BDSM, Dominação e Vivências Consensuais
        </h3>
        <p class="text-gray-300 font-barlow text-base md:text-lg leading-relaxed mb-3">
          A noite oficial de domingo do RG Bar Club é o <strong>Hard Play</strong>, reunindo mestres, submissos, praticantes de bondage, impact play, amarras e fetiche pesado com foco absoluto em consenso e cumplicidade. O clube disponibiliza aparatos estruturais reforçados, cruzes de Santo André, darkrooms climatizados e uma atmosfera de respeito e discrição.
        </p>
        <p class="text-base font-barlow text-[#f43f5e]">
          <strong>Melhor Horário de Chegada:</strong> entre 18h30 e 19h30 para acompanhar as dinâmicas e vivências do espaço com tranquilidade e aproveitar o pico das 20h.
        </p>
      </div>
    </div>

    <!-- DICA DE OURO -->
    <div class="my-8 p-6 rounded-xl bg-[#0a0a0a] border border-white/15">
      <h3 class="font-oswald font-bold uppercase tracking-wider text-lg text-white uppercase tracking-wide mb-2 flex items-center gap-2">
        <span>💡 Dica de Ouro Para a Primeira Vez</span>
      </h3>
      <p class="text-gray-300 font-barlow text-base leading-relaxed mb-2">
        Se for a sua primeira visita ao clube, chegue logo nas primeiras horas de abertura (por volta das 18h às 19h). A casa estará mais tranquila, permitindo conhecer todos os 4 pavimentos, escolher seu armário individual com calma e tomar uma cerveja no bar social antes do horário de pico.
      </p>
      <p class="text-gray-400 font-barlow text-sm leading-relaxed">
        Adquira seu ingresso antecipado online pelo nosso site para garantir economia e check-in imediato na recepção.
      </p>
    </div>

    <!-- BOTÃO DE AÇÃO -->
    <div class="my-10 text-center not-prose">
      <a 
        href="/agenda"
        target="_blank"
        rel="noopener noreferrer"
        class="btn-action inline-flex items-center justify-center gap-2 bg-[#ff4d00] text-black font-oswald uppercase tracking-widest font-black py-4 px-8 rounded-xl border-2 border-[#ff4d00] hover:bg-black hover:text-[#ff4d00] hover:border-[#ff4d00] transition-all text-base md:text-lg shadow-[0_0_25px_rgba(255,77,0,0.35)] active:scale-95 cursor-pointer select-none"
      >
        <span>Acessar a Agenda Completa do Clube</span>
      </a>
    </div>

    <!-- RODAPÉ OFICIAL -->
    <div class="mt-14 pt-8 border-t border-white/15 not-prose">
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
            <span><strong>Horários Oficiais de Funcionamento:</strong><br/>
            <span class="text-gray-300 text-sm md:text-base leading-relaxed block mt-1">
              • <strong>Quartas-Feiras:</strong> 18h às 23h (Entrada até 22h)<br/>
              • <strong>Quintas-Feiras:</strong> 18h às 23h (Entrada até 22h)<br/>
              • <strong>Sextas-Feiras:</strong> 18h às 23h (Entrada até 22h)<br/>
              • <strong>Sábados:</strong> 18h às 02h da madrugada (Entrada até 01h)<br/>
              • <strong>Domingos:</strong> 18h às 23h (Entrada até 22h)<br/>
              • <strong>Segundas e Terças-Feiras:</strong> Fechado para manutenção e higienização.
            </span>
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
    </div>
  `;
}

async function run() {
  const guideRef = doc(db, 'guides', 'LyNieoNDlhLov4ZQr2bv');
  const content = buildMelhoresDiasContent();

  await updateDoc(guideRef, {
    content: content.trim(),
    dataUltimaAtualizacao: Date.now()
  });

  console.log('GUIA OS MELHORES DIAS ATUALIZADO COM O GRÁFICO E TODAS AS SEÇÕES RESTAURADAS!');
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
