import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';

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

const fullHankyContent = `
  <p class="text-gray-300 leading-relaxed mb-6 text-base md:text-lg font-barlow">
    Muito antes de existirem aplicativos de geolocalização com filtros de perfil ou chats criptografados, a comunidade fetichista gay desenvolveu um dos sistemas de comunicação silenciosa mais elegantes, misteriosos e revolucionários da história: o lendário <strong>Código Hanky</strong> (ou <em>Bandana Code</em>).
  </p>

  <p class="text-gray-300 leading-relaxed mb-6 text-base md:text-lg font-barlow">
    Nascido na década de 1970 nos bares de couro de São Francisco e Nova York, esse sistema utilizava lenços coloridos nos bolsos de trás da calça para sinalizar fantasias, disponibilidades e papéis sexuais em ambientes com pouca luz e sob o constante risco de repressão policial. O lado esquerdo indicava o papel ativo/dominador; o lado direito, o papel passivo/submisso. Uma linguagem corporal pura que permitia a dois homens se encontrarem sem que uma única palavra precisasse ser dita.
  </p>

  <div class="my-8 p-6 rounded-2xl bg-[#0F0F0F] border border-[#ff4d00]/30 shadow-[0_4px_25px_rgba(255,77,0,0.15)]">
    <h3 class="font-alfa text-xl text-[#ff4d00] uppercase tracking-wide mb-3 flex items-center gap-2">
      <span>🧭 A Regra Fundamental dos Lados</span>
    </h3>
    <ul class="space-y-3 text-gray-200 font-barlow text-sm md:text-base">
      <li class="flex items-center gap-2">⬅️ <strong>BOLSO ESQUERDO:</strong> Ativo, dominador, quem toma a iniciativa ou fornece a prática associada àquela cor.</li>
      <li class="flex items-center gap-2">➡️ <strong>BOLSO DIREITO:</strong> Passivo, submisso, quem recebe, é conduzido ou se entrega àquela prática.</li>
      <li class="flex items-center gap-2">🔄 <strong>NO PESCOÇO / PULSO / ACESSÓRIOS:</strong> Indica postura versátil, curiosa ou admiração estética pelo fetiche.</li>
    </ul>
  </div>

  <h2 class="font-alfa text-2xl md:text-3xl text-white uppercase tracking-wider mt-12 mb-6 border-b border-white/10 pb-3">
    🇧🇷 A Adaptação Brasileira e a Realidade do RG Bar Club
  </h2>

  <p class="text-gray-300 leading-relaxed mb-4 text-sm md:text-base font-barlow">
    O Código Hanky é um tema fascinante, mas que exige sensibilidade. Em diferentes partes do mundo — e mesmo entre veteranos tradicionalistas da cultura Leather americana ou europeia —, certas cores e nuances sempre suscitaram debates acalorados sobre seus significados exatos.
  </p>

  <p class="text-gray-300 leading-relaxed mb-4 text-sm md:text-base font-barlow">
    O Código Hanky <strong>nunca foi um dogma rígido ou uma escritura cartorial imutável</strong>: ele sempre foi uma <em>linguagem viva, comunitária e orgânica</em>. Quando a cultura fetichista se consolidou no Brasil — e em especial ao longo dos <strong>mais de 27 anos de história do RG Bar Club em São Paulo</strong> —, foi natural que a comunidade brasileira adaptasse e expandisse esses códigos para refletir o nosso clima, nossos corpos, nossos fetiches e os rituais reais que acontecem dentro do clube.
  </p>

  <p class="text-gray-300 leading-relaxed mb-6 text-sm md:text-base font-barlow">
    A tabela oficial abaixo reúne a sistematização mais completa e contemporânea já elaborada para a realidade nacional: são <strong>52 siglas, cores e padronagens</strong> que traduzem desde práticas consagradas como fisting, couro e watersports até estéticas corporais genuínas (ursos, barbudos, tatuados, novinhos, depilados e discretos).
  </p>

  <h2 class="font-alfa text-2xl md:text-3xl text-white uppercase tracking-wider mt-12 mb-6 border-b border-white/10 pb-3">
    🔥 O Código Hanky Conectado às Noites do RG Bar Club
  </h2>

  <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
    <div class="p-5 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
      <div class="flex items-center gap-2 text-xs font-oswald text-[#dc2626] uppercase tracking-widest mb-1">
        <span>👊 FISTING & IMPACTO (Vermelho & Vinho)</span>
      </div>
      <h4 class="font-alfa text-lg text-white mb-1">Noites: Full Fisters & Fisting Night</h4>
      <p class="text-xs font-barlow text-gray-300 leading-relaxed">
        Presença marcante na <strong>1ª sexta-feira</strong> e no <strong>3º sábado do mês</strong>. Fisters ativos à esquerda, fisteers à direita, com técnica, higiene impecável e cumplicidade absoluta.
      </p>
    </div>

    <div class="p-5 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
      <div class="flex items-center gap-2 text-xs font-oswald text-[#a855f7] uppercase tracking-widest mb-1">
        <span>🖤 COURO, BDSM & AMARRAS (Preto, Chumbo, Cinza)</span>
      </div>
      <h4 class="font-alfa text-lg text-white mb-1">Noites: Leather Code & Hard Play</h4>
      <p class="text-xs font-barlow text-gray-300 leading-relaxed">
        Presente na <strong>3ª sexta-feira</strong> (Leather Code com bazar) e no <strong>1º sábado</strong> (Hard Play com aparatos BDSM e imobilização). Mestres, Dominadores e Submissos em sintonia.
      </p>
    </div>

    <div class="p-5 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
      <div class="flex items-center gap-2 text-xs font-oswald text-[#eab308] uppercase tracking-widest mb-1">
        <span>💦 WATERSPORTS & FLUIDOS (Amarelo, Dourado, Palha)</span>
      </div>
      <h4 class="font-alfa text-lg text-white mb-1">Noite: Piss Party</h4>
      <p class="text-xs font-barlow text-gray-300 leading-relaxed">
        O auge de celebração dos fluidos corporais acontece no <strong>2º sábado do mês</strong> no famoso Corredor Piss. Mijadores à esquerda, bebedores e apreciadores de banho dourado à direita.
      </p>
    </div>

    <div class="p-5 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
      <div class="flex items-center gap-2 text-xs font-oswald text-[#22c55e] uppercase tracking-widest mb-1">
        <span>🩲 SPORT GEAR, CUECAS & PÉS (Violeta, Mostarda, Lima)</span>
      </div>
      <h4 class="font-alfa text-lg text-white mb-1">Noites: Stank Gear & Feet Sniffer</h4>
      <p class="text-xs font-barlow text-gray-300 leading-relaxed">
        Acontece <strong>todas as quintas-feiras</strong>. Suor de treino, sportswear, tradicional troca de cuecas e a noite especial de foot fetish dedicada a calçados, meias e pés na 4ª quinta.
      </p>
    </div>

    <div class="p-5 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
      <div class="flex items-center gap-2 text-xs font-oswald text-[#f97316] uppercase tracking-widest mb-1">
        <span>🐻 CORPOS REAIS & URSOS (Castanho, Oliva, Furry)</span>
      </div>
      <h4 class="font-alfa text-lg text-white mb-1">Noite: Big Bears</h4>
      <p class="text-xs font-barlow text-gray-300 leading-relaxed">
        O encontro caloroso dos homens grandes, peludos, barbudos e seus admiradores na <strong>4ª sexta-feira do mês</strong>. Sem preconceitos estéticos, valorizando a masculinidade robusta.
      </p>
    </div>

    <div class="p-5 rounded-xl bg-black/60 border border-white/10 hover:border-[#ff4d00]/50 transition-colors">
      <div class="flex items-center gap-2 text-xs font-oswald text-[#38bdf8] uppercase tracking-widest mb-1">
        <span>👔 EXECUTIVOS & DISCRETOS (Grafite, Azul Marinho)</span>
      </div>
      <h4 class="font-alfa text-lg text-white mb-1">Noite: Hot Round</h4>
      <p class="text-xs font-barlow text-gray-300 leading-relaxed">
        <strong>Todas as quartas-feiras</strong> após o expediente. Homens de negócios, discretos e casados que buscam um alívio sigiloso e direto sem enrolação antes de voltar para casa.
      </p>
    </div>
  </div>

  <h2 class="font-alfa text-2xl md:text-3xl text-white uppercase tracking-wider mt-12 mb-4 border-b border-white/10 pb-3">
    📋 A Tabela Oficial do Código Hanky (52 Cores e Padrões)
  </h2>

  <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-6">
    Use o campo de busca abaixo para filtrar instantaneamente por qualquer cor, sigla ou prática, ou selecione uma das categorias rápidas. No desktop, passe o mouse sobre cada linha para destacá-la. No celular, os itens são apresentados como cartões verticais otimizados para leitura rápida.
  </p>

  <!-- FILTROS E BUSCA DINÂMICA DA TABELA -->
  <div class="my-6 p-4 md:p-6 rounded-xl bg-[#0a0a0a] border border-[#ff4d00]/40 shadow-[0_0_20px_rgba(255,77,0,0.15)]">
    <div class="flex flex-col md:flex-row items-center gap-3 mb-4">
      <div class="relative flex-1 w-full">
        <input 
          type="text" 
          id="hankySearchInput" 
          placeholder="🔍 Buscar fetiche, cor ou sigla (ex: Fist, Piss, Couro, Amarelo, Vermelho)..."
          class="w-full bg-black/80 border border-white/20 focus:border-[#ff4d00] text-white px-4 py-3 rounded-lg text-sm md:text-base font-barlow outline-none transition-colors placeholder:text-gray-500 shadow-inner"
        />
        <button 
          id="hankyClearBtn" 
          type="button" 
          title="Limpar busca"
          class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#ff4d00] font-oswald text-xs uppercase px-2 py-1 transition-colors"
        >
          LIMPAR
        </button>
      </div>
      <div class="text-xs font-oswald uppercase text-[#ff4d00] tracking-widest px-3 py-2 bg-[#ff4d00]/10 border border-[#ff4d00]/30 rounded whitespace-nowrap" id="hankyMatchCount">
        52 de 52 opções
      </div>
    </div>

    <!-- BOTOES DE FILTRO RAPIDO -->
    <div class="flex flex-wrap items-center gap-2">
      <span class="text-xs font-oswald text-gray-400 uppercase tracking-widest mr-1">Filtros Rápidos:</span>
      <button type="button" data-cat="all" class="hanky-filter-btn px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded border transition-all bg-[#ff4d00] text-black border-[#ff4d00] font-bold">
        Todos (52)
      </button>
      <button type="button" data-cat="fisting" class="hanky-filter-btn px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded border transition-all bg-black/60 text-gray-300 border-white/20 hover:border-[#ff4d00]">
        Fisting & Impacto
      </button>
      <button type="button" data-cat="bdsm" class="hanky-filter-btn px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded border transition-all bg-black/60 text-gray-300 border-white/20 hover:border-[#ff4d00]">
        BDSM, Couro & Amarras
      </button>
      <button type="button" data-cat="watersports" class="hanky-filter-btn px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded border transition-all bg-black/60 text-gray-300 border-white/20 hover:border-[#ff4d00]">
        Watersports & Fluidos
      </button>
      <button type="button" data-cat="gear" class="hanky-filter-btn px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded border transition-all bg-black/60 text-gray-300 border-white/20 hover:border-[#ff4d00]">
        Underwear, Pés & Sexo
      </button>
      <button type="button" data-cat="corpos" class="hanky-filter-btn px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded border transition-all bg-black/60 text-gray-300 border-white/20 hover:border-[#ff4d00]">
        Corpos, Ursos & Pelos
      </button>
      <button type="button" data-cat="fardas" class="hanky-filter-btn px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded border transition-all bg-black/60 text-gray-300 border-white/20 hover:border-[#ff4d00]">
        Fardas & Uniformes
      </button>
      <button type="button" data-cat="extremos" class="hanky-filter-btn px-3 py-1 text-xs font-oswald uppercase tracking-wider rounded border transition-all bg-black/60 text-gray-300 border-white/20 hover:border-[#ff4d00]">
        Extremos & Pig
      </button>
    </div>
  </div>

  <!-- CONTAINER OFICIAL DA TABELA HANKY COM AS 52 LINHAS -->
  <div class="hanky-container not-prose my-6 overflow-x-auto">
    <table>
      <colgroup><col><col><col><col><col></colgroup>
      <thead>
        <tr>
          <th>SIGLA</th>
          <th>SIGNIFICADO</th>
          <th>COR</th>
          <th>ESQUERDA<br><small>(Ativo / Dominador / Fornece)</small></th>
          <th>DIREITA<br><small>(Passivo / Submisso / Recebe)</small></th>
        </tr>
      </thead>
      <tbody>

        <!-- 1 -->
        <tr data-cat="fisting" style="background:#FF0000;color:#FFF;">
          <td>Fist</td><td>(Punho)</td><td>VERMELHO</td>
          <td>Quem curte introduzir punhos (fister)</td><td>Quem curte receber punhos (fistee)</td>
        </tr>

        <!-- 2 -->
        <tr data-cat="fisting" style="background:#800020;color:#FFF;">
          <td>Punch</td><td>(Pancadas)</td><td>VINHO</td>
          <td>Quem curte dar pancadas no ânus (fister)</td><td>Quem curte receber pancadas no ânus (fistee)</td>
        </tr>

        <!-- 3 -->
        <tr data-cat="watersports" style="background:#FFD700;color:#000;">
          <td>Piss</td><td>(Mijo)</td><td>AMARELO</td>
          <td>Quem curte fornecer mijo</td><td>Quem curte receber mijo</td>
        </tr>

        <!-- 4 -->
        <tr data-cat="watersports" style="background:#FFFACD;color:#000;">
          <td>Spit</td><td>(Cuspe)</td><td>PALHA</td>
          <td>Quem curte fornecer cuspe</td><td>Quem curte receber cuspe</td>
        </tr>

        <!-- 5 -->
        <tr data-cat="extremos" style="background:#32CD32;color:#000;">
          <td>Snot</td><td>(Catarro)</td><td>LIMA</td>
          <td>Quem curte fornecer catarro</td><td>Quem curte receber catarro</td>
        </tr>

        <!-- 6 -->
        <tr data-cat="extremos" style="background:#FFBF00;color:#000;">
          <td>Smeg</td><td>(Cebo)</td><td>ÂMBAR</td>
          <td>Quem curte fornecer cebo</td><td>Quem curte receber cebo</td>
        </tr>

        <!-- 7 -->
        <tr data-cat="gear" style="background:#F5F5DC;color:#000;">
          <td>Rimming</td><td>(Cunete)</td><td>BEGE</td>
          <td>Quem curte fornecer cunete</td><td>Quem curte receber cunete</td>
        </tr>

        <!-- 8 -->
        <tr data-cat="corpos" style="background:#D4AF37;color:#000;">
          <td>Muscle</td><td>(Musculoso)</td><td>OURO</td>
          <td>Quem curte ter os músculos explorados</td><td>Quem curte homens musculosos</td>
        </tr>

        <!-- 9 -->
        <tr data-cat="gear" style="background:#FFDB58;color:#000;">
          <td>Feet</td><td>(Pés)</td><td>MOSTARDA</td>
          <td>Quem curte ter os pés explorados</td><td>Quem curte explorar os pés do outro</td>
        </tr>

        <!-- 10 -->
        <tr data-cat="gear" style="background:#FFA500;color:#000;">
          <td>Anything</td><td>(Vale Tudo)</td><td>LARANJA</td>
          <td>Quem curte fazer tudo com consentimento</td><td>Quem curte receber tudo com consentimento</td>
        </tr>

        <!-- 11 -->
        <tr data-cat="fardas" style="background:#E2725B;color:#000;">
          <td>Cowboy</td><td>(Rústico)</td><td>TERRACOTA</td>
          <td>Quem é homem rústico</td><td>Quem curte servir homens rústicos</td>
        </tr>

        <!-- 12 -->
        <tr data-cat="corpos" style="background:#8B4513;color:#FFF;">
          <td>Bears</td><td>(Peludos)</td><td>CASTANHO</td>
          <td>Quem é homem peludo</td><td>Quem curte servir homens peludos</td>
        </tr>

        <!-- 13 -->
        <tr data-cat="fardas" style="background:#556B2F;color:#FFF;">
          <td>Military</td><td>(Fardas Militares)</td><td>MUSGO</td>
          <td>Quem curte usar estilo militar</td><td>Quem curte servir militares</td>
        </tr>

        <!-- 14 -->
        <tr data-cat="corpos" style="background:#008000;color:#FFF;">
          <td>Daddy</td><td>(Maduros)</td><td>VERDE</td>
          <td>Quem é homem maduro, paizão</td><td>Quem curte servir homens maduros, filhão</td>
        </tr>

        <!-- 15 -->
        <tr data-cat="corpos" style="background:#808000;color:#FFF;">
          <td>Chubby</td><td>(Gordos)</td><td>OLIVA</td>
          <td>Quem é homem gordo</td><td>Quem curte servir homens gordos</td>
        </tr>

        <!-- 16 -->
        <tr data-cat="bdsm" style="background:#39FF14;color:#000;">
          <td>Pervet</td><td>(Corromper)</td><td>VERDE NEON</td>
          <td>Quem curte aliciar ou corromper a conduta do outro</td><td>Quem curte ser aliciado ou corrompido</td>
        </tr>

        <!-- 17 -->
        <tr data-cat="bdsm" style="background:#003366;color:#FFF;">
          <td>CBT</td><td>(Torturar Genitais)</td><td>AZUL PETRÓLEO</td>
          <td>Quem curte torturar genitais (saco e pênis)</td><td>Quem curte receber torturas genitais (saco e pênis)</td>
        </tr>

        <!-- 18 -->
        <tr data-cat="corpos" style="background:#89CFF0;color:#000;">
          <td>Twink</td><td>(Novinhos)</td><td>AZUL BEBÊ</td>
          <td>Quem é homem jovem ou aparenta</td><td>Quem curte servir homens jovens</td>
        </tr>

        <!-- 19 -->
        <tr data-cat="gear" style="background:#79B9D3;color:#000;">
          <td>Suck</td><td>(Boquete)</td><td>AZUL CELESTE</td>
          <td>Quem curte receber mamada</td><td>Quem curte fornecer mamada</td>
        </tr>

        <!-- 20 -->
        <tr data-cat="fardas" style="background:#0000FF;color:#FFF;">
          <td>Cop</td><td>(Fardas Policiais)</td><td>AZUL</td>
          <td>Quem curte usar estilo policial</td><td>Quem curte servir policiais</td>
        </tr>

        <!-- 21 -->
        <tr data-cat="gear" style="background:#000080;color:#FFF;">
          <td>Fuck</td><td>(Meter)</td><td>AZUL MARINHO</td>
          <td>Quem curte meter, ser ativo</td><td>Quem curte ser penetrado, ser passivo</td>
        </tr>

        <!-- 22 -->
        <tr data-cat="bdsm" style="background:#800080;color:#FFF;">
          <td>Pierce</td><td>(Perfurar)</td><td>ROXO</td>
          <td>Quem curte perfurar o outro com consentimento</td><td>Quem curte ser perfurado com consentimento</td>
        </tr>

        <!-- 23 -->
        <tr data-cat="extremos" style="background:#7B3F00;color:#FFF;">
          <td>Cuts</td><td>(Cortar)</td><td>CHOCOLATE</td>
          <td>Quem curte cortar pele do outro com consentimento</td><td>Quem curte sangrar com consentimento</td>
        </tr>

        <!-- 24 -->
        <tr data-cat="extremos" style="background:#5C4033;color:#FFF;">
          <td>Scat</td><td>(Merda)</td><td>MARROM</td>
          <td>Quem curte fornecer merda</td><td>Quem curte receber merda</td>
        </tr>

        <!-- 25 -->
        <tr data-cat="bdsm" style="background:#FF00FF;color:#FFF;">
          <td>Spank</td><td>(Bater)</td><td>FÚCSIA</td>
          <td>Quem curte bater com consentimento</td><td>Quem curte apanhar com consentimento</td>
        </tr>

        <!-- 26 -->
        <tr data-cat="gear" style="background:#FF0090;color:#FFF;">
          <td>Armpit</td><td>(Axila)</td><td>MAGENTA</td>
          <td>Quem curte ter as axilas exploradas</td><td>Quem curte explorar axilas do outro</td>
        </tr>

        <!-- 27 -->
        <tr data-cat="bdsm" style="background:#F4C2C2;color:#000;">
          <td>Toys</td><td>(Dildos)</td><td>ROSA BEBÊ</td>
          <td>Quem curte enfiar dildos no outro</td><td>Quem curte receber dildos</td>
        </tr>

        <!-- 28 -->
        <tr data-cat="bdsm" style="background:#C8A2C8;color:#000;">
          <td>Teat</td><td>(Mamilos)</td><td>LILÁS</td>
          <td>Quem curte torturar mamilos</td><td>Quem curte ter os mamilos torturados</td>
        </tr>

        <!-- 29 -->
        <tr data-cat="gear" style="background:#8F00FF;color:#FFF;">
          <td>Undies</td><td>(Sungas)</td><td>VIOLETA</td>
          <td>Quem curte usar sungas</td><td>Quem curte servir homens de sunga</td>
        </tr>

        <!-- 30 -->
        <tr data-cat="fardas" style="background:#6A0DAD;color:#FFF;">
          <td>Sport</td><td>(Fardas Esportivas)</td><td>PÚRPURA</td>
          <td>Quem curte usar estilo esportista</td><td>Quem curte servir esportistas</td>
        </tr>

        <!-- 31 -->
        <tr data-cat="corpos" style="background:#FF69B4;color:#000;">
          <td>Kinky</td><td>(Alternativo)</td><td>PINK</td>
          <td>Quem é alternativo, fora do padrão heteronormativo visual</td><td>Quem curte homem alternativo, fora do padrão heteronormativo visual</td>
        </tr>

        <!-- 32 -->
        <tr data-cat="bdsm" style="background:#1C1C1C;color:#FFF;">
          <td>S&amp;M</td><td>(Masoquista ou Sádico)</td><td>PRETO</td>
          <td>Quem curte ser sádico ou mestre</td><td>Quem curte ser masoquista ou escravo</td>
        </tr>

        <!-- 33 -->
        <tr data-cat="fardas" style="background:#474A51;color:#FFF;">
          <td>Suit</td><td>(Ternos)</td><td>GRAFITE</td>
          <td>Quem curte usar terno</td><td>Quem curte servir homens de terno</td>
        </tr>

        <!-- 34 -->
        <tr data-cat="bdsm" style="background:#A9A9A9;color:#000;">
          <td>Bondage</td><td>(Privação)</td><td>CINZA</td>
          <td>Quem curte fazer privação (mestre)</td><td>Quem curte ser privado (escravo)</td>
        </tr>

        <!-- 35 -->
        <tr data-cat="bdsm" style="background:#36454F;color:#FFF;">
          <td>Rubber</td><td>(Roupas de látex)</td><td>CHUMBO</td>
          <td>Quem curte usar estilo rubber</td><td>Quem curte servir rubbers</td>
        </tr>

        <!-- 36 -->
        <tr data-cat="bdsm" style="background:#FFFFFF;color:#000;">
          <td>Voyeur</td><td>(Observar)</td><td>BRANCO</td>
          <td>Quem curte comandar sem se envolver</td><td>Quem curte observar sem se envolver</td>
        </tr>

        <!-- 37 -->
        <tr data-cat="gear" style="background:#FFFFE0;color:#000;">
          <td>Cum</td><td>(Porra)</td><td>PÁLIDO</td>
          <td>Quem curte fornecer porra</td><td>Quem curte receber porra</td>
        </tr>

        <!-- 38 -->
        <tr data-cat="gear" style="background:#C2B280;color:#000;">
          <td>Wank</td><td>(Punheta)</td><td>AREIA</td>
          <td>Quem curte receber masturbação</td><td>Quem curte fornecer masturbação</td>
        </tr>

        <!-- 39 -->
        <tr data-cat="fardas" style="background:#35556B;color:#FFF;">
          <td>Pilot</td><td>(Fardas Pilotos)</td><td>AZUL CHUMBO</td>
          <td>Quem curte usar estilo piloto ou motoboy</td><td>Quem curte servir pilotos ou motoboys</td>
        </tr>

        <!-- 40 -->
        <tr data-cat="fardas" style="background:#4169E1;color:#FFF;">
          <td>Sailor</td><td>(Fardas Marinheiros)</td><td>AZUL ROYAL</td>
          <td>Quem curte usar estilo marinheiro</td><td>Quem curte servir marinheiros</td>
        </tr>

        <!-- 41 -->
        <tr data-cat="gear" style="background:#CD7F32;color:#000;">
          <td>Cigar</td><td>(Fumante)</td><td>BRONZE</td>
          <td>Quem curte fumar charutos</td><td>Quem curte fumantes</td>
        </tr>

        <!-- 42 -->
        <tr data-cat="corpos" style="background:#E8B3FF;color:#000;">
          <td>Cross</td><td>(Crossdresser)</td><td>LAVANDA</td>
          <td>Quem curte crossdresser</td><td>Quem é crossdresser</td>
        </tr>

        <!-- 43 (Petplay) -->
        <tr data-cat="bdsm" class="pattern-row">
          <td>Petplay</td><td>(Animais)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScyMCcgaGVpZ2h0PScyMCcgdmlld0JveD0nMCAwIDIwIDIwJz48cmVjdCB3aWR0aD0nMjAnIGhlaWdodD0nMjAnIGZpbGw9JyMwQTFBM0EnLz48cGF0aCBkPSdNMCwxMCBsMTAsLTEwIGgxMCBsLTEwLDEwIHYxMCB6JyBmaWxsPScjMkMyQzJDJy8+PHBhdGggZD0nTTEwLDIwIGwxMCwtMTAgdjEwIHonIGZpbGw9JyMyQzJDMkMnLz48L3N2Zz4=');">
            <span class="color-label">LISTRAS AZUL ESCURO &amp; CINZA ESCURO</span>
          </td>
          <td>Quem curte adestrar pet</td><td>Quem curte ser pet</td>
        </tr>

        <!-- 44 (Safe) -->
        <tr data-cat="gear" class="pattern-row">
          <td>Safe</td><td>(Protegido)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPSczMicgaGVpZ2h0PSczMicgdmlld0JveD0nMCAwIDMyIDMyJz48cmVjdCB3aWR0aD0nMzInIGhlaWdodD0nMzInIGZpbGw9JyMwMDAwMDAnLz48cmVjdCB4PScxNicgeT0nMCcgd2lkdGg9JzE2JyBoZWlnaHQ9JzE2JyBmaWxsPScjZmZmZmZmJy8+PHJlY3QgeD0nMCcgeT0nMTYnIHdpZHRoPScxNicgaGVpZ2h0PScxNicgZmlsbD0nI2ZmZmZmZicvPjxyZWN0IHg9JzE2JyB5PScxNicgd2lkdGg9JzE2JyBoZWlnaHQ9JzE2JyBmaWxsPScjMDAwMDAwJy8+PC9zdmc+');">
            <span class="color-label">XADREZ PRETO &amp; BRANCO</span>
          </td>
          <td>Quem curte ser ativo com proteção</td><td>Quem curte ser passivo com proteção</td>
        </tr>

        <!-- 45 (Skinhead) -->
        <tr data-cat="corpos" class="pattern-row">
          <td>Skinhead</td><td>(Careca)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nNjQnIGhlaWdodD0nMzInIHZpZXdCb3g9JzAgMCA2NCAzMicgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cmVjdCB3aWR0aD0nNjQnIGhlaWdodD0nMzInIGZpbGw9JyMwMTIxNjknLz48cGF0aCBkPSdNMCwwIEw2NCwzMiBNNjQsMCBMMCwzMicgc3Ryb2tlPScjZmZmJyBzdHJva2Utd2lkdGg9JzgnLz48cGF0aCBkPSdNMCwwIEw2NCwzMiBNNjQsMCBMMCwzMicgc3Ryb2tlPScjQzgxMDJFJyBzdHJva2Utd2lkdGg9JzQnLz48cmVjdCB4PScyNScgeT0nMCcgd2lkdGg9JzE0JyBoZWlnaHQ9JzMyJyBmaWxsPScjZmZmJy8+PHJlY3QgeD0nMCcgeT0nOScgd2lkdGg9JzY0JyBoZWlnaHQ9JzE0JyBmaWxsPScjZmZmJy8+PHJlY3QgeD0nMjknIHk9JzAnIHdpZHRoPSc4JyBoZWlnaHQ9JzMyJyBmaWxsPScjQzgxMDJFJy8+PHJlY3QgeD0nMCcgeT0nMTEnIHdpZHRoPSc2NCcgaGVpZ2h0PSc4JyBmaWxsPScjQzgxMDJFJy8+PC9zdmc+');">
            <span class="color-label">BANDEIRA UK</span>
          </td>
          <td>Quem é homem careca</td><td>Quem curte servir homens carecas</td>
        </tr>

        <!-- 46 (Tattoo) -->
        <tr data-cat="corpos" class="pattern-row">
          <td>Tattoo</td><td>(Tatuagem)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMzInIGhlaWdodD0nMzInIHZpZXdCb3g9JzAgMCAzMiAzMicgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cmVjdCB3aWR0aD0nMzInIGhlaWdodD0nMzInIGZpbGw9JyNEMkI0OEMnLz48ZWxsaXBzZSBjeD0nMTAiIGN5PScxMCcgcng9JzUnIHJ5PSczJyBmaWxsPScjNWEzYjFhJy8+PGVsbGlwc2UgY3g9JzIyJyBjeT0nOCcgcng9JzQnIHJ5PSczJyBmaWxsPScjNWEzYjFhJy8+PGVsbGlwc2UgY3g9JzgnIGN5PScyMicgcng9JzQnIHJ5PSczJyBmaWxsPScjNWEzYjFhJy8+PGVsbGlwc2UgY3g9JzI0JyBjeT0nMjQnIHJ4PSc1JyByeT0nMycgZmlsbD0nIzVhM2IxYScvPjxlbGxpcHNlIGN4PScxNicgY3k9JzE2JyByeD0nMycgcnk9JzInIGZpbGw9JyMwMDAnLz48L3N2Zz4=');">
            <span class="color-label">ANIMAL PRINT (LEOPARDO)</span>
          </td>
          <td>Quem é homem tatuado</td><td>Quem curte servir homens tatuados</td>
        </tr>

        <!-- 47 (Cam) -->
        <tr data-cat="bdsm" class="pattern-row">
          <td>Cam</td><td>(Gravação)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMzInIGhlaWdodD0nMzInIHZpZXdCb3g9JzAgMCAzMiAzMicgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cmVjdCB3aWR0aD0nMzInIGhlaWdodD0nMzInIGZpbGw9JyMwMDAwMDAnLz48Y2lyY2xlIGN4PSc4JyBjeT0nOCcgcj0nNCcgZmlsbD0nI0ZGMDAwMCcvPjxjaXJjbGUgY3g9JzI0JyBjeT0nOCcgcj0nNCcgZmlsbD0nI0ZGMDAwMCcvPjxjaXJjbGUgY3g9JzgnIGN5PScyNCcgcj0nNCcgZmlsbD0nI0ZGMDAwMCcvPjxjaXJjbGUgY3g9JzI0JyBjeT0nMjQnIHI9JzQnIGZpbGw9JyNGRjAwMDAnLz48L3N2Zz4=');">
            <span class="color-label">PRETO COM BOLAS VERMELHAS</span>
          </td>
          <td>Quem curte registrar a cena</td><td>Quem curte ser exibicionista</td>
        </tr>

        <!-- 48 (Inter) -->
        <tr data-cat="corpos" class="pattern-row">
          <td>Inter</td><td>(Interracial)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScyMCcgaGVpZ2h0PScyMCcgdmlld0JveD0nMCAwIDIwIDIwJz48cmVjdCB3aWR0aD0nMjAnIGhlaWdodD0nMjAnIGZpbGw9JyMwMDAwMDAnLz48cGF0aCBkPSdNMCwxMCBsMTAsLTEwIGgxMCBsLTEwLDEwIHYxMCB6JyBmaWxsPScjRkZGRkZGJy8+PHBhdGggZD0nTTEwLDIwIGwxMCwtMTAgdjEwIHonIGZpbGw9JyNGRkZGRkYnLz48L3N2Zz4=');">
            <span class="color-label">LISTRAS PRETO &amp; BRANCO</span>
          </td>
          <td>Quem curte interracial</td><td></td>
        </tr>

        <!-- 49 (Orgy) -->
        <tr data-cat="gear" class="pattern-row">
          <td>Orgy</td><td>(Grupal)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0nMzInIGhlaWdodD0nMzInIHZpZXdCb3g9JzAgMCAzMiAzMicgeG1sbnM9J2h0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnJz48cmVjdCB3aWR0aD0nMzInIGhlaWdodD0nMzInIGZpbGw9JyNGRkZGRkYnLz48Y2lyY2xlIGN4PSc4JyBjeT0nOCcgcj0nNCcgZmlsbD0nIzAwMCcvPjxjaXJjbGUgY3g9JzI0JyBjeT0nOCcgcj0nNCcgZmlsbD0nIzAwMCcvPjxjaXJjbGUgY3g9JzgnIGN5PScyNCcgcj0nNCcgZmlsbD0nIzAwMCcvPjxjaXJjbGUgY3g9JzI0JyBjeT0nMjQnIHI9JzQnIGZpbGw9JyMwMDAnLz48L3N2Zz4=');">
            <span class="color-label">BRANCO COM BOLAS PRETAS</span>
          </td>
          <td>Quem curte grupal</td><td></td>
        </tr>

        <!-- 50 (Leather) -->
        <tr data-cat="bdsm" class="pattern-row">
          <td>Leather</td><td>(Couro)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScyMCcgaGVpZ2h0PScyMCcgdmlld0JveD0nMCAwIDIwIDIwJz48cmVjdCB3aWR0aD0nMjAnIGhlaWdodD0nMjAnIGZpbGw9JyMwMDAwMDAnLz48cGF0aCBkPSdNMCwxMCBsMTAsLTEwIGgxMCBsLTEwLDEwIHYxMCB6JyBmaWxsPScjMEExQTNBJy8+PHBhdGggZD0nTTEwLDIwIGwxMCwtMTAgdjEwIHonIGZpbGw9JyMwQTFBM0EnLz48L3N2Zz4=');">
            <span class="color-label">LISTRAS AZUL ESCURO &amp; PRETO</span>
          </td>
          <td>Quem curte usar estilo leather</td><td>Quem curte servir leathers</td>
        </tr>

        <!-- 51 (Furry) -->
        <tr data-cat="corpos" class="pattern-row">
          <td>Furry</td><td>(Pentelhudos)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScyMCcgaGVpZ2h0PScyMCcgdmlld0JveD0nMCAwIDIwIDIwJz48cmVjdCB3aWR0aD0nMjAnIGhlaWdodD0nMjAnIGZpbGw9JyMwMDAwMDAnLz48cGF0aCBkPSdNMCwxMCBsMTAsLTEwIGgxMCBsLTEwLDEwIHYxMCB6JyBmaWxsPScjOEIwMDAwJy8+PHBhdGggZD0nTTEwLDIwIGwxMCwtMTAgdjEwIHonIGZpbGw9JyM4QjAwMDAnLz48L3N2Zz4=');">
            <span class="color-label">LISTRAS PRETO &amp; VERMELHO</span>
          </td>
          <td>Quem é homem pentelhudo</td><td>Quem curte servir homens pentelhudos</td>
        </tr>

        <!-- 52 (Shaver) -->
        <tr data-cat="corpos" class="pattern-row">
          <td>Shaver</td><td>(Depilados)</td>
          <td class="color-cell" style="background-image:url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHdpZHRoPScyMCcgaGVpZ2h0PScyMCcgdmlld0JveD0nMCAwIDIwIDIwJz48cmVjdCB3aWR0aD0nMjAnIGhlaWdodD0nMjAnIGZpbGw9JyNGRkZGRkYnLz48cGF0aCBkPSdNMCwxMCBsMTAsLTEwIGgxMCBsLTEwLDEwIHYxMCB6JyBmaWxsPScjRkYzQjNCMScvPjxwYXRoIGQ9J00xMCwyMCBsMTAsLTEwIHYxMCB6JyBmaWxsPScjRkYzQjNCMScvPjwvc3ZnPg==');">
            <span class="color-label">LISTRAS BRANCO &amp; VERMELHO</span>
          </td>
          <td>Quem é homem depilado ou liso</td><td>Quem curte servir homens depilados</td>
        </tr>

      </tbody>
    </table>
  </div>

  <h2 class="font-alfa text-2xl md:text-3xl text-white uppercase tracking-wider mt-14 mb-6 border-b border-white/10 pb-3">
    🔐 O Lenço Abre Portas, Mas o Consentimento é a Lei
  </h2>

  <ul class="space-y-3 text-gray-300 font-barlow text-sm md:text-base list-disc pl-5 mb-8">
    <li><strong>Sinalização Não É Cheque em Branco:</strong> Portar uma cor específica indica interesse e afinidade, mas NUNCA dispensa a abordagem respeitosa e o consentimento explícito entre as partes.</li>
    <li><strong>A Regra Sagrada do "NÃO":</strong> Se em qualquer instante um dos homens disser "não", recuar ou demonstrar desconforto, a interação deve ser interrompida na hora sem hesitação.</li>
    <li><strong>Uso Consciente dos Acessórios:</strong> Hoje o código se expressa não apenas em lenços, mas em pulseiras, bonés, meias, munhequeiras, jockstraps e detalhes de vestuário.</li>
    <li><strong>Sem Vergonha de Perguntar:</strong> Se você não tem certeza do significado da cor que outro homem está usando, uma aproximação sutil e um diálogo direto no bar são sempre bem-vindos.</li>
  </ul>

  <div class="my-8 p-6 rounded-xl bg-[#0a0a0a] border border-white/15">
    <h3 class="font-alfa text-lg text-white uppercase tracking-wide mb-2 flex items-center gap-2">
      <span>💡 Experimente no Seu Próximo Evento</span>
    </h3>
    <p class="text-gray-400 font-barlow text-sm leading-relaxed mb-3">
      Escolha a cor que melhor representa a sua fantasia atual, coloque seu lenço no bolso traseiro (esquerdo ou direito conforme seu desejo) e circule pelos pavimentos do clube.
    </p>
    <p class="text-gray-400 font-barlow text-sm leading-relaxed">
      Você vai se surpreender com a facilidade com que o diálogo e a atração mútua acontecem quando ambos compreendem a mesma linguagem secreta.
    </p>
  </div>

  <div class="my-8 text-center">
    <a 
      href="/agenda"
      class="inline-flex items-center gap-2 bg-[#ff4d00] text-black font-oswald uppercase tracking-widest font-black py-4 px-8 rounded-xl shadow-[0_0_25px_rgba(255,77,0,0.4)] hover:bg-white hover:text-[#ff4d00] transition-all text-sm md:text-base"
    >
      <span>Consultar Calendário Fetichista na Agenda</span>
    </a>
  </div>

  <div class="mt-14 pt-8 border-t border-white/10 text-xs font-barlow text-gray-400 space-y-1">
    <p><strong>📍 RG Bar Club</strong> — Rua Rio Grande, 33, Vila Mariana, São Paulo/SP</p>
    <p><strong>⏰ Funcionamento:</strong> Quarta a Domingo a partir das 18h (Segunda e Terça: Fechado)</p>
    <p><strong>🌐 Programação Completa:</strong> <a href="/agenda" class="text-[#ff4d00] underline">rgbarclub.com/agenda</a></p>
    <p class="text-xs text-gray-500 italic mt-3">Conteúdo revisado e atualizado em outubro de 2026.</p>
  </div>
`;

async function main() {
  console.log('Atualizando guia CÓDIGO HANKY (wlVam7tbatiDCF9QDhvD) no Firestore...');
  const guideRef = doc(db, 'guides', 'wlVam7tbatiDCF9QDhvD');

  await updateDoc(guideRef, {
    content: fullHankyContent.trim(),
    excerpt: 'Guia definitivo e atualizado do Código Hanky no Brasil e no RG Bar Club: história, matriz de 52 cores e padrões, busca dinâmica e conexão com as noites temáticas.',
    dataUltimaAtualizacao: new Date('2026-10-25T14:00:00Z').getTime()
  });

  console.log(`✅ Guia do Código Hanky atualizado com sucesso! Tamanho: ${fullHankyContent.length} caracteres.`);
  process.exit(0);
}

main().catch(err => {
  console.error('Erro ao atualizar guia do Código Hanky:', err);
  process.exit(1);
});
