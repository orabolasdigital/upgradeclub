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

// Dados dos grupos estruturados
const gruposCategorias = [
  {
    nome: "CLUBE DE FETICHE GAY SP",
    icone: "🏛️",
    cor: "#ff4d00",
    destaque: {
      nome: "RG MEMBROS (Comunidade Oficial SP)",
      link: "https://chat.whatsapp.com/K6kBY8RX0QW9WT1Nl6H904",
      desc: "Comunidade principal do RG Bar Club para frequentadores e membros de São Paulo."
    },
    outros: []
  },
  {
    nome: "FISTING / PUNHO / DP",
    icone: "👊",
    cor: "#ef4444",
    destaque: {
      nome: "RG FIST CLUB (Oficial RG)",
      link: "https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ",
      desc: "Grupo oficial para frequentadores e praticantes das noites de fisting do clube."
    },
    outros: [
      { nome: "Fisting Brasil 001", link: "https://chat.whatsapp.com/CYKlAiVjx215sIFL6q9wVp" },
      { nome: "Fisting Brasil 002", link: "https://chat.whatsapp.com/BvkdlYgMkOr3lwRszFhOzK" }
    ]
  },
  {
    nome: "PIG / PISS / XTREME",
    icone: "🐷",
    cor: "#eab308",
    destaque: {
      nome: "RG PIG & PISS (Oficial RG)",
      link: "https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1",
      desc: "Grupo oficial para quem curte práticas molhadas, pig, piss e fluidos corporais."
    },
    destaque2: {
      nome: "RG SCAT CLUB (Oficial RG)",
      link: "https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6",
      desc: "Grupo exclusivo para praticantes do evento bimestral Scat Raw do clube."
    },
    outros: [
      { nome: "Extreme 003", link: "https://chat.whatsapp.com/HIV8YRR4rw0JiAfRcNl87a" },
      { nome: "Extreme 004", link: "https://chat.whatsapp.com/GTuxiG875l431XtL8F5hlW" },
      { nome: "Extreme 005", link: "https://chat.whatsapp.com/JNX4DBlGIeT5hHILeW2aqd" },
      { nome: "Extreme 006", link: "https://chat.whatsapp.com/1fqYadPXFEF6LLQuwTkC7Z" },
      { nome: "Extreme 007", link: "https://chat.whatsapp.com/HeaJiecxLBn9EdIL0dgbXz" },
      { nome: "Extreme 008", link: "https://chat.whatsapp.com/GG3zI11m3siAGdslQc3s3n" },
      { nome: "Extreme 009", link: "https://chat.whatsapp.com/JjNvBDvIZJ9DAdyqdsunxH" },
      { nome: "Extreme 010", link: "https://chat.whatsapp.com/BLlQ7JInGNGG92pnEVRx79" },
      { nome: "Extreme 011", link: "https://chat.whatsapp.com/D0Keyaw7BJuLIJbjiKnRp5" }
    ]
  },
  {
    nome: "COROAS / MADUROS / DADDY",
    icone: "👑",
    cor: "#f59e0b",
    destaque: {
      nome: "RG DADDY (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Encontro oficial para homens maduros, coroas atraentes e seus admiradores."
    },
    outros: [
      { nome: "Maduros 012", link: "https://chat.whatsapp.com/BzkJpGzBqwRGuqapu1Cutp" },
      { nome: "Maduros 013", link: "https://chat.whatsapp.com/JjeVW3EiHcrLPMZzWj1NAX" },
      { nome: "Maduros 014", link: "https://chat.whatsapp.com/Kai6jTz0AmiAgM7TiHNDpv" }
    ]
  },
  {
    nome: "PROFISSÕES",
    icone: "👷",
    cor: "#3b82f6",
    destaque: {
      nome: "RG GEAR (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Canal oficial para fetiches com fardas, uniformes e trajes operacionais."
    },
    outros: [
      { nome: "Futebol", link: "https://chat.whatsapp.com/EJneAgebzoZ8AQRGWnWvxU" },
      { nome: "Fardados", link: "https://chat.whatsapp.com/DYltOBIW6DF4aHjlznytbo" },
      { nome: "Caminhoneiros", link: "https://chat.whatsapp.com/BRqFpWK9x2zKVj444uGr81" }
    ]
  },
  {
    nome: "EM PÚBLICO & CRUSING",
    icone: "🚇",
    cor: "#06b6d4",
    destaque: {
      nome: "RG NAKED (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Comunidade para admiradores de naturismo, cruising e liberdade corporal."
    },
    outros: [
      { nome: "Banheirão (SP)", link: "https://chat.whatsapp.com/KElV87XhjKN64iw0nvU43N" },
      { nome: "Banheirão", link: "https://chat.whatsapp.com/EMRkFSOqTD6FMG10UkswBH" },
      { nome: "Metrô (RJ)", link: "https://chat.whatsapp.com/EP5b96jnNAb5ORBP2frQm1" },
      { nome: "Trem (RJ)", link: "https://chat.whatsapp.com/HVeBvdjsxvUAWoaSIQfrTE" }
    ]
  },
  {
    nome: "ACADEMIA / SUADÕES",
    icone: "💪",
    cor: "#10b981",
    destaque: {
      nome: "RG GYM (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Grupo para marombeiros, adeptos de sportswear, meias cano alto e cuecas suadas."
    },
    outros: [
      { nome: "Academia Geral", link: "https://chat.whatsapp.com/C8wsNkBtaRi8WfmUQAAxbt" },
      { nome: "SmartFit Banheirão", link: "https://chat.whatsapp.com/DvkrdhcOWNs1QP0cb6au4P" },
      { nome: "SmartFit Brasil 1", link: "https://chat.whatsapp.com/BfCvEjSNl8fHIM5st2EKyE" },
      { nome: "SmartFit Brasil 2", link: "https://chat.whatsapp.com/H7ZdD9NeygkBuVgsaw1hSN" },
      { nome: "SmartFit Nordeste", link: "https://chat.whatsapp.com/JG6G90xbOuFH7yHrnm5pGR" },
      { nome: "SmartFit Rio de Janeiro", link: "https://chat.whatsapp.com/ChZ8GsQoVqXBSj2He14Jfx" },
      { nome: "SmartFit São Paulo", link: "https://chat.whatsapp.com/CrWcCXUvI57Hd1TtQEFCXt" }
    ]
  },
  {
    nome: "URSOS & CHUBS",
    icone: "🐻",
    cor: "#d97706",
    destaque: {
      nome: "RG BEAR (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Espaço dedicado a homens peludos, corpulentos, barbudos, ursos e admiradores."
    },
    outros: [
      { nome: "Araçatuba/SP", link: "https://chat.whatsapp.com/IHeVTpjlPaW44w2jYekKoG?mode=r_c" },
      { nome: "Brasil Geral", link: "https://chat.whatsapp.com/CpgtcROwF4zC4gmAJI1mvz" },
      { nome: "Brasília", link: "https://chat.whatsapp.com/CHhVkjaCMueD0TkDl4QQ49" },
      { nome: "Goiânia", link: "https://chat.whatsapp.com/LVtQYHc1iOhCaGpnCxQyT5" },
      { nome: "Nordeste", link: "https://chat.whatsapp.com/Bl9Gbw86bXZ2APFdJ7ZIew" },
      { nome: "Rio de Janeiro", link: "https://chat.whatsapp.com/LoBZogfQrD57fzDQRxsHjh" },
      { nome: "Salvador 1", link: "https://chat.whatsapp.com/FLFDrUXrfAz0jTbh28HiLD" },
      { nome: "Salvador 2", link: "https://chat.whatsapp.com/JngVVHtRoaIHb9HrS31r5W?mode=ac_t" }
    ]
  },
  {
    nome: "BDSM / SPANK / LEATHERS",
    icone: "⛓️",
    cor: "#8b5cf6",
    destaque: {
      nome: "RG BDSM (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Grupo oficial para praticantes de dominação, submissão, couro, spanking e cordas."
    },
    outros: [
      { nome: "BDSM 037", link: "https://chat.whatsapp.com/FHy0heP86UO4n9eXPhtDs8" },
      { nome: "BDSM 038", link: "https://chat.whatsapp.com/GwRcAniBEixLeZncuxG7RC" },
      { nome: "BDSM 039", link: "https://chat.whatsapp.com/GonBP5hkVQ652gs81990yf" },
      { nome: "BDSM 040", link: "https://chat.whatsapp.com/Hsrc1QAZQio5mgOzur4wE9" },
      { nome: "BDSM 041", link: "https://chat.whatsapp.com/F7o4M90AwLlF3ZmHRir6Om" }
    ]
  },
  {
    nome: "GRUPOS TEMÁTICOS & FETICHES DIVERSOS",
    icone: "🔥",
    cor: "#ec4899",
    destaque: {
      nome: "RG FETICHE (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Canal aberto do RG Bar Club para conversas sobre fetiches diversos e novidades."
    },
    outros: [
      { nome: "Afeminados (RJ)", link: "https://chat.whatsapp.com/Gh7HqGc9NUHAqA6Lwgq82T" },
      { nome: "Ativos", link: "https://chat.whatsapp.com/KZTIaaa0IUs3foQvsGNmrc" },
      { nome: "Ativos (RJ)", link: "https://chat.whatsapp.com/IXCGJkdpeGR9BOfbeAZq0B" },
      { nome: "Cariocas (RJ)", link: "https://chat.whatsapp.com/DlsfNbwJVAVKiq5pEOC4C7" },
      { nome: "CDZinhas & Trans (RJ)", link: "https://chat.whatsapp.com/DqYFAigCFzeBOCyygvzcYV" },
      { nome: "CDZinhas (RJ) 1", link: "https://chat.whatsapp.com/LXdYazyHdo5GZzCSd9aoBl" },
      { nome: "CDZinhas (RJ) 2", link: "https://chat.whatsapp.com/HXfHohH4DGV4mKGKMnlf5c" },
      { nome: "Cucetudos", link: "https://chat.whatsapp.com/Iz5aoPcdKiVKBm4wYeHXt4" },
      { nome: "Cuneteiros", link: "https://chat.whatsapp.com/DznpA4jfOtX21ktVAGc4EU" },
      { nome: "Calcinhas 1", link: "https://chat.whatsapp.com/ESgFTJjGinQKRm3rgoWn78" },
      { nome: "Calcinhas 2", link: "https://chat.whatsapp.com/Jebdzs9mPqw3EzOcpbGrcK" },
      { nome: "Calcinhas 3", link: "https://chat.whatsapp.com/HJeAgKZGE8yDAYzwJdXKM0" },
      { nome: "Calcinhas 4", link: "https://chat.whatsapp.com/JfcD1QM9hOUDhJhG1MvljM" },
      { nome: "Jockstraps", link: "https://chat.whatsapp.com/EB40d90OY9x69mWUoegxcs" },
      { nome: "Goynes", link: "https://chat.whatsapp.com/InpFQYHI1APKmdRin8pRW7" },
      { nome: "Gulosos", link: "https://chat.whatsapp.com/HiiTSgtRpODHKSJzM7xH46" },
      { nome: "Loiro (RJ)", link: "https://chat.whatsapp.com/Blwu3boBTyF0GXOb3WOs4A" },
      { nome: "Loiros", link: "https://chat.whatsapp.com/GMYCpb8XJn3EnwKNASU6VW" },
      { nome: "Mascarados", link: "https://chat.whatsapp.com/IZgxVofIVXeCiUHrBshwy7" },
      { nome: "Milicos (RJ)", link: "https://chat.whatsapp.com/I3eGIbClrzw0dd8vZaV6Oi" },
      { nome: "Passivos", link: "https://chat.whatsapp.com/EmKSa1Bk1fBLuG1lAoKflB" },
      { nome: "Punheteiros", link: "https://chat.whatsapp.com/Eytz3saAnikLAAROlZDR9j" },
      { nome: "Putinhos", link: "https://chat.whatsapp.com/Lulc4BE12rGFeI3GG56nrR" },
      { nome: "Putos 1", link: "https://chat.whatsapp.com/EEvrdRen3jxFQfZAjq7Uxq" },
      { nome: "Putos 2", link: "https://chat.whatsapp.com/EY5Gdnkp4cj1OEy0dto2xL" },
      { nome: "Putos (RJ) 1", link: "https://chat.whatsapp.com/CBT8Z78iJToA3XgMxeM3HL" },
      { nome: "Putos (RJ) 2", link: "https://chat.whatsapp.com/L9ytjReykSUBwBFA55HtAI" },
      { nome: "Surubeiros", link: "https://chat.whatsapp.com/C73ZQoRyhioEFH1H4yjknl" },
      { nome: "Tekados", link: "https://chat.whatsapp.com/KB3T2WwKQaQJ9SgHRaAi4h" },
      { nome: "Uncut", link: "https://chat.whatsapp.com/FxLPfDiXjJ9DffYfTQgQFq" },
      { nome: "Versáteis", link: "https://chat.whatsapp.com/GYKrABleoKX0YAmPNPLPdv" },
      { nome: "Vitaminados 1", link: "https://chat.whatsapp.com/C9V9SHnh1ah5s3gcHGdZKa" },
      { nome: "Vitaminados 2", link: "https://chat.whatsapp.com/Km5p0MyrdN0856kgAg13vK" }
    ]
  },
  {
    nome: "MACHOS NEGROS",
    icone: "🏿",
    cor: "#854d0e",
    destaque: {
      nome: "RG BLACK (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Grupo voltado para valorização, encontros e dinâmicas com machos negros."
    },
    outros: [
      { nome: "Black 042", link: "https://chat.whatsapp.com/LUIPy9Pw9ArKHV8nG27EqR" },
      { nome: "Black 043", link: "https://chat.whatsapp.com/KuKpd8sosBPAkeUYXqJAcb" },
      { nome: "Black 044", link: "https://chat.whatsapp.com/6IFhDjgiMDfDekO0ifaUio" },
      { nome: "Black 045", link: "https://chat.whatsapp.com/KZY93ln5VtQD5bZdLlXBPU" },
      { nome: "Black 046", link: "https://chat.whatsapp.com/JV09o65XBM61EVCHOKUN31" },
      { nome: "Black 047", link: "https://chat.whatsapp.com/JTggEERVOQY1ldAU7PK3v8" },
      { nome: "Black 048", link: "https://chat.whatsapp.com/FDKxoQ2TJuW11MI5Liz85Y" },
      { nome: "Black 049", link: "https://chat.whatsapp.com/ISfgK6SEm531On0GIPB0My" },
      { nome: "Black 050", link: "https://chat.whatsapp.com/HYqQGHl4DSgDv8Jx8T1GV3" },
      { nome: "Black 079", link: "https://chat.whatsapp.com/DpM4B6XSfNpJLbb02oCGwz" },
      { nome: "Black 080", link: "https://chat.whatsapp.com/DptpEqZdmz43r4ftK1tTtN" }
    ]
  },
  {
    nome: "MACHOS NOVINHOS / TWINKS",
    icone: "✨",
    cor: "#06b6d4",
    destaque: {
      nome: "RG TWINK (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Comunidade dedicada a homens mais jovens, novinhos e perfil twink."
    },
    outros: [
      { nome: "Novinhos 051", link: "https://chat.whatsapp.com/J4G2Ka9UhdI2i286ZJ3bPc" },
      { nome: "Novinhos 052", link: "https://chat.whatsapp.com/1pNhSl5q0xJIPKMJPrWC5r" },
      { nome: "Novinhos 053", link: "https://chat.whatsapp.com/L2jzHQPdC9T2CYyOv2tqwV" },
      { nome: "Novinhos 054", link: "https://chat.whatsapp.com/Fi4Z4ZatD2R7mUzlMVBJxU" },
      { nome: "Novinhos 055", link: "https://chat.whatsapp.com/DQtWdOxfbexLwFmZVldFc1" },
      { nome: "Novinhos 056", link: "https://chat.whatsapp.com/Gw4yhyHHec490AanY0WWbd" },
      { nome: "Novinhos 057", link: "https://chat.whatsapp.com/Dr2ZO11b31f8wQ7THqNeZI" },
      { nome: "Novinhos 058", link: "https://chat.whatsapp.com/Lx4u1RhQTxc0DEW05JamEO" },
      { nome: "Novinhos 081", link: "https://chat.whatsapp.com/F99T39b01h62g8Vp8B47xJ" }
    ]
  },
  {
    nome: "SÃO PAULO (REGIÕES & BAIRROS)",
    icone: "🏙️",
    cor: "#ff4d00",
    destaque: {
      nome: "RG BAR CLUB SP (Oficial)",
      link: "https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha",
      desc: "Grupo de convivência e encontros presenciais no clube em São Paulo."
    },
    outros: [
      { nome: "Santana", link: "https://chat.whatsapp.com/GMn4UpFQHTkFJNazxXNs29?mode=hqctcla" },
      { nome: "Frei Caneca", link: "https://chat.whatsapp.com/DgMT1M8PE5v2aga8XxrHqz" },
      { nome: "Paulista", link: "https://chat.whatsapp.com/ISySzL7xS58GQBnsSyo1am" },
      { nome: "República", link: "https://chat.whatsapp.com/JcMMnlOOLom6Zyekt2Nc5Q" },
      { nome: "Araçatuba", link: "https://chat.whatsapp.com/He9gLLHY4ad7fHfSMypXWS?mode=r_c" },
      { nome: "SP Geral 1", link: "https://chat.whatsapp.com/I4hXnzXR3WU5BcSDYoV7sY" },
      { nome: "SP Geral 2", link: "https://chat.whatsapp.com/Dqc85feBC3X9AlicLTjpVY" },
      { nome: "SP Geral 3", link: "https://chat.whatsapp.com/L8POXUet72wHhzyVZNpVmO" }
    ]
  },
  {
    nome: "RIO DE JANEIRO",
    icone: "🏖️",
    cor: "#3b82f6",
    destaque: {
      nome: "RG BRASIL (Comunidade Aberta)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Ponto de contato para membros cariocas e de todo o Brasil que viajam para o RG."
    },
    outros: [
      { nome: "Cine Rex", link: "https://chat.whatsapp.com/K6A2h1oFdL43RWf1IEdLhh" },
      { nome: "Cines & Saunas", link: "https://chat.whatsapp.com/JhKYsRzHryBEomONsFpHKo" },
      { nome: "Cruising SB", link: "https://chat.whatsapp.com/DNxMipUdliPAhyNrmkbmdF" },
      { nome: "Cruising Sexy Rose", link: "https://chat.whatsapp.com/LFRyN2GQuetKq6JN2Ubqxd" },
      { nome: "Boa Viagem", link: "https://chat.whatsapp.com/EiuyxGch3BnArow2um6VBW" },
      { nome: "Florestinha Niterói", link: "https://chat.whatsapp.com/HXx8zppJvjt75N6VipoFnF" },
      { nome: "Fluminense", link: "https://chat.whatsapp.com/FwxaE7PeU4RArgBeUa0sHI" },
      { nome: "Ilha do Governador", link: "https://chat.whatsapp.com/L2K0HNL53hh0gDiCcko7VN" },
      { nome: "Madureira", link: "https://chat.whatsapp.com/ButmH9mThnZJ0nl0EeTiMV" },
      { nome: "Niterói 1", link: "https://chat.whatsapp.com/DCnBu9wMqY4BFSJSolmoqL" },
      { nome: "Niterói 2", link: "https://chat.whatsapp.com/Hpkme6fFwC51gmj4r6vSZ8" },
      { nome: "Niterói 3", link: "https://chat.whatsapp.com/KvRXzrQC2U1FmmtqTuYhDk" },
      { nome: "Niterói 4", link: "https://chat.whatsapp.com/C8IbL9fRFNQAOnXbgWWVC4" },
      { nome: "Niterói 5", link: "https://chat.whatsapp.com/HZRXgxSA7UiGMMvzb7VpvV" },
      { nome: "Nova Iguaçú", link: "https://chat.whatsapp.com/LR7s9XAvM4fAdfMzePutqO" },
      { nome: "Praia Abricó 1", link: "https://chat.whatsapp.com/Gepm58CrFrBBxwbre1rTBh" },
      { nome: "Praia Abricó 2", link: "https://chat.whatsapp.com/Dc6kGb1DBxN2uOUKpoWAGe" },
      { nome: "Praia Abricó 3", link: "https://chat.whatsapp.com/EV5Cad5rVzeLJX5CrkIOd8" },
      { nome: "Recreio", link: "https://chat.whatsapp.com/CdZ2y6lDQi0Jy6SVwST2xU" },
      { nome: "São Gonçalo 1", link: "https://chat.whatsapp.com/Ejo4SSd6gUw4cD6LJKRsS5" },
      { nome: "São Gonçalo 2", link: "https://chat.whatsapp.com/J38KFYwY5vk2Z2ORZEdcmh" },
      { nome: "São Gonçalo 3", link: "https://chat.whatsapp.com/CM2h2couV2n6pFpbKMfR2f" },
      { nome: "Zona Norte", link: "https://chat.whatsapp.com/FtsDZN3maPvAKjczBkKAEc" },
      { nome: "Zona Oeste 1", link: "https://chat.whatsapp.com/Brty6RXQ5LO7jN9Qy0sr06" },
      { nome: "Zona Oeste 2", link: "https://chat.whatsapp.com/HLVoJhicxHdKgXjCBThqt7" },
      { nome: "Zona Sul", link: "https://chat.whatsapp.com/CuFS64GTxCj6JjfVGeVTXY" }
    ]
  },
  {
    nome: "OUTRAS REGIÕES & CAPITAIS",
    icone: "🗺️",
    cor: "#14b8a6",
    destaque: {
      nome: "RG VILA MARIANA (Sede SP)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Grupo de frequentadores locais e visitantes das demais regiões do país."
    },
    outros: [
      { nome: "Sudoeste", link: "https://chat.whatsapp.com/E6LnXi5RzenKbuF2BCQezD" },
      { nome: "Goiânia", link: "https://chat.whatsapp.com/FFLU5wu8GejJ3rEoBCzp1l" },
      { nome: "Belo Horizonte 1", link: "https://chat.whatsapp.com/Km7pzCybnLVKjx7LZfeZPH" },
      { nome: "Belo Horizonte 2", link: "https://chat.whatsapp.com/GnQIqiLculn9Qs7l5L9omi" },
      { nome: "Bahia", link: "https://chat.whatsapp.com/Lj1eFBiqMq6Ji3M9eHMuNr" },
      { nome: "Rio Grande do Norte", link: "https://chat.whatsapp.com/KwUqZw0V1kn3kC3JhkT4VQ" },
      { nome: "Nordeste Geral", link: "https://chat.whatsapp.com/BbfCxL7fApV35JYC1QdgKo?mode=ac_c" },
      { nome: "Florianópolis 1", link: "https://chat.whatsapp.com/HhNVPEsU6QgCg0tGphjOv7" },
      { nome: "Florianópolis 2", link: "https://chat.whatsapp.com/LQdzDm09ORIDarOorWLe1W" }
    ]
  },
  {
    nome: "CONTEÚDOS GAYS",
    icone: "🎬",
    cor: "#8b5cf6",
    destaque: {
      nome: "RG BAR (Conteúdos Oficiais)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Compartilhamento oficial de materiais, bastidores e avisos da casa."
    },
    outros: [
      { nome: "Conteúdo 140", link: "https://chat.whatsapp.com/Gmnj9WDMEgK74GgdZBYMZi" },
      { nome: "Conteúdo 141", link: "https://chat.whatsapp.com/Lb8xLeN2RksF57t5bFPHRg" },
      { nome: "Conteúdo 142", link: "https://chat.whatsapp.com/CyjlJkq8t5U83IsaSjThiO" },
      { nome: "Conteúdo 143", link: "https://chat.whatsapp.com/FcagF8r1wJz0g12RVjeKAL" },
      { nome: "Conteúdo 144", link: "https://chat.whatsapp.com/CWMVU848iM9ExjNpjkgcMa" },
      { nome: "Conteúdo 145", link: "https://chat.whatsapp.com/HnF7IC2pHpJ1LzFpBI4tgG" },
      { nome: "Conteúdo 146", link: "https://chat.whatsapp.com/G8NbBBtqLuR35mIo9MA4aB" },
      { nome: "Conteúdo 147", link: "https://chat.whatsapp.com/IybIQIM9Ek73xkgBXhBEgw" },
      { nome: "Conteúdo 148", link: "https://chat.whatsapp.com/I03T00g3jHBDV6iiUndcPA" },
      { nome: "Conteúdo 149", link: "https://chat.whatsapp.com/Ip11E4PtlMzDCR7XygVx38" },
      { nome: "Conteúdo 150", link: "https://chat.whatsapp.com/C9tEblBaNdi4GgbfIq3c09" },
      { nome: "Conteúdo 151", link: "https://chat.whatsapp.com/GorOjDBhQTmJMZKHv73d09" }
    ]
  },
  {
    nome: "BAREBACK / NO PELO / SEM CAPA",
    icone: "⚡",
    cor: "#dc2626",
    destaque: {
      nome: "RG BARE (Oficial RG)",
      link: "https://chat.whatsapp.com/E0qmfhaLTAOEx6DCC5WsvX",
      desc: "Grupo voltado para adeptos de dinâmicas sem preservativo e prevenção responsável (PrEP/PEP)."
    },
    outros: [
      { nome: "Bare 152", link: "https://chat.whatsapp.com/BvZDN8E2SQ1FuPKhtVBjhB" },
      { nome: "Bare 153", link: "https://chat.whatsapp.com/LpMyDrYKm8yKOvuCxVZUP3" },
      { nome: "Bare 154", link: "https://chat.whatsapp.com/CvYRALnki4LBA34ZL00Zcp" },
      { nome: "Bare 155", link: "https://chat.whatsapp.com/HNLYfl8ogioA1OxFuZ1yuh" },
      { nome: "Bare 156", link: "https://chat.whatsapp.com/DSe2FjjdWi2KNbJVLIuy0o" },
      { nome: "Bare 157", link: "https://chat.whatsapp.com/Jh7W0XLFpYPAI5vS4LhSnG" },
      { nome: "Bare 158", link: "https://chat.whatsapp.com/KCQW5UDz4UrLktQdXWdwfh" },
      { nome: "Bare 159", link: "https://chat.whatsapp.com/LnuReaJ1r9uGvI1VJ8Ygkb" },
      { nome: "Bare 160", link: "https://chat.whatsapp.com/DLROt3dnJq93efOs9MGCeS" },
      { nome: "Bare 161", link: "https://chat.whatsapp.com/I06mZPV7VMHH4LPZcQxfm3" },
      { nome: "Bare 162", link: "https://chat.whatsapp.com/I3M8n7j0uR56Zeuuy5JJVf" },
      { nome: "Bare 163", link: "https://chat.whatsapp.com/Ii3Wjhxg2pjEa0I4FDrPay" },
      { nome: "Bare 164", link: "https://chat.whatsapp.com/H3MOxXs05uyKJolwgMKWY0" },
      { nome: "Bare 165", link: "https://chat.whatsapp.com/Cgwa65wcpmzL930okxz8BA" },
      { nome: "Bare 166", link: "https://chat.whatsapp.com/Hmz55LHacNT6sP46kIHk8e" },
      { nome: "Bare 167", link: "https://chat.whatsapp.com/Cn3pOKXRhi3LJPm4Mncbr0" },
      { nome: "Bare 168", link: "https://chat.whatsapp.com/HN6ljjMxsUo8cMoA6LUKIv" },
      { nome: "Bare 169", link: "https://chat.whatsapp.com/E7o755CihsPHv4EFsH9g63" },
      { nome: "Bare 170", link: "https://chat.whatsapp.com/LimdIcZfrKWHp4BeFVir9d" },
      { nome: "Bare 171", link: "https://chat.whatsapp.com/FR4FPt3hV7U2fyXnqUamyd" },
      { nome: "Bare 172", link: "https://chat.whatsapp.com/J0unKk2wrsJKw3u5KhkmQr" },
      { nome: "Bare 173", link: "https://chat.whatsapp.com/KsOYRmXjZTT9UW36hCj5bF" },
      { nome: "Bare 174", link: "https://chat.whatsapp.com/HMCYgIzvzdMIVDlebKlmZw" },
      { nome: "Bare 175", link: "https://chat.whatsapp.com/BzKgEqcc5kh2rGZHQqF3vJ" },
      { nome: "Bare 176", link: "https://chat.whatsapp.com/KW3lrcUvqfCJw7yq1Yke37" },
      { nome: "Bare 177", link: "https://chat.whatsapp.com/0FZ3wT60Vz76wSeYHtZpYa" },
      { nome: "Bare 178", link: "https://chat.whatsapp.com/GQQ5RlcsQ4h2Bu0KTMAwrI" },
      { nome: "Bare 179", link: "https://chat.whatsapp.com/JmACVixWhaBAnWRTiNTYTW" },
      { nome: "Bare 180", link: "https://chat.whatsapp.com/Lv7R0hLvaknAchHQaiMpvr" },
      { nome: "Bare 181", link: "https://chat.whatsapp.com/HAS6g4DJxXF6T6kOFKoPtC" },
      { nome: "Bare 182", link: "https://chat.whatsapp.com/5clPj49QhmX4GLFKDA445o" },
      { nome: "Bare 183", link: "https://chat.whatsapp.com/H5Vc9I1r63NHA3Tdb7FDVQ" },
      { nome: "Bare 184", link: "https://chat.whatsapp.com/8fQZExXQvjQEWCGrbmBaps" },
      { nome: "Bare 185", link: "https://chat.whatsapp.com/K6GmdfHtZpWFjKZ6r486Jo" },
      { nome: "Bare 186", link: "https://chat.whatsapp.com/F8Y0zcgfaZ94WgvKw9f6AN" },
      { nome: "Bare 187", link: "https://chat.whatsapp.com/H6WrQTVGQcOGhzc4VVXQW3" },
      { nome: "Bare 188", link: "https://chat.whatsapp.com/Esq0ehjcqD7BaHpY9SydeE" },
      { nome: "Bare 189", link: "https://chat.whatsapp.com/LurRbeu9giqDuDXqLItY20" },
      { nome: "Bare 190", link: "https://chat.whatsapp.com/IqYYKOFEn7F2oWKaSMxgAU" },
      { nome: "Bare 191", link: "https://chat.whatsapp.com/Dx9Vs6DhzHQ3Fq9QQy2orE" },
      { nome: "Bare 192", link: "https://chat.whatsapp.com/6gA3kW0f37h7BeDSWz5EEY" },
      { nome: "Bare 193", link: "https://chat.whatsapp.com/B5X51v6vq2C6qWbjZrx4H2" },
      { nome: "Bare 194", link: "https://chat.whatsapp.com/IVpdaO8tCh6CGhioGvQOZu" },
      { nome: "Bare 195", link: "https://chat.whatsapp.com/KKdLVOk4IhJ0krve2FFI7T" },
      { nome: "Bare 196", link: "https://chat.whatsapp.com/3pVwkPzWgQgJ40YwUb3LKU" },
      { nome: "Bare 197", link: "https://chat.whatsapp.com/EyXVjJHXUIQG1f1xQDDbcf" },
      { nome: "Bare 198", link: "https://chat.whatsapp.com/I0soaUnFgoI1ksUjOiRlqb" },
      { nome: "Bare 199", link: "https://chat.whatsapp.com/F0f76qbmznBFAvFf3oH0Ns" },
      { nome: "Bare 200", link: "https://chat.whatsapp.com/LkvAeodPzDLLJ33rlO96Ho" },
      { nome: "Bare 201", link: "https://chat.whatsapp.com/KCSKKUVDpxLLXzdDBwB2t0" },
      { nome: "Bare 202", link: "https://chat.whatsapp.com/JLNHUCFcZVGELnaR9GpnJi" },
      { nome: "Bare 203", link: "https://chat.whatsapp.com/JAYuYyFs4yO0T9kFayrtkC" }
    ]
  }
];

function buildWhatsappGuideHtml() {
  let html = `
    <p class="text-gray-200 leading-relaxed mb-6 text-lg sm:text-xl font-barlow">
      O <strong>RG Bar Club</strong> é muito mais do que um espaço físico: é o ponto de encontro de uma comunidade vibrante, livre e conectada. Para manter os frequentadores atualizados sobre a programação semanal, promoções exclusivas e conectar homens que compartilham dos mesmos fetiches específicos, mantemos uma rede organizada de <strong>grupos temáticos no WhatsApp</strong>.
    </p>

    <p class="text-gray-200 leading-relaxed mb-6 text-lg sm:text-xl font-barlow">
      Todos os nossos grupos contam com moderação dedicada para garantir total sigilo, privacidade dos membros, respeito mútuo e conversas livres de julgamentos. Abaixo, você encontra os <strong>grupos oficiais do RG em destaque inicial</strong> e, em seguida, a lista completa dividida por temas, nichos e regiões do Brasil.
    </p>

    <!-- CARD OFICIAL DE DESTAQUE: GRUPOS OFICIAIS DO RG DA PÁGINA INICIAL -->
    <div class="my-8 p-6 md:p-8 rounded-2xl bg-gradient-to-r from-black via-[#161616] to-black border-2 border-[#ff4d00] shadow-[0_0_35px_rgba(255,77,0,0.25)]">
      <div class="flex items-center gap-3 mb-4">
        <span class="text-3xl">🔥</span>
        <div>
          <span class="text-xs font-oswald text-[#ff4d00] uppercase tracking-widest font-bold block">Oficiais do Clube</span>
          <h3 class="font-oswald font-bold uppercase tracking-wider text-2xl text-white">
            Grupos Oficiais do RG Bar Club (Página Inicial)
          </h3>
        </div>
      </div>
      <p class="text-gray-300 font-barlow text-base mb-6 leading-relaxed">
        Estes são os canais oficiais prioritários mantidos diretamente pela administração do clube. Entre para receber a agenda antecipada, recados da casa, listas VIP e interagir com frequentadores assíduos:
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- AGENDA -->
        <div class="p-4 rounded-xl bg-black/80 border border-[#ff4d00]/40 flex flex-col justify-between hover:border-[#ff4d00] transition-colors">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="font-oswald font-bold text-white text-base uppercase tracking-wider flex items-center gap-2">
                <span>📢</span> [RG] AGENDA (Comunidade Oficial)
              </span>
              <span class="text-[10px] font-oswald uppercase tracking-widest bg-[#ff4d00]/20 text-[#ff4d00] px-2 py-0.5 rounded font-bold">Oficial</span>
            </div>
            <p class="text-gray-400 font-barlow text-xs leading-relaxed mb-4">
              Canal de divulgação semanal dos eventos, valores, horários e comunicados oficiais. Apenas administradores postam.
            </p>
          </div>
          <a href="https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-black font-oswald uppercase font-black text-xs py-2.5 px-4 rounded-lg transition-all shadow-md active:scale-95">
            <span>Entrar no Canal de Agenda</span>
            <span>↗</span>
          </a>
        </div>

        <!-- CLUBE SP -->
        <div class="p-4 rounded-xl bg-black/80 border border-[#ff4d00]/40 flex flex-col justify-between hover:border-[#ff4d00] transition-colors">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="font-oswald font-bold text-white text-base uppercase tracking-wider flex items-center gap-2">
                <span>🍸</span> [RG] CLUBE SP
              </span>
              <span class="text-[10px] font-oswald uppercase tracking-widest bg-[#ff4d00]/20 text-[#ff4d00] px-2 py-0.5 rounded font-bold">Oficial</span>
            </div>
            <p class="text-gray-400 font-barlow text-xs leading-relaxed mb-4">
              Grupo de convivência e bate-papo de homens que frequentam o clube em São Paulo.
            </p>
          </div>
          <a href="https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-black font-oswald uppercase font-black text-xs py-2.5 px-4 rounded-lg transition-all shadow-md active:scale-95">
            <span>Entrar no Clube SP</span>
            <span>↗</span>
          </a>
        </div>

        <!-- MEMBROS -->
        <div class="p-4 rounded-xl bg-black/80 border border-[#ff4d00]/40 flex flex-col justify-between hover:border-[#ff4d00] transition-colors">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="font-oswald font-bold text-white text-base uppercase tracking-wider flex items-center gap-2">
                <span>💬</span> [RG] MEMBROS
              </span>
              <span class="text-[10px] font-oswald uppercase tracking-widest bg-[#ff4d00]/20 text-[#ff4d00] px-2 py-0.5 rounded font-bold">Oficial</span>
            </div>
            <p class="text-gray-400 font-barlow text-xs leading-relaxed mb-4">
              Apenas frequentadores e membros de SP. Grupo destinado a conversas quentes entre homens que curtem todos os tipos de fetiches.
            </p>
          </div>
          <a href="https://chat.whatsapp.com/Kl21PU5wDqI8FNmAJw350n" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-black font-oswald uppercase font-black text-xs py-2.5 px-4 rounded-lg transition-all shadow-md active:scale-95">
            <span>Entrar no Grupo de Membros</span>
            <span>↗</span>
          </a>
        </div>

        <!-- FIST CLUB -->
        <div class="p-4 rounded-xl bg-black/80 border border-[#ff4d00]/40 flex flex-col justify-between hover:border-[#ff4d00] transition-colors">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="font-oswald font-bold text-white text-base uppercase tracking-wider flex items-center gap-2">
                <span>👊</span> [RG] FIST CLUB
              </span>
              <span class="text-[10px] font-oswald uppercase tracking-widest bg-[#ff4d00]/20 text-[#ff4d00] px-2 py-0.5 rounded font-bold">Oficial</span>
            </div>
            <p class="text-gray-400 font-barlow text-xs leading-relaxed mb-4">
              Grupo oficial para frequentadores e praticantes das noites de Fisting do clube. Saiu, só entra com cadastro presencial no evento.
            </p>
          </div>
          <a href="https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-black font-oswald uppercase font-black text-xs py-2.5 px-4 rounded-lg transition-all shadow-md active:scale-95">
            <span>Entrar no Fist Club</span>
            <span>↗</span>
          </a>
        </div>

        <!-- PIG & PISS -->
        <div class="p-4 rounded-xl bg-black/80 border border-[#ff4d00]/40 flex flex-col justify-between hover:border-[#ff4d00] transition-colors">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="font-oswald font-bold text-white text-base uppercase tracking-wider flex items-center gap-2">
                <span>🐷</span> [RG] PIG & PISS
              </span>
              <span class="text-[10px] font-oswald uppercase tracking-widest bg-[#ff4d00]/20 text-[#ff4d00] px-2 py-0.5 rounded font-bold">Oficial</span>
            </div>
            <p class="text-gray-400 font-barlow text-xs leading-relaxed mb-4">
              Grupo para quem curte práticas molhadas, pig, piss, spit e fluidos corporais em São Paulo.
            </p>
          </div>
          <a href="https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-black font-oswald uppercase font-black text-xs py-2.5 px-4 rounded-lg transition-all shadow-md active:scale-95">
            <span>Entrar no Pig & Piss</span>
            <span>↗</span>
          </a>
        </div>

        <!-- SCAT CLUB -->
        <div class="p-4 rounded-xl bg-black/80 border border-[#ff4d00]/40 flex flex-col justify-between hover:border-[#ff4d00] transition-colors">
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="font-oswald font-bold text-white text-base uppercase tracking-wider flex items-center gap-2">
                <span>💩</span> [RG] SCAT CLUB
              </span>
              <span class="text-[10px] font-oswald uppercase tracking-widest bg-[#ff4d00]/20 text-[#ff4d00] px-2 py-0.5 rounded font-bold">Oficial</span>
            </div>
            <p class="text-gray-400 font-barlow text-xs leading-relaxed mb-4">
              Apenas frequentadores do evento Scat Raw do clube. Destinado a quem é praticante de scat e vivências extremas.
            </p>
          </div>
          <a href="https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-black font-oswald uppercase font-black text-xs py-2.5 px-4 rounded-lg transition-all shadow-md active:scale-95">
            <span>Entrar no Scat Club</span>
            <span>↗</span>
          </a>
        </div>
      </div>
    </div>

    <!-- REGRAS DOS GRUPOS -->
    <div class="my-8 p-6 rounded-2xl bg-[#0F0F0F] border border-white/10 shadow-lg">
      <h3 class="font-oswald font-bold uppercase tracking-wider text-xl text-white mb-3 flex items-center gap-2">
        <span>🛡️ Regras Básicas de Convivência</span>
      </h3>
      <ul class="space-y-2 text-gray-300 font-barlow text-base md:text-lg">
        <li class="flex items-center gap-2">🔞 <strong>Exclusivo para Maiores de 18 Anos:</strong> Acesso condicionado à maioridade penal e respeito mútuo.</li>
        <li class="flex items-center gap-2">🔒 <strong>Sigilo Inviolável:</strong> É terminantemente proibido expor, printar ou vazar fotos ou dados de outros participantes.</li>
        <li class="flex items-center gap-2">🚫 <strong>Zero Tolerância:</strong> Ofensas, preconceito, assédio não consentido ou spam resultam em banimento imediato.</li>
        <li class="flex items-center gap-2">📍 <strong>Respeito à Temática:</strong> Mantenha o foco nas conversas e dinâmicas propostas no título de cada grupo.</li>
      </ul>
    </div>

    <h2 class="font-oswald font-bold uppercase tracking-wider text-2xl md:text-3xl text-white uppercase tracking-wider mt-12 mb-6 border-b border-white/10 pb-3">
      📌 Lista Completa de Grupos Temáticos e Regionais
    </h2>
    <p class="text-gray-300 font-barlow text-base md:text-lg mb-8 leading-relaxed">
      Abaixo você encontra toda a nossa rede organizada por interesses. <strong>Em cada categoria, o primeiro link em destaque é o grupo oficial do RG Bar Club</strong> correspondente ao tema. Escolha as suas preferências e participe:
    </p>

    <!-- LISTA DE CATEGORIAS TEMÁTICAS -->
    <div class="space-y-8">
  `;

  gruposCategorias.forEach((cat, index) => {
    html += `
      <!-- CATEGORIA ${index + 1}: ${cat.nome} -->
      <div class="p-6 md:p-8 rounded-2xl bg-black/70 border border-white/10 hover:border-[#ff4d00]/40 transition-colors shadow-md">
        <div class="flex items-center gap-3 mb-4 pb-3 border-b border-white/10">
          <span class="text-2xl md:text-3xl">${cat.icone}</span>
          <div>
            <span class="text-[11px] font-oswald text-[#ff4d00] uppercase tracking-widest font-bold block">
              Categoria 0${index + 1}
            </span>
            <h3 class="font-oswald font-bold uppercase tracking-wider text-xl md:text-2xl text-white">
              ${cat.nome}
            </h3>
          </div>
        </div>

        <!-- LINK 1 EM DESTAQUE (OFICIAL RG) -->
        <div class="mb-5 p-4 rounded-xl bg-gradient-to-r from-[#ff4d00]/15 via-black to-black border-2 border-[#ff4d00]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <span class="bg-[#ff4d00] text-black font-oswald font-black text-[10px] uppercase px-2 py-0.5 rounded shadow">
                ★ DESTAQUE RG BAR CLUB
              </span>
              <strong class="font-oswald text-white uppercase text-base sm:text-lg tracking-wider">
                ${cat.destaque.nome}
              </strong>
            </div>
            <p class="font-barlow text-xs sm:text-sm text-gray-300">
              ${cat.destaque.desc}
            </p>
          </div>
          <a 
            href="${cat.destaque.link}" 
            target="_blank" 
            rel="noopener noreferrer" 
            class="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-black font-oswald uppercase font-black text-xs py-2.5 px-5 rounded-lg transition-all shadow shrink-0 active:scale-95"
          >
            <span>Entrar no Grupo Oficial</span>
            <span>↗</span>
          </a>
        </div>
    `;

    // Se houver segundo destaque oficial (ex: Scat Club em Pig & Piss)
    if (cat.destaque2) {
      html += `
        <div class="mb-5 p-4 rounded-xl bg-gradient-to-r from-[#ff4d00]/15 via-black to-black border-2 border-[#ff4d00]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <span class="bg-[#ff4d00] text-black font-oswald font-black text-[10px] uppercase px-2 py-0.5 rounded shadow">
                ★ DESTAQUE RG BAR CLUB
              </span>
              <strong class="font-oswald text-white uppercase text-base sm:text-lg tracking-wider">
                ${cat.destaque2.nome}
              </strong>
            </div>
            <p class="font-barlow text-xs sm:text-sm text-gray-300">
              ${cat.destaque2.desc}
            </p>
          </div>
          <a 
            href="${cat.destaque2.link}" 
            target="_blank" 
            rel="noopener noreferrer" 
            class="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-black font-oswald uppercase font-black text-xs py-2.5 px-5 rounded-lg transition-all shadow shrink-0 active:scale-95"
          >
            <span>Entrar no Grupo Oficial</span>
            <span>↗</span>
          </a>
        </div>
      `;
    }

    // Demais grupos da lista (se houver)
    if (cat.outros && cat.outros.length > 0) {
      html += `
        <div>
          <span class="text-xs font-oswald uppercase tracking-widest text-gray-400 block mb-3 font-bold">
            Outros Grupos da Rede (${cat.outros.length} grupos):
          </span>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
      `;

      cat.outros.forEach(grupo => {
        html += `
            <a 
              href="${grupo.link}" 
              target="_blank" 
              rel="noopener noreferrer"
              class="group flex items-center justify-between p-2.5 rounded-lg bg-white/5 border border-white/10 hover:border-[#25D366] hover:bg-white/10 transition-all text-xs"
            >
              <div class="flex items-center gap-2 truncate">
                <span class="text-[#25D366] shrink-0 font-bold">💬</span>
                <span class="font-oswald uppercase text-gray-200 group-hover:text-white truncate font-medium">
                  ${grupo.nome}
                </span>
              </div>
              <span class="text-[10px] font-oswald uppercase text-[#25D366] group-hover:underline font-bold shrink-0 ml-2">
                Acessar ↗
              </span>
            </a>
        `;
      });

      html += `
          </div>
        </div>
      `;
    }

    html += `
      </div>
    `;
  });

  html += `
    </div>

    <!-- DICA DE SUPORTE -->
    <div class="my-10 p-6 rounded-xl bg-[#0a0a0a] border border-white/15 text-center not-prose">
      <h3 class="font-oswald font-bold uppercase tracking-wider text-xl text-white mb-2">
        Não Encontrou Seu Grupo ou o Link Expirou?
      </h3>
      <p class="text-gray-300 font-barlow text-base mb-4 max-w-2xl mx-auto leading-relaxed">
        Alguns grupos fecham temporariamente para novas entradas para controle de capacidade. Caso encontre um link revogado ou queira solicitar a criação de uma nova vertente temática, entre em contato direto com a equipe oficial do clube.
      </p>
      <a 
        href="https://wa.me/5511926596659?text=Oi,%20gostaria%20de%20ajuda%20com%20os%20links%20dos%20grupos%20de%20WhatsApp%20do%20RG"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center justify-center gap-2 bg-[#ff4d00] text-black font-oswald uppercase tracking-widest font-black py-3 px-6 rounded-xl hover:bg-white hover:text-black transition-all text-sm shadow-md active:scale-95"
      >
        <span>Falar com o WhatsApp Oficial do RG</span>
        <span>💬</span>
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

  return html;
}

async function updateWppGuide() {
  const guideRef = doc(db, 'guides', 'CRV2vwxeS7dYq47QtkTv');
  const finalHtml = buildWhatsappGuideHtml();

  await updateDoc(guideRef, {
    content: finalHtml.trim(),
    updatedAt: new Date().toISOString()
  });

  console.log('GUIA GRUPOS WHATSAPP ATUALIZADO COM SUCESSO NO FIRESTORE!');
}

updateWppGuide().catch(console.error);
