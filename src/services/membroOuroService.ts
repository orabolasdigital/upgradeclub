/**
 * Regra Mensal "Membro Ouro" - Upgrade Club
 * 
 * Regra de Negócio:
 * - Analisa os últimos 90 dias de fechamentos (comandas pagas + compras online).
 * - Identifica os 10 clientes com maior faturamento (compra de ingresso + consumação no bar).
 * - Filtra contas administrativas/proprietários (blacklist).
 * - Concede status de "Membro Ouro" no mês.
 * - Reserva automaticamente armário no último sábado do mês (a partir do armário 41).
 * - Emite ingresso VIP Cortesia ("Entrada VIP - Membro Ouro").
 * - Dispara e-mail de notificação com voucher para resgate.
 * - Executa mensalmente de forma recorrente e idempotente.
 */

export interface MembroOuroCliente {
  posicao: number;
  nome: string;
  email: string;
  whatsapp: string;
  cpf: string;
  totalConsumoBar: number;
  totalIngressos: number;
  faturamentoTotal: number;
  visitas: number;
  voucherCodigo?: string;
  armarioNumero?: string;
}

export function getLastSaturdayOfMonth(year: number, month: number): Date {
  // month: 0-indexed (0 = Janeiro, 9 = Outubro, 11 = Dezembro)
  const lastDay = new Date(year, month + 1, 0);
  const dayOfWeek = lastDay.getDay(); // 0 = Domingo, 6 = Sábado
  const diff = dayOfWeek === 6 ? 0 : dayOfWeek + 1;
  const lastSatDate = lastDay.getDate() - diff;
  return new Date(year, month, lastSatDate, 22, 0, 0, 0);
}

export function isBlacklistedOrStaff(contact: { nome?: string; email?: string; whatsapp?: string; cpf?: string }): boolean {
  const nomeLower = (contact.nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const emailLower = (contact.email || '').toLowerCase().trim();
  const phoneClean = (contact.whatsapp || '').replace(/\D/g, '');

  // Bloqueio de donos / barman / suporte administrativo
  const blockedNames = [
    'anderson alberto gomes',
    'anderson gomes',
    'anderson a gomes',
    'marcelo dogao',
    'marcelo',
    'suporte',
    'admin',
    'administrador',
    'victor la motta',
    'victor lamotta',
    'eidi',
    'eidi san',
    'mario maranhao',
    'mario maranhão'
  ];

  for (const bn of blockedNames) {
    if (nomeLower === bn || nomeLower.includes('anderson gomes') || nomeLower.includes('marcelo dogao') || (nomeLower.includes('victor') && nomeLower.includes('motta')) || (nomeLower.includes('mario') && nomeLower.includes('maranhao')) || nomeLower === 'eidi' || nomeLower.includes('eidi san')) {
      return true;
    }
  }

  const blockedEmails = [
    'andergomessp@gmail.com',
    'andersogmesx@gmail.com',
    'rgbarclub@gmail.com',
    'rgbarclub33@gmail.com',
    'rgbarclubleathers@gmail.com',
    'vip@upgradeclub.com.br',
    'victorlamotta@hotmail.com',
    'simplyeidi@yahoo.com',
    'simplyeidi@gmail.com',
    'marcos@multimaxmkt.com.br',
    'marioasmaranhao@icloud.com'
  ];

  if (emailLower && blockedEmails.some(be => emailLower.includes(be))) {
    return true;
  }

  const blockedPhones = [
    '11933145051',
    '5511933145051',
    '933145051',
    '11988675200',
    '5511988675200',
    '988675200',
    '11983353793',
    '13992000505',
    '11990001690',
    '5511990001690',
    '990001690',
    '5511983353793',
    '5513992000505'
  ];

  if (phoneClean && blockedPhones.some(bp => phoneClean.endsWith(bp.slice(-8)))) {
    return true;
  }

  return false;
}

export async function calculateTop10MembroOuro90Days(db: any, referenceDate?: Date): Promise<MembroOuroCliente[]> {
  const refDate = referenceDate || new Date();
  const ninetyDaysAgo = new Date(refDate.getTime() - 90 * 24 * 60 * 60 * 1000);

  const clientStats = new Map<string, {
    nome: string;
    email: string;
    whatsapp: string;
    cpf: string;
    totalConsumoBar: number;
    totalIngressos: number;
    faturamentoTotal: number;
    visitas: number;
  }>();

  function getClientKey(nome: string, docOrWpp: string, email: string): string | null {
    if (docOrWpp) {
      const clean = String(docOrWpp).replace(/\D/g, '');
      if (clean.length >= 8) return `doc_${clean}`;
    }
    if (email) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (cleanEmail.includes('@') && !cleanEmail.includes('rgbarclub')) return `email_${cleanEmail}`;
    }
    if (nome) {
      const cleanNome = String(nome).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (cleanNome.length > 2) return `nome_${cleanNome}`;
    }
    return null;
  }

  // 1. Processar Comandas Pagas nos últimos 90 dias
  const snapComandas = await db.collection('comandas').where('status', '==', 'paga').get();
  for (const doc of snapComandas.docs) {
    const c = doc.data();
    const dtStr = c.horaSaida || c.horaEntrada || c.createdAt || c.data;
    if (!dtStr) continue;
    const dt = new Date(dtStr);
    if (isNaN(dt.getTime()) || dt < ninetyDaysAgo || dt > refDate) continue;

    const nome = c.clienteNome || c.nome || '';
    const wpp = c.clienteWhatsapp || c.whatsapp || '';
    const cpf = c.clienteCpf || c.cpf || '';
    const email = c.clienteEmail || c.email || '';

    if (isBlacklistedOrStaff({ nome, email, whatsapp: wpp, cpf })) continue;

    const key = getClientKey(nome, cpf || wpp, email);
    if (!key) continue;

    let consumoBar = 0;
    if (Array.isArray(c.itens)) {
      c.itens.forEach((it: any) => {
        consumoBar += Number(it.preco || 0) * Number(it.qtd || 1);
      });
    }

    let ingressoValor = 0;
    if (c.ingresso && typeof c.ingresso === 'object') {
      ingressoValor = Number(c.ingresso.valor || 0);
    } else if (c.totalPago && consumoBar === 0) {
      ingressoValor = Number(c.totalPago || 0);
    }

    const totalGasto = consumoBar + ingressoValor;

    if (!clientStats.has(key)) {
      clientStats.set(key, {
        nome: nome || 'Cliente',
        email: email || '',
        whatsapp: wpp || '',
        cpf: cpf || '',
        totalConsumoBar: 0,
        totalIngressos: 0,
        faturamentoTotal: 0,
        visitas: 0
      });
    }

    const stat = clientStats.get(key)!;
    stat.totalConsumoBar += consumoBar;
    stat.totalIngressos += ingressoValor;
    stat.faturamentoTotal += totalGasto;
    stat.visitas += 1;
    if (!stat.email && email && !email.includes('rgbarclub')) stat.email = email;
    if (!stat.whatsapp && wpp) stat.whatsapp = wpp;
    if (!stat.cpf && cpf) stat.cpf = cpf;
  }

  // 2. Processar Compras Online nos últimos 90 dias
  const snapCompras = await db.collection('compras').get();
  for (const doc of snapCompras.docs) {
    const c = doc.data();
    const dtStr = c.data || c.createdAt || c.dataCompra || c.dataEvento;
    if (!dtStr) continue;
    const dt = new Date(dtStr);
    if (isNaN(dt.getTime()) || dt < ninetyDaysAgo || dt > refDate) continue;

    const status = String(c.status || '').toLowerCase();
    if (status !== 'approved' && status !== 'aprovado' && status !== 'pago' && status !== 'paga') continue;

    const nome = c.clienteNome || c.nome || (c.customerDetails && `${c.customerDetails.firstName} ${c.customerDetails.lastName}`) || '';
    const wpp = c.clienteWhatsapp || c.whatsapp || (c.customerDetails && c.customerDetails.phone) || '';
    const cpf = c.clienteCpf || c.cpf || (c.customerDetails && c.customerDetails.document) || '';
    const email = c.clienteEmail || c.email || (c.customerDetails && c.customerDetails.email) || '';

    if (isBlacklistedOrStaff({ nome, email, whatsapp: wpp, cpf })) continue;

    const key = getClientKey(nome, cpf || wpp, email);
    if (!key) continue;

    const valor = Number(c.valor || c.totalAmount || c.valorIngresso || 0);

    if (!clientStats.has(key)) {
      clientStats.set(key, {
        nome: nome || 'Cliente',
        email: email || '',
        whatsapp: wpp || '',
        cpf: cpf || '',
        totalConsumoBar: 0,
        totalIngressos: 0,
        faturamentoTotal: 0,
        visitas: 0
      });
    }

    const stat = clientStats.get(key)!;
    stat.totalIngressos += valor;
    stat.faturamentoTotal += valor;
    stat.visitas += 1;
    if (!stat.email && email && !email.includes('rgbarclub')) stat.email = email;
    if (!stat.whatsapp && wpp) stat.whatsapp = wpp;
    if (!stat.cpf && cpf) stat.cpf = cpf;
  }

  // 3. Enriquecer com CRM
  try {
    const snapCrm = await db.collection('crm_contatos').get();
    const crmMap = new Map<string, any>();
    snapCrm.docs.forEach((d: any) => {
      const data = d.data();
      if (data.nome) {
        const clean = String(data.nome).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        crmMap.set(clean, data);
      }
    });

    for (const stat of clientStats.values()) {
      const cleanNome = String(stat.nome).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const crmContact = crmMap.get(cleanNome);
      if (crmContact) {
        if (!stat.email && crmContact.email) stat.email = crmContact.email;
        if (!stat.whatsapp && (crmContact.whatsapp || crmContact.telefone)) stat.whatsapp = crmContact.whatsapp || crmContact.telefone;
        if (!stat.cpf && crmContact.cpf) stat.cpf = crmContact.cpf;
      }
    }
  } catch (err) {
    console.error('[MEMBRO OURO] Erro ao carregar crm_contatos:', err);
  }

  // 4. Ordenar decrescente por Faturamento Total e desempatar por visitas
  const sorted = Array.from(clientStats.values()).sort((a, b) => {
    if (b.faturamentoTotal !== a.faturamentoTotal) {
      return b.faturamentoTotal - a.faturamentoTotal;
    }
    return b.visitas - a.visitas;
  });

  return sorted.slice(0, 10).map((c, idx) => ({
    posicao: idx + 1,
    ...c
  }));
}

export function generateVipHtmlEmail(cliente: MembroOuroCliente, eventoDataBR: string, eventoNome: string, voucherCodigo: string): string {
  const primeiroNome = cliente.nome.split(' ')[0].toUpperCase();
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Você é Membro Ouro Upgrade Club!</title>
  <style>
    body { font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #0b0b0f; color: #ffffff; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: linear-gradient(180deg, #181524 0%, #0d0c14 100%); border: 1px solid #d4af37; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 30px rgba(212, 175, 55, 0.2); }
    .header { background: linear-gradient(90deg, #d4af37, #f6e27a, #d4af37); color: #000; text-align: center; padding: 20px; font-weight: 900; letter-spacing: 2px; }
    .header h1 { margin: 0; font-size: 22px; text-transform: uppercase; }
    .content { padding: 30px 25px; line-height: 1.6; }
    .gold-badge { display: inline-block; background: #d4af37; color: #000; font-weight: bold; padding: 6px 14px; border-radius: 20px; font-size: 13px; text-transform: uppercase; margin-bottom: 15px; }
    .highlight-card { background: rgba(212, 175, 55, 0.08); border: 1px dashed #d4af37; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center; }
    .voucher-code { font-size: 24px; font-weight: bold; letter-spacing: 3px; color: #f6e27a; background: #000; padding: 10px 20px; border-radius: 6px; display: inline-block; margin-top: 10px; border: 1px solid #d4af37; }
    .benefit-item { display: flex; align-items: center; margin: 10px 0; font-size: 15px; }
    .btn { display: inline-block; background: linear-gradient(90deg, #d4af37, #b8860b); color: #000; text-decoration: none; font-weight: bold; padding: 14px 28px; border-radius: 8px; text-transform: uppercase; letter-spacing: 1px; margin-top: 20px; }
    .footer { text-align: center; padding: 20px; font-size: 12px; color: #888; border-top: 1px solid #222; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>★ UPGRADE CLUB • MEMBRO OURO ★</h1>
    </div>
    <div class="content">
      <div style="text-align: center;">
        <span class="gold-badge">Top 10 Melhores Clientes • Últimos 90 Dias</span>
      </div>
      <h2 style="color: #f6e27a; margin-top: 0;">Parabéns, ${primeiroNome}!</h2>
      <p>Graças à sua presença constante e destaque como um dos nossos clientes mais valiosos nos últimos 90 dias, você conquistou oficialmente o título de <strong>MEMBRO OURO</strong> do Upgrade Club este mês!</p>
      
      <p>Como reconhecimento pela sua fidelidade, você ganhou um <strong>Ingresso VIP Cortesia</strong> exclusivo com reserva garantida:</p>

      <div class="highlight-card">
        <div style="color: #bbb; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Seu Ingresso VIP Exclusivo</div>
        <div style="color: #fff; font-size: 18px; font-weight: bold; margin: 5px 0;">${eventoNome}</div>
        <div style="color: #d4af37; font-size: 16px; font-weight: bold;">Data: ${eventoDataBR} (Último Sábado do Mês)</div>
        <div style="margin-top: 15px; font-size: 13px; color: #ccc;">Código do seu Voucher VIP:</div>
        <div class="voucher-code">${voucherCodigo}</div>
      </div>

      <div style="background: #14131d; padding: 15px; border-radius: 8px; margin-top: 15px;">
        <div style="color: #d4af37; font-weight: bold; margin-bottom: 8px;">👑 Seus Benefícios Membro Ouro:</div>
        <div style="margin: 5px 0;">✓ <strong>Entrada 100% Gratuita</strong> (VIP Cortesia) no último sábado do mês.</div>
        <div style="margin: 5px 0;">✓ <strong>Armário Reservado Exclusivo</strong> (identificado com ⭐ no seu nome no balcão PDV).</div>
        <div style="margin: 5px 0;">✓ Atendimento prioritário e distinção especial na recepção.</div>
      </div>

      <p style="margin-top: 25px; font-size: 14px; color: #ccc;">
        Para resgatar, basta apresentar este e-mail com o código do voucher ou seu documento com foto na portaria do clube no dia do evento.
      </p>

      <div style="text-align: center; margin-top: 30px;">
        <a href="https://upgradeclub.com.br" class="btn">Acessar Clube & Ver Programação</a>
      </div>
    </div>
    <div class="footer">
      Upgrade Club • São Paulo, SP<br>
      Este é um convite VIP pessoal e intransferível.
    </div>
  </div>
</body>
</html>
  `.trim();
}

export async function executeMembroOuroMonthlyRule(
  db: any,
  queueEmailFn: (db: any, to: string, subject: string, html: string, options?: any) => Promise<any>,
  options?: { targetDate?: Date; dryRun?: boolean }
) {
  const now = options?.targetDate || new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0 a 11

  // Determinar o último sábado do mês corrente
  const lastSaturday = getLastSaturdayOfMonth(year, month);
  const eventDateISO = lastSaturday.toISOString().split('T')[0]; // YYYY-MM-DD
  const eventDateBR = eventDateISO.split('-').reverse().join('/'); // DD/MM/YYYY
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

  console.log(`[MEMBRO OURO] Executando rotina para o mês ${monthKey}. Último sábado: ${eventDateISO} (${eventDateBR})`);

  // 1. Calcular Top 10 Clientes nos últimos 90 dias
  const top10 = await calculateTop10MembroOuro90Days(db, now);
  console.log(`[MEMBRO OURO] ${top10.length} clientes selecionados para o Top 10.`);

  if (options?.dryRun) {
    return {
      monthKey,
      eventDateISO,
      eventDateBR,
      top10
    };
  }

  // 2. Buscar evento correspondente no Firestore ou criar nome padrão
  let eventoNome = `Festa de Sábado • Último Sábado do Mês (${eventDateBR})`;
  try {
    const snapEventos = await db.collection('events').get();
    for (const ed of snapEventos.docs) {
      const edData = ed.data();
      const dt = edData.data || edData.date || edData.eventDate;
      if (dt && (dt === eventDateISO || dt === eventDateBR)) {
        eventoNome = edData.titulo || edData.nome || eventoNome;
        break;
      }
    }
  } catch (e) {
    console.warn('[MEMBRO OURO] Aviso ao buscar evento:', e);
  }

  // 3. Obter armários livres a partir do armário 41 para alocação
  const snapArmarios = await db.collection('pdv_armarios').get();
  const todosArmarios = snapArmarios.docs.map((d: any) => ({ ref: d.ref, id: d.id, ...d.data() }));

  // Armários disponíveis a partir do 41
  const armariosDisponiveis = todosArmarios
    .filter((a: any) => {
      const num = parseInt(a.numero || a.id);
      return !isNaN(num) && num >= 61 && num <= 100 && (a.status === 'livre' || !a.status);
    })
    .sort((a: any, b: any) => parseInt(a.numero || a.id) - parseInt(b.numero || b.id));

  const results: any[] = [];

  for (let i = 0; i < top10.length; i++) {
    const cliente = top10[i];
    const cleanId = (cliente.cpf || cliente.whatsapp || cliente.email || cliente.nome).replace(/\W/g, '').slice(0, 15);
    const voucherCode = `VIPOURO-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const idempotencyKey = `membro_ouro_${monthKey}_${cleanId}`;

    cliente.voucherCodigo = voucherCode;

    // A. Alocar Armário se houver disponível
    let armarioAlocadoNumero = '';
    if (i < armariosDisponiveis.length) {
      const targetArm = armariosDisponiveis[i];
      armarioAlocadoNumero = String(targetArm.numero || targetArm.id).padStart(3, '0');
      cliente.armarioNumero = armarioAlocadoNumero;

      try {
        await targetArm.ref.update({
          status: 'reservado',
          clienteNome: cliente.nome,
          clienteEmail: cliente.email || '',
          clienteWhatsapp: cliente.whatsapp || '',
          clienteCpf: cliente.cpf || '',
          codigoSite: voucherCode,
          eventoNome,
          eventDate: eventDateISO,
          isTop30Vip: true,
          subTipoVip: 'melhor_cliente',
          reservadoEm: new Date().toISOString(),
          comandaAtualId: '',
          voucherConsumacao: 0,
          creditoVoucher: 0
        });
        console.log(`[MEMBRO OURO] Armário #${armarioAlocadoNumero} reservado para ${cliente.nome}`);
      } catch (errArm) {
        console.error(`[MEMBRO OURO] Erro ao reservar armário para ${cliente.nome}:`, errArm);
      }
    }

    // B. Criar Registro em 'compras'
    try {
      const compraRef = db.collection('compras').doc();
      await compraRef.set({
        codigo: voucherCode,
        codigoIngresso: voucherCode,
        clienteNome: cliente.nome,
        nome: cliente.nome,
        clienteEmail: cliente.email || '',
        email: cliente.email || '',
        clienteWhatsapp: cliente.whatsapp || '',
        whatsapp: cliente.whatsapp || '',
        clienteCpf: cliente.cpf || '',
        tipo: 'vip',
        subTipoVip: 'Entrada VIP - Membro Ouro',
        evento: eventoNome,
        eventoNome,
        data: eventDateISO,
        eventDate: eventDateISO,
        dataEvento: eventDateISO,
        valor: 0,
        totalAmount: 0,
        status: 'approved',
        usado: false,
        isMembroOuro: true,
        armarioAlocado: armarioAlocadoNumero,
        createdAt: new Date().toISOString()
      });
      console.log(`[MEMBRO OURO] Ingresso VIP ${voucherCode} gerado para ${cliente.nome}`);
    } catch (errComp) {
      console.error(`[MEMBRO OURO] Erro ao criar compra VIP para ${cliente.nome}:`, errComp);
    }

    // C. Disparar E-mail de notificação com voucher
    let emailStatus = 'no_email';
    if (cliente.email && cliente.email.includes('@')) {
      try {
        const subject = `⭐ Parabéns! Você é Membro Ouro Upgrade Club • Seu VIP do último sábado está garantido!`;
        const html = generateVipHtmlEmail(cliente, eventDateBR, eventoNome, voucherCode);
        const qId = await queueEmailFn(db, cliente.email, subject, html, {
          flowId: 'membro_ouro_mensal',
          idempotencyKey,
          data: {
            clienteNome: cliente.nome,
            voucherCode,
            eventoNome,
            eventDateBR
          }
        });
        emailStatus = qId ? `queued_${qId}` : 'failed';
        console.log(`[MEMBRO OURO] E-mail enfileirado para ${cliente.email}: ${emailStatus}`);
      } catch (errMail) {
        console.error(`[MEMBRO OURO] Erro ao enfileirar e-mail para ${cliente.email}:`, errMail);
        emailStatus = 'error';
      }
    }

    results.push({
      ...cliente,
      armarioNumero: armarioAlocadoNumero,
      emailStatus
    });
  }

  // Registrar histórico da execução
  try {
    await db.collection('system_settings').doc(`membro_ouro_${monthKey}`).set({
      executedAt: new Date().toISOString(),
      monthKey,
      eventDateISO,
      eventDateBR,
      eventoNome,
      totalBeneficiados: results.length,
      top10: results
    }, { merge: true });
    console.log(`[MEMBRO OURO] Log salvo em system_settings/membro_ouro_${monthKey}`);
  } catch (errLog) {
    console.error('[MEMBRO OURO] Erro ao salvar log de execução:', errLog);
  }

  return {
    success: true,
    monthKey,
    eventDateISO,
    eventDateBR,
    eventoNome,
    totalBeneficiados: results.length,
    top10: results
  };
}
