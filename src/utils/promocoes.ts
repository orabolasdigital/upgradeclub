export interface ReplayVipRecord {
  id: string;
  code: string;
  promoId: 'promo_replay';
  promoNome: string;
  title: string;
  eventTitle: string;
  validMondayYMD: string; // YYYY-MM-DD (a próxima segunda-feira)
  validade: string; // DD/MM/YYYY
  validadeISO: string; // YYYY-MM-DDT23:59:59-03:00
  status: 'Ativo' | 'Utilizado' | 'Expirado';
  origemEvento: string;
  origemCanal: 'site' | 'balcao';
  grantedAt: string;
  usedAt?: string;
  diasValidos: string[];
}

export interface OfficialPromotion {
  id: string;
  key: string;
  order: number;
  nome: string;
  nomePDV: string;
  tag: string;
  destaque?: boolean;
  descricao: string;
  descricaoPDV: string;
  destaqueHtml?: string;
  icon: string;
  color: string;
  buttonText: string;
  buttonLink: string;
  status: 'Ativa' | 'Inativa';
  tipo: 'Recorrencia' | 'Balcao' | 'Voucher' | 'Cortesia' | 'Pontos' | 'Experiencia';
  valor: number;
  creditoConcedido: number;
  diasDisponiveis: string[];
  eventosDisponiveis: string[];
  horarioInicio: string;
  horarioFim: string;
  itensAutomaticos: string[];
  tipoDesconto: string;
  observacoes: string;
  regras?: Record<string, any>;
  beneficio?: Record<string, any>;
}

/**
 * Retorna YYYY-MM-DD no fuso oficial de São Paulo (America/Sao_Paulo).
 */
export function getSaoPauloYMD(input?: Date | string | null): string {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const date = input ? new Date(input) : new Date();
  if (isNaN(date.getTime())) {
    return getSaoPauloYMD(new Date());
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

/**
 * Retorna a hora atual (0-23) no fuso de São Paulo.
 */
export function getSaoPauloHour(date: Date = new Date()): number {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    hour12: false,
  }).format(date);
  return parseInt(hourStr, 10) || date.getHours();
}

/**
 * Retorna o dia da semana (0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb)
 * para uma data YYYY-MM-DD ou Date em São Paulo.
 */
export function getSaoPauloDayOfWeek(input?: Date | string | null): number {
  const ymd = getSaoPauloYMD(input);
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
}

/**
 * Verifica se a data cai em Sexta (5), Sábado (6) ou Domingo (0) — dias que geram VIP Replay.
 */
export function isReplayQualifyingDay(input?: Date | string | null): boolean {
  const dow = getSaoPauloDayOfWeek(input);
  return dow === 5 || dow === 6 || dow === 0;
}

/**
 * Para uma compra/entrada em Sexta, Sábado ou Domingo, calcula o YYYY-MM-DD da próxima Segunda-feira.
 * Sexta -> +3 dias | Sábado -> +2 dias | Domingo -> +1 dia.
 * Se não for Sexta, Sábado ou Domingo, retorna null.
 */
export function getNextReplayMondayYMD(input?: Date | string | null): string | null {
  const ymd = getSaoPauloYMD(input);
  const [y, m, d] = ymd.split('-').map(Number);
  const base = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dow = base.getUTCDay();

  let addDays = 0;
  if (dow === 5) addDays = 3; // Sexta -> Segunda
  else if (dow === 6) addDays = 2; // Sábado -> Segunda
  else if (dow === 0) addDays = 1; // Domingo -> Segunda
  else return null;

  base.setUTCDate(base.getUTCDate() + addDays);
  const ry = base.getUTCFullYear();
  const rm = String(base.getUTCMonth() + 1).padStart(2, '0');
  const rd = String(base.getUTCDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function formatYMDToBR(ymd: string): string {
  if (!ymd) return '';
  if (ymd.includes('/')) return ymd;
  const parts = ymd.split('-');
  if (parts.length !== 3) return ymd;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function isVoucherStatusActive(status: any): boolean {
  const s = String(status || '').toLowerCase().trim();
  return s === 'ativo' || s === 'disponível' || s === 'disponivel';
}

/**
 * Extrai o benefício Replay VIP ativo e dentro da validade (não expirado) do cadastro do cliente.
 * Se já passou da segunda-feira válida (todayYMD > validMondayYMD), retorna null (expirado).
 */
export function getActiveReplayVip(crmContact: any, now: Date = new Date()): ReplayVipRecord | null {
  if (!crmContact) return null;
  const todayYMD = getSaoPauloYMD(now);

  // 1. Checar campo estruturado replayVip
  if (crmContact.replayVip && crmContact.replayVip.validMondayYMD) {
    const rv = crmContact.replayVip;
    if (isVoucherStatusActive(rv.status) && rv.validMondayYMD >= todayYMD) {
      return {
        ...rv,
        promoId: 'promo_replay',
        status: 'Ativo',
        validade: rv.validade || formatYMDToBR(rv.validMondayYMD),
      };
    }
  }

  // 2. Fallback: checar array vouchers
  if (Array.isArray(crmContact.vouchers)) {
    const found = crmContact.vouchers.find((v: any) => {
      if (!v) return false;
      const isReplay =
        v.promoId === 'promo_replay' ||
        String(v.promoNome || v.title || v.eventTitle || '').toUpperCase().includes('REPLAY');
      if (!isReplay || !isVoucherStatusActive(v.status)) return false;

      let mondayYMD = v.validMondayYMD || '';
      if (!mondayYMD && v.validade) {
        const valStr = String(v.validade).trim();
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(valStr)) {
          const [dd, mm, yyyy] = valStr.split('/');
          mondayYMD = `${yyyy}-${mm}-${dd}`;
        } else if (/^\d{4}-\d{2}-\d{2}/.test(valStr)) {
          mondayYMD = valStr.slice(0, 10);
        }
      }
      return Boolean(mondayYMD && mondayYMD >= todayYMD);
    });

    if (found) {
      let mondayYMD = found.validMondayYMD || '';
      if (!mondayYMD && found.validade) {
        const valStr = String(found.validade).trim();
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(valStr)) {
          const [dd, mm, yyyy] = valStr.split('/');
          mondayYMD = `${yyyy}-${mm}-${dd}`;
        } else if (/^\d{4}-\d{2}-\d{2}/.test(valStr)) {
          mondayYMD = valStr.slice(0, 10);
        }
      }
      return {
        id: found.id || `REPLAY_${mondayYMD}`,
        code: found.code || `REPLAY-${mondayYMD.replace(/-/g, '')}`,
        promoId: 'promo_replay',
        promoNome: 'REPLAY',
        title: found.title || 'VIP Replay, Segunda-feira',
        eventTitle: found.eventTitle || 'VIP Replay, Segunda-feira',
        validMondayYMD: mondayYMD,
        validade: formatYMDToBR(mondayYMD),
        validadeISO: `${mondayYMD}T23:59:59-03:00`,
        status: 'Ativo',
        origemEvento: found.origemEvento || 'Evento Fim de Semana',
        origemCanal: found.origemCanal || 'site',
        grantedAt: found.grantedAt || found.createdAt || found.emissao || new Date().toISOString(),
        diasValidos: ['Segunda'],
      };
    }
  }

  return null;
}

/**
 * Retorna true se o Replay VIP pode ser utilizado HOJE (exatamente na Segunda-feira válida).
 */
export function isReplayUsableToday(replay: ReplayVipRecord | null, now: Date = new Date()): boolean {
  if (!replay || replay.status !== 'Ativo') return false;
  const todayYMD = getSaoPauloYMD(now);
  return todayYMD === replay.validMondayYMD;
}

/**
 * Monta o registro Replay VIP padronizado para uma determinada segunda-feira.
 */
export function buildReplayVipRecord(params: {
  cpfOrDoc?: string;
  validMondayYMD: string;
  origemEvento?: string;
  origemCanal: 'site' | 'balcao';
}): ReplayVipRecord {
  const digits = String(params.cpfOrDoc || '').replace(/\D/g, '');
  const suffix = digits.length >= 3 ? digits.slice(0, 3) : String(Math.floor(100 + Math.random() * 900));
  const compactDate = params.validMondayYMD.replace(/-/g, '').slice(2); // YYMMDD
  const code = `REPLAY-${compactDate}-${suffix}`;
  const validadeBR = formatYMDToBR(params.validMondayYMD);

  return {
    id: `REPLAY_${params.validMondayYMD}`,
    code,
    promoId: 'promo_replay',
    promoNome: 'REPLAY',
    title: `VIP Replay, Segunda (${validadeBR})`,
    eventTitle: `VIP Replay, Segunda (${validadeBR})`,
    validMondayYMD: params.validMondayYMD,
    validade: validadeBR,
    validadeISO: `${params.validMondayYMD}T23:59:59-03:00`,
    status: 'Ativo',
    origemEvento: params.origemEvento || 'Evento de Fim de Semana',
    origemCanal: params.origemCanal,
    grantedAt: new Date().toISOString(),
    diasValidos: ['Segunda'],
  };
}

/**
 * Mantém a regra NÃO CUMULATIVA do Replay no array vouchers do cliente:
 * substitui qualquer Replay ativo/expirado da mesma segunda ou anterior, preservando históricos utilizados.
 */
export function upsertNonCumulativeReplayVoucher(existingVouchers: any[], newReplay: ReplayVipRecord): any[] {
  const list = Array.isArray(existingVouchers) ? existingVouchers : [];
  const filtered = list.filter((v: any) => {
    if (!v) return false;
    const isReplay =
      v.promoId === 'promo_replay' ||
      String(v.promoNome || v.title || '').toUpperCase().includes('REPLAY');
    if (!isReplay) return true;
    // Mantém apenas registros já utilizados de outras datas para histórico
    if (String(v.status || '').toLowerCase() === 'utilizado' && v.validMondayYMD !== newReplay.validMondayYMD) {
      return true;
    }
    return false;
  });

  return [newReplay, ...filtered];
}

/**
 * As 7 promoções oficiais vigentes do Upgrade Club na ordem exata de exibição:
 * Destaque topo:
 *   1. Replay (EM EVIDÊNCIA / DESTAQUE)
 * Linha 1 (ao lado):
 *   2. Novatos
 *   3. First Time
 *   4. Upgrade Boy
 * Linha 2:
 *   5. VIP Niver
 *   6. Junte e Ganhe
 *   7. Top Membro
 */
export function getOfficialPromotions(wppNum: string = '5511963517102'): OfficialPromotion[] {
  const cleanWpp = (wppNum || '5511963517102').replace(/\D/g, '');

  return [
    {
      id: 'promo_replay',
      key: 'replay',
      order: 1,
      nome: 'Replay',
      nomePDV: 'REPLAY',
      tag: '🔥 DESTAQUE • VIP NA SEGUNDA',
      destaque: true,
      descricao:
        'Comprou ingresso pelo site ou no balcão (com cadastro) para Sexta, Sábado ou Domingo? Você ganha automaticamente 1 entrada VIP para curtir a próxima Segunda-feira! O benefício entra automaticamente no seu cadastro, você recebe confirmação por e-mail e ao chegar na segunda já estará liberado no balcão. Não cumulativo, válido apenas para a próxima segunda-feira.',
      descricaoPDV:
        'Automático para quem comprou ingresso (site ou balcão) em Sexta, Sábado ou Domingo: 1 VIP na próxima Segunda-feira (não cumulativo, expira após a segunda).',
      icon: 'arrows-clockwise',
      color: '#d10a0a',
      buttonText: 'Ver meu VIP Replay',
      buttonLink: '/clientes',
      status: 'Ativa',
      tipo: 'Recorrencia',
      valor: 0,
      creditoConcedido: 0,
      diasDisponiveis: ['Segunda'],
      eventosDisponiveis: [],
      horarioInicio: '',
      horarioFim: '',
      itensAutomaticos: [],
      tipoDesconto: 'Isencao',
      observacoes:
        'Automático no cadastro + e-mail enviado após compra (site ou balcão) em Sex/Sáb/Dom. Válido exclusivamente na próxima Segunda-feira. Não cumulativo.',
      regras: {
        diasQualificadores: ['Sexta', 'Sábado', 'Domingo'],
        diaUso: 'Segunda',
        cumulativo: false,
      },
      beneficio: {
        tipo: 'Ingresso VIP Segunda-feira',
        diasValidos: ['Segunda'],
      },
    },
    {
      id: 'promo_novatos',
      key: 'novatos',
      order: 2,
      nome: 'Novatos',
      nomePDV: 'NOVATOS',
      tag: '🆕 ENTRADA R$ 45 • SEX E SÁB',
      descricao:
        'Entrada promocional de R$ 45 às Sextas-feiras e Sábados, exclusiva para quem ainda não possui cadastro nem pelo site e nem no balcão PDV (primeiro cadastro da pessoa). Não cumulativa com outras promoções.',
      descricaoPDV:
        'Entrada promocional de R$ 45 às Sextas e Sábados. Exclusivo para primeiro cadastro (sem cadastro prévio no site ou no balcão PDV).',
      icon: 'user-plus',
      color: '#3B82F6',
      buttonText: 'Consultar no WhatsApp',
      buttonLink: `https://wa.me/${cleanWpp}?text=${encodeURIComponent(
        'Oi, gostaria de informações sobre a entrada promocional Novatos (R$ 45) de sexta e sábado.'
      )}`,
      status: 'Ativa',
      tipo: 'Balcao',
      valor: 45,
      creditoConcedido: 0,
      diasDisponiveis: ['Sexta', 'Sábado'],
      eventosDisponiveis: [],
      horarioInicio: '',
      horarioFim: '',
      itensAutomaticos: [],
      tipoDesconto: 'ValorFixo',
      observacoes:
        'Válido apenas às Sextas e Sábados para clientes sem cadastro prévio (nem site, nem balcão PDV).',
    },
    {
      id: 'promo_first_time',
      key: 'first_time',
      order: 3,
      nome: 'First Time',
      nomePDV: 'FIRST TIME',
      tag: '⚡ ENTRADA R$ 35 • DOM E SEG',
      descricao:
        'Chegue cedo aos Domingos e Segundas-feiras, das 16h às 18h (2 horas de duração), e pague apenas R$ 35 na entrada fazendo o cadastro direto no balcão. Por ser ingresso promocional reduzido, não acumula com outras promoções.',
      descricaoPDV:
        'Entrada promocional de R$ 35 aos Domingos e Segundas-feiras, das 16h às 18h (2h de duração), com cadastro direto no balcão.',
      icon: 'lightning',
      color: '#F59E0B',
      buttonText: 'Consultar promoção',
      buttonLink: `https://wa.me/${cleanWpp}?text=${encodeURIComponent(
        'Oi, gostaria de consultar a promoção First Time (R$ 35, domingos e segundas das 16h às 18h).'
      )}`,
      status: 'Ativa',
      tipo: 'Balcao',
      valor: 35,
      creditoConcedido: 0,
      diasDisponiveis: ['Domingo', 'Segunda'],
      eventosDisponiveis: [],
      horarioInicio: '16:00',
      horarioFim: '18:00',
      itensAutomaticos: [],
      tipoDesconto: 'ValorFixo',
      observacoes:
        'Válida apenas aos Domingos e Segundas-feiras das 16h às 18h, com cadastro direto no balcão.',
    },
    {
      id: 'promo_upgrade_boy',
      key: 'upgrade_boy',
      order: 4,
      nome: 'Upgrade Boy',
      nomePDV: 'UPGRADE BOY',
      tag: '👑 INTERATIVO COM CACHÊ',
      descricao:
        'Quer ser o interativo da noite no Upgrade Club e ainda ganhar cachê? A seleção é divulgada em todas as nossas redes sociais e o cadastro deve ser feito diretamente pelo nosso WhatsApp oficial.',
      descricaoPDV:
        'Interativo da noite selecionado via cadastro no WhatsApp com direito a entrada liberada e cachê combinado.',
      icon: 'crown',
      color: '#A855F7',
      buttonText: 'Cadastrar via WhatsApp',
      buttonLink: `https://wa.me/${cleanWpp}?text=${encodeURIComponent(
        'Oi! Quero fazer meu cadastro para o Upgrade Boy e participar como interativo da noite.'
      )}`,
      status: 'Ativa',
      tipo: 'Experiencia',
      valor: 0,
      creditoConcedido: 0,
      diasDisponiveis: ['Segunda', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
      eventosDisponiveis: [],
      horarioInicio: '',
      horarioFim: '',
      itensAutomaticos: [],
      tipoDesconto: 'Experiencia',
      observacoes: 'Cadastro obrigatório via WhatsApp oficial para atuar como interativo da noite (com cachê).',
    },
    {
      id: 'promo_vip_niver',
      key: 'vip_niver',
      order: 5,
      nome: 'VIP Niver',
      nomePDV: 'VIP NIVER',
      tag: '🎂 ENTRADA CORTESIA',
      descricao:
        'Comemore seu aniversário no RG com 1 entrada cortesia! Válido no dia do aniversário, até 3 dias antes ou até 3 dias depois. Apresente documento original com foto na recepção.',
      descricaoPDV:
        'Entrada cortesia para aniversariante no dia, até 3 dias antes ou até 3 dias depois, mediante documento original com foto.',
      icon: 'cake',
      color: '#EC4899',
      buttonText: 'Ver benefício',
      buttonLink: `https://wa.me/${cleanWpp}?text=${encodeURIComponent(
        'Oi, sou aniversariante e gostaria de confirmar meu benefício VIP Niver!'
      )}`,
      status: 'Ativa',
      tipo: 'Cortesia',
      valor: 0,
      creditoConcedido: 0,
      diasDisponiveis: ['Segunda', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
      eventosDisponiveis: [],
      horarioInicio: '',
      horarioFim: '',
      itensAutomaticos: [],
      tipoDesconto: 'Isencao',
      observacoes: 'Apresentar documento de identificação original com foto (± 3 dias do aniversário).',
    },
    {
      id: 'promo_junte_ganhe',
      key: 'junte_ganhe',
      order: 6,
      nome: 'Junte e Ganhe',
      nomePDV: 'JUNTE E GANHE',
      tag: '💎 100 PONTOS = 1 VIP SÁBADO',
      descricao:
        'Acumule pontos em suas compras e troque por 1 ingresso VIP para qualquer sábado ao completar 100 pontos. Os pontos ficam vinculados ao seu CPF com validade de 90 dias.',
      descricaoPDV:
        '20 pts no antecipado, 10 pts no balcão. Ao juntar 100 pontos, ganha 1 VIP para qualquer sábado.',
      destaqueHtml: `
        <div class="mt-4 p-3 rounded-lg bg-white/5 border border-white/10 space-y-1.5 text-xs font-barlow">
          <div class="flex items-center justify-between">
            <span class="font-bold text-[#06B6D4]">20 pontos</span>
            <span class="text-gray-300 font-normal">Compra antecipada</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="font-bold text-[#06B6D4]">10 pontos</span>
            <span class="text-gray-300 font-normal">Compra no balcão</span>
          </div>
          <div class="pt-1.5 mt-1 border-t border-white/10 flex items-center justify-between">
            <span class="font-bold text-white uppercase tracking-wider">100 pontos</span>
            <span class="text-[#06B6D4] font-bold uppercase">= 1 VIP qualquer Sábado</span>
          </div>
        </div>
      `,
      icon: 'coins',
      color: '#06B6D4',
      buttonText: 'Consultar meus pontos',
      buttonLink: '/clientes',
      status: 'Ativa',
      tipo: 'Pontos',
      valor: 0,
      creditoConcedido: 0,
      diasDisponiveis: ['Sábado'],
      eventosDisponiveis: [],
      horarioInicio: '',
      horarioFim: '',
      itensAutomaticos: [],
      tipoDesconto: 'Isencao',
      observacoes: '100 pontos = 1 VIP válido para qualquer sábado. Pontos válidos por 90 dias.',
      regras: {
        pontosAntecipado: 20,
        pontosBalcao: 10,
        pontosResgate: 100,
      },
      beneficio: {
        tipo: 'Ingresso VIP (Qualquer Sábado)',
        diasValidos: ['Sábado'],
      },
    },
    {
      id: 'promo_top_membro',
      key: 'top_membro',
      order: 7,
      nome: 'Top Membro',
      nomePDV: 'TOP MEMBRO',
      tag: '🖤 TOP 10 CONSUMO (90 DIAS)',
      descricao:
        'Os 10 maiores consumidores do clube nos últimos 90 dias recebem automaticamente 1 entrada cortesia para aproveitar a edição especial do último sábado do mês.',
      descricaoPDV:
        'Top 10 consumidores dos últimos 90 dias ganham 1 VIP no último sábado do mês.',
      icon: 'star',
      color: '#FACC15',
      buttonText: 'Ver meu ranking',
      buttonLink: '/clientes',
      status: 'Ativa',
      tipo: 'Cortesia',
      valor: 0,
      creditoConcedido: 0,
      diasDisponiveis: ['Sábado'],
      eventosDisponiveis: [],
      horarioInicio: '',
      horarioFim: '',
      itensAutomaticos: [],
      tipoDesconto: 'Isencao',
      observacoes: 'Válido para o último sábado do mês para o Top 10 de consumo nos últimos 90 dias.',
    },
  ];
}
