import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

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

const guideData = {
  id: 'desafios_rg_bar_club',
  title: 'DESAFIOS RG BAR CLUB: A NOITE TEM UM PROTAGONISTA. E ELE PODE SER VOCÊ!',
  slug: 'desafiosrgbarclub',
  slugHistory: ['desafios-rg-bar-club', 'desafiosrg', 'desafios-rg', 'desafios'],
  category: 'Curiosidades',
  imageUrl: '/images/@rgbarclub-agenda-hardplay.webp',
  socialShareImage: '/images/@rgbarclub-agenda-hardplay.webp',
  author: 'RG Bar Club',
  excerpt: 'Conheça os Desafios RG: experiências exclusivas para membros assumirem o protagonismo nas noites temáticas do clube, com entrada cortesia e combo de bebidas.',
  seoTitle: 'Desafios RG Bar Club | A Noite Tem Um Protagonista',
  seoDescription: 'Participe dos Desafios RG nas noites temáticas do clube: entrada cortesia, combo de bebidas e uma experiência sob medida com total consentimento.',
  keywords: 'desafios rg bar club, fetiche sao paulo, hot men, pig slut, dom fister, blind control, all leather, truck beers, pet sub, gang bang',
  tags: ['Desafios', 'Eventos', 'Fetiche', 'Experiências', 'Membros'],
  hashtags: ['#DesafiosRG', '#RGBarClub', '#FetishSP', '#BDSM', '#MembrosRG'],
  status: 'published',
  visible: true,
  likes: 12,
  views: 184,
  createdAt: Date.now(),
  dataPublicacaoOriginal: Date.now(),
  dataUltimaAtualizacao: Date.now(),
  content: `
    <p class="text-gray-300 leading-relaxed mb-6 text-base md:text-lg font-barlow">
      Tem homem que gosta de observar. Tem homem que prefere comandar. E tem aquele que adora ser o centro das atenções. No RG Bar Club, agora existe um desafio sob medida para cada perfil.
    </p>

    <p class="text-gray-300 leading-relaxed mb-6 text-base md:text-lg font-barlow">
      Os <strong>DESAFIOS RG</strong> são experiências exclusivas para frequentadores que desejam sair da rotina, assumir um personagem marcante e participar de uma dinâmica especial durante as noites temáticas do clube. Cada desafio foi desenhado para dialogar diretamente com a identidade de cada festa, respeitando estilos, limites e os códigos da cultura fetichista masculina.
    </p>

    <div class="my-8 p-6 rounded-2xl bg-[#0F0F0F] border border-[#ff4d00]/30 shadow-[0_4px_25px_rgba(255,77,0,0.15)]">
      <h3 class="font-alfa text-xl text-[#ff4d00] uppercase tracking-wide mb-3 flex items-center gap-2">
        <span>🎁 O Que Você Ganha Ao Ser Selecionado</span>
      </h3>
      <ul class="space-y-2 text-gray-200 font-barlow text-sm md:text-base">
        <li class="flex items-center gap-2">🎟️ <strong>Entrada cortesia (VIP)</strong> no evento correspondente.</li>
        <li class="flex items-center gap-2">🍺 <strong>Combo drink cortesia:</strong> uma água e uma cerveja ou refrigerante.</li>
        <li class="flex items-center gap-2">🚿 <strong>Estrutura completa do clube:</strong> armário individual com chave e toalhas para banho.</li>
        <li class="flex items-center gap-2">🔥 <strong>Acompanhamento exclusivo</strong> da equipe do clube, garantindo respeito e limites combinados.</li>
      </ul>
    </div>

    <h2 class="font-alfa text-2xl md:text-3xl text-white uppercase tracking-wider mt-12 mb-6 border-b border-white/10 pb-3">
      🔥 Conheça os 10 Desafios do RG
    </h2>

    <div class="space-y-8">
      <!-- 1. QUARTA - HOT MEN -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#50b8e9] uppercase tracking-widest mb-1">
          <span>😈 Toda Quarta-Feira • Evento HOT MEN</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Deep Cum
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          Pensado para o homem discreto que ninguém imagina encontrar em um ambiente fetichista. O participante assume o protagonismo de uma dinâmica reservada e sigilosa, podendo escolher participar vendado ou com um parceiro de confiança para acompanhá-lo.
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Homens maduros, executivos, discretos e curiosos que apreciam suspense e protagonismo no sigilo.
        </p>
      </div>

      <!-- 2. QUINTA - STANK GEAR -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#22c55e] uppercase tracking-widest mb-1">
          <span>🐽 Toda Quinta-Feira • Evento STANK GEAR</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Pig Slut
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          Para quem valoriza o cheiro de homem, estética bruta e atitude desinibida de quem saiu do treino ou do trabalho. O participante assume um papel submisso e provocador, entrando no clima da festa e na tradicional troca de cuecas entre frequentadores.
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Admiradores da cultura pig, sport gear, underwear e fetiches corporais naturais.
        </p>
      </div>

      <!-- 3. 1ª SEXTA - FULL FISTERS -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#e00000] uppercase tracking-widest mb-1">
          <span>👊 1ª Sexta-Feira do Mês • Evento FULL FISTERS</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Dom Fister
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          Focado em responsabilidade, técnica, cuidado e confiança mútua. O selecionado assume postura dominante durante a noite, representando uma comunidade que preza pelo conhecimento e pela sintonia entre praticantes.
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Praticantes experientes de fisting, com postura dominante e domínio dos protocolos de segurança.
        </p>
      </div>

      <!-- 4. 2ª SEXTA - BLIND CONTROL -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#e81e85] uppercase tracking-widest mb-1">
          <span>🙈 2ª Sexta-Feira do Mês • Evento BLIND CONTROL</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Blind Bottom
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          A entrega aos sentidos no escuro: o participante assume o papel receptivo com olhos vendados em uma dinâmica sensorial conduzida com limites estabelecidos previamente. A venda cobre a visão, mas o controle e o consentimento continuam 100% com você.
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Homens receptivos que curtem submissão consensual, mistério e estímulos sensoriais às cegas.
        </p>
      </div>

      <!-- 5. 3ª SEXTA - ALL LEATHER -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#a855f7] uppercase tracking-widest mb-1">
          <span>🖤 3ª Sexta-Feira do Mês • Evento ALL LEATHER</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Lord Leather
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          Presença dominante, atitude marcante e autoridade visual. <strong>Exigência obrigatória:</strong> o candidato deverá estar totalmente caracterizado em visual <strong>TOTAL LEATHER</strong> (jaqueta, calça, cap/boina e botas aprovados pela organização).
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Leather lovers autênticos, tops fetichistas e homens que dominam os códigos e tradições do couro.
        </p>
      </div>

      <!-- 6. 4ª SEXTA - TRUCK BEERS -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#ff9b0d] uppercase tracking-widest mb-1">
          <span>🐻 4ª Sexta-Feira do Mês • Evento TRUCK BEERS</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Hard Bear
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          Força visual e carisma combinados com entrega surpreendente. O participante selecionado assume o papel de um urso submisso e descontraído, celebrando a atmosfera acolhedora e calorosa da comunidade bear.
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Bears, chubs, maduros corpulentos e peludos que apreciam explorar uma postura submissa.
        </p>
      </div>

      <!-- 7. 1º SÁBADO - THE HUNTERS -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#eab308] uppercase tracking-widest mb-1">
          <span>🐾 1º Sábado do Mês • Evento THE HUNTERS</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Pet Sub
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          Inspirado na estética e dinâmica lúdica do pet play. Com máscaras, coleiras e elementos de caracterização combinados com a equipe, o participante vivencia um papel de submissão dentro da atmosfera de disciplina e fetiche BDSM.
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Praticantes e admiradores de pet play, submissos e membros que curtem caracterização BDSM consensual.
        </p>
      </div>

      <!-- 8. 3º SÁBADO - FISTING NIGHT -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#e00000] uppercase tracking-widest mb-1">
          <span>👊 3º Sábado do Mês • Evento FISTING NIGHT</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Dom Fister
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          Na maior noite de fisting de sábado em São Paulo, o participante assume o papel dominante com segurança, comunicação assertiva e total respeito às particularidades e ritmo de cada envolvido.
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Tops experientes na prática do fisting que desejam representar a noite com maestria.
        </p>
      </div>

      <!-- 9. 4º SÁBADO BIMESTRAL - PIG RUSH -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#22c55e] uppercase tracking-widest mb-1">
          <span>🐽 4º Sábado Bimestral • Evento PIG RUSH</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Pig Slut
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          Para o sábado mais irreverente do bimestre: papel submisso, suor, atitude sem frescura e entrega absoluta à atmosfera underground e liberta da festa Pig Rush.
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Pigs autênticos, bottoms submissos e frequentadores sem pudor de viver sua verdade.
        </p>
      </div>

      <!-- 10. TODOS OS DOMINGOS - HARD PLAY -->
      <div class="p-6 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
        <div class="flex items-center gap-2 text-xs font-oswald text-[#f43f5e] uppercase tracking-widest mb-1">
          <span>⛓️ Todos os Domingos • Evento HARD PLAY</span>
        </div>
        <h3 class="font-alfa text-xl text-white uppercase tracking-wide mb-3">
          Desafio Gang-Bang
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-3">
          O participante ocupa o papel central em uma dinâmica coletiva previamente alinhada com a equipe do clube, com limites rigorosos estipulados antes do início. Um encerramento de domingo intenso e memorável.
        </p>
        <p class="text-xs font-barlow text-[#ff4d00]">
          <strong>Perfil ideal:</strong> Homens desinibidos e experientes em dinâmicas coletivas que amam ser o centro de todas as atenções.
        </p>
      </div>
    </div>

    <h2 class="font-alfa text-2xl md:text-3xl text-white uppercase tracking-wider mt-14 mb-6 border-b border-white/10 pb-3">
      🔐 Regras de Participação e Critérios
    </h2>

    <ul class="space-y-3 text-gray-300 font-barlow text-sm md:text-base list-disc pl-5 mb-8">
      <li><strong>Exclusivo para Frequentadores:</strong> É necessário já conhecer o RG Bar Club. O desafio não está disponível para clientes de primeira vez.</li>
      <li><strong>Inscrição Prévia Obrigatória:</strong> A candidatura deve ser enviada via WhatsApp oficial até as <strong>14h do dia do evento</strong>.</li>
      <li><strong>Limite Mensal:</strong> O mesmo desafio não pode ser repetido pelo mesmo participante dentro do mesmo mês.</li>
      <li><strong>Horário de Chegada:</strong> Os selecionados devem comparecer no horário informado pela equipe para receber as instruções e alinhar os limites.</li>
      <li><strong>Consentimento e Segurança Absoluta:</strong> Participar de um desafio não é carta branca. Todos os limites são definidos com antecedência, e o participante (ou qualquer pessoa) tem o direito irrevogável de interromper a dinâmica a qualquer instante.</li>
    </ul>

    <div class="my-8 p-6 rounded-xl bg-[#0a0a0a] border border-white/15">
      <h3 class="font-alfa text-lg text-white uppercase tracking-wide mb-2 flex items-center gap-2">
        <span>📸 Sua Identidade e Discrição</span>
      </h3>
      <p class="text-gray-400 font-barlow text-sm leading-relaxed">
        Respeitamos o sigilo dos nossos membros. As fotos enviadas para divulgação interna nos grupos privados podem receber recursos gráficos (como máscaras digitais e recortes estilizados) para criar mistério e preservar sua identificação. Nenhuma imagem é veiculada sem consentimento.
      </p>
    </div>

    <h2 class="font-alfa text-2xl md:text-3xl text-[#ff4d00] uppercase tracking-wider mt-12 mb-4">
      📲 Como se Inscrever no Desafio?
    </h2>

    <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-6">
      Escolheu o desafio que tem a ver com você? Chame nossa equipe diretamente pelo WhatsApp oficial do clube enviando:
    </p>

    <div class="bg-black/80 border border-[#ff4d00]/30 rounded-xl p-5 mb-8 font-barlow text-sm md:text-base text-gray-200 space-y-2">
      <p>1. Seu <strong>Apelido ou Nickname</strong>;</p>
      <p>2. O <strong>Desafio e a Data</strong> do evento que deseja participar;</p>
      <p>3. Seu <strong>Perfil no X</strong> (antigo Twitter), caso possua;</p>
      <p>4. Uma <strong>foto com ar de mistério</strong> (não é necessário nudez explícita).</p>
    </div>

    <div class="my-8 text-center">
      <a 
        href="https://wa.me/5511926596659?text=Oi%20gostaria%20de%20me%20inscrever%20no%20Desafio%20RG"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-2 bg-[#ff4d00] text-black font-oswald uppercase tracking-widest font-black py-4 px-8 rounded-xl shadow-[0_0_25px_rgba(255,77,0,0.4)] hover:bg-white hover:text-[#ff4d00] transition-all text-sm md:text-base"
      >
        <span>Inscreva-se no WhatsApp Oficial: (11) 92659-6659</span>
      </a>
    </div>

    <div class="mt-14 pt-8 border-t border-white/10 text-xs font-barlow text-gray-400 space-y-1">
      <p><strong>📍 RG Bar Club</strong> — Rua Rio Grande, 33, Vila Mariana, São Paulo/SP</p>
      <p><strong>⏰ Funcionamento:</strong> Quarta a Domingo, das 18h às 23h (Segunda e Terça: Fechado)</p>
      <p><strong>🌐 Programação Completa:</strong> <a href="/agenda" class="text-[#ff4d00] underline">rgbarclub.com/agenda</a></p>
    </div>
  `
};

async function insertGuide() {
  console.log("Saving new guide to Firestore 'guides'...");
  const guideRef = doc(db, 'guides', guideData.id);
  await setDoc(guideRef, guideData);
  console.log("Guide saved successfully with ID:", guideData.id);
  console.log("Slug:", guideData.slug);
}

insertGuide().catch(console.error);
