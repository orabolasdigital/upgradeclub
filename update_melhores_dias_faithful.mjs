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

const originalFaithfulContent = `
<p class="text-gray-200 leading-relaxed mb-6 text-base md:text-lg font-barlow">
  Grande parte das perguntas que respondemos em nossos canais de comunicação é sobre qual é o melhor dia e horário do clube, e nossa resposta é: <strong>"O MELHOR DIA E HORÁRIO É AQUELE QUE VOCÊ DISPOSTO A SE DIVERTIR"</strong>
</p>

<!-- Imagem original do post -->
<div class="my-6 rounded-lg overflow-hidden border border-white/10 max-w-full">
  <img src="https://static.wixstatic.com/media/02c8e0_fc29ebaf72114661a9fe632a5523f4fa~mv2.jpg/v1/fill/w_800,h_400,al_c,q_85/02c8e0_fc29ebaf72114661a9fe632a5523f4fa~mv2.jpg" alt="Os Melhores Dias e Horários - RG Bar Club" class="w-full h-auto object-cover max-h-[380px]" />
</div>

<p class="text-gray-200 leading-relaxed mb-6 text-base md:text-lg font-barlow">
  Mas para os mais afoitos e curiosos fizemos um levantamento com nossa agência parceira para você se programar:
</p>

<h2 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-[#ff4d00] mt-8 mb-4">
  ALGUMAS DICAS ANTES...
</h2>

<ul class="space-y-4 mb-8 text-gray-200 font-barlow text-base md:text-lg list-disc pl-6 leading-relaxed">
  <li>
    Somos um clube masculino fetichista, ou seja, aqui é lugar para maiores de 18 anos e que na grande maioria são praticantes de fetiches ou querem uma curtição onde todos podem interagir juntos
  </li>
  <li>
    Não temos cabines ou lugares reservados, temos preservativos e lubrificante a disposição de todos, sexo só consensual, não é permitido o uso de celulares e maquinas fotográficas nas dependências do clube, preservamos a integridade de todos os frequentadores
  </li>
  <li>
    Somos um espaço naturalista, ou seja, aqui os frequentadores ficam "bem" a vontade, usando geralmente cuecas e sapatos, não é permitido circular com roupas totais pelo clube.
  </li>
</ul>

<h2 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-[#ff4d00] mt-8 mb-4">
  OS HORÁRIOS DE FUNCIONAMENTO
</h2>

<ul class="space-y-3 mb-8 text-gray-200 font-barlow text-base md:text-lg list-disc pl-6 leading-relaxed">
  <li>
    <strong>18h às 23h</strong> - quartas, quintas, sextas e domingos
  </li>
  <li>
    <strong>18h às 02h</strong> - Sábados
  </li>
</ul>

<h2 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-[#ff4d00] mt-8 mb-4">
  MOVIMENTAÇÃO DURANTE A SEMANA
</h2>

<p class="text-gray-200 leading-relaxed mb-6 text-base md:text-lg font-barlow">
  Como em qualquer casa de entretenimento, os dias com maior movimento no <strong>RG Bar Club</strong> são, sem dúvida, as <strong>sextas, sábados</strong> . Segue um gráfico feito pela agencia parceira do levantamento de frequentadores dos últimos anos de cada horário e dia da semana (esta é uma média e que pode variar dependendo do mês e condições climáticas)
</p>

<!-- GRÁFICO INTERATIVO DE FREQUÊNCIA -->
<div id="rgFrequencyChartPortal" class="my-8"></div>

<h2 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-[#ff4d00] mt-12 mb-4">
  NOSSA LOCALIZAÇÃO
</h2>

<p class="text-gray-200 leading-relaxed mb-6 text-base md:text-lg font-barlow">
  O <strong>RG Bar Club</strong> está localizado na <strong>Vila Mariana</strong>, uma região tranquila e familiar, fora do circuito tradicional de casas noturnas do centro de São Paulo. A rua do clube é segura, com <strong>estacionamentos próximos</strong>, e é possível estacionar o carro na rua sem problemas. Para quem vem de transporte público, estamos a <strong>apenas 8 minutos a pé da estação Ana Rosa</strong> do metrô. Além disso, há hotéis nas redondezas para quem deseja passar a noite após um evento.
</p>

<h2 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-[#ff4d00] mt-10 mb-4">
  AGENDA DE EVENTOS
</h2>

<p class="text-gray-200 leading-relaxed mb-8 text-base md:text-lg font-barlow">
  Ficou interessado em saber mais sobre nossos eventos temáticos? Acesse nossa agenda completa em <a href="https://rgbarclub.com/agenda" target="_blank" rel="noopener noreferrer" class="text-[#00ff00] hover:underline font-bold">www.rgbarclub.com/agenda</a> e fique por dentro dos próximos encontros e festas que temos planejado para você.
</p>
`.trim();

async function run() {
  const guideRef = doc(db, 'guides', 'LyNieoNDlhLov4ZQr2bv');
  await updateDoc(guideRef, {
    title: 'OS MELHORES DIAS E HORÁRIOS',
    seoTitle: 'OS MELHORES DIAS E HORÁRIOS | RG Bar Club',
    slug: 'osmelhoresdiasehorarios',
    content: originalFaithfulContent,
    dataUltimaAtualizacao: Date.now()
  });
  console.log('GUIA RESTAURADO COM TEXTO ORIGINAL E HORÁRIOS ATUALIZADOS!');
}

run().catch(console.error);
