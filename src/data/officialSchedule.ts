/**
 * Programação Oficial do Clube (Dezembro, Janeiro, Fevereiro e Março)
 * Horários de funcionamento, gráfico interativo proporcional e janelas de Interativos.
 */

export interface OfficialRadarSlot {
  time: string;
  start_time: string;
  end_time: string;
  val: number;
  lotacao: number;
  pct: number;
  vibe: string;
  isInterativos?: boolean;
}

export interface OfficialOperationDay {
  day: string;
  dayInt: number;
  openText: string;
  entryLimitText: string;
  priceAdv: string;
  priceDoor: string;
  promo: string;
  interativosHours: string;
  interativosCount: number;
}

export interface OfficialEventTemplate {
  id: string;
  title: string;
  emoji: string;
  category: string;
  frequencyType: 'semanal' | 'mensal';
  dayOfWeek: string; // '0' = Dom, '1' = Seg, '5' = Sex, '6' = Sáb
  weekOfMonth: string[]; // ['1']..['5']
  infoFrequencia: string;
  specificDate: string;
  date: string; // Primeira ocorrência em Dezembro (para compatibilidade com campos legados)
  selectedDates: string[];
  startTime: string;
  endTime: string;
  entryLimit: string;
  time: string;
  priceAdvance: number;
  priceDoor: number;
  promo: string;
  desafio: string;
  interativosCount: number;
  interativosSchedule: string;
  estimatedAudience: number;
  color: string;
  imageUrl: string;
  socialShareImage: string;
  description: string;
  highlight: string;
  audience: string;
  publico: string;
  hashtags: string;
  tags: string;
  dateTags: Record<string, string>;
}

/**
 * Gera todas as datas YYYY-MM-DD dentro de Dezembro, Janeiro, Fevereiro e Março
 * (cobrindo os ciclos Dez 2025–Mar 2026 e Dez 2026–Mar 2027)
 * correspondentes ao dia da semana e semana(s) do mês.
 */
function buildDecToMarDates(dayOfWeek: number, weekOfMonth?: number[]): string[] {
  const targetMonths: Array<{ year: number; month: number }> = [
    // Ciclo 2025/2026
    { year: 2025, month: 11 }, // Dez 2025
    { year: 2026, month: 0 },  // Jan 2026
    { year: 2026, month: 1 },  // Fev 2026
    { year: 2026, month: 2 },  // Mar 2026
    // Ciclo 2026/2027
    { year: 2026, month: 11 }, // Dez 2026
    { year: 2027, month: 0 },  // Jan 2027
    { year: 2027, month: 1 },  // Fev 2027
    { year: 2027, month: 2 },  // Mar 2027
  ];

  const dates: string[] = [];
  for (const { year, month } of targetMonths) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(year, month, day, 12, 0, 0);
      if (dt.getDay() !== dayOfWeek) continue;
      const occ = Math.ceil(day / 7);
      if (!weekOfMonth || weekOfMonth.includes(occ)) {
        const ymd = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        dates.push(ymd);
      }
    }
  }
  return dates;
}

/**
 * Identidade visual unificada dos eventos:
 * Degradê do Vermelho (#d10a0a) para o Azul (#1c1a8f / #3b4cff) em todos os eventos.
 */
export const OFFICIAL_EVENT_GRADIENT =
  'linear-gradient(135deg, #d10a0a 0%, #9b1240 38%, #3b4cff 78%, #1c1a8f 100%)';

export const OFFICIAL_EVENT_TINT_GRADIENT =
  'linear-gradient(135deg, rgba(209, 10, 10, 0.36) 0%, rgba(28, 26, 143, 0.44) 100%)';

export const OFFICIAL_EVENT_COLOR = '#3b4cff';

export const OFFICIAL_DAY_EVENT_COLORS: Record<number, { hex: string; label: string }> = {
  1: { hex: '#3b4cff', label: 'Degradê Vermelho → Azul' },
  0: { hex: '#3b4cff', label: 'Degradê Vermelho → Azul' },
  5: { hex: '#3b4cff', label: 'Degradê Vermelho → Azul' },
  6: { hex: '#3b4cff', label: 'Degradê Vermelho → Azul' },
};

export function getOfficialEventColor(
  _dayOfWeek?: string | number | null,
  _fallbackDate?: Date | string | null,
  _customColor?: string
): string {
  return OFFICIAL_EVENT_COLOR;
}

/**
 * Retorna janela oficial dos Interativos por dia da semana (0=Dom..6=Sáb)
 */
export function getInterativosWindowForDay(dayOfWeek: number): {
  isOpen: boolean;
  label: string;
  startHour: string;
  endHour: string;
  count: number;
  summary: string;
} {
  if (dayOfWeek === 5 || dayOfWeek === 6) {
    return {
      isOpen: true,
      label: '00h30 às 02h',
      startHour: '00:30',
      endHour: '02:00',
      count: 3,
      summary: '3 Interativos • 00h30 às 02h',
    };
  }
  if (dayOfWeek === 0) {
    return {
      isOpen: true,
      label: '20h30 às 22h',
      startHour: '20:30',
      endHour: '22:00',
      count: 3,
      summary: '3 Interativos • 20h30 às 22h',
    };
  }
  if (dayOfWeek === 1) {
    return {
      isOpen: true,
      label: '20h30 às 22h',
      startHour: '20:30',
      endHour: '22:00',
      count: 2,
      summary: '2 Interativos • 20h30 às 22h',
    };
  }
  return {
    isOpen: false,
    label: '',
    startHour: '',
    endHour: '',
    count: 0,
    summary: '',
  };
}

/**
 * Dias de funcionamento em ordem oficial começando pela SEXTA-FEIRA
 * Aberto apenas: Sexta, Sábado, Domingo e Segunda.
 * Sexta e Sábado: 21h às 05h (Entrada até 04h | R$50 site | R$60 balcão | Interativos 00h30 às 02h)
 * Domingo e Segunda: 16h às 23h (Entrada até 22h | R$40 site | R$50 balcão | Interativos 20h30 às 22h)
 */
export const OFFICIAL_OPERATION_DAYS: OfficialOperationDay[] = [
  {
    day: 'SEXTA',
    dayInt: 5,
    openText: '21H - 05H',
    entryLimitText: 'ENTRADA PERMITIDA ATÉ AS 04H',
    priceAdv: 'R$ 50,00',
    priceDoor: 'R$ 60,00',
    promo: 'NOVATOS R$ 45 (1º CADASTRO)',
    interativosHours: '00h30 às 02h',
    interativosCount: 3,
  },
  {
    day: 'SÁBADO',
    dayInt: 6,
    openText: '21H - 05H',
    entryLimitText: 'ENTRADA PERMITIDA ATÉ AS 04H',
    priceAdv: 'R$ 50,00',
    priceDoor: 'R$ 60,00',
    promo: 'NOVATOS R$ 45 (1º CADASTRO)',
    interativosHours: '00h30 às 02h',
    interativosCount: 3,
  },
  {
    day: 'DOMINGO',
    dayInt: 0,
    openText: '16H - 23H',
    entryLimitText: 'ENTRADA PERMITIDA ATÉ AS 22H',
    priceAdv: 'R$ 40,00',
    priceDoor: 'R$ 50,00',
    promo: 'FIRST TIME R$ 35 (16H ÀS 18H)',
    interativosHours: '20h30 às 22h',
    interativosCount: 3,
  },
  {
    day: 'SEGUNDA',
    dayInt: 1,
    openText: '16H - 23H',
    entryLimitText: 'ENTRADA PERMITIDA ATÉ AS 22H',
    priceAdv: 'R$ 40,00',
    priceDoor: 'R$ 50,00',
    promo: 'REPLAY VIP • FIRST TIME R$ 35 (16H-18H)',
    interativosHours: '20h30 às 22h',
    interativosCount: 2,
  },
];

/**
 * Dias fechados oficiais: Terça (2), Quarta (3) e Quinta (4)
 */
export const OFFICIAL_RADAR_CLOSED_DAYS: Record<number, boolean> = {
  0: false, // Domingo: Aberto 16h - 23h
  1: false, // Segunda: Aberto 16h - 23h
  2: true,  // Terça: Fechado
  3: true,  // Quarta: Fechado
  4: true,  // Quinta: Fechado
  5: false, // Sexta: Aberto 21h - 05h
  6: false, // Sábado: Aberto 21h - 05h
};

/**
 * Grade proporcional do Gráfico Interativo por dia da semana.
 * - Sexta (5) e Sábado (6): 21h às 05h com janela de Interativos (00h30 às 02h) destacada.
 * - Domingo (0) e Segunda (1): 16h às 23h com janela de Interativos (20h30 às 22h) destacada.
 * - Terça (2), Quarta (3) e Quinta (4): Fechado.
 */
const NIGHT_WEEKEND_RADAR: OfficialRadarSlot[] = [
  { time: '21h',   start_time: '21:00', end_time: '22:00', val: 21.0, lotacao: 8,  pct: 16, vibe: '✨ Abertura & Aquecimento' },
  { time: '22h',   start_time: '22:00', end_time: '23:00', val: 22.0, lotacao: 18, pct: 34, vibe: '🔥 Começou a animação' },
  { time: '23h',   start_time: '23:00', end_time: '00:00', val: 23.0, lotacao: 34, pct: 62, vibe: '🌡️ Clima esquentando' },
  { time: '00h',   start_time: '00:00', end_time: '00:30', val: 0.0,  lotacao: 46, pct: 80, vibe: '🥵 Casa cheia' },
  { time: '00h30', start_time: '00:30', end_time: '01:15', val: 0.5,  lotacao: 58, pct: 98, vibe: '⭐ Interativos em ação (00h30 às 02h)', isInterativos: true },
  { time: '01h15', start_time: '01:15', end_time: '02:00', val: 1.25, lotacao: 54, pct: 92, vibe: '⭐ Interativos em ação (00h30 às 02h)', isInterativos: true },
  { time: '02h',   start_time: '02:00', end_time: '03:00', val: 2.0,  lotacao: 40, pct: 70, vibe: '💥 Pista pegando fogo' },
  { time: '03h',   start_time: '03:00', end_time: '04:00', val: 3.0,  lotacao: 24, pct: 44, vibe: '🔥 Madrugada intensa' },
  { time: '04h',   start_time: '04:00', end_time: '05:00', val: 4.0,  lotacao: 12, pct: 22, vibe: '👋 Última hora • Entrada até 04h' },
];

const AFTERNOON_RADAR_SUN: OfficialRadarSlot[] = [
  { time: '16h',   start_time: '16:00', end_time: '17:00', val: 16.0, lotacao: 8,  pct: 16, vibe: '✨ Abertura • First Time R$35 (16h-18h)' },
  { time: '17h',   start_time: '17:00', end_time: '18:00', val: 17.0, lotacao: 18, pct: 34, vibe: '🔥 Começou a animação • First Time R$35' },
  { time: '18h',   start_time: '18:00', end_time: '19:00', val: 18.0, lotacao: 30, pct: 54, vibe: '🌡️ Temperatura subindo' },
  { time: '19h',   start_time: '19:00', end_time: '20:00', val: 19.0, lotacao: 42, pct: 74, vibe: '🥵 Tá quente o negócio' },
  { time: '20h',   start_time: '20:00', end_time: '20:30', val: 20.0, lotacao: 48, pct: 84, vibe: '💥 Casa cheia' },
  { time: '20h30', start_time: '20:30', end_time: '21:15', val: 20.5, lotacao: 56, pct: 98, vibe: '⭐ Interativos em ação (20h30 às 22h)', isInterativos: true },
  { time: '21h15', start_time: '21:15', end_time: '22:00', val: 21.25, lotacao: 50, pct: 88, vibe: '⭐ Interativos em ação (20h30 às 22h)', isInterativos: true },
  { time: '22h',   start_time: '22:00', end_time: '23:00', val: 22.0, lotacao: 22, pct: 40, vibe: '👋 Encerramento • Entrada até 22h' },
];

const AFTERNOON_RADAR_MON: OfficialRadarSlot[] = [
  { time: '16h',   start_time: '16:00', end_time: '17:00', val: 16.0, lotacao: 8,  pct: 16, vibe: '✨ Abertura • Replay VIP & First Time R$35' },
  { time: '17h',   start_time: '17:00', end_time: '18:00', val: 17.0, lotacao: 16, pct: 32, vibe: '🔥 Começou a animação • First Time R$35' },
  { time: '18h',   start_time: '18:00', end_time: '19:00', val: 18.0, lotacao: 28, pct: 52, vibe: '🌡️ Temperatura subindo' },
  { time: '19h',   start_time: '19:00', end_time: '20:00', val: 19.0, lotacao: 38, pct: 70, vibe: '🥵 Tá quente o negócio' },
  { time: '20h',   start_time: '20:00', end_time: '20:30', val: 20.0, lotacao: 45, pct: 82, vibe: '💥 Casa cheia' },
  { time: '20h30', start_time: '20:30', end_time: '21:15', val: 20.5, lotacao: 54, pct: 96, vibe: '⭐ Interativos em ação (20h30 às 22h)', isInterativos: true },
  { time: '21h15', start_time: '21:15', end_time: '22:00', val: 21.25, lotacao: 48, pct: 86, vibe: '⭐ Interativos em ação (20h30 às 22h)', isInterativos: true },
  { time: '22h',   start_time: '22:00', end_time: '23:00', val: 22.0, lotacao: 20, pct: 38, vibe: '👋 Encerramento • Entrada até 22h' },
];

export const OFFICIAL_RADAR_SCHEDULE: Record<number, OfficialRadarSlot[]> = {
  0: AFTERNOON_RADAR_SUN,
  1: AFTERNOON_RADAR_MON,
  2: [],
  3: [],
  4: [],
  5: NIGHT_WEEKEND_RADAR,
  6: NIGHT_WEEKEND_RADAR.map((slot) => ({
    ...slot,
    lotacao: Math.min(60, Math.round(slot.lotacao * 1.05)),
  })),
};

export const OFFICIAL_EVENTS: OfficialEventTemplate[] = (() => {
  const replayDates = buildDecToMarDates(1);
  const fri1Dates = buildDecToMarDates(5, [1, 5]);
  const fri2Dates = buildDecToMarDates(5, [2]);
  const fri3Dates = buildDecToMarDates(5, [3]);
  const fri4Dates = buildDecToMarDates(5, [4]);
  const sat1Dates = buildDecToMarDates(6, [1, 5]);
  const sat2Dates = buildDecToMarDates(6, [2]);
  const sat3Dates = buildDecToMarDates(6, [3]);
  const sat4Dates = buildDecToMarDates(6, [4]);
  const sun1Dates = buildDecToMarDates(0, [1, 5]);
  const sun2Dates = buildDecToMarDates(0, [2]);
  const sun3Dates = buildDecToMarDates(0, [3]);
  const sun4Dates = buildDecToMarDates(0, [4]);

  return [
    // 1. TODA SEGUNDA — REPLAY
    {
      id: 'official-replay',
      title: 'REPLAY',
      emoji: '🔄',
      category: 'semanal',
      frequencyType: 'semanal',
      dayOfWeek: '1',
      weekOfMonth: ['1', '2', '3', '4', '5'],
      infoFrequencia: 'Toda Segunda-Feira',
      specificDate: '',
      date: replayDates[0] || '2026-12-07',
      selectedDates: replayDates,
      startTime: '16:00',
      endTime: '23:00',
      entryLimit: '22:00',
      time: '16:00 às 23:00',
      priceAdvance: 40,
      priceDoor: 50,
      promo: 'Entrada VIP de quem veio na sexta, sábado ou domingo passado • First Time R$35 (16h às 18h)',
      desafio: '2 Interativos • 20h30 às 22h',
      interativosCount: 2,
      interativosSchedule: '20h30 às 22h',
      estimatedAudience: 42,
      color: OFFICIAL_DAY_EVENT_COLORS[1].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_884b841f3e5c48b3bc86655747e68593~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_884b841f3e5c48b3bc86655747e68593~mv2.jpg',
      description: 'O final de semana acabou, mas sempre dá para dar aquela aliviada gostosa no inicio da semana e começar a semana revigorado, venha encontrar machos sedentos para uma boa curtição, ideal para conhecer pessoas e o clube pela primeira vez e descobrir sua proposta de interação coletiva.',
      highlight: 'Entrada VIP de quem veio na sexta, sábado ou domingo passado.',
      audience: 'Homens safados, curiosos, idade variada e admiradores de encontros casuais.',
      publico: 'Homens safados, curiosos, idade variada e admiradores de encontros casuais.',
      hashtags: '#Cruising #FirstTimer #Curious #MaleBonding #Naturism',
      tags: '#Cruising #FirstTimer #Curious #MaleBonding #Naturism',
      dateTags: {},
    },

    // 2. 1ª SEXTA DO MÊS — MANO BLACK
    {
      id: 'official-mano-black',
      title: 'MANO BLACK',
      emoji: '🖤',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '5',
      weekOfMonth: ['1', '5'],
      infoFrequencia: '1ª Sexta-Feira do Mês',
      specificDate: '',
      date: fri1Dates[0] || '2026-12-04',
      selectedDates: fri1Dates,
      startTime: '21:00',
      endTime: '05:00',
      entryLimit: '04:00',
      time: '21:00 às 05:00',
      priceAdvance: 50,
      priceDoor: 60,
      promo: 'Homens de pele retinta ganham um kit consumação • Novatos R$45 (1º cadastro)',
      desafio: '3 Interativos • 00h30 às 02h',
      interativosCount: 3,
      interativosSchedule: '00h30 às 02h',
      estimatedAudience: 55,
      color: OFFICIAL_DAY_EVENT_COLORS[5].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_20118f572569466abce7aee72427e18d~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_20118f572569466abce7aee72427e18d~mv2.jpg',
      description: 'Para quem curte uma pele retinta e com muito sabor. Homens negros são o centro da atenção. A noite reúne homens negros e admiradores em um encontro marcado pela diversidade, representatividade, autoestima e liberdade de interação. Uma celebração da beleza masculina negra em um ambiente descontraído e sem julgamentos.',
      highlight: 'Homens de pele retinta ganham um kit consumação.',
      audience: 'Homens negros, retintos e admiradores da beleza negra.',
      publico: 'Homens negros, retintos e admiradores da beleza negra.',
      hashtags: '#BlackPride #BlackBeauty #BlackMen #MaleBeauty #Cruising',
      tags: '#BlackPride #BlackBeauty #BlackMen #MaleBeauty #Cruising',
      dateTags: {},
    },

    // 3. 2ª SEXTA DO MÊS — DEPÓSITO
    {
      id: 'official-deposito',
      title: 'DEPÓSITO',
      emoji: '💦',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '5',
      weekOfMonth: ['2'],
      infoFrequencia: '2ª Sexta-Feira do Mês',
      specificDate: '',
      date: fri2Dates[0] || '2026-12-11',
      selectedDates: fri2Dates,
      startTime: '21:00',
      endTime: '05:00',
      entryLimit: '04:00',
      time: '21:00 às 05:00',
      priceAdvance: 50,
      priceDoor: 60,
      promo: 'Novatos R$45 (primeiro cadastro)',
      desafio: '3 Interativos • 00h30 às 02h',
      interativosCount: 3,
      interativosSchedule: '00h30 às 02h',
      estimatedAudience: 56,
      color: OFFICIAL_DAY_EVENT_COLORS[5].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_f6a91c3c343e4b7fa7bfb64cab239d84~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_f6a91c3c343e4b7fa7bfb64cab239d84~mv2.jpg',
      description: 'Uma noite para quem gosta de revezamento de macho, entre os camões os nossos depósitos estarão lá para satisfazer qualquer um que vier, colocar pra fora e se aliviar. A noite traz uma proposta com dinâmicas de interação entre frequentadores voluntários, liberdade de expressão e uma atmosfera underground, sempre respeitando o consentimento e os limites individuais.',
      highlight: 'Dinâmicas coletivas com participantes voluntários a ser depósito.',
      audience: 'Submissos depósitos, frequentadores desinibidos e fetichistas.',
      publico: 'Submissos depósitos, frequentadores desinibidos e fetichistas.',
      hashtags: '#GroupPlay #Kink #Voyeur #Exhibitionism #Underground',
      tags: '#GroupPlay #Kink #Voyeur #Exhibitionism #Underground',
      dateTags: {},
    },

    // 4. 3ª SEXTA DO MÊS — GULOSO
    {
      id: 'official-guloso',
      title: 'GULOSO',
      emoji: '🍑',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '5',
      weekOfMonth: ['3'],
      infoFrequencia: '3ª Sexta-Feira do Mês',
      specificDate: '',
      date: fri3Dates[0] || '2026-12-18',
      selectedDates: fri3Dates,
      startTime: '21:00',
      endTime: '05:00',
      entryLimit: '04:00',
      time: '21:00 às 05:00',
      priceAdvance: 50,
      priceDoor: 60,
      promo: 'Novatos R$45 (primeiro cadastro)',
      desafio: '3 Interativos • 00h30 às 02h',
      interativosCount: 3,
      interativosSchedule: '00h30 às 02h',
      estimatedAudience: 54,
      color: OFFICIAL_DAY_EVENT_COLORS[5].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_c4e24fa3f9e74479ac0825243ad2f8c4~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_c4e24fa3f9e74479ac0825243ad2f8c4~mv2.jpg',
      description: 'Uma noite para explorar possibilidades, fantasias e o universo fetichista. A noite promove o encontro entre daddies e twinks, em uma atmosfera descontraída, acolhedora e livre de julgamentos.',
      highlight: 'Encontro entre diferentes gerações de homens adultos, com destaque para a comunidade daddy e twink.',
      audience: 'Jovens adultos, twinks, daddies, curiosos e novos frequentadores.',
      publico: 'Jovens adultos, twinks, daddies, curiosos e novos frequentadores.',
      hashtags: '#Daddy #Twink #FirstTimer #Curious #OpenMinded',
      tags: '#Daddy #Twink #FirstTimer #Curious #OpenMinded',
      dateTags: {},
    },

    // 5. 4ª SEXTA DO MÊS — NO SIGILO
    {
      id: 'official-no-sigilo',
      title: 'NO SIGILO',
      emoji: '⛓️',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '5',
      weekOfMonth: ['4'],
      infoFrequencia: '4ª Sexta-Feira do Mês',
      specificDate: '',
      date: fri4Dates[0] || '2026-12-25',
      selectedDates: fri4Dates,
      startTime: '21:00',
      endTime: '05:00',
      entryLimit: '04:00',
      time: '21:00 às 05:00',
      priceAdvance: 50,
      priceDoor: 60,
      promo: 'Novatos R$45 (primeiro cadastro)',
      desafio: '3 Interativos • 00h30 às 02h',
      interativosCount: 3,
      interativosSchedule: '00h30 às 02h',
      estimatedAudience: 52,
      color: OFFICIAL_DAY_EVENT_COLORS[5].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_ef4565e9495340e4b31022d6264e19e4~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_ef4565e9495340e4b31022d6264e19e4~mv2.jpg',
      description: 'Para quem curte aquele clima na encolha e muita pegação no sigilo, dedicado aos curiosos, bi e héteros que querem experimentar algo novo, a privacidade e a liberdade de explorar seus interesses longe da exposição cotidiana. Uma noite intimista para homens reservados, curiosos, admiradores do voyeurismo e de encontros discretos.',
      highlight: 'Anonimato, o mistério e a privacidade.',
      audience: 'Homens discretos, casados, bissexuais, curiosos, maduros e voyeurs.',
      publico: 'Homens discretos, casados, bissexuais, curiosos, maduros e voyeurs.',
      hashtags: '#Discreet #LowProfile #Married #BiCurious #Voyeur #Daddy',
      tags: '#Discreet #LowProfile #Married #BiCurious #Voyeur #Daddy',
      dateTags: {},
    },

    // 6. 1º SÁBADO DO MÊS — MACHOLOKO
    {
      id: 'official-macholoko',
      title: 'MACHOLOKO',
      emoji: '🔥',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '6',
      weekOfMonth: ['1', '5'],
      infoFrequencia: '1º Sábado do Mês',
      specificDate: '',
      date: sat1Dates[0] || '2026-12-05',
      selectedDates: sat1Dates,
      startTime: '21:00',
      endTime: '05:00',
      entryLimit: '04:00',
      time: '21:00 às 05:00',
      priceAdvance: 50,
      priceDoor: 60,
      promo: 'Novatos R$45 (primeiro cadastro)',
      desafio: '3 Interativos • 00h30 às 02h',
      interativosCount: 3,
      interativosSchedule: '00h30 às 02h',
      estimatedAudience: 68,
      color: OFFICIAL_DAY_EVENT_COLORS[6].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg',
      description: 'A edição mais intensa, irreverente e selvagem do calendário do Upgrade Club. A noite é para quem quer uma pegada bruta, atitude e liberdade para expressar suas fantasias. Uma noite de personalidade underground, onde diferentes comunidades fetichistas se encontram em uma atmosfera sem tabus, mas com respeito aos limites de cada participante.',
      highlight: 'Encontro de diferentes comunidades fetichistas em uma edição de temática selvagem e underground.',
      audience: 'Homens desinibidos, fetichistas, admiradores da masculinidade e da cultura underground.',
      publico: 'Homens desinibidos, fetichistas, admiradores da masculinidade e da cultura underground.',
      hashtags: '#Rough #Kink #Masc #Pig #Leather #Underground #BDSM',
      tags: '#Rough #Kink #Masc #Pig #Leather #Underground #BDSM',
      dateTags: {},
    },

    // 7. 2º SÁBADO DO MÊS — MEGA MILK
    {
      id: 'official-mega-milk',
      title: 'MEGA MILK',
      emoji: '🥛',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '6',
      weekOfMonth: ['2'],
      infoFrequencia: '2º Sábado do Mês',
      specificDate: '',
      date: sat2Dates[0] || '2026-12-12',
      selectedDates: sat2Dates,
      startTime: '21:00',
      endTime: '05:00',
      entryLimit: '04:00',
      time: '21:00 às 05:00',
      priceAdvance: 50,
      priceDoor: 60,
      promo: 'Novatos R$45 (primeiro cadastro)',
      desafio: '3 Interativos • 00h30 às 02h',
      interativosCount: 3,
      interativosSchedule: '00h30 às 02h',
      estimatedAudience: 66,
      color: OFFICIAL_DAY_EVENT_COLORS[6].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_b492c3b4949345cc86a7195f6092d712~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_b492c3b4949345cc86a7195f6092d712~mv2.jpg',
      description: 'A noite clássica do clube a Milk agora é mega, marcada pelo duplo sentido, e muito leite direto da fonte para quem quer se esbaldar e se afogar com tanto leite sem frescura. A noite dos mamíferos mais safados em busca do seu gole para se alimentar em um ambiente adulto e sem julgamentos.',
      highlight: 'Leite farto e sem julgamentos para quem tem sede de proteína.',
      audience: 'Admiradores da cultura kink, fetichistas, frequentadores desinibidos e curiosos.',
      publico: 'Admiradores da cultura kink, fetichistas, frequentadores desinibidos e curiosos.',
      hashtags: '#MilkTheme #Kink #Pig #GroupPlay #Exhibitionism',
      tags: '#MilkTheme #Kink #Pig #GroupPlay #Exhibitionism',
      dateTags: {},
    },

    // 8. 3º SÁBADO DO MÊS — TESTOSTERONA
    {
      id: 'official-testosterona',
      title: 'TESTOSTERONA',
      emoji: '💪',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '6',
      weekOfMonth: ['3'],
      infoFrequencia: '3º Sábado do Mês',
      specificDate: '',
      date: sat3Dates[0] || '2026-12-19',
      selectedDates: sat3Dates,
      startTime: '21:00',
      endTime: '05:00',
      entryLimit: '04:00',
      time: '21:00 às 05:00',
      priceAdvance: 50,
      priceDoor: 60,
      promo: 'Novatos R$45 (primeiro cadastro)',
      desafio: '3 Interativos • 00h30 às 02h',
      interativosCount: 3,
      interativosSchedule: '00h30 às 02h',
      estimatedAudience: 65,
      color: OFFICIAL_DAY_EVENT_COLORS[6].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_b4dc28b2a5c44268b8099fa9708a3363~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_b4dc28b2a5c44268b8099fa9708a3363~mv2.jpg',
      description: 'O clima de masculinidade em sua expressão mais natural. Homens peludos, barbudos, suados, com visual despojado e admiradores dos aromas corporais encontram aqui uma atmosfera de energia bruta. A noite valoriza a estética masculina, os corpos naturais e o universo dos fetiches sensoriais.',
      highlight: 'Encontro dos admiradores de pelos, suor, aromas corporais e estética masculina natural.',
      audience: 'Homens peludos, barbudos, bears, esportistas, admiradores de suor e público pig.',
      publico: 'Homens peludos, barbudos, bears, esportistas, admiradores de suor e público pig.',
      hashtags: '#Hairy #Furry #Armpit #Sweat #Musk #Masc #SportGear #Pig',
      tags: '#Hairy #Furry #Armpit #Sweat #Musk #Masc #SportGear #Pig',
      dateTags: {},
    },

    // 9. 4º SÁBADO DO MÊS — A MEIA LUZ
    {
      id: 'official-a-meia-luz',
      title: 'A MEIA LUZ',
      emoji: '😈',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '6',
      weekOfMonth: ['4'],
      infoFrequencia: '4º Sábado do Mês',
      specificDate: '',
      date: sat4Dates[0] || '2026-12-26',
      selectedDates: sat4Dates,
      startTime: '21:00',
      endTime: '05:00',
      entryLimit: '04:00',
      time: '21:00 às 05:00',
      priceAdvance: 50,
      priceDoor: 60,
      promo: 'Novatos R$45 (primeiro cadastro)',
      desafio: '3 Interativos • 00h30 às 02h',
      interativosCount: 3,
      interativosSchedule: '00h30 às 02h',
      estimatedAudience: 64,
      color: OFFICIAL_DAY_EVENT_COLORS[6].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_8404cf2de0354ea2b1bc43292c9aa592~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_8404cf2de0354ea2b1bc43292c9aa592~mv2.jpg',
      description: 'Aquele clima com meia luz e muita pegação nos cantos. A noite reúne machos que curtem esse clima misterioso e grupal sem saber direito quem é mas vai pelo tesão e nas experiências sensoriais. Uma atmosfera envolvente, reservada e aberta à diversidade de interesses fetichistas.',
      highlight: 'Ambientação com iluminação reduzida, valorizando o mistério e as experiências sensoriais.',
      audience: 'Voyeurs, admiradores de BDSM, homens discretos, fetichistas e curiosos.',
      publico: 'Voyeurs, admiradores de BDSM, homens discretos, fetichistas e curiosos.',
      hashtags: '#Darkroom #Voyeur #Blindfold #Masks #SensoryPlay #BDSM #Kink',
      tags: '#Darkroom #Voyeur #Blindfold #Masks #SensoryPlay #BDSM #Kink',
      dateTags: {},
    },

    // 10. 1º DOMINGO DO MÊS — XXL
    {
      id: 'official-xxl',
      title: 'XXL',
      emoji: '🍆',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '0',
      weekOfMonth: ['1', '5'],
      infoFrequencia: '1º Domingo do Mês',
      specificDate: '',
      date: sun1Dates[0] || '2026-12-06',
      selectedDates: sun1Dates,
      startTime: '16:00',
      endTime: '23:00',
      entryLimit: '22:00',
      time: '16:00 às 23:00',
      priceAdvance: 40,
      priceDoor: 50,
      promo: 'First Time R$35 (16h às 18h)',
      desafio: '3 Interativos • 20h30 às 22h',
      interativosCount: 3,
      interativosSchedule: '20h30 às 22h',
      estimatedAudience: 52,
      color: OFFICIAL_DAY_EVENT_COLORS[0].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_a5106f5789bc43f08ea9bf3058f0542c~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_a5106f5789bc43f08ea9bf3058f0542c~mv2.jpg',
      description: 'Pra quem gosta de um dotadão, as proporções e os atributos masculinos. A noite reúne homens confiantes, desinibidos e admiradores de um dotadão em um domingo descontraído, marcado pela diversidade corporal e pela liberdade de interação entre os frequentadores.',
      highlight: 'Encontro de dotados famintos e à diversidade corporal.',
      audience: 'Homens bem-dotados, admiradores da temática XXL e frequentadores desinibidos.',
      publico: 'Homens bem-dotados, admiradores da temática XXL e frequentadores desinibidos.',
      hashtags: '#XXL #BodyConfidence #MaleBeauty #Exhibitionism #Voyeur',
      tags: '#XXL #BodyConfidence #MaleBeauty #Exhibitionism #Voyeur',
      dateTags: {},
    },

    // 11. 2º DOMINGO DO MÊS — EXAGERO
    {
      id: 'official-exagero',
      title: 'EXAGERO',
      emoji: '🍌',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '0',
      weekOfMonth: ['2'],
      infoFrequencia: '2º Domingo do Mês',
      specificDate: '',
      date: sun2Dates[0] || '2026-12-13',
      selectedDates: sun2Dates,
      startTime: '16:00',
      endTime: '23:00',
      entryLimit: '22:00',
      time: '16:00 às 23:00',
      priceAdvance: 40,
      priceDoor: 50,
      promo: 'First Time R$35 (16h às 18h)',
      desafio: '3 Interativos • 20h30 às 22h',
      interativosCount: 3,
      interativosSchedule: '20h30 às 22h',
      estimatedAudience: 50,
      color: OFFICIAL_DAY_EVENT_COLORS[0].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_ca93ac1577154d37b23bae23f7ad2a44~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_ca93ac1577154d37b23bae23f7ad2a44~mv2.jpg',
      description: 'Para quem gosta de intensidade, diversidade e de fugir do convencional. O EXAGERO é um domingo que reúne diferentes perfis, estilos e comunidades fetichistas em uma única edição. Uma oportunidade para conhecer novas pessoas, experimentar outras formas de socialização e aproveitar a liberdade de um ambiente sem julgamentos.',
      highlight: 'Encontro multicultural de diferentes tribos e comunidades fetichistas do clube.',
      audience: 'Fetichistas diversos, homens desinibidos, casais, maduros e curiosos.',
      publico: 'Fetichistas diversos, homens desinibidos, casais, maduros e curiosos.',
      hashtags: '#Kink #GroupPlay #Pig #BDSM #OpenMinded #Cruising',
      tags: '#Kink #GroupPlay #Pig #BDSM #OpenMinded #Cruising',
      dateTags: {},
    },

    // 12. 3º DOMINGO DO MÊS — ELITE BOYS
    {
      id: 'official-elite-boys',
      title: 'ELITE BOYS',
      emoji: '🩲',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '0',
      weekOfMonth: ['3'],
      infoFrequencia: '3º Domingo do Mês',
      specificDate: '',
      date: sun3Dates[0] || '2026-12-20',
      selectedDates: sun3Dates,
      startTime: '16:00',
      endTime: '23:00',
      entryLimit: '22:00',
      time: '16:00 às 23:00',
      priceAdvance: 40,
      priceDoor: 50,
      promo: 'First Time R$35 (16h às 18h)',
      desafio: '3 Interativos • 20h30 às 22h',
      interativosCount: 3,
      interativosSchedule: '20h30 às 22h',
      estimatedAudience: 52,
      color: OFFICIAL_DAY_EVENT_COLORS[0].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_c4e24fa3f9e74479ac0825243ad2f8c4~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_c4e24fa3f9e74479ac0825243ad2f8c4~mv2.jpg',
      description: 'Um encontro digno do Olimpo. O ELITE BOYS celebra a beleza masculina, os homens de presença marcante, os corpos grandes, fortes, peludos e bem cuidados. Uma edição voltada aos admiradores da estética masculina e das diferentes expressões de beleza, confiança e virilidade.',
      highlight: 'Celebração da beleza masculina, com destaque para homens de porte físico marcante.',
      audience: 'Homens musculosos, malhados, bears, daddies, homens peludos e admiradores.',
      publico: 'Homens musculosos, malhados, bears, daddies, homens peludos e admiradores.',
      hashtags: '#Muscle #MuscleBear #Hunk #Daddy #Hairy #GymBody #MaleBeauty',
      tags: '#Muscle #MuscleBear #Hunk #Daddy #Hairy #GymBody #MaleBeauty',
      dateTags: {},
    },

    // 13. 4º DOMINGO DO MÊS — DOT/ADÕES
    {
      id: 'official-dot-adoes',
      title: 'DOT/ADÕES',
      emoji: '🐎',
      category: 'mensal',
      frequencyType: 'mensal',
      dayOfWeek: '0',
      weekOfMonth: ['4'],
      infoFrequencia: '4º Domingo do Mês',
      specificDate: '',
      date: sun4Dates[0] || '2026-12-27',
      selectedDates: sun4Dates,
      startTime: '16:00',
      endTime: '23:00',
      entryLimit: '22:00',
      time: '16:00 às 23:00',
      priceAdvance: 40,
      priceDoor: 50,
      promo: 'First Time R$35 (16h às 18h)',
      desafio: '3 Interativos • 20h30 às 22h',
      interativosCount: 3,
      interativosSchedule: '20h30 às 22h',
      estimatedAudience: 50,
      color: OFFICIAL_DAY_EVENT_COLORS[0].hex,
      imageUrl: 'https://static.wixstatic.com/media/02c8e0_ece7b92b62364490a6c824dcd05d6bfd~mv2.jpg',
      socialShareImage: 'https://static.wixstatic.com/media/02c8e0_ece7b92b62364490a6c824dcd05d6bfd~mv2.jpg',
      description: 'Uma noite de virilidade e homens cavalos. A noite é dedicada aos admiradores dos homens de porte robusto, estilo másculo, personalidade intensa e visual naturalmente masculino. Uma edição com identidade própria, que reúne diferentes expressões de força, confiança e beleza corporal.',
      highlight: 'Encontro temático dedicado aos homens bem-dotados, robustos e de presença marcante.',
      audience: 'Homens bem-dotados, robustos, peludos, barbudos e admiradores da estética máscula.',
      publico: 'Homens bem-dotados, robustos, peludos, barbudos e admiradores da estética máscula.',
      hashtags: '#Hung #XXL #Masc #Rough #Hairy #Daddy #Hunk',
      tags: '#Hung #XXL #Masc #Rough #Hairy #Daddy #Hunk',
      dateTags: {},
    },
  ];
})();

/**
 * Filtra documentos placeholder do Firestore (`_init`, `_schema_init`) e retorna
 * a lista oficial de eventos se a coleção ainda não possuir eventos reais salvos.
 */
export function resolveEventsWithOfficialFallback(dbEvents: any[]): any[] {
  const realEvents = (Array.isArray(dbEvents) ? dbEvents : []).filter(
    (ev) => ev && ev.id !== '_init' && ev.id !== '_schema_init' && ev.title
  );
  const base = realEvents.length > 0 ? realEvents : OFFICIAL_EVENTS;
  return base.map((ev) => ({
    ...ev,
    color: getOfficialEventColor(ev.dayOfWeek, ev.date || ev.specificDate, ev.color),
  }));
}
