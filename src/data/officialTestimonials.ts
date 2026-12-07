export interface TestimonialItem {
  id: string;
  order: number;
  name: string;
  role: string;
  stars: number;
  source: string;
  text: string;
  status?: string;
}

export const OFFICIAL_TESTIMONIALS: TestimonialItem[] = [
  {
    id: "dep_01_is",
    order: 1,
    name: "Is",
    role: "Local Guide • 3 semanas atrás",
    stars: 5,
    source: "Google",
    text: "A noite de sábado foi movimentada e com um ótimo show... eles se ofereceram para me colocar na lista de espera para voltar na segunda-feira e com entrada gratuita.",
    status: "Ativo",
  },
  {
    id: "dep_02_gilzo_cordeiro",
    order: 2,
    name: "Gilzo Cordeiro",
    role: "Google Review • 1 mês atrás",
    stars: 5,
    source: "Google",
    text: "O lugar é maravilhoso. O melhor de todos, super limpo. Muito muito bem cuidado, o pessoal que frequenta é top, sem contar os gogoboys que são uns colírios. Não posso esquecer o dono é maravilhoso, super bacana comigo.",
    status: "Ativo",
  },
  {
    id: "dep_03_tulio_vitor",
    order: 3,
    name: "Túlio Vitor",
    role: "4 avaliações • 1 mês atrás",
    stars: 5,
    source: "Google",
    text: "Eu amei, vou de novo sábado!",
    status: "Ativo",
  },
  {
    id: "dep_04_marcos_carvalho",
    order: 4,
    name: "Marcos Carvalho",
    role: "Google Review • 2 meses atrás",
    stars: 5,
    source: "Google",
    text: "Gente sempre que dá eu vou no Upgrade, todas as vezes foram boas mas esse final de semana foi maravilhoso.",
    status: "Ativo",
  },
  {
    id: "dep_05_asdf_a",
    order: 5,
    name: "Asdf A",
    role: "Google Review • Jan 2026",
    stars: 5,
    source: "Google",
    text: "Equipe muito simpática, especialmente o bartender. O lugar é excepcionalmente bem administrado. Sabonete e preservativos em abundância por toda parte. Muito bom!",
    status: "Ativo",
  },
  {
    id: "dep_06_ashwin",
    order: 6,
    name: "Ashwin",
    role: "Google Review • Dez 2025",
    stars: 4,
    source: "Google",
    text: "Lugar maravilhoso. A equipe é adorável, especialmente quem atende na recepção. Muitos espaços para se divertir e tudo muito limpo. Com certeza voltaria!",
    status: "Ativo",
  },
  {
    id: "dep_07_evaristo",
    order: 7,
    name: "Evaristo",
    role: "Google Review • Google Maps",
    stars: 5,
    source: "Google",
    text: "Ótimo lugar para se divertir bastante. Muitas salas para aproveitar e caras bonitos por toda parte. Mais movimentado nos fins de semana com festas especiais, e voltarei assim que estiver em Sampa de novo.",
    status: "Ativo",
  },
  {
    id: "dep_08_marcelo_tchelo",
    order: 8,
    name: "Marcelo Tchelo",
    role: "Foursquare • Frequentador",
    stars: 5,
    source: "Foursquare",
    text: "Excelente festa! Os meninos estão de parabéns, energia lá em cima.",
    status: "Ativo",
  },
];

export function isLegacyTestimonialsList(items: any[]): boolean {
  if (!Array.isArray(items) || items.length === 0) return true;
  return items.some((d) => {
    const name = String(d?.name || "").trim();
    const text = String(d?.text || "").toLowerCase();
    return (
      name === "Rafael M." ||
      name === "Lucas H." ||
      name === "Gabriel S." ||
      name === "Thiago R." ||
      text.includes("rg bar")
    );
  });
}
