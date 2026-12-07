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

// Dados completos catalogados
const locais = [
  // 1. CINE SEX
  {
    nome: "Cine Paris",
    categoria: "CINE SEX",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Projeção de filmes héteros e cabines individuais no coração do centro histórico paulistano.",
    endereco: "Avenida Ipiranga, 808 - República, São Paulo - SP, 01040-000",
    telefone: "+55 11 3223-9805",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/cine-paris"],
    grupos: [],
    google: "https://www.google.com/maps/search/Cine+Paris+S%C3%A3o+Paulo"
  },
  {
    nome: "Espaço Ponto Zen",
    categoria: "CINE SEX",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Área ao ar livre, cabines e bar amplo com público rotativo e encontros descontraídos.",
    endereco: "Avenida São João, 1119 - Santa Cecilia, São Paulo - SP, 01035-100",
    telefone: "+55 11 3337-2373",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "https://x.com/ZenPonto",
    instagram: "",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/cine-ponto-zen"],
    grupos: [],
    google: "https://www.google.com/maps/search/Espa%C3%A7o+Ponto+Zen+S%C3%A3o+Paulo"
  },
  {
    nome: "Club Cine Hot",
    categoria: "CINE SEX",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Dois andares e diversos ambientes dedicados a filmes adultos e encontros casuais na Av. São João.",
    endereco: "Avenida São João, 1081 - República, São Paulo - SP, 01035-100",
    telefone: "",
    whatsapp: "+55 11 91042-2418",
    site: "",
    email: "",
    twitter: "",
    instagram: "https://instagram.com/oficialclubcinehot",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/sex-clubs/cine-hot"],
    grupos: [],
    google: "https://www.google.com/maps/search/Club+Cine+Hot+S%C3%A3o+Paulo"
  },
  {
    nome: "Cabines Privê",
    categoria: "CINE SEX",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Pequeno sex shop com cabines privativas e espaço para cruising rápido e discreto.",
    endereco: "Rua Aurora, 772, República, São Paulo - SP",
    telefone: "",
    whatsapp: "+55 11 96016-8878",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/cabines-prive"],
    grupos: [],
    google: "https://www.google.com/maps/search/Cabines+Priv%C3%AA+S%C3%A3o+Paulo"
  },
  {
    nome: "Cine Arouche",
    categoria: "CINE SEX",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Área de cabines e cinema com entradas independentes na região boêmia do Largo do Arouche.",
    endereco: "Largo do Arouche, 426 - República, São Paulo - SP, 01219-011",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/cine-arouche"],
    grupos: [],
    google: "https://www.google.com/maps/search/Cine+Arouche+S%C3%A3o+Paulo"
  },
  {
    nome: "Cine Dom José",
    categoria: "CINE SEX",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Tradicional sala de cinema adulto no Centro Histórico de São Paulo, ponto clássico de encontros.",
    endereco: "Rua Dom José de Barros, 306 - República, São Paulo - SP, 01038-000",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/cine-dom-jose"],
    grupos: [],
    google: "https://www.google.com/maps/search/Cine+Dom+Jos%C3%A9+S%C3%A3o+Paulo"
  },
  {
    nome: "Cine Ouro",
    categoria: "CINE SEX",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Cinema amplo com cabines gratuitas para o público gay na histórica Praça do Paissandú.",
    endereco: "Lg. do Paissandú, 138 - Centro Histórico, São Paulo - SP, 01034-010",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "https://x.com/conexonn/media",
    instagram: "https://instagram.com/cineouro_",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/cine-ouro"],
    grupos: [],
    google: "https://www.google.com/maps/search/Cine+Ouro+S%C3%A3o+Paulo"
  },
  {
    nome: "Cine República",
    categoria: "CINE SEX",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Duas salas com filmes héteros e gays, bar e dark room tradicional na Av. Ipiranga.",
    endereco: "Avenida Ipiranga, 752, República, São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/cine-republica"],
    grupos: [],
    google: "https://www.google.com/maps/search/Cine+Rep%C3%BAblica+S%C3%A3o+Paulo"
  },
  {
    nome: "Cinemão Stud G",
    categoria: "CINE SEX",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Cinema adulto e espaço de cabines frequentado pela comunidade gay/LGBTQIA+ em São Paulo.",
    endereco: "Rua Aurora, 706 - Campos Elíseos, São Paulo - SP, 01209-000",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/stud-cine-video"],
    grupos: [],
    google: "https://www.google.com/maps/search/Cinem%C3%A3o+Stud+G+S%C3%A3o+Paulo"
  },

  // 2. CRUISING
  {
    nome: "Mini Week Club",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Opção intimista para encontrar homens perto da estação Adolfo Pinheiro do metrô, na Zona Sul.",
    endereco: "Rua São Benedito, 321 - Alto da Boa Vista, São Paulo - SP, 04735-000",
    telefone: "",
    whatsapp: "+55 11 95951-6199",
    site: "",
    email: "",
    twitter: "",
    instagram: "https://instagram.com/miniweekclub_",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/sex-clubs/mini-week-bar"],
    grupos: [],
    google: "https://www.google.com/maps/search/Mini+Week+Club+S%C3%A3o+Paulo"
  },
  {
    nome: "Zuno Bar",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Dark room, cabines, cinema adulto e boys interativos são atrações na Zona Norte da capital.",
    endereco: "Rua Doutor Olavo Egídio, 327 - Santana, São Paulo - SP, 02037-000",
    telefone: "",
    whatsapp: "+55 11 96197-2616",
    site: "https://www.zunobar.com/",
    email: "",
    twitter: "https://x.com/zunobar327",
    instagram: "https://www.instagram.com/zunoficial/",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/sex-clubs/zuno"],
    grupos: [],
    google: "https://www.google.com/maps/search/Zuno+S%C3%A3o+Paulo"
  },
  {
    nome: "Bar Queen",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Shows de drags e transformistas com go-go boys sem inibição e ambiente festivo na Santa Ifigênia.",
    endereco: "Rua Vitória, 826 - Santa Ifigênia, São Paulo - SP, 01219-003",
    telefone: "",
    whatsapp: "+55 11 96545-3939",
    site: "",
    email: "",
    twitter: "https://x.com/BarQueen12",
    instagram: "",
    facebook: "https://facebook.com/p/Bar-Queen-show-100062993752373",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/bares/bar-queen"],
    grupos: [],
    google: "https://www.google.com/maps/search/Bar+Queen+S%C3%A3o+Paulo"
  },
  {
    nome: "Eagle São Paulo",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Com grande presença de ursos, bar tem espaço de pegação, hambúrgueres no cardápio e karaokê às quartas e quintas.",
    endereco: "Rua Augusta, 620 - Consolação, São Paulo - SP, 01304-000",
    telefone: "",
    whatsapp: "+55 11 98060-5067",
    site: "https://www.eaglesaopaulo.com.br/",
    email: "eaglesaopaulo@gmail.com",
    twitter: "https://x.com/eaglesaopaulo",
    instagram: "https://instagram.com/eaglesaopauloinst",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/bares/the-eagle"],
    grupos: [],
    google: "https://www.google.com/maps/search/Eagle+S%C3%A3o+Paulo+S%C3%A3o+Paulo"
  },
  {
    nome: "The Graus Bar",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Cinco pisos, cinemas gay e hétero, cabines, darkroom, bar com box transparente para banho e sala de jogos.",
    endereco: "Rua Aurora, 704 - Santa Ifigênia, São Paulo - SP, 01209-002",
    telefone: "",
    whatsapp: "+55 11 98830-2966",
    site: "https://thegrausbar.com.br/",
    email: "",
    twitter: "https://x.com/thegrausbar",
    instagram: "https://www.instagram.com/thegrausbar/",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/sex-clubs/the-graus-bar"],
    grupos: [],
    google: "https://www.google.com/maps/search/The+Graus+Bar+S%C3%A3o+Paulo"
  },
  {
    nome: "Dédalos SP (Dédalos Bar)",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Bar de cruising destinado a homens cis e trans maiores de 18 anos, aberto 24 horas, com 2 pisos, glory holes, bar, cabines, labirinto e 'curral'. Tudo para o sexo entre homens.",
    endereco: "Rua Bento Freitas, 28-38 - República, São Paulo - SP, 01220-000",
    telefone: "",
    whatsapp: "+55 11 94383-3489",
    site: "https://www.dedalosbar.com.br/",
    email: "contato@dedalosbar.com.br",
    twitter: "https://x.com/dedalosbar",
    instagram: "https://www.instagram.com/dedalosbar_/",
    facebook: "https://www.facebook.com/dedalosbar/",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/sex-clubs/dedalos-bar"],
    grupos: [],
    google: "https://www.google.com/maps/search/D%C3%A9dalos+Bar+S%C3%A3o+Paulo"
  },
  {
    nome: "Cabines Bar",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Bar masculino adulto com cabines, glory holes e dark room, voltado a encontros entre homens na Rua da Consolação.",
    endereco: "Rua da Consolação, 2510 - Consolação, São Paulo - SP, 01416-000",
    telefone: "",
    whatsapp: "+55 11 96016-8878",
    site: "",
    email: "",
    twitter: "",
    instagram: "https://www.instagram.com/cabinesoficial/",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/cabines-bar"],
    grupos: [],
    google: "https://www.google.com/maps/search/?api=1&query=Cabines+Bar+Rua+da+Consolacao+2510+Sao+Paulo+SP"
  },
  {
    nome: "Eros Liber Bar",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Bar liberal adulto com cabines, áreas reservadas e estrutura de sauna, anteriormente localizado em Pinheiros.",
    endereco: "Rua Artur de Azevedo, 886 - Pinheiros, São Paulo - SP, 05404-002",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.tripadvisor.com.br/Attraction_Review-g303631-d24099585-Reviews-Eros_Liber_Bar-Sao_Paulo_State_of_Sao_Paulo.html"],
    grupos: [],
    google: "https://www.google.com/maps/search/?api=1&query=Eros%20Liber%20Bar%20Rua%20Artur%20de%20Azevedo%20886%20S%C3%A3o%20Paulo%20SP"
  },
  {
    nome: "Sodoma Lounge Bar",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Ponto de encontro e referência de sociabilidade e pegação para o público gay adulto em São Paulo.",
    endereco: "São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/Sodoma+Lounge+Bar+S%C3%A3o+Paulo"
  },
  {
    nome: "Matahari Boutique Íntima",
    categoria: "CRUISING",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Estabelecimento de massagem e boutique íntima no endereço informado (Bela Vista); consulte atendimento prévio.",
    endereco: "Rua Conde de São Joaquim, 210 - Bela Vista, São Paulo - SP, CEP 01320-010",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.locaisdobrasil.com.br/encontre/massagem/sao-paulo-sp/matahari-boutique-intima/66c7a781f99178ff57474192"],
    grupos: [],
    google: "https://www.google.com/maps/search/?api=1&query=Matahari%20Boutique%20%C3%8Dntima%20Rua%20Conde%20de%20S%C3%A3o%20Joaquim%20210%20S%C3%A3o%20Paulo"
  },

  // 3. HOT PARTY
  {
    nome: "Let's SSC",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Festa fetichista itinerante LGBTQIAPN+ para maiores de 18 anos, com práticas BDSM, swing, exibicionismo, voyeurismo e experiências consensuais; realiza edições periódicas em diferentes locais.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "https://www.letssscbr.com/",
    email: "letssscbr@gmail.com",
    twitter: "https://x.com/letssscbr",
    instagram: "https://www.instagram.com/letssscbr",
    facebook: "",
    links: [
      "https://shotgun.live/pt-br/venues/letssscbr",
      "https://fetlife.com/LetsSSCbr",
      "https://t.me/letssscbroficial"
    ],
    grupos: ["https://whatsapp.com/channel/0029Vaou6Cw7Noa8x4KloT1T"],
    google: "https://www.google.com/maps/search/?api=1&query=Let%27s%20SSC%20S%C3%A3o%20Paulo"
  },
  {
    nome: "Muchachos Party",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Festa itinerante gay masculina para maiores de 18 anos, criada no Rio de Janeiro, com ambiente provocante, pegação intensa e edições especiais em São Paulo.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "https://shotgun.live/pt-br/venues/muchachosparty",
    email: "",
    twitter: "https://x.com/muchachosparty",
    instagram: "https://www.instagram.com/muchachosparty",
    facebook: "",
    links: ["https://linktr.ee/muchachosparty"],
    grupos: ["https://chat.whatsapp.com/CJmbCD70WbRFgsbB9UC11k"],
    google: "https://www.google.com/maps/search/?api=1&query=Muchachos%20Party%20S%C3%A3o%20Paulo"
  },
  {
    nome: "Projeto Luxúria",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Festa de sexo itinerante voltada ao público masculino/gay; local secreto revelado próximo a cada edição com dress code fetichista.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "+55 11 93497-1755",
    site: "https://bit.ly/m/projetoluxuria",
    email: "",
    twitter: "https://x.com/_projetoluxuria",
    instagram: "https://instagram.com/projetoluxuriaoficial",
    facebook: "",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/Projeto+Luxuria+S%C3%A3o+Paulo"
  },
  {
    nome: "Festa Pink",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Festa e evento voltado ao público gay/LGBTQIA+ em São Paulo com pista, performances e muita diversão.",
    endereco: "Rua Júlio Conceição, 92 - Bom Retiro, São Paulo - SP",
    telefone: "",
    whatsapp: "+55 11 96602-3781",
    site: "https://andadireito.com.br/pink/",
    email: "",
    twitter: "https://x.com/pinkandadireito",
    instagram: "https://www.instagram.com/pinkandadireito",
    facebook: "",
    links: ["https://www.tiktok.com/@pinkandadireito"],
    grupos: [],
    google: "https://www.google.com/maps/search/Festa+Pink+S%C3%A3o+Paulo"
  },
  {
    nome: "FCK Party",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Festa de sexo explícito, liberdade corporal e música eletrônica voltada à comunidade gay.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "+55 11 97622-6421",
    site: "https://fckparty.com.br/",
    email: "",
    twitter: "http://x.com/fckpartybr",
    instagram: "http://instagram.com/welcometofck",
    facebook: "",
    links: ["https://shotgun.live/events/fck41", "https://shotgun.live/events/fck40"],
    grupos: [],
    google: "https://www.google.com/maps/search/FCK+Party+S%C3%A3o+Paulo"
  },
  {
    nome: "Circus Roleplay",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Noites temáticas de encenação, fetiches e fantasias adultas com infraestrutura completa.",
    endereco: "Alameda dos Pamaris, 42 - Moema, São Paulo - SP, 04086-020",
    telefone: "",
    whatsapp: "+55 11 97846-9790",
    site: "https://www.spicyclub.com.br",
    email: "contato@spicyclub.com.br",
    twitter: "https://x.com/spicyclub_ofc",
    instagram: "https://www.instagram.com/instaspicyoficial",
    facebook: "https://www.facebook.com/spicycluboficial",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/Circus+Roleplay+S%C3%A3o+Paulo"
  },
  {
    nome: "Bigger Party",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "A maior festa voltada à cena Bear/Chubby/Daddies e admiradores do Brasil, com DJs de renome e edições grandiosas.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "https://biggerparty.com.br/",
    email: "djgustavovianna@live.com",
    twitter: "https://www.twitter.com/biggerparty/",
    instagram: "https://www.instagram.com/biggerparty",
    facebook: "https://www.facebook.com/biggerparty/",
    links: ["http://sympla.com.br/biggerparty", "https://www.instagram.com/gustavovianna"],
    grupos: [],
    google: "https://www.google.com/maps/search/Bigger+Party+S%C3%A3o+Paulo"
  },
  {
    nome: "Pop Porn",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Festa alternativa de arte, pornografia, fetiche e música que marcou gerações na noite de São Paulo.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "https://ihateflash.net/tags/pop-porn",
    email: "",
    twitter: "https://twitter.com/ihateflash",
    instagram: "https://instagram.com/ihateflash",
    facebook: "https://facebook.com/ih8flash",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/Pop+Porn+S%C3%A3o+Paulo"
  },
  {
    nome: "Ursound",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "A mais emblemática e duradoura festa da comunidade urso e admiradores de São Paulo, realizada tradicionalmente no Hotel Cambridge.",
    endereco: "Rua João Adolfo, 126 - Centro Histórico de São Paulo - SP, 01050-020",
    telefone: "",
    whatsapp: "",
    site: "https://ursound.com.br/",
    email: "",
    twitter: "https://x.com/ursound_club",
    instagram: "https://www.instagram.com/ursound_club",
    facebook: "https://www.facebook.com/ursound.club",
    links: [
      "https://www.sympla.com.br/evento/ursound-sabado-25-de-julho-de-2026-a-partir-das-23h-no-club-hotel-cambridge/3504325",
      "https://www.threads.net/@ursound_club",
      "https://www.tiktok.com/@ursoundclub"
    ],
    grupos: [],
    google: "https://www.google.com/maps/search/Ursound+S%C3%A3o+Paulo"
  },
  {
    nome: "Festa no Sigilo",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Encontros intimistas e privativos focados em homens discretos, casados, sigilosos e curiosos.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "+55 11 97605-6096",
    site: "",
    email: "",
    twitter: "https://x.com/afestanosigilo",
    instagram: "",
    facebook: "",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/Festa+no+Sigilo+S%C3%A3o+Paulo"
  },
  {
    nome: "Pegada da Leste",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Encontros masculinos e festas de pegação descontraída organizadas na Zona Leste de São Paulo.",
    endereco: "Rua Rio Imburana, 449 - Conj. Res. José Bonifácio, São Paulo - SP",
    telefone: "",
    whatsapp: "+55 11 99429-2579",
    site: "",
    email: "",
    twitter: "",
    instagram: "https://instagram.com/pegadaleste",
    facebook: "",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/Pegada+da+Leste+S%C3%A3o+Paulo"
  },
  {
    nome: "Daddy's Pool",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Exclusiva pool party em mansão no Morumbi voltada para coroas, daddies, maduros e seus admiradores.",
    endereco: "Rua Viriato Correia, 111 - Fazenda Morumbi, São Paulo - SP, 05656-040",
    telefone: "",
    whatsapp: "+55 19 99663-4917",
    site: "https://daddyspool.com.br",
    email: "daddyspoolsp@gmail.com",
    twitter: "https://x.com/daddyspoolsp",
    instagram: "",
    facebook: "https://facebook.com/daddyspoolsp",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/Daddy's+Pool+S%C3%A3o+Paulo"
  },
  {
    nome: "Brutus Party",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Festa masculina com temática machista, fardas, gear, corpos peludos e clima viril.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "https://linktr.ee/brutusparty",
    email: "",
    twitter: "https://x.com/brutus_party",
    instagram: "https://instagram.com/brutusparty",
    facebook: "",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/Brutus+Party+S%C3%A3o+Paulo"
  },
  {
    nome: "Calor de Homem",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Festas e encontros de pura vibração masculina, suor, corpos quentes e liberdade total.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "https://sandwiche.me/cdhpride",
    email: "",
    twitter: "",
    instagram: "https://instagram.com/cdhpride",
    facebook: "",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/Calor+de+Homem+S%C3%A3o+Paulo"
  },
  {
    nome: "Danado / Dando",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Festas sex-positive de música eletrônica e liberdade corporal sem julgamentos que revolucionaram a noite paulistana.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "https://x.com/festadando",
    instagram: "https://instagram.com/festadanado_",
    facebook: "",
    links: ["https://instagram.com/festadando"],
    grupos: [],
    google: "https://www.google.com/maps/search/Danado+S%C3%A3o+Paulo"
  },
  {
    nome: "SX0 BR",
    categoria: "HOT PARTY",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Encontros fetichistas e festas temáticas sex-positive com curadoria musical e espaço seguro para práticas.",
    endereco: "Endereço itinerante conforme a edição - São Paulo - SP",
    telefone: "",
    whatsapp: "",
    site: "https://shotgun.live/pt-br/venues/sxy",
    email: "festasxo@gmail.com",
    twitter: "https://x.com/_sxobr",
    instagram: "https://instagram.com/sxo.br",
    facebook: "",
    links: [],
    grupos: [],
    google: "https://www.google.com/maps/search/SX0+BR+S%C3%A3o+Paulo"
  },

  // 4. SAUNAS
  {
    nome: "Sauna Penha",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Maduros e coroas são maioria. Uma das mais tradicionais saunas da Zona Leste com ambiente acolhedor e seguro.",
    endereco: "Rua Guaiaúna, 308 - Penha de França, São Paulo - SP, 03631-000",
    telefone: "+55 11 2097-7845",
    whatsapp: "+55 11 2097-7845",
    site: "https://saunapenha.com.br/",
    email: "contato@saunapenha.com.br",
    twitter: "",
    instagram: "https://instagram.com/saunapenha",
    facebook: "https://www.facebook.com/sauna.penha.129",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/sauna-sao-paulo-penha"],
    grupos: [],
    google: "https://www.google.com/maps/search/Sauna+Penha+S%C3%A3o+Paulo"
  },
  {
    nome: "Sauna Xingu",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Relax com 5 salas de sauna, piscinas e cabines próximo à estação Belém do Metrô.",
    endereco: "Rua Doutor João Batista de Lacerda, 233 - Quarta Parada, São Paulo - SP, 03177-010",
    telefone: "+55 11 2605-1019",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "https://instagram.com/saunaxingu",
    facebook: "https://facebook.com/sauna.xingu",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/sauna-xingu"],
    grupos: [],
    google: "https://www.google.com/maps/search/Sauna+Xingu+S%C3%A3o+Paulo"
  },
  {
    nome: "Balneário Amazonas",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Público maduro em três andares com duchas pressurizadas, saunas secas e a vapor no Brás.",
    endereco: "Rua do Gasômetro, 641 - Brás, São Paulo - SP, 03004-000",
    telefone: "+55 11 3229-0047",
    whatsapp: "",
    site: "https://balnearioamazonas.com.br/",
    email: "balneario641@hotmail.com",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/balneario-amazonas"],
    grupos: [],
    google: "https://www.google.com/maps/search/Balne%C3%A1rio+Amazonas+S%C3%A3o+Paulo"
  },
  {
    nome: "Hotel Chilli (269 Chilli Pepper)",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Misto de sauna, cruising bar e hotel com piscinas, ofurôs, quartos e labirintos em 2.300 m² de área no histórico Largo do Arouche.",
    endereco: "Largo do Arouche, 610 - Vila Buarque, São Paulo - SP, 01219-010",
    telefone: "+55 11 3331-3336",
    whatsapp: "",
    site: "https://hotelchilli.com.br/",
    email: "info@hotelchilli.com",
    twitter: "https://twitter.com/hotelchilli",
    instagram: "https://www.instagram.com/hotelchillisp",
    facebook: "https://www.facebook.com/hotelchilli",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/269-chilli-pepper"],
    grupos: [],
    google: "https://www.google.com/maps/search/Hotel+Chilli+S%C3%A3o+Paulo"
  },
  {
    nome: "Wild Thermas Club",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Casa famosa pelas festas Clube dos Pauzudos, infraestrutura de alto padrão em Higienópolis com jacuzzis, duchas e cabines.",
    endereco: "Rua Doutor Veiga Filho, 802 - Higienópolis, São Paulo - SP, 01229-000",
    telefone: "+55 11 3666-4908",
    whatsapp: "",
    site: "https://www.wildthermasclub.com.br/pt-br/",
    email: "wild@wildthermasclub.com.br",
    twitter: "https://www.twitter.com/wildthermas",
    instagram: "https://www.instagram.com/esteticanasthermas/",
    facebook: "https://www.facebook.com/wildthermas",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/wild-thermas-club"],
    grupos: [],
    google: "https://www.google.com/maps/search/Wild+Thermas+Club+S%C3%A3o+Paulo"
  },
  {
    nome: "Sauna Ricardo Jafet",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Três andares com jacuzzi, cabines amplas e salas de TV e vídeo no Ipiranga, com ambiente acolhedor e discreto.",
    endereco: "Avenida Doutor Ricardo Jafet, 493 - Ipiranga, São Paulo - SP, 04260-020",
    telefone: "+55 11 3876-1616",
    whatsapp: "",
    site: "https://www.saunaricardojafet.com.br/",
    email: "",
    twitter: "https://twitter.com/sauna_493",
    instagram: "https://instagram.com/saunaricardojafet_",
    facebook: "https://www.facebook.com/SaunaRicardoJafet493/",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/sauna-ricardo-jafet"],
    grupos: [],
    google: "https://www.google.com/maps/search/Sauna+Ricardo+Jafet+S%C3%A3o+Paulo"
  },
  {
    nome: "Top Man Club (Sauna & Spa)",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Ambientes integrados, piscina indoor aquecida, hidromassagem, bar amplo e terraço relaxante na Consolação.",
    endereco: "Rua Marquês de Paranaguá, 363 - Consolação, São Paulo - SP, 01303-050",
    telefone: "+55 11 3294-0895",
    whatsapp: "+55 11 94759-5557",
    site: "https://topmanclub.com.br/",
    email: "contato@topmanclub.com.br",
    twitter: "https://x.com/topmanclub",
    instagram: "",
    facebook: "http://facebook.com/topmanclubsp",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/top-man-sauna-club-gay"],
    grupos: [],
    google: "https://www.google.com/maps/search/Top+Man+Club+Sauna+%26+Spa+S%C3%A3o+Paulo"
  },
  {
    nome: "Le Rouge 80",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Estrutura imponente com 1.100 metros quadrados, piscinas e quatro salas de sauna no nobre Jardim América.",
    endereco: "Rua Arruda Alvim, 175 - Jardim America, São Paulo - SP, 05410-020",
    telefone: "+55 11 3062-3043",
    whatsapp: "",
    site: "https://www.lerouge80.com.br/",
    email: "balnearioarcoverde@gmail.com",
    twitter: "",
    instagram: "https://instagram.com/saunalerouge80",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/thermas-le-rouge"],
    grupos: [],
    google: "https://www.google.com/maps/search/Le+Rouge+80+S%C3%A3o+Paulo"
  },
  {
    nome: "Python Club",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Sauna e clube adulto masculino que possuía saunas seca e a vapor, salão de jogos, bares, cabines e shows na Bela Vista (registro de encerramento em 2026).",
    endereco: "Avenida Brigadeiro Luís Antônio, 1288 - Bela Vista, São Paulo - SP, CEP 01318-001",
    status: "Encerrado",
    telefone: "",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/python-club"],
    grupos: [],
    google: "https://www.google.com/maps/search/?api=1&query=Python%20Club%20Avenida%20Brigadeiro%20Lu%C3%ADs%20Ant%C3%B4nio%201288%20S%C3%A3o%20Paulo"
  },
  {
    nome: "Champion Club",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Sauna masculina com saunas seca e a vapor, piscina, hidromassagem e cabines no Largo do Arouche (consulte status temporário).",
    endereco: "Largo do Arouche, 336 - República, São Paulo - SP, CEP 01219-010",
    status: "Temporariamente Fechado",
    telefone: "",
    whatsapp: "+55 11 91301-1563",
    site: "https://www.championclub.com.br/",
    email: "",
    twitter: "",
    instagram: "https://www.instagram.com/sauna.champion/",
    facebook: "https://www.facebook.com/championclubsauna",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/champion-club"],
    grupos: [],
    google: "https://www.google.com/maps/search/?api=1&query=Champion%20Club%20Largo%20do%20Arouche%20336%20S%C3%A3o%20Paulo"
  },
  {
    nome: "Thermas 484",
    categoria: "SAUNA",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Sauna masculina historicamente listada na Consolação; ponto tradicional da região central.",
    endereco: "Rua Jaguaribe, 484 - Consolação, São Paulo - SP, CEP 01224-000",
    telefone: "+55 11 3666-5395",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "",
    instagram: "https://www.instagram.com/thermas484/",
    facebook: "",
    links: ["https://www.apontador.com.br/local/sp/sao_paulo/viagem_e_turismo/C402971351630E6309/thermas_484.html"],
    grupos: [],
    google: "https://www.google.com/maps/search/?api=1&query=Thermas%20484%20Rua%20Jaguaribe%20484%20S%C3%A3o%20Paulo"
  },

  // 5. SEX CLUB
  {
    nome: "RG Bar Club",
    categoria: "SEX CLUB",
    isDestaqueMaximo: true,
    cidade: "São Paulo",
    uf: "SP",
    descricao: "O mais emblemático e autêntico sex club fetichista de São Paulo, onde a regra é ficar totalmente nu. Sede de 4 pavimentos na Vila Mariana desde 1999 com darkrooms, labirinto, cabines, cruzes BDSM, slings e a internacionalmente famosa noite Fist Club aos sábados.",
    endereco: "Rua Rio Grande, 33 - Vila Mariana, São Paulo - SP, 04018-000",
    telefone: "+55 11 92659-6659",
    whatsapp: "+55 11 92659-6659",
    site: "https://rgbarclub.com/",
    email: "rgbarclubx@gmail.com",
    twitter: "https://x.com/rgbarclub",
    instagram: "",
    facebook: "https://www.facebook.com/rgbarclubx",
    links: [
      "https://rgbarclub.com/agenda",
      "https://rgbarclub.com/regras",
      "https://www.guiagaysaopaulo.com.br/roteiro/sex-clubs/rg-bar-club"
    ],
    grupos: [
      "https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5",
      "https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha",
      "https://chat.whatsapp.com/K6kBY8RX0QW9WT1Nl6H904",
      "https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1",
      "https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ",
      "https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6"
    ],
    google: "https://www.google.com/maps/search/RG+Bar+%26+Club+S%C3%A3o+Paulo"
  },
  {
    nome: "JN Sex Shop & Cabines",
    categoria: "SEX CLUB",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Sex shop com dark room e nove cabines privativas e coletivas para encontros na Lapa.",
    endereco: "Rua Nossa Sra. da Lapa, 153 - Lapa, São Paulo - SP, 05072-000",
    telefone: "+55 11 3837-9123",
    whatsapp: "",
    site: "",
    email: "",
    twitter: "https://x.com/CabinesJn",
    instagram: "https://instagram.com/jnsexshop",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/jn-sex-shop"],
    grupos: [],
    google: "https://www.google.com/maps/search/JN+Sex+Shop+S%C3%A3o+Paulo"
  },
  {
    nome: "Espaço Lagoa",
    categoria: "SEX CLUB",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Boys, strippers, bingo, videokê e múltiplos ambientes de convivência e diversão na Consolação.",
    endereco: "Rua Pedro Taques, 130 - Consolação, São Paulo - SP, 01415-010",
    telefone: "+55 11 5573-9689",
    whatsapp: "+55 11 91531-8234",
    site: "https://espacolagoasauna.com.br/",
    email: "lagoa@espacolagoasauna.com.br",
    twitter: "https://x.com/Espacolagoa",
    instagram: "https://www.instagram.com/espacolagoa_sauna/",
    facebook: "https://www.facebook.com/profile.php?id=61572672196421",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/thermas-lagoa"],
    grupos: [],
    google: "https://www.google.com/maps/search/Espa%C3%A7o+Lagoa+S%C3%A3o+Paulo"
  },
  {
    nome: "Club Cherry 237",
    categoria: "SEX CLUB",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Cabines privativas e glory holes em área movimentada no Parque Brasil / Grajaú.",
    endereco: "Rua Giovanni Bononcini, 237 - Parque Brasil, São Paulo - SP, 04843-020",
    telefone: "",
    whatsapp: "+55 11 94608-7329",
    site: "",
    email: "",
    twitter: "https://x.com/clubcherry237",
    instagram: "https://instagram.com/_clubcherry237",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/cinemas-videos/club-cherry"],
    grupos: [],
    google: "https://www.google.com/maps/search/Club+Cherry+237+S%C3%A3o+Paulo"
  },
  {
    nome: "Clube 555",
    categoria: "SEX CLUB",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Strippers, boys e performances de dublagem são as atrações principais no Pacaembu.",
    endereco: "Rua Traipu, 555 - Pacaembu, São Paulo - SP, 01235-000",
    telefone: "",
    whatsapp: "+55 11 94713-1616",
    site: "https://clube555.com.br/",
    email: "",
    twitter: "",
    instagram: "https://instagram.com/clube.555oficial",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/saunas-sex-clubs/clube-555"],
    grupos: [],
    google: "https://www.google.com/maps/search/Clube+555+S%C3%A3o+Paulo"
  },
  {
    nome: "Upgrade Club",
    categoria: "SEX CLUB",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Famoso sex club com slings, labirinto, bar temático e festas voltadas à pegação livre na Vila Buarque.",
    endereco: "Rua Santa Isabel, 198 - Vila Buarque, São Paulo - SP, 01221-010",
    telefone: "",
    whatsapp: "+55 11 98443-3710",
    site: "https://upgradesexclub.com.br/up/",
    email: "",
    twitter: "https://x.com/upgradesxclub",
    instagram: "https://www.instagram.com/upgradeclub.oficial",
    facebook: "",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/sex-clubs/upgrade-club"],
    grupos: [],
    google: "https://www.google.com/maps/search/Upgrade+Club+S%C3%A3o+Paulo"
  },
  {
    nome: "The Rhinos Club",
    categoria: "SEX CLUB",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Cruising bar com dose de sofisticação e discrição, a 3 quadras da Estação Paulista do metrô.",
    endereco: "Rua Fernando De Albuquerque, 255 - Consolação, São Paulo - SP, 01309-030",
    telefone: "",
    whatsapp: "+55 11 99247-3035",
    site: "https://www.therhinosclub.com.br/",
    email: "",
    twitter: "https://x.com/therhinosclubsp",
    instagram: "",
    facebook: "https://facebook.com/therhinosclubsp.x",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/sex-clubs/the-rhinos-club"],
    grupos: [],
    google: "https://www.google.com/maps/search/The+Rhinos+Club+Cruising+Bar+S%C3%A3o+Paulo"
  },
  {
    nome: "Hot House SP",
    categoria: "SEX CLUB",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Sex club e casa de entretenimento adulto masculino com bar, áreas reservadas, shows e programação temática na Consolação.",
    endereco: "Rua Nestor Pestana, 27 - Consolação, São Paulo - SP, CEP 01303-010",
    telefone: "",
    whatsapp: "+55 11 95749-6238",
    site: "https://hothousesp.com.br/",
    email: "",
    twitter: "https://x.com/HothouseSP",
    instagram: "",
    facebook: "https://www.facebook.com/p/HotHousesp-61559447415854",
    links: ["https://hothousesp.com.br/programacao"],
    grupos: [
      "https://chat.whatsapp.com/BPRZvWDjZeHD550ysgNKG1",
      "https://chat.whatsapp.com/D4HZuy1TVF57zdRD4dNi8I"
    ],
    google: "https://www.google.com/maps/search/?api=1&query=Hot%20House%20SP%20Rua%20Nestor%20Pestana%2027%20S%C3%A3o%20Paulo"
  },
  {
    nome: "Marrakesh Club",
    categoria: "SEX CLUB",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Casa liberal para maiores de 18 anos com área social, pista de dança, bar, cabines, dark room e ambientes coletivos em Indianópolis/Moema.",
    endereco: "Alameda dos Arapanés, 1237 - Indianópolis, São Paulo - SP, CEP 04524-000",
    telefone: "+55 11 5531-0100",
    whatsapp: "+55 11 99165-6811",
    site: "https://marrakesh.com.br/",
    email: "marrakeshclubspbr@gmail.com",
    twitter: "",
    instagram: "https://www.instagram.com/marraclub/",
    facebook: "https://www.facebook.com/Marrakeshsp/",
    links: ["https://marrakesh.com.br/programacao/"],
    grupos: [],
    google: "https://www.google.com/maps/search/?api=1&query=Marrakesh%20Club%20Alameda%20dos%20Arapan%C3%A9s%201237%20S%C3%A3o%20Paulo"
  },
  {
    nome: "The Mans Club",
    categoria: "SEX CLUB",
    cidade: "São Paulo",
    uf: "SP",
    descricao: "Sex club exclusivamente masculino que possuía bar, armários e ambientes de cruising em Santana (encerrado em 2026).",
    endereco: "Rua Ezequiel Freire, 556 - Santana, São Paulo - SP, CEP 02034-002",
    status: "Encerrado",
    telefone: "+55 11 99404-1880",
    whatsapp: "+55 11 99404-1880",
    site: "",
    email: "themansclubsp@gmail.com",
    twitter: "https://x.com/themansclubsp",
    instagram: "",
    facebook: "https://www.facebook.com/themansclubsp",
    links: ["https://www.guiagaysaopaulo.com.br/roteiro/sex-clubs/the-mans-club"],
    grupos: [],
    google: "https://www.google.com/maps/search/?api=1&query=The%20Man%27s%20Club%20Rua%20Ezequiel%20Freire%20556%20S%C3%A3o%20Paulo"
  }
];

function sanitizePhone(phone) {
  return phone.replace(/[^\d+]/g, '');
}

function getCardSlug(nome) {
  return nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-");
}

function renderActionButtons(local) {
  const buttons = [];
  const btnBase = "w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white border border-white/10 flex items-center justify-center transition-all shadow-sm";

  // WhatsApp de Contato do Local
  if (local.whatsapp) {
    const cleanWpp = sanitizePhone(local.whatsapp).replace('+', '');
    buttons.push(`
      <a href="https://wa.me/${cleanWpp}" target="_blank" rel="noopener noreferrer" class="${btnBase}" title="WhatsApp do Local (${local.whatsapp})">
        <span class="text-sm">💬</span>
      </a>
    `);
  }

  // Telefone Fixo / Ligação
  if (local.telefone && local.telefone !== local.whatsapp) {
    const cleanTel = sanitizePhone(local.telefone);
    buttons.push(`
      <a href="tel:${cleanTel}" class="${btnBase}" title="Telefone: ${local.telefone}">
        <span class="text-sm">📞</span>
      </a>
    `);
  }

  // Instagram
  if (local.instagram) {
    buttons.push(`
      <a href="${local.instagram}" target="_blank" rel="noopener noreferrer" class="${btnBase}" title="Instagram">
        <span class="text-sm">📸</span>
      </a>
    `);
  }

  // Facebook
  if (local.facebook) {
    buttons.push(`
      <a href="${local.facebook}" target="_blank" rel="noopener noreferrer" class="${btnBase}" title="Facebook">
        <span class="text-sm font-bold font-sans">f</span>
      </a>
    `);
  }

  // Twitter / X
  if (local.twitter) {
    buttons.push(`
      <a href="${local.twitter}" target="_blank" rel="noopener noreferrer" class="${btnBase}" title="X / Twitter">
        <span class="text-xs font-bold font-sans">𝕏</span>
      </a>
    `);
  }

  // Site Oficial
  if (local.site) {
    buttons.push(`
      <a href="${local.site}" target="_blank" rel="noopener noreferrer" class="${btnBase}" title="Site Oficial">
        <span class="text-sm">🌐</span>
      </a>
    `);
  }

  // E-mail
  if (local.email) {
    buttons.push(`
      <a href="mailto:${local.email}" class="${btnBase}" title="E-mail: ${local.email}">
        <span class="text-sm">✉️</span>
      </a>
    `);
  }

  // Google Maps
  if (local.google) {
    buttons.push(`
      <a href="${local.google}" target="_blank" rel="noopener noreferrer" class="${btnBase}" title="Ver no Google Maps">
        <span class="text-sm">📍</span>
      </a>
    `);
  }

  // Grupos de WhatsApp do Local
  if (local.grupos && local.grupos.length > 0) {
    local.grupos.forEach((grupoUrl, idx) => {
      buttons.push(`
        <a href="${grupoUrl}" target="_blank" rel="noopener noreferrer" class="${btnBase}" title="Grupo do Local ${local.grupos.length > 1 ? `#${idx + 1}` : ''}">
          <span class="text-sm">👥</span>
        </a>
      `);
    });
  }

  // Links extras (Guia Gay SP, Shotgun, Sympla, etc.)
  if (local.links && local.links.length > 0) {
    local.links.forEach((linkUrl) => {
      let label = "Mais Informações";
      if (linkUrl.includes('shotgun.live')) label = "Ingressos (Shotgun)";
      else if (linkUrl.includes('sympla.com.br')) label = "Ingressos (Sympla)";
      else if (linkUrl.includes('fetlife.com')) label = "Perfil FetLife";
      else if (linkUrl.includes('guiagaysaopaulo.com.br')) label = "Ficha no Guia Gay SP";

      buttons.push(`
        <a href="${linkUrl}" target="_blank" rel="noopener noreferrer" class="${btnBase}" title="${label}">
          <span class="text-sm">🔗</span>
        </a>
      `);
    });
  }

  return buttons.join('');
}

function renderCard(local) {
  const isRG = local.isDestaqueMaximo;
  const cardSlug = getCardSlug(local.nome);
  const shareText = `Olha o que eu vi no site do RG: ${local.nome} (${local.categoria}) - ${local.endereco || 'São Paulo - SP'} | Acesse: https://rgbarclub.com/guias/guiaatualizadodeclubesgaysdesaopaulo#${cardSlug}`;
  const shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;

  if (isRG) {
    return `
      <!-- CARD DESTAQUE MÁXIMO: RG BAR CLUB -->
      <div id="${cardSlug}" class="relative my-8 p-6 md:p-8 rounded-2xl bg-gradient-to-br from-black via-[#161616] to-[#0d0d0d] border-2 border-[#ff4d00] shadow-[0_0_35px_rgba(255,77,0,0.3)]">
        <div class="absolute -top-3.5 left-6 bg-[#ff4d00] text-black font-oswald uppercase font-black text-xs px-3.5 py-1 rounded-full shadow-lg flex items-center gap-1.5 tracking-wider">
          <span>⭐⭐⭐⭐⭐</span>
          <span>O SEXY CLUB NÚMERO 1</span>
        </div>

        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mt-2 mb-4 border-b border-white/10 pb-4">
          <div>
            <h3 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white flex items-center gap-2">
              <span class="text-[#ff4d00]">🔞</span> ${local.nome}
            </h3>
            <span class="text-xs font-oswald uppercase tracking-widest text-gray-400">
              ${local.categoria} • ${local.cidade}/${local.uf} • TRADIÇÃO DESDE 1999
            </span>
          </div>
          <span class="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-oswald uppercase font-bold px-3 py-1 rounded-full self-start md:self-auto">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Aberto • Totalmente Nu
          </span>
        </div>

        <p class="font-barlow text-gray-200 text-base md:text-lg leading-relaxed mb-4">
          ${local.descricao}
        </p>

        <!-- ENDEREÇO DESTACADO -->
        <div class="p-4 rounded-xl bg-gradient-to-r from-[#20150d] via-[#161616] to-[#0d0d0d] border-l-4 border-l-[#ff4d00] border-t border-r border-b border-[#ff4d00]/30 mb-5 flex items-start gap-3 shadow-md">
          <span class="text-[#ff4d00] text-xl leading-none mt-0.5">📍</span>
          <div>
            <span class="text-[11px] font-oswald uppercase tracking-wider text-[#ff4d00] font-black block mb-0.5">Endereço em Destaque</span>
            <strong class="text-white text-sm md:text-base font-barlow">${local.endereco}</strong>
            <div class="text-xs text-gray-400 mt-1">A apenas 400m do Metrô Ana Rosa (Linhas Azul e Verde) • Vila Mariana • Entrada discreta e segurança monitorada</div>
          </div>
        </div>

        <div class="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-oswald uppercase tracking-wider text-gray-400 font-bold mr-1">Canais Oficiais:</span>
            ${renderActionButtons(local)}
          </div>
          <a href="${shareUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-emerald-950/40 text-gray-300 hover:text-emerald-400 border border-white/10 hover:border-emerald-500/40 font-oswald uppercase text-xs font-bold transition-all ml-auto shadow-sm" title="Encaminhar para o WhatsApp">
            <span>📲</span>
            <span>Compartilhar</span>
          </a>
        </div>
      </div>
    `;
  }

  // Card Padrão Otimizado em 2 colunas
  const isEncerrado = local.status === 'Encerrado';
  const isTemp = local.status === 'Temporariamente Fechado';

  return `
    <div id="${cardSlug}" class="p-5 md:p-6 rounded-xl bg-[#0f0f0f] border border-white/10 hover:border-[#ff4d00]/50 transition-colors flex flex-col justify-between">
      <div>
        <div class="flex items-start justify-between gap-2 mb-2">
          <h4 class="font-oswald font-bold uppercase tracking-wider text-lg md:text-xl text-white">
            ${local.nome}
          </h4>
          ${isEncerrado ? `
            <span class="text-[10px] font-oswald uppercase font-bold tracking-widest bg-red-950/70 border border-red-600/50 text-red-400 px-2 py-0.5 rounded">
              Encerrado
            </span>
          ` : isTemp ? `
            <span class="text-[10px] font-oswald uppercase font-bold tracking-widest bg-yellow-950/70 border border-yellow-600/50 text-yellow-400 px-2 py-0.5 rounded">
              Temporário
            </span>
          ` : `
            <span class="text-[10px] font-oswald uppercase font-bold tracking-widest bg-white/10 text-gray-300 px-2 py-0.5 rounded">
              ${local.categoria}
            </span>
          `}
        </div>

        <p class="font-barlow text-gray-300 text-sm leading-relaxed mb-3">
          ${local.descricao}
        </p>

        <!-- ENDEREÇO DESTACADO -->
        ${local.endereco ? `
          <div class="p-3 rounded-xl bg-gradient-to-r from-[#181818] via-[#141414] to-[#101010] border-l-4 border-l-[#ff4d00] border-t border-r border-b border-white/10 my-3 shadow-sm">
            <div class="flex items-start gap-2.5">
              <span class="text-[#ff4d00] text-base leading-none mt-0.5">📍</span>
              <div class="min-w-0">
                <span class="text-[10px] font-oswald uppercase tracking-wider text-[#ff4d00] font-bold block mb-0.5">Endereço</span>
                <span class="text-xs md:text-sm font-barlow text-white font-medium leading-relaxed block">${local.endereco}</span>
              </div>
            </div>
          </div>
        ` : ''}
      </div>

      <div class="pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap gap-1.5">
          ${renderActionButtons(local)}
        </div>
        <a href="${shareUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-emerald-950/40 text-gray-300 hover:text-emerald-400 border border-white/10 hover:border-emerald-500/40 font-oswald uppercase text-xs font-bold transition-all ml-auto shadow-sm" title="Encaminhar para o WhatsApp">
          <span>📲</span>
          <span>Compartilhar</span>
        </a>
      </div>
    </div>
  `;
}

function buildHtml() {
  const sexClubs = locais.filter(l => l.categoria === 'SEX CLUB');
  const saunas = locais.filter(l => l.categoria === 'SAUNA');
  const cruising = locais.filter(l => l.categoria === 'CRUISING');
  const cineSex = locais.filter(l => l.categoria === 'CINE SEX');
  const hotParties = locais.filter(l => l.categoria === 'HOT PARTY');

  const rgBarClub = sexClubs.find(l => l.isDestaqueMaximo);
  const otherSexClubs = sexClubs.filter(l => !l.isDestaqueMaximo);

  const html = `
    <div class="space-y-8 text-gray-200">
      <!-- INTRODUÇÃO -->
      <p class="text-gray-200 leading-relaxed text-base md:text-lg font-barlow">
        São Paulo é indiscutivelmente a grande capital cultural, noturna e fetichista da América Latina. Para a comunidade gay e masculina adulta, a metrópole oferece a rede de entretenimento mais rica e diversificada do país: desde sex clubs com infraestrutura de darkroom de nível internacional, saunas com jacuzzis e áreas relax, bares de cruising 24 horas, cinemas adultos históricos até as festas fetichistas itinerantes mais concorridas.
      </p>

      <p class="text-gray-200 leading-relaxed text-base md:text-lg font-barlow">
        Com o objetivo de criar uma fonte de consulta definitiva, confiável e sempre atualizada para frequentadores, turistas e moradores, compilamos abaixo o <strong>catálogo completo de mais de 50 locais e selos ativos em São Paulo</strong>, com endereços precisos, telefones, redes sociais, grupos e links diretos para cada experiência.
      </p>

      <!-- MENU DE NAVEGAÇÃO RÁPIDA POR CATEGORIA -->
      <div class="p-4 md:p-6 rounded-2xl bg-[#121212] border border-white/10 my-6">
        <span class="text-xs font-oswald uppercase tracking-widest text-[#ff4d00] font-bold block mb-3">
          🧭 Navegação Rápida por Categoria
        </span>
        <div class="flex flex-wrap gap-2 text-xs md:text-sm font-oswald uppercase font-bold">
          <a href="#cat-sex-clubs" class="bg-black/80 hover:bg-[#ff4d00] hover:text-black border border-white/10 px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5">
            <span>🔞</span> Sex Clubs & Casas de Fetiche (${sexClubs.length})
          </a>
          <a href="#cat-saunas" class="bg-black/80 hover:bg-[#ff4d00] hover:text-black border border-white/10 px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5">
            <span>🧖</span> Saunas & Thermas (${saunas.length})
          </a>
          <a href="#cat-cruising" class="bg-black/80 hover:bg-[#ff4d00] hover:text-black border border-white/10 px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5">
            <span>🍸</span> Bares de Cruising (${cruising.length})
          </a>
          <a href="#cat-cine-sex" class="bg-black/80 hover:bg-[#ff4d00] hover:text-black border border-white/10 px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5">
            <span>🎬</span> Cine Sex & Cabines (${cineSex.length})
          </a>
          <a href="#cat-hot-parties" class="bg-black/80 hover:bg-[#ff4d00] hover:text-black border border-white/10 px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5">
            <span>🔥</span> Hot Parties & Festas (${hotParties.length})
          </a>
        </div>
      </div>

      <!-- SEÇÃO 1: SEX CLUBS -->
      <div id="cat-sex-clubs" class="pt-6">
        <div class="flex items-center gap-3 mb-3 border-b border-[#ff4d00]/30 pb-3">
          <span class="text-3xl">🔞</span>
          <div>
            <h3 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white">
              Sex Clubs & Casas de Fetiche Masculino
            </h3>
            <span class="text-xs font-oswald text-gray-400 uppercase tracking-widest">
              Espaços permanentes dedicados a fetiches, práticas explícitas, nudez total e darkrooms
            </span>
          </div>
        </div>

        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-6">
          Os sex clubs representam a vanguarda da liberdade na cidade. Ao contrário de bares convencionais, contam com arquitetura pensada exclusivamente para fetiches: iluminação vermelha baixa, labirintos, cabines individuais e coletivas, slings industriais, cruzes de Santo André, glória holes e vestiários com armários privativos.
        </p>

        <!-- CARD HERO / DESTAQUE MÁXIMO: RG BAR CLUB -->
        ${rgBarClub ? renderCard(rgBarClub) : ''}

        <!-- DEMAIS SEX CLUBS EM 2 BOXES POR LINHA -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          ${otherSexClubs.map(renderCard).join('')}
        </div>
      </div>

      <!-- SEÇÃO 2: SAUNAS GAYS & THERMAS -->
      <div id="cat-saunas" class="pt-10">
        <div class="flex items-center gap-3 mb-3 border-b border-[#ff4d00]/30 pb-3">
          <span class="text-3xl">🧖</span>
          <div>
            <h3 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white">
              Saunas Gays & Balneários
            </h3>
            <span class="text-xs font-oswald text-gray-400 uppercase tracking-widest">
              Ambientes de relaxamento, vapores quentes, hidromassagem, piscinas e pegação
            </span>
          </div>
        </div>

        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-6">
          As saunas de São Paulo atendem desde quem procura momentos tranquilos de autocuidado e banhos termais até os frequentadores que buscam pegação intensa nas cabines e labirintos escuros. A variedade abrange desde espaços clássicos frequentados pelo público maduro até complexos luxuosos com piscinas e bares temáticos.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${saunas.map(renderCard).join('')}
        </div>
      </div>

      <!-- SEÇÃO 3: CRUISING BARES -->
      <div id="cat-cruising" class="pt-10">
        <div class="flex items-center gap-3 mb-3 border-b border-[#ff4d00]/30 pb-3">
          <span class="text-3xl">🍸</span>
          <div>
            <h3 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white">
              Bares de Cruising & Darkrooms
            </h3>
            <span class="text-xs font-oswald text-gray-400 uppercase tracking-widest">
              Bares adultos com bebidas, socialização e áreas escuras para encontros imediatos
            </span>
          </div>
        </div>

        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-6">
          Para quem prefere tomar um drinque ou uma cerveja gelada antes de partir para a ação, os bares de cruising combinam balcão de coquetelaria, karaokê ou música com darkrooms, glory holes e áreas labirínticas. Muito populares nas regiões da Consolação, República e Santana.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${cruising.map(renderCard).join('')}
        </div>
      </div>

      <!-- SEÇÃO 4: CINE SEX & CABINES -->
      <div id="cat-cine-sex" class="pt-10">
        <div class="flex items-center gap-3 mb-3 border-b border-[#ff4d00]/30 pb-3">
          <span class="text-3xl">🎬</span>
          <div>
            <h3 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white">
              Cinemas Adultos & Espaços de Cabines (Cine Sex)
            </h3>
            <span class="text-xs font-oswald text-gray-400 uppercase tracking-widest">
              Salas de projeção de filmes adultos e cabines privativas no Centro de São Paulo
            </span>
          </div>
        </div>

        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-6">
          Com forte tradição histórica concentrada especialmente nos arredores das Avenidas Ipiranga e São João, os cinemas adultos oferecem salas de projeção contínua e setores de cabines reservadas, atraindo homens de todas as idades durante a tarde e à noite.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${cineSex.map(renderCard).join('')}
        </div>
      </div>

      <!-- SEÇÃO 5: HOT PARTIES ITINERANTES -->
      <div id="cat-hot-parties" class="pt-10">
        <div class="flex items-center gap-3 mb-3 border-b border-[#ff4d00]/30 pb-3">
          <span class="text-3xl">🔥</span>
          <div>
            <h3 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white">
              Hot Parties & Festas Fetichistas Itinerantes
            </h3>
            <span class="text-xs font-oswald text-gray-400 uppercase tracking-widest">
              Eventos com datas marcadas, música de vanguarda, dress codes específicos e sexo consentido
            </span>
          </div>
        </div>

        <p class="text-gray-300 font-barlow text-sm md:text-base leading-relaxed mb-6">
          As festas itinerantes trazem para São Paulo formatos inovadores inspirados nos melhores clubes de Berlim, Londres e Nova York. Costumam ter curadoria de ingressos via Shotgun ou Sympla, locais mantidos em sigilo até a semana do evento e propostas que vão desde pool parties exclusivas para daddies até maratonas sex-positive de música eletrônica.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${hotParties.map(renderCard).join('')}
        </div>
      </div>

      <!-- CARD DE DICAS & CONVIVÊNCIA -->
      <div class="p-6 md:p-8 rounded-2xl bg-[#141414] border border-white/10 my-8">
        <div class="flex items-center gap-3 mb-4">
          <span class="text-2xl">💡</span>
          <h4 class="font-oswald font-bold uppercase tracking-wider text-xl text-white">
            Recomendações Importantes para Visitar os Locais
          </h4>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm md:text-base font-barlow text-gray-300">
          <div class="flex items-start gap-2">
            <span class="text-[#ff4d00] font-bold">1.</span>
            <span><strong>Documentação:</strong> Todos os estabelecimentos e festas exigem documento original com foto comprovando idade mínima de 18 anos.</span>
          </div>
          <div class="flex items-start gap-2">
            <span class="text-[#ff4d00] font-bold">2.</span>
            <span><strong>Sigilo & Celulares:</strong> Câmeras e fotos são rigorosamente proibidas no interior dos clubes e saunas, garantindo a privacidade de todos.</span>
          </div>
          <div class="flex items-start gap-2">
            <span class="text-[#ff4d00] font-bold">3.</span>
            <span><strong>Consentimento:</strong> O "não" é absoluto e inegociável em qualquer circunstância. Respeito mútuo é o pilar da cultura fetichista.</span>
          </div>
          <div class="flex items-start gap-2">
            <span class="text-[#ff4d00] font-bold">4.</span>
            <span><strong>Consulte Horários:</strong> Antes de se deslocar, clique no botão de WhatsApp ou Instagram do local para checar a programação e o dress code do dia.</span>
          </div>
        </div>
      </div>

      <!-- BOTÃO FINAL DE AÇÃO (CTA) REFINADO -->
      <div class="mt-10 mb-8 p-6 md:p-8 rounded-2xl bg-gradient-to-r from-black via-[#161616] to-black border border-[#ff4d00]/30 text-center flex flex-col items-center">
        <h3 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white mb-2">
          Quer Viver a Experiência Fetichista Mais Autêntica de SP?
        </h3>
        <p class="text-gray-300 font-barlow text-sm md:text-base max-w-xl mb-6">
          O <strong>RG Bar Club</strong> está de portas abertas de quarta a domingo na Vila Mariana. Conheça nossa programação temática e venha de mente aberta.
        </p>

        <!-- Botão com fundo laranja e texto preto em repouso; hover fundo preto e texto laranja -->
        <a href="https://rgbarclub.com/agenda" class="inline-flex items-center justify-center gap-2 bg-[#ff4d00] hover:bg-black text-black hover:text-[#ff4d00] border-2 border-[#ff4d00] font-oswald uppercase font-black text-sm md:text-base py-3 px-8 rounded-xl transition-all shadow-lg active:scale-95 group">
          <span>Ver Programação & Eventos da Semana</span>
          <span class="transition-transform group-hover:translate-x-1">→</span>
        </a>
      </div>

      <!-- RODAPÉ INSTITUCIONAL ATUALIZADO -->
      <div class="border-t border-white/10 pt-8 mt-12 text-sm text-gray-400 font-barlow">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p class="font-oswald font-bold uppercase text-white tracking-wider text-base mb-2">
              RG Bar Club • Tradição, Liberdade & Discrição
            </p>
            <p class="text-gray-400 text-sm">
              Rua Rio Grande, 33 — Vila Mariana, São Paulo - SP (a 400m do Metrô Ana Rosa).
            </p>
            <p class="text-gray-400 text-sm mt-1">
              <strong>Horários Oficiais:</strong> Quarta a Sexta: 18h às 23h • Sábado: 18h às 02h • Domingo: 18h às 23h.
            </p>
          </div>
          <div class="space-y-1.5 md:text-right">
            <p>
              <strong>WhatsApp:</strong> <a href="https://wa.me/5511926596659" target="_blank" rel="noopener noreferrer" class="text-[#ff4d00] hover:underline font-bold">(11) 92659-6659</a>
            </p>
            <p>
              <strong>E-mail:</strong> <a href="mailto:rgbarclubleather@gmail.com" class="text-[#ff4d00] hover:underline">rgbarclubleather@gmail.com</a>
            </p>
            <p>
              <a href="https://rgbarclub.com/regras" class="text-gray-300 hover:text-white underline">Regras da Casa</a> • <a href="https://rgbarclub.com/sobre" class="text-gray-300 hover:text-white underline">Sobre o Clube</a>
            </p>
          </div>
        </div>

        <div class="mt-6 pt-4 border-t border-white/5 text-xs text-gray-500 italic">
          Guia independente atualizado em outubro de 2026. Informações de terceiros sujeitas a alteração pelos respectivos organizadores.
        </div>
      </div>
    </div>
  `;

  return html;
}

async function updateGuide() {
  const guideRef = doc(db, 'guides', 'sfyI8PNLphMzDwSWinko');
  const finalHtml = buildHtml();

  const updatePayload = {
    title: 'Guia Atualizado Clubes Gays SP 2027',
    seoTitle: 'Guia Atualizado Clubes Gays SP 2027 | RG Bar Club',
    slug: 'guiaatualizadodeclubesgaysdesaopaulo',
    slugHistory: ['eventosfetichistasgaysdesaopaulo', 'guiaatualizadoclubesgayssp2027'],
    excerpt: 'O guia definitivo e completo com mais de 50 locais e eventos catalogados em São Paulo: sex clubs, saunas, bares de cruising, cinemas adultos e hot parties com contatos, redes sociais e rotas.',
    seoDescription: 'Guia completo e atualizado com todos os sex clubs, saunas, bares de cruising, cine sex e festas fetichistas de São Paulo. Endereços, telefones, Instagram, WhatsApp e rotas.',
    keywords: 'guia atualizado clubes gays sp 2027, guia de clubes gays são paulo, sex clubs sp, saunas gays sp, cruising bar são paulo, rg bar club, cine sex sp, hot parties fetiche são paulo, baladas gays sp',
    content: finalHtml.trim(),
    dataUltimaAtualizacao: Date.now()
  };

  await updateDoc(guideRef, updatePayload);

  console.log('GUIA DE CLUBES GAYS ATUALIZADO COM SUCESSO NO FIRESTORE!');
  process.exit(0);
}

updateGuide().catch(err => {
  console.error('Erro ao atualizar guia:', err);
  process.exit(1);
});
