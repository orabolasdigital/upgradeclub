export interface OfficialGuide {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  createdAt: number;
  dataPublicacaoOriginal: number;
  dataUltimaAtualizacao?: number;
  author: string;
  authors: string[];
  authorId: string;
  slug: string;
  category: string;
  status: 'published' | 'draft' | 'subscriber';
  visible: boolean;
  type: 'guide';
  tags: string[];
  hashtags: string[];
  keywords: string;
  seoTitle: string;
  seoDescription: string;
  relatedPosts: string[];
  geoRegion: string;
  geoPlacename: string;
  geoPosition: string;
  geoAddress: string;
  likes: number;
  views: number;
  isOfficialDefault?: boolean;
}

const REMOVED_LEGACY_IDS = [
  '_schema_init',
  '_init',
  'EvYkmZM2gsLSPEIAwRtG',
  'jrZZ2F3SBwG1pB4q4HJi',
  'Pn4LRVQlrHObQQVBnXsN',
];

const REMOVED_LEGACY_TITLE_TERMS = [
  'TOYS E ACESSÓRIOS',
  'BENEFÍCIOS MEMBROS',
  'O BDSM E A CLASSIFICAÇÃO',
];

export const OFFICIAL_UPGRADE_GUIDES: OfficialGuide[] = [
  {
    id: 'upgrade-guia-primeira-vez',
    slug: 'primeira-vez-no-upgrade-club',
    title: 'Primeira vez no Upgrade Club: o que esperar, dress code e dicas',
    excerpt:
      'Vai visitar o Upgrade Club pela primeira vez? Confira como funciona o acesso, vestiário com armários, dress code livre, uso de celular e o clima sem patrulhamento.',
    imageUrl: 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg',
    createdAt: new Date('2026-11-18T18:00:00-03:00').getTime(),
    dataPublicacaoOriginal: new Date('2026-11-18T18:00:00-03:00').getTime(),
    dataUltimaAtualizacao: new Date('2026-12-01T12:00:00-03:00').getTime(),
    author: 'Upgrade Club',
    authors: ['Upgrade Club'],
    authorId: 'admin',
    category: 'GUIA DO CLUBE',
    status: 'published',
    visible: true,
    type: 'guide',
    tags: ['Primeira Vez', 'Regras', 'Dress Code Livre', 'Vila Buarque'],
    hashtags: ['#UpgradeClub', '#SemPatrulhamento', '#VivaOPrazer', '#SexClubSP'],
    keywords: 'upgrade club, primeira vez sex club sp, dress code livre, cruising bar são paulo, vila buarque',
    seoTitle: 'Primeira vez no Upgrade Club: o que esperar, dress code e dicas',
    seoDescription:
      'Guia completo para sua primeira noite no Upgrade Club em São Paulo: vestiário, armários, dress code livre, respeito ao próximo e clima sem patrulhamento.',
    relatedPosts: ['upgrade-guia-boys-interativos', 'upgrade-guia-estrutura-400m2'],
    geoRegion: 'BR-SP',
    geoPlacename: 'São Paulo, Vila Buarque',
    geoPosition: '-23.5426;-46.6496',
    geoAddress: 'R. Santa Isabel, 198, Vila Buarque, São Paulo, SP, 01221-010',
    likes: 42,
    views: 318,
    isOfficialDefault: true,
    content: `
      <p>Se esta é a sua primeira visita ao <strong>Upgrade Club</strong>, saiba que você está entrando em um sex club pensado para proporcionar prazer, liberdade e realização de fetiches em São Paulo, com ambiente moderno, seguro, climatizado e higiênico.</p>

      <p>Localizado na <strong>R. Santa Isabel, 198, na Vila Buarque</strong> (próximo à Praça da República), o clube é exclusivo para homens gays e bissexuais maiores de 18 anos. Aqui, a experiência foi desenhada para deixar você à vontade desde o primeiro passo, seja para fazer novas amizades no bar, trocar olhares ou curtir sem compromisso.</p>

      <h2>1. Dress Code Livre: vista-se como sentir mais tesão</h2>
      <p>Não existe padrão engessado para entrar ou circular pelo Upgrade Club. Nosso <strong>Dress Code é totalmente livre</strong>:</p>
      <ul>
        <li>Você pode ficar de cueca, sunga, jockstrap, peças de fetiche e acessórios;</li>
        <li>Pode permanecer com roupa convencional se preferir começar a noite mais discreto no lounge;</li>
        <li>Ou, se quiser viver a liberdade ao máximo nas áreas permitidas, pode até ficar pelado.</li>
      </ul>

      <h2>2. Recepção, Vestiário e Regra do Celular</h2>
      <p>Para garantir privacidade absoluta a todos os frequentadores, <strong>é expressamente proibido o porte de celulares ou outros dispositivos eletrônicos nas áreas internas do clube</strong> (o uso é permitido apenas na área da recepção).</p>
      <p>No vestiário, você conta com <strong>armários individuais com chave</strong> para guardar seus pertences e aparelho com tranquilidade, além de <strong>chuveiros e duchas higiênicas</strong> sempre disponíveis para sua higiene e conforto antes, durante ou depois da curtição.</p>

      <h2>3. Sem Patrulhamento, com Proteção e Respeito</h2>
      <p>Um dos nossos principais lemas é <strong>“Sem Patrulhamento, Viva o Prazer”</strong>. A casa disponibiliza e incentiva o uso de camisinhas e gel para sua proteção, mas não fiscaliza nem julga os fetiches de ninguém. Ao mesmo tempo, uma regra é inegociável:</p>
      <ul>
        <li><strong>NÃO é NÃO e ponto:</strong> respeite o espaço e os limites de cada pessoa para também ser respeitado;</li>
        <li><strong>Respeite o tesão do próximo:</strong> cada frequentador tem seu jeito único de sentir e dar prazer;</li>
        <li><strong>Beba e aproveite sem exageros:</strong> curta a noite, os drinks e a companhia mantendo um clima leve e seguro para todos.</li>
      </ul>

      <p>Pronto para conhecer de perto? Confira a <a href="/agenda">programação semanal da casa</a> e chegue no seu ritmo.</p>
    `,
  },
  {
    id: 'upgrade-guia-boys-interativos',
    slug: 'upgrade-boys-como-funciona-a-experiencia',
    title: 'Upgrade Boys: como funciona o conceito de Boys Interativos do clube',
    excerpt:
      'Inspirado nas festas europeias “Guys Go Crazy”, o elenco de Upgrade Boys apimenta as noites do clube com apresentações, esquenta e interação com o público.',
    imageUrl: 'https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg',
    createdAt: new Date('2026-11-24T19:30:00-03:00').getTime(),
    dataPublicacaoOriginal: new Date('2026-11-24T19:30:00-03:00').getTime(),
    dataUltimaAtualizacao: new Date('2026-12-01T12:00:00-03:00').getTime(),
    author: 'Upgrade Club',
    authors: ['Upgrade Club'],
    authorId: 'admin',
    category: 'EXPERIÊNCIAS',
    status: 'published',
    visible: true,
    type: 'guide',
    tags: ['Upgrade Boys', 'Boys Interativos', 'Guys Go Crazy', 'Festas Temáticas'],
    hashtags: ['#UpgradeBoys', '#GuysGoCrazy', '#UpgradeClub', '#VidaNoturnaSP'],
    keywords: 'upgrade boys, boys interativos são paulo, guys go crazy, festas fetichistas sp, upgrade club',
    seoTitle: 'Upgrade Boys: como funciona o conceito de Boys Interativos',
    seoDescription:
      'Entenda como surgiu e como funciona a dinâmica dos Upgrade Boys no Upgrade Club, inspirada nas festas europeias Guys Go Crazy.',
    relatedPosts: ['upgrade-guia-primeira-vez', 'upgrade-guia-estrutura-400m2'],
    geoRegion: 'BR-SP',
    geoPlacename: 'São Paulo, Vila Buarque',
    geoPosition: '-23.5426;-46.6496',
    geoAddress: 'R. Santa Isabel, 198, Vila Buarque, São Paulo, SP, 01221-010',
    likes: 37,
    views: 274,
    isOfficialDefault: true,
    content: `
      <p>Quem acompanha a cena noturna de São Paulo sabe que o <strong>Upgrade Club</strong> foi pioneiro ao introduzir no Brasil o conceito de <strong>Boys Interativos, os Upgrade Boys</strong>, trazendo para a nossa pista e áreas de cruising uma energia inspirada nas tradicionais festas europeias <em>“GUYS GO CRAZY”</em>.</p>

      <h2>O que torna os Upgrade Boys diferentes?</h2>
      <p>Diferente de apresentações distantes em palco fechado, o elenco de <strong>Upgrade Boys</strong> circula e interage diretamente com o clima da casa. Os boys fazem apresentações e aquele <strong>“esquenta” com os clientes</strong>, quebrando o gelo e elevando a temperatura dos ambientes ao longo da noite.</p>

      <h2>Ética, consentimento e respeito ao elenco</h2>
      <p>Para que a dinâmica funcione com tesão e segurança para todo mundo, vale lembrar uma regra fundamental do clube:</p>
      <ul>
        <li>Os <strong>Upgrade Boys</strong> são profissionais que trabalham para apimentar a noite e conduzir a interação com o público;</li>
        <li><strong>Eles não são obrigados a manter relações com quem quer que seja</strong>, portanto qualquer aproximação deve acontecer com respeito, naturalidade e consentimento mútuo;</li>
        <li>Aqui também vale a regra máxima da casa: <strong>NÃO é NÃO</strong>. Respeite o trabalho dos boys e o espaço dos demais clientes.</li>
      </ul>

      <h2>Programação eclética a semana inteira</h2>
      <p>A presença dos Upgrade Boys e dos convidados especiais acompanha a nossa agenda eclética, pensada para dar espaço a diversos públicos e desejos:</p>
      <ul>
        <li><strong>Noites de temática fixa durante a semana:</strong> clima ideal para quem curte encontros diretos, fetiches específicos e descontração logo após o trabalho ou no fim de tarde (como domingos e segundas, das 16h às 23h);</li>
        <li><strong>Sextas e sábados com temáticas variadas (21h às 05h):</strong> festas de longa duração que atravessam a madrugada com ambientação intensa, DJs, boys interativos e pista cheia.</li>
      </ul>

      <p>Quer saber quem entra em cena na sua próxima ida? Acompanhe os próximos eventos na <a href="/agenda">Agenda Oficial do Upgrade Club</a>.</p>
    `,
  },
  {
    id: 'upgrade-guia-estrutura-400m2',
    slug: 'estrutura-400m2-cruising-slings-bar-bdsm',
    title: 'Por dentro dos 400m²: bar, lounge, labirinto cruising, 4 slings e BDSM',
    excerpt:
      'Descubra como são divididos os 400m² do melhor sex club no Guia Gay São Paulo: ambientes climatizados, fumódromo, pissing zone, camão e vestiário completo.',
    imageUrl: 'https://static.wixstatic.com/media/02c8e0_b4dc28b2a5c44268b8099fa9708a3363~mv2.jpg',
    createdAt: new Date('2026-12-01T15:00:00-03:00').getTime(),
    dataPublicacaoOriginal: new Date('2026-12-01T15:00:00-03:00').getTime(),
    dataUltimaAtualizacao: new Date('2026-12-01T15:00:00-03:00').getTime(),
    author: 'Upgrade Club',
    authors: ['Upgrade Club'],
    authorId: 'admin',
    category: 'ESTRUTURA',
    status: 'published',
    visible: true,
    type: 'guide',
    tags: ['400m²', 'Labirinto Cruising', '4 Slings', 'BDSM', 'Guia Gay SP'],
    hashtags: ['#UpgradeClub', '#CruisingBar', '#DarkroomSP', '#GuiaGaySP'],
    keywords: 'upgrade club 400m2, labirinto cruising são paulo, 4 slings, equipamentos bdsm, pissing zone, guia gay sp',
    seoTitle: 'Por dentro dos 400m² do Upgrade Club: cruising, slings e BDSM',
    seoDescription:
      'Conheça todos os espaços dos 400m² do Upgrade Club em São Paulo: bar completo, fumódromo, lounge com TVs, vestiário, camão, 4 slings e BDSM.',
    relatedPosts: ['upgrade-guia-primeira-vez', 'upgrade-guia-boys-interativos'],
    geoRegion: 'BR-SP',
    geoPlacename: 'São Paulo, Vila Buarque',
    geoPosition: '-23.5426;-46.6496',
    geoAddress: 'R. Santa Isabel, 198, Vila Buarque, São Paulo, SP, 01221-010',
    likes: 51,
    views: 405,
    isOfficialDefault: true,
    content: `
      <p>Eleito o <strong>melhor sex club no Guia Gay São Paulo</strong>, o <strong>Upgrade Club</strong> reúne <strong>400m²</strong> planejados nos mínimos detalhes para equilibrar clima de bar social, higiene impecável e zonas intensas de cruising e fetiche.</p>

      <h2>Ambientes amplos, arejados e climatizados</h2>
      <p>Todo o clube foi desenhado para que você transite com conforto e segurança ao longo de toda a noite. Entre as áreas sociais e de apoio estão:</p>
      <ul>
        <li><strong>Bar completo:</strong> drinks, cervejas e bebidas preparadas na hora para começar a noite ou recarregar as energias entre um encontro e outro;</li>
        <li><strong>Lounge com TVs:</strong> espaço convidativo para relaxar, trocar olhares, conversar e quebrar o gelo antes de mergulhar nas áreas mais escuras;</li>
        <li><strong>Fumódromo amplo e arejado:</strong> área dedicada para quem fuma poder socializar sem comprometer a ventilação do restante da casa;</li>
        <li><strong>Vestiário equipado:</strong> armários individuais com chave, chuveiros e duchas higiênicas sempre limpos para garantir conforto total.</li>
      </ul>

      <h2>Labirinto Cruising, Darkroom, 4 Slings e Equipamentos BDSM</h2>
      <p>Quando o clima esquenta, o coração do clube oferece uma estrutura completa para quem busca desde encontros rápidos até sessões fetichistas mais elaboradas:</p>
      <ul>
        <li><strong>Labirinto Cruising e Darkroom:</strong> corredores escuros e pontos estratégicos pensados para circulação fluida, descobertas e encontros sem compromisso;</li>
        <li><strong>Camão coletivo:</strong> espaço amplo para quem curte interação em grupo, troca de carícias e pegação sem pressa;</li>
        <li><strong>Pissing Zone:</strong> área específica e preparada com higienização adequada para os adeptos de watersports;</li>
        <li><strong>4 Slings e Equipamentos BDSM:</strong> estrutura dedicada para quem aprecia fisting, bondage, dominação e práticas fetichistas com apoio seguro.</li>
      </ul>

      <h2>Segurança, discrição e zero julgamento</h2>
      <p>Mais do que metros quadrados, o diferencial do Upgrade Club está na liberdade com respeito. Camisinhas e gel ficam disponíveis pela casa para sua proteção, celulares permanecem guardados nos armários e cada visitante tem total autonomia para viver seus desejos no próprio tempo.</p>

      <p>Confira fotos reais dos ambientes na nossa <a href="/galeria">Galeria Oficial</a> ou veja as <a href="/regras">Regras da Casa</a> antes da sua visita.</p>
    `,
  },
];

export function isLegacyRemovedGuide(guide: any): boolean {
  if (!guide) return true;
  if (REMOVED_LEGACY_IDS.includes(String(guide.id))) return true;
  const titleUpper = String(guide.title || '').toUpperCase();
  return REMOVED_LEGACY_TITLE_TERMS.some((term) => titleUpper.includes(term));
}

export function mergeWithOfficialGuides<T extends { id: string; slug?: string; title?: string; status?: string; visible?: boolean; createdAt?: number; dataPublicacaoOriginal?: number }>(
  firestoreDocs: T[],
  options?: { includeDrafts?: boolean }
): any[] {
  const includeDrafts = Boolean(options?.includeDrafts);

  const cleanFirestore = firestoreDocs.filter((docItem) => {
    if (!docItem || !docItem.id) return false;
    if (docItem.id === '_schema_init' || docItem.id === '_init') return false;
    if (isLegacyRemovedGuide(docItem)) return false;
    return true;
  });

  const firestoreById = new Map<string, T>();
  const firestoreBySlug = new Map<string, T>();

  for (const item of cleanFirestore) {
    firestoreById.set(item.id, item);
    if (item.slug) firestoreBySlug.set(item.slug, item);
  }

  const merged: any[] = [];

  // 1. Add all Firestore docs (respecting visibility/draft filter unless includeDrafts)
  for (const item of cleanFirestore) {
    if (!includeDrafts && (item.visible === false || item.status === 'draft')) {
      continue;
    }
    merged.push(item);
  }

  // 2. Add Official Upgrade Club blog defaults unless already overridden in Firestore (by id or slug)
  for (const official of OFFICIAL_UPGRADE_GUIDES) {
    const overriddenById = firestoreById.has(official.id);
    const overriddenBySlug = firestoreBySlug.has(official.slug);
    if (!overriddenById && !overriddenBySlug) {
      merged.push(official);
    }
  }

  return merged.sort((a, b) => {
    const timeA = new Date(a.dataPublicacaoOriginal || a.createdAt || 0).getTime();
    const timeB = new Date(b.dataPublicacaoOriginal || b.createdAt || 0).getTime();
    return timeB - timeA;
  });
}
