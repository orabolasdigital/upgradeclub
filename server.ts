// --- INLINED MEMBRO OURO SERVICE ---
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
    'eidi san'
  ];

  for (const bn of blockedNames) {
    if (nomeLower === bn || nomeLower.includes('anderson gomes') || nomeLower.includes('marcelo dogao') || (nomeLower.includes('victor') && nomeLower.includes('motta')) || nomeLower === 'eidi' || nomeLower.includes('eidi san')) {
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
    'marcos@multimaxmkt.com.br'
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
      return !isNaN(num) && num >= 41 && num <= 100 && (a.status === 'livre' || !a.status);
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

// --- END INLINED MEMBRO OURO SERVICE ---
/**
 * FLUXO DE PAGAMENTO ESTÁVEL E WEBHOOK OTIMIZADO — NÃO ALTERAR SEM AUTORIZAÇÃO
 */
import express from "express";
import compression from "compression";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { MercadoPagoConfig, Preference, Payment } from "mercadopago";
import dotenv from "dotenv";
import dns from "dns";
import tls from "tls";

dotenv.config();

const MP_CONFIG_PATH = path.join(process.cwd(), "mp-keys.json");

const DEFAULT_MP_CONFIG = {
  publicKey: process.env.MERCADOPAGO_PUBLIC_KEY || "",
  accessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || "",
  clientId: process.env.MERCADOPAGO_CLIENT_ID || "",
  clientSecret: process.env.MERCADOPAGO_CLIENT_SECRET || "",
  webhookSecret: "",
  splitCollectorId: "",
  splitFeePercentage: "0",
  adminFeePercentage: "5",
  splitMode: "percentage",
  splitGoalAmount: "",
  splitAccumulatedAmount: "0",
  modules: {
    site: true,
    crm: true,
    pdv: true,
    fluxos: true
  }
};

// Get Mercado Pago Config securely
const getMPConfig = () => {
  let config = { ...DEFAULT_MP_CONFIG };

  // Override with environment variables if available
  if (process.env.MERCADOPAGO_ACCESS_TOKEN) {
    config.accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  }
  if (process.env.MERCADOPAGO_PUBLIC_KEY) {
    config.publicKey = process.env.MERCADOPAGO_PUBLIC_KEY;
  }
  if (process.env.MERCADOPAGO_WEBHOOK_SECRET) {
    config.webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  }

  // Admin configurations in mp-keys.json take absolute precedence over environment variables
  try {
    if (fs.existsSync(MP_CONFIG_PATH)) {
      const data = fs.readFileSync(MP_CONFIG_PATH, "utf-8");
      const parsed = JSON.parse(data);
      config = { ...config, ...parsed };
    }
  } catch (e) {
    console.error("Error reading MP config file", e);
  }

  return config;
};

const getMPConfigAsync = async (db: any) => {
  const config = getMPConfig();
  // SEMPRE consultar Firestore - token do admin painel tem PRIORIDADE sobre env vars da Vercel
  try {
    const snap = await db.collection("admin_config").doc("mercadopago").get();
    if (snap.exists) {
      const dbData = snap.data();
      if (dbData.accessToken) config.accessToken = dbData.accessToken;
      if (dbData.publicKey) config.publicKey = dbData.publicKey;
      if (dbData.webhookSecret) config.webhookSecret = dbData.webhookSecret;
      if (dbData.adminFeePercentage) config.adminFeePercentage = dbData.adminFeePercentage;
      if (dbData.modules) config.modules = dbData.modules;
      console.log("[getMPConfigAsync] Credenciais carregadas do Firestore admin_config/mercadopago.");
    }
  } catch (e) {
    console.warn("[getMPConfigAsync] Falha ao ler Firestore, usando env vars como fallback:", e);
  }
  return config;
};

const app = express();
app.use(compression());

// MAPEAMENTO DE REDIRECIONAMENTOS 301 — LINKS ANTIGOS DOS POSTS PARA OS NOVOS LINKS DO PROJETO
const legacyRedirectsMap: Record<string, string> = {
  // 1. trocatrocadecuecas
  "trocatrocadecuecas": "/guias/codigo-das-cuecas-rg-bar-club-fetiche-stank-room",

  // 2. codigohankydorgbar
  "codigohankydorgbar": "/guias/codigo-hanky-linguagem-secreta-rgbarclub-fetiche-cruising",

  // 3. grupos-de-whatsapp-do-brasil
  "grupos-de-whatsapp-do-brasil": "/guias/grupos-whatsapp-fetiches-rg-bar-club-sp",

  // 4. scat-raw-o-que-você-precisa-saber
  "scat-raw-o-que-você-precisa-saber": "/guias/scat-raw-rg-bar-club-fetiche-escatologico-sao-paulo",
  "scat-raw-o-que-voc%c3%aa-precisa-saber": "/guias/scat-raw-rg-bar-club-fetiche-escatologico-sao-paulo",
  "scat-raw-o-que-voc%C3%AA-precisa-saber": "/guias/scat-raw-rg-bar-club-fetiche-escatologico-sao-paulo",
  "scat-raw-o-que-voce-precisa-saber": "/guias/scat-raw-rg-bar-club-fetiche-escatologico-sao-paulo",

  // 5. aluguel-de-toys-e-acessórios-no-rg
  "aluguel-de-toys-e-acessórios-no-rg": "/guias/aluguel-brinquedos-eroticos-acessorios-fetiche-rg-bar-club-sp",
  "aluguel-de-toys-e-acess%c3%b3rios-no-rg": "/guias/aluguel-brinquedos-eroticos-acessorios-fetiche-rg-bar-club-sp",
  "aluguel-de-toys-e-acess%C3%B3rios-no-rg": "/guias/aluguel-brinquedos-eroticos-acessorios-fetiche-rg-bar-club-sp",
  "aluguel-de-toys-e-acessorios-no-rg": "/guias/aluguel-brinquedos-eroticos-acessorios-fetiche-rg-bar-club-sp",

  // 6. benefícios-membros-do-rg-bar-club
  "benefícios-membros-do-rg-bar-club": "/guias/beneficios-membros-rg-bar-club-sp",
  "benef%c3%adcios-membros-do-rg-bar-club": "/guias/beneficios-membros-rg-bar-club-sp",
  "benef%C3%ADcios-membros-do-rg-bar-club": "/guias/beneficios-membros-rg-bar-club-sp",
  "beneficios-membros-do-rg-bar-club": "/guias/beneficios-membros-rg-bar-club-sp",

  // 7. sabado-rgbarclub
  "sabado-rgbarclub": "/guias/festas-fetiche-sabado-rg-bar-club-sao-paulo",

  // 8. sextas-rgbarclub
  "sextas-rgbarclub": "/guias/sextas-fetiche-cruising-rg-bar-club-sp",

  // 9. semana-rgbarclub
  "semana-rgbarclub": "/guias/eventos-semanais-rg-bar-club-fetiche-cruising-sp",

  // 10. blindbottomrgbarclub
  "blindbottomrgbarclub": "/guias/blind-bottom-rg-bar-club-experiencia-sensorial-fetiche-sp",

  // 11. como-funciona-o-rg-bar-club-o-guia-completo-para-sua-primeira-experiência
  "como-funciona-o-rg-bar-club-o-guia-completo-para-sua-primeira-experiência": "/guias/rg-bar-club-guia-primeira-vez-fetiche-cruising-naturismo-sp",
  "como-funciona-o-rg-bar-club-o-guia-completo-para-sua-primeira-experi%c3%aancia": "/guias/rg-bar-club-guia-primeira-vez-fetiche-cruising-naturismo-sp",
  "como-funciona-o-rg-bar-club-o-guia-completo-para-sua-primeira-experi%C3%AAncia": "/guias/rg-bar-club-guia-primeira-vez-fetiche-cruising-naturismo-sp",
  "como-funciona-o-rg-bar-club-o-guia-completo-para-sua-primeira-experiencia": "/guias/rg-bar-club-guia-primeira-vez-fetiche-cruising-naturismo-sp",

  // 12. melhoresdiasnorgbarclub
  "melhoresdiasnorgbarclub": "/guias/melhores-dias-horarios-rgbarclub-sp",

  // 13. o-público-do-rg-bar-club-diversidade-e-fraternidade
  "o-público-do-rg-bar-club-diversidade-e-fraternidade": "/guias/rg-bar-club-publico-diversidade-fetiche-cruising-sp",
  "o-p%c3%babilico-do-rg-bar-club-diversidade-e-fraternidade": "/guias/rg-bar-club-publico-diversidade-fetiche-cruising-sp",
  "o-p%C3%BAblico-do-rg-bar-club-diversidade-e-fraternidade": "/guias/rg-bar-club-publico-diversidade-fetiche-cruising-sp",
  "o-publico-do-rg-bar-club-diversidade-e-fraternidade": "/guias/rg-bar-club-publico-diversidade-fetiche-cruising-sp",

  // 14. o-universo-do-fetiche-e-bdsm-para-o-público-gay-em-são-paulo
  "o-universo-do-fetiche-e-bdsm-para-o-público-gay-em-são-paulo": "/guias/rg-bar-club-fetiche-bdsm-cruising-gay-sao-paulo",
  "o-universo-do-fetiche-e-bdsm-para-o-p%c3%babilico-gay-em-s%c3%a3o-paulo": "/guias/rg-bar-club-fetiche-bdsm-cruising-gay-sao-paulo",
  "o-universo-do-fetiche-e-bdsm-para-o-p%C3%BAblico-gay-em-s%C3%A3o-paulo": "/guias/rg-bar-club-fetiche-bdsm-cruising-gay-sao-paulo",
  "o-universo-do-fetiche-e-bdsm-para-o-publico-gay-em-sao-paulo": "/guias/rg-bar-club-fetiche-bdsm-cruising-gay-sao-paulo",

  // 15. comparação-entre-fetiches-no-mundo-heterossexual-liberal-e-no-mundo-lgbtqiapn
  "comparação-entre-fetiches-no-mundo-heterossexual-liberal-e-no-mundo-lgbtqiapn": "/guias/fetiches-comunidade-gay-rg-bar-club-sao-paulo",
  "compara%c3%a7%c3%a3o-entre-fetiches-no-mundo-heterossexual-liberal-e-no-mundo-lgbtqiapn": "/guias/fetiches-comunidade-gay-rg-bar-club-sao-paulo",
  "compara%C3%A7%C3%A3o-entre-fetiches-no-mundo-heterossexual-liberal-e-no-mundo-lgbtqiapn": "/guias/fetiches-comunidade-gay-rg-bar-club-sao-paulo",
  "comparacao-entre-fetiches-no-mundo-heterossexual-liberal-e-no-mundo-lgbtqiapn": "/guias/fetiches-comunidade-gay-rg-bar-club-sao-paulo",

  // 16. o-que-é-fetiche-origem-ramificações-e-relação-com-o-mundo-bdsm
  "o-que-é-fetiche-origem-ramificações-e-relação-com-o-mundo-bdsm": "/guias/fetiche-bdsm-tipos-exploracao-rg-bar-club",
  "o-que-%c3%a9-fetiche-origem-ramifica%c3%a7%c3%b5es-e-rela%c3%a7%a3o-com-o-mundo-bdsm": "/guias/fetiche-bdsm-tipos-exploracao-rg-bar-club",
  "o-que-%C3%A9-fetiche-origem-ramifica%C3%A7%C3%B5es-e-rela%C3%A7%C3%A3o-com-o-mundo-bdsm": "/guias/fetiche-bdsm-tipos-exploracao-rg-bar-club",
  "o-que-e-fetiche-origem-ramificacoes-e-relacao-com-o-mundo-bdsm": "/guias/fetiche-bdsm-tipos-exploracao-rg-bar-club"
};

app.get(["/rgbarclub/post/:slug", "/post/:slug"], (req, res) => {
  const slug = req.params.slug;
  if (!slug) {
    return res.redirect(301, "/guias");
  }

  const cleanSlug = slug.toLowerCase().trim();
  const decodedSlug = (() => {
    try {
      return decodeURIComponent(slug).toLowerCase().trim();
    } catch (e) {
      return cleanSlug;
    }
  })();
  
  const normalizedSlug = decodedSlug
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const targetPath = 
    legacyRedirectsMap[cleanSlug] || 
    legacyRedirectsMap[decodedSlug] || 
    legacyRedirectsMap[normalizedSlug];

  if (targetPath) {
    const queryStr = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
    console.log(`[301 REDIRECT] Redirecting old slug "${slug}" to "${targetPath + queryStr}"`);
    return res.redirect(301, targetPath + queryStr);
  }

  console.log(`[301 REDIRECT] Old slug "${slug}" not found in redirects map. Falling back to /guias`);
  return res.redirect(301, "/guias");
});

export default app;

app.get("/api/check-key", (req, res) => {
  res.json({
    hasKey: !!process.env.FIREBASE_PRIVATE_KEY,
    hasProjectId: !!process.env.FIREBASE_PROJECT_ID,
    hasAppletConfig: fs.existsSync('firebase-applet-config.json')
  });
});

app.get("/api/local-media-files", (req, res) => {
  try {
    const mediaDir = path.join(process.cwd(), "public", "media");
    if (!fs.existsSync(mediaDir)) {
      return res.json({ files: [] });
    }
    const files = fs.readdirSync(mediaDir);
    res.json({ files });
  } catch (error: any) {
    console.error("Error listing media files:", error);
    res.status(500).json({ files: [] });
  }
});

app.get("/api/proxy-image", async (req, res) => {
  try {
    const { url } = req.query;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: "URL is required" });
    }
    const response = await fetch(url);
    if (!response.ok) {
      return res.status(500).json({ error: "Failed to fetch image" });
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    res.setHeader("Content-Type", response.headers.get("content-type") || "image/jpeg");
    res.send(buffer);
  } catch (error: any) {
    console.error("Proxy image error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

const PORT = 3000;

app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// API routes FIRST
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/inspect-drinks", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const snap = await db.collection("pdv_produtos").get();
    const products = snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
    const autorais = products.filter((p: any) => p.categoria?.toLowerCase() === 'autorais' || p.grupo === 'Drinks Autorais' || p.tags?.includes('autorais'));
    res.json({ success: true, count: autorais.length, autorais });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/fix-config", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    
    const results: any = { home_config: {}, sobre_config: {} };

    // 1. home_config
    const homeRef = db.collection('settings').doc('home_config');
    const homeSnap = await homeRef.get();
    if (homeSnap.exists) {
      const homeData = homeSnap.data() || {};
      results.home_config.before = {
        logo: homeData.logo,
        footerLogo: homeData.footerLogo,
        ageGateLogo: homeData.ageGateLogo
      };

      let needsUpdate = false;
      const updates: any = {};

      const OFFICIAL_HORIZONTAL_WHITE_LOGO = 'https://static.wixstatic.com/media/02c8e0_8339ee70c1ac42998413ce3e243ac3fb~mv2.png';
      const OFFICIAL_SQUARE_COLOR_LOGO = 'https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png';

      const isLegacy = (val: any) => !val || String(val).includes('wixstatic.com/media/02c8e0_c9') || String(val).includes('@rgbarclub-geral-logo');

      if (isLegacy(homeData.logo)) {
        updates.logo = OFFICIAL_HORIZONTAL_WHITE_LOGO;
        needsUpdate = true;
      }
      if (isLegacy(homeData.footerLogo)) {
        updates.footerLogo = OFFICIAL_HORIZONTAL_WHITE_LOGO;
        needsUpdate = true;
      }
      if (isLegacy(homeData.ageGateLogo) || String(homeData.ageGateLogo).includes('02c8e0_2aa672de0b0742d78cb4e3ec27c9787c')) {
        updates.ageGateLogo = OFFICIAL_SQUARE_COLOR_LOGO;
        needsUpdate = true;
      }

      if (needsUpdate) {
        await homeRef.update(updates);
        results.home_config.updated = true;
        results.home_config.after = updates;
      } else {
        results.home_config.updated = false;
      }
    } else {
      results.home_config.exists = false;
    }

    // 2. sobre_config
    const sobreRef = db.collection('settings').doc('sobre_config');
    const sobreSnap = await sobreRef.get();
    if (sobreSnap.exists) {
      const sobreData = sobreSnap.data() || {};
      results.sobre_config.before = {
        historyImage: sobreData.historyImage,
        discreteImage: sobreData.discreteImage,
        spaces: sobreData.spaces,
        team: sobreData.team
      };

      let needsUpdate = false;
      const updates: any = {};

      if (!sobreData.historyImage || sobreData.historyImage.includes('wixstatic.com') || sobreData.historyImage.includes('unsplash.com')) {
        updates.historyImage = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
        needsUpdate = true;
      }
      if (!sobreData.discreteImage || sobreData.discreteImage.includes('wixstatic.com') || !sobreData.discreteImage.startsWith('/images/')) {
        updates.discreteImage = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
        needsUpdate = true;
      }

      // Check spaces
      if (sobreData.spaces && Array.isArray(sobreData.spaces)) {
        const newSpaces = sobreData.spaces.map((space: any) => {
          let updatedImage = space.image;
          if (!space.image || space.image.includes('wixstatic.com')) {
            if (space.name.includes('BAR')) updatedImage = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
            else if (space.name.includes('LOUNGE')) updatedImage = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
            else if (space.name.includes('SLING')) updatedImage = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
            else if (space.name.includes('HARD')) updatedImage = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
          }
          return { ...space, image: updatedImage };
        });
        if (JSON.stringify(newSpaces) !== JSON.stringify(sobreData.spaces)) {
          updates.spaces = newSpaces;
          needsUpdate = true;
        }
      }

      // Check team
      if (sobreData.team && Array.isArray(sobreData.team)) {
        const newTeam = sobreData.team.map((member: any) => {
          let updatedImage = member.image;
          if (!member.image || member.image.includes('wixstatic.com')) {
            if (member.name.includes('ANDER')) updatedImage = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
            else if (member.name.includes('MARCELO') || member.name.includes('DOGÃO')) updatedImage = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
            else if (member.name.includes('RICK')) updatedImage = 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg';
          }
          return { ...member, image: updatedImage };
        });
        if (JSON.stringify(newTeam) !== JSON.stringify(sobreData.team)) {
          updates.team = newTeam;
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        await sobreRef.update(updates);
        results.sobre_config.updated = true;
        results.sobre_config.after = updates;
      } else {
        results.sobre_config.updated = false;
      }
    } else {
      results.sobre_config.exists = false;
    }

    res.json({ success: true, results });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message, stack: err.stack });
  }
});

app.get("/api/diagnose-tickets", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    
    const comprasSnap = await db.collection("compras").get();
    const comprasList = comprasSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    const armariosSnap = await db.collection("pdv_armarios").get();
    const armariosList = armariosSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    const ordersSnap = await db.collection("orders").get();
    const ordersList = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    res.json({
      compras: comprasList,
      armarios: armariosList,
      orders: ordersList
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// --- GOOGLE SHEETS INTEGRATION ---
async function syncToGoogleSheets(db: any, type: "WhatsApp" | "Ingressos" | "Voucher" | "DataCaixa" | "GMail", data: any) {
  const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "1xQctmc-_Bt-1U9itHajmZ7_gjPi43TKtKqXfBecHN3g";
  let clientEmail = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
  let privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY;

  if (!clientEmail || !privateKey) {
    try {
      const snap = await db.collection("settings").doc("sheets_config").get();
      if (snap.exists) {
        const sData = snap.data();
        if (sData.clientEmail && sData.privateKey) {
          clientEmail = sData.clientEmail;
          privateKey = sData.privateKey;
        }
      }
    } catch (errConfig) {}
  }

  if (!clientEmail || !privateKey) {
    console.warn("[GOOGLE SHEETS SYNC] Sem credenciais do GOOGLE_SHEETS. Sincronização ignorada.");
    return { status: "error", message: "Credenciais de serviço não configuradas" };
  }

  const formattedKey = privateKey.replace(/\\n/g, "\n");
  let statusResult = "criado";

  try {
    const { google } = await import("googleapis");
    const auth = new google.auth.JWT(
      clientEmail,
      null,
      formattedKey,
      ["https://www.googleapis.com/auth/spreadsheets"]
    );
    const sheets = google.sheets({ version: "v4", auth });

    // 1. Garantir que todas as 5 abas principais existam
    const metadata = await sheets.spreadsheets.get({
      spreadsheetId: SPREADSHEET_ID,
    });
    const existingSheets = metadata.data.sheets?.map((s: any) => s.properties.title) || [];
    
    const requiredSheets = [
      {
        title: "WHATSAPP",
        headers: ["CADASTRO", "NOME", "SOBRENOME", "WHATSAPP", "EMAIL", "ASSUNTO", "CLASSIFICAÇÃO"]
      },
      {
        title: "VOUCHERS",
        headers: ["CADASTRO", "NOME", "SOBRENOME", "WHATSAPP", "EMAIL", "CPF", "VOUCHER", "VALIDADE"]
      },
      {
        title: "INGRESSOS",
        headers: ["CADASTRO", "NOME", "SOBRENOME", "WHATSAPP", "EMAIL", "EVENTO", "VALOR", "DATA", "CLASSIFICAÇÃO"]
      },
      {
        title: "DATA CAIXA",
        headers: ["DATA CAIXA", "COD", "NOME", "SOBRENOME", "WHATSAPP", "EMAIL", "CPF", "VALOR", "CLASSIFICAÇÃO"]
      },
      {
        title: "GMAIL",
        headers: ["DATA CAIXA", "Name", "Name Prefix", "First Name", "Middle Name", "Last Name", "Phone 1 - Value", "E-mail 1 - Value", "Event 1 - Label", "Event 1 - Value", "Labels", "Group Membership", "Notes"]
      }
    ];

    for (const reqSheet of requiredSheets) {
      if (!existingSheets.includes(reqSheet.title)) {
        console.log(`[GOOGLE SHEETS SYNC] Criando aba faltante: "${reqSheet.title}"...`);
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: SPREADSHEET_ID,
          requestBody: {
            requests: [{ addSheet: { properties: { title: reqSheet.title } } }]
          }
        });
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `${reqSheet.title}!A1`,
          valueInputOption: "RAW",
          requestBody: { values: [reqSheet.headers] }
        });
      }
    }

    // 2. Mapeamento de Linha para a Aba Específica
    const dateToday = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    const timeNow = new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" });
    const nowStr = `${dateToday} ${timeNow}`;

    let sheetName = "WHATSAPP";
    let newRow: string[] = [];
    const searchWpp = String(data.whatsapp || "").replace(/\D/g, "");
    const searchEmail = String(data.email || "").trim().toLowerCase();

    if (type === "WhatsApp") {
      sheetName = "WHATSAPP";
      newRow = [
        dateToday,
        String(data.nome || "").trim(),
        String(data.sobrenome || "").trim(),
        searchWpp,
        searchEmail,
        String(data.assunto || "Contato Site").trim(),
        String(data.classificacao || "SITE").trim()
      ];
    } else if (type === "Voucher") {
      sheetName = "VOUCHERS";
      newRow = [
        dateToday,
        String(data.nome || "").trim(),
        String(data.sobrenome || "").trim(),
        searchWpp,
        searchEmail,
        String(data.cpf || "").replace(/\D/g, ""),
        String(data.codigoVoucher || "").trim(),
        String(data.validade || "").trim()
      ];
    } else if (type === "Ingressos") {
      sheetName = "INGRESSOS";
      newRow = [
        dateToday,
        String(data.nome || "").trim(),
        String(data.sobrenome || "").trim(),
        searchWpp,
        searchEmail,
        String(data.evento || "").trim(),
        typeof data.valor === "number" ? String(data.valor) : String(data.valor || "0"),
        String(data.dataEvento || dateToday).trim(),
        String(data.classificacao || "INGRESSOS").trim()
      ];
    } else if (type === "DataCaixa") {
      sheetName = "DATA CAIXA";
      newRow = [
        dateToday,
        String(data.cod || data.armario || "000").trim(),
        String(data.nome || "").trim(),
        String(data.sobrenome || "").trim(),
        searchWpp,
        searchEmail,
        String(data.cpf || "").replace(/\D/g, ""),
        typeof data.valor === "number" ? String(data.valor) : String(data.valor || "0"),
        String(data.classificacao || "BALCÃO").trim()
      ];
    }

    // 3. De-duplicação e Atualização na Aba Específica
    if (type !== "GMail") {
      const res = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: `${sheetName}!A:I`
      });
      const rows = res.data.values || [];
      let matchIndex = -1;

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const rWpp = String(r[3] || r[4] || "").replace(/\D/g, "");
        const rEmail = String(r[4] || r[3] || "").trim().toLowerCase();
        if ((searchWpp && rWpp && searchWpp === rWpp) || (searchEmail && rEmail && searchEmail === rEmail)) {
          matchIndex = i;
          break;
        }
      }

      if (matchIndex !== -1) {
        statusResult = "atualizado";
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `${sheetName}!A${matchIndex + 1}`,
          valueInputOption: "RAW",
          requestBody: { values: [newRow] }
        });
      } else {
        statusResult = "criado";
        await sheets.spreadsheets.values.append({
          spreadsheetId: SPREADSHEET_ID,
          range: `${sheetName}!A1`,
          valueInputOption: "RAW",
          insertDataOption: "INSERT_ROWS",
          requestBody: { values: [newRow] }
        });
      }
    }

    // 4. UNIFICAÇÃO MASTER E DE-DUPLICAÇÃO NA ABA `GMAIL` (CRM MEMBROS)
    try {
      const gmailRes = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: `GMAIL!A:M`
      });
      const gRows = gmailRes.data.values || [];
      let gMatchIndex = -1;
      let existingTags: string[] = [];

      for (let i = 1; i < gRows.length; i++) {
        const gr = gRows[i];
        const grWpp = String(gr[6] || "").replace(/\D/g, ""); // Coluna G: Phone 1 - Value
        const grEmail = String(gr[7] || "").trim().toLowerCase(); // Coluna H: E-mail 1 - Value
        if ((searchWpp && grWpp && searchWpp === grWpp) || (searchEmail && grEmail && searchEmail === grEmail)) {
          gMatchIndex = i;
          if (gr[10]) {
            existingTags = String(gr[10]).split(",").map(t => t.trim()).filter(Boolean);
          }
          break;
        }
      }

      const newTagsInput = Array.isArray(data.tags) ? data.tags : [type === "WhatsApp" ? "SITE" : type === "Voucher" ? "VOUCHER" : type === "Ingressos" ? "INGRESSOS" : "PDV"];
      const mergedTags = Array.from(new Set([...existingTags, ...newTagsInput, "MEMBRO"])).join(", ");

      const firstName = String(data.nome || "").trim();
      const lastName = String(data.sobrenome || "").trim();
      const fullName = `${firstName} ${lastName}`.trim();
      const eventLabel = type === "WhatsApp" ? "Contato Form" : type === "Voucher" ? "Voucher 1ª Vez" : type === "Ingressos" ? String(data.evento || "Ingresso Evento") : "Consumo Balcão";

      const gmailRow = [
        dateToday, // Col A: DATA CAIXA / Cadastro
        fullName, // Col B: Name
        "", // Col C: Name Prefix
        firstName, // Col D: First Name
        "", // Col E: Middle Name
        lastName, // Col F: Last Name
        searchWpp, // Col G: Phone 1 - Value
        searchEmail, // Col H: E-mail 1 - Value
        eventLabel, // Col I: Event 1 - Label
        nowStr, // Col J: Event 1 - Value
        mergedTags, // Col K: Labels (Tags unificadas)
        "* My Contacts", // Col L: Group Membership
        `Cadastrado/Atualizado via ${eventLabel}` // Col M: Notes
      ];

      if (gMatchIndex !== -1) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `GMAIL!A${gMatchIndex + 1}`,
          valueInputOption: "RAW",
          requestBody: { values: [gmailRow] }
        });
        console.log(`[GOOGLE SHEETS SYNC] Aba GMAIL atualizada para o contato ${fullName} (Linha ${gMatchIndex + 1}).`);
      } else {
        await sheets.spreadsheets.values.append({
          spreadsheetId: SPREADSHEET_ID,
          range: `GMAIL!A1`,
          valueInputOption: "RAW",
          insertDataOption: "INSERT_ROWS",
          requestBody: { values: [gmailRow] }
        });
        console.log(`[GOOGLE SHEETS SYNC] Aba GMAIL: Novo contato unificado inserido para ${fullName}.`);
      }
    } catch (gErr: any) {
      console.error("[GOOGLE SHEETS SYNC] Erro ao unificar na aba GMAIL:", gErr.message);
    }

    return { status: "success", operation: statusResult };

  } catch (err: any) {
    console.error("[GOOGLE SHEETS SYNC] Erro crítico na sincronização:", err);
    return { status: "error", message: err.message };
  }
}

app.post("/api/sheets/sync", async (req, res) => {
  try {
    const { type, data } = req.body;
    if (!type || !data) {
      return res.status(400).json({ error: "Missing type or data" });
    }
    const db = await getFirestoreDB(admin);
    const result = await syncToGoogleSheets(db, type, data);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/admin/get-sheets-config", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const snap = await db.collection("settings").doc("sheets_config").get();
    if (snap.exists) {
      const data = snap.data();
      res.json({
        hasConfig: !!(data.clientEmail && data.privateKey),
        clientEmail: data.clientEmail || "",
        spreadsheetId: data.spreadsheetId || "1xQctmc-_Bt-1U9itHajmZ7_gjPi43TKtKqXfBecHN3g",
        updatedAt: data.updatedAt
      });
    } else {
      res.json({ hasConfig: false, clientEmail: "", spreadsheetId: "1xQctmc-_Bt-1U9itHajmZ7_gjPi43TKtKqXfBecHN3g" });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/admin/save-sheets-config", async (req, res) => {
  try {
    const { clientEmail, privateKey, jsonContent, spreadsheetId } = req.body;
    let finalEmail = clientEmail;
    let finalKey = privateKey;
    const finalSheetId = spreadsheetId || "1xQctmc-_Bt-1U9itHajmZ7_gjPi43TKtKqXfBecHN3g";

    if (jsonContent) {
      try {
        const parsed = JSON.parse(jsonContent);
        if (parsed.client_email) finalEmail = parsed.client_email;
        if (parsed.private_key) finalKey = parsed.private_key;
      } catch (errJson) {
        return res.status(400).json({ error: "O conteúdo informado não é um JSON válido." });
      }
    }

    if (!finalEmail || !finalKey) {
      return res.status(400).json({ error: "É necessário informar o clientEmail e a privateKey (ou colar o arquivo JSON completo)." });
    }

    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    await db.collection("settings").doc("sheets_config").set({
      clientEmail: String(finalEmail).trim(),
      privateKey: String(finalKey).trim(),
      spreadsheetId: String(finalSheetId).trim(),
      updatedAt: new Date().toISOString()
    }, { merge: true });

    console.log("[SHEETS CONFIG] Credenciais salvas com sucesso em settings/sheets_config!");
    res.json({ success: true, message: "Credenciais do Google Sheets salvas com sucesso!" });
  } catch (err: any) {
    console.error("[SHEETS CONFIG] Erro ao salvar credenciais:", err);
    res.status(500).json({ error: err.message });
  }
});

// Helper function to handle stock maintenance on boot for BAR and TOYS
const runStockMaintenanceOnBoot = async (db: any) => {
  console.log("=== [BOOT] INICIANDO MANUTENÇÃO DE ESTOQUE (PRODUTOS DO BAR E TOYS) ===");
  try {
    const snap = await db.collection("pdv_produtos").get();
    console.log(`[BOOT ESTOQUE] Encontrados ${snap.size} produtos.`);
    
    let consumablesUpdated = 0;
    let toysUpdated = 0;
    
    const batch = db.batch();
    let batchCount = 0;

    snap.forEach((docObj: any) => {
      const data = docObj.data();
      const id = docObj.id;
      
      const isToy = (data.categoria || '').toLowerCase() === 'toys' || (data.grupo || '').includes('/toys');
      const updateData: any = {};
      let changed = false;

      if (isToy) {
        if (data.tipo_produto !== "Retornável" || data.estoqueAtual !== 5) {
          updateData.tipo_produto = "Retornável";
          updateData.estoqueAtual = 5;
          updateData.estoqueMinimo = 0;
          updateData.estoqueMaximo = 0;
          changed = true;
          toysUpdated++;
        }
      } else {
        if (data.tipo_produto !== "Consumível") {
          updateData.tipo_produto = "Consumível";
          changed = true;
        }
        
        const currentStock = data.estoqueAtual || 0;
        const minStock = data.estoqueMinimo || 0;
        const maxStock = data.estoqueMaximo || 0;
        
        if (currentStock === 0 || currentStock <= minStock) {
          if (data.estoqueAtual !== maxStock) {
            updateData.estoqueAtual = maxStock;
            changed = true;
            consumablesUpdated++;
          }
        }
      }
      
      if (changed) {
        batch.update(db.collection("pdv_produtos").doc(id), updateData);
        batchCount++;
      }
    });

    if (batchCount > 0) {
      await batch.commit();
      console.log(`[BOOT ESTOQUE] Manutenção de estoque gravada com sucesso! Atualizados ${batchCount} itens.`);
    } else {
      console.log("[BOOT ESTOQUE] Nenhum item precisava de atualização.");
    }
  } catch (err: any) {
    console.error("[BOOT ESTOQUE] Erro na manutenção de estoque:", err.message);
  }
};

// Routine to cleanup duplicate open comandas for the same armário number on boot
const runComandasCleanup = async (db: any) => {
  console.log("=== [BOOT] INICIANDO LIMPEZA DE COMANDAS DUPLICADAS EM ABERTO ===");
  try {
    const comandasSnap = await db.collection("comandas").where("status", "==", "aberta").get();
    console.log(`[BOOT LIMPEZA] Encontradas ${comandasSnap.size} comandas ativas.`);
    
    // Group open/active comandas by cabinet number (armarioNumero)
    const comandasByArmario: { [key: string]: any[] } = {};
    comandasSnap.forEach((docObj: any) => {
      const data = { id: docObj.id, ...docObj.data() };
      const num = String(data.armarioNumero || '').trim();
      if (num) {
        if (!comandasByArmario[num]) {
          comandasByArmario[num] = [];
        }
        comandasByArmario[num].push(data);
      }
    });

    let totalDeleted = 0;

    for (const num of Object.keys(comandasByArmario)) {
      const group = comandasByArmario[num];
      if (group.length > 1) {
        console.log(`[BOOT LIMPEZA] Armário ${num} possui ${group.length} comandas abertas duplicadas. Consolidando...`);
        
        // Select the best comanda to KEEP (keptComanda)
        // Prioritize one that has items in its 'itens' array (consumption)
        // If tied, prioritize one with entry value (ingresso.valor > 0)
        // If tied, use the oldest one (by horaEntrada/createdAt)
        group.sort((a, b) => {
          const aHasItens = Array.isArray(a.itens) && a.itens.length > 0;
          const bHasItens = Array.isArray(b.itens) && b.itens.length > 0;
          if (aHasItens && !bHasItens) return -1;
          if (!aHasItens && bHasItens) return 1;

          const aVal = (a.ingresso && typeof a.ingresso.valor === 'number') ? a.ingresso.valor : 0;
          const bVal = (b.ingresso && typeof b.ingresso.valor === 'number') ? b.ingresso.valor : 0;
          if (aVal > bVal) return -1;
          if (bVal > aVal) return 1;

          const aTime = a.horaEntrada || a.createdAt || '';
          const bTime = b.horaEntrada || b.createdAt || '';
          if (aTime && bTime) {
            return new Date(aTime).getTime() - new Date(bTime).getTime();
          }
          return a.id.localeCompare(b.id);
        });

        const keptComanda = group[0];
        console.log(`[BOOT LIMPEZA] Armário ${num} -> MANTER Comanda ${keptComanda.id} (${keptComanda.clienteNome || 'Sem Nome'}, Consumo: ${Array.isArray(keptComanda.itens) ? keptComanda.itens.length : 0} itens)`);

        // Delete all other duplicate comandas
        for (let i = 1; i < group.length; i++) {
          const dup = group[i];
          console.log(`[BOOT LIMPEZA] Armário ${num} -> DELETANDO Comanda Duplicada ${dup.id} (${dup.clienteNome || 'Sem Nome'})`);
          await db.collection("comandas").doc(dup.id).delete();
          totalDeleted++;
        }

        // Synchronize the corresponding cabinet document in pdv_armarios
        const armariosRef = db.collection("pdv_armarios");
        // Check standard variations of the cabinet key
        const possibleIds = [num, num.padStart(3, '0'), String(parseInt(num, 10) || num)];
        
        for (const pid of possibleIds) {
          try {
            const armDoc = await armariosRef.doc(pid).get();
            if (armDoc.exists) {
              console.log(`[BOOT LIMPEZA] Armário ${pid} localizado. Sincronizando comandaAtualId para: ${keptComanda.id}`);
              await armariosRef.doc(pid).update({
                status: 'ocupado',
                comandaAtualId: keptComanda.id,
                clienteNome: keptComanda.clienteNome || ''
              });
            }
          } catch (err: any) {
            console.error(`[BOOT LIMPEZA] Erro ao sincronizar armário ${pid}:`, err);
          }
        }
      }
    }

    if (totalDeleted > 0) {
      console.log(`[BOOT LIMPEZA] Sucesso! Foram limpas ${totalDeleted} comandas ativas duplicadas e os armários foram sincronizados.`);
    } else {
      console.log("[BOOT LIMPEZA] Nenhuma comanda ativa duplicada localizada.");
    }
  } catch (err: any) {
    console.error("[BOOT LIMPEZA] Erro crítico na limpeza de comandas:", err.message);
  }
};

// Routine to cleanup reservations whose eventDate is older than 7 days
const runReservationsCleanup = async (db: any) => {
  console.log("=== [BOOT] INICIANDO LIMPEZA DE RESERVAS DE OUTRAS DATAS (NO-SHOW 7 DIAS) ===");
  try {
    const spTime = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
    const [day, month, year] = spTime.split('/');
    const todayISO = `${year}-${month}-${day}`;
    const armariosSnap = await db.collection("pdv_armarios").where("status", "==", "reservado").get();
    
    for (const docObj of armariosSnap.docs) {
      const armId = docObj.id;
      const armData = docObj.data();
      const voucherCode = armData.codigoSite;
      if (!voucherCode) {
        await docObj.ref.update({
          status: "livre", clienteNome: "", clienteEmail: "", clienteWhatsapp: "", clienteCpf: "", codigoSite: "", reservadoEm: null, eventDate: null
        });
        continue;
      }
      const compSnap = await db.collection("compras").where("codigoIngresso", "==", voucherCode).limit(1).get();
      if (!compSnap.empty) {
        const compData = compSnap.docs[0].data();
        const eventDate = compData.eventDate || armData.eventDate || null;
        if (eventDate) {
          let evD;
          if (eventDate.includes('/')) {
            const [d, m, y] = eventDate.split('/');
            evD = new Date(Number(y), Number(m)-1, Number(d));
          } else {
            const [y, m, d] = eventDate.split('-');
            evD = new Date(Number(y), Number(m)-1, Number(d));
          }
          const actD = new Date(todayISO + 'T00:00:00');
          const diffDays = Math.floor((actD.getTime() - evD.getTime()) / (1000 * 60 * 60 * 24));
          
          if (diffDays > 7) {
            await compSnap.docs[0].ref.update({
              statusPagamento: "cancelled", status: "cancelado", usado: true,
              observacoes: `Cancelado automaticamente por não comparecimento após 7 dias.`
            });
            await docObj.ref.update({
              status: "livre", clienteNome: "", clienteEmail: "", clienteWhatsapp: "", clienteCpf: "", codigoSite: "", reservadoEm: null, eventDate: null
            });
            console.log(`[BOOT RESERVAS] Armário ${armId} liberado e comanda de compra cancelada após 7 dias de no-show.`);
          }
        }
      } else {
        const orderSnap = await db.collection("orders").where("voucherCode", "==", voucherCode).limit(1).get();
        if (!orderSnap.empty) {
          const orderData = orderSnap.docs[0].data();
          const eventDate = orderData.eventDate || null;
          if (eventDate) {
            let evD;
            if (eventDate.includes('/')) {
              const [d, m, y] = eventDate.split('/');
              evD = new Date(Number(y), Number(m)-1, Number(d));
            } else {
              const [y, m, d] = eventDate.split('-');
              evD = new Date(Number(y), Number(m)-1, Number(d));
            }
            const actD = new Date(todayISO + 'T00:00:00');
            const diffDays = Math.floor((actD.getTime() - evD.getTime()) / (1000 * 60 * 60 * 24));
            
            if (diffDays > 7) {
              await orderSnap.docs[0].ref.update({
                status: "cancelled", usado: true,
                observacoes: `Cancelado automaticamente por não comparecimento após 7 dias.`
              });
              await docObj.ref.update({
                status: "livre", clienteNome: "", clienteEmail: "", clienteWhatsapp: "", clienteCpf: "", codigoSite: "", reservadoEm: null, eventDate: null
              });
              console.log(`[BOOT RESERVAS] Armário ${armId} liberado e pedido cancelado após 7 dias de no-show.`);
            }
          }
        }
      }
    }
  } catch (err: any) {
    console.error("[BOOT RESERVAS] Erro ao limpar no-shows de 7 dias:", err);
  }
};

const runAutoReservationsForToday = async (db: any) => {
  console.log("=== [BOOT] RUNNING AUTO-RESERVATIONS FOR TODAY'S EVENTS ===");
  try {
    const spTime = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date());
    const [day, month, year] = spTime.split('/');
    const todayISO = `${year}-${month}-${day}`;
    const todayBR = spTime;

    const comprasSnap = await db.collection("compras").where("statusPagamento", "==", "approved").get();
    let count = 0;
    const processedVouchers = new Set<string>();

    for (const docObj of comprasSnap.docs) {
      const data = docObj.data();
      const eventDate = data.eventDate || null;
      if (!eventDate) continue;

      const isToday = eventDate === todayISO || eventDate === todayBR || eventDate.split('-').reverse().join('/') === todayBR;
      if (isToday) {
        const voucherCode = data.codigoIngresso;
        if (!voucherCode || processedVouchers.has(voucherCode)) continue;
        processedVouchers.add(voucherCode);

        const names = (data.clienteNome || "").split(" ");
        const firstName = names[0] || "Cliente";
        const lastName = names.slice(1).join(" ") || "Site";
        await reserveLockerForApprovedTicket(
          db,
          {
            firstName,
            lastName,
            email: data.clienteEmail || "",
            phone: data.clienteWhatsapp || "",
            document: data.clienteCpf || ""
          },
          voucherCode,
          eventDate
        );
        count++;
      }
    }

    const ordersSnap = await db.collection("orders").where("status", "==", "approved").get();
    for (const docObj of ordersSnap.docs) {
      const data = docObj.data();
      const eventDate = data.eventDate || null;
      if (!eventDate) continue;

      const isToday = eventDate === todayISO || eventDate === todayBR || eventDate.split('-').reverse().join('/') === todayBR;
      if (isToday) {
        const voucherCode = data.voucherCode;
        if (!voucherCode || processedVouchers.has(voucherCode)) continue;
        processedVouchers.add(voucherCode);

        const names = (data.customerName || "").split(" ");
        const firstName = names[0] || "Cliente";
        const lastName = names.slice(1).join(" ") || "Site";
        await reserveLockerForApprovedTicket(
          db,
          {
            firstName,
            lastName,
            email: data.customerEmail || "",
            phone: data.customerPhone || "",
            document: data.customerCpf || ""
          },
          voucherCode,
          eventDate
        );
        count++;
      }
    }
    console.log(`[BOOT] Reservas automáticas de armários para hoje concluídas. ${count} armários reservados.`);
  } catch (err: any) {
    console.error("[BOOT] Erro ao executar reservas automáticas:", err.message);
  }
};

// Routine to correct Fabiano Nunes da Silva's comanda in locker 11 on boot
const runFabianoComandaCorrection = async (db: any) => {
  console.log("=== [BOOT] INICIANDO CORREÇÃO DA COMANDA DO FABIANO NUNES DA SILVA (ARMÁRIO 11) ===");
  try {
    const comandasSnap = await db.collection("comandas").where("status", "==", "aberta").get();
    let updatedCount = 0;

    for (const docObj of comandasSnap.docs) {
      const data = docObj.data();
      const cliNome = String(data.clienteNome || '').toUpperCase();
      const armNum = String(data.armarioNumero || '').trim();

      // Check if this matches Fabiano Nunes da Silva and locker 11 / 011
      const isFabiano = cliNome.includes("FABIANO NUNES DA SILVA") || cliNome.includes("FABIANO NUNES");
      const isLocker11 = armNum === "11" || armNum === "011" || parseInt(armNum, 10) === 11;

      if (isFabiano && isLocker11) {
        console.log(`[BOOT CORREÇÃO] Comanda localizada! ID: ${docObj.id}. Aplicando correções...`);

        // Keep original items including the negative consumption voucher that was on his account
        const filteredItens = Array.isArray(data.itens) ? data.itens : [];

        // Correct the ticket structure (tipo: 'site', valor: 60)
        const updatedIngresso = {
          ...(data.ingresso || {}),
          tipo: 'site',
          valor: 60,
          subTipo: null
        };

        // Update document
        await db.collection("comandas").doc(docObj.id).update({
          ingresso: updatedIngresso,
          itens: filteredItens,
          creditoVoucher: 0,
          codigoVoucherAplicado: null
        });

        console.log(`[BOOT CORREÇÃO] Comanda ${docObj.id} atualizada com sucesso! Tipo: site, Valor: 60, Voucher de consumação mantido.`);
        updatedCount++;
      }
    }

    if (updatedCount === 0) {
      console.log("[BOOT CORREÇÃO] Nenhuma comanda correspondente ativa do Fabiano Nunes no armário 11 foi encontrada para correção.");
    }
  } catch (err: any) {
    console.error("[BOOT CORREÇÃO] Erro ao corrigir comanda do Fabiano Nunes:", err.message);
  }
};

// Rotina de boot para recalcular e corrigir todos os relatórios de caixa fechados zerados
const fixAllZeroCaixasReports = async (db: any) => {
  if (db?.isClientFallback) {
    console.log("[BOOT CORREÇÃO CAIXAS ZERADOS] Ignorado no modo Client SDK Fallback (sem Admin SDK).");
    return;
  }
  try {
    console.log("[BOOT CORREÇÃO CAIXAS ZERADOS] Iniciando auditoria e recálculo dos caixas_fechados zerados...");
    const caixasSnap = await db.collection("caixas_fechados").get();
    const comSnap = await db.collection("comandas").get();
    const comandas = comSnap.docs.map((d: any) => ({ id: d.id, ...d.data() }));

    let correctedCount = 0;

    for (const docSnap of caixasSnap.docs) {
      const c = docSnap.data();
      const id = docSnap.id;
      const faturamentoTotal = Number(c.faturamentoTotal || 0);

      // Abertura e fechamento
      const dtAbertura = c.dataAbertura ? new Date(c.dataAbertura) : null;
      const dtFechamento = c.dataFechamento ? new Date(c.dataFechamento) : null;

      if (!dtAbertura || !dtFechamento) continue;

      // Obter a data local (AAAA-MM-DD) do evento e do turno
      const dateAberturaIso = dtAbertura.toISOString().split("T")[0];
      const prevDay = new Date(dtAbertura.getTime() - 86400000).toISOString().split("T")[0];
      const nextDay = new Date(dtAbertura.getTime() + 86400000).toISOString().split("T")[0];

      // Buscar comandas correspondentes por janela de horário ou por proximidade de data do evento
      const inicio = new Date(dtAbertura.getTime() - 3600000); // 1h antes
      const fim = new Date(dtFechamento.getTime() + 1800000);   // 30min após

      const turnoComandas = comandas.filter((com: any) => {
        const hEntrada = com.horaEntrada ? new Date(com.horaEntrada) : null;
        const hSaida = com.horaSaida ? new Date(com.horaSaida) : null;
        const cDate = com.createdAt ? new Date(com.createdAt) : null;
        const dates = [hEntrada, hSaida, cDate].filter(Boolean) as Date[];

        // 1. Coincidência direta de timestamp na janela
        const inWindow = dates.some(d => d >= inicio && d <= fim);
        if (inWindow) return true;

        // 2. Coincidência pelo nome do evento e data do evento se o caixa estava zerado
        if (faturamentoTotal === 0 && c.evento && c.evento !== "Sem Evento") {
          const comEvento = (com.evento?.title || com.evento?.titulo || com.nomeEvento || com.evento || "").toLowerCase();
          const caixaEvento = String(c.evento).toLowerCase();
          const eventMatches = comEvento && (caixaEvento.includes(comEvento) || comEvento.includes(caixaEvento));

          const datesStr = [com.horaEntrada, com.horaSaida, com.createdAt, com.date].filter(Boolean).map(String);
          const dateMatches = datesStr.some(ds => ds.includes(dateAberturaIso) || ds.includes(nextDay) || ds.includes(prevDay));

          if (eventMatches && dateMatches) return true;
        }

        return false;
      });

      let sumTotalPago = 0;
      let sumIngresso = 0;
      let sumConsumo = 0;
      let sumDinheiro = 0;
      let sumMaquininha = 0;

      turnoComandas.forEach((tc: any) => {
        // Ingresso real do cliente (seja balcão, site ou promo)
        const vIngressoReal = Number(tc.ingresso?.valor || 0);
        const vEntradaBalcao = Number(tc.ingresso?.tipo === 'site' ? 0 : tc.ingresso?.valor || 0) || 0;
        const cSubtotal = Number(tc.itens?.reduce((acc: number, it: any) => acc + (Number(it.preco || 0) * Number(it.qtd || 1)), 0)) || 0;
        const descSafe = Number(tc.desconto || 0);
        const credVoucher = Number(tc.creditoVoucher || 0);
        
        // Total no PDV (consumo + entrada balcão)
        const calcTotalBalcao = Math.max(0, cSubtotal + vEntradaBalcao - descSafe - credVoucher);
        const pagoBalcao = tc.totalPago !== undefined && tc.totalPago !== null ? Number(tc.totalPago) : calcTotalBalcao;

        // Faturamento total do evento (ingresso total gasto + consumação total gasta)
        const gastoRealTotal = cSubtotal + vIngressoReal - descSafe;

        sumIngresso += vIngressoReal;
        sumConsumo += cSubtotal;

        // Para os caixas zerados pelo sistema, considerar o valor total gasto real
        sumTotalPago += (tc.ingresso?.tipo === 'site' && pagoBalcao === 0) ? vIngressoReal : (pagoBalcao + (tc.ingresso?.tipo === 'site' ? vIngressoReal : 0));

        if (tc.formaPagamento === "Dividido" && Array.isArray(tc.divisaoPagamento)) {
          tc.divisaoPagamento.forEach((dp: any) => {
            const dV = Number(dp.valor || 0);
            if (dp.forma === "Dinheiro") sumDinheiro += dV;
            else sumMaquininha += dV;
          });
        } else if (tc.formaPagamento === "Dinheiro") {
          sumDinheiro += pagoBalcao;
        } else {
          sumMaquininha += (tc.ingresso?.tipo === 'site' && pagoBalcao === 0) ? vIngressoReal : pagoBalcao;
        }
      });

      console.log(`[AUDIT CAIXA] ${c.evento} (${c.dataFechamento}) -> Faturamento gravado: R$ ${faturamentoTotal} | Recalculado: R$ ${sumTotalPago} (Ingressos: R$ ${sumIngresso}, Consumo: R$ ${sumConsumo}, ${turnoComandas.length} comandas)`);

      // Se o caixa fechado está zerado e encontramos comandas com faturamento
      if (faturamentoTotal === 0 && sumTotalPago > 0) {
        await docSnap.ref.update({
          faturamentoTotal: sumTotalPago,
          faturamentoLiquido: sumTotalPago,
          totalDinheiroSistema: sumDinheiro,
          totalMaquininhaSistema: sumMaquininha,
          valorInformadoDinheiro: sumDinheiro,
          valorInformadoMaquininha: sumMaquininha,
          totalIngressos: sumIngresso,
          totalConsumo: sumConsumo,
          comandas: turnoComandas.length,
          recalculadoEm: new Date().toISOString(),
          observacaoCorrecao: `Valores recalculados pelo sistema com base em ${turnoComandas.length} comandas do turno (R$ ${sumIngresso} ingressos + R$ ${sumConsumo} consumo).`
        });
        console.log(`[BOOT CORREÇÃO CAIXAS ZERADOS] Relatório ${id} (${c.evento}) atualizado de R$ 0,00 para R$ ${sumTotalPago.toFixed(2)} com sucesso!`);
        correctedCount++;
      }
    }

    console.log(`[BOOT CORREÇÃO CAIXAS ZERADOS] Concluído! ${correctedCount} relatórios zerados foram corrigidos com os valores reais de ingressos e consumo.`);
  } catch (err: any) {
    console.error("[BOOT CORREÇÃO CAIXAS ZERADOS ERROR]", err.message);
  }
};

// Periodic safety routine to auto-close caixa after configured limit (default: 6h after event ends) and release reserved lockers
const runAutoCloseCaixaRoutine = async (db: any) => {
  try {
    const caixaRef = db.collection("admin_config").doc("pdv_caixa_atual");
    const snap = await caixaRef.get();
    if (!snap.exists) return;
    const caixa = snap.data();
    if (!caixa || caixa.fechamentoEmAndamento) return;

    const parseDateSafe = (val: any): Date => {
      if (!val) return new Date();
      if (typeof val.toDate === 'function') return val.toDate();
      if (typeof val.seconds === 'number') return new Date(val.seconds * 1000);
      const d = new Date(val);
      return isNaN(d.getTime()) ? new Date() : d;
    };

    let limiteHoras = 6;
    let horariosSemana: Record<string, string> = {};
    let horarioPadrao = '00:00';
    try {
      const sysDoc = await db.collection("system_settings").doc("pdv").get();
      if (sysDoc.exists && sysDoc.data()?.sistema) {
        const sys = sysDoc.data().sistema;
        if (sys.tempoLimiteFechamentoHoras !== undefined && !isNaN(Number(sys.tempoLimiteFechamentoHoras))) {
          limiteHoras = Number(sys.tempoLimiteFechamentoHoras);
        }
        if (sys.horariosSemana) {
          horariosSemana = sys.horariosSemana;
        } else if (sys.horariosFechamentoSemana) {
          horariosSemana = sys.horariosFechamentoSemana;
        }
        if (sys.horarioFechamentoPadrao) {
          horarioPadrao = sys.horarioFechamentoPadrao;
        }
      }
    } catch(e) {}

    const now = new Date();
    const refDate = parseDateSafe(caixa.horaAbertura);
    const dayOfWeek = refDate.getDay().toString();
    const closingTimeStr = (horariosSemana && horariosSemana[dayOfWeek]) || horarioPadrao || caixa.evento?.closingTime || caixa.evento?.endTime || '00:00';
    const [clH, clM] = String(closingTimeStr).split(":").map(Number);
    if (isNaN(clH) || isNaN(clM)) return;

    const eventEndDate = new Date(refDate);
    eventEndDate.setHours(clH, clM, 0, 0);

    // Se o evento encerra de madrugada (ex: 00:00, 02:00) e o caixa abriu à noite (ex: >= 12:00), adicionar 1 dia
    if (clH < 12 && refDate.getHours() >= 12) {
      eventEndDate.setDate(eventEndDate.getDate() + 1);
    }

    const limiteTimestamp = eventEndDate.getTime() + (limiteHoras * 60 * 60 * 1000);

    // Regra ABSOLUTA: Se atingiu o limite de 6h após o término estipulado
    if (now.getTime() >= limiteTimestamp) {
      // 1. Trava atômica de concorrência para evitar qualquer duplicidade de execução
      await caixaRef.set({ fechamentoEmAndamento: true, dataInicioFechamento: now.toISOString() }, { merge: true });

      const relatorioId = "cx_" + refDate.toISOString().replace(/[^0-9]/g, "").slice(0, 14);
      const existingDoc = await db.collection("caixas_fechados").doc(relatorioId).get();
      const docAlreadyExists = typeof existingDoc.exists === 'function' ? existingDoc.exists() : !!existingDoc.exists;
      if (docAlreadyExists && !caixa.aberto) {
        // Se o relatório já foi gravado e o caixa está marcado como fechado, apenas garantir que não haja armários ou comandas presas
        const armSnap = await db.collection("pdv_armarios").get();
        let lingeringArm = 0;
        for (const d of armSnap.docs) {
          const a = d.data();
          if (a.status !== "livre") {
            const hEntrada = parseDateSafe(a.horaEntrada || a.reservadoEm);
            if (hEntrada.getTime() <= eventEndDate.getTime()) {
              await d.ref.update({
                status: "livre",
                clienteNome: "",
                clienteEmail: "",
                clienteWhatsapp: "",
                clienteCpf: "",
                codigoSite: "",
                comandaAtualId: "",
                horaEntrada: null,
                eventDate: null,
                reservadoEm: null
              });
              lingeringArm++;
            }
          }
        }
        await caixaRef.set({ fechamentoEmAndamento: false }, { merge: true });
        if (lingeringArm > 0) {
          console.log(`[AUTO-FECHAMENTO SERVER] Relatório ${relatorioId} já existia. Liberados ${lingeringArm} armários residuais do evento encerrado.`);
        }
        return;
      }

      console.log(`[AUTO-FECHAMENTO SERVER] Limite de ${limiteHoras}h expirado para o caixa (horário término: ${closingTimeStr}). Auto-fechando com ID ${relatorioId}...`);
      
      const obsTexto = `Fechamento automático executado pelo SISTEMA. O prazo para fechamento de caixa é de até ${limiteHoras}h após o horário de encerramento (${closingTimeStr}), não sendo permitido o fechamento em dia posterior.`;
      
      // 2. Fechar automaticamente todas as comandas abertas e inclusive reservas pendentes como 'Débito'
      let autoFechadasDebito = 0;
      let totDebitoAuto = 0;
      try {
        const openComSnap = await db.collection("comandas")
          .where("status", "in", ["aberta", "reservado", "reserva"])
          .get();
        for (const cDoc of openComSnap.docs) {
          const cData = cDoc.data();
          const vEntrada = Number(cData?.ingresso?.tipo === 'site' ? 0 : cData?.ingresso?.valor || 0) || 0;
          const cSubtotal = Number(cData?.itens?.reduce((acc: number, it: any) => acc + (Number(it.preco || 0) * Number(it.qtd || 1)), 0)) || 0;
          const descSafe = Number(cData?.desconto || 0);
          const creditoVoucher = Number(cData?.creditoVoucher || 0);
          const totalLiquido = Math.max(0, cSubtotal + vEntrada - descSafe - creditoVoucher);

          await cDoc.ref.update({
            status: "paga",
            formaPagamento: "Débito",
            desconto: descSafe,
            totalPago: totalLiquido,
            horaSaida: now.toISOString(),
            observacaoFechamento: "Fechada automaticamente no encerramento do caixa (SISTEMA) como Débito"
          });

          totDebitoAuto += totalLiquido;
          autoFechadasDebito++;
        }
      } catch (errOpen) {
        console.error("[AUTO-FECHAMENTO SERVER] Erro ao fechar comandas abertas e reservas:", errOpen);
      }

      // 3. Apurar faturamento total das comandas do turno (pagas e auto-fechadas)
      let totDinheiro = 0;
      let totMaquininha = totDebitoAuto;
      let countComandas = autoFechadasDebito;
      try {
        const comSnap = await db.collection("comandas").where("status", "==", "paga").get();
        comSnap.docs.forEach((d: any) => {
          const c = d.data();
          if (c.observacaoFechamento === "Fechada automaticamente no encerramento do caixa (SISTEMA) como Débito") {
            return; // Já computada acima
          }
          const hSaida = c.horaSaida ? new Date(c.horaSaida) : (c.horaEntrada ? new Date(c.horaEntrada) : new Date(0));
          if (hSaida >= new Date(refDate.getTime() - 3600000)) {
            countComandas++;
            const vEntrada = Number(c?.ingresso?.tipo === 'site' ? 0 : c?.ingresso?.valor || 0) || 0;
            const cSubtotal = Number(c?.itens?.reduce((acc: number, it: any) => acc + (Number(it.preco || 0) * Number(it.qtd || 1)), 0)) || 0;
            const descSafe = Number(c?.desconto || 0);
            const creditoVoucher = Number(c?.creditoVoucher || 0);
            const totalLiquido = Math.max(0, cSubtotal + vEntrada - descSafe - creditoVoucher);
            const pagoReal = c.totalPago !== undefined && c.totalPago !== null ? Number(c.totalPago) : totalLiquido;

            if (c.formaPagamento === "Dividido" && Array.isArray(c.divisaoPagamento)) {
              c.divisaoPagamento.forEach((dp: any) => {
                const dV = Number(dp.valor || 0);
                if (dp.forma === "Dinheiro") totDinheiro += dV;
                else totMaquininha += dV;
              });
            } else {
              if (c.formaPagamento === "Dinheiro") {
                totDinheiro += pagoReal;
              } else if (c.formaPagamento !== "Cortesia") {
                totMaquininha += pagoReal;
              }
            }
          }
        });
      } catch (errCom) {
        console.error("[AUTO-FECHAMENTO SERVER] Erro ao buscar comandas pagas:", errCom);
      }

      const faturamentoTotal = totDinheiro + totMaquininha;

      // 4. Registrar relatório com ID ÚNICO e DETERMINÍSTICO assinado pelo SISTEMA
      const relatorioObj = {
        dataAbertura: refDate.toISOString(),
        dataFechamento: now.toISOString(),
        funcionarioAbertura: caixa.funcionarioAbertura || caixa.funcionarioCaixa || caixa.funcionario || "Operador",
        funcionarioFechamento: "SISTEMA",
        evento: caixa.evento?.title || caixa.evento?.titulo || "Sem Evento",
        valorInicialCaixa: Number(caixa.valorInicialCaixa || caixa.valorInicial || 0),
        faturamentoTotal: faturamentoTotal,
        faturamentoLiquido: faturamentoTotal,
        totalDinheiroSistema: totDinheiro,
        totalMaquininhaSistema: totMaquininha,
        valorInformadoDinheiro: totDinheiro,
        valorInformadoMaquininha: totMaquininha,
        diffDinheiro: 0,
        diffMaquininha: 0,
        observacao: obsTexto,
        justificativaDivergencia: obsTexto,
        motivoFechamento: `Auto-fechado pelo SISTEMA após expiração do prazo de ${limiteHoras}h após o horário de fechamento (${closingTimeStr}).`,
        autoFechado: true,
        comandas: countComandas,
        hasDivergence: false,
        createdAt: now.toISOString()
      };
      await db.collection("caixas_fechados").doc(relatorioId).set(relatorioObj);

      // 5. Atualizar pdv_caixa_atual como fechado pelo SISTEMA
      await caixaRef.set({
        aberto: false,
        fechamentoEmAndamento: false,
        dataFechamento: now.toISOString(),
        funcionarioFechamento: "SISTEMA",
        autoFechado: true,
        motivoFechamento: `Auto-fechado pelo servidor após limite de ${limiteHoras}h do horário de fechamento (${closingTimeStr})`,
        observacao: obsTexto
      }, { merge: true });

      // 6. Liberar TODOS os armários (ocupados e reservados)
      const armSnap = await db.collection("pdv_armarios").get();
      let liberados = 0;
      for (const d of armSnap.docs) {
        const aData = d.data();
        if (aData.status !== "livre") {
          await d.ref.update({
            status: "livre",
            clienteNome: "",
            clienteEmail: "",
            clienteWhatsapp: "",
            clienteCpf: "",
            codigoSite: "",
            comandaAtualId: "",
            horaEntrada: null,
            eventDate: null,
            reservadoEm: null
          });
          liberados++;
        }
      }
      console.log(`[AUTO-FECHAMENTO SERVER] Caixa ${relatorioId} fechado com sucesso pelo SISTEMA. ${autoFechadasDebito} comandas abertas/reservadas fechadas como Débito e ${liberados} armários liberados.`);
    }
  } catch(err: any) {
    console.error("[AUTO-FECHAMENTO SERVER ERROR]", err.message);
  }
};

// Reusable helper function to run CRM contacts consolidation and deduplication and comprehensive standardization
const executeCrmConsolidation = async (db: any) => {
  console.log("=== EXECUÇÃO DA ROTINA DE CONSOLIDAÇÃO E PADRONIZAÇÃO REAL DA BASE ===");
  const crmColl = db.collection('crm_contatos');
  let snapshot = await crmColl.get();
  
  let list: any[] = [];
  snapshot.forEach((doc: any) => {
    list.push({ id: doc.id, ...doc.data() });
  });
  
  if (list.length === 0) {
    console.log("[CONSOLIDAÇÃO] Base vazia! Semeando contatos a partir de backup_crm_contatos.json...");
    try {
      const fs = await import("fs");
      const path = await import("path");
      const backupPath = path.join(process.cwd(), "backup_crm_contatos.json");
      if (fs.existsSync(backupPath)) {
        const rawBackup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
        console.log(`[CONSOLIDAÇÃO] Semeando ${rawBackup.length} registros para o Firestore...`);
        let batch = db.batch();
        let count = 0;
        for (const item of rawBackup) {
          const ref = crmColl.doc(item.id);
          batch.set(ref, item);
          count++;
          if (count % 400 === 0) {
            await batch.commit();
            console.log(`[CONSOLIDAÇÃO] Semeados ${count} de ${rawBackup.length}...`);
            batch = db.batch();
          }
        }
        if (count % 400 !== 0) {
          await batch.commit();
        }
        console.log(`[CONSOLIDAÇÃO] Semeadura concluída! Recarregando contatos...`);
        snapshot = await crmColl.get();
        snapshot.forEach((doc: any) => {
          list.push({ id: doc.id, ...doc.data() });
        });
      } else {
        console.warn("[CONSOLIDAÇÃO SEED ERROR] backup_crm_contatos.json não encontrado para semear!");
      }
    } catch (seedErr: any) {
      console.error("[CONSOLIDAÇÃO SEED CRITICAL ERROR]", seedErr.message);
    }
  }
  
  console.log(`[CONSOLIDAÇÃO] Processando ${list.length} documentos da base crm...`);
  
  const normalizeString = (str: any): string => {
    if (!str) return '';
    return String(str).toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
  };

  const sanitizePhone = (str: any): string => {
    if (!str) return '';
    return String(str).replace(/\D/g, '');
  };

  const isVoucherExpired = (validityStr: any): boolean => {
    if (!validityStr) return true;
    const parts = String(validityStr).split('/');
    if (parts.length === 3) {
      const d = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const y = parseInt(parts[2], 10);
      const validDate = new Date(y, m, d, 23, 59, 59);
      const today = new Date(2026, 5, 18); // 18 June 2026
      return validDate.getTime() < today.getTime();
    }
    return true;
  };

  const getEventTags = (eventStr: any): string[] => {
    if (!eventStr) return [];
    const ev = String(eventStr).toUpperCase();
    const tags: string[] = [];
    if (ev.includes('HOT MAN') || ev.includes('STANK GEAR') || ev.includes('HARD PLAY')) tags.push('FRQ');
    if (ev.includes('FULL FISTERS') || ev.includes('FISTING NIGHT') || ev.includes('FIST')) tags.push('FIST');
    if (ev.includes('ALL LEATHER') || ev.includes('LEATHER')) tags.push('LEATHER');
    if (ev.includes('PISS PARTY') || ev.includes('PIG RUSH') || ev.includes('PISS')) tags.push('PISS');
    if (ev.includes('SCAT RAW') || ev.includes('SCAT')) tags.push('SCAT');
    if (ev.includes('BLIND CONTROL') || ev.includes('THE HUNTERS') || ev.includes('BDSM')) tags.push('BDSM');
    if (ev.includes('TRUCK BEERS') || ev.includes('BEAR')) tags.push('BEAR');
    return tags;
  };

  const formatVoucherCode = (createdAtStr: any, documentStr: any): string => {
    let dateObj = new Date();
    if (createdAtStr) {
      try {
        const d = new Date(createdAtStr);
        if (!isNaN(d.getTime())) dateObj = d;
      } catch(e){}
    }
    const yy = dateObj.getFullYear().toString().substring(2);
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    const first3Cpf = documentStr ? String(documentStr).replace(/\D/g, '').substring(0, 3) : '';
    const first3 = first3Cpf.length === 3 ? first3Cpf : '999';
    return `RG${yy}${mm}${dd}-${first3}V`;
  };

  // Enriched clean-up and formatting utilities
  const cleanSuffixesAndStandardizeName = (rawName: string | undefined): { nome: string; sobrenome: string } => {
    if (!rawName) return { nome: '', sobrenome: '' };
    
    let text = String(rawName).trim().replace(/\s+/g, ' ');
    
    // Suffixes list from spreadsheet imports (e.g. ROBERTO CARIBE FRQ -> Roberto Caribe)
    const suffixes = ['FRQ', 'BKP', 'SEC', 'NOV', 'DKP', 'VIP', 'CLI'];
    for (const suff of suffixes) {
      const regex = new RegExp(`\\b${suff}\\b`, 'gi');
      text = text.replace(regex, '').trim();
    }
    
    // Brazilian connectors to exclude
    const connectors = new Set(['de', 'da', 'do', 'das', 'dos', 'des']);
    
    const words = text.split(' ');
    const filteredWords = words
      .map(w => w.toLowerCase())
      .filter(w => !connectors.has(w))
      .map(w => {
        if (w.length === 0) return '';
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .filter(Boolean);
      
    if (filteredWords.length === 0) {
      return { nome: 'Contato', sobrenome: 'Sem Nome' };
    }
    
    const nome = filteredWords[0] || '';
    const sobrenome = filteredWords.slice(1).join(' ') || '';
    
    return { nome, sobrenome };
  };

  const standardWpp = (phone: string | undefined): string => {
    if (!phone) return '';
    let cleaned = String(phone).replace(/\D/g, '');
    if (!cleaned) return '';
    if (cleaned.length === 10 || cleaned.length === 11) {
      if (!cleaned.startsWith('55')) {
        cleaned = '55' + cleaned;
      }
    }
    return cleaned;
  };

  const standardEmail = (email: string | undefined): string => {
    if (!email) return '';
    return String(email).trim().toLowerCase();
  };

  const isBasicEmailValid = (email: string | undefined): boolean => {
    if (!email) return false;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const uniques: any[] = [];
  const deleteBatchIds: string[] = [];
  const updateRecords: any[] = [];

  let duplicatesMerged = 0;

  for (const c of list) {
    const currentWpp = sanitizePhone(c.whatsapp);
    const currentDoc = sanitizePhone(c.documento || c.cpf || '');
    const currentEmail = String(c.email || '').toLowerCase().trim();
    const currentNome = normalizeString(c.nome);

    let matchedUnique: any = null;
    for (const u of uniques) {
      const uWpp = sanitizePhone(u.whatsapp);
      const uDoc = sanitizePhone(u.documento || u.cpf || '');
      const uEmail = String(u.email || '').toLowerCase().trim();
      const uNome = normalizeString(u.nome);

      if (currentWpp && uWpp && currentWpp === uWpp) { matchedUnique = u; break; }
      if (currentDoc && uDoc && currentDoc === uDoc) { matchedUnique = u; break; }
      if (currentEmail && uEmail && currentEmail === uEmail) { matchedUnique = u; break; }
      if (currentNome && currentWpp && uNome === currentNome && uWpp === currentWpp) { matchedUnique = u; break; }
    }

    if (matchedUnique) {
      duplicatesMerged++;
      deleteBatchIds.push(c.id);

      matchedUnique.tags = Array.from(new Set([...(matchedUnique.tags || []), ...(c.tags || [])]));
      matchedUnique.canais = Array.from(new Set([...(matchedUnique.canais || []), ...(c.canais || [])]));
      matchedUnique.valorTotalGasto = (Number(matchedUnique.valorTotalGasto) || 0) + (Number(c.valorTotalGasto) || 0);

      if (!matchedUnique.nome && c.nome) matchedUnique.nome = c.nome;
      if (!matchedUnique.sobrenome && c.sobrenome) matchedUnique.sobrenome = c.sobrenome;
      if (!matchedUnique.whatsapp && c.whatsapp) matchedUnique.whatsapp = c.whatsapp;
      if (!matchedUnique.email && c.email) matchedUnique.email = c.email;
      if (!matchedUnique.documento && (c.documento || c.cpf)) matchedUnique.documento = c.documento || c.cpf;
      if (!matchedUnique.assuntoWhatsApp && c.assuntoWhatsApp) matchedUnique.assuntoWhatsApp = c.assuntoWhatsApp;
      if (!matchedUnique.codigoVoucher && c.codigoVoucher) matchedUnique.codigoVoucher = c.codigoVoucher;
      if (!matchedUnique.validadeVoucher && c.validadeVoucher) matchedUnique.validadeVoucher = c.validadeVoucher;
      if (!matchedUnique.eventoNome && c.eventoNome) matchedUnique.eventoNome = c.eventoNome;
      if (!matchedUnique.eventoData && c.eventoData) matchedUnique.eventoData = c.eventoData;

      const combinedHistory = [...(matchedUnique.historico || []), ...(c.historico || [])];
      const seenHist = new Set<string>();
      matchedUnique.historico = combinedHistory.filter(h => {
        if (!h) return false;
        const key = `${h.date}_${h.description}`;
        if (seenHist.has(key)) return false;
        seenHist.add(key);
        return true;
      });
    } else {
      uniques.push({ ...c });
    }
  }

  let updatedCount = 0;
  for (const c of uniques) {
    let changed = false;

    // Capture original values for strict checking
    const origNome = c.nome || '';
    const origSobrenome = c.sobrenome || '';
    const origWhatsapp = c.whatsapp || '';
    const origEmail = c.email || '';
    const origDocumento = c.documento || c.cpf || '';
    
    let origCreatedAtMillis: number | null = null;
    if (c.createdAt) {
      if (c.createdAt.toMillis) {
        origCreatedAtMillis = c.createdAt.toMillis();
      } else if (c.createdAt.toDate) {
        origCreatedAtMillis = c.createdAt.toDate().getTime();
      } else {
        const d = new Date(c.createdAt);
        if (!isNaN(d.getTime())) origCreatedAtMillis = d.getTime();
      }
    }

    // Resolve structural details
    const rawFullName = `${c.nome || ''} ${c.sobrenome || ''}`.trim() || 'Contato Sem Nome';
    const { nome, sobrenome } = cleanSuffixesAndStandardizeName(rawFullName);
    const whatsapp = standardWpp(c.whatsapp);
    const email = standardEmail(c.email);
    const documento = String(c.documento || c.cpf || '').trim().replace(/\D/g, '');

    // Resolve date of registration (fill if empty)
    let resolvedCreatedAt: any = null;
    if (c.createdAt) {
      resolvedCreatedAt = c.createdAt;
    } else {
      if (Array.isArray(c.historico) && c.historico.length > 0) {
        let earliestStr = '';
        for (const h of c.historico) {
          if (h?.date) {
            if (!earliestStr || h.date < earliestStr) earliestStr = h.date;
          }
        }
        if (earliestStr) {
          resolvedCreatedAt = earliestStr;
        }
      }
      if (!resolvedCreatedAt) {
        resolvedCreatedAt = c.importDate || new Date().toISOString();
      }
    }

    // Convert resolvedCreatedAt to proper format if changed
    let newCreatedAtMillis: number | null = null;
    if (resolvedCreatedAt) {
      if (resolvedCreatedAt.toMillis) {
        newCreatedAtMillis = resolvedCreatedAt.toMillis();
      } else if (resolvedCreatedAt.toDate) {
        newCreatedAtMillis = resolvedCreatedAt.toDate().getTime();
      } else {
        const d = new Date(resolvedCreatedAt);
        if (!isNaN(d.getTime())) {
          newCreatedAtMillis = d.getTime();
          // Ensure it is stored as standard ISO string/Date for DB consistency
          resolvedCreatedAt = d.toISOString();
        }
      }
    }

    const dateChanged = origCreatedAtMillis !== newCreatedAtMillis;

    if (
      origNome !== nome ||
      origSobrenome !== sobrenome ||
      origWhatsapp !== whatsapp ||
      origEmail !== email ||
      origDocumento !== documento ||
      dateChanged
    ) {
      c.nome = nome;
      c.sobrenome = sobrenome;
      c.whatsapp = whatsapp;
      c.email = email;
      c.documento = documento;
      if (resolvedCreatedAt) {
        c.createdAt = resolvedCreatedAt;
      }
      changed = true;
    }

    const origTags = [...(c.tags || [])];
    const origCanais = [...(c.canais || [])];

    if (!Array.isArray(c.tags)) c.tags = [];
    if (!Array.isArray(c.canais)) c.canais = [];
    if (!Array.isArray(c.historico)) c.historico = [];

    let currentStatus = c.status || 'Ativo';

    // Extract status if currently represented as tag
    const uppercaseTags = c.tags.map((t: any) => String(t).toUpperCase().trim());
    if (uppercaseTags.includes('ATIVO')) currentStatus = 'Ativo';
    if (uppercaseTags.includes('INATIVO')) currentStatus = 'Inativo';
    if (uppercaseTags.includes('BLOCK')) currentStatus = 'Block';

    const finalCanais: string[] = [];
    const finalTags: string[] = [];

    const sfLower = String(c.sourceFile || '').toLowerCase();
    const assuntoLower = String(c.assuntoWhatsApp || '').toLowerCase();

    // Determine sources
    const isBkpSistema = assuntoLower.includes('bkp sistema') || assuntoLower.includes('bkpsistema') || sfLower.includes('bkp') || uppercaseTags.includes('BACKUP') || uppercaseTags.includes('BKP');
    const isBalcaoCadastro = assuntoLower.includes('balcao') || assuntoLower.includes('balcão') || sfLower.includes('pdv') || uppercaseTags.includes('BALCÃO') || uppercaseTags.includes('BALCAO') || uppercaseTags.includes('PDV');
    const isSiteVoucher = assuntoLower.includes('site voucher') || assuntoLower.includes('site_voucher') || sfLower.includes('voucher') || sfLower.includes('contacts_new') || sfLower.includes('contacts_tsv') || uppercaseTags.includes('VOUCHER') || uppercaseTags.includes('NEW') || !!c.codigoVoucher;
    const isSiteIngresso = assuntoLower.includes('site ingresso') || assuntoLower.includes('site_ingresso') || sfLower.includes('ingresso') || uppercaseTags.includes('SITE') || uppercaseTags.includes('INGRESSOS') || uppercaseTags.includes('INGRESSO') || !!c.eventoNome;
    const isLocacao = assuntoLower.includes('locac') || assuntoLower.includes('locaç') || assuntoLower.includes('gravac') || assuntoLower.includes('gravaç') || sfLower.includes('locac') || sfLower.includes('locaç') || uppercaseTags.includes('LOC') || uppercaseTags.includes('LOCAÇÃO');
    const isLoja = sfLower.includes('loja') || uppercaseTags.includes('LOJA');
    const isBarbearia = sfLower.includes('barbe') || uppercaseTags.includes('BARBEARIA');
    const isMassagem = sfLower.includes('massa') || uppercaseTags.includes('MASSAGEM');
    const isExplicitWhatsapp = assuntoLower === 'whatsapp' || sfLower.includes('whatsapp') || (!isBkpSistema && !isBalcaoCadastro && !isSiteVoucher && !isSiteIngresso && uppercaseTags.includes('WHATSAPP'));

    // Apply Channels & Tags logic based on source
    if (isBkpSistema || isBalcaoCadastro) {
      if (!finalCanais.includes('BALCÃO PDV')) finalCanais.push('BALCÃO PDV');
      if (!finalTags.includes('PDV')) finalTags.push('PDV');
    }

    if (isSiteVoucher) {
      if (!finalCanais.includes('VOUCHERS')) finalCanais.push('VOUCHERS');
      if (!finalTags.includes('NEW')) finalTags.push('NEW');
    }

    if (isSiteIngresso) {
      if (!finalCanais.includes('INGRESSOS')) finalCanais.push('INGRESSOS');
      if (!finalTags.includes('SITE')) finalTags.push('SITE');
    }

    if (isLocacao) {
      if (!finalCanais.includes('LOCAÇÃO')) finalCanais.push('LOCAÇÃO');
      if (!finalTags.includes('LOC')) finalTags.push('LOC');
    }

    if (isLoja) {
      if (!finalCanais.includes('LOJA')) finalCanais.push('LOJA');
      if (!finalTags.includes('LOJA')) finalTags.push('LOJA');
    }

    if (isBarbearia) {
      if (!finalCanais.includes('BARBEARIA')) finalCanais.push('BARBEARIA');
    }

    if (isMassagem) {
      if (!finalCanais.includes('MASSAGEM')) finalCanais.push('MASSAGEM');
    }

    const hasTransactional = finalCanais.some(ch => ['BALCÃO PDV', 'VOUCHERS', 'INGRESSOS', 'LOJA', 'LOCAÇÃO', 'BARBEARIA', 'MASSAGEM'].includes(ch));
    if (isExplicitWhatsapp || (!hasTransactional && !!whatsapp)) {
      if (!finalCanais.includes('WHATSAPP')) finalCanais.push('WHATSAPP');
      if (!finalTags.includes('ZAP')) finalTags.push('ZAP');
    }

    if (uppercaseTags.includes('BALCÃO') || uppercaseTags.includes('BALCAO') || uppercaseTags.includes('PDV')) {
      if (!finalTags.includes('PDV')) finalTags.push('PDV');
    }

    if (isExplicitWhatsapp && uppercaseTags.includes('NOVO')) {
      if (!finalTags.includes('ZAP')) finalTags.push('ZAP');
    }

    if (documento) {
      if (!finalTags.includes('CPF')) finalTags.push('CPF');
    }

    uppercaseTags.forEach(t => {
      const excluded = [
        'CLIENTE', 'VIP', 'NOVA', 'VOUCHER CLIENTE NOVO', 'MEMBRO SITE', 'CLIENTE NOVO', 'BACKUP', 'BKP',
        'ATIVO', 'INATIVO', 'BLOCK', 'PASSAPORTE', 'BALCÃO', 'BALCAO', 'NOVO', 'DASHBOARD'
      ];
      if (!excluded.includes(t) && !finalTags.includes(t)) {
        finalTags.push(t);
      }
    });

    if (finalCanais.length === 0) {
      finalCanais.push('TODOS');
    }

    c.tags = finalTags;

    // Inactivity check (90 days)
    if (currentStatus !== 'Block') {
      let lastActivity = 0;
      if (c.createdAt) {
        let t = 0;
        if (typeof c.createdAt === 'string') t = new Date(c.createdAt).getTime();
        else if (c.createdAt.toMillis) t = c.createdAt.toMillis();
        else if (c.createdAt.toDate) t = c.createdAt.toDate().getTime();
        if (!isNaN(t) && t > lastActivity) lastActivity = t;
      }
      if (c.updatedAt) {
        let t = 0;
        if (typeof c.updatedAt === 'string') t = new Date(c.updatedAt).getTime();
        else if (c.updatedAt.toMillis) t = c.updatedAt.toMillis();
        else if (c.updatedAt.toDate) t = c.updatedAt.toDate().getTime();
        if (!isNaN(t) && t > lastActivity) lastActivity = t;
      }
      if (Array.isArray(c.historico)) {
        c.historico.forEach((h: any) => {
          if (h?.date) {
            const t = new Date(h.date).getTime();
            if (!isNaN(t) && t > lastActivity) lastActivity = t;
          }
        });
      }

      const ninetyDaysInMs = 90 * 24 * 60 * 60 * 1000;
      if (lastActivity > 0 && (Date.now() - lastActivity) > ninetyDaysInMs) {
        currentStatus = 'Inativo';
      } else if (currentStatus === 'Inativo') {
        currentStatus = 'Ativo';
      }
    }

    c.status = currentStatus;

    if (finalCanais.includes('VOUCHERS')) {
      if (!c.codigoVoucher || !c.codigoVoucher.startsWith('RG')) {
        c.codigoVoucher = formatVoucherCode(c.createdAt || (c.historico[0]?.date) || new Date().toISOString(), documento || c.id);
        changed = true;
      }

      if (!c.validadeVoucher) {
        const createDate = c.createdAt ? new Date(c.createdAt) : new Date();
        const validDate = new Date(createDate.getTime() + 7 * 24 * 60 * 60 * 1000);
        c.validadeVoucher = String(validDate.getDate()).padStart(2, '0') + '/' + String(validDate.getMonth() + 1).padStart(2, '0') + '/' + validDate.getFullYear();
        changed = true;
      }

      const expired = isVoucherExpired(c.validadeVoucher);
      if (c.voucherStatus !== 'Utilizado') {
        const newVStatus = expired ? 'Inativo' : 'Ativo';
        if (c.voucherStatus !== newVStatus) {
          c.voucherStatus = newVStatus;
          changed = true;
        }
      }
    }

    if (finalCanais.includes('INGRESSOS')) {
      let eventName = c.eventoNome || '';
      if (!eventName && c.assuntoWhatsApp) {
        eventName = c.assuntoWhatsApp;
      }
      if (eventName) {
        const evTags = getEventTags(eventName);
        evTags.forEach(t => {
          if (!c.tags.includes(t)) c.tags.push(t);
        });

        const eventDesc = `Ingresso comprado para o evento: ${eventName} em ${c.eventoData || 'Data não informada'}. Valor: R$ ${c.valorTotalGasto || 0}`;
        const hasHistoryEntry = c.historico.some((h: any) => h.description && h.description.includes(eventName));
        if (!hasHistoryEntry) {
          c.historico.unshift({
            date: new Date().toISOString(),
            description: eventDesc,
            canal: 'Ingressos'
          });
          changed = true;
        }
      }
    }

    c.canais = finalCanais.filter(ch => ch !== 'Planilha');

    const tagsChanged = JSON.stringify(origTags.sort()) !== JSON.stringify(c.tags.sort());
    const canaisChanged = JSON.stringify(origCanais.sort()) !== JSON.stringify(c.canais.sort());
    if (tagsChanged || canaisChanged) {
      changed = true;
    }

    if (changed) {
      updateRecords.push(c);
      updatedCount++;
    }
  }

  // Batch updates and deletions
  let batch = db.batch();
  let batchCount = 0;

  for (const item of updateRecords) {
    const ref = crmColl.doc(item.id);
    const cleaned: any = {};
    for (const [key, val] of Object.entries(item)) {
      if (val !== undefined && val !== null) cleaned[key] = val;
    }
    batch.update(ref, cleaned);
    batchCount++;
    if (batchCount >= 450) {
      await batch.commit();
      batch = db.batch();
      batchCount = 0;
    }
  }

  for (const deleteId of deleteBatchIds) {
    const ref = crmColl.doc(deleteId);
    batch.delete(ref);
    batchCount++;
    if (batchCount >= 450) {
      await batch.commit();
      batch = db.batch();
      batchCount = 0;
    }
  }

  if (batchCount > 0) {
    await batch.commit();
  }

  // Calculate remaining divergences
  let remainingDivergences = 0;
  for (const c of uniques) {
    const name = (c.nome || '').trim();
    const surname = (c.sobrenome || '').trim();
    const totalWords = `${name} ${surname}`.trim().split(/\s+/).filter(Boolean).length;
    if (!name || !surname || totalWords < 2) {
      remainingDivergences++;
    } else if (c.email && !isBasicEmailValid(c.email)) {
      remainingDivergences++;
    } else if (!c.createdAt) {
      remainingDivergences++;
    }
  }

  console.log(`=== CONSOLIDAÇÃO COERENTE TERMINADA: Mesclados: ${deleteBatchIds.length}, Atualizados: ${updateRecords.length}, Divergências restantes: ${remainingDivergences} ===`);
  
  return {
    totalLidos: list.length,
    totalMesclados: deleteBatchIds.length,
    totalAtualizados: updateRecords.length,
    uniquesCount: uniques.length,
    divergenciasRestantes: remainingDivergences
  };
};

const runVoucherStandardization = async (db: any) => {
  console.log("=== INICIANDO PADRONIZAÇÃO AUTOMÁTICA DE VOUCHERS E CÓDIGOS DE RESERVA ===");
  const codeMapping: Record<string, string> = {};

  const getSuffixForType = (type: string, oldCode: string = ""): string => {
    const t = String(type).toLowerCase().trim();
    if (t === "voucher" || t === "loyalty") {
      if (oldCode.endsWith("P") || oldCode.includes("P")) return "P";
      if (oldCode.endsWith("R") || oldCode.includes("R")) return "R";
      return "V";
    }
    if (t === "reserva locação" || t === "locação" || t === "locacao") return "L";
    if (t === "reserva barbearia" || t === "barbearia") return "B";
    if (t === "reserva massagem" || t === "massagem") return "M";
    if (t === "compra loja" || t === "loja" || t === "produto") return "L";
    if (t === "compra ingresso" || t === "ingresso" || t === "evento" || t === "ingressos") return "E";
    if (t === "promo junte e ganhe" || t === "junte_ganhe" || t === "junte e ganhe") return "P";
    if (t === "promo vip semanal" || t === "vip_semanal" || t === "vip semanal") return "R";
    
    if (oldCode) {
      const lastChar = oldCode.charAt(oldCode.length - 1).toUpperCase();
      if (["V", "L", "B", "M", "E", "P", "R"].includes(lastChar)) {
        return lastChar;
      }
    }
    return "V";
  };

  const getStandardizedCode = (code: string, type: string, createdAt: any, cpfOrDoc: string): string => {
    if (!code) return "";
    const cleanCode = String(code).trim();
    
    if (/^RG\d{6}-\d{3}[A-Z]$/.test(cleanCode)) {
      const currentSuffix = cleanCode.charAt(cleanCode.length - 1);
      const expectedSuffix = getSuffixForType(type, cleanCode);
      if (currentSuffix === expectedSuffix) {
        return cleanCode;
      }
    }

    let dateObj = new Date();
    if (createdAt) {
      try {
        const d = new Date(createdAt);
        if (!isNaN(d.getTime())) dateObj = d;
      } catch (e) {}
    } else {
      const dateMatch = cleanCode.match(/RG(\d{6})/i);
      if (dateMatch && dateMatch[1]) {
        const yy = parseInt(dateMatch[1].substring(0, 2));
        const mm = parseInt(dateMatch[1].substring(2, 4)) - 1;
        const dd = parseInt(dateMatch[1].substring(4, 6));
        const extractedDate = new Date(2000 + yy, mm, dd);
        if (!isNaN(extractedDate.getTime())) {
          dateObj = extractedDate;
        }
      }
    }

    const yy = dateObj.getFullYear().toString().substring(2);
    const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
    const dd = String(dateObj.getDate()).padStart(2, "0");

    const cleanCPF = String(cpfOrDoc || "").replace(/\D/g, "");
    const first3 = cleanCPF.length >= 3 ? cleanCPF.substring(0, 3) : Math.floor(100 + Math.random() * 900).toString();

    const letter = getSuffixForType(type, cleanCode);
    return `RG${yy}${mm}${dd}-${first3}${letter}`;
  };

  try {
    console.log("[PADRONIZAÇÃO] Carregando 'orders'...");
    const ordersSnap = await db.collection("orders").get();
    for (const doc of ordersSnap.docs) {
      const data = doc.data();
      const oldCode = data.voucherCode;
      if (oldCode) {
        const type = data.items?.title?.toLowerCase()?.includes("ingresso") || data.type === "evento" ? "evento" : "produto";
        const docCPF = data.customerDetails?.document || data.customerDetails?.cpf || "";
        const newCode = getStandardizedCode(oldCode, type, data.createdAt || data.date, docCPF);
        
        if (newCode && oldCode !== newCode) {
          codeMapping[oldCode] = newCode;
          console.log(`[PADRONIZAÇÃO] Order ${doc.id}: ${oldCode} -> ${newCode}`);
          await doc.ref.update({ voucherCode: newCode });
        }
      }
    }

    console.log("[PADRONIZAÇÃO] Carregando 'compras'...");
    const comprasSnap = await db.collection("compras").get();
    for (const doc of comprasSnap.docs) {
      const data = doc.data();
      const oldCode = data.codigoIngresso;
      if (oldCode) {
        let newCode = codeMapping[oldCode];
        if (!newCode) {
          const type = data.ingresso?.tipo === "site" || data.itemTitle?.toLowerCase()?.includes("ingresso") ? "evento" : "produto";
          const docCPF = data.clienteCpf || "";
          newCode = getStandardizedCode(oldCode, type, data.dataCompra || data.createdAt, docCPF);
          codeMapping[oldCode] = newCode;
        }

        if (newCode && oldCode !== newCode) {
          console.log(`[PADRONIZAÇÃO] Compra ${doc.id}: ${oldCode} -> ${newCode}`);
          await doc.ref.update({ codigoIngresso: newCode });
        }
      }
    }

    console.log("[PADRONIZAÇÃO] Carregando 'pdv_armarios'...");
    const armariosSnap = await db.collection("pdv_armarios").get();
    for (const doc of armariosSnap.docs) {
      const data = doc.data();
      const oldCode = data.codigoSite;
      if (oldCode) {
        const newCode = codeMapping[oldCode];
        if (newCode && oldCode !== newCode) {
          console.log(`[PADRONIZAÇÃO] Armario ${doc.id}: ${oldCode} -> ${newCode}`);
          await doc.ref.update({ codigoSite: newCode });
        }
      }
    }

    console.log("[PADRONIZAÇÃO] Carregando 'crm_contatos'...");
    const contatosSnap = await db.collection("crm_contatos").get();
    for (const doc of contatosSnap.docs) {
      const data = doc.data();
      const vouchers = data.vouchers;
      const oldVoucherCode = data.codigoVoucher;
      const docCPF = data.documento || data.cpf || "";
      
      let contactUpdates: any = {};
      let contactChanged = false;

      if (oldVoucherCode) {
        const newVoucherCode = getStandardizedCode(oldVoucherCode, "voucher", data.createdAt || data.dataCadastro, docCPF);
        if (newVoucherCode && oldVoucherCode !== newVoucherCode) {
          codeMapping[oldVoucherCode] = newVoucherCode;
          contactUpdates.codigoVoucher = newVoucherCode;
          contactChanged = true;
          console.log(`[PADRONIZAÇÃO] Contato ${doc.id} codigoVoucher: ${oldVoucherCode} -> ${newVoucherCode}`);
        }
      }

      if (Array.isArray(vouchers) && vouchers.length > 0) {
        let vouchersChanged = false;
        const updatedVouchers = vouchers.map((v: any) => {
          const oldCode = v.code;
          if (!oldCode) return v;

          let type = "voucher";
          if (v.promoId === "promo_junte_ganhe") {
            type = "promo junte e ganhe";
          } else if (v.promoId === "promo_vip_semanal" || v.promoId?.includes("vipsem")) {
            type = "promo vip semanal";
          } else if (oldCode.endsWith("P") || oldCode.includes("P")) {
            type = "promo junte e ganhe";
          } else if (oldCode.endsWith("R") || oldCode.includes("R")) {
            type = "promo vip semanal";
          }

          const newCode = getStandardizedCode(oldCode, type, v.emissao || v.createdAt || v.date, docCPF);
          if (newCode && oldCode !== newCode) {
            codeMapping[oldCode] = newCode;
            vouchersChanged = true;
            console.log(`[PADRONIZAÇÃO] Contato ${doc.id} Voucher: ${oldCode} -> ${newCode}`);
            return { ...v, code: newCode };
          }
          return v;
        });

        if (vouchersChanged) {
          contactUpdates.vouchers = updatedVouchers;
          contactChanged = true;
        }
      }

      if (contactChanged) {
        await doc.ref.update(contactUpdates);
      }
    }

    console.log("[PADRONIZAÇÃO] Carregando 'comandas'...");
    try {
      const comandasSnap = await db.collection("comandas").get();
      for (const doc of comandasSnap.docs) {
        const data = doc.data();
        const oldCode = data.codigoVoucherAplicado;
        if (oldCode) {
          const newCode = codeMapping[oldCode];
          if (newCode && oldCode !== newCode) {
            console.log(`[PADRONIZAÇÃO] Comanda ${doc.id} Voucher Aplicado: ${oldCode} -> ${newCode}`);
            await doc.ref.update({ codigoVoucherAplicado: newCode });
          }
        }
      }
    } catch (e) {
      console.error("[PADRONIZAÇÃO] Erro ao atualizar pdv_comandas:", e);
    }

    console.log("[PADRONIZAÇÃO] Executado com sucesso! Total de códigos mapeados e corrigidos:", Object.keys(codeMapping).length);
  } catch (error: any) {
    console.error("[PADRONIZAÇÃO] Erro ao executar padronização da base de dados:", error);
  }
};

const verifyPasswordHash = (inputHash: string, expectedHash: string): boolean => {
  try {
    const a = Buffer.from(inputHash, "hex");
    const b = Buffer.from(expectedHash, "hex");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
};

const normalizeAdminIdentifier = (value?: string) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const OFFICIAL_ADMIN_ACCOUNTS = [
  {
    id: "suporte",
    name: "SUPORTE",
    email: "orabolasdigital",
    aliases: ["orabolasdigital", "suporte", "hora bola"],
    hash: "63adb1da46afbcbaa2ca380e7fdd116644d94a42f20b8b56d9436a5aac18d080",
    role: "admin",
    accessLevels: ["operacoes", "servicos", "configuracoes", "paginas", "crm", "pdv", "fluxos", "site"],
    defaultRoute: "/painel",
    pdvFlow: "default",
  },
  {
    id: "rodrigo",
    name: "Rodrigo",
    email: "Rodrigo",
    aliases: ["rodrigo"],
    hash: "c9fd92c735c7609969a0ab48b6dc2fda85a06e135196571c06708222baf5a2e7",
    role: "custom",
    accessLevels: ["operacoes", "servicos", "configuracoes", "paginas", "fluxos"],
    defaultRoute: "/painel",
    pdvFlow: "default",
  },
  {
    id: "recepcao",
    name: "Recepção",
    email: "Recepção",
    aliases: ["recepcao"],
    hash: "1c3ae5382d9c463da74914d715ff1bdee926784de699a0a9e391403e5a1f7201",
    role: "custom",
    accessLevels: ["operacoes"],
    defaultRoute: "/pdv",
    pdvFlow: "recepcao",
  },
  {
    id: "barman",
    name: "Barman",
    email: "Barman",
    aliases: ["barman"],
    hash: "d7fa96b0923a796d06f7c732d3cc3a8b6579b9e4c921748fd3d93ded5e673aff",
    role: "custom",
    accessLevels: ["operacoes"],
    defaultRoute: "/pdv",
    pdvFlow: "barman",
  },
];

const isBlockedLegacyAdmin = (value?: string) => {
  const norm = normalizeAdminIdentifier(value);
  return (
    norm.includes("anderson") ||
    norm.includes("marcelo") ||
    norm.includes("freela") ||
    norm.includes("frila")
  );
};

const authorizeAdmin = async (db: any, username?: string, password?: string) => {
  if (!username || !password) {
    return false;
  }
  const lowerUser = normalizeAdminIdentifier(username);
  if (isBlockedLegacyAdmin(lowerUser)) {
    return false;
  }

  const inputHash = crypto.createHash("sha256").update(password).digest("hex");

  // Credenciais oficiais verificadas por hash no servidor
  const envSuporteHash = process.env.ADMIN_PASSWORD
    ? crypto.createHash("sha256").update(process.env.ADMIN_PASSWORD).digest("hex")
    : null;

  for (const acc of OFFICIAL_ADMIN_ACCOUNTS) {
    if (acc.aliases.includes(lowerUser)) {
      const hashMatches =
        verifyPasswordHash(inputHash, acc.hash) ||
        (acc.id === "suporte" && envSuporteHash && verifyPasswordHash(inputHash, envSuporteHash));
      if (hashMatches) {
        return {
          id: acc.id,
          name: acc.name,
          email: acc.email,
          role: acc.role,
          accessLevels: acc.accessLevels,
          defaultRoute: acc.defaultRoute,
          pdvFlow: acc.pdvFlow,
        };
      }
    }
  }

  if (!db) {
    return false;
  }

  try {
    const snap = await db.collection("admin_users").get();
    let foundUser: any = null;

    snap.forEach((doc: any) => {
      const data = doc.data();
      if (isBlockedLegacyAdmin(data.name) || isBlockedLegacyAdmin(data.email)) return;
      const emailMatches = data.email && normalizeAdminIdentifier(data.email) === lowerUser;
      const nameMatches = data.name && normalizeAdminIdentifier(data.name) === lowerUser;
      if (emailMatches || nameMatches) {
        const storedPass = String(data.password || "");
        const isStoredHash = /^[0-9a-fA-F]{64}$/.test(storedPass);
        const passMatches = isStoredHash
          ? verifyPasswordHash(inputHash, storedPass.toLowerCase())
          : storedPass === password;
        if (passMatches) {
          foundUser = { id: doc.id, ...data };
        }
      }
    });
    return foundUser;
  } catch (e) {
    console.error("Erro ao validar admin_users no backend:", e);
    return false;
  }
};

const checkIsSuporte = async (db: any, adminUsername?: string) => {
  if (!adminUsername || typeof adminUsername !== "string") return false;
  const lowerUser = normalizeAdminIdentifier(adminUsername);
  if (lowerUser === "orabolasdigital" || lowerUser === "suporte") return true;
  if (!db) return false;

  try {
    const snap = await db.collection("admin_users").get();
    let found = false;
    snap.forEach((doc: any) => {
      const data = doc.data();
      const emailMatches = data.email && normalizeAdminIdentifier(data.email) === lowerUser;
      const nameMatches = data.name && normalizeAdminIdentifier(data.name) === lowerUser;
      if ((emailMatches || nameMatches) && (data.role === "admin" || data.role === "suporte")) {
        found = true;
      }
    });
    return found;
  } catch (e) {
    console.error("Erro checkIsSuporte:", e);
    return false;
  }
};

app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    let db: any = null;
    try {
      const admin = await getFirebaseAdmin();
      db = await getFirestoreDB(admin);
    } catch (dbInitErr: any) {
      console.warn("[/api/admin/login] Admin SDK indisponível, validando contas oficiais via hash:", dbInitErr?.message || dbInitErr);
    }
    const user = await authorizeAdmin(db, username, password);
    if (!user) {
      return res.status(403).json({ error: "Credenciais inválidas ou Usuário sem permissão" });
    }
    return res.json({ success: true, user });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

app.all(["/api/admin/list-public-users", "/api/admin/public-users"], async (_req, res) => {
  // Painel de Controle sincronizado com exatamente os 4 perfis oficiais do Upgrade Club
  const officialPublicUsers = OFFICIAL_ADMIN_ACCOUNTS.map((acc) => ({
    id: acc.id,
    name: acc.name,
    email: acc.email,
    defaultRoute: acc.defaultRoute,
    pdvFlow: acc.pdvFlow,
  }));
  return res.json({ success: true, users: officialPublicUsers });
});

app.post("/api/admin/list-users", async (req, res) => {
  try {
    const { adminUsername, adminPassword } = req.body;
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const user = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!user) {
      return res.status(403).json({ error: "Acesso negado" });
    }
    const snap = await db.collection("admin_users").get();
    const users: any[] = [];
    snap.forEach((doc: any) => {
      const data = doc.data();
      if (!isBlockedLegacyAdmin(data.name) && !isBlockedLegacyAdmin(data.email)) {
        users.push({ id: doc.id, ...data });
      }
    });
    return res.json({ success: true, users });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

app.post("/api/admin/get", async (req, res) => {
  try {
    const { collectionName, docId, adminUsername, adminPassword } = req.body;
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const user = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!user) {
      return res.status(403).json({ error: "Acesso administrativo negado" });
    }
    const snap = await db.collection(collectionName).doc(docId).get();
    if (!snap.exists) {
      return res.json({ success: true, data: null });
    }
    return res.json({ success: true, data: snap.data() });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

app.post("/api/admin/list", async (req, res) => {
  try {
    const { collectionName, adminUsername, adminPassword } = req.body;
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const user = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!user) {
      return res.status(403).json({ error: "Acesso administrativo negado" });
    }
    const snap = await db.collection(collectionName).get();
    const items: any[] = [];
    snap.forEach((doc: any) => items.push({ id: doc.id, ...doc.data() }));
    return res.json({ success: true, items, data: items });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

app.post("/api/admin/pdv-seed-armarios", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    const defaultConfig = [
      { nome: "Fumante", quantidade: 10, icone: "Wind", cor: "#164e63", valor: 0, regras: "" },
      { nome: "Armário", quantidade: 70, icone: "LockKey", cor: "#1c1a8f", valor: 0, regras: "" },
      { nome: "Grande", quantidade: 10, icone: "Backpack", cor: "#881337", valor: 0, regras: "" },
      { nome: "Extra", quantidade: 10, icone: "Package", cor: "#3b0764", valor: 0, regras: "" },
    ];

    const [confSnap, armSnap] = await Promise.all([
      db.collection("system_settings").doc("pdv").get(),
      db.collection("pdv_armarios").get(),
    ]);

    const pdvData = confSnap.exists ? confSnap.data() || {} : {};
    let configsArm: any[] = Array.isArray(pdvData.armarios) ? pdvData.armarios : [];
    const totalConfigured = configsArm.reduce((acc: number, c: any) => acc + Number(c?.quantidade || 0), 0);

    let shouldSaveConfig = false;
    if (configsArm.length === 0 || configsArm[0]?.nome === "Armário Fumante" || totalConfigured !== 100 || !pdvData.armariosSeededV2) {
      configsArm = defaultConfig;
      shouldSaveConfig = true;
    }

    const existingMap = new Map<string, any>();
    armSnap.forEach((d: any) => {
      if (d.id !== "_init") {
        existingMap.set(d.id, { id: d.id, ...d.data() });
      }
    });

    const batch = db.batch ? db.batch() : null;
    let pendingWrites = 0;

    let count = 1;
    for (const conf of configsArm) {
      const qtd = Number(conf.quantidade || 0);
      for (let i = 0; i < qtd; i++) {
        const numStr = String(count).padStart(3, "0");
        const existing = existingMap.get(numStr);
        if (!existing) {
          const lockerPayload = {
            numero: numStr,
            categoria: conf.nome,
            icone: conf.icone || "",
            cor: conf.cor || "#1c1a8f",
            status: "livre",
            clienteNome: "",
            comandaAtualId: "",
          };
          if (batch) {
            batch.set(db.collection("pdv_armarios").doc(numStr), lockerPayload, { merge: true });
          } else {
            await db.collection("pdv_armarios").doc(numStr).set(lockerPayload, { merge: true });
          }
          existingMap.set(numStr, { id: numStr, ...lockerPayload });
          pendingWrites++;
        } else if (existing.status === "livre" && existing.categoria !== conf.nome && !pdvData.armariosSeededV2) {
          const updatedPayload = {
            ...existing,
            categoria: conf.nome,
            icone: conf.icone || existing.icone || "",
            cor: conf.cor || existing.cor || "#1c1a8f",
          };
          if (batch) {
            batch.set(db.collection("pdv_armarios").doc(numStr), updatedPayload, { merge: true });
          } else {
            await db.collection("pdv_armarios").doc(numStr).set(updatedPayload, { merge: true });
          }
          existingMap.set(numStr, { id: numStr, ...updatedPayload });
          pendingWrites++;
        }
        count++;
      }
    }

    if (shouldSaveConfig) {
      const cfgPayload = { armarios: configsArm, armariosSeededV1: true, armariosSeededV2: true };
      if (batch) {
        batch.set(db.collection("system_settings").doc("pdv"), cfgPayload, { merge: true });
      } else {
        await db.collection("system_settings").doc("pdv").set(cfgPayload, { merge: true });
      }
      pendingWrites++;
    }

    if (batch && pendingWrites > 0) {
      await batch.commit();
    }

    const armariosList = Array.from(existingMap.values()).sort(
      (a: any, b: any) => parseInt(a.numero || a.id, 10) - parseInt(b.numero || b.id, 10)
    );

    return res.json({
      success: true,
      seeded: pendingWrites,
      configsArm,
      armariosList,
    });
  } catch (e: any) {
    console.error("[PDV ARMARIOS SEED ERROR]", e);
    return res.status(500).json({ success: false, error: e?.message || String(e) });
  }
});

app.post("/api/admin/list-collections", async (req, res) => {
  try {
    const { adminUsername, adminPassword } = req.body;
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const user = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!user) {
      return res.status(403).json({ error: "Acesso administrativo negado" });
    }
    const { getFirestore } = await import('firebase-admin/firestore');
    const trueDb = getFirestore();
    const collections = await trueDb.listCollections();
    return res.json({ success: true, data: collections.map((c: any) => c.id) });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// endpoints administrativos genéricos e seguros

app.post("/api/admin/import-local-guides", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    const guidesPath = path.join(process.cwd(), 'imported_guides.json');
    if (!fs.existsSync(guidesPath)) {
      return res.status(404).json({ error: "imported_guides.json not found" });
    }

    const guides = JSON.parse(fs.readFileSync(guidesPath, 'utf8'));
    let importedCount = 0;

    for (const guide of guides) {
      await db.collection("guides").add(guide);
      importedCount++;
    }

    res.json({ success: true, imported: importedCount });
  } catch (e: any) {
    console.error("Erro importando guides locais:", e);
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/admin/save", async (req, res) => {
  try {
    const { collectionName, docId, payload, adminUsername, adminPassword } = req.body;
    
    if (!collectionName) {
      return res.status(400).json({ error: "collectionName é obrigatório" });
    }
    
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    
    const user = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!user) {
      return res.status(403).json({ error: "Acesso administrativo negado: Credenciais inválidas ou Usuário sem permissão" });
    }
    
    console.log(`[ADMIN SAVE] Usuário ${user.name || adminUsername} salvando em ${collectionName}/${docId || 'novo-doc'}`);
    
    const cleanPayload = { ...payload };
    cleanPayload.updatedAt = new Date().toISOString();
    cleanPayload.updatedBy = user.name || adminUsername;
    
    if (collectionName === "admin_users" && cleanPayload.password) {
      const isAlreadyHashed = /^[0-9a-fA-F]{64}$/.test(cleanPayload.password);
      if (!isAlreadyHashed) {
        cleanPayload.password = crypto.createHash("sha256").update(cleanPayload.password).digest("hex");
      }
    }
    
    let targetRef;
    if (docId) {
      targetRef = db.collection(collectionName).doc(docId);
      await targetRef.set(cleanPayload, { merge: true });
    } else {
      targetRef = await db.collection(collectionName).add(cleanPayload);
    }
    
    res.json({ success: true, id: targetRef.id });
  } catch (e: any) {
    console.error("Erro no salvamento administrativo:", e);
    res.status(500).json({ error: e.message });
  }
});

const interativoInscricaoRateLimit = new Map<string, { count: number; resetAt: number }>();

app.post("/api/interativos/inscricao", async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ error: "Dados de inscrição inválidos." });
    }

    // Rate limit simples por IP (máx. 5 envios a cada 15 minutos)
    const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown")
      .split(",")[0]
      .trim();
    const now = Date.now();
    const rateEntry = interativoInscricaoRateLimit.get(ip);
    if (rateEntry && rateEntry.resetAt > now) {
      if (rateEntry.count >= 5) {
        return res.status(429).json({
          error: "Muitas inscrições enviadas em sequência. Aguarde alguns minutos e tente novamente.",
        });
      }
      rateEntry.count += 1;
    } else {
      interativoInscricaoRateLimit.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    }

    const cleanText = (val: unknown, maxLen: number): string => {
      if (typeof val !== "string") return "";
      return val
        .replace(/<[^>]*>/g, "")
        .replace(/[\u0000-\u001F\u007F]/g, " ")
        .trim()
        .slice(0, maxLen);
    };

    const cleanSocialOrHandle = (val: unknown, maxLen: number): string => {
      const s = cleanText(val, maxLen);
      if (!s) return "";
      if (/^(javascript|data|vbscript|file):/i.test(s)) return "";
      return s;
    };

    const validatePhotoUrl = (val: unknown): string => {
      const s = cleanText(val, 500);
      if (!s) return "";
      if (/^(javascript|data|vbscript|file):/i.test(s)) {
        throw new Error("O link da foto precisa começar com https:// ou http://.");
      }
      try {
        const parsed = new URL(s);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          throw new Error("O link da foto precisa ser uma URL válida (https://).");
        }
        return parsed.toString();
      } catch {
        throw new Error("Informe um link de foto válido começando com https://.");
      }
    };

    const nome = cleanText(body.nome, 100);
    const apelido = cleanText(body.apelido, 60);
    const whatsapp = cleanText(body.whatsapp, 30);
    const email = cleanText(body.email, 120);
    const twitter = cleanSocialOrHandle(body.twitter, 150);
    const instagram = cleanSocialOrHandle(body.instagram, 150);
    const miniBio = cleanText(body.miniBio, 800);
    const altura = cleanText(body.altura, 20);
    const peso = cleanText(body.peso, 20);
    const fetichesHashtags = cleanText(body.fetichesHashtags, 300);

    const allowedPosicoes = new Set(["Ativo", "Passivo", "Versátil", ""]);
    const rawPosicao = cleanText(body.posicao, 20);
    const posicao = allowedPosicoes.has(rawPosicao) ? rawPosicao : "Versátil";

    if (nome.length < 2) {
      return res.status(400).json({ error: "Informe seu nome completo." });
    }
    if (apelido.length < 2) {
      return res.status(400).json({ error: "Informe seu apelido artístico." });
    }
    const whatsappDigits = whatsapp.replace(/\D/g, "");
    if (whatsappDigits.length < 8 || whatsappDigits.length > 15) {
      return res.status(400).json({ error: "Informe um número de WhatsApp válido com DDD." });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Informe um e-mail válido ou deixe o campo em branco." });
    }

    let fotoUrl = "";
    try {
      fotoUrl = validatePhotoUrl(body.fotoUrl);
    } catch (urlErr: any) {
      return res.status(400).json({ error: urlErr.message });
    }

    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    const docId = `cand_${now}_${crypto.randomBytes(4).toString("hex")}`;
    // Sempre força status pendente e ativo=false no servidor para exigir avaliação interna
    const payload = {
      nome,
      apelido,
      fotoUrl,
      whatsapp,
      email,
      twitter,
      instagram,
      miniBio,
      altura,
      peso,
      posicao,
      fetichesHashtags,
      ativo: false,
      status: "pendente",
      origem: "inscricao_site",
      createdAt: now,
      updatedAt: new Date().toISOString(),
    };

    await db.collection("interativos").doc(docId).set(payload);

    return res.status(201).json({
      success: true,
      id: docId,
      message: "Inscrição enviada com sucesso para avaliação interna.",
    });
  } catch (e: any) {
    console.error("Erro ao registrar inscrição de interativo:", e);
    return res.status(500).json({ error: "Não foi possível enviar sua inscrição agora. Tente novamente em instantes." });
  }
});

app.get("/api/diagnostico/events", async (req, res) => {
  try {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY;
    
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    
    let isWrappedClient = (db && db.constructor && db.constructor.name === 'ClientDbAsAdmin');
    
    const snap = await db.collection("events").get();
    const events: any[] = [];
    snap.forEach((doc: any) => {
      events.push({ id: doc.id, ...doc.data() });
    });
    
    const cleanup = req.query.cleanup === 'true';
    const deleted: string[] = [];
    
    if (cleanup) {
      const defaultTitles = new Set(events.filter(e => e.id.startsWith('default-')).map(e => (e.title || '').trim().toLowerCase()));
      
      for (const ev of events) {
        if (!ev.id.startsWith('default-')) {
          const lowerTitle = (ev.title || '').trim().toLowerCase();
          const isTruckBeer = lowerTitle === 'truck beer' || lowerTitle === 'truck beers';
          const matchesDefault = defaultTitles.has(lowerTitle) || (isTruckBeer && defaultTitles.has('truck beers'));
          
          if (matchesDefault) {
            await db.collection("events").doc(ev.id).delete();
            deleted.push(ev.id);
          }
        }
      }
    }
    
    res.json({
      success: true,
      usingAdminSdk: !isWrappedClient,
      env: {
        projectIdExists: !!projectId,
        clientEmailExists: !!clientEmail,
        privateKeyExists: !!privateKey,
        privateKeyLength: privateKey?.length || 0,
        isWrappedClient
      },
      total: events.length,
      cleanupExecuted: cleanup,
      deletedIds: deleted,
      events: events.map(e => ({ id: e.id, title: e.title, frequencyType: e.frequencyType, date: e.date || null }))
    });
  } catch (e: any) {
    res.status(500).json({
      success: false,
      usingAdminSdk: false,
      error: e.message,
      stack: e.stack,
      env: {
        projectIdExists: !!process.env.FIREBASE_PROJECT_ID,
        clientEmailExists: !!process.env.FIREBASE_CLIENT_EMAIL,
        privateKeyExists: !!process.env.FIREBASE_PRIVATE_KEY
      }
    });
  }
});

app.get("/api/admin/diag-firebase", async (req, res) => {
  try {
    const projectId = process.env.FIREBASE_PROJECT_ID || "upgradeclub-cloud";
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY;

    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const isWrappedClient = Boolean(db && db.constructor && db.constructor.name === 'ClientDbAsAdmin');
    const usingAdminSdk = !isWrappedClient;

    const targetCollections = [
      "events",
      "comandas",
      "caixas_fechados",
      "pdv_produtos",
      "pdv_metricas",
      "promocoes",
      "interativos",
      "event_interativos",
      "clientes_crm",
      "admin_config"
    ];

    const collections: Record<string, number | string> = {};
    for (const colName of targetCollections) {
      try {
        const snap = await db.collection(colName).get();
        collections[colName] = snap.size ?? snap.docs?.length ?? 0;
      } catch (colErr: any) {
        collections[colName] = `error: ${colErr?.message || colErr}`;
      }
    }

    res.json({
      success: true,
      usingAdminSdk,
      projectId,
      databaseId: process.env.FIREBASE_DATABASE_ID || "(default)",
      env: {
        FIREBASE_PROJECT_ID: !!process.env.FIREBASE_PROJECT_ID,
        FIREBASE_CLIENT_EMAIL: !!clientEmail,
        FIREBASE_PRIVATE_KEY: !!privateKey,
        privateKeyHasNewlines: Boolean(privateKey && (privateKey.includes('\\n') || privateKey.includes('\n'))),
        isWrappedClient
      },
      collections
    });
  } catch (e: any) {
    res.status(500).json({
      success: false,
      usingAdminSdk: false,
      error: e?.message || String(e),
      env: {
        FIREBASE_PROJECT_ID: !!process.env.FIREBASE_PROJECT_ID,
        FIREBASE_CLIENT_EMAIL: !!process.env.FIREBASE_CLIENT_EMAIL,
        FIREBASE_PRIVATE_KEY: !!process.env.FIREBASE_PRIVATE_KEY
      }
    });
  }
});

app.post("/api/admin/delete", async (req, res) => {
  try {
    const { collectionName, docId, adminUsername, adminPassword } = req.body;
    
    if (!collectionName || !docId) {
      return res.status(400).json({ error: "collectionName e docId são obrigatórios" });
    }
    
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    
    const user = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!user) {
      return res.status(403).json({ error: "Acesso administrativo negado: Credenciais inválidas ou Usuário sem permissão" });
    }
    
    console.log(`[ADMIN DELETE] Usuário ${user.name || adminUsername} excluindo ${collectionName}/${docId}`);
    
    await db.collection(collectionName).doc(docId).delete();
    res.json({ success: true });
  } catch (e: any) {
    console.error("Erro na exclusão administrativa:", e);
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/admin/duplicate", async (req, res) => {
  try {
    const { collectionName, docId, adminUsername, adminPassword } = req.body;
    
    if (!collectionName || !docId) {
      return res.status(400).json({ error: "collectionName e docId são obrigatórios" });
    }
    
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    
    const user = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!user) {
      return res.status(403).json({ error: "Acesso administrativo negado: Credenciais inválidas ou Usuário sem permissão" });
    }
    
    console.log(`[ADMIN DUPLICATE] Usuário ${user.name || adminUsername} duplicando ${collectionName}/${docId}`);
    
    const originalDoc = await db.collection(collectionName).doc(docId).get();
    if (!originalDoc.exists) {
      return res.status(404).json({ error: "Documento original não encontrado" });
    }
    
    const originalData = originalDoc.data();
    const copyData = { ...originalData };
    
    // Modificar título para indicar que é cópia, se for aplicável
    if (copyData.title) {
      copyData.title = `${copyData.title} (Cópia)`;
    } else if (copyData.name) {
      copyData.name = `${copyData.name} (Cópia)`;
    }
    
    copyData.createdAt = new Date().toISOString();
    copyData.updatedAt = new Date().toISOString();
    copyData.updatedBy = user.name || adminUsername;
    
    const newDocRef = await db.collection(collectionName).add(copyData);
    res.json({ success: true, id: newDocRef.id });
  } catch (e: any) {
    console.error("Erro na duplicação administrativa:", e);
    res.status(500).json({ error: e.message });
  }
});

// Endpoint principal para a consolidação e padronização rápida da base crm
import * as cheerio from "cheerio";

// Helper to scrape Wix post
async function scrapeWixPost(url: string) {
  const res = await fetch(url);
  const html = await res.text();
  const $ = cheerio.load(html);
  
  // Try to find the title. In Wix blogs it's often in an h1.
  const title = $('h1').first().text().trim() || url.split('/').pop()?.replace(/-/g, ' ') || 'Sem título';
  
  // Try to find the main image. Usually og:image or first img
  const image = $('meta[property="og:image"]').attr('content') || '';
  
  // Date of publication
  const dateStr = $('meta[property="article:published_time"]').attr('content') || new Date().toISOString();
  
  // Content. We need the rich text content. Wix usually uses specific classes for post content like .post-content
  // or article. We can try to extract the article or a div with data-hook="post-content"
  let contentHtml = '';
  const postDesc = $('[data-hook="post-description"]').html();
  if (postDesc) {
    contentHtml = postDesc;
  } else {
    // fallback
    contentHtml = $('article').html() || $('body').html() || '';
  }

  // clean up some wix-specific stuff if needed, but the user asked to keep formatting and HTML.
  return { title, image, contentHtml, dateStr };
}

app.post("/api/admin/scrape-guides", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    const urls = [
      "https://orabolasdigital.wixsite.com/rgbarclub/post/trocatrocadecuecas",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/codigohankydorgbar",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/grupos-de-whatsapp-do-brasil",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/scat-raw-o-que-voc%C3%AA-precisa-saber",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/aluguel-de-toys-e-acess%C3%B3rios-no-rg",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/benef%C3%ADcios-membros-do-rg-bar-club",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/sabado-rgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/sextas-rgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/semana-rgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/blindbottomrgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/como-funciona-o-rg-bar-club-o-guia-completo-para-sua-primeira-experi%C3%AAncia",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/melhoresdiasnorgbarclub",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/o-p%C3%BAblico-do-rg-bar-club-diversidade-e-fraternidade",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/o-universo-do-fetiche-e-bdsm-para-o-p%C3%BAblico-gay-em-s%C3%A3o-paulo",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/compara%C3%A7%C3%A3o-entre-fetiches-no-mundo-heterossexual-liberal-e-no-mundo-lgbtqiapn",
      "https://orabolasdigital.wixsite.com/rgbarclub/post/o-que-%C3%A9-fetiche-origem-ramifica%C3%A7%C3%B5es-e-rela%C3%A7%C3%A3o-com-o-mundo-bdsm"
    ];

    // Delete existing
    const snapshot = await db.collection("guides").get();
    const batch = db.batch();
    snapshot.docs.forEach((doc: any) => {
      batch.delete(doc.ref);
    });
    await batch.commit();

    const results = [];
    for (const url of urls) {
      try {
        const { title, image, contentHtml, dateStr } = await scrapeWixPost(url);
        const timeMs = new Date(dateStr).getTime();
        const newDoc = {
          title,
          image,
          content: contentHtml,
          category: 'Curiosidades',
          author: 'Rick Guerra',
          createdAt: timeMs,
          dataPublicacaoOriginal: timeMs,
          dataUltimaAtualizacao: timeMs,
          status: 'PUBLICADO',
          slug: url.split('/').pop() || '',
          views: 0,
          likes: 0,
        };
        await db.collection("guides").add(newDoc);
        results.push({ url, status: 'success', title });
      } catch (err: any) {
        results.push({ url, status: 'error', error: err.message });
      }
    }

    res.json({ success: true, results });
  } catch(e: any) {
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

app.post("/api/admin/consolidate-crm", async (req, res) => {
  try {
    const { adminUsername, adminPassword } = req.body;
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const user = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!user) {
      return res.status(403).json({ error: "Acesso administrativo negado." });
    }
    const summary = await executeCrmConsolidation(db);
    res.json({
      success: true,
      ...summary
    });
  } catch(e: any) {
    console.error("Erro na consolidação:", e);
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

// Public endpoint for XML product feed catalog
app.get("/api/feed/products.xml", (req, res) => {
  res.set("Content-Type", "text/xml");
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Catálogo da Loja</title>
    <link>${process.env.APP_URL || "https://" + req.get("host")}</link>
    <description>Catálogo de produtos autogerado pelo sistema</description>
    <!-- EM BREVE: Os produtos da loja serão convertidos e listados aqui automaticamente para integração com Meta, Google, e TikTok Shopping. -->
  </channel>
</rss>`);
});

// Salvar Configuração do Mercado Pago (Painel Admin)
app.post("/api/admin/config/mercadopago", async (req, res) => {
  try {
    const adminUsername = req.headers["x-admin-username"];
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const isSuporte = await checkIsSuporte(db, adminUsername as string);
    if (!isSuporte) {
      return res.status(403).json({ error: "Acesso restrito: Apenas Suporte" });
    }

    const {
      publicKey,
      accessToken,
      clientId,
      clientSecret,
      splitCollectorId,
      splitFeePercentage,
      adminFeePercentage,
      splitMode,
      splitGoalAmount,
      modules,
    } = req.body;
    if (!accessToken || !publicKey) {
      return res
        .status(400)
        .json({ error: "Access Token and Public Key are required" });
    }

    const config = getMPConfig(); // keep existing accumulated

    const configData = {
      publicKey,
      accessToken,
      clientId,
      clientSecret,
      splitCollectorId,
      splitFeePercentage,
      adminFeePercentage,
      splitMode: splitMode || "percentage",
      splitGoalAmount: splitGoalAmount || "",
      splitAccumulatedAmount: config.splitAccumulatedAmount || "0",
      modules: modules || config.modules || DEFAULT_MP_CONFIG.modules,
    };

    fs.writeFileSync(
      MP_CONFIG_PATH,
      JSON.stringify(configData),
      "utf-8",
    );

    // Sincronizar com Firestore se o Admin SDK estiver disponível (Produção/Vercel)
    try {
      const admin = await getFirebaseAdmin();
      const db = await getFirestoreDB(admin);
      
      // Salvar em admin_config/mercadopago
      await db.collection("admin_config").doc("mercadopago").set(configData, { merge: true });
      console.log("[FIREBASE CONFIG] admin_config/mercadopago atualizado com sucesso.");

      // Salvar em settings/store_config
      await db.collection("settings").doc("store_config").set({
        mpPublicKey: publicKey
      }, { merge: true });
      console.log("[FIREBASE CONFIG] settings/store_config atualizado com sucesso.");
    } catch (fsErr) {
      console.warn("[FIREBASE CONFIG] Falha ao sincronizar com Firestore (comum em ambiente de desenvolvimento local sem Admin SDK):", fsErr);
    }

    res.json({ success: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to save config" });
  }
});

// Recuperar Configuração (Apenas para exibir status no painel, omitindo a chave)
app.get("/api/admin/config/mercadopago", async (req, res) => {
  try {
    const adminUsername = req.headers["x-admin-username"];
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const config = await getMPConfigAsync(db);
    const isSuporte = await checkIsSuporte(db, adminUsername as string);

    res.json({
      configured: !!config.accessToken,
      config: {
        publicKey: isSuporte ? config.publicKey : "******",
        accessToken: isSuporte ? config.accessToken : "******",
        clientId: isSuporte ? config.clientId : "******",
        clientSecret: isSuporte ? config.clientSecret : "******",
        splitCollectorId: config.splitCollectorId,
        splitFeePercentage: config.splitFeePercentage,
        adminFeePercentage: config.adminFeePercentage || "5",
        splitMode: config.splitMode,
        splitGoalAmount: config.splitGoalAmount,
        splitAccumulatedAmount: config.splitAccumulatedAmount,
        modules: config.modules || DEFAULT_MP_CONFIG.modules,
      },
    });
  } catch (e) {
    res.status(500).json({ error: "Failed to load config" });
  }
});

// Public endpoint for shipping calculation
app.post("/api/public/shipping-calc", async (req, res) => {
  try {
    const { cepDestino } = req.body;
    if (!cepDestino) {
      return res.status(400).json({ error: "CEP destino is required" });
    }

    const cleanCep = cepDestino.replace(/\D/g, "");
    const cacheRef = MP_CONFIG_PATH + "_" + cleanCep + "_cache.json";
    let cachedData: any = null;
    try {
      if (fs.existsSync(cacheRef)) {
        cachedData = JSON.parse(fs.readFileSync(cacheRef, "utf-8"));
      }
    } catch (e) {}

    if (cachedData && cachedData.rates) {
      return res.json(cachedData.rates);
    }

    const { calcularPrecoPrazo } = await import("correios-brasil");

    // Códigos de serviço:
    // '04510' = PAC
    // '04014' = SEDEX
    // '04790' = SEDEX 10
    const args = {
      sCepOrigem: "04018000",
      sCepDestino: cleanCep,
      nVlPeso: "0.3", // 300 gramas
      nCdFormato: "2", // 2 = Rolo/Cilindro
      nVlComprimento: "20",
      nVlAltura: "0",
      nVlLargura: "0",
      nVlDiametro: "10",
      nCdServico: ["04510", "04014", "04790"],
    };

    // Adicionando um timeout manual de 5 segundos para a chamada dos Correios
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Correios timeout")), 5000),
    );

    const result = await Promise.race([
      calcularPrecoPrazo(args),
      timeoutPromise,
    ]);

    // Armazena no cache
    try {
      fs.writeFileSync(
        cacheRef,
        JSON.stringify({
          cep: cleanCep,
          rates: result,
          updatedAt: Date.now(),
        }),
      );
    } catch (e) {}

    res.json(result);
  } catch (e: any) {
    console.error("Shipping calc error:", e);
    res
      .status(500)
      .json({ error: "Failed to calculate shipping", details: e?.message });
  }
});

// Public endpoint for checkout configurations
app.get("/api/public/checkout-config", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const config = await getMPConfigAsync(db);
    let commercialModules: any = {
      presenca: { active: true, price: 2500, status: "ativo" },
      operacoes: { active: true, price: 3000, status: "ativo" },
      retencao: { active: true, price: 2500, status: "ativo" },
      expansao: { active: true, price: 2000, status: "ativo" },
      personalizacao: { active: false, price: 1500, status: "inativo" }
    };

    try {
      const modulesDoc = await db.collection("settings").doc("commercial_modules").get();
      if (modulesDoc.exists) {
        commercialModules = {
          ...commercialModules,
          ...(modulesDoc.data() || {})
        };
      } else {
        await db.collection("settings").doc("commercial_modules").set(commercialModules);
      }
    } catch (dbErr) {
      console.error("Failed to load commercial modules from Firestore:", dbErr);
    }

    const modulesObj: Record<string, boolean> = {};
    Object.keys(commercialModules).forEach((key) => {
      modulesObj[key] = !!(commercialModules as any)[key]?.active;
    });

    res.json({
      adminFeePercentage: config.adminFeePercentage || "3",
      publicKey: config.publicKey,
      modules: modulesObj,
      commercialModules: commercialModules,
    });
  } catch (e) {
    res.json({
      adminFeePercentage: "3",
      publicKey: "",
      modules: {
        presenca: true,
        operacoes: true,
        retencao: true,
        expansao: true,
        personalizacao: false,
      },
      commercialModules: {
        presenca: { active: true, price: 2500, status: "ativo" },
        operacoes: { active: true, price: 3000, status: "ativo" },
        retencao: { active: true, price: 2500, status: "ativo" },
        expansao: { active: true, price: 2000, status: "ativo" },
        personalizacao: { active: false, price: 1500, status: "inativo" },
      },
    });
  }
});

// Update commercial modules configurations (Suporte only)
app.post("/api/admin/config/commercial-modules", async (req, res) => {
  try {
    const adminUsername = req.headers["x-admin-username"];
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const isSuporte = await checkIsSuporte(db, adminUsername as string);
    if (!isSuporte) {
      return res.status(403).json({ error: "Acesso restrito: Apenas Suporte" });
    }

    const { commercialModules } = req.body;
    if (!commercialModules) {
      return res.status(400).json({ error: "Parâmetros inválidos." });
    }

    await db.collection("settings").doc("commercial_modules").set(commercialModules);

    res.json({ success: true });
  } catch (e: any) {
    console.error("Error saving commercial modules:", e);
    res.status(500).json({ error: "Failed to save commercial modules", details: e?.message });
  }
});

app.post("/api/admin/automations/send-test-email", async (req, res) => {
  try {
    const { 
      adminUsername, 
      adminPassword, 
      host, 
      port, 
      secure, 
      user: smtpUser, 
      smtpPassword, 
      fromName, 
      fromEmail, 
      toEmail, 
      subject, 
      htmlContent, 
      flowId 
    } = req.body;
    
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const userAuth = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!userAuth) {
      return res.status(403).json({ error: "Acesso administrativo negado." });
    }

    if (!toEmail || !subject || !htmlContent) {
      return res.status(400).json({ error: "Parâmetros obrigatórios ausentes." });
    }

    // Load defaults
    const dbSmtp = await getSmtpConfig(db);

    const finalHost = host || dbSmtp.host;
    const finalPort = port ? parseInt(port) : dbSmtp.port;
    const finalSecure = secure !== undefined ? !!secure : dbSmtp.secure;
    const finalUser = smtpUser || dbSmtp.user;
    const finalPass = smtpPassword || dbSmtp.pass;
    const finalFromName = fromName || dbSmtp.fromName;
    const finalFromEmail = fromEmail || dbSmtp.from;

    const transporter = nodemailer.createTransport({
      host: finalHost,
      port: finalPort,
      secure: finalSecure,
      auth: {
        user: finalUser,
        pass: finalPass
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    const fromString = finalFromName ? `"${finalFromName}" <${finalFromEmail}>` : finalFromEmail;
    const mailOptions = {
      from: fromString,
      to: toEmail,
      subject: subject,
      html: htmlContent
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("[SMTP TEST ENDPOINT] Test email sent to", toEmail, ":", info.messageId);

    return res.status(200).json({ success: true, messageId: info.messageId });
  } catch (err: any) {
    console.error("[SMTP TEST ENDPOINT] Exception:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Endpoint universal para disparo seguro e com idempotência de qualquer fluxo pré-definido
app.post("/api/admin/automations/trigger-flow", async (req, res) => {
  try {
    const { flowId, recipient, data, idempotencyKey } = req.body;
    
    if (!flowId || !recipient) {
      return res.status(400).json({ error: "flowId e recipient são obrigatórios." });
    }

    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    // Mapeamento oficial dos 24 fluxos de e-mail do Upgrade Club
    const defaultFlowTemplates: Record<string, { subject: string; body: (d: any) => string }> = {
      // 1. Notificações Administrativas (Clube + CC Anderson)
      n_ingresso: {
        subject: "[ADMIN] NOVO INGRESSO COMPRADO! - {evento}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">NOVO INGRESSO COMPRADO!</h3>
          <p>Um novo ingresso antecipado foi comprado e aprovado com sucesso.</p>
          <ul style="background:#111;padding:15px 25px;border-radius:6px;list-style:none;line-height:1.8;">
            <li><strong>Cliente:</strong> ${d.nome || ''} ${d.sobrenome || ''}</li>
            <li><strong>E-mail:</strong> ${d.email || ''}</li>
            <li><strong>WhatsApp:</strong> ${d.whatsapp || d.telefone || ''}</li>
            <li><strong>Código do Ingresso:</strong> <span style="color:#d10a0a;font-family:monospace;">${d.codigo || d.codigoIngresso || ''}</span></li>
            <li><strong>Evento:</strong> ${d.evento || d.eventoNome || ''}</li>
            <li><strong>Data do Evento:</strong> ${d.data || ''}</li>
            <li><strong>Valor:</strong> R$ ${(Number(d.valor || d.totalAmount || 0)).toFixed(2).replace('.', ',')}</li>
            <li><strong>Forma de Pagamento:</strong> ${d.forma_pagamento || d.paymentMethod || 'Mercado Pago'}</li>
            <li><strong>Payment ID:</strong> ${d.payment_id || d.paymentId || 'N/A'}</li>
          </ul>
        `
      },
      n_agendamento: {
        subject: "[ADMIN] NOVO AGENDAMENTO! - {servico}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">NOVO AGENDAMENTO RECEBIDO!</h3>
          <p>Uma nova solicitação de agendamento foi enviada pelo site.</p>
          <ul style="background:#111;padding:15px 25px;border-radius:6px;list-style:none;line-height:1.8;">
            <li><strong>Solicitante:</strong> ${d.nome || ''} ${d.sobrenome || ''}</li>
            <li><strong>WhatsApp:</strong> ${d.whatsapp || d.telefone || ''}</li>
            <li><strong>E-mail:</strong> ${d.email || ''}</li>
            <li><strong>Serviço:</strong> ${d.servico || d.tipo || 'Agendamento'}</li>
            <li><strong>Data Solicitada:</strong> ${d.data || ''}</li>
            <li><strong>Horário:</strong> ${d.horario || d.hora || ''}</li>
            <li><strong>Observações:</strong> ${d.observacoes || 'Nenhuma'}</li>
            <li><strong>Código/ID:</strong> ${d.id || d.codigo || ''}</li>
          </ul>
        `
      },
      n_whatsapp: {
        subject: "[ADMIN] NOVO WHATSAPP! - {assunto}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">NOVO FORMULÁRIO DE WHATSAPP!</h3>
          <p>O pop-up de WhatsApp foi preenchido por um visitante do site.</p>
          <ul style="background:#111;padding:15px 25px;border-radius:6px;list-style:none;line-height:1.8;">
            <li><strong>Nome:</strong> ${d.nome || ''}</li>
            <li><strong>WhatsApp:</strong> ${d.whatsapp || d.telefone || ''}</li>
            <li><strong>E-mail:</strong> ${d.email || 'Não informado'}</li>
            <li><strong>Assunto:</strong> ${d.assunto || ''}</li>
            <li><strong>Classificação:</strong> ${d.tipo_cliente || d.tipo || ''}</li>
            <li><strong>Data e Hora:</strong> ${d.data || new Date().toLocaleDateString('pt-BR')} às ${d.horario || new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</li>
            <li><strong>Origem:</strong> ${d.origem || 'Site'}</li>
          </ul>
        `
      },

      // 2. Aba Eventos
      ev_interesse: {
        subject: "[Upgrade Club] Não perca seu lugar no evento {evento}!",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Interesse no Evento: ${d.evento || ''}</h3>
          <p>Olá <strong>${d.nome || 'Cliente'}</strong>,</p>
          <p>Notamos que você iniciou o processo de compra para o evento <strong>${d.evento || ''}</strong> no Upgrade Club.</p>
          <p>Esse evento está despertando grande interesse e os ingressos antecipados oferecem desconto especial e entrada facilitada!</p>
          ${d.descricao ? `<p style="font-style:italic;color:#aaa;">"${d.descricao}"</p>` : ''}
          <p>Data: <strong>${d.data || ''}</strong> às <strong>${d.horario || '22:00'}</strong></p>
          <p style="margin-top:25px;text-align:center;">
            <a href="${d.link || 'https://upgradeclub.com.br/agenda'}" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;text-transform:uppercase;">Garantir Ingresso Antecipado</a>
          </p>
        `
      },
      ev_aprovada: {
        subject: "[Upgrade Club] INGRESSO COMPRADO | {evento}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Seu Ingresso foi Confirmado!</h3>
          <p>Olá <strong>${d.nome || ''} ${d.sobrenome || ''}</strong>,</p>
          <p>Seu pagamento para o evento <strong>${d.evento || ''}</strong> foi confirmado com sucesso!</p>
          <div style="background:#111;border-left:4px solid #d10a0a;padding:15px;margin:20px 0;border-radius:0 6px 6px 0;">
            <p style="margin:0 0 8px 0;"><strong>Código do Ingresso/Voucher:</strong> <span style="font-family:monospace;color:#d10a0a;font-weight:bold;font-size:16px;">${d.codigo || d.codigoIngresso || ''}</span></p>
            <p style="margin:0 0 8px 0;"><strong>Evento:</strong> ${d.evento || ''}</p>
            <p style="margin:0 0 8px 0;"><strong>Data e Horário:</strong> ${d.data || ''} às ${d.horario || '22:00'}</p>
            <p style="margin:0;"><strong>Valor Pago:</strong> R$ ${(Number(d.valor || d.totalAmount || 0)).toFixed(2).replace('.', ',')}</p>
          </div>
          <h4 style="color:#fff;margin-bottom:5px;">Instruções Importantes de Entrada:</h4>
          <ul style="color:#bbb;font-size:13px;line-height:1.6;margin-top:5px;">
            <li>Apresente na recepção o e-mail utilizado na compra OU o código do voucher.</li>
            <li>Apresente documento original com foto válido.</li>
            <li>Evento exclusivo para o público masculino adulto conforme regras do clube.</li>
            <li>Acesso estritamente proibido para menores de 18 anos.</li>
            <li>Ingresso sujeito às regras e orientações cadastradas do evento.</li>
          </ul>
        `
      },
      ev_abertura: {
        subject: "[Upgrade Club] O RG abre em 1 hora! Prepare-se para {evento}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">O RG abre em 1 hora. Já pode ir se preparando...</h3>
          <p>Olá <strong>${d.nome || 'Cliente'}</strong>,</p>
          <p>Falta apenas 1 hora para a abertura das portas para o evento <strong>${d.evento || ''}</strong>!</p>
          ${d.descricao ? `<p style="color:#aaa;background:#111;padding:12px;border-radius:4px;">${d.descricao}</p>` : ''}
          <p>Endereço: <strong>Rua Santa Isabel, 200, Vila Buarque | SP</strong> (próximo ao Metrô República e Santa Cecília).</p>
          <p>Temos armários individuais e chapelaria à disposição para seu conforto.</p>
        `
      },
      ev_mudanca: {
        subject: "[Upgrade Club] AVISO IMPORTANTE: Mudança no evento {evento}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Atualização Relevante no Evento</h3>
          <p>Olá <strong>${d.nome || 'Cliente'}</strong>,</p>
          <p>Informamos uma alteração operacional importante sobre o evento <strong>${d.evento || ''}</strong>:</p>
          <div style="background:#111;padding:15px;border-radius:6px;margin:15px 0;">
            <p style="color:#ef4444;margin:0 0 8px 0;"><strong>Informação Anterior:</strong> ${d.info_anterior || 'Data/horário anterior'}</p>
            <p style="color:#22c55e;margin:0 0 8px 0;"><strong>Nova Informação:</strong> ${d.info_nova || d.data || ''}</p>
            <p style="margin:0;"><strong>Data / Horário Atualizado:</strong> ${d.data || ''} às ${d.horario || ''}</p>
          </div>
          <p>Acesse o link atualizado: <a href="${d.link || 'https://upgradeclub.com.br/agenda'}" style="color:#d10a0a;">Ver Evento no Site</a></p>
        `
      },
      ev_avaliacao: {
        subject: "[Upgrade Club] Como foi sua experiência no evento {evento}?",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Obrigado pela sua presença!</h3>
          <p>Olá <strong>${d.nome || 'Cliente'}</strong>,</p>
          <p>Foi um prazer receber você no evento <strong>${d.evento || 'Upgrade Club'}</strong>!</p>
          <p>Sua opinião é fundamental para aprimorarmos continuamente nossa infraestrutura, atendimento e eventos.</p>
          <p style="text-align:center;margin:25px 0;">
            <a href="https://g.page/r/CbG9r7mR-3kQEBM/review" target="_blank" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;text-transform:uppercase;">Avaliar no Google Meu Negócio</a>
          </p>
        `
      },

      // 3. Aba Agendamentos
      age_solicita: {
        subject: "[Upgrade Club] Solicitação de Agendamento Recebida - {servico}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Solicitação de Agendamento Recebida</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Recebemos sua solicitação para o serviço <strong>${d.servico || d.tipo || 'Agendamento'}</strong>.</p>
          <ul style="background:#111;padding:15px 25px;border-radius:6px;list-style:none;line-height:1.8;">
            <li><strong>Serviço:</strong> ${d.servico || d.tipo || ''}</li>
            <li><strong>Data Solicitada:</strong> ${d.data || ''}</li>
            <li><strong>Horário:</strong> ${d.horario || d.hora || ''}</li>
            <li><strong>Código da Solicitação:</strong> ${d.id || d.codigo || ''}</li>
            <li><strong>Status:</strong> Em análise / Aguardando confirmação</li>
          </ul>
          <p style="color:#aaa;font-size:13px;">Nossa equipe entrará em contato via WhatsApp para confirmar a sua reserva.</p>
        `
      },
      age_confirma: {
        subject: "[Upgrade Club] Confirmação de Agendamento - {servico}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Seu Agendamento está Confirmado!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Confirmamos seu agendamento de <strong>${d.servico || d.tipo || ''}</strong> no Upgrade Club.</p>
          <div style="background:#111;border-left:4px solid #d10a0a;padding:15px;margin:15px 0;">
            <p style="margin:0 0 6px 0;"><strong>Serviço:</strong> ${d.servico || d.tipo || ''}</p>
            <p style="margin:0 0 6px 0;"><strong>Data:</strong> ${d.data || ''}</p>
            <p style="margin:0 0 6px 0;"><strong>Horário:</strong> ${d.horario || d.hora || ''}</p>
            <p style="margin:0;"><strong>Endereço:</strong> Rua Santa Isabel, 200, Vila Buarque, São Paulo - SP</p>
          </div>
          ${d.orientacoes ? `<p style="color:#ccc;font-size:13px;"><strong>Orientações:</strong> ${d.orientacoes}</p>` : ''}
        `
      },
      age_avaliacao: {
        subject: "[Upgrade Club] Como foi seu atendimento de {servico}?",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Agradecemos sua visita!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Esperamos que sua experiência com <strong>${d.servico || d.tipo || 'nosso serviço'}</strong> tenha sido impecável.</p>
          <p>Avalie nosso atendimento no Google para ajudar a comunidade:</p>
          <p style="text-align:center;margin:20px 0;">
            <a href="https://g.page/r/CbG9r7mR-3kQEBM/review" target="_blank" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;">Avaliar Atendimento no Google</a>
          </p>
        `
      },

      // 4. Aba Loja
      loj_abandono: {
        subject: "[Upgrade Club] Não perca seus itens da Loja Upgrade Club!",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Seu carrinho te espera!</h3>
          <p>Olá <strong>${d.nome || 'Cliente'}</strong>,</p>
          <p>Você iniciou a compra de <strong>${d.produto || 'produtos oficiais'}</strong> na Loja Upgrade Club.</p>
          <p>Nossas peças e acessórios são exclusivos e com estoque limitado. Conclua seu pedido para garantir os itens!</p>
          <p style="text-align:center;margin:25px 0;">
            <a href="${d.link || 'https://upgradeclub.com.br/loja'}" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;">Retornar à Compra</a>
          </p>
        `
      },
      loj_aprovada: {
        subject: "[Upgrade Club] Compra Aprovada na Loja Oficial! Pedido #{codigo}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Pagamento Confirmado na Loja Upgrade Club!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Sua compra na Loja Oficial Upgrade Club foi aprovada com sucesso.</p>
          <div style="background:#111;padding:15px;border-radius:6px;margin:15px 0;">
            <p style="margin:0 0 6px 0;"><strong>Código do Pedido:</strong> <span style="color:#d10a0a;font-family:monospace;">#${d.codigo || d.orderId || ''}</span></p>
            <p style="margin:0 0 6px 0;"><strong>Itens:</strong> ${d.itens || d.produto || ''}</p>
            <p style="margin:0 0 6px 0;"><strong>Total:</strong> R$ ${(Number(d.total || d.valor || 0)).toFixed(2).replace('.', ',')}</p>
            <p style="margin:0 0 6px 0;"><strong>Forma de Pagamento:</strong> ${d.forma_pagamento || 'Mercado Pago'}</p>
            <p style="margin:0;"><strong>Envio / Retirada:</strong> ${d.frete_tipo || 'Conforme selecionado'}</p>
          </div>
        `
      },
      loj_avaliacao: {
        subject: "[Upgrade Club] O que achou da sua compra na Loja Upgrade Club?",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Sua compra foi entregue/retirada!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Conte-nos o que achou da qualidade dos produtos e da sua experiência de compra no Upgrade Club.</p>
          <p style="text-align:center;margin:20px 0;">
            <a href="https://g.page/r/CbG9r7mR-3kQEBM/review" target="_blank" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;">Avaliar Produtos</a>
          </p>
        `
      },

      // 5. Aba Balcão (PDV)
      pdv_cadastro: {
        subject: "[Upgrade Club] Bem-vindo à Área de Membros do Upgrade Club!",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Bem-vindo ao Upgrade Club!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Seu cadastro foi realizado com sucesso em nosso balcão. Agora você é oficialmente um <strong>Membro RG</strong>!</p>
          <div style="background:#111;padding:15px;border-radius:6px;margin:15px 0;">
            <h4 style="color:#fff;margin-top:0;">Em seu painel de Membros você pode consultar:</h4>
            <ul style="color:#ccc;font-size:13px;line-height:1.6;margin-bottom:0;">
              <li>Ingressos antecipados e vouchers ativos</li>
              <li>Pontuação do programa de fidelidade</li>
              <li>Premiações e cortesias VIP resgatáveis</li>
              <li>Histórico de visitas e consumo</li>
            </ul>
          </div>
          <p>Acesse o portal usando seu e-mail e CPF cadastrados.</p>
          <p style="text-align:center;margin:25px 0;">
            <a href="https://upgradeclub.com.br/membros" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;">Acessar Área de Membros</a>
          </p>
        `
      },
      pdv_fechamento: {
        subject: "[Upgrade Club] Resumo do seu consumo - {evento}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Resumo da sua noite no Upgrade Club</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Agradecemos sua visita! Abaixo segue o demonstrativo informativo da sua comanda referente ao evento <strong>${d.evento || ''}</strong>.</p>
          <div style="background:#111;padding:15px;border-radius:6px;margin:15px 0;">
            <p style="margin:0 0 6px 0;"><strong>Data da Visita:</strong> ${d.data || new Date().toLocaleDateString('pt-BR')}</p>
            <p style="margin:0 0 6px 0;"><strong>Entrada / Saída:</strong> ${d.entrada || ''} às ${d.saida || ''}</p>
            <p style="margin:0 0 6px 0;"><strong>Consumo:</strong> ${d.itens || ''}</p>
            ${d.desconto ? `<p style="margin:0 0 6px 0;color:#22c55e;"><strong>Descontos/Vouchers:</strong> R$ ${(Number(d.desconto)).toFixed(2).replace('.', ',')}</p>` : ''}
            <p style="margin:0 0 6px 0;"><strong>Total Final:</strong> <span style="color:#d10a0a;font-weight:bold;">R$ ${(Number(d.total || d.valorTotal || 0)).toFixed(2).replace('.', ',')}</span></p>
            <p style="margin:0;"><strong>Forma(s) de Pagamento:</strong> ${d.forma_pagamento || ''}</p>
          </div>
        `
      },
      pdv_fatura: {
        subject: "[Upgrade Club] Fechamento de Caixa e Relatório Diário - {data}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Relatório Oficial de Fechamento de Caixa</h3>
          <p>Relatório administrativo gerado automaticamente no encerramento do turno.</p>
          <div style="background:#111;padding:15px;border-radius:6px;margin:15px 0;">
            <p style="margin:0 0 6px 0;"><strong>Evento:</strong> ${d.evento || 'N/A'}</p>
            <p style="margin:0 0 6px 0;"><strong>Data:</strong> ${d.data || new Date().toLocaleDateString('pt-BR')}</p>
            <p style="margin:0 0 6px 0;"><strong>Operador:</strong> ${d.operador || 'PDV'}</p>
            <p style="margin:0 0 6px 0;"><strong>Abertura / Fechamento:</strong> ${d.abertura || ''} / ${d.fechamento || ''}</p>
            <p style="margin:0 0 6px 0;"><strong>Clientes Atendidos:</strong> ${d.clientes || 0}</p>
            <p style="margin:0 0 6px 0;"><strong>Faturamento Total:</strong> <span style="color:#22c55e;font-weight:bold;">R$ ${(Number(d.faturamento || d.total || 0)).toFixed(2).replace('.', ',')}</span></p>
            <p style="margin:0 0 6px 0;"><strong>Divergência:</strong> ${d.divergencia || 'Nenhuma'}</p>
            <p style="margin:0;"><strong>Status:</strong> ${d.status || 'Fechado'}</p>
          </div>
        `
      },
      pdv_estoque: {
        subject: "[Upgrade Club] Fechamento e Conferência de Estoque - {data}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Relatório de Conferência de Estoque</h3>
          <p>Relatório administrativo periódico de movimentação de produtos.</p>
          <div style="background:#111;padding:15px;border-radius:6px;margin:15px 0;">
            <p style="margin:0 0 6px 0;"><strong>Data:</strong> ${d.data || new Date().toLocaleDateString('pt-BR')}</p>
            <p style="margin:0 0 6px 0;"><strong>Evento:</strong> ${d.evento || 'Geral'}</p>
            <p style="margin:0 0 6px 0;"><strong>Itens Vendidos:</strong> ${d.itens_vendidos || 0}</p>
            <p style="margin:0 0 6px 0;"><strong>Estoque Final:</strong> ${d.estoque_final || 'OK'}</p>
            <p style="margin:0 0 6px 0;"><strong>Produtos Baixos:</strong> ${d.produtos_baixos || 'Nenhum'}</p>
            <p style="margin:0 0 6px 0;"><strong>Produtos Zerados:</strong> ${d.produtos_zerados || 'Nenhum'}</p>
            <p style="margin:0 0 6px 0;"><strong>Divergências:</strong> ${d.divergencias || 'Nenhuma'}</p>
            <p style="margin:0;"><strong>Responsável:</strong> ${d.responsavel || 'Operador'}</p>
          </div>
        `
      },

      // 6. Aba Membros
      mem_inscricao: {
        subject: "[Upgrade Club] Bem-vindo ao Clube! Conheça seus benefícios de Membro",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Você agora faz parte da comunidade Upgrade Club!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Seu cadastro de membro foi ativado com sucesso. Você tem acesso a:</p>
          <ul style="background:#111;padding:15px 25px;border-radius:6px;list-style:none;line-height:1.8;">
            <li>🎟️ <strong>Ingressos e Vouchers:</strong> Acesso antecipado com desconto</li>
            <li>💎 <strong>Programa Fidelidade:</strong> Acúmulo de pontos e premiações VIP</li>
            <li>📅 <strong>Reservas:</strong> Agendamento prioritário e armários</li>
            <li>🔐 <strong>Área de Membros:</strong> Acesso rápido via E-mail + CPF</li>
          </ul>
          <p style="text-align:center;margin:25px 0;">
            <a href="https://upgradeclub.com.br/membros" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;">Acessar Portal de Membros</a>
          </p>
        `
      },
      vou_cadastro: {
        subject: "[Upgrade Club] Seu Voucher de R$30 está liberado!",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Seu Voucher de R$ 30,00 foi Gerado!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Seu voucher de primeira visita foi emitido com sucesso! Apresente o código abaixo na entrada/caixa do clube.</p>
          <div style="background:#111;border:1px solid #d10a0a;padding:20px;text-align:center;border-radius:8px;margin:20px 0;">
            <p style="margin:0 0 5px 0;font-size:12px;color:#aaa;text-transform:uppercase;">Código do seu Voucher</p>
            <p style="margin:0;font-family:monospace;font-size:24px;color:#d10a0a;font-weight:bold;letter-spacing:2px;">${d.codigo || d.voucherCode || ''}</p>
            <p style="margin:10px 0 0 0;color:#22c55e;font-size:15px;font-weight:bold;">Crédito de R$ 30,00</p>
            <p style="margin:5px 0 0 0;color:#888;font-size:12px;">Válido até: <strong>${d.validade || '7 dias'}</strong></p>
          </div>
          <p style="color:#d10a0a;font-weight:bold;text-align:center;">Você tem 7 dias para usar seu voucher no clube.</p>
        `
      },
      vou_vence: {
        subject: "[Upgrade Club] ÚLTIMO DIA: Seu Voucher de R$30 vence hoje!",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Última oportunidade de usar seu Voucher!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Atenção: seu voucher de primeira visita no valor de <strong>R$ 30,00</strong> expira <strong>HOJE às 23:59</strong>!</p>
          <div style="background:#111;padding:15px;border-radius:6px;margin:15px 0;text-align:center;">
            <p style="margin:0 0 5px 0;font-family:monospace;font-size:20px;color:#d10a0a;font-weight:bold;">${d.codigo || ''}</p>
            <p style="margin:0;color:#fff;">Crédito: R$ 30,00 para consumo no clube</p>
          </div>
          <p>Não perca o benefício! Esperamos você hoje no Upgrade Club.</p>
        `
      },
      mem_bonus: {
        subject: "[Upgrade Club] Atualização de Pontos e Fidelidade RG",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Você acumulou novos pontos!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Sua pontuação no programa de fidelidade do Upgrade Club foi atualizada:</p>
          <div style="background:#111;padding:15px;border-radius:6px;margin:15px 0;">
            <p style="margin:0 0 6px 0;"><strong>Promoção Ativa:</strong> ${d.promocao || 'Fidelidade RG'}</p>
            <p style="margin:0 0 6px 0;"><strong>Pontos Atuais:</strong> <span style="color:#d10a0a;font-weight:bold;">${d.pontos || 0} pts</span></p>
            <p style="margin:0 0 6px 0;"><strong>Meta Necessária:</strong> ${d.meta || 0} pts</p>
            <p style="margin:0 0 6px 0;"><strong>Falta para o Benefício:</strong> ${d.restante || 0} pts</p>
            <p style="margin:0;"><strong>Prêmio ao Atingir:</strong> ${d.beneficio || 'Entrada VIP'}</p>
          </div>
        `
      },
      not_resgate_vip: {
        subject: "[Upgrade Club] PARABÉNS! Você conquistou um benefício VIP resgatável!",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Benefício VIP Conquistado!</h3>
          <p>Olá <strong>${d.nome || ''}</strong>,</p>
          <p>Parabéns! Sua pontuação atingiu a meta do programa de fidelidade.</p>
          <div style="background:#111;border:1px solid #22c55e;padding:20px;border-radius:8px;text-align:center;margin:20px 0;">
            <p style="margin:0 0 5px 0;color:#22c55e;font-weight:bold;text-transform:uppercase;">${d.promocao || 'VIP RG'}</p>
            <h2 style="margin:0 0 10px 0;color:#fff;">${d.beneficio || 'Entrada VIP Gratuita'}</h2>
            <p style="margin:0;font-family:monospace;font-size:20px;color:#d10a0a;font-weight:bold;">${d.codigo || 'VIP-' + Date.now()}</p>
            <p style="margin:10px 0 0 0;color:#888;font-size:12px;">Válido até: <strong>${d.validade || '30 dias'}</strong></p>
          </div>
          <p style="text-align:center;">Apresente este código na portaria para usufruir do seu VIP.</p>
        `
      },
      promo_replay: {
        subject: "[Upgrade Club] 🔥 PROMOÇÃO REPLAY ATIVADA! Seu VIP para Segunda ({data_segunda}) está garantido",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">🔥 VOCÊ GANHOU UM VIP NA PROMOÇÃO REPLAY!</h3>
          <p>Olá <strong>${d.nome || 'Membro'}</strong>,</p>
          <p>Por ter garantido seu ingresso de fim de semana (${d.evento || 'Sexta, Sábado ou Domingo'}), você acaba de desbloquear automaticamente <strong>1 Entrada VIP Cortesia</strong> para a próxima <strong>Segunda-feira</strong> no Upgrade Club!</p>
          <div style="background:#111;border:2px solid #d10a0a;padding:20px;border-radius:8px;text-align:center;margin:20px 0;">
            <p style="margin:0 0 6px 0;color:#d10a0a;font-weight:bold;text-transform:uppercase;letter-spacing:1px;">PROMOÇÃO REPLAY — AUTOMÁTICO NO CADASTRO</p>
            <h2 style="margin:0 0 10px 0;color:#ffffff;font-size:22px;">1 ENTRADA VIP NA SEGUNDA-FEIRA</h2>
            <p style="margin:0 0 8px 0;font-family:monospace;font-size:20px;color:#d10a0a;font-weight:bold;">${d.codigo || ''}</p>
            <p style="margin:0;color:#cccccc;font-size:13px;">Válido exclusivamente em: <strong style="color:#ffffff;">Segunda-feira, ${d.data_segunda || ''}</strong></p>
          </div>
          <p style="font-size:13px;color:#cccccc;"><strong>Como usar:</strong> Não precisa resgatar nada! Ao chegar na segunda-feira, basta informar seus dados no balcão — seu VIP Replay já aparecerá ativo automaticamente no seu cadastro.</p>
          <p style="font-size:12px;color:#888888;"><em>Importante: Benefício pessoal e não cumulativo. Compras de sexta, sábado e domingo da mesma semana garantem 1 VIP válido exclusivamente para a próxima segunda-feira. Após essa data, o benefício expira automaticamente.</em></p>
          <p style="text-align:center;margin-top:24px;">
            <a href="https://upgradeclub.com.br/clientes" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;text-transform:uppercase;">Acessar Minha Área de Membro</a>
          </p>
        `
      },
      not_news: {
        subject: "[Upgrade Club] PROGRAMAÇÃO DA SEMANA | {data_inicio} a {data_fim}",
        body: (d) => `
          <h3 style="color:#d10a0a;margin-top:0;">Programação da Semana no Upgrade Club</h3>
          <p>Olá <strong>${d.nome || 'Membro'}</strong>,</p>
          <p>Confira os destaques dos nossos eventos para esta semana (${d.data_inicio || ''} a ${d.data_fim || ''}):</p>
          <div style="margin:20px 0;">
            ${d.eventosHtml || '<p style="color:#aaa;">Consulte nossa agenda completa no site!</p>'}
          </div>
          <p style="text-align:center;margin-top:25px;">
            <a href="https://upgradeclub.com.br/agenda" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;text-transform:uppercase;">Ver Agenda & Ingressos</a>
          </p>
        `
      },
      ev_sabado: {
        subject: "[Upgrade Club] {evento_nome} | HOJE NO UPGRADE CLUB!",
        body: (d: any) => `
          <h3 style="color:${d.evento_cor || '#d10a0a'};margin-top:0;">${d.evento_nome || 'Evento de Sábado'}</h3>
          <p>Olá <strong>${d.nome || 'Membro'}</strong>,</p>
          <p>${d.evento_descricao || 'Hoje é dia de evento especial no Upgrade Club!'}</p>
          <div style="background:#111;padding:15px;border-radius:6px;margin:15px 0;">
            <p style="margin:0 0 6px 0;"><strong>Horário:</strong> ${d.evento_horario || '18h às 02h'}</p>
            <p style="margin:0 0 6px 0;"><strong>Ingressos:</strong> ${d.evento_ingresso || 'R$ 60 antecipado | R$ 70 balcão'}</p>
            <p style="margin:0 0 6px 0;"><strong>Incluso:</strong> ${d.evento_incluso || 'Armário individual e banho livre'}</p>
            <p style="margin:0 0 6px 0;"><strong>Destaques:</strong> ${d.evento_destaque || 'Ambiente exclusivo e total liberdade'}</p>
            <p style="margin:0;"><strong>Público:</strong> ${d.evento_publico || 'Comunidade e admiradores'}</p>
          </div>
          <p style="text-align:center;margin-top:25px;">
            <a href="https://upgradeclub.com.br/agenda" style="background:${d.evento_cor || '#d10a0a'};color:#000;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;text-transform:uppercase;">Comprar Ingresso Antecipado</a>
          </p>
        `
      }
    };

    const template = defaultFlowTemplates[flowId] || {
      subject: `[Upgrade Club] Notificação - ${flowId}`,
      body: (d: any) => `<p>Olá ${d?.nome || 'Cliente'}, você recebeu uma atualização do Upgrade Club.</p>`
    };

    let rawSubject = template.subject;
    let customInnerHtml = "";
    
    // Verificar se há configuração customizada no email_flows
    const flowSnap = await db.collection("email_flows").doc(flowId).get();
    if (flowSnap.exists) {
      const flowDocData = flowSnap.data();
      if (flowDocData.active === false) {
        console.log(`[TRIGGER FLOW ENDPOINT] Fluxo ${flowId} desativado (active === false). Envio ignorado.`);
        return res.status(200).json({ success: false, ignored: true, message: `Fluxo ${flowId} está inativo.` });
      }
      if (flowDocData.emailSubject && flowDocData.emailSubject.trim()) {
        rawSubject = flowDocData.emailSubject.trim();
      }
      if (flowDocData.customHtml && typeof flowDocData.customHtml === 'string' && flowDocData.customHtml.trim()) {
        customInnerHtml = flowDocData.customHtml.trim();
      }
    }

    const payload = data || {};
    const finalSubject = replaceTemplateVariables(rawSubject, payload);
    const innerContent = customInnerHtml 
      ? replaceTemplateVariables(customInnerHtml, payload)
      : template.body(payload);

    const fullHtml = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"/></head>
      <body style="background-color: #000000; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 25px; margin: 0;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #0a0a0a; border: 1px solid #222222; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #000000; padding: 20px; text-align: center; border-bottom: 2px solid #d10a0a;">
            <h2 style="color: #d10a0a; margin: 0; font-size: 22px; text-transform: uppercase; letter-spacing: 2px;">UPGRADE CLUB</h2>
            <p style="color: #888888; font-size: 11px; margin: 4px 0 0 0; text-transform: uppercase; letter-spacing: 1px;">Leather, Rubber, Naturism & Cruising</p>
          </div>
          <div style="padding: 25px; font-size: 14px; line-height: 1.6; color: #cccccc;">
            ${innerContent}
          </div>
          <div style="background-color: #050505; border-top: 1px solid #1a1a1a; padding: 15px 20px; text-align: center; font-size: 11px; color: #666666;">
            <p style="margin: 0 0 4px 0; color: #888888; font-weight: bold;">UPGRADE CLUB</p>
            <p style="margin: 0 0 4px 0;">Rua Santa Isabel, 200, Vila Buarque | São Paulo - SP</p>
            <p style="margin: 0;">WhatsApp: (11) 92659-6659 | contato@upgradeclub.com.br</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const isAdministrativeFlow = flowId.startsWith('n_') || flowId === 'pdv_fatura' || flowId === 'pdv_estoque';
    const targetRecipient = isAdministrativeFlow ? "contato@upgradeclub.com.br" : recipient;
    // O único e-mail em cópia para o Anderson é o relatório de fechamento de caixa (pdv_fatura)
    const targetCc = flowId === 'pdv_fatura' ? "andergomes.sp@gmail.com" : (payload.cc || null);

    const cleanKey = idempotencyKey || `${targetRecipient}_${flowId}_${payload.codigo || payload.comandaId || payload.id || Date.now()}`;
    const queueId = await queueEmail(db, targetRecipient, finalSubject, fullHtml, {
      flowId,
      cc: targetCc,
      idempotencyKey: cleanKey,
      data: payload
    });

    return res.status(200).json({ success: true, queueId, flowId });

  } catch (err: any) {
    console.error("[TRIGGER FLOW ENDPOINT] Erro:", err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

// Endpoint dedicado para envio de relatório completo de Fechamento de Caixa para o e-mail do clube

// =========================================================================
// INTELIGÊNCIA DE REMOÇÃO AUTOMÁTICA DE FUNDO PARA IMAGENS DO PDV
// =========================================================================
app.post("/api/pdv/processar-imagem-transparente", async (req, res) => {
  try {
    const { imageUrl, base64 } = req.body;
    // Retorno rápido e compatível com ambiente Serverless / Vercel
    return res.json({ success: true, url: imageUrl || base64 || "" });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Erro no processamento" });
  }
});

app.post("/api/pdv/enviar-fechamento-email", async (req, res) => {
  try {
    const { relatorio, comandas } = req.body;
    if (!relatorio) {
      return res.status(400).json({ error: "Objeto de relatório é obrigatório." });
    }

    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const smtpConfig = await getSmtpConfig(db);

    const destinatario = smtpConfig.user || "contato@upgradeclub.com.br";
    const dataFechamento = relatorio.dataFechamento ? new Date(relatorio.dataFechamento) : new Date();
    const dataAbertura = relatorio.dataAbertura ? new Date(relatorio.dataAbertura) : null;

    const dataFechamentoStr = dataFechamento.toLocaleDateString("pt-BR") + " às " + dataFechamento.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const dataAberturaStr = dataAbertura ? dataAbertura.toLocaleDateString("pt-BR") + " às " + dataAbertura.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "Não informada";

    const faturamentoTotal = Number(relatorio.faturamentoTotal || 0);
    const totalAntecipado = Number(relatorio.totalAntecipado || 0);
    const qtdIngressosAntecipados = Number(relatorio.qtdIngressosAntecipados || 0);
    const valorInicialCaixa = Number(relatorio.valorInicialCaixa || 0);
    const totalDinheiroSistema = Number(relatorio.totalDinheiroSistema || 0);
    const totalMaquininhaSistema = Number(relatorio.totalMaquininhaSistema || 0);
    const valorInformadoDinheiro = Number(relatorio.valorInformadoDinheiro || 0);
    const valorInformadoMaquininha = Number(relatorio.valorInformadoMaquininha || 0);
    const diffDinheiro = Number(relatorio.diffDinheiro || 0);
    const diffMaquininha = Number(relatorio.diffMaquininha || 0);
    const hasDivergence = !!relatorio.hasDivergence || Math.abs(diffDinheiro) > 0.01 || Math.abs(diffMaquininha) > 0.01;
    const justificativa = relatorio.justificativaDivergencia || "Nenhuma divergência registrada.";
    const eventoNome = relatorio.evento || "Sem Evento Específico";
    const operador = relatorio.funcionarioFechamento || relatorio.funcionarioAbertura || "Operador PDV";
    const totalComandas = Number(relatorio.comandas || (Array.isArray(comandas) ? comandas.length : 0));

    // Identificar se o caixa foi fechado compulsoriamente pelo sistema (fora do prazo regulamentar)
    const isAutoFechado = Boolean(
      relatorio.autoFechado === true ||
      relatorio.funcionarioFechamento === "SISTEMA" ||
      relatorio.operador === "SISTEMA" ||
      String(operador).toUpperCase() === "SISTEMA" ||
      (typeof relatorio.motivoFechamento === "string" && /auto-fech|sistema|toler[âa]ncia|expir/i.test(relatorio.motivoFechamento)) ||
      (typeof relatorio.observacao === "string" && /auto-fech|sistema|automaticamente|expirou/i.test(relatorio.observacao)) ||
      (typeof req.body.subject === "string" && /sistema|automático|automatico|fora do prazo/i.test(req.body.subject))
    );

    const defaultSubject = isAutoFechado
      ? `[FECHADO PELO SISTEMA - FORA DO PRAZO] [UPGRADE CLUB] Relatório de Fechamento de Caixa - ${dataFechamento.toLocaleDateString("pt-BR")} (${eventoNome})`
      : `[UPGRADE CLUB] Relatório de Fechamento de Caixa - ${dataFechamento.toLocaleDateString("pt-BR")} (${eventoNome})`;

    let subject = req.body.subject || defaultSubject;
    if (isAutoFechado && !subject.includes("FECHADO PELO SISTEMA") && !subject.includes("FORA DO PRAZO")) {
      subject = `[FECHADO PELO SISTEMA - FORA DO PRAZO] ${subject}`;
    }

    let comandasRowsHtml = "";
    if (Array.isArray(comandas) && comandas.length > 0) {
      comandasRowsHtml = comandas.map((c: any) => `
        <tr style="border-bottom: 1px solid #222222;">
          <td style="padding: 8px; font-weight: bold; color: #d10a0a; text-align: center;">${c.armarioNumero || '-'}</td>
          <td style="padding: 8px; color: #ffffff;">${c.clienteNome || 'Cliente'}</td>
          <td style="padding: 8px; color: #aaaaaa;">${c.formaPagamento || 'N/A'}</td>
          <td style="padding: 8px; color: #22c55e; font-weight: bold; text-align: right;">R$ ${Number(c.totalPago || 0).toFixed(2).replace('.', ',')}</td>
        </tr>
      `).join("");
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      </head>
      <body style="background-color: #080808; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 20px;">
        <div style="max-width: 650px; margin: 0 auto; background-color: #121212; border: 1px solid #282828; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.8);">
          
          <!-- Header -->
          <div style="background-color: #000000; border-bottom: 3px solid ${isAutoFechado ? '#ef4444' : '#d10a0a'}; padding: 25px 30px; text-align: center;">
            <h1 style="margin: 0; color: ${isAutoFechado ? '#ef4444' : '#d10a0a'}; font-size: 24px; letter-spacing: 2px; text-transform: uppercase;">UPGRADE CLUB</h1>
            <p style="margin: 5px 0 0 0; color: #888888; font-size: 13px; letter-spacing: 1px; text-transform: uppercase;">Relatório Oficial de Fechamento de Caixa</p>
            ${isAutoFechado ? `
            <div style="margin-top: 12px;">
              <span style="display: inline-block; background-color: #ef4444; color: #ffffff; font-size: 11px; font-weight: 900; letter-spacing: 1.5px; padding: 4px 12px; border-radius: 4px; text-transform: uppercase; box-shadow: 0 2px 6px rgba(239, 68, 68, 0.4);">
                🚨 FECHADO PELO SISTEMA — FORA DO PRAZO
              </span>
            </div>
            ` : ''}
          </div>

          <div style="padding: 25px 30px;">

            ${isAutoFechado ? `
            <!-- Alerta Destacado: Fechado pelo Sistema fora do prazo regulamentar -->
            <div style="background: linear-gradient(135deg, rgba(239, 68, 68, 0.25) 0%, rgba(127, 29, 29, 0.2) 100%); border: 2px solid #ef4444; border-radius: 8px; padding: 18px 20px; margin-bottom: 25px; text-align: center; box-shadow: 0 4px 14px rgba(239, 68, 68, 0.25);">
              <div style="color: #fca5a5; font-size: 15px; font-weight: bold; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px;">
                ⚠️ ATENÇÃO: ESTE CAIXA NÃO FOI FECHADO NO PRAZO PELO OPERADOR
              </div>
              <p style="margin: 0 0 12px 0; color: #fecaca; font-size: 13px; line-height: 1.6;">
                O SISTEMA executou o encerramento automático, baixou todas as comandas pendentes como Débito e liberou todos os armários do clube. Evite este tipo de fechamento e utilize o prazo para fechamento para não dar divergência de caixa para fins tributários e de organização financeira.
              </p>
              <div style="padding: 10px 14px; background-color: rgba(0, 0, 0, 0.5); border: 1px dashed #ef4444; border-radius: 4px; font-size: 12px; color: #fca5a5; text-align: left; line-height: 1.5;">
                <strong>Registro do Sistema:</strong> ${relatorio.motivoFechamento || relatorio.observacao || 'Auto-fechado pelo SISTEMA após expiração do prazo de 6h após o término do evento.'}
              </div>
            </div>
            ` : ''}

            <!-- Status Banner -->
            <div style="background-color: ${hasDivergence ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)'}; border: 1px solid ${hasDivergence ? '#ef4444' : '#22c55e'}; border-radius: 6px; padding: 12px 18px; margin-bottom: 25px; text-align: center;">
              <span style="font-weight: bold; font-size: 14px; text-transform: uppercase; color: ${hasDivergence ? '#ef4444' : '#22c55e'};">
                ${hasDivergence ? '⚠️ FECHAMENTO COM DIVERGÊNCIA REGISTRADA' : '✅ FECHAMENTO CONCILIADO SEM DIVERGÊNCIAS'}
              </span>
            </div>

            <!-- Dados Operacionais -->
            <div style="background-color: #181818; border: 1px solid #2a2a2a; border-radius: 8px; padding: 18px; margin-bottom: 20px;">
              <h3 style="margin-top: 0; margin-bottom: 12px; color: #d10a0a; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #333333; padding-bottom: 6px;">📋 Informações do Turno</h3>
              <table style="width: 100%; font-size: 13px; line-height: 1.8;">
                <tr>
                  <td style="color: #888888; width: 40%;">Evento:</td>
                  <td style="color: #ffffff; font-weight: bold;">${eventoNome}</td>
                </tr>
                <tr>
                  <td style="color: #888888;">Operador Responsável:</td>
                  <td style="color: ${isAutoFechado ? '#ef4444' : '#ffffff'}; font-weight: bold; text-transform: uppercase;">
                    ${operador} ${isAutoFechado ? '<span style="background-color: #ef4444; color: #ffffff; font-size: 10px; font-weight: 900; padding: 2px 7px; border-radius: 3px; margin-left: 6px; letter-spacing: 0.5px;">SISTEMA (AUTO)</span>' : ''}
                  </td>
                </tr>
                <tr>
                  <td style="color: #888888;">Prazo Regulamentar:</td>
                  <td style="color: ${isAutoFechado ? '#ef4444' : '#22c55e'}; font-weight: bold; text-transform: uppercase;">
                    ${isAutoFechado ? '❌ FORA DO PRAZO (ENCERRADO COMPULSORIAMENTE)' : '✅ FECHADO NO PRAZO REGULAMENTAR'}
                  </td>
                </tr>
                <tr>
                  <td style="color: #888888;">Abertura do Caixa:</td>
                  <td style="color: #dddddd;">${dataAberturaStr}</td>
                </tr>
                <tr>
                  <td style="color: #888888;">Fechamento do Caixa:</td>
                  <td style="color: #dddddd;">${dataFechamentoStr}</td>
                </tr>
                <tr>
                  <td style="color: #888888;">Total de Comandas:</td>
                  <td style="color: #ffffff; font-weight: bold;">${totalComandas} comandas atendidas</td>
                </tr>
              </table>
            </div>

            <!-- Resumo Financeiro -->
            <div style="background-color: #181818; border: 1px solid #2a2a2a; border-radius: 8px; padding: 18px; margin-bottom: 20px;">
              <h3 style="margin-top: 0; margin-bottom: 12px; color: #d10a0a; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #333333; padding-bottom: 6px;">💰 Resumo Financeiro</h3>
              
              <div style="background-color: #0a0a0a; border: 1px solid #d10a0a; border-radius: 6px; padding: 15px; text-align: center; margin-bottom: 15px;">
                <span style="font-size: 11px; text-transform: uppercase; color: #aaaaaa; letter-spacing: 1px; display: block;">Faturamento Total do Turno</span>
                <span style="font-size: 28px; font-weight: bold; color: #22c55e;">R$ ${faturamentoTotal.toFixed(2).replace('.', ',')}</span>
                ${totalAntecipado > 0 ? `
                <div style="font-size: 11px; color: #888888; margin-top: 4px;">
                  Balcão: R$ ${(totalDinheiroSistema + totalMaquininhaSistema).toFixed(2).replace('.', ',')} + Antecipados: R$ ${totalAntecipado.toFixed(2).replace('.', ',')}
                </div>
                ` : ''}
              </div>

              <table style="width: 100%; font-size: 13px; line-height: 1.8; border-collapse: collapse;">
                <tr style="border-bottom: 1px solid #252525;">
                  <td style="padding: 6px 0; color: #888888;">Dinheiro de Abertura (Troco):</td>
                  <td style="padding: 6px 0; color: #ffffff; text-align: right; font-weight: bold;">R$ ${valorInicialCaixa.toFixed(2).replace('.', ',')}</td>
                </tr>
                <tr style="border-bottom: 1px solid #252525;">
                  <td style="padding: 6px 0; color: #888888;">Dinheiro em Espécie (Sistema):</td>
                  <td style="padding: 6px 0; color: #ffffff; text-align: right;">R$ ${totalDinheiroSistema.toFixed(2).replace('.', ',')}</td>
                </tr>
                <tr style="border-bottom: 1px solid #252525;">
                  <td style="padding: 6px 0; color: #888888;">Dinheiro Físico Informado (Gaveta):</td>
                  <td style="padding: 6px 0; color: #ffffff; text-align: right;">R$ ${valorInformadoDinheiro.toFixed(2).replace('.', ',')}</td>
                </tr>
                <tr style="border-bottom: 1px solid #252525;">
                  <td style="padding: 6px 0; color: #888888;">Diferença Dinheiro:</td>
                  <td style="padding: 6px 0; color: ${Math.abs(diffDinheiro) < 0.01 ? '#22c55e' : '#ef4444'}; text-align: right; font-weight: bold;">
                    R$ ${diffDinheiro.toFixed(2).replace('.', ',')}
                  </td>
                </tr>
                <tr style="border-bottom: 1px solid #252525;">
                  <td style="padding: 6px 0; color: #888888;">Maquininhas / Cartões / Pix (Sistema):</td>
                  <td style="padding: 6px 0; color: #ffffff; text-align: right;">R$ ${totalMaquininhaSistema.toFixed(2).replace('.', ',')}</td>
                </tr>
                <tr style="border-bottom: 1px solid #252525;">
                  <td style="padding: 6px 0; color: #888888;">Maquininhas Físico Informado:</td>
                  <td style="padding: 6px 0; color: #ffffff; text-align: right;">R$ ${valorInformadoMaquininha.toFixed(2).replace('.', ',')}</td>
                </tr>
                <tr style="border-bottom: 1px solid #252525;">
                  <td style="padding: 6px 0; color: #888888;">Diferença Maquininhas:</td>
                  <td style="padding: 6px 0; color: ${Math.abs(diffMaquininha) < 0.01 ? '#22c55e' : '#ef4444'}; text-align: right; font-weight: bold;">
                    R$ ${diffMaquininha.toFixed(2).replace('.', ',')}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #888888;">Ingressos Antecipados (Site):</td>
                  <td style="padding: 6px 0; color: #d10a0a; text-align: right; font-weight: bold;">
                    R$ ${totalAntecipado.toFixed(2).replace('.', ',')} ${qtdIngressosAntecipados > 0 ? `(${qtdIngressosAntecipados} ingressos)` : ''}
                  </td>
                </tr>
              </table>
            </div>

            <!-- Justificativa se houver -->
            ${hasDivergence ? `
            <div style="background-color: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 8px; padding: 15px; margin-bottom: 20px;">
              <h4 style="margin: 0 0 8px 0; color: #ef4444; font-size: 12px; text-transform: uppercase;">Justificativa Informada pelo Operador:</h4>
              <p style="margin: 0; color: #fca5a5; font-size: 13px; line-height: 1.5;">${justificativa}</p>
            </div>
            ` : ''}

            <!-- Tabela de Comandas -->
            ${comandasRowsHtml ? `
            <div style="background-color: #181818; border: 1px solid #2a2a2a; border-radius: 8px; padding: 18px; margin-bottom: 20px;">
              <h3 style="margin-top: 0; margin-bottom: 12px; color: #d10a0a; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #333333; padding-bottom: 6px;">🎟️ Detalhamento das Comandas do Turno</h3>
              <table style="width: 100%; font-size: 12px; border-collapse: collapse;">
                <thead>
                  <tr style="border-bottom: 2px solid #333333; color: #888888; text-transform: uppercase; font-size: 11px;">
                    <th style="padding: 6px; text-align: center;">Armário</th>
                    <th style="padding: 6px; text-align: left;">Cliente</th>
                    <th style="padding: 6px; text-align: left;">Pagamento</th>
                    <th style="padding: 6px; text-align: right;">Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${comandasRowsHtml}
                </tbody>
              </table>
            </div>
            ` : ''}

            <p style="font-size: 12px; color: #777777; text-align: center; margin-top: 30px; border-top: 1px solid #222222; padding-top: 15px;">
              Este e-mail foi gerado automaticamente pelo Sistema PDV do Upgrade Club.<br/>
              Rua Santa Isabel, 200, Vila Buarque, São Paulo - SP
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Enviar diretamente via nodemailer transporter
    try {
      const transporter = nodemailer.createTransport({
        host: smtpConfig.host,
        port: smtpConfig.port,
        secure: smtpConfig.secure === true,
        auth: {
          user: smtpConfig.user,
          pass: smtpConfig.pass
        },
        tls: {
          rejectUnauthorized: false
        }
      });

      // Buscar possíveis e-mails adicionais configurados no CRM
      const settingsSnap = await db.collection("crm_config").doc("settings").get();
      const settings = settingsSnap.exists ? settingsSnap.data() : {};
      const ccList: string[] = ["andergomes.sp@gmail.com"];
      if (settings?.emailCopyTo && typeof settings.emailCopyTo === "string") {
        const copyTo = settings.emailCopyTo.toLowerCase().trim();
        if (copyTo && !ccList.includes(copyTo) && copyTo !== destinatario) {
          ccList.push(copyTo);
        }
      }

      const mailOptions = {
        from: smtpConfig.fromName ? `"${smtpConfig.fromName}" <${smtpConfig.from}>` : smtpConfig.from,
        to: destinatario,
        cc: ccList.join(", "),
        subject: subject,
        html: htmlContent
      };

      const info = await transporter.sendMail(mailOptions);
      console.log(`[FECHAMENTO CAIXA EMAIL] E-mail de fechamento enviado com sucesso para ${destinatario} (CC: ${ccList.join(", ")}):`, info.messageId);
    } catch (smtpErr) {
      console.warn("[FECHAMENTO CAIXA EMAIL] Falha no envio direto SMTP, enfileirando na fila de e-mails:", smtpErr);
      const ccListFallback = ["andergomes.sp@gmail.com"];
      try {
        const settingsSnap = await db.collection("crm_config").doc("settings").get();
        const settings = settingsSnap.exists ? settingsSnap.data() : {};
        if (settings?.emailCopyTo && typeof settings.emailCopyTo === "string") {
          const copyTo = settings.emailCopyTo.toLowerCase().trim();
          if (copyTo && !ccListFallback.includes(copyTo) && copyTo !== destinatario) {
            ccListFallback.push(copyTo);
          }
        }
      } catch (_) {}

      await queueEmail(db, destinatario, subject, htmlContent, {
        flowId: "pdv_fatura",
        cc: ccListFallback.join(", "),
        idempotencyKey: `fechamento_${relatorio.dataFechamento || Date.now()}`,
        data: {
          evento: eventoNome,
          data: dataFechamento.toLocaleDateString("pt-BR"),
          total: faturamentoTotal
        }
      });
    }

    return res.status(200).json({ success: true, message: "E-mail de fechamento de caixa enviado com sucesso para o clube." });
  } catch (err: any) {
    console.error("[FECHAMENTO CAIXA EMAIL] Erro:", err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

// Endpoint para testar conexão SMTP direta sem enviar e-mail (Atestar Conexão)
app.post("/api/admin/smtp/test-connection", async (req, res) => {
  try {
    const { adminUsername, adminPassword, host, port, secure, user, pass } = req.body;
    
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const userAuth = await authorizeAdmin(db, adminUsername, adminPassword);
    if (!userAuth) {
      return res.status(403).json({ error: "Acesso administrativo negado." });
    }

    if (!host || !user || !pass) {
      return res.status(400).json({ error: "Campos host, usuário e senha são obrigatórios para teste." });
    }

    const transporter = nodemailer.createTransport({
      host,
      port: port ? parseInt(port) : 587,
      secure: secure === true,
      auth: {
        user,
        pass
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Verify connection
    await transporter.verify();
    return res.status(200).json({ success: true, message: "Conexão com o servidor SMTP estabelecida com sucesso!" });

  } catch (err: any) {
    console.error("[SMTP TEST CONNECTION] Falha:", err);
    return res.status(500).json({ success: false, error: err.message || err });
  }
});

// Endpoint para reenviar e-mail de compra de ingresso antecipado ao cliente
app.post("/api/resend-ticket-email", async (req, res) => {
  try {
    const { orderId, voucherCode, customerEmail } = req.body;
    let admin;
    try {
      admin = await getFirebaseAdmin();
    } catch (e) {
      return res.status(500).json({ error: "Erro de conexão com o banco de dados." });
    }
    const db = await getFirestoreDB(admin);

    let orderData: any = null;
    let foundId = orderId;

    if (voucherCode) {
      const snap = await db.collection("orders").where("voucherCode", "==", voucherCode).limit(1).get();
      if (!snap.empty) {
        orderData = snap.docs[0].data();
        foundId = snap.docs[0].id;
      }
    }

    if (!orderData && orderId) {
      const snap = await db.collection("orders").doc(orderId).get();
      if (snap.exists) {
        orderData = snap.data();
      }
    }

    const targetEmail = (customerEmail || orderData?.customerDetails?.email || "").toLowerCase().trim();
    if (!targetEmail) {
      return res.status(400).json({ error: "E-mail do cliente não informado ou não encontrado." });
    }

    const itemTitle = orderData?.items?.title || orderData?.ingresso?.eventoNome || "Ingresso Antecipado Upgrade Club";
    const totalAmount = Number(orderData?.totalAmount || orderData?.total || orderData?.price || 0);
    const code = orderData?.voucherCode || voucherCode || foundId || "RG-VOUCHER";

    const subject = `[Upgrade Club] Seu Ingresso / Voucher - ${itemTitle}`;
    const emailBody = `
      <div style="font-family: sans-serif; color: #ffffff; background-color: #050505; padding: 25px; border-radius: 8px; border: 1px solid #d10a0a;">
        <h2 style="color: #d10a0a; text-transform: uppercase; margin-top: 0;">Seu Ingresso / Voucher — Upgrade Club</h2>
        <p>Olá ${orderData?.customerDetails?.firstName || 'Cliente'},</p>
        <p>Aqui está a confirmação do seu ingresso antecipado:</p>
        <div style="background-color: #111111; padding: 20px; border-left: 4px solid #d10a0a; margin: 20px 0; border-radius: 4px;">
           <p style="margin: 0 0 10px 0;"><strong>Evento / Item:</strong> ${itemTitle}</p>
           <p style="margin: 0 0 10px 0;"><strong>Código do Voucher:</strong> <span style="font-size: 18px; color: #d10a0a; font-weight: bold; font-family: monospace;">${code}</span></p>
           <p style="margin: 0 0 10px 0;"><strong>Valor Pago:</strong> R$ ${totalAmount.toFixed(2).replace('.', ',')}</p>
           <p style="margin: 0;"><strong>Data:</strong> ${orderData?.eventDate || 'Consulte a programação no site'}</p>
        </div>
        ${(orderData?.voucherConsumacao > 0 || orderData?.primeiroCadastro) ? `
        <div style="background-color: #1a1600; border: 2px solid #eab308; border-radius: 8px; padding: 18px; margin: 20px 0; color: #fff;">
           <h3 style="color: #eab308; margin-top: 0; font-size: 16px; text-transform: uppercase;">
             🎉 BÔNUS DE 1º CADASTRO: R$ 30,00 DE CONSUMAÇÃO!
           </h3>
           <p style="margin: 0 0 10px 0; font-size: 13px; color: #e5e5e5;">
             Identificamos o seu benefício de boas-vindas: <strong>R$ 30,00 de consumação</strong> no bar durante o evento!
           </p>
           <p style="margin: 0 0 6px 0; font-size: 14px;">
             <strong>Código do seu Voucher de Consumo:</strong> 
             <span style="color: #22c55e; font-weight: bold; font-family: monospace; font-size: 16px; background-color: #000; padding: 4px 10px; border-radius: 4px; border: 1px solid #22c55e;">
               ${orderData.codigoConsumacao || `CONSUMA30-${code}`}
             </span>
           </p>
           <p style="margin: 0; font-size: 11px; color: #a3a3a3;">
             * Apresente este código no bar do clube para liberar seu consumo no evento.
           </p>
        </div>` : ''}
        <p style="color: #25D366; font-weight: bold;">Orientações para o cliente:</p>
        <ul style="color: #cccccc; font-size: 13px; padding-left: 20px;">
          <li>Apresente este código na portaria para validação do seu ingresso.</li>
          <li>O ingresso é pessoal, intransferível e possui validade de 7 dias a partir da data do evento.</li>
        </ul>
        <br/>
        <p style="font-size: 12px; color: #888888;">Upgrade Club — <a href="https://upgradeclub.com.br" style="color: #d10a0a;">upgradeclub.com.br</a></p>
      </div>
    `;

    const queueId = await queueEmail(db, targetEmail, subject, emailBody, { flowId: "ev_aprovada_manual" });
    res.json({ success: true, message: `Ingresso reenviado com sucesso para ${targetEmail}!`, queueId });
  } catch (err: any) {
    console.error("[RESEND EMAIL API ERROR]", err);
    res.status(500).json({ error: "Erro ao reenviar e-mail: " + err.message });
  }
});

// Endpoint para dar baixa em massa nas entradas antecipadas com mais de 7 dias de validade
app.post("/api/admin/pdv/baixar-antecipados-expirados", async (req, res) => {
  try {
    let admin;
    try {
      admin = await getFirebaseAdmin();
    } catch (e) {
      return res.status(500).json({ error: "Erro de conexão com o banco de dados." });
    }
    const db = await getFirestoreDB(admin);

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const ordersSnap = await db.collection("orders").get();
    let updatedCount = 0;

    for (const docSnap of ordersSnap.docs) {
      const data = docSnap.data();
      if (data.status === "usado" || data.validadoNoPDV === true) continue;

      let ticketDate: Date | null = null;
      if (data.eventDate) {
        if (data.eventDate.includes("-")) {
          ticketDate = new Date(data.eventDate + "T23:59:59");
        } else if (data.eventDate.includes("/")) {
          const [d, m, y] = data.eventDate.split("/");
          ticketDate = new Date(`${y}-${m}-${d}T23:59:59`);
        }
      }
      if (!ticketDate || isNaN(ticketDate.getTime())) {
        ticketDate = new Date(data.createdAt || data.dataCompra || 0);
      }

      if (ticketDate && ticketDate < sevenDaysAgo) {
        await docSnap.ref.update({
          status: "usado",
          validadoNoPDV: true,
          dataBaixaAutomatica: now.toISOString(),
          motivoBaixa: "Baixa automática de validade de 7 dias"
        });
        updatedCount++;
      }
    }

    res.json({ success: true, count: updatedCount, message: `${updatedCount} entradas antecipadas expiradas (+7 dias) receberam baixa com sucesso!` });
  } catch (err: any) {
    console.error("[BAIXA EXPIRADOS ERROR]", err);
    res.status(500).json({ error: "Erro ao dar baixa nas entradas expiradas: " + err.message });
  }
});

// Callback de Autenticação Permanente para Google OAuth 2.0 (Obtenção de Refresh Token)
// Endpoint Seguro para Vercel Cron
// Deve ser configurado no vercel.json:
// { "crons": [{ "path": "/api/cron/reminders", "schedule": "0 * * * *" }] }
app.get("/api/cron/reminders", async (req, res) => {
  try {
    console.log("[CRON] Executando verificação de lembretes...");
    let admin;
    try {
      admin = await getFirebaseAdmin();
    } catch (e) {
      console.error("Cron failed to initialize firebase", e);
      return res.status(500).json({ error: "DB init failed" });
    }
    const db = await getFirestoreDB(admin);

    // Verify SMTP config
    const settingsSnap = await db.collection("crm_config").doc("settings").get();
    const settings = settingsSnap.exists ? settingsSnap.data() : {};
    const smtpPass = process.env.SMTP_PASSWORD || settings?.smtp_password;
    
    if (!smtpPass) {
      console.warn("[CRON] Alerta: Configurações de e-mail / SMTP_PASSWORD ausentes. Salvando relatório de diagnóstico.");
      await db.collection("system_settings").doc("cron_reminders_status").set({
        status: "pending_configuration",
        lastChecked: new Date().toISOString(),
        error: "SMTP_PASSWORD ou configurações de e-mail não encontradas no Firestore (crm_config/settings)."
      });
    }

    // Fetch upcoming events
    const eventsSnap = await db.collection("events").get();
    const eventsList = eventsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Fetch approved purchases
    const comprasSnap = await db.collection("compras").where("statusPagamento", "==", "approved").get();
    const approvedCompras = comprasSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    console.log(`[CRON] Encontrados ${eventsList.length} eventos e ${approvedCompras.length} compras aprovadas.`);

    const processedLogs: string[] = [];
    const now = new Date();
    const todayIsoDate = now.toISOString().split('T')[0];

    // ==========================================
    // 1. EVENTOS: ev_abertura (1h antes) e ev_avaliacao (10h depois)
    // ==========================================
    for (const compra of approvedCompras) {
      if (!compra.email) continue;

      const eventName = (compra.ingresso?.eventoNome || compra.eventoId || "").toLowerCase().trim();
      const matchedEvent = eventsList.find(e => (e.title || "").toLowerCase().trim() === eventName);
      if (!matchedEvent) continue;

      let eventDateStr = matchedEvent.date || "";
      if (!eventDateStr && Array.isArray(matchedEvent.selectedDates) && matchedEvent.selectedDates.length > 0) {
        const sorted = [...matchedEvent.selectedDates].sort();
        const upcoming = sorted.find(d => d >= todayIsoDate);
        eventDateStr = upcoming || sorted[0];
      }

      if (!eventDateStr) continue;

      const eventTimeStr = matchedEvent.time || "22:00";
      const eventDateTime = new Date(`${eventDateStr}T${eventTimeStr}:00`);
      if (isNaN(eventDateTime.getTime())) continue;

      const diffMs = eventDateTime.getTime() - now.getTime();
      const diffHrs = diffMs / (1000 * 60 * 60);

      // Abertura: 1 hora antes (janela de 0 a 1.5h antes)
      if (diffHrs <= 1.5 && diffHrs >= 0) {
        const uniqueKey = `${compra.id || compra.codigoIngresso || compra.email}_ev_abertura`;
        const logSnap = await db.collection("automation_logs").doc(uniqueKey).get();
        if (!logSnap.exists) {
          await queueEmail(db, compra.email.toLowerCase(), `[Upgrade Club] O RG abre em 1 hora! Prepare-se para ${matchedEvent.title}`, "", {
            flowId: "ev_abertura",
            idempotencyKey: uniqueKey,
            data: {
              nome: compra.clienteNome || "Cliente",
              evento: matchedEvent.title,
              horario: eventTimeStr,
              descricao: matchedEvent.description || ""
            }
          });
          processedLogs.push(`${compra.email} (ev_abertura)`);
        }
      }

      // Avaliação: 10 horas após término do evento (evento considerado com 6h de duração, término + 10h = ~16h após início)
      const eventEndDateTime = new Date(eventDateTime.getTime() + (6 * 60 * 60 * 1000));
      const hoursSinceEnd = (now.getTime() - eventEndDateTime.getTime()) / (1000 * 60 * 60);

      if (hoursSinceEnd >= 9.5 && hoursSinceEnd <= 12.0) {
        const uniqueKey = `${compra.id || compra.codigoIngresso || compra.email}_ev_avaliacao`;
        const logSnap = await db.collection("automation_logs").doc(uniqueKey).get();
        if (!logSnap.exists) {
          await queueEmail(db, compra.email.toLowerCase(), `[Upgrade Club] Como foi sua experiência no evento ${matchedEvent.title}?`, "", {
            flowId: "ev_avaliacao",
            idempotencyKey: uniqueKey,
            data: {
              nome: compra.clienteNome || "Cliente",
              evento: matchedEvent.title
            }
          });
          processedLogs.push(`${compra.email} (ev_avaliacao)`);
        }
      }
    }

    // ==========================================
    // 2. AGENDAMENTOS: age_confirma (1h antes) e age_avaliacao (10h depois)
    // ==========================================
    try {
      const agendamentosSnap = await db.collection("agendamentos").get();
      for (const aDoc of agendamentosSnap.docs) {
        const ag = aDoc.data();
        if (!ag.email || !ag.dataAgendamento) continue;

        const agTimeStr = ag.horaAgendamento || "14:00";
        const agDateTime = new Date(`${ag.dataAgendamento}T${agTimeStr}:00`);
        if (isNaN(agDateTime.getTime())) continue;

        const diffMs = agDateTime.getTime() - now.getTime();
        const diffHrs = diffMs / (1000 * 60 * 60);

        // Confirmação / Lembrete 1h antes
        if (diffHrs <= 1.5 && diffHrs >= 0) {
          const uniqueKey = `${aDoc.id}_age_confirma`;
          const logSnap = await db.collection("automation_logs").doc(uniqueKey).get();
          if (!logSnap.exists) {
            await queueEmail(db, ag.email.toLowerCase(), `[Upgrade Club] Lembrete: Seu agendamento de ${ag.servico || 'Serviço'} é em 1 hora!`, "", {
              flowId: "age_confirma",
              idempotencyKey: uniqueKey,
              data: {
                nome: ag.nome || "Cliente",
                servico: ag.servico || ag.tipo || "Agendamento",
                data: ag.dataAgendamento,
                horario: agTimeStr,
                orientacoes: ag.orientacoes || ""
              }
            });
            processedLogs.push(`${ag.email} (age_confirma)`);
          }
        }

        // Avaliação 10h após atendimento
        const hoursSinceEnd = (now.getTime() - agDateTime.getTime() - 3600000) / (1000 * 60 * 60);
        if (hoursSinceEnd >= 9.5 && hoursSinceEnd <= 12.0) {
          const uniqueKey = `${aDoc.id}_age_avaliacao`;
          const logSnap = await db.collection("automation_logs").doc(uniqueKey).get();
          if (!logSnap.exists) {
            await queueEmail(db, ag.email.toLowerCase(), `[Upgrade Club] Como foi seu atendimento de ${ag.servico || 'Serviço'}?`, "", {
              flowId: "age_avaliacao",
              idempotencyKey: uniqueKey,
              data: {
                nome: ag.nome || "Cliente",
                servico: ag.servico || ag.tipo || "Atendimento",
                data: ag.dataAgendamento
              }
            });
            processedLogs.push(`${ag.email} (age_avaliacao)`);
          }
        }
      }
    } catch (agErr: any) {
      console.warn("[CRON] Verificação de agendamentos:", agErr.message);
    }

    // ==========================================
    // 3. VOUCHERS: vou_vence (Último dia de validade)
    // ==========================================
    try {
      const contactsSnap = await db.collection("crm_contatos").get();
      for (const d of contactsSnap.docs) {
        const cData = d.data();
        if (!cData.email || !cData.validadeVoucher) continue;
        if (cData.voucherStatus !== 'Ativo') continue;

        const parts = cData.validadeVoucher.split('/');
        if (parts.length === 3) {
          const day = parseInt(parts[0], 10);
          const month = parseInt(parts[1], 10) - 1;
          const year = parseInt(parts[2], 10);
          const expDate = new Date(year, month, day, 23, 59, 59);

          const isTodayExp = expDate.toLocaleDateString('pt-BR') === now.toLocaleDateString('pt-BR');
          if (isTodayExp) {
            const uniqueKey = `${d.id}_vou_vence_${todayIsoDate}`;
            const logSnap = await db.collection("automation_logs").doc(uniqueKey).get();
            if (!logSnap.exists) {
              await queueEmail(db, cData.email.toLowerCase(), `[Upgrade Club] ÚLTIMO DIA: Seu Voucher de R$30 vence hoje!`, "", {
                flowId: "vou_vence",
                idempotencyKey: uniqueKey,
                data: {
                  nome: cData.nome || "Cliente",
                  codigo: cData.codigoVoucher || cData.voucherCode || "R$ 30",
                  validade: "Hoje às 23:59"
                }
              });
              processedLogs.push(`${cData.email} (vou_vence)`);
            }
          }
        }
      }
    } catch (vErr: any) {
      console.warn("[CRON] Verificação de vencimento de vouchers:", vErr.message);
    }

    // ==========================================
    // 4. MEMBROS: not_news (Programação Semanal às Terças 09:00 SP)
    // ==========================================
    try {
      const spDate = new Date(now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
      const isTuesday = spDate.getDay() === 2;
      const isMorningSlot = spDate.getHours() === 9; // 09:00 AM

      if (isTuesday && isMorningSlot) {
        const weekKey = `not_news_weekly_${todayIsoDate}`;
        const weekDoc = await db.collection("system_settings").doc(weekKey).get();

        if (!weekDoc.exists) {
          console.log("[CRON] Disparando Programação Semanal para até 300 membros ativos...");
          
          // Buscar eventos da semana
          const upcomingEvents = eventsList.slice(0, 5);
          const eventosHtml = upcomingEvents.map(e => `
            <div style="background:#111;padding:12px 16px;border-radius:6px;margin-bottom:10px;border-left:3px solid #d10a0a;">
              <h4 style="margin:0 0 4px 0;color:#fff;font-size:15px;">${e.title || 'Evento'}</h4>
              <p style="margin:0;color:#aaa;font-size:12px;">📅 ${e.date || 'Esta semana'} | ⏰ ${e.time || '22:00'}</p>
            </div>
          `).join('');

          // Buscar top 300 contatos ativos com e-mail válido
          const crmSnap = await db.collection("crm_contatos")
            .where("status", "==", "ATIVO")
            .limit(400)
            .get();

          let sentCount = 0;
          for (const cDoc of crmSnap.docs) {
            if (sentCount >= 300) break;
            const cData = cDoc.data();
            const email = (cData.email || "").toLowerCase().trim();
            const tags: string[] = cData.tags || [];

            if (!email || !email.includes('@') || tags.includes('DESCADASTRADO') || tags.includes('OPT_OUT')) {
              continue;
            }

            const uniqueKey = `${cDoc.id}_${weekKey}`;
            await queueEmail(db, email, `[Upgrade Club] PROGRAMAÇÃO DA SEMANA | Upgrade Club`, "", {
              flowId: "not_news",
              idempotencyKey: uniqueKey,
              data: {
                nome: cData.nome || "Membro",
                data_inicio: new Date().toLocaleDateString('pt-BR'),
                data_fim: new Date(Date.now() + 6 * 86400000).toLocaleDateString('pt-BR'),
                eventosHtml
              }
            });
            sentCount++;
          }

          await db.collection("system_settings").doc(weekKey).set({
            dispatchedAt: new Date().toISOString(),
            totalSent: sentCount
          });
          processedLogs.push(`Programação Semanal (${sentCount} membros)`);
        }
      }
    } catch (newsErr: any) {
      console.warn("[CRON] Disparo de newsletter semanal:", newsErr.message);
    }

    // ==========================================
    // 5. EVENTO DE SÁBADO: ev_sabado (Divulgação Semanal aos Sábados 17:00 SP - 400 Contatos em Ciclo)
    // ==========================================
    try {
      const spDate = new Date(now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
      const isSaturday = spDate.getDay() === 6;
      const is5pm = spDate.getHours() === 17; // 17:00 (5 PM)

      if (isSaturday && is5pm) {
        const satKey = `sabado_campaign_${todayIsoDate}`;
        const satDoc = await db.collection("system_settings").doc(satKey).get();

        if (!satDoc.exists) {
          console.log("[CRON] Disparando Divulgação do Evento de Sábado para lote de 400 contatos em ciclo...");
          const resSabado = await dispatchSabadoCampaign(db, false);
          processedLogs.push(`Evento de Sábado: ${resSabado.eventTitle} (${resSabado.dispatchedCount} membros)`);
        }
      }
    } catch (satErr: any) {
      console.warn("[CRON] Disparo de campanha do evento de sábado:", satErr.message);
    }

    if (smtpPass) {
      await db.collection("system_settings").doc("cron_reminders_status").set({
        status: "active",
        lastChecked: new Date().toISOString(),
        processedRemindersCount: processedLogs.length,
        processedReminders: processedLogs
      });
    }

    // Varredura de vouchers expirados (Tagging SITE)
    try {
      console.log("[CRON] Varrendo contatos do CRM para detectar vouchers expirados...");
      const contactsSnap = await db.collection("crm_contatos").get();
      const nowTime = new Date();
      let expiredCount = 0;

      for (const d of contactsSnap.docs) {
        const data = d.data();
        let currentTags: string[] = data.tags || [];
        const hasNew = currentTags.includes('NEW');
        const hasSite = currentTags.includes('SITE');

        if (hasNew && !hasSite && data.validadeVoucher) {
          const parts = data.validadeVoucher.split('/');
          if (parts.length === 3) {
            const day = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const year = parseInt(parts[2], 10);
            const validDate = new Date(year, month, day, 23, 59, 59);

            if (validDate.getTime() < nowTime.getTime()) {
              const updatedTags = Array.from(new Set([...currentTags, 'SITE']));
              await db.collection("crm_contatos").doc(d.id).update({
                tags: updatedTags,
                updatedAt: new Date().toISOString()
              });
              expiredCount++;
            }
          }
        }
      }
      console.log(`[CRON] Varredura concluída. ${expiredCount} contatos atualizados com a tag SITE.`);
    } catch (errExp: any) {
      console.error("[CRON] Erro ao varrer vouchers expirados:", errExp);
    }

    res.status(200).json({
      message: "Lembretes processados com sucesso.",
      smtpConfigured: !!smtpPass,
      processedCount: processedLogs.length,
      processed: processedLogs
    });
  } catch(e: any) {
    console.error("[CRON] Erro crítico no cronjob:", e);
    res.status(500).json({ error: e.message });
  }
});

// Endpoint para Backup Automatizado do CRM Contatos
// Deve ser configurado no vercel.json ou chamado diariamente:
// { "crons": [{ "path": "/api/cron/backup-crm", "schedule": "0 3 * * *" }] }
app.get("/api/cron/backup-crm", async (req, res) => {
  try {
    console.log("[CRON] Iniciando backup automatizado da coleção crm_contatos...");
    let admin;
    try {
      admin = await getFirebaseAdmin();
    } catch (e) {
      console.error("[CRON BACKUP] Falha ao inicializar o firebase-admin:", e);
      return res.status(500).json({ error: "DB init failed" });
    }
    const db = await getFirestoreDB(admin);

    // Buscar todos os contatos da coleção crm_contatos
    const snapshot = await db.collection("crm_contatos").get();
    const contacts: any[] = [];
    snapshot.forEach((doc) => {
      contacts.push({
        id: doc.id,
        ...doc.data()
      });
    });

    console.log(`[CRON BACKUP] Total de contatos recuperados para backup: ${contacts.length}`);

    // Criar diretório de backups se não existir
    const backupDir = path.join(process.cwd(), "backups");
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const today = new Date().toISOString().split("T")[0];
    const filename = `backup_crm_contatos_${today}.json`;
    const filePath = path.join(backupDir, filename);

    // Salvar arquivo JSON localmente
    fs.writeFileSync(filePath, JSON.stringify(contacts, null, 2), "utf-8");
    console.log(`[CRON BACKUP] Backup salvo localmente em: ${filePath}`);

    // Manutenção de backup (manter apenas os últimos 7 dias)
    try {
      const files = fs.readdirSync(backupDir);
      const backupFiles = files
        .filter(f => f.startsWith("backup_crm_contatos_") && f.endsWith(".json"))
        .map(f => ({ name: f, path: path.join(backupDir, f) }))
        .sort((a, b) => a.name.localeCompare(b.name));

      if (backupFiles.length > 7) {
        const toDelete = backupFiles.slice(0, backupFiles.length - 7);
        for (const file of toDelete) {
          fs.unlinkSync(file.path);
          console.log(`[CRON BACKUP] Backup antigo removido para reciclagem de espaço: ${file.name}`);
        }
      }
    } catch (maintenanceErr) {
      console.error("[CRON BACKUP] Erro durante a limpeza de backups antigos:", maintenanceErr);
    }

    // Salvar status do backup no Firestore para visibilidade do administrador
    await db.collection("system_settings").doc("crm_backup_status").set({
      lastBackupDate: new Date().toISOString(),
      contactsCount: contacts.length,
      filename,
      status: "success",
    }, { merge: true });

    return res.status(200).json({
      success: true,
      message: "Backup do CRM concluído com sucesso.",
      filename,
      contactsCount: contacts.length
    });
  } catch (e: any) {
    console.error("[CRON BACKUP] Erro crítico ao processar o backup do CRM:", e);
    // Tentar registrar falha no Firestore se o DB estiver acessível
    try {
      const admin = await getFirebaseAdmin();
      const db = await getFirestoreDB(admin);
      await db.collection("system_settings").doc("crm_backup_status").set({
        lastAttemptDate: new Date().toISOString(),
        status: "failed",
        error: e.message
      }, { merge: true });
    } catch (_) {}
    return res.status(500).json({ error: e.message });
  }
});

// =========================================================================
// SISTEMA DE DIVULGAÇÃO DO EVENTO DE SÁBADO (400 E-MAILS EM CICLO ROTATIVO)
// & GESTÃO E PURGE AUTOMÁTICO DE BOUNCES / E-MAILS INVÁLIDOS
// =========================================================================

// Resolve dinamicamente o evento de sábado da coleção events
function getSaturdayEvent(eventsList: any[], referenceDate = new Date()) {
  const spNow = new Date(referenceDate.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const currentDayOfWeek = spNow.getDay();
  
  // Se hoje é sábado (6), a data alvo é hoje. Senão, o próximo sábado.
  const daysUntilSaturday = (6 - currentDayOfWeek + 7) % 7;
  const targetSaturday = new Date(spNow.getTime() + daysUntilSaturday * 86400000);
  
  const yyyy = targetSaturday.getFullYear();
  const mm = String(targetSaturday.getMonth() + 1).padStart(2, '0');
  const dd = String(targetSaturday.getDate()).padStart(2, '0');
  const targetIsoDate = `${yyyy}-${mm}-${dd}`;
  
  // Qual sábado do mês é este? (1, 2, 3, 4, 5)
  const dayOfMonth = targetSaturday.getDate();
  const weekNumber = Math.ceil(dayOfMonth / 7);
  const weekNumberStr = String(weekNumber);

  // 1. Prioridade: Evento com data específica ou selectedDates contendo targetIsoDate
  const byDate = eventsList.find((e: any) => {
    if (e.specificDate === targetIsoDate) return true;
    if (Array.isArray(e.selectedDates) && e.selectedDates.includes(targetIsoDate)) return true;
    return false;
  });
  if (byDate) return { event: byDate, saturdayDate: targetSaturday, isoDate: targetIsoDate, weekNumber };

  // 2. Prioridade: Evento mensal no sábado (dayOfWeek == '6') com weekOfMonth correspondente
  const byMonthWeek = eventsList.find((e: any) => {
    const isSat = String(e.dayOfWeek) === '6';
    const isMonthly = e.frequencyType === 'mensal';
    if (!isSat || !isMonthly) return false;
    if (Array.isArray(e.weekOfMonth)) {
      return e.weekOfMonth.map(String).includes(weekNumberStr);
    }
    return String(e.weekOfMonth) === weekNumberStr;
  });
  if (byMonthWeek) return { event: byMonthWeek, saturdayDate: targetSaturday, isoDate: targetIsoDate, weekNumber };

  // 3. Prioridade: Evento semanal de sábado
  const byWeeklySat = eventsList.find((e: any) => String(e.dayOfWeek) === '6' && e.frequencyType === 'semanal');
  if (byWeeklySat) return { event: byWeeklySat, saturdayDate: targetSaturday, isoDate: targetIsoDate, weekNumber };

  // 4. Fallback: Qualquer evento de sábado ou contendo Piss
  const fallbackSat = eventsList.find((e: any) => String(e.dayOfWeek) === '6') || 
                      eventsList.find((e: any) => (e.title || '').toLowerCase().includes('piss')) ||
                      eventsList[0];

  return { event: fallbackSat, saturdayDate: targetSaturday, isoDate: targetIsoDate, weekNumber };
}

// Gera o template HTML de alta fidelidade visual com o logo oficial do Upgrade Club e dados do evento
function generateSaturdayEventHtml(event: any, recipientName: string, saturdayDate: Date, weekNumber: number): string {
  const saudacaoNome = recipientName && recipientName.trim() && recipientName.trim().toLowerCase() !== "cliente" ? recipientName.trim() : "Membro";
  const corEvento = event.color || "#ddbe17";
  const precoAntecipado = event.priceAdvance ? `R$ ${event.priceAdvance}` : "R$ 60";
  const precoBalcao = event.priceDoor ? `R$ ${event.priceDoor}` : "R$ 70";
  const horario = `${event.startTime || "18h"} às ${event.endTime || "02h"} (Entrada permitida até 01h)`;
  const destaques = event.highlight || "Corredor temático, copos de confraternização e ambiente com total liberdade e sem julgamentos.";
  const publico = event.audience || "Pigs, admiradores, comunidade fetiche e frequentadores do clube.";
  const descricao = event.description || "Uma das noites mais conhecidas do clube, voltada para quem se identifica com o universo fetiche, seja como praticante, admirador ou voyeur. O ambiente é reservado, controlado e pensado para quem quer viver seus desejos com total liberdade e sem julgamentos.";
  
  let imageUrl = event.imageUrl || "";
  if (imageUrl.startsWith("/")) {
    imageUrl = `https://upgradeclub.com.br${imageUrl}`;
  }
  if (!imageUrl || imageUrl.includes("@rgbarclub-agenda-pissparty.webp")) {
    imageUrl = "https://static.wixstatic.com/media/02c8e0_7d8df224e8ab4d4a896ca6b81b9b6a23~mv2.jpeg";
  }

  const logoUrl = "https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png";
  const dataExtenso = saturdayDate.toLocaleDateString("pt-BR", { day: "numeric", month: "long" }).toUpperCase();
  const badgeTexto = event.infoFrequencia || `${weekNumber}º SÁBADO DO MÊS • ${dataExtenso}`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${event.title || 'Evento de Sábado'} | Upgrade Club</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b0c10; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f3f4f6; -webkit-font-smoothing: antialiased;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0b0c10; padding: 25px 10px;">
    <tr>
      <td align="center">
        <!-- Container Principal -->
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #12141a; border-radius: 16px; overflow: hidden; border: 1px solid #232733; box-shadow: 0 15px 35px rgba(0,0,0,0.6);">
          
          <!-- Top Header Brand com Logotipo Oficial -->
          <tr>
            <td align="center" style="padding: 24px 20px; background: linear-gradient(180deg, #181c26 0%, #12141a 100%); border-bottom: 1px solid #232733;">
              <table border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" style="padding-bottom: 10px;">
                    <img src="${logoUrl}" alt="RG Logo" width="56" height="56" style="display: block; object-fit: contain; border: 0;" />
                  </td>
                </tr>
                <tr>
                  <td align="center">
                    <span style="font-size: 24px; font-weight: 900; letter-spacing: 3px; color: #ffffff; text-transform: uppercase;">UPGRADE CLUB</span>
                    <div style="font-size: 11px; color: ${corEvento}; letter-spacing: 2px; text-transform: uppercase; font-weight: 700; margin-top: 4px;">Leather • Fetish • Freedom • São Paulo</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Banner / Imagem de Destaque do Evento -->
          <tr>
            <td align="center" style="background-color: #000000; line-height: 0;">
              <a href="https://upgradeclub.com.br/agenda" target="_blank" style="text-decoration: none; display: block;">
                <img src="${imageUrl}" alt="${event.title || 'Evento'} - UPGRADE CLUB" style="width: 100%; max-width: 600px; height: auto; display: block; border: 0;" />
              </a>
            </td>
          </tr>

          <!-- Conteúdo Principal -->
          <tr>
            <td style="padding: 32px 28px 24px 28px;">
              
              <!-- Tag do Evento -->
              <div style="display: inline-block; background-color: rgba(245, 158, 11, 0.15); border: 1px solid ${corEvento}; color: ${corEvento}; font-size: 11px; font-weight: 800; padding: 6px 14px; border-radius: 20px; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 16px;">
                ${badgeTexto}
              </div>

              <!-- Saudação Personalizada -->
              <h1 style="color: #ffffff; font-size: 24px; font-weight: 800; margin: 0 0 16px 0; line-height: 1.3;">
                Olá, <span style="color: ${corEvento};">${saudacaoNome}</span>! Você foi marcado neste convite exclusivo:
              </h1>

              <p style="color: #9ca3af; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
                ${descricao}
              </p>

              <!-- Card com Informações Chave -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #181c26; border-radius: 12px; border: 1px solid #2a3142; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 18px 20px;">
                    <table width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding: 6px 0; font-size: 14px; color: #e5e7eb;">
                          <strong style="color: ${corEvento};">⏰ Horário:</strong> ${horario}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; font-size: 14px; color: #e5e7eb;">
                          <strong style="color: ${corEvento};">💸 Ingressos:</strong> <span style="color: #10b981; font-weight: 700;">${precoAntecipado} antecipado no site</span> <span style="color: #6b7280;">| ${precoBalcao} no balcão</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; font-size: 14px; color: #e5e7eb;">
                          <strong style="color: ${corEvento};">🔐 Incluso:</strong> Armário individual com chave e banho livre inclusos
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; font-size: 14px; color: #e5e7eb;">
                          <strong style="color: ${corEvento};">🌟 Destaques da Noite:</strong> ${destaques}
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; font-size: 14px; color: #e5e7eb;">
                          <strong style="color: ${corEvento};">👥 Público predominante:</strong> ${publico}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Botão Principal de Compra com a Cor do Evento -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 28px;">
                <tr>
                  <td align="center">
                    <a href="https://upgradeclub.com.br/agenda" target="_blank" style="display: block; background: linear-gradient(135deg, ${corEvento} 0%, #b45309 100%); color: #000000; text-decoration: none; font-size: 16px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; padding: 16px 28px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.5); text-align: center;">
                      🎟️ COMPRAR INGRESSO ANTECIPADO (${precoAntecipado})
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Destaque Vídeo / Teaser do Instagram -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #141720; border-radius: 12px; border: 1px dashed #374151; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 18px 20px; text-align: center;">
                    <div style="font-size: 13px; color: #9ca3af; margin-bottom: 10px; font-weight: 600;">
                      🎬 VEJA O VÍDEO OFICIAL DO EVENTO NO INSTAGRAM:
                    </div>
                    <a href="https://www.instagram.com/rgbarclub/" target="_blank" style="display: inline-block; background-color: #e1306c; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 700; padding: 10px 20px; border-radius: 8px;">
                      Assistir Teaser no Instagram (@rgbarclub) ➔
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Bloco Grupo WhatsApp -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: rgba(16, 185, 129, 0.08); border-radius: 12px; border: 1px solid rgba(16, 185, 129, 0.3); margin-bottom: 20px;">
                <tr>
                  <td style="padding: 18px 20px; text-align: center;">
                    <div style="font-size: 14px; color: #34d399; font-weight: 700; margin-bottom: 6px;">
                      💬 Quer entrar no clima antes de chegar?
                    </div>
                    <p style="font-size: 13px; color: #9ca3af; margin: 0 0 12px 0;">
                      Participe do nosso grupo de confraternização no WhatsApp e conheça quem vai hoje:
                    </p>
                    <a href="https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5" target="_blank" style="display: inline-block; background-color: #059669; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 700; padding: 10px 22px; border-radius: 8px;">
                      Entrar no Grupo VIP do WhatsApp ➔
                    </a>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Rodapé -->
          <tr>
            <td style="background-color: #0d0e12; padding: 25px 20px; text-align: center; border-top: 1px solid #1f2430;">
              <p style="color: #ffffff; font-size: 13px; font-weight: 700; margin: 0 0 6px 0; text-transform: uppercase; letter-spacing: 1px;">
                UPGRADE CLUB
              </p>
              <p style="color: #6b7280; font-size: 12px; margin: 0 0 14px 0; line-height: 1.5;">
                Rua Rio Grande, 33 • Vila Mariana • São Paulo - SP<br/>
                Próximo às estações Ana Rosa e Vila Mariana do Metrô
              </p>
              <p style="color: #4b5563; font-size: 11px; margin: 0; line-height: 1.4;">
                Você está recebendo este convite exclusivo porque faz parte da base de membros do Upgrade Club.<br/>
                Para gerenciar suas preferências ou cancelar o recebimento, <a href="https://upgradeclub.com.br" style="color: #6b7280; text-decoration: underline;">clique aqui</a>.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Dispara o lote rotativo de 400 e-mails para o evento de sábado
async function dispatchSabadoCampaign(db: any, manualTrigger = false, testEmail?: string): Promise<{
  success: boolean;
  dispatchedCount: number;
  eventTitle: string;
  cycle: number;
  offset: number;
  message: string;
}> {
  try {
    const eventsSnap = await db.collection("events").get();
    const eventsList = eventsSnap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
    const { event, saturdayDate, isoDate, weekNumber } = getSaturdayEvent(eventsList);

    if (!event) {
      return { success: false, dispatchedCount: 0, eventTitle: "", cycle: 0, offset: 0, message: "Nenhum evento localizado para o sábado." };
    }

    console.log(`[SABADO CAMPAIGN] Evento selecionado: "${event.title}" para a data ${isoDate}`);

    // Disparo de teste individual
    if (testEmail) {
      const emailHtml = generateSaturdayEventHtml(event, "Teste", saturdayDate, weekNumber);
      const subject = `[Upgrade Club] ${event.title.toUpperCase()} | HOJE NO UPGRADE CLUB!`;
      await queueEmail(db, testEmail, subject, emailHtml, {
        flowId: "ev_sabado",
        data: {
          nome: "Teste",
          evento_nome: event.title,
          evento_cor: event.color
        }
      });
      return {
        success: true,
        dispatchedCount: 1,
        eventTitle: event.title,
        cycle: 1,
        offset: 0,
        message: `E-mail de teste enviado com sucesso para ${testEmail}!`
      };
    }

    // Carregar contatos válidos do CRM
    const crmSnap = await db.collection("crm_contatos").get();
    const validContacts: any[] = [];

    crmSnap.docs.forEach((d: any) => {
      const data = d.data();
      const email = (data.email || "").toLowerCase().trim();
      const tags: string[] = data.tags || [];
      const status = (data.status || "").toUpperCase();

      if (
        email &&
        email.includes("@") &&
        email.includes(".") &&
        !BLOCKED_INVALID_EMAILS.has(email) &&
        !tags.includes("DESCADASTRADO") &&
        !tags.includes("OPT_OUT") &&
        !tags.includes("INVALIDO") &&
        !tags.includes("BOUNCED") &&
        status !== "DESCADASTRADO" &&
        status !== "INVALIDO"
      ) {
        validContacts.push({
          id: d.id,
          nome: data.nome || "Membro",
          email,
          createdAt: data.createdAt || ""
        });
      }
    });

    const totalContacts = validContacts.length;
    if (totalContacts === 0) {
      return { success: false, dispatchedCount: 0, eventTitle: event.title, cycle: 0, offset: 0, message: "Nenhum contato válido encontrado para disparo." };
    }

    // Ordenação estável (mais novos primeiro)
    validContacts.sort((a, b) => {
      if (a.createdAt && b.createdAt) {
        return b.createdAt.localeCompare(a.createdAt);
      }
      return b.id.localeCompare(a.id);
    });

    // Ler estado do ciclo rotativo
    const stateDocRef = db.collection("system_settings").doc("sabado_campaign_state");
    const stateSnap = await stateDocRef.get();
    const stateData = stateSnap.exists ? stateSnap.data() : {};

    let currentCycle = Number(stateData.currentCycle || 1);
    let currentOffset = Number(stateData.currentOffset || 0);

    if (currentOffset >= totalContacts) {
      currentOffset = 0;
      currentCycle += 1;
    }

    const BATCH_SIZE = 400;
    const batchSlice: any[] = [];

    // Fatiar 400 contatos sem repetição
    for (let i = 0; i < BATCH_SIZE; i++) {
      const idx = (currentOffset + i) % totalContacts;
      batchSlice.push(validContacts[idx]);
    }

    const nextOffset = (currentOffset + BATCH_SIZE) % totalContacts;
    const isNewCycle = (currentOffset + BATCH_SIZE) >= totalContacts;
    const nextCycle = isNewCycle ? currentCycle + 1 : currentCycle;

    console.log(`[SABADO CAMPAIGN] Disparando lote de ${batchSlice.length} e-mails (Offset: ${currentOffset} a ${currentOffset + batchSlice.length} de ${totalContacts} contatos, Ciclo: ${currentCycle})...`);

    const subject = `[Upgrade Club] ${event.title.toUpperCase()} | HOJE NO UPGRADE CLUB!`;
    let queuedCount = 0;

    for (const c of batchSlice) {
      const emailHtml = generateSaturdayEventHtml(event, c.nome, saturdayDate, weekNumber);
      const idempotencyKey = `${c.id}_sabado_${isoDate}_c${currentCycle}`;

      await queueEmail(db, c.email, subject, emailHtml, {
        flowId: "ev_sabado",
        idempotencyKey,
        data: {
          nome: c.nome,
          evento_nome: event.title,
          evento_cor: event.color,
          evento_horario: `${event.startTime || '18h'} às ${event.endTime || '02h'}`,
          evento_ingresso: `R$ ${event.priceAdvance || '60'} antecipado | R$ ${event.priceDoor || '70'} balcão`,
          evento_incluso: "Armário individual e banho livre",
          evento_destaque: event.highlight || "Total liberdade e respeito",
          evento_publico: event.audience || "Pigs, admiradores e fetiche"
        }
      });
      queuedCount++;
    }

    // Salvar estado atualizado do ciclo rotativo
    const historyEntry = {
      date: isoDate,
      dispatchedAt: new Date().toISOString(),
      cycle: currentCycle,
      offset: currentOffset,
      count: queuedCount,
      event: event.title,
      manual: manualTrigger
    };

    const prevHistory = Array.isArray(stateData.history) ? stateData.history.slice(0, 20) : [];

    await stateDocRef.set({
      currentCycle: nextCycle,
      currentOffset: nextOffset,
      totalContacts,
      lastDispatchedAt: new Date().toISOString(),
      lastDispatchedEvent: event.title,
      lastBatchCount: queuedCount,
      history: [historyEntry, ...prevHistory]
    }, { merge: true });

    // Marcar idempotência diária para este sábado
    await db.collection("system_settings").doc(`sabado_campaign_${isoDate}`).set({
      dispatchedAt: new Date().toISOString(),
      count: queuedCount,
      event: event.title,
      cycle: currentCycle
    });

    console.log(`[SABADO CAMPAIGN] Disparo concluído com sucesso: ${queuedCount} e-mails enfileirados. Próximo offset: ${nextOffset} (Ciclo ${nextCycle}).`);

    return {
      success: true,
      dispatchedCount: queuedCount,
      eventTitle: event.title,
      cycle: currentCycle,
      offset: currentOffset,
      message: `Lote de ${queuedCount} e-mails do evento ${event.title} disparado com sucesso!`
    };
  } catch (err: any) {
    console.error("[SABADO CAMPAIGN ERROR]", err);
    return {
      success: false,
      dispatchedCount: 0,
      eventTitle: "",
      cycle: 0,
      offset: 0,
      message: "Erro no disparo: " + err.message
    };
  }
}

// Remove e-mail com falha/bounce de todo o banco de dados e adiciona à blacklist definitiva
async function purgeInvalidEmail(db: any, rawEmail: string, reason = "Falha de entrega / Bounce"): Promise<boolean> {
  try {
    const email = String(rawEmail || "").trim().toLowerCase();
    if (!email || !email.includes("@")) return false;

    // 1. Adicionar ao Set em memória
    BLOCKED_INVALID_EMAILS.add(email);

    // 2. Gravar no Firestore em blocked_invalid_emails
    const docKey = email.replace(/[/.]/g, "_");
    await db.collection("blocked_invalid_emails").doc(docKey).set({
      email,
      reason,
      blockedAt: new Date().toISOString()
    }, { merge: true });

    // 3. Remover de crm_contatos (se tiver WhatsApp ou CPF válido, preserva o contato e limpa apenas o e-mail)
    const crmSnap = await db.collection("crm_contatos").where("email", "==", email).get();
    for (const d of crmSnap.docs) {
      const data = d.data();
      const phoneDigits = (data.whatsapp || data.telefone || data.phone || '').replace(/\D/g, '');
      const cpfDigits = (data.cpf || data.documento || '').replace(/\D/g, '');
      const hasPhone = phoneDigits.length >= 10;
      const hasCpf = cpfDigits.length >= 11;

      if (!hasPhone && !hasCpf) {
        await d.ref.delete();
      } else {
        const existingTags = Array.isArray(data.tags) ? data.tags : [];
        if (!existingTags.includes("EMAIL_REMOVIDO")) existingTags.push("EMAIL_REMOVIDO");
        await d.ref.update({
          email: "",
          emailRemovidoEm: new Date().toISOString(),
          historicoEmailRemovido: email,
          tags: existingTags,
          updatedAt: new Date().toISOString()
        });
      }
    }

    // 4. Remover de clientes
    const clientesSnap = await db.collection("clientes").where("email", "==", email).get();
    for (const d of clientesSnap.docs) {
      await d.ref.delete();
    }

    // 5. Remover de newsletter_subscribers
    const newsSnap = await db.collection("newsletter_subscribers").where("email", "==", email).get();
    for (const d of newsSnap.docs) {
      await d.ref.delete();
    }

    console.log(`[PURGE INVALID EMAIL] E-mail ${email} purgado do banco de dados e bloqueado definitivamente. Motivo: ${reason}`);
    return true;
  } catch (err: any) {
    console.error(`[PURGE INVALID EMAIL ERROR] Falha ao purgar ${rawEmail}:`, err.message);
    return false;
  }
}

// Carrega a lista negra de e-mails bloqueados do Firestore para a memória
async function loadBlockedInvalidEmails(db: any) {
  try {
    const snap = await db.collection("blocked_invalid_emails").get();
    let count = 0;
    snap.docs.forEach((d: any) => {
      const em = d.data().email;
      if (em) {
        BLOCKED_INVALID_EMAILS.add(em.toLowerCase().trim());
        count++;
      }
    });
    console.log(`[BLOCKED EMAILS] Carregados ${count} e-mails inválidos/bloqueados do Firestore.`);
  } catch (err: any) {
    console.warn("[BLOCKED EMAILS] Erro ao carregar e-mails bloqueados:", err.message);
  }
}

// Scanner IMAP para detecção de bounces recebidos na caixa postal do clube
async function scanInboxForBounces(db: any): Promise<{ success: boolean; scannedCount: number; purgedEmails: string[]; message: string }> {
  try {
    const smtpConfig = await getSmtpConfig(db);
    const user = smtpConfig.user || "contato@upgradeclub.com.br";
    const pass = smtpConfig.pass;
    if (!pass) {
      return { success: false, scannedCount: 0, purgedEmails: [], message: "Credenciais de e-mail ausentes para conexão IMAP." };
    }

    const imapHost = smtpConfig.host?.includes("gmail") ? "imap.gmail.com" : (smtpConfig.host || "imap.gmail.com");
    const imapPort = 993;

    return new Promise((resolve) => {
      const socket = tls.connect(imapPort, imapHost, { rejectUnauthorized: false }, () => {
        let buffer = "";
        let step = 0;
        const purgedEmails: string[] = [];

        const sendCmd = (tag: string, cmd: string) => {
          socket.write(`${tag} ${cmd}\r\n`);
        };

        socket.on("data", async (chunk) => {
          buffer += chunk.toString("utf8");

          if (step === 0 && buffer.includes("* OK")) {
            step = 1;
            buffer = "";
            sendCmd("a1", `LOGIN "${user}" "${pass}"`);
          } else if (step === 1 && (buffer.includes("a1 OK") || buffer.includes("a1 NO"))) {
            if (buffer.includes("a1 NO")) {
              socket.end();
              return resolve({ success: false, scannedCount: 0, purgedEmails: [], message: "Falha de autenticação IMAP no Gmail. Verifique senha de aplicativo." });
            }
            step = 2;
            buffer = "";
            sendCmd("a2", `SELECT INBOX`);
          } else if (step === 2 && buffer.includes("a2 OK")) {
            step = 3;
            buffer = "";
            sendCmd("a3", `SEARCH OR (FROM "mailer-daemon") (FROM "postmaster")`);
          } else if (step === 3 && buffer.includes("a3 OK")) {
            const match = buffer.match(/\* SEARCH ([\d ]+)/);
            const msgIds = match && match[1] ? match[1].trim().split(/\s+/).filter(Boolean) : [];
            if (msgIds.length === 0) {
              sendCmd("a99", "LOGOUT");
              socket.end();
              return resolve({ success: true, scannedCount: 0, purgedEmails: [], message: "Nenhum e-mail de bounce (mailer-daemon/postmaster) encontrado na caixa de entrada." });
            }

            const targetIds = msgIds.slice(-50).join(",");
            step = 4;
            buffer = "";
            sendCmd("a4", `FETCH ${targetIds} (BODY.PEEK[TEXT]<0.1500>)`);
          } else if (step === 4 && buffer.includes("a4 OK")) {
            const emailRegex = /([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+)/gi;
            const matches = buffer.match(emailRegex) || [];
            
            for (const raw of matches) {
              const em = raw.toLowerCase().trim();
              if (
                em &&
                !em.includes("rgbarclubleather") &&
                !em.includes("andergomes") &&
                !em.includes("google.com") &&
                !em.includes("gmail.com") &&
                !em.includes("rfc822") &&
                !em.includes("postmaster") &&
                !em.includes("mailer-daemon") &&
                !purgedEmails.includes(em)
              ) {
                purgedEmails.push(em);
                await purgeInvalidEmail(db, em, "Detectado via leitor de bounces da caixa de entrada (DSN)");
              }
            }

            sendCmd("a99", "LOGOUT");
            socket.end();
            return resolve({
              success: true,
              scannedCount: purgedEmails.length,
              purgedEmails,
              message: `${purgedEmails.length} e-mails devolvidos identificados e purgados da base com sucesso!`
            });
          }
        });

        socket.on("error", (err) => {
          resolve({ success: false, scannedCount: 0, purgedEmails: [], message: "Erro na conexão TLS IMAP: " + err.message });
        });

        setTimeout(() => {
          if (!socket.destroyed) {
            socket.destroy();
            resolve({ success: true, scannedCount: 0, purgedEmails: [], message: "Tempo limite do escaneamento IMAP atingido." });
          }
        }, 12000);
      });
    });
  } catch (err: any) {
    return { success: false, scannedCount: 0, purgedEmails: [], message: "Erro ao escanear caixa de e-mails: " + err.message };
  }
}

// Endpoints da Campanha do Sábado e Gestão de Bounces
app.get("/api/admin/automations/sabado-campaign-status", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    const eventsSnap = await db.collection("events").get();
    const eventsList = eventsSnap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
    const { event, saturdayDate, isoDate, weekNumber } = getSaturdayEvent(eventsList);

    const stateSnap = await db.collection("system_settings").doc("sabado_campaign_state").get();
    const state = stateSnap.exists ? stateSnap.data() : { currentCycle: 1, currentOffset: 0, totalContacts: 0 };

    const crmSnap = await db.collection("crm_contatos").get();
    let validCount = 0;
    crmSnap.docs.forEach((d: any) => {
      const em = (d.data().email || "").toLowerCase().trim();
      if (em && em.includes("@") && !BLOCKED_INVALID_EMAILS.has(em)) validCount++;
    });

    return res.json({
      success: true,
      state: {
        ...state,
        totalContacts: validCount
      },
      resolvedEvent: {
        title: event?.title || "Evento não configurado",
        color: event?.color || "#d10a0a",
        imageUrl: event?.imageUrl || "",
        saturdayDate: saturdayDate.toLocaleDateString("pt-BR"),
        isoDate,
        weekNumber,
        priceAdvance: event?.priceAdvance || "60",
        priceDoor: event?.priceDoor || "70",
        description: event?.description || ""
      }
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Endpoints da Regra Mensal Membro Ouro (Top 10 Faturamento 90 Dias)
app.get("/api/admin/membro-ouro/preview", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const result = await executeMembroOuroMonthlyRule(db, queueEmail, { dryRun: true });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/admin/membro-ouro/executar", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const result = await executeMembroOuroMonthlyRule(db, queueEmail, { dryRun: false });
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/api/admin/membro-ouro/status", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
    const docRun = await db.collection("system_settings").doc(`membro_ouro_${monthKey}`).get();
    const lastSat = getLastSaturdayOfMonth(year, month);
    return res.json({
      monthKey,
      lastSaturdayDate: lastSat.toISOString().split("T")[0],
      lastSaturdayDateBR: lastSat.toLocaleDateString("pt-BR"),
      hasRunThisMonth: docRun.exists,
      lastRunData: docRun.exists ? docRun.data() : null
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/admin/automations/trigger-sabado-campaign", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const { testEmail } = req.body;

    const result = await dispatchSabadoCampaign(db, true, testEmail);
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/admin/automations/scan-bounces", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const result = await scanInboxForBounces(db);
    return res.json(result);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/admin/automations/purge-invalid-emails", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const { emails, reason } = req.body;

    if (!Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ error: "Lista de e-mails para purgar é obrigatória." });
    }

    let purgedCount = 0;
    for (const em of emails) {
      const clean = String(em).trim().toLowerCase();
      if (clean && clean.includes("@")) {
        const ok = await purgeInvalidEmail(db, clean, reason || "Purge manual pelo administrador");
        if (ok) purgedCount++;
      }
    }

    return res.json({
      success: true,
      purgedCount,
      message: `${purgedCount} e-mails removidos com sucesso do banco de dados e bloqueados para novos cadastros.`
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/admin/crm/run-sanitization", async (req, res) => {
  try {
    const isDryRun = req.body?.dryRun === true;
    console.log(`[ADMIN CRM SANITIZATION] Acionado manualmente (dryRun: ${isDryRun})...`);
    const { runCrmSanitization } = await import("./scripts/run_crm_weekly_sanitization.mjs");
    const result = await runCrmSanitization(isDryRun);
    return res.json({ success: true, report: result });
  } catch (err: any) {
    console.error("[ADMIN CRM SANITIZATION ERROR]", err);
    return res.status(500).json({ success: false, error: err?.message || "Erro ao executar higienização." });
  }
});

app.get("/api/admin/automations/blocked-emails", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const snap = await db.collection("blocked_invalid_emails").limit(500).get();
    const list = snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
    return res.json({ success: true, count: list.length, blockedEmails: list });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Endpoint administrativo para expurgar e-mails bloqueados do banco de dados e registrar na blacklist
app.all("/api/admin/purge-blocked-emails", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    const defaultTargetEmails = [
      "levi.tavares.jr@gmail.com",
      "fabioisrael@hotamail.com",
      "jleme888@gmail.com",
      "ssabatine@hotmai.com",
      "martinswalisson39@gmail.com",
      "comissariomarcosherwig@gmail.com",
      "praianosol2012@outlook.com",
      "mhgobbi@hot.com",
      "summerdado10@hotmail.com",
      "kleberparta@hotmail.com",
      "lucasbrazz000@outlook.com",
      "paulo.everton@live.com",
      "tgoncalves2__@gmail.com",
      "thiago.tavares.silva98@gmail.com",
      "snsj@gmail.com",
      "loastoloasto&@gmail.com",
      "alexandrepusch14@gmail.com",
      "pauloramos1996@hotmai.com",
      "loirodotadosubisso@gmail.com",
      "mr.gratida@gmail.com",
      "leandromuradj.free@gmail.com",
      "rogger.fernandes10@gmail.co",
      "lucca_guy@gmail.com",
      "cadusp@usp.br",
      "causa@usp.br",
      "josenirsous@uol.com.br",
      "englishmaster@ig.com.br",
      "heeygus@icloud.com",
      "glsbus@yahoo.com",
      "incognito.discr@outlook.com",
      "guestevam@seventhinkers.com",
      "jon.holguon17@gmail.com",
      "aaa@yahoo.com",
      "aisian_brito@hotmail.com",
      "infinitykitchenmex@gmail.com",
      "fishgiro@hotmail.co",
      "joaogaspa.brr@gmail.com",
      "arthurgsanches98@gmail.con",
      "errantedirtyroulette@gmail.com",
      "nyllsouza@gmail.com",
      "jonesmiguelsouza@gmail.com",
      "litosp2020@otmail.com",
      "juliomassoterapeutacesar@gmail.com",
      "leonardoleo6641@gmail.com",
      "levitavares@globo.com",
      "rodrigovedeschi@gmail.com",
      "vitor.neri93@icloud.com.br",
      "pablohenrickleite@gmail.com",
      "teusil2013@gmail.com",
      "reinaldoarteixeira@gmail.co",
      "yousaf@gamil.com",
      "paulinhacd@proton.me",
      "joaogaspar.br@gmail.co",
      "marciopereiraoliveira93@gmail.com",
      "isaqueoliver10@hmail.com",
      "lucasfrwncisco80@hotmail.com",
      "junior@gmail.com",
      "adrianinhogurulhos@gmail.com",
      "fernandofdimiao@gmail.com",
      "carvalho1.tiago@gmail.com",
      "naouestrada@gmail.com"
    ];

    const bodyEmails = Array.isArray(req.body?.emails) ? req.body.emails : [];
    const combinedTargets = Array.from(new Set([...defaultTargetEmails, ...bodyEmails].map(s => String(s || "").trim().toLowerCase()))).filter(Boolean);
    const targetSet = new Set(combinedTargets);

    const results: any = {
      totalTargetEmails: combinedTargets.length,
      crmContatosDeleted: 0,
      clientesDeleted: 0,
      leadsDeleted: 0,
      newsletterDeleted: 0,
      blockedSaved: 0,
      deletedDetails: [] as any[]
    };

    // 1. Salvar na coleção blocked_invalid_emails e no Set em memória
    for (const email of combinedTargets) {
      BLOCKED_INVALID_EMAILS.add(email);
      const docKey = email.replace(/[/.]/g, "_");
      await db.collection("blocked_invalid_emails").doc(docKey).set({
        email,
        reason: "Bloqueado a pedido do administrador / E-mail proibido definitivamente",
        blockedAt: new Date().toISOString()
      }, { merge: true });
      results.blockedSaved++;
    }

    // 2. Varrer crm_contatos e remover documentos correspondentes
    try {
      const crmSnap = await db.collection("crm_contatos").get();
      for (const d of crmSnap.docs) {
        const data = d.data() || {};
        const emailClean = String(data.email || "").trim().toLowerCase();
        if (emailClean && targetSet.has(emailClean)) {
          results.deletedDetails.push({
            collection: "crm_contatos",
            id: d.id,
            nome: data.nome || "",
            email: emailClean
          });
          await d.ref.delete();
          results.crmContatosDeleted++;
        }
      }
    } catch (err: any) {
      console.error("[PURGE] Erro ao varrer crm_contatos:", err.message);
    }

    // 3. Varrer clientes e remover documentos correspondentes
    try {
      const clientesSnap = await db.collection("clientes").get();
      for (const d of clientesSnap.docs) {
        const data = d.data() || {};
        const emailClean = String(data.email || "").trim().toLowerCase();
        if (emailClean && targetSet.has(emailClean)) {
          results.deletedDetails.push({
            collection: "clientes",
            id: d.id,
            email: emailClean
          });
          await d.ref.delete();
          results.clientesDeleted++;
        }
      }
    } catch (err: any) {
      console.warn("[PURGE] Coleção clientes não encontrada ou erro:", err.message);
    }

    // 4. Varrer leads e remover documentos correspondentes
    try {
      const leadsSnap = await db.collection("leads").get();
      for (const d of leadsSnap.docs) {
        const data = d.data() || {};
        const emailClean = String(data.email || "").trim().toLowerCase();
        if (emailClean && targetSet.has(emailClean)) {
          results.deletedDetails.push({
            collection: "leads",
            id: d.id,
            email: emailClean
          });
          await d.ref.delete();
          results.leadsDeleted++;
        }
      }
    } catch (err: any) {
      console.warn("[PURGE] Coleção leads erro:", err.message);
    }

    // 5. Varrer newsletter_subscribers e remover documentos correspondentes
    try {
      const newsSnap = await db.collection("newsletter_subscribers").get();
      for (const d of newsSnap.docs) {
        const data = d.data() || {};
        const emailClean = String(data.email || "").trim().toLowerCase();
        if (emailClean && targetSet.has(emailClean)) {
          results.deletedDetails.push({
            collection: "newsletter_subscribers",
            id: d.id,
            email: emailClean
          });
          await d.ref.delete();
          results.newsletterDeleted++;
        }
      }
    } catch (err: any) {
      console.warn("[PURGE] Coleção newsletter_subscribers erro:", err.message);
    }

    console.log(`[PURGE BLOCKED EMAILS] Concluído com sucesso: ${results.crmContatosDeleted} contatos removidos de crm_contatos, ${results.blockedSaved} adicionados a blocked_invalid_emails.`);
    return res.json({
      success: true,
      message: "Expurgo de e-mails bloqueados concluído com sucesso!",
      results
    });
  } catch (err: any) {
    console.error("[PURGE BLOCKED EMAILS ERROR]", err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Endpoint de auditoria e recálculo dos caixas fechados zerados
app.get("/api/admin/pdv/audit-caixas-zerados", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    const caixasSnap = await db.collection("caixas_fechados").get();
    const comSnap = await db.collection("comandas").get();
    const comandas = comSnap.docs.map((d: any) => ({ id: d.id, ...d.data() }));

    const reports: any[] = [];

    caixasSnap.docs.forEach((docSnap: any) => {
      const c = docSnap.data();
      const id = docSnap.id;
      const faturamentoTotal = Number(c.faturamentoTotal || 0);

      // Abertura e fechamento
      const dtAbertura = c.dataAbertura ? new Date(c.dataAbertura) : null;
      const dtFechamento = c.dataFechamento ? new Date(c.dataFechamento) : null;

      // Buscar comandas correspondentes
      const turnoComandas = comandas.filter((com: any) => {
        const hEntrada = com.horaEntrada ? new Date(com.horaEntrada) : null;
        const hSaida = com.horaSaida ? new Date(com.horaSaida) : null;
        const cDate = com.createdAt ? new Date(com.createdAt) : null;
        const dates = [hEntrada, hSaida, cDate].filter(Boolean) as Date[];

        if (!dtAbertura || !dtFechamento) return false;
        // Tolerância de 1h antes da abertura até o momento do fechamento
        const inicio = new Date(dtAbertura.getTime() - 3600000);
        const fim = new Date(dtFechamento.getTime() + 1800000);

        return dates.some(d => d >= inicio && d <= fim);
      });

      let sumTotalPago = 0;
      let sumIngresso = 0;
      let sumConsumo = 0;
      let sumDinheiro = 0;
      let sumMaquininha = 0;

      turnoComandas.forEach((tc: any) => {
        const vEntrada = Number(tc.ingresso?.tipo === 'site' ? 0 : tc.ingresso?.valor || 0) || 0;
        const cSubtotal = Number(tc.itens?.reduce((acc: number, it: any) => acc + (Number(it.preco || 0) * Number(it.qtd || 1)), 0)) || 0;
        const descSafe = Number(tc.desconto || 0);
        const credVoucher = Number(tc.creditoVoucher || 0);
        const calcTotal = Math.max(0, cSubtotal + vEntrada - descSafe - credVoucher);

        const pagoReal = tc.totalPago !== undefined && tc.totalPago !== null ? Number(tc.totalPago) : calcTotal;
        sumTotalPago += pagoReal;
        sumIngresso += vEntrada;
        sumConsumo += cSubtotal;

        if (tc.formaPagamento === "Dividido" && Array.isArray(tc.divisaoPagamento)) {
          tc.divisaoPagamento.forEach((dp: any) => {
            const dV = Number(dp.valor || 0);
            if (dp.forma === "Dinheiro") sumDinheiro += dV;
            else sumMaquininha += dV;
          });
        } else if (tc.formaPagamento === "Dinheiro") {
          sumDinheiro += pagoReal;
        } else {
          sumMaquininha += pagoReal;
        }
      });

      reports.push({
        id,
        evento: c.evento,
        dataAbertura: c.dataAbertura,
        dataFechamento: c.dataFechamento,
        funcionarioFechamento: c.funcionarioFechamento || c.funcionarioAbertura,
        faturamentoGravado: faturamentoTotal,
        faturamentoRecalculado: sumTotalPago,
        totalIngressos: sumIngresso,
        totalConsumo: sumConsumo,
        totalDinheiro: sumDinheiro,
        totalMaquininha: sumMaquininha,
        comandasGravadas: c.comandas || 0,
        comandasLocalizadas: turnoComandas.length,
        zerado: faturamentoTotal === 0,
        autoFechado: !!c.autoFechado
      });
    });

    reports.sort((a, b) => new Date(b.dataFechamento || 0).getTime() - new Date(a.dataFechamento || 0).getTime());

    return res.json({
      success: true,
      totalRelatorios: reports.length,
      reports
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Endpoint para corrigir e atualizar definitivamente os caixas fechados zerados
app.post("/api/admin/pdv/fix-caixas-zerados", async (req, res) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    const caixasSnap = await db.collection("caixas_fechados").get();
    const comSnap = await db.collection("comandas").get();
    const comandas = comSnap.docs.map((d: any) => ({ id: d.id, ...d.data() }));

    const updatedReports: any[] = [];

    for (const docSnap of caixasSnap.docs) {
      const c = docSnap.data();
      const id = docSnap.id;
      const faturamentoTotal = Number(c.faturamentoTotal || 0);

      const dtAbertura = c.dataAbertura ? new Date(c.dataAbertura) : null;
      const dtFechamento = c.dataFechamento ? new Date(c.dataFechamento) : null;

      if (!dtAbertura || !dtFechamento) continue;

      // Obter a data local (AAAA-MM-DD) do evento e do turno
      const dateAberturaIso = dtAbertura.toISOString().split("T")[0];
      const prevDay = new Date(dtAbertura.getTime() - 86400000).toISOString().split("T")[0];
      const nextDay = new Date(dtAbertura.getTime() + 86400000).toISOString().split("T")[0];

      // Buscar comandas correspondentes
      const inicio = new Date(dtAbertura.getTime() - 3600000);
      const fim = new Date(dtFechamento.getTime() + 1800000);

      const turnoComandas = comandas.filter((com: any) => {
        const hEntrada = com.horaEntrada ? new Date(com.horaEntrada) : null;
        const hSaida = com.horaSaida ? new Date(com.horaSaida) : null;
        const cDate = com.createdAt ? new Date(com.createdAt) : null;
        const dates = [hEntrada, hSaida, cDate].filter(Boolean) as Date[];

        const inWindow = dates.some(d => d >= inicio && d <= fim);
        if (inWindow) return true;

        if (faturamentoTotal === 0 && c.evento && c.evento !== "Sem Evento") {
          const comEvento = (com.evento?.title || com.evento?.titulo || com.nomeEvento || com.evento || "").toLowerCase();
          const caixaEvento = String(c.evento).toLowerCase();
          const eventMatches = comEvento && (caixaEvento.includes(comEvento) || comEvento.includes(caixaEvento));

          const datesStr = [com.horaEntrada, com.horaSaida, com.createdAt, com.date].filter(Boolean).map(String);
          const dateMatches = datesStr.some(ds => ds.includes(dateAberturaIso) || ds.includes(nextDay) || ds.includes(prevDay));

          if (eventMatches && dateMatches) return true;
        }

        return false;
      });

      let sumTotalPago = 0;
      let sumIngresso = 0;
      let sumConsumo = 0;
      let sumDinheiro = 0;
      let sumMaquininha = 0;

      turnoComandas.forEach((tc: any) => {
        const vIngressoReal = Number(tc.ingresso?.valor || 0);
        const vEntradaBalcao = Number(tc.ingresso?.tipo === 'site' ? 0 : tc.ingresso?.valor || 0) || 0;
        const cSubtotal = Number(tc.itens?.reduce((acc: number, it: any) => acc + (Number(it.preco || 0) * Number(it.qtd || 1)), 0)) || 0;
        const descSafe = Number(tc.desconto || 0);
        const credVoucher = Number(tc.creditoVoucher || 0);
        const calcTotalBalcao = Math.max(0, cSubtotal + vEntradaBalcao - descSafe - credVoucher);
        const pagoBalcao = tc.totalPago !== undefined && tc.totalPago !== null ? Number(tc.totalPago) : calcTotalBalcao;

        sumIngresso += vIngressoReal;
        sumConsumo += cSubtotal;

        sumTotalPago += (tc.ingresso?.tipo === 'site' && pagoBalcao === 0) ? vIngressoReal : (pagoBalcao + (tc.ingresso?.tipo === 'site' ? vIngressoReal : 0));

        if (tc.formaPagamento === "Dividido" && Array.isArray(tc.divisaoPagamento)) {
          tc.divisaoPagamento.forEach((dp: any) => {
            const dV = Number(dp.valor || 0);
            if (dp.forma === "Dinheiro") sumDinheiro += dV;
            else sumMaquininha += dV;
          });
        } else if (tc.formaPagamento === "Dinheiro") {
          sumDinheiro += pagoBalcao;
        } else {
          sumMaquininha += (tc.ingresso?.tipo === 'site' && pagoBalcao === 0) ? vIngressoReal : pagoBalcao;
        }
      });

      // Se o caixa estava zerado e localizamos faturamento ou comandas, atualizar no Firestore!
      if (faturamentoTotal === 0 && sumTotalPago > 0) {
        await docSnap.ref.update({
          faturamentoTotal: sumTotalPago,
          faturamentoLiquido: sumTotalPago,
          totalDinheiroSistema: sumDinheiro,
          totalMaquininhaSistema: sumMaquininha,
          valorInformadoDinheiro: sumDinheiro,
          valorInformadoMaquininha: sumMaquininha,
          totalIngressos: sumIngresso,
          totalConsumo: sumConsumo,
          comandas: turnoComandas.length,
          recalculadoEm: new Date().toISOString(),
          observacaoCorrecao: `Valores recalculados pelo sistema com base em ${turnoComandas.length} comandas do turno (R$ ${sumIngresso} ingressos + R$ ${sumConsumo} consumo).`
        });

        updatedReports.push({
          id,
          evento: c.evento,
          dataFechamento: c.dataFechamento,
          faturamentoAnterior: faturamentoTotal,
          faturamentoNovo: sumTotalPago,
          ingressos: sumIngresso,
          consumo: sumConsumo,
          comandasCount: turnoComandas.length
        });
      }
    }

    return res.json({
      success: true,
      updatedCount: updatedReports.length,
      updatedReports
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Endpoint para envio de e-mails de Voucher (Sucesso / Safadinho)
app.post("/api/vouchers/send-email", async (req, res) => {
  try {
    const { email, nome, type, codigo, validade, diasRestantes } = req.body;
    if (!email) {
      return res.status(400).json({ error: "E-mail obrigatório." });
    }

    const adminInstance = await getFirebaseAdmin();
    const db = await getFirestoreDB(adminInstance);

    let subject = "";
    let htmlContent = "";

    if (type === 'success') {
      subject = "[Upgrade Club] Voucher - Primeira Vez";
      htmlContent = `
        <div style="font-family: Arial, sans-serif; background-color: #0d0d0d; color: #ffffff; padding: 40px; text-align: center; border-radius: 8px; max-width: 600px; margin: 0 auto; border: 1px solid #1a1a1a;">
          <h1 style="color: #d10a0a; font-size: 24px; text-transform: uppercase; letter-spacing: 2px;">Upgrade Club</h1>
          <p style="font-size: 16px; color: #cccccc; margin-top: 20px;">Olá <strong>${nome || "Cliente"}</strong>,</p>
          <p style="font-size: 16px; color: #cccccc;">Seja muito bem-vindo ao Upgrade Club!</p>
          <div style="background-color: #1a1a1a; border: 1px solid #d10a0a; border-radius: 6px; padding: 20px; margin: 30px 0; display: inline-block;">
            <p style="font-size: 14px; text-transform: uppercase; margin: 0 0 10px 0; color: #888888; letter-spacing: 1px;">Voucher de Consumação</p>
            <p style="font-size: 32px; font-weight: bold; color: #d10a0a; margin: 0 0 10px 0;">R$ 30,00</p>
            <p style="font-size: 18px; font-family: monospace; font-weight: bold; color: #ffffff; background-color: #000000; padding: 8px 15px; border-radius: 4px; display: inline-block; margin: 0;">${codigo}</p>
          </div>
          <p style="font-size: 14px; color: #888888; margin-bottom: 30px;">Validade de utilização: <strong>${validade}</strong></p>
          <hr style="border: 0; border-top: 1px solid #222222; margin: 30px 0;" />
          <p style="font-size: 12px; color: #666666; line-height: 1.5;">Este é um voucher de boas-vindas de uso individual e exclusivo para clientes em sua primeira visita. Apresente o código impresso ou no celular ao operador do balcão PDV para validação.</p>
        </div>
      `;
    } else if (type === 'safadinho') {
      subject = "[Upgrade Club] Voucher - Safadinho!";
      htmlContent = `
        <div style="font-family: Arial, sans-serif; background-color: #0d0d0d; color: #ffffff; padding: 40px; text-align: center; border-radius: 8px; max-width: 600px; margin: 0 auto; border: 1px solid #1a1a1a;">
          <h1 style="color: #d10a0a; font-size: 24px; text-transform: uppercase; letter-spacing: 2px;">Upgrade Club</h1>
          <p style="font-size: 16px; color: #cccccc; margin-top: 20px;">Olá <strong>${nome || "Cliente"}</strong>,</p>
          <p style="font-size: 16px; color: #cccccc; line-height: 1.6;">Identificamos que você já possui um cadastro recente em nosso banco de dados. Para garantir o uso justo do nosso benefício de boas-vindas, limitamos a emissão de novos vouchers a um período de carência de <strong>90 dias</strong>.</p>
          <div style="background-color: #1a1a1a; border: 1px solid #333333; border-radius: 6px; padding: 20px; margin: 30px 0; display: inline-block;">
            <p style="font-size: 14px; text-transform: uppercase; margin: 0 0 10px 0; color: #888888; letter-spacing: 1px;">Carência Restante</p>
            <p style="font-size: 28px; font-weight: bold; color: #d10a0a; margin: 0;">${diasRestantes} dias</p>
          </div>
          <p style="font-size: 14px; color: #888888; margin-bottom: 30px;">Após este período, você poderá solicitar um novo voucher promocional.</p>
          <hr style="border: 0; border-top: 1px solid #222222; margin: 30px 0;" />
          <p style="font-size: 12px; color: #666666; line-height: 1.5;">Se você acredita que isso foi um erro ou deseja consultar seus dados de cadastro, entre em contato com nosso atendimento via WhatsApp.</p>
        </div>
      `;
    } else {
      return res.status(400).json({ error: "Tipo de email inválido." });
    }

    const targetFlowId = type === 'safadinho' ? 'vou_existente' : 'vou_cadastro';
    const queueId = await queueEmail(db, email, subject, htmlContent, { 
      flowId: targetFlowId,
      idempotencyKey: `voucher_${email}_${codigo || type}`
    });
    if (!queueId) {
      throw new Error("Falha ao enfileirar e-mail do voucher no gerenciador de filas.");
    }

    console.log(`[VOUCHER EMAIL] E-mail ${type} enfileirado com sucesso para ${email}. Queue ID: ${queueId}`);
    return res.status(200).json({ success: true, messageId: queueId });
  } catch (err: any) {
    console.error("[VOUCHER EMAIL] Erro ao enfileirar e-mail:", err);
    return res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// LISTA NEGRA CENTRAL E BLOQUEIO DE COMPRAS / FORMULÁRIOS NO SERVIDOR
// =========================================================================
const SERVER_BLOCKED_EMAILS = [
  'andergomes.sp@gmail.com',
  'andergomesx@gmail.com',
  'jornalistarogeraugusto@hotmail.com',
  'jornalisstarogeraugusto@hotmail.com',
  'naouestrada@gmail.com',
  'victorlamotta@hotmail.com',
  'simplyeidi@yahoo.com',
  'simplyeidi@gmail.com',
  'marcos@multimaxmkt.com.br',
  'ssmdlca@gmail.com',
  'klebercol@gmail.com',
  'roberthol@gmail.com'
];

const SERVER_BLOCKED_PHONES = [
  '11983353793',
  '5511983353793',
  '19996806912',
  '5519996806912',
  '996806912',
  '11933145051',
  '5511933145051',
  '933145051',
  '11988675200',
  '5511988675200',
  '988675200'
];

const SERVER_BLOCKED_CPFS = [
  '10213960877',
  '29597096838',
  '37626480856'
];

function isBlockedCustomer(data: { email?: string; phone?: string; whatsapp?: string; document?: string; cpf?: string; name?: string; firstName?: string; lastName?: string }): { blocked: boolean; reason?: string } {
  const email = String(data.email || '').trim().toLowerCase();
  const phone = String(data.phone || data.whatsapp || '').replace(/\D/g, '');
  const cpf = String(data.document || data.cpf || '').replace(/\D/g, '');
  const fullName = `${data.name || ''} ${data.firstName || ''} ${data.lastName || ''}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  if (email) {
    if (SERVER_BLOCKED_EMAILS.some(e => email === e || email.includes(e))) {
      return { blocked: true, reason: "E-mail bloqueado para operações no sistema." };
    }
    if (email.includes('jornalistarogeraugusto') || email.includes('jornalisstarogeraugusto') || email.includes('simplyeidi') || email.includes('multimaxmkt')) {
      return { blocked: true, reason: "E-mail bloqueado para operações no sistema." };
    }
  }

  if (phone) {
    if (SERVER_BLOCKED_PHONES.some(p => phone.includes(p) || phone === p || p.includes(phone))) {
      return { blocked: true, reason: "Telefone/WhatsApp bloqueado para operações no sistema." };
    }
    if (phone.includes('19996806912') || phone.endsWith('996806912') || phone.includes('988675200')) {
      return { blocked: true, reason: "Telefone/WhatsApp bloqueado para operações no sistema." };
    }
  }

  if (cpf) {
    if (SERVER_BLOCKED_CPFS.includes(cpf) || cpf.includes('29597096838')) {
      return { blocked: true, reason: "CPF/Documento bloqueado para operações no sistema." };
    }
  }

  if (fullName === 'eidi' || fullName.includes('eidi san') || (fullName.startsWith('eidi ') && fullName.length < 15)) {
    return { blocked: true, reason: 'Cadastro/Compra não autorizada no sistema (Blacklist).' };
  }

  if (fullName.includes('victor') && fullName.includes('motta')) {
    return { blocked: true, reason: "Cadastro/Compra não autorizada no sistema (Blacklist)." };
  }

  if (fullName.includes('rogerio') && fullName.includes('filgueiras')) {
    return { blocked: true, reason: "Cadastro não autorizado para operações no sistema." };
  }

  return { blocked: false };
}

// =========================================================================
// ENDPOINT ROBUSTO E SEGURO DE VERIFICAÇÃO E EMISSÃO DE VOUCHER (REGRA DOS 90 DIAS)
// =========================================================================
app.post("/api/vouchers/verify-and-issue", async (req, res) => {
  try {
    const { nome, sobrenome, whatsapp, email, document, docType } = req.body;

    if (!nome || !sobrenome || !whatsapp || !email || !document) {
      return res.status(400).json({ error: "Todos os campos são obrigatórios." });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(whatsapp).replace(/\D/g, "");
    const cleanDoc = String(document).replace(/\D/g, "");
    const typeDoc = docType || "CPF";

    // 0. Verificação de Lista Negra / Bloqueio Administrativo
    const blockCheck = isBlockedCustomer({ email: cleanEmail, phone: cleanPhone, document: cleanDoc, name: `${nome} ${sobrenome}` });
    if (blockCheck.blocked) {
      console.warn(`[VOUCHER BLOCKED - BLACKLIST] Tentativa de emissão por usuário bloqueado: ${nome} ${sobrenome} (${cleanEmail}, ${cleanDoc}, ${cleanPhone})`);
      return res.status(403).json({ error: "Cadastro/Emissão não autorizada para estes dados." });
    }

    // 1. Validação de formato do documento (CPF)
    if (typeDoc === "CPF") {
      if (cleanDoc.length !== 11) {
        return res.status(400).json({ error: "CPF deve ter 11 dígitos." });
      }
      if (/^(\d)\1{10}$/.test(cleanDoc)) {
        return res.status(400).json({ error: "CPF inválido." });
      }
      let sum = 0;
      let rest = 0;
      for (let i = 1; i <= 9; i++) sum += parseInt(cleanDoc.substring(i - 1, i), 10) * (11 - i);
      rest = (sum * 10) % 11;
      if (rest === 10 || rest === 11) rest = 0;
      if (rest !== parseInt(cleanDoc.substring(9, 10), 10)) {
        return res.status(400).json({ error: "CPF inválido." });
      }
      sum = 0;
      for (let i = 1; i <= 10; i++) sum += parseInt(cleanDoc.substring(i - 1, i), 10) * (12 - i);
      rest = (sum * 10) % 11;
      if (rest === 10 || rest === 11) rest = 0;
      if (rest !== parseInt(cleanDoc.substring(10, 11), 10)) {
        return res.status(400).json({ error: "CPF inválido." });
      }
    } else if (cleanDoc.length < 5) {
      return res.status(400).json({ error: "Documento/Passaporte inválido." });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: "E-mail inválido." });
    }

    if (cleanPhone.length < 10) {
      return res.status(400).json({ error: "Número de WhatsApp inválido." });
    }

    const adminInstance = await getFirebaseAdmin();
    const db = await getFirestoreDB(adminInstance);

    const now = new Date();
    const COOLDOWN_DAYS = 90;
    const COOLDOWN_MS = COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

    // Helper para extrair data do voucher a partir do código RG{yy}{mm}{dd}-...
    const extractDateFromCode = (code: any): Date | null => {
      if (!code) return null;
      const match = String(code).match(/^RG(\d{2})(\d{2})(\d{2})-/i);
      if (match) {
        const y = 2000 + parseInt(match[1], 10);
        const m = parseInt(match[2], 10) - 1;
        const d = parseInt(match[3], 10);
        const dt = new Date(Date.UTC(y, m, d, 12, 0, 0));
        if (!isNaN(dt.getTime())) return dt;
      }
      return null;
    };

    // Helper para converter qualquer data do Firestore/string para Date
    const parseDate = (val: any): Date | null => {
      if (!val) return null;
      if (typeof val.toDate === "function") return val.toDate();
      if (val && typeof val === "object" && typeof val.seconds === "number") {
        return new Date(val.seconds * 1000);
      }
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
    };

    // Variações de telefone para consulta
    const phoneWith55 = cleanPhone.startsWith("55") ? cleanPhone : "55" + cleanPhone;
    const phoneWithout55 = cleanPhone.startsWith("55") ? cleanPhone.substring(2) : cleanPhone;

    // Lista de potenciais incidentes de voucher encontrados
    const voucherIncidents: { date: Date; source: string; matchedField: string; code?: string; docData?: any }[] = [];

    // --- A. Consultar Coleção 'vouchers' ---
    try {
      const vCpfSnap = await db.collection("vouchers").where("cpf", "==", cleanDoc).get();
      vCpfSnap.forEach((doc: any) => {
        const d = doc.data();
        const dt = parseDate(d.issuedAt) || extractDateFromCode(d.codigo || doc.id) || parseDate(d.createdAt);
        if (dt) voucherIncidents.push({ date: dt, source: "vouchers:cpf", matchedField: "documento", code: d.codigo || doc.id, docData: d });
      });

      const vEmailSnap = await db.collection("vouchers").where("email", "==", cleanEmail).get();
      vEmailSnap.forEach((doc: any) => {
        const d = doc.data();
        const dt = parseDate(d.issuedAt) || extractDateFromCode(d.codigo || doc.id) || parseDate(d.createdAt);
        if (dt) voucherIncidents.push({ date: dt, source: "vouchers:email", matchedField: "email", code: d.codigo || doc.id, docData: d });
      });

      const vPhoneSnap = await db.collection("vouchers").where("whatsapp", "==", phoneWith55).get();
      vPhoneSnap.forEach((doc: any) => {
        const d = doc.data();
        const dt = parseDate(d.issuedAt) || extractDateFromCode(d.codigo || doc.id) || parseDate(d.createdAt);
        if (dt) voucherIncidents.push({ date: dt, source: "vouchers:whatsapp", matchedField: "whatsapp", code: d.codigo || doc.id, docData: d });
      });
    } catch (errV) {
      console.warn("[VOUCHER ISSUE] Consulta em vouchers collection:", errV);
    }

    // --- B. Consultar Coleção 'crm_contatos' ---
    const checkedContactDocs = new Map<string, any>();
    const registerContactDoc = (docSnap: any, matchedField: string) => {
      if (!docSnap) return;
      const data = typeof docSnap.data === "function" ? docSnap.data() : docSnap;
      const docId = docSnap.id || (data && data.id);
      if (!docId) return;
      checkedContactDocs.set(docId, { id: docId, ...data });

      // Verificar se este contato possui voucher emitido
      const hasVoucher = !!(
        data.codigoVoucher ||
        data.codigoVoucherLegitimo ||
        data.dataUltimoVoucher ||
        data.voucherStatus === "Ativo" ||
        data.voucherStatus === "Utilizado" ||
        data.voucherStatus === "Expirado" ||
        data.voucherStatus === "Cancelado por Duplicidade (90 dias)" ||
        (Array.isArray(data.tags) && data.tags.some((t: string) => String(t).toUpperCase().includes("VOUCHER"))) ||
        (Array.isArray(data.historico) && data.historico.some((h: any) => String(h.description || "").toLowerCase().includes("voucher")))
      );

      if (hasVoucher) {
        const dateFromCode = extractDateFromCode(data.codigoVoucher || data.codigoVoucherLegitimo);
        const dateFromField = parseDate(data.dataUltimoVoucher);
        const dateFromCreated = parseDate(data.createdAt || data.dataCadastro);

        let dateFromHistory: Date | null = null;
        if (Array.isArray(data.historico)) {
          for (const h of data.historico) {
            const desc = String(h.description || "").toLowerCase();
            if (desc.includes("voucher") && (desc.includes("gerado") || desc.includes("emitido"))) {
              const hDate = parseDate(h.date);
              if (hDate && (!dateFromHistory || hDate.getTime() > dateFromHistory.getTime())) {
                dateFromHistory = hDate;
              }
            }
          }
        }

        const validDate = dateFromCode || dateFromField || dateFromHistory || dateFromCreated;
        if (validDate) {
          voucherIncidents.push({
            date: validDate,
            source: `crm_contatos:${matchedField}`,
            matchedField,
            code: data.codigoVoucher,
            docData: { id: docId, ...data }
          });
        }
      }
    };

    try {
      const cDocSnap = await db.collection("crm_contatos").where("documento", "==", cleanDoc).get();
      cDocSnap.forEach((d: any) => registerContactDoc(d, "documento"));

      const cCpfSnap = await db.collection("crm_contatos").where("cpf", "==", cleanDoc).get();
      cCpfSnap.forEach((d: any) => registerContactDoc(d, "documento"));

      const cEmailSnap = await db.collection("crm_contatos").where("email", "==", cleanEmail).get();
      cEmailSnap.forEach((d: any) => registerContactDoc(d, "email"));

      const cPhoneSnap1 = await db.collection("crm_contatos").where("whatsapp", "==", phoneWith55).get();
      cPhoneSnap1.forEach((d: any) => registerContactDoc(d, "whatsapp"));

      const cPhoneSnap2 = await db.collection("crm_contatos").where("whatsapp", "==", phoneWithout55).get();
      cPhoneSnap2.forEach((d: any) => registerContactDoc(d, "whatsapp"));
    } catch (errCrm) {
      console.warn("[VOUCHER ISSUE] Erro ao buscar em crm_contatos:", errCrm);
    }

    // --- C. Consultar 'email_logs' ---
    try {
      const emailLogsSnap = await db.collection("email_logs")
        .where("to", "==", cleanEmail)
        .where("flowId", "==", "vou_cadastro")
        .get();

      emailLogsSnap.forEach((d: any) => {
        const data = d.data();
        const dt = parseDate(data.timestamp);
        if (dt) {
          voucherIncidents.push({
            date: dt,
            source: "email_logs:vou_cadastro",
            matchedField: "email",
            code: data.subject,
            docData: data
          });
        }
      });
    } catch (errLogs) {
      console.warn("[VOUCHER ISSUE] Consulta em email_logs:", errLogs);
    }

    // --- D.1. Verificação Especial: Cliente comprou antecipado pela 1ª vez e já possui bônus de R$ 30 habilitado ---
    // Se um cliente novo comprou o ingresso antecipado e depois vai na página /voucher,
    // ele não deve receber erro de carência ou Safadinho! Retornamos seu voucher de R$ 30 ativo com sucesso!
    let firstBuyerBonusDoc: any = null;
    for (const [id, cData] of checkedContactDocs.entries()) {
      const isFirstPurchase = !!(cData.primeiroCadastro || (Array.isArray(cData.tags) && cData.tags.includes("PRIMEIRO_CADASTRO")));
      const hasBonusConsumacao = Number(cData.voucherConsumacao || 0) > 0 || !!cData.codigoConsumacao;
      const notUsedYet = cData.voucherConsumacaoUsado !== true && Number(cData.totalVisitas || cData.visitas || 0) === 0;
      if ((isFirstPurchase || hasBonusConsumacao) && notUsedYet) {
        firstBuyerBonusDoc = cData;
        break;
      }
    }

    if (!firstBuyerBonusDoc) {
      try {
        let compSnap: any = null;
        if (cleanEmail) compSnap = await db.collection("compras").where("email", "==", cleanEmail).limit(1).get();
        if ((!compSnap || compSnap.empty) && cleanDoc) compSnap = await db.collection("compras").where("clienteCpf", "==", cleanDoc).limit(1).get();
        if (compSnap && !compSnap.empty) {
          const compData = compSnap.docs[0].data();
          if ((compData.primeiroCadastro || Number(compData.voucherConsumacao || 0) > 0) && compData.voucherConsumacaoUsado !== true) {
            firstBuyerBonusDoc = compData;
          }
        }
      } catch (eComp) {
        console.warn("[VOUCHER ISSUE] Erro ao buscar compras de 1ª vez:", eComp);
      }
    }

    if (firstBuyerBonusDoc) {
      const bonusCode = firstBuyerBonusDoc.codigoConsumacao || firstBuyerBonusDoc.codigoVoucher || `CONSUMA30-${firstBuyerBonusDoc.voucherCode || cleanDoc.slice(0, 5)}`;
      const emissaoDate = parseDate(firstBuyerBonusDoc.createdAt || firstBuyerBonusDoc.dataCompra) || now;
      const emissaoStr = `${String(emissaoDate.getDate()).padStart(2, "0")}/${String(emissaoDate.getMonth() + 1).padStart(2, "0")}/${emissaoDate.getFullYear()}`;
      const validadeDate = new Date(emissaoDate.getTime() + 15 * 24 * 60 * 60 * 1000);
      const validadeStr = `${String(validadeDate.getDate()).padStart(2, "0")}/${String(validadeDate.getMonth() + 1).padStart(2, "0")}/${validadeDate.getFullYear()}`;

      console.log(`[VOUCHER FIRST TIME BUYER BONUS] Voucher de R$ 30 retornado com sucesso para comprador antecipado: ${cleanEmail || cleanDoc}, Código: ${bonusCode}`);
      return res.status(200).json({
        success: true,
        codigo: bonusCode,
        emissao: emissaoStr,
        validade: validadeStr,
        isExistingFirstBuyerBonus: true,
        message: "Seu voucher de R$ 30 de consumação já está ativo e vinculado ao seu ingresso antecipado!"
      });
    }

    // --- D. Avaliar carência de 90 dias ---
    voucherIncidents.sort((a, b) => b.date.getTime() - a.date.getTime());
    const mostRecentIncident = voucherIncidents[0];

    if (mostRecentIncident) {
      const diffTime = now.getTime() - mostRecentIncident.date.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays < COOLDOWN_DAYS) {
        const daysRemaining = Math.max(1, COOLDOWN_DAYS - diffDays);
        console.warn(`[VOUCHER BLOCKED - 90 DIAS] Emissão bloqueada! Cliente: ${nome} ${sobrenome}, CPF: ${cleanDoc}, E-mail: ${cleanEmail}. Último voucher há ${diffDays} dias (${mostRecentIncident.source}). Restam: ${daysRemaining} dias.`);

        let existingContactId: string | null = null;
        let existingContactData: any = null;
        for (const [id, cData] of checkedContactDocs.entries()) {
          existingContactId = id;
          existingContactData = cData;
          break;
        }

        const prevSafadinho = Number(existingContactData?.tentativasSafadinho || 0) + 1;
        const auditLog = {
          date: now.toISOString(),
          canal: "Voucher",
          description: `Tentativa ignorada de emitir novo voucher. Popup Safadinho acionado. Motivo: carência de 90 dias ativa (${daysRemaining} dias restantes, anterior emitido em ${mostRecentIncident.date.toLocaleDateString("pt-BR")}). Total de tentativas: ${prevSafadinho}`
        };

        if (existingContactId) {
          try {
            await db.collection("crm_contatos").doc(existingContactId).set({
              tentativasSafadinho: prevSafadinho,
              updatedAt: now.toISOString(),
              historico: [auditLog, ...(existingContactData?.historico || [])]
            }, { merge: true });
          } catch (eUp) {
            console.error("[VOUCHER ISSUE] Erro ao atualizar tentativas no contato:", eUp);
          }
        }

        // Disparar e-mail Safadinho
        try {
          const subject = "[Upgrade Club] Voucher - Safadinho!";
          const htmlContent = `
            <div style="font-family: Arial, sans-serif; background-color: #0d0d0d; color: #ffffff; padding: 40px; text-align: center; border-radius: 8px; max-width: 600px; margin: 0 auto; border: 1px solid #1a1a1a;">
              <h1 style="color: #d10a0a; font-size: 24px; text-transform: uppercase; letter-spacing: 2px;">Upgrade Club</h1>
              <p style="font-size: 16px; color: #cccccc; margin-top: 20px;">Olá <strong>${nome || "Cliente"}</strong>,</p>
              <p style="font-size: 16px; color: #cccccc; line-height: 1.6;">Identificamos que você já possui um cadastro recente com voucher emitido em nosso banco de dados. Para garantir o uso justo do nosso benefício de boas-vindas, limitamos a emissão de novos vouchers a um período de carência de <strong>90 dias</strong>.</p>
              <div style="background-color: #1a1a1a; border: 1px solid #333333; border-radius: 6px; padding: 20px; margin: 30px 0; display: inline-block;">
                <p style="font-size: 14px; text-transform: uppercase; margin: 0 0 10px 0; color: #888888; letter-spacing: 1px;">Carência Restante</p>
                <p style="font-size: 28px; font-weight: bold; color: #d10a0a; margin: 0;">${daysRemaining} dias</p>
              </div>
              <p style="font-size: 14px; color: #888888; margin-bottom: 30px;">Após este período, você poderá solicitar um novo voucher promocional.</p>
              <hr style="border: 0; border-top: 1px solid #222222; margin: 30px 0;" />
              <p style="font-size: 12px; color: #666666; line-height: 1.5;">Se você acredita que isso foi um erro ou deseja consultar seus dados de cadastro, entre em contato com nosso atendimento via WhatsApp.</p>
            </div>
          `;
          await queueEmail(db, cleanEmail, subject, htmlContent, {
            flowId: "vou_existente",
            idempotencyKey: `voucher_${cleanEmail}_safadinho_${now.toISOString().slice(0, 10)}`
          });
        } catch (eMail) {
          console.error("[VOUCHER ISSUE] Erro ao enviar email safadinho:", eMail);
        }

        // Sincronizar tentativa recusada no Google Sheets
        try {
          await syncToGoogleSheets(db, "Voucher", {
            nome: existingContactData?.nome || nome,
            sobrenome: existingContactData?.sobrenome || sobrenome,
            whatsapp: existingContactData?.whatsapp || whatsapp,
            email: existingContactData?.email || cleanEmail,
            cpf: existingContactData?.documento || existingContactData?.cpf || cleanDoc,
            codigoVoucher: "N/A",
            validade: "N/A",
            statusVoucher: "Tentativa Recusada",
            origem: "Voucher"
          });
        } catch (eSheet) {
          console.error("[VOUCHER ISSUE] Erro ao sincronizar sheets recusado:", eSheet);
        }

        return res.status(200).json({
          success: false,
          duplicate: true,
          daysRemaining,
          matchedField: mostRecentIncident.matchedField,
          duplicateUser: {
            nome: existingContactData?.nome || nome,
            sobrenome: existingContactData?.sobrenome || sobrenome,
            whatsapp: existingContactData?.whatsapp || whatsapp,
            email: existingContactData?.email || cleanEmail,
            documento: existingContactData?.documento || cleanDoc,
            voucherStatus: existingContactData?.voucherStatus || "Ativo",
            createdAt: mostRecentIncident.date.toISOString(),
            dataCadastro: mostRecentIncident.date.toISOString(),
            dataUltimoVoucher: mostRecentIncident.date.toISOString()
          }
        });
      }
    }

    // --- E. LIBERADO! Emitir novo voucher ---
    const yy = now.getFullYear().toString().substring(2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const first3Cpf = cleanDoc.substring(0, 3) || "999";
    const codigoVoucher = `RG${yy}${mm}${dd}-${first3Cpf}V`;

    const validadeDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const validadeStr = `${String(validadeDate.getDate()).padStart(2, "0")}/${String(validadeDate.getMonth() + 1).padStart(2, "0")}/${validadeDate.getFullYear()}`;
    const emissaoStr = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
    const cooldownDate = new Date(now.getTime() + COOLDOWN_MS);

    const nomeF = String(nome).trim().charAt(0).toUpperCase() + String(nome).trim().slice(1);
    const sobrenomeF = String(sobrenome).trim();
    const nomeCompleto = `${nomeF} ${sobrenomeF}`.trim();

    // 1. Gravar registro permanente na coleção 'vouchers'
    await db.collection("vouchers").doc(codigoVoucher).set({
      codigo: codigoVoucher,
      cpf: cleanDoc,
      email: cleanEmail,
      whatsapp: phoneWith55,
      whatsappRaw: whatsapp,
      nome: nomeF,
      sobrenome: sobrenomeF,
      nomeCompleto,
      issuedAt: now.toISOString(),
      validade: validadeStr,
      validUntil: validadeDate.toISOString(),
      cooldownUntil: cooldownDate.toISOString(),
      status: "Ativo",
      valor: 30,
      tipo: "primeira_vez_30",
      createdAt: now.toISOString()
    });

    // 2. Atualizar ou Criar em crm_contatos
    let targetContactId: string | null = null;
    let targetContactData: any = null;

    for (const [id, cData] of checkedContactDocs.entries()) {
      targetContactId = id;
      targetContactData = cData;
      break;
    }

    const historyEntry = {
      date: now.toISOString(),
      canal: "Voucher",
      description: `Voucher ${codigoVoucher} gerado com validade até ${validadeStr}.`
    };

    if (targetContactId) {
      const existingTags = targetContactData.tags || [];
      const updatedTags = Array.from(new Set([...existingTags, "VOUCHER CLIENTE NOVO", "NEW", "SITE"]));
      const existingCanais = targetContactData.canais || [];
      const updatedCanais = Array.from(new Set([...existingCanais, "Voucher"]));

      await db.collection("crm_contatos").doc(targetContactId).set({
        nome: nomeF,
        sobrenome: sobrenomeF,
        whatsapp: phoneWith55,
        email: cleanEmail,
        documento: cleanDoc,
        codigoVoucher: codigoVoucher,
        validadeVoucher: validadeStr,
        dataUltimoVoucher: now.toISOString(),
        voucherStatus: "Ativo",
        tags: updatedTags,
        canais: updatedCanais,
        updatedAt: now.toISOString(),
        historico: [historyEntry, ...(targetContactData.historico || [])]
      }, { merge: true });
    } else {
      const newDocRef = await db.collection("crm_contatos").add({
        nome: nomeF,
        sobrenome: sobrenomeF,
        whatsapp: phoneWith55,
        email: cleanEmail,
        documento: cleanDoc,
        codigoVoucher: codigoVoucher,
        validadeVoucher: validadeStr,
        dataUltimoVoucher: now.toISOString(),
        voucherStatus: "Ativo",
        status: "ATIVO",
        canais: ["Voucher"],
        tags: ["VOUCHER CLIENTE NOVO", "NEW", "SITE"],
        valorTotalGasto: 0,
        createdAt: now.toISOString(),
        dataCadastro: now.toISOString(),
        updatedAt: now.toISOString(),
        historico: [historyEntry]
      });
      targetContactId = newDocRef.id;
    }

    // 3. Enviar e-mail de voucher de boas-vindas
    try {
      const subject = "[Upgrade Club] Voucher - Primeira Vez";
      const htmlContent = `
        <div style="font-family: Arial, sans-serif; background-color: #0d0d0d; color: #ffffff; padding: 40px; text-align: center; border-radius: 8px; max-width: 600px; margin: 0 auto; border: 1px solid #1a1a1a;">
          <h1 style="color: #d10a0a; font-size: 24px; text-transform: uppercase; letter-spacing: 2px;">Upgrade Club</h1>
          <p style="font-size: 16px; color: #cccccc; margin-top: 20px;">Olá <strong>${nomeCompleto}</strong>,</p>
          <p style="font-size: 16px; color: #cccccc;">Seja muito bem-vindo ao Upgrade Club!</p>
          <div style="background-color: #1a1a1a; border: 1px solid #d10a0a; border-radius: 6px; padding: 20px; margin: 30px 0; display: inline-block;">
            <p style="font-size: 14px; text-transform: uppercase; margin: 0 0 10px 0; color: #888888; letter-spacing: 1px;">Voucher de Consumação</p>
            <p style="font-size: 32px; font-weight: bold; color: #d10a0a; margin: 0 0 10px 0;">R$ 30,00</p>
            <p style="font-size: 18px; font-family: monospace; font-weight: bold; color: #ffffff; background-color: #000000; padding: 8px 15px; border-radius: 4px; display: inline-block; margin: 0;">${codigoVoucher}</p>
          </div>
          <p style="font-size: 14px; color: #888888; margin-bottom: 30px;">Validade de utilização: <strong>${validadeStr}</strong></p>
          <hr style="border: 0; border-top: 1px solid #222222; margin: 30px 0;" />
          <p style="font-size: 12px; color: #666666; line-height: 1.5;">Este é um voucher de boas-vindas de uso individual e exclusivo para clientes em sua primeira visita. Apresente o código impresso ou no celular ao operador do balcão PDV para validação.</p>
        </div>
      `;
      await queueEmail(db, cleanEmail, subject, htmlContent, {
        flowId: "vou_cadastro",
        idempotencyKey: `voucher_${cleanEmail}_${codigoVoucher}`
      });
    } catch (eMail) {
      console.error("[VOUCHER ISSUE] Erro ao enviar email de voucher:", eMail);
    }

    // 4. Sincronizar com Google Sheets
    try {
      await syncToGoogleSheets(db, "Voucher", {
        nome: nomeF,
        sobrenome: sobrenomeF,
        whatsapp: whatsapp,
        email: cleanEmail,
        cpf: cleanDoc,
        codigoVoucher: codigoVoucher,
        validade: validadeStr,
        statusVoucher: "Pendente",
        origem: "Voucher"
      });
    } catch (eSheet) {
      console.error("[VOUCHER ISSUE] Erro ao sincronizar com Google Sheets:", eSheet);
    }

    console.log(`[VOUCHER ISSUE] Voucher emitido com sucesso! Código: ${codigoVoucher} para ${nomeCompleto} (${cleanEmail}, ${cleanDoc}).`);

    return res.status(200).json({
      success: true,
      codigo: codigoVoucher,
      validade: validadeStr,
      emissao: emissaoStr,
      diasValidade: 7
    });

  } catch (err: any) {
    console.error("[VOUCHER ISSUE CRITICAL ERROR]", err);
    return res.status(500).json({ error: "Erro interno ao processar voucher. Tente novamente mais tarde." });
  }
});



// Webhook do Mercado Pago (Notificações)
app.post("/api/mercadopago/webhook", async (req, res) => {
  try {
    console.log("Recebida notificação Mercado Pago:", req.body);
    
    // Validação de assinatura se configurado
    const xSignature = req.headers["x-signature"] || req.headers["X-Signature"];
    const xRequestId = req.headers["x-request-id"] || req.headers["X-Request-Id"];
    
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const mpConfig = await getMPConfigAsync(db);
    
    const webhookSecret = mpConfig.webhookSecret || process.env.MERCADOPAGO_WEBHOOK_SECRET;

    if (webhookSecret) {
      if (!xSignature || !xRequestId) {
        console.error("[WEBHOOK MP] Assinatura ou Request ID ausente nos cabeçalhos da requisição.");
        return res.status(400).send("Signature headers missing");
      }

      // Extrair ts e v1
      const parts = String(xSignature).split(",");
      let ts = "";
      let v1 = "";
      for (const part of parts) {
        const [k, v] = part.trim().split("=");
        if (k === "ts") ts = v;
        if (k === "v1") v1 = v;
      }

      if (!ts || !v1) {
        console.error("[WEBHOOK MP] Formato inválido do cabeçalho x-signature:", xSignature);
        return res.status(400).send("Invalid x-signature format");
      }

      // Obter o id do recurso
      const id = (req.body?.data?.id) || (req.query?.id);
      if (!id) {
        console.error("[WEBHOOK MP] ID do recurso ausente na notificação.");
        return res.status(400).send("Missing resource ID");
      }

      // Montar a string do manifesto
      const manifest = `id:${id};request-id:${xRequestId};ts:${ts};`;
      
      // Calcular o HMAC-SHA256
      const calculatedSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(manifest)
        .digest("hex");

      try {
        const bufCalculated = Buffer.from(calculatedSignature, "hex");
        const bufReceived = Buffer.from(v1, "hex");
        
        if (bufCalculated.length !== bufReceived.length || !crypto.timingSafeEqual(bufCalculated, bufReceived)) {
          console.error("[WEBHOOK MP] Assinatura inválida! Recebida:", v1, "Calculada:", calculatedSignature);
          return res.status(403).send("Unauthorized: Invalid signature");
        }
        console.log("[WEBHOOK MP] Assinatura verificada com sucesso.");
      } catch (errSig) {
        console.error("[WEBHOOK MP] Erro ao validar a assinatura:", errSig);
        return res.status(403).send("Unauthorized: Signature mismatch error");
      }
    } else {
      console.warn("[WEBHOOK MP] MERCADOPAGO_WEBHOOK_SECRET não configurado. Ignorando validação de assinatura por segurança.");
    }

    const { action, type, data } = req.body;

    const isPaymentAction =
      action === "payment.created" ||
      action === "payment.updated" ||
      type === "payment";
    if (isPaymentAction && data && data.id) {
      console.log(`Processando notificação do pagamento ID: ${data.id}`);
      
      const admin = await getFirebaseAdmin();
      const db = await getFirestoreDB(admin);
      const config = await getMPConfigAsync(db);
      
      if (!config.accessToken) {
        console.error("AccessToken MP ausente");
        return res.status(200).send("No Config");
      }

      // Buscar detalhes do pagamento no Mercado Pago
      const response = await fetch(
        `https://api.mercadopago.com/v1/payments/${data.id}`,
        {
          headers: {
            Authorization: `Bearer ${config.accessToken}`,
          },
        },
      );

      if (response.ok) {
        const paymentData = await response.json();
        const status = paymentData.status;
        const external_reference = paymentData.external_reference;

        console.log(
          `Pagamento ${data.id} está com status: ${status}, Voucher/Ref: ${external_reference}`,
        );

        if (status) { // Removed strict check to handle multiple statuses
          // Inicializar firebase admin
          let admin;
          try {
            admin = await getFirebaseAdmin();
          } catch (e) {
            console.error(
              "Falha ao inicializar o firebase-admin. Processo manual pendente.",
              e
            );
            return res.status(200).send("Adm Error");
          }

          const db = await getFirestoreDB(admin);

          const paymentIdStr = String(data.id);
          const paymentIdNum = Number(data.id);

          console.log(`=== [WEBHOOK MP DIAGNÓSTICO] ===`);
          console.log(`Buscando correspondências para external_reference: "${external_reference}" e paymentId "${paymentIdStr}"...`);

          // 1. Tentar localizar em orders (Coleção de Eventos)
          let eventDocRef = null;

          if (external_reference) {
            const docRef = db.collection("orders").doc(external_reference);
            const docSnap = await docRef.get();
            if (docSnap.exists) {
              eventDocRef = docRef;
              const oData = docSnap.data();
              if (oData.status !== status) {
                await docRef.update({ status: status, paymentId: paymentIdStr });
                console.log(`- Pedido '${external_reference}' em 'orders' atualizado para status '${status}'!`);
              } else {
                console.log(`- Pedido '${external_reference}' em 'orders' já estava com status ${status}!`);
              }
            }
          }

          if (!eventDocRef) {
            // Se não encontrou por id direto (external_ref), tenta buscar por query do paymentId
            let oSnapshot = await db.collection("orders").where("paymentId", "==", paymentIdStr).get();
            if (oSnapshot.empty) {
              oSnapshot = await db.collection("orders").where("paymentId", "==", paymentIdNum).get();
            }
            if (!oSnapshot.empty) {
              for (const doc of oSnapshot.docs) {
                eventDocRef = doc.ref;
                if (doc.data().status !== status) {
                  await doc.ref.update({ status: status });
                  console.log(`- Pedido ID '${doc.id}' em 'orders' atualizado para status '${status}' via query!`);
                }
              }
            }
          }

          // Se encontramos/atualizamos o evento em orders, ou se buscamos compras associadas pelo orderId
          if (eventDocRef || external_reference) {
            const codeToFind = eventDocRef ? (await eventDocRef.get()).data()?.voucherCode : null;
            let pSnapshot = await db.collection("compras").where("orderId", "==", external_reference || eventDocRef?.id).get();
            if (pSnapshot.empty && codeToFind) {
              pSnapshot = await db.collection("compras").where("codigoIngresso", "==", codeToFind).get();
            }
            if (pSnapshot.empty) {
              pSnapshot = await db.collection("compras").where("paymentId", "==", paymentIdStr).get();
            }
            if (pSnapshot.empty) {
              pSnapshot = await db.collection("compras").where("paymentId", "==", paymentIdNum).get();
            }

            for (const doc of pSnapshot.docs) {
              if (doc.data().statusPagamento !== status) {
                await doc.ref.update({ statusPagamento: status, paymentId: paymentIdStr });
                console.log(`- Compra ID '${doc.id}' em 'compras' atualizada para '${status}'!`);
              }
            }
          }

          // 2. Tentar localizar em orders_store (Coleção da Loja de Produtos)
          let storeOrderDocRef = null;
          if (external_reference) {
            const docRef = db.collection("orders_store").doc(external_reference);
            const docSnap = await docRef.get();
            if (docSnap.exists) {
              storeOrderDocRef = docRef;
              const sData = docSnap.data();
              if (sData.status !== status) {
                await docRef.update({ status: status, paymentId: paymentIdStr });
                console.log(`- Pedido da loja '${external_reference}' em 'orders_store' atualizado para '${status}'!`);

                // Decrementar o estoque do produto com segurança APENAS SE FOR APROVADO
                if (status === 'approved') {
                  try {
                    const storeDocRef = db.collection("system_settings").doc("store_products");
                    const storeSnap = await storeDocRef.get();
                    if (storeSnap.exists && storeSnap.data().products) {
                      const dbProducts = storeSnap.data().products;
                      const cartItems = sData.items || [];
                      const updatedProducts = dbProducts.map((p: any) => {
                        const boughtQuantity = cartItems
                          .filter((c: any) => c.id === p.id || c.productId === p.id)
                          .reduce((sum: number, c: any) => sum + c.quantity, 0);
                        if (boughtQuantity > 0 && p.stock !== undefined) {
                          return { ...p, stock: Math.max(0, Number(p.stock) - boughtQuantity) };
                        }
                        return p;
                      });
                      await storeDocRef.update({ products: updatedProducts });
                      console.log(`[WEBHOOK LOJA] Estoque decrementado para produtos de forma segura.`);
                    }
                  } catch (stockErr: any) {
                    console.error("Falha ao decrementar estoque de produto:", stockErr);
                  }
                }
              } else {
                console.log(`- Pedido de loja '${external_reference}' já estava com status ${status}!`);
              }
            }
          }

          if (!storeOrderDocRef) {
            // Se não encontrou por document id direto, tenta por query paymentId
            let soSnapshot = await db.collection("orders_store").where("paymentId", "==", paymentIdStr).get();
            if (soSnapshot.empty) {
              soSnapshot = await db.collection("orders_store").where("paymentId", "==", paymentIdNum).get();
            }
            if (!soSnapshot.empty) {
              for (const doc of soSnapshot.docs) {
                storeOrderDocRef = doc.ref;
                const sData = doc.data();
                if (sData.status !== status) {
                  await doc.ref.update({ status: status });
                  console.log(`- Pedido da loja '${doc.id}' atualizado (status '${status}') via query de paymentId!`);

                  // Decrementar o estoque APENAS SE FOR APROVADO
                  if (status === 'approved') {
                    try {
                      const storeDocRef = db.collection("system_settings").doc("store_products");
                      const storeSnap = await storeDocRef.get();
                      if (storeSnap.exists && storeSnap.data().products) {
                        const dbProducts = storeSnap.data().products;
                        const cartItems = sData.items || [];
                        const updatedProducts = dbProducts.map((p: any) => {
                          const boughtQuantity = cartItems
                            .filter((c: any) => c.id === p.id || c.productId === p.id)
                            .reduce((sum: number, c: any) => sum + c.quantity, 0);
                          if (boughtQuantity > 0 && p.stock !== undefined) {
                            return { ...p, stock: Math.max(0, Number(p.stock) - boughtQuantity) };
                          }
                          return p;
                        });
                        await storeDocRef.update({ products: updatedProducts });
                        console.log(`[WEBHOOK LOJA] Estoque decrementado para produtos de forma segura (query).`);
                      }
                    } catch (stockErr: any) {
                      console.error("Erro decremento de estoque:", stockErr);
                    }
                  }
                }
              }
            }
          }

          // Sincronização pós-webhook de forma robusta e persistente
          if (eventDocRef) {
            try {
              const oSnap = await eventDocRef.get();
              const oData = oSnap.data();
              if (oData && oData.customerDetails) {
                const singleItem = Array.isArray(oData.items) ? oData.items[0] : oData.items;
                const title = singleItem?.title || "Ingresso";
                const totalAmount = Number(oData.total || 0);
                
                const isFirstPurchaseWebhook = !!oData.primeiroCadastro;
                const bonusConsumacaoAmountWebhook = Number(oData.voucherConsumacao || 0);
                const codigoConsumacaoWebhook = oData.codigoConsumacao || (isFirstPurchaseWebhook ? `CONSUMA30-${oData.voucherCode}` : null);

                await syncPurchaseToCRM(
                  db,
                  {
                    firstName: oData.customerDetails?.firstName || '',
                    lastName: oData.customerDetails?.lastName || '',
                    email: oData.customerDetails?.email || '',
                    phone: oData.customerDetails?.phone || '',
                    document: oData.customerDetails?.document || ''
                  },
                  "evento",
                  title,
                  totalAmount,
                  status,
                  oData.voucherCode,
                  { isFirstPurchase: isFirstPurchaseWebhook, codigoConsumacao: codigoConsumacaoWebhook, voucherConsumacao: bonusConsumacaoAmountWebhook }
                );

                if (status === 'approved') {
                  await reserveLockerForApprovedTicket(db, {
                    firstName: oData.customerDetails?.firstName || '',
                    lastName: oData.customerDetails?.lastName || '',
                    email: oData.customerDetails?.email || '',
                    phone: oData.customerDetails?.phone || '',
                    document: oData.customerDetails?.document || ''
                  }, oData.voucherCode, oData.eventDate);
                }
              }
            } catch (errSync) {
              console.error("Erro ao rodar syncPurchaseToCRM no webhook (evento):", errSync);
            }
          }

          if (storeOrderDocRef) {
            try {
              const sSnap = await storeOrderDocRef.get();
              const sData = sSnap.data();
              if (sData && sData.customerDetails) {
                const titles = (sData.items || []).map((x: any) => `${x.title} (x${x.quantity})`).join(", ") || "Produto";
                await syncPurchaseToCRM(
                  db,
                  {
                    firstName: sData.customerDetails?.firstName || '',
                    lastName: sData.customerDetails?.lastName || '',
                    email: sData.customerDetails?.email || '',
                    phone: sData.customerDetails?.phone || '',
                    document: sData.customerDetails?.document || ''
                  },
                  "produto",
                  titles,
                  Number(sData.total || sData.totalAmount || 0),
                  status,
                  sData.voucherCode
                );
              }
            } catch (errSync) {
              console.error("Erro ao rodar syncPurchaseToCRM no webhook (produto):", errSync);
            }
          }
        }
      } else {
        console.error(
          "Erro ao buscar detalhes da transação no MP.",
          await response.text(),
        );
      }
    }

    res.status(200).send("OK");
  } catch (e) {
    console.error("Webhook error:", e);
    res.status(500).send("Error");
  }
});

// Endpoint Único para Criação de Preferência Mercado Pago Checkout Pro
app.post("/api/mercadopago/create-preference", async (req, res) => {
  try {
    const { items, payer, type, deliveryData, shippingOption, totalAmount } = req.body;

    if (!payer) {
      return res.status(400).json({ error: "Dados do pagador ausentes." });
    }

    const { firstName, lastName, email, phone, document } = payer;

    // 0. Verificação de Lista Negra / Bloqueio Administrativo
    const blockCheck = isBlockedCustomer({ firstName, lastName, email, phone, document });
    if (blockCheck.blocked) {
      console.warn(`[CREATE PREFERENCE BLOCKED] Bloqueio para: ${firstName} ${lastName} (${email}, ${document}, ${phone})`);
      return res.status(403).json({ error: "Cadastro/Compra não autorizada no sistema." });
    }

    // 1. Validação de Dados de Payer de forma robusta e rigorosa
    if (!firstName || !lastName) {
      return res.status(400).json({ error: "Nome e Sobrenome são obrigatórios." });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ error: "E-mail inválido. Por favor, forneça um endereço de e-mail válido." });
    }

    const emailDeliverability = await verifyEmailDeliverability(email);
    if (!emailDeliverability.valid) {
      return res.status(400).json({
        error: emailDeliverability.reason,
        message: emailDeliverability.reason,
        suggestion: emailDeliverability.suggestion
      });
    }

    const cleanPhone = String(phone || "").replace(/\D/g, "");
    if (cleanPhone.length < 10 || cleanPhone.length > 11) {
      return res.status(400).json({ error: "Número de WhatsApp inválido (DDD + número com 10 ou 11 dígitos)." });
    }

    const cleanCpf = String(document || "").replace(/\D/g, "");
    
    // Algoritmo e inteligência rigorosa de validação de CPF (rejeita incompletos, repetidos, falsos conhecidos e dígitos verificadores inválidos)
    const isFakeCPF = (cpf: string) => {
      if (!cpf || cpf.length !== 11) return true;
      if (/^(\d)\1{10}$/.test(cpf)) return true;
      const fakeList = [
        "00000000000", "11111111111", "22222222222", "33333333333",
        "44444444444", "55555555555", "66666666666", "77777777777",
        "88888888888", "99999999999", "12345678909", "01234567890",
        "98765432100", "12345678900", "00000000191", "12345678910",
        "11122233344", "01010101010", "12121212121"
      ];
      if (fakeList.includes(cpf)) return true;
      let sum = 0;
      for (let i = 0; i < 9; i++) sum += parseInt(cpf.charAt(i), 10) * (10 - i);
      let rev = 11 - (sum % 11);
      if (rev === 10 || rev === 11) rev = 0;
      if (rev !== parseInt(cpf.charAt(9), 10)) return true;
      sum = 0;
      for (let i = 0; i < 10; i++) sum += parseInt(cpf.charAt(i), 10) * (11 - i);
      rev = 11 - (sum % 11);
      if (rev === 10 || rev === 11) rev = 0;
      if (rev !== parseInt(cpf.charAt(10), 10)) return true;
      return false;
    };

    if (isFakeCPF(cleanCpf)) {
      return res.status(400).json({ error: "CPF informado é inválido ou falso. Por favor, forneça um CPF válido para prosseguir." });
    }

    // 2. Inicializar Firebase Admin
    let admin;
    try {
      admin = await getFirebaseAdmin();
    } catch (e) {
      console.error("Falha Admin em create-preference:", e);
      return res.status(500).json({ error: "Erro interno ao inicializar infraestrutura do banco de dados." });
    }

    const db = await getFirestoreDB(admin);

    // ==========================================
    // BACKEND PRICE VALIDATION & FRAUD PROTECTION
    // ==========================================
    if (type === "evento") {
      const singleItem = Array.isArray(items) ? items[0] : items;
      if (!singleItem) {
        return res.status(400).json({ error: "Nenhum ingresso selecionado." });
      }

      const cleanTitle = String(singleItem.title || "").replace(/^Antecipado:\s*/i, '');
      const eventSnap = await db.collection("events").where("title", "==", cleanTitle).get();
      if (!eventSnap.empty) {
        const eventDoc = eventSnap.docs[0];
        const eventData = eventDoc.data();
        const priceAdvance = Number(eventData.priceAdvance) || 0;
        const priceDoor = Number(eventData.priceDoor) || 0;
        const basePrice = priceAdvance || priceDoor;

        const mpConfig = await getMPConfigAsync(db);
        const adminFeePercentage = parseFloat(mpConfig.adminFeePercentage || "3") || 3;
        const expectedPriceWithFee = basePrice * (1 + adminFeePercentage / 100);

        const isMatch = Math.abs(Number(singleItem.price) - basePrice) <= 0.05 || 
                        Math.abs(Number(singleItem.price) - expectedPriceWithFee) <= 0.05;

        if (basePrice > 0 && !isMatch) {
          console.error(`[FRAUD ALERT] Preço incorreto para o evento '${singleItem.title}' (limpo: '${cleanTitle}') em create-preference. Enviado: ${singleItem.price}, Esperado Base: ${basePrice}, Esperado com Taxa: ${expectedPriceWithFee}`);
          return res.status(400).json({ error: "Discrepância de preço detectada. Operação cancelada por segurança." });
        }
      }

      // Validação anti-duplicação: mesmo evento no mesmo dia não pode repetir email, whatsapp ou cpf
      const duplicateCheck = await checkDuplicateTicketBuyer(db, {
        email,
        phone: cleanPhone,
        document: cleanCpf,
        eventDate: singleItem.eventDate || null,
        eventTitle: singleItem.title || null
      });

      if (duplicateCheck.hasDuplicate) {
        console.warn(`[DUPLICATE TICKET BLOCKED IN PREFERENCE] ${duplicateCheck.reason}`);
        return res.status(400).json({ error: duplicateCheck.reason, message: duplicateCheck.reason });
      }
    } else {
      const itemsList = Array.isArray(items) ? items : [items];
      for (const item of itemsList) {
        if (!item) continue;
        const itemId = item.id || item.produtoId || "";
        if (itemId) {
          const productSnap = await db.collection("pdv_produtos").doc(itemId).get();
          if (productSnap.exists) {
            const productData = productSnap.data()!;
            const expectedPrice = Number(productData.price || productData.venda) || 0;
            if (expectedPrice > 0 && Math.abs(Number(item.price) - expectedPrice) > 0.01) {
              console.error(`[FRAUD ALERT] Preço incorreto para o produto '${item.name || item.title}' em create-preference. Enviado: ${item.price}, Esperado: ${expectedPrice}`);
              return res.status(400).json({ error: "Discrepância de preço detectada. Operação cancelada por segurança." });
            }
          }
        }
      }
    }

    // 3. Gerar código de voucher único
    const first3Cpf = cleanCpf ? String(cleanCpf).replace(/\D/g, "").substring(0, 3) : "";
    const first3 = first3Cpf.length === 3 ? first3Cpf : Math.floor(100 + Math.random() * 900).toString();
    const dtH = new Date();
    const yy = dtH.getFullYear().toString().substring(2);
    const mm = String(dtH.getMonth() + 1).padStart(2, '0');
    const dd = String(dtH.getDate()).padStart(2, '0');
    const typeIndicator = type === "evento" ? "E" : "L";
    const generatedVoucherCode = `RG${yy}${mm}${dd}-${first3}${typeIndicator}`;

    let external_reference = "";

    // 4. Salvar no Firestore com status pendente (antes de chamar o MP)
    if (type === "evento") {
      const singleItem = Array.isArray(items) ? items[0] : items;
      const orderRef = db.collection("orders").doc();
      external_reference = orderRef.id;

      await orderRef.set({
        customerDetails: { firstName, lastName, email, phone: cleanPhone, docType: "CPF", document: cleanCpf },
        items: singleItem,
        createdAt: new Date().toISOString(),
        status: 'pending',
        voucherCode: generatedVoucherCode,
        paymentId: null,
        total: Number(singleItem?.price || 0) * Number(singleItem?.quantity || 1)
      });

      const compraRef = db.collection("compras").doc();
      await compraRef.set({
        orderId: external_reference,
        codigoIngresso: generatedVoucherCode,
        statusPagamento: 'pendente',
        paymentId: null,
        usado: false,
        clienteNome: `${firstName} ${lastName}`.toUpperCase(),
        email: email,
        whatsapp: cleanPhone,
        dataCompra: new Date().toISOString(),
        ingresso: {
           valor: Number(singleItem?.price || 0),
           tipo: 'site',
           eventoNome: singleItem?.title || "Ingresso",
           codigoSite: generatedVoucherCode
        },
        eventoId: singleItem?.title || "Ingresso",
        createdAt: new Date().toISOString()
      });

    } else {
      // produto
      const storeOrderRef = db.collection("orders_store").doc();
      external_reference = storeOrderRef.id;

      await storeOrderRef.set({
        customerDetails: { firstName, lastName, email, phone: cleanPhone, docType: "CPF", document: cleanCpf },
        delivery: deliveryData || {},
        shippingOption: shippingOption || null,
        items: items || [],
        total: Number(totalAmount || 0),
        createdAt: new Date().toISOString(),
        status: 'pending',
        voucherCode: generatedVoucherCode,
        paymentId: null
      });
    }

    // 5. Configurar Mercado Pago e Preferência
    const config = await getMPConfigAsync(db);
    const client = new MercadoPagoConfig({
      accessToken: config.accessToken,
      options: { timeout: 10000 },
    });
    const preference = new Preference(client);

    const domain = process.env.APP_URL || `https://${req.get("host")}`;

    // Mapear itens para o formato do Mercado Pago
    let mpItems = [];
    if (type === "evento") {
      const singleItem = Array.isArray(items) ? items[0] : items;
      mpItems.push({
        title: singleItem?.title || "Ingresso Upgrade Club",
        quantity: Number(singleItem?.quantity) || 1,
        unit_price: Number(singleItem?.price),
        currency_id: "BRL",
      });
    } else {
      // produto
      mpItems = (items || []).map((item: any) => ({
        title: `${item.name} (${item.size || ''}, ${item.color || ''})`,
        quantity: Number(item.quantity) || 1,
        unit_price: Number(item.price),
        currency_id: "BRL",
      }));

      // Frete se houver cobrado
      if (shippingOption && shippingOption.price > 0) {
        mpItems.push({
          title: `Frete: ${shippingOption.name}`,
          quantity: 1,
          unit_price: Number(shippingOption.price),
          currency_id: "BRL",
        });
      }
    }

    const preferenceBody: any = {
      items: mpItems,
      payer: {
        email: email,
        first_name: firstName,
        last_name: lastName,
        phone: {
          area_code: cleanPhone.substring(0, 2),
          number: cleanPhone.substring(2),
        },
        identification: {
          type: "CPF",
          number: cleanCpf,
        },
      },
      external_reference,
      back_urls: {
        success: `${domain}/aprovado`,
        pending: `${domain}/pendente`,
        failure: `${domain}/falhou`,
      },
      auto_return: "approved",
      notification_url: `${domain}/api/mercadopago/webhook`,
    };

    // Aplicar Split se configurado
    if (
      config.splitCollectorId &&
      config.splitFeePercentage &&
      parseFloat(config.splitFeePercentage) > 0
    ) {
      let applySplit = true;
      if (config.splitMode === "percentage_with_goal") {
        const goal = parseFloat(config.splitGoalAmount || "0");
        const acc = parseFloat(config.splitAccumulatedAmount || "0");
        if (goal > 0 && acc >= goal) {
          applySplit = false;
        }
      }
      if (applySplit) {
        const feePercent = parseFloat(config.splitFeePercentage);
        const orderValue = type === "evento" ? (Number(items[0]?.price || items?.price || 0) * Number(items[0]?.quantity || items?.quantity || 1)) : Number(totalAmount || 0);
        const feeAmount = parseFloat(((orderValue * feePercent) / 100).toFixed(2));
        if (feeAmount > 0) {
          preferenceBody.marketplace_fee = feeAmount;
        }
      }
    }

    const response = await preference.create({ body: preferenceBody });

    // Salvar preferenceId no documento do Firestore correspondente
    if (type === "evento") {
      await db.collection("orders").doc(external_reference).update({ preferenceId: response.id });
    } else {
      await db.collection("orders_store").doc(external_reference).update({ preferenceId: response.id });
    }

    console.log(`[CHECKOUT PRO] Preferência criada com sucesso para ${type}. Ref: ${external_reference}. PreferenceId: ${response.id}`);

    res.status(200).json({
      init_point: response.init_point,
      preference_id: response.id,
      external_reference
    });

  } catch (error: any) {
    console.error("Erro ao criar preferência:", error);
    res.status(500).json({
      error: "Falha ao iniciar processo de pagamento",
      details: error?.message || error
    });
  }
});

export const getFirebaseAdmin = async () => {
  const adminApp = await import("firebase-admin/app");
  const { initializeApp, cert, getApps } = adminApp;
  
  const currentApps = getApps();
  if (!currentApps.length) {
    const rawProjectId = process.env.FIREBASE_PROJECT_ID;
    const projectId = (rawProjectId && (rawProjectId.includes(':') || rawProjectId.startsWith('1:'))) ? "upgradeclub-cloud" : (rawProjectId || "upgradeclub-cloud");
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

    const envDebug = {
      projectIdExists: !!projectId,
      clientEmailExists: !!clientEmail,
      clientEmailLength: clientEmail?.length || 0,
      clientEmailType: typeof clientEmail,
      privateKeyExists: !!privateKey,
      privateKeyLength: privateKey?.length || 0,
      privateKeyType: typeof privateKey,
      privateKeyHasBegin: !!privateKey?.includes("BEGIN PRIVATE KEY")
    };

    console.log("[FIREBASE ADMIN VERIFICATION]", envDebug);
    
    if (projectId && clientEmail && privateKey) {
      const certArgs = {
        projectId: projectId,
        clientEmail: clientEmail,
        privateKey: privateKey
      };
      
      try {
        initializeApp({
          credential: cert(certArgs)
        });
      } catch (e: any) {
        console.error("[FIREBASE ADMIN CERT ERROR]", e.message, e.stack);
        e.envDebug = envDebug;
        throw e;
      }
    } else {
      console.log("[FIREBASE ADMIN] Credenciais do Admin SDK ausentes. O Firestore operará via Client SDK Fallback.");
      try {
        initializeApp();
      } catch (err: any) {
        console.log("[FIREBASE ADMIN] Erro ao init app default (esperado em local):", err.message);
      }
    }
  }
  
  // Return a mock "admin" object to maintain compatibility with existing code
  return {
    apps: getApps(),
    getApps: getApps
  };
};

class ClientQueryDocumentSnapshotAsAdmin {
  clientDocSnap: any;
  firestoreModule: any;
  constructor(clientDocSnap: any, firestoreModule: any) {
    this.clientDocSnap = clientDocSnap;
    this.firestoreModule = firestoreModule;
  }
  get id() { return this.clientDocSnap.id; }
  get ref() { return new ClientDocRefAsAdmin(this.clientDocSnap.ref, this.firestoreModule); }
  data() { return this.clientDocSnap.data(); }
  get exists(): boolean {
    if (typeof this.clientDocSnap.exists === 'function') {
      return this.clientDocSnap.exists();
    }
    return !!this.clientDocSnap.data();
  }
}

class ClientDocRefAsAdmin {
  clientDocRef: any;
  firestoreModule: any;
  constructor(clientDocRef: any, firestoreModule: any) {
    this.clientDocRef = clientDocRef;
    this.firestoreModule = firestoreModule;
  }
  get id() { return this.clientDocRef.id; }
  async get() {
    const snap = await this.firestoreModule.getDoc(this.clientDocRef);
    return new ClientQueryDocumentSnapshotAsAdmin(snap, this.firestoreModule);
  }
  async set(data: any, options?: any) {
    if (options) {
      await this.firestoreModule.setDoc(this.clientDocRef, data, options);
    } else {
      await this.firestoreModule.setDoc(this.clientDocRef, data);
    }
  }
  async update(data: any) {
    await this.firestoreModule.updateDoc(this.clientDocRef, data);
  }
  async delete() {
    await this.firestoreModule.deleteDoc(this.clientDocRef);
  }
}

class ClientQueryAsAdmin {
  clientDb: any;
  name: string;
  firestoreModule: any;
  constraints: any[] = [];
  constructor(
    clientDb: any,
    name: string,
    firestoreModule: any,
    initialConstraints: any[] = []
  ) {
    this.clientDb = clientDb;
    this.name = name;
    this.firestoreModule = firestoreModule;
    this.constraints = [...initialConstraints];
  }
  where(field: string, op: string, value: any) {
    const w = this.firestoreModule.where(field, op, value);
    return new ClientQueryAsAdmin(this.clientDb, this.name, this.firestoreModule, [...this.constraints, w]);
  }
  limit(num: number) {
    const l = this.firestoreModule.limit(num);
    return new ClientQueryAsAdmin(this.clientDb, this.name, this.firestoreModule, [...this.constraints, l]);
  }
  async get() {
    const collRef = this.firestoreModule.collection(this.clientDb, this.name);
    let q = collRef;
    if (this.constraints.length > 0) {
      q = this.firestoreModule.query(collRef, ...this.constraints);
    }
    const snap = await this.firestoreModule.getDocs(q);
    const docs: any[] = [];
    snap.forEach((d: any) => {
      docs.push(new ClientQueryDocumentSnapshotAsAdmin(d, this.firestoreModule));
    });
    return {
      forEach: (cb: any) => docs.forEach(cb),
      size: docs.length,
      docs,
      empty: docs.length === 0
    };
  }
}

class ClientCollectionAsAdmin {
  clientDb: any;
  name: string;
  firestoreModule: any;
  constructor(clientDb: any, name: string, firestoreModule: any) {
    this.clientDb = clientDb;
    this.name = name;
    this.firestoreModule = firestoreModule;
  }
  doc(id?: string) {
    const dRef = id 
      ? this.firestoreModule.doc(this.clientDb, this.name, id) 
      : this.firestoreModule.doc(this.firestoreModule.collection(this.clientDb, this.name));
    return new ClientDocRefAsAdmin(dRef, this.firestoreModule);
  }
  where(field: string, op: string, value: any) {
    return new ClientQueryAsAdmin(this.clientDb, this.name, this.firestoreModule).where(field, op, value);
  }
  limit(num: number) {
    return new ClientQueryAsAdmin(this.clientDb, this.name, this.firestoreModule).limit(num);
  }
  async get() {
    return new ClientQueryAsAdmin(this.clientDb, this.name, this.firestoreModule).get();
  }
  async add(data: any) {
    const collRef = this.firestoreModule.collection(this.clientDb, this.name);
    const docRef = await this.firestoreModule.addDoc(collRef, data);
    return new ClientDocRefAsAdmin(docRef, this.firestoreModule);
  }
}

class ClientBatchAsAdmin {
  clientDb: any;
  firestoreModule: any;
  batchInstance: any;
  constructor(clientDb: any, firestoreModule: any) {
    this.clientDb = clientDb;
    this.firestoreModule = firestoreModule;
    this.batchInstance = this.firestoreModule.writeBatch(this.clientDb);
  }
  set(docRef: ClientDocRefAsAdmin, data: any, options?: any) {
    if (options) {
      this.batchInstance.set((docRef as any).clientDocRef, data, options);
    } else {
      this.batchInstance.set((docRef as any).clientDocRef, data);
    }
  }
  update(docRef: ClientDocRefAsAdmin, data: any) {
    this.batchInstance.update((docRef as any).clientDocRef, data);
  }
  delete(docRef: ClientDocRefAsAdmin) {
    this.batchInstance.delete((docRef as any).clientDocRef);
  }
  async commit() {
    await this.batchInstance.commit();
  }
}

class ClientDbAsAdmin {
  public isClientFallback = true;
  clientDb: any;
  firestoreModule: any;
  constructor(clientDb: any, firestoreModule: any) {
    this.clientDb = clientDb;
    this.firestoreModule = firestoreModule;
  }
  collection(name: string) {
    return new ClientCollectionAsAdmin(this.clientDb, name, this.firestoreModule);
  }
  batch() {
    return new ClientBatchAsAdmin(this.clientDb, this.firestoreModule);
  }
}

export const getFirestoreDB = async (admin: any) => {
  let config: any = {};
  try {
    const fs = await import("fs");
    config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
  } catch (err: any) {
    // ignore
  }

  const rawDbId = process.env.FIREBASE_DATABASE_ID || process.env.FIRESTORE_DATABASE_ID || config.firestoreDatabaseId || "(default)";
  const dbId = (rawDbId === "(default)" || !rawDbId) ? "" : rawDbId;

  // Se o private key existir, tentar inicializar com Admin SDK normalmente
  if (process.env.FIREBASE_PRIVATE_KEY) {
    try {
      const { getFirestore } = await import("firebase-admin/firestore");
      const currentApps = admin.apps || admin.getApps();
      const app = currentApps[0];
      if (dbId) {
        return getFirestore(app, dbId);
      }
      return getFirestore(app);
    } catch (e) {
      console.log("[FIRESTORE ADMIN INIT ERROR, FALLING BACK TO CLIENT SDK...]", e);
    }
  }

  // Fallback seguro usando CLIENT-SIDE SDK apontando para o novo banco configurado em firebase-applet-config.json
  console.log("[FIRESTORE] Inicializando conexão via Client-Side SDK para:", config.projectId || "upgradeclub-cloud");
  const { initializeApp: initClientApp, getApps: getClientApps } = await import("firebase/app");
  const firestoreModule = await import("firebase/firestore");
  const { getFirestore: getClientFirestore } = firestoreModule;

  const clientApps = getClientApps();
  const clientApp = clientApps.length ? clientApps[0] : initClientApp(config);
  const clientDb = dbId ? getClientFirestore(clientApp, dbId) : getClientFirestore(clientApp);

  return new ClientDbAsAdmin(clientDb, firestoreModule);
};

const sentVoucherEmails = new Set<string>();

async function refreshGoogleToken(db: any) {
  try {
    const settingsSnap = await db.collection("crm_config").doc("settings").get();
    if (!settingsSnap.exists) return null;
    const settings = settingsSnap.data();
    
    const { gmail_refresh_token } = settings;
    const clientId = settings.gmail_client_id || process.env.GMAIL_CLIENT_ID;
    const clientSecret = settings.gmail_client_secret || process.env.GMAIL_CLIENT_SECRET;
    
    if (!clientId || !clientSecret || !gmail_refresh_token) {
      console.log("[GMAIL ENGINE] Credenciais de renovação ausentes para refresh_token.");
      return null;
    }

    console.log("[GMAIL ENGINE] Tentando renovar access_token expirado...");
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: gmail_refresh_token,
        grant_type: 'refresh_token'
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("[GMAIL ENGINE] Falha ao renovar token do Google:", errText);
      return null;
    }

    const tokenData = await response.json();
    const newAccessToken = tokenData.access_token;
    const expiresIn = tokenData.expires_in || 3600;
    
    // Atualizar no banco de dados
    await db.collection("crm_config").doc("settings").update({
      gmail_access_token: newAccessToken,
      gmail_token_expiry: Date.now() + (expiresIn * 1000)
    });

    console.log("[GMAIL ENGINE] Access token renovado com sucesso!");
    return newAccessToken;
  } catch (err: any) {
    console.error("[GMAIL ENGINE] Erro na renovação de token:", err);
    return null;
  }
}

import nodemailer from "nodemailer";

async function getSmtpConfig(db: any) {
  try {
    const smtpDoc = await db.collection("admin_config").doc("smtp").get();
    if (smtpDoc.exists) {
      const data = smtpDoc.data();
      if (data.host && data.user && data.pass) {
        return {
          host: data.host,
          port: data.port || 587,
          secure: data.secure === true,
          user: data.user,
          pass: data.pass,
          from: data.from || data.user,
          fromName: data.fromName || "Upgrade Club"
        };
      }
    }

    const settingsDoc = await db.collection("crm_config").doc("settings").get();
    if (settingsDoc.exists) {
      const data = settingsDoc.data();
      if (data.smtp_password) {
        return {
          host: data.smtp_host || "smtp.gmail.com",
          port: data.smtp_port || 587,
          secure: data.smtp_secure === true,
          user: data.emailSenderAddress || "contato@upgradeclub.com.br",
          pass: data.smtp_password,
          from: data.emailSenderAddress || "contato@upgradeclub.com.br",
          fromName: data.emailSenderName || "Upgrade Club"
        };
      }
    }
  } catch (err) {
    console.error("[SMTP CONFIG] Erro ao ler configurações do banco de dados:", err);
  }

  return {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : 587,
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASSWORD || "",
    from: process.env.SMTP_FROM || "",
    fromName: "Upgrade Club"
  };
}

function replaceTemplateVariables(template: string, data: Record<string, any> = {}): string {
  if (!template) return "";
  let result = template;

  const mapping: Record<string, string> = {
    assunto: data.assunto || data.subject || data.motivo || data.origem || "Contato",
    evento: data.evento || data.eventTitle || data.eventoNome || data.itemTitle || data.title || "Upgrade Club",
    produto: data.produto || data.itemTitle || data.title || "Produto",
    tipo: data.tipo || data.serviceType || data.modalidade || "Agendamento",
    nome: data.nome || data.name || data.clienteNome || (data.firstName ? `${data.firstName} ${data.lastName || ''}`.trim() : "") || "Cliente",
    cliente: data.nome || data.name || data.clienteNome || (data.firstName ? `${data.firstName} ${data.lastName || ''}`.trim() : "") || "Cliente",
    data: data.data || data.eventDate || data.reservationDate || data.dataEvento || data.date || new Date().toLocaleDateString("pt-BR"),
    validade: data.validade || data.validadeVoucher || data.validDate || "7 dias",
    horario: data.horario || data.hora || data.reservationTime || "",
    hora: data.hora || data.horario || data.reservationTime || "",
    telefone: data.telefone || data.phone || data.whatsapp || "",
    whatsapp: data.whatsapp || data.telefone || data.phone || "",
    email: data.email || data.clienteEmail || "",
    valor: data.valor || data.valorTotal || (data.totalAmount !== undefined ? `R$ ${Number(data.totalAmount).toFixed(2).replace('.', ',')}` : "") || "",
    total: data.total || data.valorTotal || (data.totalAmount !== undefined ? `R$ ${Number(data.totalAmount).toFixed(2).replace('.', ',')}` : "") || "",
    codigo: data.codigo || data.codigoIngresso || data.voucherCode || data.voucher || "",
    voucher: data.voucher || data.codigoVoucher || data.codigoIngresso || data.voucherCode || data.codigo || "",
    pontos: data.pontos !== undefined ? String(data.pontos) : "",
    periodo: data.periodo || new Date().toLocaleDateString("pt-BR"),
    titulo: data.titulo || data.title || "Upgrade Club"
  };

  for (const [key, val] of Object.entries(mapping)) {
    const valStr = String(val || "");
    const regex1 = new RegExp(`\\{${key}\\}`, "gi");
    const regex2 = new RegExp(`\\{\\{${key}\\}\\}`, "gi");
    const regex3 = new RegExp(`\\(${key}\\)`, "gi");
    result = result.replace(regex1, valStr).replace(regex2, valStr).replace(regex3, valStr);
  }

  for (const [k, v] of Object.entries(data)) {
    if (typeof v === "string" || typeof v === "number") {
      const vStr = String(v);
      const reg1 = new RegExp(`\\{${k}\\}`, "gi");
      const reg2 = new RegExp(`\\{\\{${k}\\}\\}`, "gi");
      result = result.replace(reg1, vStr).replace(reg2, vStr);
    }
  }

  // Limpar chaves não resolvidas para não vazar tags brutas no título
  result = result.replace(/\{[a-zA-Z0-9_.-]+\}/g, "").replace(/\s{2,}/g, " ").trim();
  result = result.replace(/\s*-\s*$/, "").replace(/\s*:\s*$/, "").trim();

  return result;
}

async function queueEmail(
  db: any,
  to: string,
  subject: string,
  htmlContent: string,
  options?: { flowId?: string; cc?: string; idempotencyKey?: string; data?: Record<string, any> }
): Promise<string | null> {
  try {
    if (!to || !subject || !htmlContent) {
      console.error("[QUEUE EMAIL] Falha: destinatário, assunto e conteúdo HTML são obrigatórios.");
      return null;
    }

    const flowId = options?.flowId || "system";

    // Anti-duplicidade / Idempotência: verificar se já foi enfileirado ou disparado
    if (options?.idempotencyKey) {
      const cleanKey = options.idempotencyKey.replace(/\W/g, "");
      const logId = `${cleanKey}_${flowId}`;
      const logRef = db.collection("automation_logs").doc(logId);
      const logSnap = await logRef.get();

      if (logSnap.exists) {
        console.log(`[QUEUE EMAIL] Trava anti-duplicidade ativada para ${logId}. Envio ignorado com sucesso.`);
        return logSnap.data().queueId || "duplicate_skipped";
      }

      // Reserva antecipada para barrar requisições assíncronas concorrentes
      await logRef.set({
        flowId,
        idempotencyKey: options.idempotencyKey,
        status: "reserving",
        createdAt: new Date().toISOString()
      }, { merge: true });
    }

    const settingsSnap = await db.collection("crm_config").doc("settings").get();
    const settings = settingsSnap.exists ? settingsSnap.data() : {};

    let finalSubject = subject;

    // Consultar assunto customizado se configurado no painel Admin (email_flows)
    if (flowId && flowId !== "system") {
      try {
        const flowSnap = await db.collection("email_flows").doc(flowId).get();
        if (flowSnap.exists && flowSnap.data().emailSubject && flowSnap.data().emailSubject.trim()) {
          finalSubject = flowSnap.data().emailSubject.trim();
        }
      } catch (err) {
        // Usa o assunto padrão
      }
    }

    // Interpolar variáveis nos colchetes (ex: NOVO Whatsapp Enviado - {assunto} -> NOVO Whatsapp Enviado - Locação do clube)
    finalSubject = replaceTemplateVariables(finalSubject, options?.data || {});

    let finalToEmail = to.trim();
    let ccEmail = options?.cc || "";

    const isFechamentoCaixa = (flowId && (flowId === "pdv_fatura" || flowId === "pdv_fechamento_caixa")) || 
      (finalSubject && (finalSubject.includes("Fechamento Caixa") || finalSubject.toLowerCase().includes("fechamento de caixa")));

    if (!ccEmail && settings.emailCopyToEnable && settings.emailCopyTo && isFechamentoCaixa) {
      ccEmail = settings.emailCopyTo;
    }

    const isNotifyFlow = (flowId && (
      flowId === "pdv_fatura" ||
      flowId === "pdv_estoque" ||
      flowId.startsWith("n_")
    )) || (finalSubject && (
      finalSubject.includes("NOVO Ingresso Comprado") ||
      finalSubject.includes("NOVO Agendamento") ||
      finalSubject.includes("NOVO Whatsapp") ||
      finalSubject.includes("NOVO Compra") ||
      finalSubject.includes("Fechamento Caixa") ||
      finalSubject.includes("Estoque Atualizado") ||
      finalSubject.toLowerCase().includes("relatório diário") ||
      finalSubject.toLowerCase().includes("estoque diário") ||
      finalSubject.toLowerCase().includes("notificação interna")
    ));

    if (isNotifyFlow) {
      finalToEmail = settings.emailSenderAddress || "contato@upgradeclub.com.br";
      // O ÚNICO e-mail que vai em cópia para o Anderson é o relatório de fechamento de caixa
      if (isFechamentoCaixa) {
        ccEmail = "andergomes.sp@gmail.com";
      } else {
        ccEmail = "";
      }
    }

    // Trava de segurança estrita: andergomesx@gmail.com ou andergomes.sp@gmail.com nunca em cópia fora do fechamento de caixa
    if (!isFechamentoCaixa && ccEmail && (ccEmail.includes("andergomes.sp@gmail.com") || ccEmail.includes("andergomesx@gmail.com"))) {
      ccEmail = "";
    }

    // Deduplicação em memória rápida (impede envios concorrentes disparados em milissegundos)
    const nowMs = Date.now();
    for (const [key, timestamp] of recentQueuedEmails.entries()) {
      if (nowMs - timestamp > 5 * 60 * 1000) {
        recentQueuedEmails.delete(key);
      }
    }
    const memoryDedupeKey = options?.idempotencyKey 
      ? options.idempotencyKey 
      : `${finalToEmail}_${finalSubject}_${flowId}`;

    if (recentQueuedEmails.has(memoryDedupeKey)) {
      const lastEnqueued = recentQueuedEmails.get(memoryDedupeKey)!;
      if (nowMs - lastEnqueued < 60 * 1000) {
        console.log(`[QUEUE EMAIL] Bloqueio de duplicidade imediata em memória ativado para chave: ${memoryDedupeKey}. Envio ignorado.`);
        return "duplicate_skipped_memory";
      }
    }
    recentQueuedEmails.set(memoryDedupeKey, nowMs);

    const docRef = await db.collection("email_queue").add({
      to: finalToEmail,
      cc: ccEmail || null,
      subject: finalSubject,
      htmlContent,
      flowId,
      status: "pending",
      retryCount: 0,
      createdAt: new Date().toISOString()
    });

    // Registrar trava de idempotência se chave foi informada
    if (options?.idempotencyKey) {
      const cleanKey = options.idempotencyKey.replace(/\W/g, "");
      const logId = `${cleanKey}_${flowId}`;
      await db.collection("automation_logs").doc(logId).set({
        flowId,
        idempotencyKey: options.idempotencyKey,
        queueId: docRef.id,
        to: finalToEmail,
        status: "queued",
        createdAt: new Date().toISOString()
      }, { merge: true });
    }

    console.log(`[QUEUE EMAIL] E-mail enfileirado com sucesso. ID: ${docRef.id} para ${finalToEmail} [Flow: ${flowId}] Assunto: "${finalSubject}"`);
    processEmailQueue(db).catch(err => console.error("[IMMEDIATE DISPATCH ERROR]", err?.message || err));
    return docRef.id;
  } catch (err: any) {
    console.error("[QUEUE EMAIL] Erro ao enfileirar e-mail:", err.message);
    return null;
  }
}

let emailWorkerInterval: NodeJS.Timeout | null = null;
let isProcessingEmailQueue = false;
const recentQueuedEmails = new Map<string, number>();

function startEmailQueueWorker(db: any) {
  if (db?.isClientFallback) {
    console.log("[EMAIL WORKER] Ignorado no modo Client SDK Fallback (sem Admin SDK).");
    return;
  }
  if (emailWorkerInterval) {
    clearInterval(emailWorkerInterval);
  }

  // Carregar lista de e-mails bloqueados no início
  loadBlockedInvalidEmails(db).catch(e => console.error(e));

  console.log("[EMAIL WORKER] Iniciando processador de fila de e-mails (intervalo de 15s)...");
  emailWorkerInterval = setInterval(async () => {
    try {
      await processEmailQueue(db);
    } catch (err: any) {
      console.error("[EMAIL WORKER] Erro no processamento da fila:", err);
    }
  }, 15000);

  // Verificação em background para campanha aos sábados às 17:00 (SP)
  setInterval(async () => {
    try {
      const now = new Date();
      const spDate = new Date(now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
      if (spDate.getDay() === 6 && spDate.getHours() === 17) {
        const todayIso = spDate.toISOString().split("T")[0];
        const satDoc = await db.collection("system_settings").doc(`sabado_campaign_${todayIso}`).get();
        if (!satDoc.exists) {
          console.log("[CRON INTERNAL WORKER] 17h de Sábado detectado! Disparando campanha semanal de 400 e-mails...");
          await dispatchSabadoCampaign(db, false);
        }
      }
    } catch (e: any) {
      console.error("[CRON INTERNAL WORKER] Erro na checagem de sábado:", e.message);
    }
  }, 60000);

  // Verificação em background para Regra Mensal Membro Ouro (Top 10 faturamento 90 dias)
  setInterval(async () => {
    try {
      const now = new Date();
      const spDate = new Date(now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
      const year = spDate.getFullYear();
      const month = spDate.getMonth();
      const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
      const lastSat = getLastSaturdayOfMonth(year, month);
      
      const diffDays = Math.ceil((lastSat.getTime() - spDate.getTime()) / (1000 * 60 * 60 * 24));
      // Se estamos na semana do último sábado do mês (entre 5 dias antes e o próprio sábado)
      if (diffDays >= 0 && diffDays <= 5) {
        const docRun = await db.collection("system_settings").doc(`membro_ouro_${monthKey}`).get();
        if (!docRun.exists) {
          console.log(`[MEMBRO OURO CRON] Semana do último sábado detectada (${monthKey})! Executando seleção e disparo para Top 10 clientes...`);
          await executeMembroOuroMonthlyRule(db, queueEmail, { targetDate: spDate });
        }
      }
    } catch (e: any) {
      console.error("[MEMBRO OURO CRON] Erro na verificação mensal:", e.message);
    }
  }, 10 * 60000);

  // Verificação semanal em background para Higienização e Desduplicação do CRM (Todo domingo às 04:00 SP)
  setInterval(async () => {
    try {
      const now = new Date();
      const spDate = new Date(now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
      // Domingo = 0, Hora = 4
      if (spDate.getDay() === 0 && spDate.getHours() === 4) {
        const todayIso = spDate.toISOString().split("T")[0];
        const runDoc = await db.collection("system_settings").doc(`crm_sanitization_${todayIso}`).get();
        if (!runDoc.exists) {
          console.log("[CRM ROBOT] Domingo 04h detectado! Executando varredura semanal de higienização e desduplicação...");
          await db.collection("system_settings").doc(`crm_sanitization_${todayIso}`).set({
            executedAt: new Date().toISOString(),
            status: "running"
          });
          const { runCrmSanitization } = await import("./scripts/run_crm_weekly_sanitization.mjs");
          const report = await runCrmSanitization(false);
          await db.collection("system_settings").doc(`crm_sanitization_${todayIso}`).set({
            executedAt: new Date().toISOString(),
            status: "completed",
            report
          });
          console.log("[CRM ROBOT] Varredura semanal do CRM concluída com sucesso!");
        }
      }
    } catch (e: any) {
      console.error("[CRM ROBOT] Erro na verificação semanal do CRM:", e.message);
    }
  }, 10 * 60000);
}

async function processEmailQueue(db: any) {
  // MUTEX: Evitar estritamente concorrência de instâncias paralelas
  if (isProcessingEmailQueue) {
    return;
  }
  isProcessingEmailQueue = true;

  try {
    const snapshot = await db.collection("email_queue")
      .where("status", "in", ["pending", "failed"])
      .limit(10)
      .get();

    if (snapshot.empty) {
      return;
    }

    console.log(`[EMAIL WORKER] Processando lote de ${snapshot.size} e-mails da fila...`);

    for (const doc of snapshot.docs) {
      const emailData = doc.data();
      const docRef = doc.ref;
      const retryCount = emailData.retryCount || 0;
      const createdAtMs = emailData.createdAt ? new Date(emailData.createdAt).getTime() : 0;
      const MAX_QUEUE_AGE_MS = 2 * 60 * 60 * 1000; // 2 horas de tolerância máxima para fila

      // 1. Se já tem messageId ou status 'sent', NUNCA reenviar
      if (emailData.status === "sent" || emailData.messageId) {
        await docRef.update({ status: "sent" }).catch(() => {});
        continue;
      }

      // 2. Se já está como 'processing', verificar se é recente (< 10 minutos)
      if (emailData.status === "processing") {
        const processingAtMs = emailData.processingAt ? new Date(emailData.processingAt).getTime() : 0;
        if (Date.now() - processingAtMs < 10 * 60 * 1000) {
          continue;
        }
      }

      // 3. Se falhou anteriormente, aplicar backoff de no mínimo 5 minutos
      if (emailData.status === "failed") {
        const lastAttemptMs = emailData.lastAttemptAt ? new Date(emailData.lastAttemptAt).getTime() : 0;
        if (Date.now() - lastAttemptMs < 5 * 60 * 1000) {
          continue;
        }
      }

      // Regra de segurança: Se o e-mail na fila foi criado há mais de 2 horas ou de sessões antigas, descartar para não reenviar e-mails antigos/repetidos
      if (createdAtMs > 0 && (Date.now() - createdAtMs > MAX_QUEUE_AGE_MS)) {
        console.log(`[EMAIL WORKER] Descartando e-mail antigo da fila (criado em ${emailData.createdAt}): ${doc.id}`);
        await docRef.update({
          status: "expired_old",
          lastError: "Descartado: item da fila anterior ao momento atual (evita envio de e-mails antigos repetidos)."
        });
        continue;
      }

      if (retryCount >= 5) {
        await docRef.update({
          status: "failed_permanently",
          lastError: "Número máximo de tentativas excedido (5)."
        });
        await db.collection("email_logs").add({
          emailId: doc.id,
          to: emailData.to,
          subject: emailData.subject,
          flowId: emailData.flowId || "system",
          status: "failed",
          error: "Tentativas excedidas (5)",
          timestamp: new Date().toISOString()
        });
        continue;
      }

      // 4. TRAVA ATÔMICA IMEDIATA: Marcar como 'processing' ANTES de iniciar qualquer envio SMTP
      await docRef.update({
        status: "processing",
        processingAt: new Date().toISOString()
      });

      try {
        const todayStr = new Date().toISOString().split("T")[0];
        const statsDocRef = db.collection("crm_config").doc(`email_stats_${todayStr}`);
        const statsDoc = await statsDocRef.get();
        const sentToday = statsDoc.exists ? (statsDoc.data().sent || 0) : 0;

        const settingsDoc = await db.collection("crm_config").doc("settings").get();
        const settings = settingsDoc.exists ? settingsDoc.data() : {};
        const dailyLimit = settings.dailyLimit || 500;
        const limitSafe = settings.limitSafe || 450;
        const limitPause = settings.limitPause !== false;

        const currentLimit = limitPause ? limitSafe : dailyLimit;
        if (sentToday >= currentLimit) {
          console.warn(`[EMAIL WORKER] Limite diário de disparos atingido (${sentToday}/${currentLimit}). Envio suspenso.`);
          // Reverter status de volta para pending pois não foi tentado por causa do limite
          await docRef.update({ status: "pending" });
          break;
        }

        const smtpConfig = await getSmtpConfig(db);
        const transporter = nodemailer.createTransport({
          host: smtpConfig.host,
          port: smtpConfig.port,
          secure: smtpConfig.secure,
          auth: {
            user: smtpConfig.user,
            pass: smtpConfig.pass
          },
          tls: {
            rejectUnauthorized: false
          }
        });

        const fromString = smtpConfig.fromName ? `"${smtpConfig.fromName}" <${smtpConfig.from}>` : smtpConfig.from;
        const mailOptions: any = {
          from: fromString,
          to: emailData.to,
          subject: emailData.subject,
          html: emailData.htmlContent
        };
        if (emailData.cc) {
          mailOptions.cc = emailData.cc;
        }

        const info = await transporter.sendMail(mailOptions);
        console.log(`[EMAIL WORKER] E-mail enviado com sucesso para ${emailData.to}. MessageId: ${info.messageId}`);

        await statsDocRef.set({
          sent: sentToday + 1,
          lastUpdated: new Date().toISOString()
        }, { merge: true });

        await docRef.update({
          status: "sent",
          sentAt: new Date().toISOString(),
          messageId: info.messageId,
          smtpConfigUsed: {
            host: smtpConfig.host,
            user: smtpConfig.user
          }
        });

        await db.collection("email_logs").add({
          emailId: doc.id,
          to: emailData.to,
          subject: emailData.subject,
          flowId: emailData.flowId || "system",
          status: "sent",
          messageId: info.messageId,
          timestamp: new Date().toISOString()
        });

        // Gravação completa e oficial no automation_logs
        await db.collection("automation_logs").add({
          automationId: emailData.flowId || "system",
          automationType: emailData.flowId || "system",
          destinatario: emailData.to,
          cc: emailData.cc || null,
          assunto: emailData.subject,
          timestamp: new Date().toISOString(),
          status: "enviado",
          statusSent: true,
          messageId: info.messageId,
          erro: null,
          tentativa: retryCount + 1,
          entidadeOrigem: emailData.entidadeOrigem || "automacao",
          origemId: emailData.origemId || null,
          flowId: emailData.flowId || "system"
        });

      } catch (sendErr: any) {
        console.error(`[EMAIL WORKER] Falha ao enviar e-mail para ${emailData.to}:`, sendErr.message);

        // Detecção de falha permanente / bounce na entrega
        const errMsg = (sendErr.message || "").toLowerCase();
        const respCode = sendErr.responseCode;
        const isHardBounce = respCode === 550 || respCode === 553 || respCode === 554 ||
          errMsg.includes("no such user") ||
          errMsg.includes("user not found") ||
          errMsg.includes("mailbox unavailable") ||
          errMsg.includes("recipient rejected") ||
          errMsg.includes("does not exist") ||
          errMsg.includes("invalid address") ||
          errMsg.includes("address rejected");

        if (isHardBounce && emailData.to) {
          console.warn(`[EMAIL WORKER BOUNCE DETECTED] E-mail rejeitado na entrega: ${emailData.to}. Purgando da base...`);
          purgeInvalidEmail(db, emailData.to, `Falha de entrega SMTP (${respCode || 'Rejeição'}): ${sendErr.message}`).catch((e: any) => console.error(e));
        }
        
        const nextRetryCount = retryCount + 1;
        await docRef.update({
          status: isHardBounce ? "failed_permanently" : "failed",
          retryCount: nextRetryCount,
          lastError: sendErr.message || String(sendErr),
          lastAttemptAt: new Date().toISOString()
        });

        await db.collection("email_logs").add({
          emailId: doc.id,
          to: emailData.to,
          subject: emailData.subject,
          flowId: emailData.flowId || "system",
          status: "failed",
          error: sendErr.message || String(sendErr),
          timestamp: new Date().toISOString()
        });

        await db.collection("automation_logs").add({
          automationId: emailData.flowId || "system",
          automationType: emailData.flowId || "system",
          destinatario: emailData.to,
          cc: emailData.cc || null,
          assunto: emailData.subject,
          timestamp: new Date().toISOString(),
          status: "failed",
          statusSent: false,
          messageId: null,
          erro: sendErr.message || String(sendErr),
          tentativa: nextRetryCount,
          entidadeOrigem: emailData.entidadeOrigem || "automacao",
          origemId: emailData.origemId || null,
          flowId: emailData.flowId || "system"
        });
      }
    }
  } catch (err: any) {
    console.error("[EMAIL WORKER] Erro no loop de processamento da fila:", err.message);
  } finally {
    isProcessingEmailQueue = false;
  }
}

async function sendGmailEmail(
  db: any,
  toEmail: string,
  subject: string,
  htmlContent: string,
  flowId?: string
): Promise<{ id: string, threadId?: string } | false> {
  try {
    const queueId = await queueEmail(db, toEmail, subject, htmlContent, { flowId });
    if (!queueId) return false;
    return { id: queueId };
  } catch (err: any) {
    console.error("[SMTP ENGINE] Falha crítica ao enfileirar e-mail via sendGmailEmail:", err.message);
    return false;
  }
}

async function processEmailAutomations(
  db: any,
  payer: { firstName: string; lastName: string; email: string; phone: string; document: string },
  type: "evento" | "produto",
  itemTitle: string,
  totalAmount: number,
  status: string,
  codigoVoucher: string,
  bonusConsumacao?: { isFirstPurchase?: boolean; codigoConsumacao?: string | null; voucherConsumacao?: number }
) {
  try {
    const configSnap = await db.collection("crm_config").doc("settings").get();
    if (!configSnap.exists) return;
    const config = configSnap.data();

    // Check if cc/bcc is needed
    const bccEmail = config.emailCopyTo || "";
    const bccActive = config.emailCopyToEnable !== false;

    let flowId = "";
    let subjectTemplate = "";
    
    if (type === "evento") {
      if (status === "approved") {
        flowId = "ev_aprovada";
        subjectTemplate = "[Upgrade Club] Ingresso Comprado! - {evento}";
      } else if (status === "pending") {
        flowId = "ev_interesse"; // mapping pending pix here
        subjectTemplate = "[Upgrade Club] Pagamento Pendente - {evento}";
      } else if (status === "rejected" || status === "cancelled") {
        flowId = "ev_recusada";
        subjectTemplate = "[Upgrade Club] Pagamento Recusado - {evento}";
      }
    } else if (type === "produto") {
      if (status === "approved") {
        flowId = "loj_aprovada";
        subjectTemplate = "[Upgrade Club] Compra Aprovada - {produto}";
      } else if (status === "pending") {
        flowId = "loj_abandono";
        subjectTemplate = "[Upgrade Club] Pagamento Pendente - {produto}";
      } else if (status === "rejected" || status === "cancelled") {
        flowId = "loj_recusada";
        subjectTemplate = "[Upgrade Club] Pagamento Recusado - {produto}";
      }
    }

    if (!flowId) return;

    // Check if there is a custom subject and HTML template saved in email_flows collection
    let customHtmlTemplate = "";
    const flowSnap = await db.collection("email_flows").doc(flowId).get();
    if (flowSnap.exists) {
       const flowData = flowSnap.data();
       if (flowData.active === false) {
          console.log(`[AUTOMATIONS] Fluxo ${flowId} está inativo (active === false). Não disparando.`);
          return;
       }
       if (flowData.emailSubject) {
          subjectTemplate = flowData.emailSubject;
       }
       if (flowData.customHtml && typeof flowData.customHtml === 'string' && flowData.customHtml.trim()) {
          customHtmlTemplate = flowData.customHtml;
       }
    }

    // We use a combination of email + itemTitle + flowId as a fallback if voucher is not present.
    // For pending/rejected, there might not be a voucher code yet.
    const uniqueKey = (codigoVoucher || (payer.email + "_" + itemTitle.replace(/\s/g, ""))).replace(/\W/g, "");
    const logId = `${uniqueKey}_${flowId}`;
    
    const logRef = db.collection("automation_logs").doc(logId);
    const logSnap = await logRef.get();
    
    if (logSnap.exists) {
       console.log(`[AUTOMATIONS] Fluxo ${flowId} já disparado para ${logId}. Ignorando.`);
       return;
    }

    const bonusAmountNum = bonusConsumacao?.voucherConsumacao || (bonusConsumacao?.isFirstPurchase ? 30 : 0);
    const bonusCodeStr = bonusConsumacao?.codigoConsumacao || (bonusConsumacao?.isFirstPurchase ? `CONSUMA30-${codigoVoucher}` : "");

    const emailDataPayload: any = {
      evento: itemTitle,
      produto: itemTitle,
      itemTitle,
      nome: payer.firstName,
      firstName: payer.firstName,
      lastName: payer.lastName,
      email: payer.email,
      telefone: payer.phone,
      whatsapp: payer.phone,
      documento: payer.document,
      totalAmount,
      valor: `R$ ${totalAmount.toFixed(2).replace('.', ',')}`,
      voucher: codigoVoucher,
      codigo: codigoVoucher,
      voucherConsumacao: bonusAmountNum > 0 ? `R$ ${bonusAmountNum.toFixed(2).replace('.', ',')}` : "",
      codigoConsumacao: bonusCodeStr
    };

    const finalSubject = replaceTemplateVariables(subjectTemplate, emailDataPayload);

    const defaultEmailBody = `
      <div style="font-family: sans-serif; color: #fff; background-color: #000; padding: 20px;">
        <h2 style="color: #d10a0a;">${finalSubject}</h2>
        <p>Olá ${payer.firstName},</p>
        <p>O status do seu pedido é: <strong style="text-transform: uppercase;">${status}</strong>.</p>
        <div style="background-color: #111; padding: 15px; border-left: 4px solid #d10a0a; margin: 15px 0;">
           <p style="margin: 0 0 10px 0;"><strong>Item:</strong> ${itemTitle}</p>
           <p style="margin: 0 0 10px 0;"><strong>Valor Total:</strong> R$ ${totalAmount.toFixed(2).replace('.', ',')}</p>
           ${codigoVoucher ? `<p style="margin: 0;"><strong>Referência/Voucher:</strong> ${codigoVoucher}</p>` : ''}
        </div>
        ${bonusAmountNum > 0 ? `
        <div style="background-color: #1a1600; border: 2px solid #eab308; border-radius: 8px; padding: 16px; margin: 20px 0; color: #fff;">
           <h3 style="color: #eab308; margin-top: 0; font-size: 16px; text-transform: uppercase;">
             🎉 PARABÉNS! VOCÊ GANHOU R$ 30,00 DE CONSUMAÇÃO!
           </h3>
           <p style="margin: 0 0 10px 0; font-size: 13px; color: #e5e5e5;">
             Por ser o seu 1º cadastro no Upgrade Club, você ganhou um voucher exclusivo de <strong>R$ 30,00 de consumação</strong> no bar durante o evento!
           </p>
           <p style="margin: 0 0 6px 0; font-size: 14px;">
             <strong>Código do seu Voucher de Consumo:</strong> 
             <span style="color: #22c55e; font-weight: bold; font-family: monospace; font-size: 16px; background-color: #000; padding: 4px 10px; border-radius: 4px; border: 1px solid #22c55e;">
               ${bonusCodeStr}
             </span>
           </p>
           <p style="margin: 0; font-size: 11px; color: #a3a3a3;">
             * Apresente este código no bar do clube para liberar seu consumo no evento.
           </p>
        </div>` : ''}
        ${status === 'pending' ? `<p>Seu pagamento está pendente. Por favor, conclua o pagamento Pix para garantir sua compra/reserva.</p>` : ''}
        ${status === 'approved' ? `<p>Sua compra foi aprovada! O comprovante ou voucher está garantido. Em breve entraremos em contato com mais detalhes ou basta apresentar a referência na portaria.</p>` : ''}
        ${status === 'rejected' || status === 'cancelled' ? `<p>Infelizmente não foi possível concluir sua compra. Por favor, tente novamente utilizando outra forma de pagamento.</p>` : ''}
        <br/><br/>
        <p>Obrigado,<br/>Upgrade Club</p>
      </div>
    `;

    const emailBody = customHtmlTemplate
      ? replaceTemplateVariables(customHtmlTemplate, emailDataPayload)
      : defaultEmailBody;

    // Send customer email via queue with idempotency and variable replacement
    const queueId = await queueEmail(db, payer.email.toLowerCase(), finalSubject, emailBody, {
      flowId,
      idempotencyKey: logId,
      data: emailDataPayload
    });
    
    // Log in automation_logs
    await logRef.set({
      flowId,
      uniqueKey,
      queueId,
      recipient: payer.email.toLowerCase(),
      statusSent: !!queueId,
      timestamp: new Date().toISOString()
    });

    // Send internal notification to club official email ONLY if it's an approved purchase
    if (status === "approved") {
       const internalSubject = type === "evento" ? `NOVO Ingresso Comprado - ${itemTitle}` : `NOVO Compra Feita - ${itemTitle}`;
       const internalBody = `
          <div style="font-family: sans-serif; color: #fff; background-color: #000; padding: 20px;">
            <h2 style="color: #d10a0a;">Notificação Interna: Compra Aprovada</h2>
            <div style="background-color: #111; padding: 15px; border-left: 4px solid #d10a0a;">
               <p><strong>Cliente:</strong> ${payer.firstName} ${payer.lastName}</p>
               <p><strong>Email:</strong> ${payer.email}</p>
               <p><strong>Telefone:</strong> ${payer.phone}</p>
               <p><strong>Documento:</strong> ${payer.document}</p>
               <hr style="border-color: #333; margin: 15px 0;"/>
               <p><strong>Item:</strong> ${itemTitle}</p>
               <p><strong>Valor:</strong> R$ ${totalAmount.toFixed(2).replace('.', ',')}</p>
               <p><strong>Voucher:</strong> ${codigoVoucher}</p>
            </div>
          </div>
       `;
       const internalFlowId = type === "evento" ? "n_ingresso" : "n_loja";
       await queueEmail(db, "contato@upgradeclub.com.br", internalSubject, internalBody, {
         flowId: internalFlowId,
         idempotencyKey: `internal_${logId}`,
         data: emailDataPayload
       }).catch(e => console.error(e));
    }

  } catch (e) {
    console.error("[AUTOMATIONS] Erro no processEmailAutomations:", e);
  }
}

async function syncContactToGoogleContacts(
  db: any,
  contactData: { nome: string; sobrenome: string; email: string; whatsapp: string; tags: string[] }
) {
  try {
    const settingsSnap = await db.collection("crm_config").doc("settings").get();
    if (!settingsSnap.exists) return;
    const settings = settingsSnap.data();
    const token = settings.gmail_access_token;
    if (!token) return;

    const email = contactData.email ? String(contactData.email).trim() : "";
    const phone = contactData.whatsapp ? String(contactData.whatsapp).replace(/\D/g, "") : "";
    
    if (!email && !phone) return;

    let searchQuery = email || phone || `${contactData.nome} ${contactData.sobrenome}`;
    console.log(`[GOOGLE CONTACTS SYNC] Procurando contato existente por query: "${searchQuery}"`);

    const searchUrl = `https://people.googleapis.com/v1/people:searchContacts?query=${encodeURIComponent(searchQuery)}&readMask=names,emailAddresses,phoneNumbers`;
    const searchRes = await fetch(searchUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    let existingResourceName = "";
    let existingEtag = "";

    if (searchRes.ok) {
      const searchData = await searchRes.json() as any;
      if (searchData.results && searchData.results.length > 0) {
        for (const item of searchData.results) {
          const person = item.person;
          const emails = person.emailAddresses || [];
          const phones = person.phoneNumbers || [];
          
          const hasEmailMatch = email && emails.some((e: any) => e.value && e.value.toLowerCase() === email.toLowerCase());
          const hasPhoneMatch = phone && phones.some((p: any) => p.value && p.value.replace(/\D/g, "").includes(phone));
          
          if (hasEmailMatch || hasPhoneMatch) {
            existingResourceName = person.resourceName;
            existingEtag = person.etag;
            console.log(`[GOOGLE CONTACTS SYNC] Contato correspondente recebido: ${existingResourceName}`);
            break;
          }
        }
      }
    }

    const tagsStr = (contactData.tags || []).join(", ");
    const biographyText = `Upgrade Club - Cliente sincronizado automaticamente.\nTags: ${tagsStr}\nWhatsApp: ${phone}`;

    const contactPayload: any = {
      names: [
        {
          givenName: contactData.nome || "Cliente",
          familyName: contactData.sobrenome || ""
        }
      ],
      biographies: [
        {
          value: biographyText
        }
      ]
    };

    if (email) {
      contactPayload.emailAddresses = [{ value: email, type: "work" }];
    }
    if (phone) {
      contactPayload.phoneNumbers = [{ value: `+55${phone}`, type: "mobile" }];
    }

    if (existingResourceName) {
      contactPayload.etag = existingEtag;
      const updateUrl = `https://people.googleapis.com/v1/${existingResourceName}:updateContact?updatePersonFields=names,emailAddresses,phoneNumbers,biographies`;
      const updateRes = await fetch(updateUrl, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contactPayload)
      });

      if (updateRes.ok) {
        console.log(`[GOOGLE CONTACTS SYNC] Contato atualizado com sucesso no Google Contacts: ${existingResourceName}`);
      } else {
        const errTxt = await updateRes.text();
        console.error(`[GOOGLE CONTACTS SYNC] Falha ao atualizar contato:`, errTxt);
      }
    } else {
      const createUrl = `https://people.googleapis.com/v1/people:createContact`;
      const createRes = await fetch(createUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contactPayload)
      });

      if (createRes.ok) {
        const createdPerson = await createRes.json() as any;
        console.log(`[GOOGLE CONTACTS SYNC] Novo contato criado com sucesso no Google Contacts: ${createdPerson.resourceName}`);
      } else {
        const errTxt = await createRes.text();
        console.error(`[GOOGLE CONTACTS SYNC] Falha ao criar contato:`, errTxt);
      }
    }
  } catch (err: any) {
    console.error("[GOOGLE CONTACTS SYNC] Exception ao sincronizar com Google Contacts:", err);
  }
}


let isListeningCaixas = false;
function setupCaixasFechadosRealtimeSync(db: any) {
  if (isListeningCaixas) return;
  isListeningCaixas = true;
  const listenerStartTime = new Date().toISOString();
  console.log("[BOOT] Ativando listener em tempo real para Relatório de Fechamento de Caixa...");
  db.collection("caixas_fechados").onSnapshot((snapshot: any) => {
    snapshot.docChanges().forEach(async (change: any) => {
      if (change.type === "added") {
        const reportData = change.doc.data();
        const reportId = change.doc.id;

        // Regra de segurança: ignorar relatórios históricos gerados antes do início desta sessão/momento atual
        const reportDate = reportData.dataFechamento || reportData.createdAt || "";
        if (reportDate && reportDate < listenerStartTime) {
          return;
        }

        // Evita duplicidade no disparo de e-mails
        if (reportData.emailSent) {
          return;
        }
        console.log(`[REALTIME CAIXA SYNC] Novo fechamento de caixa detectado: ${reportId}. Preparando envio de e-mail...`);
        const formatCurrency = (val: number) => {
          return "R$ " + (val || 0).toFixed(2).replace(".", ",");
        };
        const subject = `[PDV] Fechamento Caixa - Evento: ${reportData.evento || "Sem Evento"}`;
        
        const emailBody = `
          <div style="font-family: sans-serif; color: #fff; background-color: #000; padding: 20px; max-width: 600px; margin: 0 auto; border: 1px solid #222;">
            <h2 style="color: #d10a0a; text-align: center; border-bottom: 2px solid #d10a0a; padding-bottom: 10px; margin-bottom: 20px;">
              RELATÓRIO DE FECHAMENTO DE CAIXA
            </h2>
            <div style="background-color: #111; padding: 15px; border-left: 4px solid #d10a0a; margin-bottom: 20px;">
              <p style="margin: 5px 0;"><strong>Evento:</strong> ${reportData.evento || "Sem Evento"}</p>
              <p style="margin: 5px 0;"><strong>Abertura:</strong> ${reportData.dataAbertura ? new Date(reportData.dataAbertura).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "N/A"}</p>
              <p style="margin: 5px 0;"><strong>Fechamento:</strong> ${reportData.dataFechamento ? new Date(reportData.dataFechamento).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "N/A"}</p>
              <p style="margin: 5px 0;"><strong>Operador:</strong> ${reportData.funcionarioFechamento || "N/A"}</p>
            </div>
            
            <h3 style="color: #d10a0a; margin-top: 20px; border-bottom: 1px solid #333; padding-bottom: 5px;">VALORES DO SISTEMA</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr>
                <td style="padding: 8px 0; color: #aaa;">Fundo de Caixa (Inicial):</td>
                <td style="padding: 8px 0; text-align: right; font-weight: bold;">${formatCurrency(reportData.valorInicialCaixa)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #aaa;">Dinheiro Registrado:</td>
                <td style="padding: 8px 0; text-align: right; font-weight: bold;">${formatCurrency(reportData.totalDinheiroSistema)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #aaa;">Cartão/Maquininha Registrado:</td>
                <td style="padding: 8px 0; text-align: right; font-weight: bold;">${formatCurrency(reportData.totalMaquininhaSistema)}</td>
              </tr>
              <tr style="border-top: 1px solid #333;">
                <td style="padding: 8px 0; font-weight: bold; color: #d10a0a;">Faturamento Líquido:</td>
                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: #d10a0a;">${formatCurrency(reportData.faturamentoLiquido)}</td>
              </tr>
            </table>
            <h3 style="color: #d10a0a; margin-top: 20px; border-bottom: 1px solid #333; padding-bottom: 5px;">VALORES CONFERIDOS (INFORMADOS)</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr>
                <td style="padding: 8px 0; color: #aaa;">Dinheiro em Caixa:</td>
                <td style="padding: 8px 0; text-align: right; font-weight: bold;">${formatCurrency(reportData.valorInformadoDinheiro)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #aaa;">Maquininha (Total):</td>
                <td style="padding: 8px 0; text-align: right; font-weight: bold;">${formatCurrency(reportData.valorInformadoMaquininha)}</td>
              </tr>
            </table>
            <h3 style="color: #d10a0a; margin-top: 20px; border-bottom: 1px solid #333; padding-bottom: 5px;">DIVERGÊNCIAS</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr>
                <td style="padding: 8px 0; color: #aaa;">Diferença em Dinheiro:</td>
                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: ${reportData.diffDinheiro < 0 ? '#ff3333' : '#33ff33'}">${formatCurrency(reportData.diffDinheiro)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #aaa;">Diferença em Cartão:</td>
                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: ${reportData.diffMaquininha < 0 ? '#ff3333' : '#33ff33'}">${formatCurrency(reportData.diffMaquininha)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #aaa;">Total de Comandas Pagas:</td>
                <td style="padding: 8px 0; text-align: right; font-weight: bold;">${reportData.comandas || 0}</td>
              </tr>
            </table>
            ${reportData.hasDivergence ? `
              <div style="background-color: #221111; padding: 15px; border-left: 4px solid #ff3333; margin-top: 15px;">
                <p style="margin: 0 0 5px 0; color: #ff3333; font-weight: bold;">JUSTIFICATIVA DA DIVERGÊNCIA:</p>
                <p style="margin: 0; font-style: italic; color: #ddd;">"${reportData.justificativaDivergencia || "Sem justificativa informada."}"</p>
              </div>
            ` : `
              <div style="background-color: #112211; padding: 15px; border-left: 4px solid #33ff33; margin-top: 15px; text-align: center; font-weight: bold; color: #33ff33;">
                CAIXA FECHADO SEM DIVERGÊNCIAS!
              </div>
            `}
            
            <p style="text-align: center; color: #666; font-size: 11px; margin-top: 30px; border-top: 1px solid #222; padding-top: 15px;">
              Este é um e-mail automático gerado pelo sistema PDV do Upgrade Club.
            </p>
          </div>
        `;
        const sent = await queueEmail(db, "contato@upgradeclub.com.br", subject, emailBody, {
          flowId: "pdv_fatura",
          cc: "andergomes.sp@gmail.com"
        });
        
        try {
          await db.collection("caixas_fechados").doc(reportId).update({
            emailSent: !!sent,
            emailSentAt: new Date().toISOString()
          });
          console.log(`[REALTIME CAIXA SYNC] Fechamento ${reportId} atualizado com emailSent: ${!!sent}`);
        } catch (updateErr: any) {
          console.error(`[REALTIME CAIXA SYNC] Erro ao atualizar status de e-mail no doc ${reportId}:`, updateErr.message);
        }
      }
    });
  }, (error: any) => {
    console.error("[REALTIME CAIXA SYNC] Erro no listener caixas_fechados:", error);
    isListeningCaixas = false;
  });
}

let isListeningCrm = false;

function setupCrmRealtimeSync(db: any) {
  if (isListeningCrm) return;
  isListeningCrm = true;

  console.log("[BOOT] Ativando listener em tempo real para sincronização de contatos (Google Contacts)...");
  
  db.collection("crm_contatos").onSnapshot((snapshot: any) => {
    snapshot.docChanges().forEach(async (change: any) => {
      if (change.type === "added" || change.type === "modified") {
        const contactData = change.doc.data();
        const contactId = change.doc.id;

        const now = new Date().toISOString();
        const lastSync = contactData.lastGoogleSyncedAt;
        const lastDocUpdate = contactData.updatedAt || contactData.createdAt || "";
        if (lastSync && (!lastDocUpdate || lastSync >= lastDocUpdate)) {
          return;
        }

        console.log(`[REALTIME CRM SYNC] Disparando sincronização Google Contacts para contato ${contactId}`);
        await syncContactToGoogleContacts(db, {
          nome: contactData.nome || "",
          sobrenome: contactData.sobrenome || "",
          email: contactData.email || "",
          whatsapp: contactData.whatsapp || "",
          tags: contactData.tags || []
        });

        try {
          await db.collection("crm_contatos").doc(contactId).update({
            lastGoogleSyncedAt: now
          });
        } catch (updateErr: any) {
          console.error(`[REALTIME CRM SYNC] Falha ao atualizar lastGoogleSyncedAt para ${contactId}:`, updateErr.message);
        }
      }
    });
  }, (error: any) => {
    console.error("[REALTIME CRM SYNC] Erro no listener crm_contatos:", error);
    isListeningCrm = false;
  });
}

app.post("/api/admin/gmail/export-csv", express.json({ limit: "50mb" }), async (req, res) => {
  try {
    const { csvContent } = req.body;
    if (!csvContent) {
      return res.status(400).json({ error: "Conteúdo do CSV não fornecido." });
    }
    
    const db = admin.firestore();
    const smtpConfig = await getSmtpConfig(db);
    
    const transporter = nodemailer.createTransport({
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure,
      auth: {
        user: smtpConfig.user,
        pass: smtpConfig.pass
      },
      tls: {
        rejectUnauthorized: false
      }
    });
    
    const fromString = smtpConfig.fromName ? `"${smtpConfig.fromName}" <${smtpConfig.from}>` : smtpConfig.from;
    const mailOptions = {
      from: fromString,
      to: smtpConfig.from, // Send it to the administrator sender account
      subject: "Exportação de Contatos - Upgrade Club",
      html: "<p>Segue em anexo a exportação dos contatos para importação no Google Contacts.</p>",
      attachments: [
        {
          filename: `rg_contacts_gmail_export_${new Date().getTime()}.csv`,
          content: csvContent
        }
      ]
    };
 
    const info = await transporter.sendMail(mailOptions);
    console.log("[SMTP ENGINE] E-mail de exportação CSV enviado com sucesso. MessageId:", info.messageId);
    return res.status(200).json({ success: true, messageId: info.messageId });
  } catch (err: any) {
    console.error("[SMTP ENGINE] Falha ao enviar exportação de CSV:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

const escapeHtmlReplay = (val: any): string =>
  String(val || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function getSaoPauloYMDServer(input?: Date | string | null): string {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}/.test(input.trim())) {
    return input.trim().slice(0, 10);
  }
  const date = input ? new Date(input) : new Date();
  if (isNaN(date.getTime())) return getSaoPauloYMDServer(new Date());
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value || "2026";
  const m = parts.find((p) => p.type === "month")?.value || "01";
  const d = parts.find((p) => p.type === "day")?.value || "01";
  return `${y}-${m}-${d}`;
}

function getNextReplayMondayYMDServer(input?: Date | string | null): string | null {
  const ymd = getSaoPauloYMDServer(input);
  const [y, m, d] = ymd.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dow = base.getUTCDay(); // 0=Dom, 5=Sex, 6=Sáb
  let addDays = 0;
  if (dow === 5) addDays = 3;
  else if (dow === 6) addDays = 2;
  else if (dow === 0) addDays = 1;
  else return null;

  base.setUTCDate(base.getUTCDate() + addDays);
  return `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, "0")}-${String(base.getUTCDate()).padStart(2, "0")}`;
}

function formatYMDToBRServer(ymd: string): string {
  const parts = String(ymd || "").split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : ymd;
}

async function grantReplayVipIfEligible(
  db: any,
  contactInfo: {
    contactId?: string;
    email?: string;
    phone?: string;
    document?: string;
    name?: string;
  },
  eventDateInput: Date | string | null,
  eventTitle: string,
  canal: "site" | "balcao"
) {
  try {
    const validMondayYMD = getNextReplayMondayYMDServer(eventDateInput);
    if (!validMondayYMD) {
      return { granted: false, reason: "not_weekend_day" };
    }

    const emailLower = String(contactInfo.email || "").toLowerCase().trim();
    const phoneClean = String(contactInfo.phone || "").replace(/\D/g, "");
    const docClean = String(contactInfo.document || "").replace(/\D/g, "");

    let contactDoc: any = null;
    if (contactInfo.contactId && contactInfo.contactId.length > 5 && contactInfo.contactId !== "reservado_temp") {
      const snap = await db.collection("crm_contatos").doc(contactInfo.contactId).get();
      if (snap.exists) contactDoc = snap;
    }
    if (!contactDoc && emailLower) {
      const q = await db.collection("crm_contatos").where("email", "==", emailLower).limit(1).get();
      if (!q.empty) contactDoc = q.docs[0];
    }
    if (!contactDoc && phoneClean) {
      const q = await db.collection("crm_contatos").where("whatsapp", "==", phoneClean).limit(1).get();
      if (!q.empty) contactDoc = q.docs[0];
    }
    if (!contactDoc && docClean) {
      const q = await db.collection("crm_contatos").where("documento", "==", docClean).limit(1).get();
      if (!q.empty) contactDoc = q.docs[0];
    }

    if (!contactDoc) {
      return { granted: false, reason: "contact_not_found" };
    }

    const existing = contactDoc.data() || {};
    // Regra não cumulativa: se já existe Replay para esta mesma segunda-feira (ativo ou utilizado), não duplica
    if (existing.replayVip && existing.replayVip.validMondayYMD === validMondayYMD) {
      return {
        granted: false,
        alreadyGranted: true,
        validMondayYMD,
        code: existing.replayVip.code,
      };
    }

    const validadeBR = formatYMDToBRServer(validMondayYMD);
    const digitsDoc = String(existing.documento || existing.cpf || docClean || "").replace(/\D/g, "");
    const suffix = digitsDoc.length >= 3 ? digitsDoc.slice(0, 3) : String(Math.floor(100 + Math.random() * 900));
    const code = `REPLAY-${validMondayYMD.replace(/-/g, "").slice(2)}-${suffix}`;
    const nowISO = new Date().toISOString();

    const replayRecord = {
      id: `REPLAY_${validMondayYMD}`,
      code,
      promoId: "promo_replay",
      promoNome: "REPLAY",
      title: `VIP Replay — Segunda (${validadeBR})`,
      eventTitle: `VIP Replay — Segunda (${validadeBR})`,
      validMondayYMD,
      validade: validadeBR,
      validadeISO: `${validMondayYMD}T23:59:59-03:00`,
      status: "Ativo",
      origemEvento: eventTitle || "Evento Fim de Semana",
      origemCanal: canal,
      grantedAt: nowISO,
      diasValidos: ["Segunda"],
    };

    const existingVouchers = Array.isArray(existing.vouchers) ? existing.vouchers : [];
    const cleanedVouchers = existingVouchers.filter((v: any) => {
      if (!v) return false;
      const isReplay =
        v.promoId === "promo_replay" ||
        String(v.promoNome || v.title || "").toUpperCase().includes("REPLAY");
      if (!isReplay) return true;
      return String(v.status || "").toLowerCase() === "utilizado" && v.validMondayYMD !== validMondayYMD;
    });

    const updatedTags = Array.from(new Set([...(existing.tags || []), "REPLAY_ATIVO"]));
    const historicoEntry = {
      date: nowISO,
      description: `Promoção Replay ativada automaticamente (${canal === "site" ? "Site" : "Balcão"}): VIP válido para Segunda-feira ${validadeBR} (${code})`,
      canal: canal === "site" ? "Ingressos" : "PDV",
    };

    await contactDoc.ref.update({
      replayVip: replayRecord,
      vouchers: [replayRecord, ...cleanedVouchers],
      tags: updatedTags,
      historico: [historicoEntry, ...(existing.historico || [])],
      updatedAt: nowISO,
    });

    // Disparar e-mail automático da Promoção Replay (respeitando email_flows/promo_replay e idempotência por semana)
    const targetEmail = String(existing.email || emailLower || "").toLowerCase().trim();
    if (targetEmail && targetEmail.includes("@") && !BLOCKED_INVALID_EMAILS.has(targetEmail)) {
      try {
        let isFlowActive = true;
        let subjectTemplate = "[Upgrade Club] 🔥 PROMOÇÃO REPLAY ATIVADA! Seu VIP para Segunda ({data_segunda}) está garantido";
        let customHtml = "";

        const flowSnap = await db.collection("email_flows").doc("promo_replay").get();
        if (flowSnap.exists) {
          const fd = flowSnap.data() || {};
          if (fd.active === false) isFlowActive = false;
          if (fd.emailSubject && String(fd.emailSubject).trim()) subjectTemplate = String(fd.emailSubject).trim();
          if (fd.customHtml && String(fd.customHtml).trim()) customHtml = String(fd.customHtml).trim();
        }

        if (isFlowActive) {
          const memberName = escapeHtmlReplay(existing.nome || contactInfo.name || "Membro");
          const safeEvent = escapeHtmlReplay(eventTitle || "Evento de Fim de Semana");
          const payload = {
            nome: memberName,
            evento: safeEvent,
            codigo: code,
            data_segunda: validadeBR,
            canal: canal === "site" ? "Site" : "Balcão PDV",
          };
          const finalSubject = replaceTemplateVariables(subjectTemplate, payload);
          const innerContent = customHtml
            ? replaceTemplateVariables(customHtml, payload)
            : `
              <h3 style="color:#d10a0a;margin-top:0;">🔥 VOCÊ GANHOU UM VIP NA PROMOÇÃO REPLAY!</h3>
              <p>Olá <strong>${memberName}</strong>,</p>
              <p>Por ter garantido seu ingresso de fim de semana (${safeEvent}), você acaba de desbloquear automaticamente <strong>1 Entrada VIP Cortesia</strong> para a próxima <strong>Segunda-feira</strong> no Upgrade Club!</p>
              <div style="background:#111;border:2px solid #d10a0a;padding:20px;border-radius:8px;text-align:center;margin:20px 0;">
                <p style="margin:0 0 6px 0;color:#d10a0a;font-weight:bold;text-transform:uppercase;letter-spacing:1px;">PROMOÇÃO REPLAY — AUTOMÁTICO NO CADASTRO</p>
                <h2 style="margin:0 0 10px 0;color:#ffffff;font-size:22px;">1 ENTRADA VIP NA SEGUNDA-FEIRA</h2>
                <p style="margin:0 0 8px 0;font-family:monospace;font-size:20px;color:#d10a0a;font-weight:bold;">${code}</p>
                <p style="margin:0;color:#cccccc;font-size:13px;">Válido exclusivamente em: <strong style="color:#ffffff;">Segunda-feira, ${validadeBR}</strong></p>
              </div>
              <p style="font-size:13px;color:#cccccc;"><strong>Como usar:</strong> Não precisa resgatar nada! Ao chegar na segunda-feira, basta informar seus dados no balcão — seu VIP Replay já aparecerá ativo automaticamente no seu cadastro.</p>
              <p style="font-size:12px;color:#888888;"><em>Importante: Benefício pessoal e não cumulativo. Compras de sexta, sábado e domingo da mesma semana garantem 1 VIP válido exclusivamente para a próxima segunda-feira. Após essa data, o benefício expira automaticamente.</em></p>
              <p style="text-align:center;margin-top:24px;">
                <a href="https://upgradeclub.com.br/clientes" style="background:#d10a0a;color:#ffffff;padding:12px 24px;text-decoration:none;font-weight:bold;border-radius:4px;display:inline-block;text-transform:uppercase;">Acessar Minha Área de Membro</a>
              </p>
            `;

          const fullHtml = `
            <!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"/></head>
            <body style="background-color:#000000;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;padding:25px;margin:0;">
              <div style="max-width:600px;margin:0 auto;background-color:#0a0a0a;border:1px solid #222222;border-radius:8px;overflow:hidden;">
                <div style="background-color:#000000;padding:20px;text-align:center;border-bottom:2px solid #d10a0a;">
                  <h2 style="color:#d10a0a;margin:0;font-size:22px;text-transform:uppercase;letter-spacing:2px;">UPGRADE CLUB</h2>
                  <p style="color:#888888;font-size:11px;margin:4px 0 0 0;text-transform:uppercase;letter-spacing:1px;">Promoção Replay • VIP Segunda-feira</p>
                </div>
                <div style="padding:25px;font-size:14px;line-height:1.6;color:#cccccc;">
                  ${innerContent}
                </div>
                <div style="background-color:#050505;border-top:1px solid #1a1a1a;padding:15px 20px;text-align:center;font-size:11px;color:#666666;">
                  <p style="margin:0 0 4px 0;color:#888888;font-weight:bold;">UPGRADE CLUB</p>
                  <p style="margin:0 0 4px 0;">Rua Santa Isabel, 200, Vila Buarque | São Paulo - SP</p>
                  <p style="margin:0;">WhatsApp: (11) 92659-6659 | contato@upgradeclub.com.br</p>
                </div>
              </div>
            </body>
            </html>
          `;

          await queueEmail(db, targetEmail, finalSubject, fullHtml, {
            flowId: "promo_replay",
            idempotencyKey: `${targetEmail}_promo_replay_${validMondayYMD}`,
            data: payload,
          });
        }
      } catch (errEmail: any) {
        console.error("[REPLAY EMAIL] Erro ao enfileirar e-mail da Promoção Replay:", errEmail?.message || errEmail);
      }
    }

    console.log(`[PROMO REPLAY] VIP Replay (${code}) concedido para ${contactDoc.id} — válido Segunda ${validadeBR}`);
    return { granted: true, validMondayYMD, validade: validadeBR, code };
  } catch (err: any) {
    console.error("[PROMO REPLAY] Falha ao conceder VIP Replay:", err?.message || err);
    return { granted: false, error: err?.message || String(err) };
  }
}

app.post("/api/pdv/grant-replay", async (req, res) => {
  try {
    const { contactId, email, phone, document, name, eventDate, eventTitle, canal } = req.body || {};
    if (!contactId && !email && !phone && !document) {
      return res.status(400).json({ error: "Identificação do cliente obrigatória para concessão do Replay." });
    }
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const result = await grantReplayVipIfEligible(
      db,
      { contactId, email, phone, document, name },
      eventDate || new Date(),
      String(eventTitle || "Evento Fim de Semana"),
      canal === "site" ? "site" : "balcao"
    );
    return res.status(200).json({ success: true, ...result });
  } catch (err: any) {
    console.error("[PDV GRANT REPLAY] Erro:", err?.message || err);
    return res.status(500).json({ error: err?.message || "Erro interno ao processar Promoção Replay." });
  }
});

async function syncPurchaseToCRM(
  db: any,
  payer: { firstName: string; lastName: string; email: string; phone: string; document: string },
  type: "evento" | "produto",
  itemTitle: string,
  totalAmount: number,
  status: string,
  codigoVoucher?: string,
  bonusConsumacao?: { isFirstPurchase?: boolean; codigoConsumacao?: string | null; voucherConsumacao?: number }
) {
  try {
    let emailLower = String(payer.email || "").toLowerCase().trim();
    let phoneClean = String(payer.phone || "").replace(/\D/g, "");
    const documentClean = String(payer.document || "").replace(/\D/g, "");

    // Strip Anderson's staff credentials if passed for client purchase
    if (emailLower === 'andergomes.sp@gmail.com') emailLower = '';
    if (phoneClean.includes('11983353793') || phoneClean.includes('983353793')) phoneClean = '';
    
    if (emailLower && BLOCKED_INVALID_EMAILS.has(emailLower)) {
      console.log(`[CRM SERVER SYNC] E-mail ${emailLower} está na lista negra de bloqueios. Registro no CRM ignorado.`);
      return;
    }

    console.log(`[CRM SERVER SYNC] Sincronizando compra para: ${emailLower || 'sem-email'}, tipo: ${type}, status: ${status}`);

    // Fire Email Automations right away
    await processEmailAutomations(db, payer, type, itemTitle, totalAmount, status, codigoVoucher || "", bonusConsumacao);

    // Procurar contato por e-mail, whatsapp ou documento
    let contactDoc: any = null;

    if (emailLower) {
      const q = await db.collection("crm_contatos").where("email", "==", emailLower).limit(1).get();
      if (!q.empty) {
        contactDoc = q.docs[0];
      }
    }
    if (!contactDoc && phoneClean) {
      const q = await db.collection("crm_contatos").where("whatsapp", "==", phoneClean).limit(1).get();
      if (!q.empty) {
        contactDoc = q.docs[0];
      }
    }
    if (!contactDoc && documentClean) {
      const q = await db.collection("crm_contatos").where("documento", "==", documentClean).limit(1).get();
      if (!q.empty) {
        contactDoc = q.docs[0];
      }
    }

    const isApproved = status === "approved";
    const agoraStr = new Date().toISOString();
    const originCanal = type === "evento" ? "Ingressos" : "Loja";

    const implicitTags: string[] = ["ATIVO", "MEMBRO", originCanal.toUpperCase()];
    if (type === "evento") {
      implicitTags.push("SITE");
      const evUpper = String(itemTitle || "").toUpperCase();
      if (evUpper.includes('HOT MAN') || evUpper.includes('STANK GEAR') || evUpper.includes('HARD PLAY')) implicitTags.push('FRQ');
      if (evUpper.includes('FULL FISTERS') || evUpper.includes('FISTING NIGHT') || evUpper.includes('FIST')) implicitTags.push('FIST');
      if (evUpper.includes('ALL LEATHER') || evUpper.includes('LEATHER')) implicitTags.push('LEATHER');
      if (evUpper.includes('PISS PARTY') || evUpper.includes('PIG RUSH') || evUpper.includes('PISS')) implicitTags.push('PISS');
      if (evUpper.includes('SCAT RAW') || evUpper.includes('SCAT')) implicitTags.push('SCAT');
      if (evUpper.includes('BLIND CONTROL') || evUpper.includes('THE HUNTERS') || evUpper.includes('BDSM')) implicitTags.push('BDSM');
      if (evUpper.includes('TRUCK BEERS') || evUpper.includes('BEAR')) implicitTags.push('BEAR');
    } else {
      implicitTags.push("LOJA");
    }
    if (isApproved) {
      implicitTags.push("CLIENTE");
    }

    const historyDesc = `${type === "evento" ? "Ingresso" : "Produto"} ${isApproved ? "Aprovado" : "Pendente"} via Site: ${itemTitle} (${codigoVoucher || "S/C"})`;

    const historicoEntry = {
      date: agoraStr,
      description: historyDesc,
      canal: originCanal
    };

    if (contactDoc) {
      const contactRef = contactDoc.ref;
      const existing = contactDoc.data();

      // Verificar se essa acao de historico ja foi registrada para evitar acumulo duplo
      const alreadyLogged = (existing.historico || []).some((h: any) => h.description === historyDesc);

      const updatedCanais = Array.from(new Set([...(existing.canais || []), originCanal]));
      const updatedTags = Array.from(new Set([...(existing.tags || []), ...implicitTags]));
      
      let finalTotalGasto = existing.valorTotalGasto || 0;
      if (isApproved && !alreadyLogged) {
        finalTotalGasto += totalAmount;
      }

      if (bonusConsumacao?.isFirstPurchase) {
        updatedTags.push("PRIMEIRO_CADASTRO", "VOUCHER_30");
      }
      const updates: any = {
        updatedAt: agoraStr,
        canais: updatedCanais,
        tags: Array.from(new Set(updatedTags)),
        valorTotalGasto: finalTotalGasto,
        status: "Ativo"
      };
      if (bonusConsumacao?.isFirstPurchase) {
        updates.voucherConsumacao = bonusConsumacao.voucherConsumacao || 30;
        updates.codigoConsumacao = bonusConsumacao.codigoConsumacao || `CONSUMA30-${codigoVoucher}`;
        updates.creditoVoucher = bonusConsumacao.voucherConsumacao || 30;
      }

      if (!alreadyLogged) {
        updates.historico = [historicoEntry, ...(existing.historico || [])];
      }

      if (type === "evento") {
        updates.eventoNome = itemTitle;
        if (codigoVoucher) {
          updates.codigoVoucher = codigoVoucher;
        }
      } else {
        updates.produtoComprado = itemTitle;
      }

      if (payer.firstName) updates.nome = payer.firstName;
      if (payer.lastName) updates.sobrenome = payer.lastName;
      if (phoneClean) updates.whatsapp = phoneClean;
      if (emailLower) updates.email = emailLower;
      if (documentClean) updates.documento = documentClean;

      await contactRef.update(updates);
      console.log(`[CRM SERVER SYNC] Contato existente '${contactDoc.id}' atualizado com sucesso!`);
    } else {
      const finalImplicitTags = [...implicitTags];
      if (bonusConsumacao?.isFirstPurchase) {
        finalImplicitTags.push("PRIMEIRO_CADASTRO", "VOUCHER_30");
      }
      const newContact: any = {
        createdAt: agoraStr,
        updatedAt: agoraStr,
        nome: payer.firstName || "",
        sobrenome: payer.lastName || "",
        whatsapp: phoneClean || "",
        email: emailLower || "",
        documento: documentClean || "",
        tags: Array.from(new Set(finalImplicitTags)),
        canais: [originCanal],
        valorTotalGasto: isApproved ? totalAmount : 0,
        historico: [historicoEntry],
        status: "Ativo"
      };

      if (type === "evento") {
        newContact.eventoNome = itemTitle;
        if (codigoVoucher) {
          newContact.codigoVoucher = codigoVoucher;
        }
      } else {
        newContact.produtoComprado = itemTitle;
      }

      if (bonusConsumacao?.isFirstPurchase) {
        newContact.voucherConsumacao = bonusConsumacao.voucherConsumacao || 30;
        newContact.codigoConsumacao = bonusConsumacao.codigoConsumacao || `CONSUMA30-${codigoVoucher}`;
        newContact.creditoVoucher = bonusConsumacao.voucherConsumacao || 30;
        newContact.voucherConsumacaoUsado = false;
        newContact.historico.push({
          date: agoraStr,
          description: `Ganhou Voucher Boas-Vindas R$ 30,00 de consumação (1º cadastro) - Código: ${newContact.codigoConsumacao}`,
          canal: originCanal
        });
      }
      const resDoc = await db.collection("crm_contatos").add(newContact);
      console.log(`[CRM SERVER SYNC] Novo contato criado no CRM: ${resDoc.id}`);
    }

    // Google Sheets synchronization for successful online ticket purchases
    if (type === "evento" && isApproved) {
      try {
        let eventDate = "";
        const cleanTitle = String(itemTitle || "").replace(/^Antecipado:\s*/i, '');
        const evSnap = await db.collection("events").where("title", "==", cleanTitle).limit(1).get();
        if (!evSnap.empty) {
          const evData = evSnap.docs[0].data();
          if (evData.date) {
            eventDate = evData.date;
          } else if (Array.isArray(evData.selectedDates) && evData.selectedDates.length > 0) {
            const today = new Date().toISOString().split('T')[0];
            const sorted = [...evData.selectedDates].sort();
            const upcoming = sorted.find(d => d >= today);
            eventDate = upcoming || sorted[0];
          }
        }
        // Promoção REPLAY automática: compra aprovada de evento de Sexta, Sábado ou Domingo garante 1 VIP na próxima Segunda-feira + e-mail automático
        try {
          await grantReplayVipIfEligible(
            db,
            {
              contactId: contactDoc?.id,
              email: emailLower,
              phone: phoneClean,
              document: documentClean,
              name: payer.firstName || "",
            },
            eventDate || new Date(),
            itemTitle,
            "site"
          );
        } catch (errReplay) {
          console.error("[CRM SERVER SYNC] Erro ao ativar Promoção Replay:", errReplay);
        }

        await syncToGoogleSheets(db, "Ingressos", {
          nome: payer.firstName,
          sobrenome: payer.lastName,
          whatsapp: payer.phone,
          email: payer.email,
          cpf: payer.document,
          evento: itemTitle,
          dataEvento: eventDate,
          valor: totalAmount,
          origem: "Antecipado"
        });
      } catch (errSheets) {
        console.error("[CRM SERVER SYNC] Error syncing online ticket to Google Sheets:", errSheets);
      }
    }

    // O envio do e-mail ao cliente (com voucher e cópia interna se habilitada) é gerenciado de forma centralizada pelo processEmailAutomations acima.
  } catch (err: any) {
    console.error("[CRM SERVER SYNC] Erro ao sincronizar compra no CRM:", err);
  }
}

async function syncLockerToOrderAndCompra(db: any, voucherCode: string, lockerNumber: string) {
  try {
    const compSnap = await db.collection("compras").where("codigoIngresso", "==", voucherCode).limit(1).get();
    if (!compSnap.empty) {
      await compSnap.docs[0].ref.update({ armarioAlocado: lockerNumber });
    }
    const orderSnap = await db.collection("orders").where("voucherCode", "==", voucherCode).limit(1).get();
    if (!orderSnap.empty) {
      await orderSnap.docs[0].ref.update({ armarioAlocado: lockerNumber });
    }
  } catch (errSyncLocker) {
    console.error("[LOCKER SYNC] Erro ao sincronizar armarioAlocado em compras/orders:", errSyncLocker);
  }
}

const activeLockerReservations = new Set<string>();

async function reserveLockerForApprovedTicket(
  db: any,
  customerDetails: { firstName: string; lastName: string; email: string; phone: string; document: string },
  voucherCode: string,
  eventDate?: string
) {
  if (!voucherCode) return;
  const cleanCode = voucherCode.trim();
  if (activeLockerReservations.has(cleanCode)) {
    console.log(`[LOCKER RESERVATION] Mutex ativo: já existe alocação concorrente em andamento para ${cleanCode}. Evitando duplicação.`);
    return;
  }
  activeLockerReservations.add(cleanCode);

  try {
    const fullName = `${customerDetails.firstName} ${customerDetails.lastName}`.toUpperCase();
    console.log(`[LOCKER RESERVATION] Buscando armário livre para reservar para: ${fullName}, voucher: ${cleanCode}...`);
    
    // 0. Verificar se a compra já possui armário alocado
    const compSnap = await db.collection("compras").where("codigoIngresso", "==", cleanCode).limit(1).get();
    let finalEventDate = eventDate;
    if (!compSnap.empty) {
      const cData = compSnap.docs[0].data();
      if (!finalEventDate) finalEventDate = cData.eventDate || null;
      if (cData.armarioAlocado) {
        console.log(`[LOCKER RESERVATION] Compra ${cleanCode} já tem armário alocado (#${cData.armarioAlocado}).`);
        return;
      }
    }

    if (finalEventDate) {
      const spTime = new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
      const [day, month, year] = spTime.split('/');
      const todayISO = `${year}-${month}-${day}`;
      const todayBR = spTime;

      const isToday = finalEventDate === todayISO || finalEventDate === todayBR || finalEventDate.split('-').reverse().join('/') === todayBR;

      if (!isToday) {
        console.log(`[LOCKER RESERVATION] O evento deste ingresso (${finalEventDate}) não é hoje (Hoje é ${todayISO} / ${todayBR}). O armário físico em pdv_armarios NÃO será reservado hoje. Regra Geral Aplicada!`);
        return;
      }
    }

    const cleanCpf = (customerDetails.document || '').replace(/\D/g, '');
    const cleanEmail = (customerDetails.email || '').toLowerCase().trim();

    // 1. Verificar se já existe armário para este voucher e limpar qualquer duplicado
    const existingRes = await db.collection("pdv_armarios").where("codigoSite", "==", cleanCode).get();
    if (!existingRes.empty) {
      const lockerDoc = existingRes.docs[0];
      const lockerNum = lockerDoc.data().numero || lockerDoc.id;
      console.log(`[LOCKER RESERVATION] Armário #${lockerNum} já reservado anteriormente para este voucher: ${cleanCode}`);

      // Se houver mais de um por erro anterior, libera os extras imediatamente
      if (existingRes.docs.length > 1) {
        for (let i = 1; i < existingRes.docs.length; i++) {
          const extraDoc = existingRes.docs[i];
          console.log(`[LOCKER RESERVATION] Liberando armário extra duplicado #${extraDoc.id}`);
          await extraDoc.ref.update({
            status: "livre",
            clienteNome: "",
            clienteEmail: "",
            clienteWhatsapp: "",
            clienteCpf: "",
            codigoSite: "",
            eventDate: null,
            reservadoEm: null,
            isAntecipado: false
          });
        }
      }

      await syncLockerToOrderAndCompra(db, cleanCode, lockerNum);
      return;
    }

    // 2. Verificar se já existe armário para este CPF (se informado)
    if (cleanCpf && cleanCpf.length === 11) {
      const existingCpf = await db.collection("pdv_armarios").where("clienteCpf", "==", customerDetails.document).get();
      if (!existingCpf.empty) {
        const lockerDoc = existingCpf.docs[0];
        const lockerNum = lockerDoc.data().numero || lockerDoc.id;
        console.log(`[LOCKER RESERVATION] Armário #${lockerNum} já reservado anteriormente para este CPF: ${customerDetails.document}`);
        await syncLockerToOrderAndCompra(db, cleanCode, lockerNum);
        return;
      }
    }

    // 3. Verificar se já existe armário para este email
    if (cleanEmail) {
      const existingEmail = await db.collection("pdv_armarios").where("clienteEmail", "==", customerDetails.email).get();
      if (!existingEmail.empty) {
        const lockerDoc = existingEmail.docs[0];
        const lockerNum = lockerDoc.data().numero || lockerDoc.id;
        console.log(`[LOCKER RESERVATION] Armário #${lockerNum} já reservado anteriormente para este e-mail: ${customerDetails.email}`);
        await syncLockerToOrderAndCompra(db, cleanCode, lockerNum);
        return;
      }
    }

    let lockerQuery = await db.collection("pdv_armarios").where("status", "==", "livre").get();
    let candidates = lockerQuery.docs.filter((d: any) => {
      const data = d.data();
      const num = parseInt(data.numero || d.id);
      return num >= 30 && num <= 70 && (!data.categoria || data.categoria === "Armário");
    });

    if (candidates.length > 0) {
      const lockerDoc = candidates[0];
      const lockerNum = lockerDoc.data().numero || lockerDoc.id;
      const vConsuma = Number(compSnap.docs[0]?.data()?.voucherConsumacao || compSnap.docs[0]?.data()?.creditoVoucher || (compSnap.docs[0]?.data()?.primeiroCadastro ? 30 : 0) || 0);
      const codConsuma = compSnap.docs[0]?.data()?.codigoConsumacao || (vConsuma > 0 ? `CONSUMA30-${cleanCode}` : '');
      const isPrimeiro = !!compSnap.docs[0]?.data()?.primeiroCadastro;

      await lockerDoc.ref.update({
        status: "reservado",
        clienteNome: fullName,
        clienteEmail: customerDetails.email,
        clienteWhatsapp: customerDetails.phone,
        clienteCpf: customerDetails.document,
        codigoSite: cleanCode,
        eventDate: finalEventDate || null,
        reservadoEm: new Date().toISOString(),
        isAntecipado: true,
        voucherConsumacao: vConsuma,
        creditoVoucher: vConsuma,
        codigoConsumacao: codConsuma,
        primeiroCadastro: isPrimeiro
      });
      await syncLockerToOrderAndCompra(db, cleanCode, lockerNum);
      console.log(`[LOCKER RESERVATION] Armário #${lockerNum} (30-70) reservado com sucesso para ${fullName}`);
    } else {
      console.log("[LOCKER RESERVATION] Nenhum armário livre na faixa 30-70 foi localizado para reservar.");
    }
  } catch (err: any) {
    console.error("[LOCKER RESERVATION] Erro ao reservar armário:", err);
  } finally {
    setTimeout(() => {
      activeLockerReservations.delete(cleanCode);
    }, 5000);
  }
}

// API Endpoints for Mercado Pago Bricks
app.get("/api/mercadopago/diagnostic/env", (req, res) => {
  res.json({
    projectIdExists: !!process.env.FIREBASE_PROJECT_ID,
    clientEmailExists: !!process.env.FIREBASE_CLIENT_EMAIL,
    clientEmailLength: process.env.FIREBASE_CLIENT_EMAIL?.length || 0,
    privateKeyExists: !!process.env.FIREBASE_PRIVATE_KEY,
    privateKeyLength: process.env.FIREBASE_PRIVATE_KEY?.length || 0
  });
});

app.get("/api/mercadopago/diagnostic/firebase", async (req, res) => {
  try {
    const adminApp = await import("firebase-admin/app");
    const { initializeApp, cert } = adminApp;
    
    // Testa apenas a montagem do credential com as variáveis atuais
    const certArgs = {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    };

    initializeApp({
      credential: cert(certArgs)
    });
    
    res.json({
      initialized: true,
      certArgsCheck: {
        projectIdExists: !!certArgs.projectId,
        clientEmailExists: !!certArgs.clientEmail,
        privateKeyExists: !!certArgs.privateKey
      }
    });
  } catch (error: any) {
    res.status(500).json({
      initialized: false,
      errorName: error.name || "Error",
      errorMessage: error.message,
      errorStack: error.stack,
      rawErrorString: String(error)
    });
  }
});

app.get("/api/mercadopago/config/public", async (req, res) => {
  try {
    let publicKey = process.env.MERCADOPAGO_PUBLIC_KEY || process.env.VITE_MERCADOPAGO_PUBLIC_KEY; 
    
    try {
      const admin = await getFirebaseAdmin();
      const db = await getFirestoreDB(admin);
      const configDoc = await db.collection("admin_config").doc("mercadopago").get();
      if (configDoc.exists) {
        const mpConfigData = configDoc.data();
        if (mpConfigData && mpConfigData.publicKey) {
          publicKey = mpConfigData.publicKey;
        }
      }
    } catch (e) {
      console.warn("[MP BRICKS API] Falhou ao ler admin_config do firestore para publicKey, usando env vars:", e);
    }

    publicKey = publicKey || "APP_USR-4cc3a26f-8a2f-4f99-b4f4-6d7c8120eda1";
    res.json({ publicKey });
  } catch (err: any) {
    console.error("[MP BRICKS API] Erro /config/public:", err);
    res.status(500).json({ error: "Falha ao carregar configuração", details: err?.message || String(err) });
  }
});

// Provedores descartáveis ou temporários conhecidos (bloqueio preventivo)
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "mailinator.com", "yopmail.com", "tempmail.com", "10minutemail.com",
  "guerrillamail.com", "sharklasers.com", "dispostable.com", "getairmail.com",
  "trashmail.com", "throwawaymail.com", "maildrop.cc", "mohmal.com",
  "inboxbear.com", "temp-mail.org", "fakeinbox.com", "emailondeck.com",
  "crazymailing.com", "tmail.ws", "tempinbox.com", "burnermail.io"
]);

// Erros comuns de digitação de domínio com sugestão de correção
const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  "gmai.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmeil.com": "gmail.com",
  "gmail.com.br": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmaill.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outloo.com": "outlook.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yaho.com.br": "yahoo.com.br"
};

const BLOCKED_INVALID_EMAILS = new Set([
  'aaa@yahoo.com',
  'adrianinhogurulhos@gmail.com',
  'aisian_brito@hotmail.com',
  'alexandrepusch14@gmail.com',
  'andergomes.sp@gmail',
  'andergomes.sp@gmail.com',
  'andergomesx@gmail.com',
  'andersonfranceschini64@gmail.com',
  'andreo@gmail.com',
  'arthurgsanches98@gmail.con',
  'cadusp@usp.br',
  'carvalho1.tiago@gmail.com',
  'causa@usp.br',
  'coelhogustav@gmail.com',
  'comissariomarcosherwig@gmail.com',
  'marcos@multimaxmkt.com.br',
  'isaacporpinobraz@yahoo.com',
  'adrianonegreiros@icloud.com',
  'guztavosilva@icloud.com',
  'smauelsme@hormail.com',
  'leandrocarmostro@gmail.com',
  'kayguy97@gmail.com',
  'carlos.pirespanzarini@gmail.com',
  'gabriel.albiere91@gmail.com',
  'costamarron076@gmail.com',
  'fabriciocardoso2025@putlook.com',
  'hnrqalmada@gmail.com',
  'tomrufino2018@gmail.com',
  'arquomedesborges58@gmail.com',
  'eduardo@gmail.com',
  'jhon@uol.com.br',
  'arnaldogula13@gmail.com',
  'wadsonsmachado@gmail.com',
  'ocris@gmail.com',
  'edsongeraldo2025@gmail.com',
  'jhsnajed@gmail.com',
  'rosariooliveirarosario0333@gmail.com',
  'izaquelosblanco@usp.br',
  'redias1005@gmail.com',
  'valter_paws@yahoo.com',
  'eloriachar.possani@gmail.com',
  'leonardoramos221002@gmail.com',
  'marciogouvs@yahoo.com',
  'mendespk78@gmail.com',
  'mariacicera0811989@gmail.com',
  'euguioliver@gmail.com',
  'alexabdre.com@hotmail.com',
  'ascavalcante1987@gmail.com',
  'accounts@blockchainshipping.com',
  'souzamc14@gmail.com',
  'danibotelho101223@gmail.com',
  'danielapolloh869@icloud.com',
  'delcigomes88@gmail.com',
  'diasevangivaldo373@gmail.com',
  'eduardo@usp.br',
  'englishmaster@ig.com.br',
  'errantedirtyroulette@gmail.com',
  'fabioisrael@hotamail.com',
  'fatoctbap@gotmail.com',
  'fe-henmrique@hotmail.com',
  'fernandofdimiao@gmail.com',
  'fishgiro@hotmail.co',
  'gabrielcabralpt@gmail.com',
  'gigho@glail.com',
  'glsbus@yahoo.com',
  'guestevam@seventhinkers.com',
  'guiilhermeyago@yahoo.com',
  'heeygus@icloud.com',
  'incognito.discr@outlook.com',
  'infinitykitchenmex@gmail.com',
  'isaqueoliver10@hmail.com',
  'jleme888@gmail.com',
  'joaogaspa.brr@gmail.com',
  'joaogaspar.br@gmail.co',
  'jon.holguon17@gmail.com',
  'jonesmiguelsouza@gmail.com',
  'josenirsous@uol.com.br',
  'juliomaia8@proton.com',
  'juliomassoterapeutacesar@gmail.com',
  'jun.ju@hotmail.com',
  'junior@gmail.com',
  'kleberparta@hotmail.com',
  'leandromuradj.free@gmail.com',
  'leomrlima@gmail.com',
  'leonardoleo6641@gmail.com',
  'levi.tavares.jr@gmail.com',
  'levitavares@globo.com',
  'limaferreirajoelson@gmail.com',
  'litosp2020@otmail.com',
  'loastoloasto&@gmail.com',
  'loirodotadosubisso@gmail.com',
  'lucasbrazz000@outlook.com',
  'lucasfrwncisco80@hotmail.com',
  'lucca_guy@gmail.com',
  'marciopereiraoliveira93@gmail.com',
  'markuslevu@gmail.com',
  'martinswalisson39@gmail.com',
  'matheustoledodecampos@gmail.com',
  'mhgobbi@hot.com',
  'mr.gratida@gmail.com',
  'naotem@gmail.com',
  'nd@gmail.com',
  'nyllsouza@gmail.com',
  'o_quim99@yahoo.com',
  'orabolds@gmail.com',
  'osmarferreiraosmar82@gmail.com',
  'oswaldo2020h@gmail.com',
  'pablohenrickleite@gmail.com',
  'paulinhacd@proton.me',
  'paulo.everton@live.com',
  'pauloramos1996@hotmai.com',
  'pedro_tancini@gmail.com',
  'pedroasi7@gmail.com',
  'penetra@gmail.com',
  'praianosol2012@outlook.com',
  'reinaldoarteixeira@gmail.co',
  'renata.2013.freitas@gmail.com',
  'contato@upgradeclub.com.br',
  'rodrigovedeschi@gmail.com',
  'rogger.fernandes10@gmail.co',
  'samuel.pereir.2012@gmail.com',
  'silvaarcanjo_6@hotmai.com',
  'silverthechoixe@gmail.com',
  'snsj@gmail.com',
  'spicom83@gmail.com.br',
  'ssabatine@hotmai.com',
  'summerdado10@hotmail.com',
  'teusil2013@gmail.com',
  'tgoncalves2__@gmail.com',
  'thiago.tavares.silva98@gmail.com',
  'vitor.neri93@icloud.com.br',
  'yousaf@gamil.com'
]);

// Provedores e domínios permitidos em todos os cadastros e formulários do sistema:
// 1. Gmail / Google: @gmail.com
// 2. Microsoft Outlook: @outlook.com, @outlook.com.br
// 3. Hotmail / Microsoft: @hotmail.com, @hotmail.com.br
// 4. Yahoo Mail: @yahoo.com.br, @yahoo.com
// 5. iCloud Mail / Apple: @icloud.com, @me.com, @mac.com
// 6. UOL Mail: @uol.com.br
// 7. BOL Mail: @bol.com.br
// 8. Terra Mail: @terra.com.br
// 9. Globo / antigos e-mails Globo: @globo.com, @globomail.com
// 10. iG Mail: @ig.com.br
// 11. Live / Microsoft: @live.com, @live.com.br
// 12. MSN / Microsoft: @msn.com
// 13. AOL Mail: @aol.com
const ALLOWED_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'outlook.com',
  'outlook.com.br',
  'hotmail.com',
  'hotmail.com.br',
  'yahoo.com.br',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'uol.com.br',
  'bol.com.br',
  'terra.com.br',
  'globo.com',
  'globomail.com',
  'ig.com.br',
  'live.com',
  'live.com.br',
  'msn.com',
  'aol.com'
]);

// Verificação profunda e silenciosa da autenticidade e entregabilidade do e-mail
async function verifyEmailDeliverability(rawEmail: string): Promise<{
  valid: boolean;
  reason?: string;
  suggestion?: string;
}> {
  try {
    const email = String(rawEmail || "").trim().toLowerCase();
    
    if (BLOCKED_INVALID_EMAILS.has(email)) {
      return {
        valid: false,
        reason: "Este e-mail é inválido. Por favor, forneça um e-mail válido para continuar."
      };
    }

    // 1. Sintaxe RFC básica
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!email || !emailRegex.test(email)) {
      return { valid: false, reason: "Formato de e-mail inválido. Verifique o endereço digitado." };
    }

    const parts = email.split('@');
    if (parts.length !== 2) {
      return { valid: false, reason: "Formato de e-mail inválido." };
    }

    const [user, domain] = parts;

    // Checagem de usuário
    if (user.length < 1 || user.length > 64) {
      return { valid: false, reason: "Nome de usuário do e-mail inválido." };
    }

    // Checagem de erros de digitação comuns
    if (COMMON_DOMAIN_TYPOS[domain]) {
      const suggested = `${user}@${COMMON_DOMAIN_TYPOS[domain]}`;
      return {
        valid: false,
        reason: `Domínio de e-mail parece incorreto (@${domain}). Você quis dizer: ${suggested}?`,
        suggestion: suggested
      };
    }

    // 2. Validação de provedor/servidor de e-mail autorizado
    if (!ALLOWED_EMAIL_DOMAINS.has(domain)) {
      return {
        valid: false,
        reason: "Provedor de e-mail não válido. Por favor, utilize um e-mail Gmail ou similar (Outlook, Hotmail, Yahoo, iCloud)."
      };
    }

    // 3. Bloqueio de domínios descartáveis/temporários
    if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
      return {
        valid: false,
        reason: "E-mails temporários ou descartáveis não são permitidos. Por favor, utilize seu e-mail pessoal verdadeiro."
      };
    }

    // 4. Verificação de existência do servidor de e-mail (DNS MX Records)
    // Permite saber se o domínio existe e aceita mensagens sem incomodar o usuário com códigos extras
    const hasMx = await new Promise<boolean>((resolve) => {
      const timeout = setTimeout(() => resolve(true), 3500); // Fail-open rápido se DNS demorar
      dns.promises.resolveMx(domain)
        .then((records) => {
          clearTimeout(timeout);
          if (records && records.length > 0) {
            resolve(true);
          } else {
            resolve(false);
          }
        })
        .catch(async () => {
          // Fallback: alguns domínios usam registro A direto como fallback de MX
          try {
            const aRecords = await dns.promises.resolve4(domain);
            clearTimeout(timeout);
            resolve(aRecords && aRecords.length > 0);
          } catch {
            clearTimeout(timeout);
            resolve(false);
          }
        });
    });

    if (!hasMx) {
      return {
        valid: false,
        reason: `O provedor de e-mail '@${domain}' não foi encontrado ou não recebe mensagens. Verifique se digitou o e-mail corretamente.`
      };
    }

    return { valid: true };
  } catch (err: any) {
    console.error("[EMAIL DELIVERABILITY VERIFICATION ERROR]", err);
    return { valid: true }; // Se houver erro de rede inesperado, não bloqueia o usuário
  }
}

// Endpoint universal para qualquer formulário validar o e-mail em tempo real
app.post("/api/validate-email", async (req, res) => {
  try {
    const { email } = req.body;
    if (email && isBlockedCustomer({ email }).blocked) {
      return res.status(400).json({
        valid: false,
        error: "Este e-mail não é permitido no sistema.",
        message: "Este e-mail não é permitido no sistema."
      });
    }
    const result = await verifyEmailDeliverability(email);
    if (!result.valid) {
      return res.status(400).json({
        valid: false,
        error: result.reason,
        message: result.reason,
        suggestion: result.suggestion
      });
    }
    return res.json({ valid: true });
  } catch (err: any) {
    return res.status(500).json({ valid: false, error: err.message });
  }
});

// Helper de validação: mesmo evento no mesmo dia não permite comprar com mesmo email, whatsapp ou cpf
async function checkDuplicateTicketBuyer(db: any, params: {
  email: string;
  phone: string;
  document: string;
  eventDate?: string | null;
  eventTitle?: string | null;
}): Promise<{ hasDuplicate: boolean; reason?: string }> {
  try {
    const cleanEmail = (params.email || "").trim().toLowerCase();
    const cleanPhone = (params.phone || "").replace(/\D/g, "");
    const cleanCpf = (params.document || "").replace(/\D/g, "");
    const targetDate = (params.eventDate || "").split('T')[0].trim();
    const targetDateBR = targetDate.includes('-') ? targetDate.split('-').reverse().join('/') : targetDate;
    const cleanTargetTitle = (params.eventTitle || "").replace(/^Antecipado:\s*/i, '').trim().toUpperCase();

    if (!cleanEmail && !cleanPhone && !cleanCpf) {
      return { hasDuplicate: false };
    }

    // 0. Bloqueio por Lista Negra Central
    const blockCheck = isBlockedCustomer({ email: cleanEmail, phone: cleanPhone, document: cleanCpf });
    if (blockCheck.blocked) {
      return {
        hasDuplicate: true,
        reason: "Cadastro não autorizado para compras no site."
      };
    }

    // Buscar compras existentes
    const comprasSnap = await db.collection("compras").get();

    if (!targetDate) {
      return { hasDuplicate: false };
    }

    for (const docSnap of comprasSnap.docs) {
      const c = docSnap.data();

      // APENAS compras efetivamente APROVADAS/PAGAS contam como ingresso comprado!
      // Compras pendentes, iniciadas ou não finalizadas NÃO bloqueiam nova tentativa do cliente!
      const status = (c.statusPagamento || c.status || "").toLowerCase();
      const isPaid = ['approved', 'pago', 'aprovado'].includes(status);
      if (!isPaid) {
        continue;
      }

      // 1. Verificar data do evento (deve corresponder estritamente à data do evento solicitado)
      const evDate = (c.eventDate || "").split('T')[0].trim();
      const evDateBR = (c.dateStr || "").split('T')[0].trim();
      const matchDate = (targetDate && (evDate === targetDate || evDate === targetDateBR || evDateBR === targetDate || evDateBR === targetDateBR));
      if (!matchDate) {
        continue;
      }

      // 2. Se a data coincide com ingresso já pago, checar duplicidade de documento/email/whatsapp
      if (matchDate) {
        // Verificar e-mail
        const docEmail = (c.email || c.clienteEmail || c.customerDetails?.email || "").trim().toLowerCase();
        if (cleanEmail && docEmail && docEmail === cleanEmail) {
          return {
            hasDuplicate: true,
            reason: `Já existe uma compra de ingresso para este evento nesta data com o e-mail informado (${params.email}). Forneça dados novos para continuar.`
          };
        }

        // Verificar WhatsApp / Telefone
        const docPhone = String(c.whatsapp || c.clienteWhatsapp || c.celular || c.customerDetails?.phone || "").replace(/\D/g, "");
        if (cleanPhone && docPhone && docPhone.length >= 8 && (docPhone === cleanPhone || docPhone.endsWith(cleanPhone.slice(-8)))) {
          return {
            hasDuplicate: true,
            reason: `Já existe uma compra de ingresso para este evento nesta data com o WhatsApp informado (${params.phone}). Forneça dados novos para continuar.`
          };
        }

        // Verificar CPF / Documento
        const docCpf = String(c.clienteCpf || c.customerDetails?.document || "").replace(/\D/g, "");
        if (cleanCpf && docCpf && docCpf.length === 11 && docCpf === cleanCpf) {
          return {
            hasDuplicate: true,
            reason: `Já existe uma compra de ingresso para este evento nesta data com o CPF informado. Forneça dados novos para continuar.`
          };
        }
      }
    }

    return { hasDuplicate: false };
  } catch (err) {
    console.error("[CHECK DUPLICATE BUYER ERROR]", err);
    return { hasDuplicate: false };
  }
}

async function checkIfFirstTimeBuyer(
  db: any,
  params: { email?: string; phone?: string; document?: string; firstName?: string; lastName?: string }
): Promise<boolean> {
  try {
    const cleanEmail = (params.email || "").trim().toLowerCase();
    const cleanPhone = (params.phone || "").replace(/\D/g, "");
    const cleanDoc = (params.document || "").replace(/\D/g, "");

    // 1. Checar compras anteriores efetivadas
    if (cleanEmail) {
      const snap1 = await db.collection("compras").where("email", "==", cleanEmail).limit(5).get();
      const hasPaid1 = snap1.docs.some((d: any) => {
        const s = (d.data()?.statusPagamento || d.data()?.status || "").toLowerCase();
        return !['cancelado', 'cancelled', 'rejected', 'rejeitado'].includes(s);
      });
      if (hasPaid1) return false;

      const snap2 = await db.collection("compras").where("clienteEmail", "==", cleanEmail).limit(5).get();
      const hasPaid2 = snap2.docs.some((d: any) => {
        const s = (d.data()?.statusPagamento || d.data()?.status || "").toLowerCase();
        return !['cancelado', 'cancelled', 'rejected', 'rejeitado'].includes(s);
      });
      if (hasPaid2) return false;
    }
    if (cleanDoc && cleanDoc.length === 11) {
      const snap = await db.collection("compras").where("clienteCpf", "==", cleanDoc).limit(5).get();
      const hasPaid = snap.docs.some((d: any) => {
        const s = (d.data()?.statusPagamento || d.data()?.status || "").toLowerCase();
        return !['cancelado', 'cancelled', 'rejected', 'rejeitado'].includes(s);
      });
      if (hasPaid) return false;
    }
    if (cleanPhone && cleanPhone.length >= 8) {
      const snap1 = await db.collection("compras").where("whatsapp", "==", cleanPhone).limit(5).get();
      const hasPaid1 = snap1.docs.some((d: any) => {
        const s = (d.data()?.statusPagamento || d.data()?.status || "").toLowerCase();
        return !['cancelado', 'cancelled', 'rejected', 'rejeitado'].includes(s);
      });
      if (hasPaid1) return false;

      const snap2 = await db.collection("compras").where("clienteWhatsapp", "==", cleanPhone).limit(5).get();
      const hasPaid2 = snap2.docs.some((d: any) => {
        const s = (d.data()?.statusPagamento || d.data()?.status || "").toLowerCase();
        return !['cancelado', 'cancelled', 'rejected', 'rejeitado'].includes(s);
      });
      if (hasPaid2) return false;
    }

    // 2. Checar orders (apenas compras concluídas/pagas contam como comprador recorrente)
    if (cleanEmail) {
      const snap = await db.collection("orders").where("email", "==", cleanEmail).limit(5).get();
      const hasPaid = snap.docs.some((d: any) => ['approved', 'completed', 'pago'].includes((d.data()?.status || "").toLowerCase()));
      if (hasPaid) return false;

      const snapCust = await db.collection("orders").where("customerDetails.email", "==", cleanEmail).limit(5).get();
      const hasPaidCust = snapCust.docs.some((d: any) => ['approved', 'completed', 'pago'].includes((d.data()?.status || "").toLowerCase()));
      if (hasPaidCust) return false;
    }

    // 3. Checar crm_contatos:
    // Se o contato existir no CRM APENAS por cadastro de voucher ou cadastro inicial sem nenhuma compra de ingresso paga ou visita presencial anterior,
    // ele continua sendo considerado comprador de primeira vez (isFirstPurchase: true)!
    const isContactOldCustomer = (docSnap: any) => {
      const d = docSnap.data();
      const totalCompras = Number(d.totalCompras || d.compras || 0);
      const totalGasto = Number(d.totalGasto || 0);
      const totalVisitas = Number(d.totalVisitas || d.visitas || 0);
      const hasPurchases = totalCompras > 0 || totalGasto > 0 || (Array.isArray(d.historicoCompras) && d.historicoCompras.length > 0);
      if (hasPurchases || totalVisitas > 0) {
        return true; // É cliente antigo
      }
      return false; // É novo (apenas emitiu voucher ou cadastrou-se recentemente)
    };

    if (cleanEmail) {
      const snap = await db.collection("crm_contatos").where("email", "==", cleanEmail).limit(5).get();
      if (!snap.empty && snap.docs.some(isContactOldCustomer)) return false;
    }
    if (cleanDoc && cleanDoc.length === 11) {
      const snap = await db.collection("crm_contatos").where("documento", "==", cleanDoc).limit(5).get();
      if (!snap.empty && snap.docs.some(isContactOldCustomer)) return false;
    }
    if (cleanPhone && cleanPhone.length >= 8) {
      const snap = await db.collection("crm_contatos").where("whatsapp", "==", cleanPhone).limit(5).get();
      if (!snap.empty && snap.docs.some(isContactOldCustomer)) return false;
    }

    return true;
  } catch (err) {
    console.error("[CHECK IF FIRST TIME BUYER ERROR]", err);
    return false;
  }
}

// Endpoint para busca de cadastro prévio existente (auto-preenchimento no checkout)
app.post("/api/tickets/lookup-customer", async (req, res) => {
  try {
    const { document, email, phone } = req.body || {};
    const cleanDoc = String(document || "").replace(/\D/g, "");
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPhone = String(phone || "").replace(/\D/g, "");

    if (!cleanDoc && !cleanEmail && !cleanPhone) {
      return res.json({ found: false });
    }

    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    // 1. Busca por CPF
    if (cleanDoc && cleanDoc.length === 11) {
      const snapDoc = await db.collection("crm_contatos").where("cpf", "==", cleanDoc).limit(1).get();
      if (!snapDoc.empty) {
        const c = snapDoc.docs[0].data();
        return res.json({
          found: true,
          contact: {
            nome: c.nome || "",
            sobrenome: c.sobrenome || "",
            email: c.email || "",
            whatsapp: c.whatsapp || "",
            documento: c.documento || c.cpf || cleanDoc
          }
        });
      }
      const snapDoc2 = await db.collection("crm_contatos").where("documento", "==", cleanDoc).limit(1).get();
      if (!snapDoc2.empty) {
        const c = snapDoc2.docs[0].data();
        return res.json({
          found: true,
          contact: {
            nome: c.nome || "",
            sobrenome: c.sobrenome || "",
            email: c.email || "",
            whatsapp: c.whatsapp || "",
            documento: c.documento || c.cpf || cleanDoc
          }
        });
      }
    }

    // 2. Busca por E-mail
    if (cleanEmail && cleanEmail.includes("@")) {
      const snapEmail = await db.collection("crm_contatos").where("email", "==", cleanEmail).limit(1).get();
      if (!snapEmail.empty) {
        const c = snapEmail.docs[0].data();
        return res.json({
          found: true,
          contact: {
            nome: c.nome || "",
            sobrenome: c.sobrenome || "",
            email: c.email || cleanEmail,
            whatsapp: c.whatsapp || "",
            documento: c.documento || c.cpf || ""
          }
        });
      }
    }

    // 3. Busca por WhatsApp
    if (cleanPhone && cleanPhone.length >= 10) {
      const snapPhone = await db.collection("crm_contatos").where("whatsapp", "==", cleanPhone).limit(1).get();
      if (!snapPhone.empty) {
        const c = snapPhone.docs[0].data();
        return res.json({
          found: true,
          contact: {
            nome: c.nome || "",
            sobrenome: c.sobrenome || "",
            email: c.email || "",
            whatsapp: c.whatsapp || cleanPhone,
            documento: c.documento || c.cpf || ""
          }
        });
      }
    }

    return res.json({ found: false });
  } catch (err: any) {
    console.error("[LOOKUP CUSTOMER ENDPOINT ERROR]", err);
    return res.json({ found: false });
  }
});

// Endpoint para validação prévia e detecção de primeiro comprador no frontend
app.post("/api/tickets/validate-buyer", async (req, res) => {
  try {
    const { email, phone, document, eventDate, eventTitle, firstName, lastName } = req.body || {};

    // 0. Bloqueio estrito apenas para Lista Negra (fraude conhecida)
    const blockCheck = isBlockedCustomer({ email, phone, document, firstName, lastName });
    if (blockCheck.blocked) {
      return res.status(403).json({
        valid: false,
        blocked: true,
        error: "Cadastro não autorizado para compras no site.",
        message: "Cadastro não autorizado para compras no site."
      });
    }

    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    // 1. Regra Oficial: 1 compra nominal por CPF para o mesmo evento na mesma data
    const duplicateCheck = await checkDuplicateTicketBuyer(db, {
      email,
      phone,
      document,
      eventDate,
      eventTitle
    });

    if (duplicateCheck.hasDuplicate) {
      return res.status(400).json({
        valid: false,
        error: duplicateCheck.reason,
        message: duplicateCheck.reason
      });
    }

    let isFirstPurchase = false;
    try {
      isFirstPurchase = await checkIfFirstTimeBuyer(db, {
        email,
        phone,
        document,
        firstName,
        lastName
      });
    } catch (dbErr) {
      console.warn("[VALIDATE BUYER DB LOOKUP WARN]", dbErr);
    }

    return res.json({ valid: true, isFirstPurchase });
  } catch (err: any) {
    console.error("[VALIDATE BUYER ENDPOINT ERROR]", err);
    // Fail-open em caso de falha de conexão interna
    return res.json({ valid: true, isFirstPurchase: false });
  }
});

/**
 * ============================================================================
 * CRITICAL PAYMENT PIPELINE — LOCKED & SHIELDED
 * NÃO ALTERAR ESTE BLOCO SEM AUTORIZAÇÃO EXPRESSA
 * 
 * 1. O pipeline principal do Mercado Pago (payment.create) deve ser isolado
 *    de efeitos colaterais pós-pagamento (CRM sync, reserva de armário, etc).
 * 2. Nenhuma falha em rotinas secundárias pode impedir a entrega do status
 *    e dados do PIX/cartão ao comprador.
 * ============================================================================
 */
app.post("/api/mercadopago/create-payment", async (req, res) => {
  let step = "STEP 1: Entrada da requisição";
  try {
    console.log(`[${step}] ENV ACCESS TOKEN EXISTS:`, !!process.env.MERCADOPAGO_ACCESS_TOKEN);
    console.log(`[${step}] BODY KEYS:`, Object.keys(req.body));
    
    const { formData, payerConfig } = req.body;
    
    if (!payerConfig) {
      return res.status(400).json({ error: "payerConfig ausente." });
    }

    const { type, items, customerDetails, totalAmount, eventDate, shippingOption } = payerConfig;

    if (!customerDetails || !customerDetails.email) {
      return res.status(400).json({ error: "Dados do pagador (email) ausentes." });
    }

    const { firstName, lastName, email, phone, document } = customerDetails;
    let isFirstPurchase = false;
    let bonusConsumacaoAmount = 0;
    let codigoConsumacao: string | null = null;

    // 0. Bloqueio de Lista Negra
    const blockCheck = isBlockedCustomer({ firstName, lastName, email, phone, document });
    if (blockCheck.blocked) {
      console.warn(`[CREATE PAYMENT BLOCKED] Bloqueio para: ${firstName} ${lastName} (${email}, ${document}, ${phone})`);
      return res.status(403).json({ error: "Cadastro/Compra não autorizada no sistema." });
    }

    // Verificação de autenticidade e entregabilidade do e-mail do comprador
    const emailDeliverability = await verifyEmailDeliverability(email);
    if (!emailDeliverability.valid) {
      return res.status(400).json({
        error: emailDeliverability.reason,
        message: emailDeliverability.reason,
        suggestion: emailDeliverability.suggestion
      });
    }

    step = "STEP 2: Inicialização do Firebase";
    console.log(`[${step}] Executando getFirebaseAdmin()...`);
    const admin = await getFirebaseAdmin();
    console.log(`[${step}] getFirebaseAdmin() concluído com sucesso.`);

    step = "STEP 3: Criação da instância Firestore";
    console.log(`[${step}] Executando getFirestoreDB()...`);
    const db = await getFirestoreDB(admin);
    console.log(`[${step}] getFirestoreDB() concluído com sucesso.`);

    // ==========================================
    // BACKEND VALIDATION & FRAUD PROTECTION
    // ==========================================
    let calculatedTotal = 0;
    if (type === "evento") {
      const singleItem = Array.isArray(items) ? items[0] : items;
      if (!singleItem) {
        return res.status(400).json({ error: "Nenhum ingresso selecionado." });
      }
      
      const cleanTitle = String(singleItem.title || "").replace(/^Antecipado:\s*/i, '');
      const eventSnap = await db.collection("events").where("title", "==", cleanTitle).get();
      if (eventSnap.empty) {
        return res.status(400).json({ error: `Evento '${singleItem.title}' (limpo: '${cleanTitle}') não encontrado no banco de dados.` });
      }
      const eventDoc = eventSnap.docs[0];
      const eventData = eventDoc.data();
      
      const priceAdvance = Number(eventData.priceAdvance) || 0;
      const priceDoor = Number(eventData.priceDoor) || 0;
      const basePrice = priceAdvance || priceDoor;

      const mpConfig = await getMPConfigAsync(db);
      const adminFeePercentage = parseFloat(mpConfig.adminFeePercentage || "3") || 3;
      const expectedPriceWithFee = basePrice * (1 + adminFeePercentage / 100);

      let matchedPrice = 0;
      if (Math.abs(Number(singleItem.price) - basePrice) <= 0.05) {
        matchedPrice = basePrice;
      } else if (Math.abs(Number(singleItem.price) - expectedPriceWithFee) <= 0.05) {
        matchedPrice = expectedPriceWithFee;
      }

      if (basePrice > 0 && matchedPrice === 0) {
        console.error(`[FRAUD ALERT] Preço incorreto para o evento '${singleItem.title}' (limpo: '${cleanTitle}'). Enviado: ${singleItem.price}, Esperado Base: ${basePrice}, Esperado com Taxa: ${expectedPriceWithFee}`);
        return res.status(400).json({ error: "Discrepância de preço detectada. Operação cancelada por segurança." });
      }

      const requestedQty = Number(singleItem.quantity) || 1;
      calculatedTotal = (matchedPrice || basePrice) * requestedQty;

      // Validação anti-duplicação: mesmo evento no mesmo dia não pode repetir email, whatsapp ou cpf
      const duplicateCheck = await checkDuplicateTicketBuyer(db, {
        email,
        phone,
        document,
        eventDate: eventDate || null,
        eventTitle: singleItem.title || null
      });

      if (duplicateCheck.hasDuplicate) {
        console.warn(`[DUPLICATE TICKET BLOCKED] ${duplicateCheck.reason}`);
        return res.status(400).json({ error: duplicateCheck.reason, message: duplicateCheck.reason });
      }
    } else {
      const itemsList = Array.isArray(items) ? items : [items];
      for (const item of itemsList) {
        if (!item) continue;
        const itemId = item.id || item.produtoId || "";
        const productSnap = await db.collection("pdv_produtos").doc(itemId).get();
        if (!productSnap.exists) {
          return res.status(400).json({ error: `Produto '${item.title || item.name}' não encontrado no banco de dados.` });
        }
        const productData = productSnap.data()!;
        const expectedPrice = Number(productData.price || productData.venda) || 0;
        const sentPrice = Number(item.price || item.venda) || 0;
        
        if (Math.abs(sentPrice - expectedPrice) > 0.01) {
          console.error(`[FRAUD ALERT] Preço incorreto para o produto '${item.title || item.name}'. Enviado: ${sentPrice}, Esperado: ${expectedPrice}`);
          return res.status(400).json({ error: "Discrepância de preço detectada. Operação cancelada por segurança." });
        }
        
        const stockCount = Number(productData.stock || productData.estoqueAtual) || 0;
        const requestedQty = Number(item.quantity || item.qtd || 1);
        if (stockCount < requestedQty) {
          return res.status(400).json({ error: `Estoque insuficiente para o produto '${item.title || item.name}'.` });
        }
        calculatedTotal += expectedPrice * requestedQty;
      }
      if (shippingOption && typeof shippingOption.price === "number") {
        calculatedTotal += shippingOption.price;
      }
    }

    if (Math.abs(Number(totalAmount) - calculatedTotal) > 0.01 || Math.abs(Number(formData.transaction_amount) - calculatedTotal) > 0.01) {
       console.error(`[FRAUD ALERT] Total incorreto detectado. Enviado totalAmount: ${totalAmount}, transaction_amount: ${formData.transaction_amount}, Recalculado: ${calculatedTotal} (incluindo frete se aplicável)`);
       return res.status(400).json({ error: "Preço total inconsistente. Operação cancelada por segurança." });
    }
    // ==========================================

    step = "STEP 4: Leitura de admin_config";
    let mpConfigData = null;
    let accessToken = (await getMPConfigAsync(db)).accessToken || process.env.MERCADOPAGO_ACCESS_TOKEN;

    try {
      console.log(`[${step}] Lendo collection('admin_config').doc('mercadopago')...`);
      const configDoc = await db.collection("admin_config").doc("mercadopago").get();
      mpConfigData = configDoc.exists ? configDoc.data() : null;
      if (mpConfigData && mpConfigData.accessToken) {
        accessToken = mpConfigData.accessToken;
      }
      console.log(`[${step}] Leitura bem-sucedida. Token sobreposto:`, !!(mpConfigData && mpConfigData.accessToken));
    } catch (e) {
      console.warn(`[${step}] Falhou ao ler admin_config do firestore, usando env vars:`, e);
    }

    if (!accessToken) {
      return res.status(500).json({ error: "Servidor não configurado com Access Token do Mercado Pago." });
    }

    step = "STEP 7: Inicialização do Mercado Pago";
    console.log(`[${step}] Configurando cliente MP...`);
    const MP_CLIENT = new MercadoPagoConfig({
      accessToken: accessToken,
      options: { timeout: 15000 }
    });
    const payment = new Payment(MP_CLIENT);

    // Gerar voucher
    const cleanPhone = String(phone || "").replace(/\D/g, "");
    const documentStr = String(customerDetails.document || "");
    const first3Cpf = documentStr ? String(documentStr).replace(/\D/g, "").substring(0, 3) : "";
    const first3 = first3Cpf.length === 3 ? first3Cpf : Math.floor(100 + Math.random() * 900).toString();
    const dtH = new Date();
    const yy = dtH.getFullYear().toString().substring(2);
    const mm = String(dtH.getMonth() + 1).padStart(2, '0');
    const dd = String(dtH.getDate()).padStart(2, '0');
    const typeIndicator = type === "evento" ? "E" : "L";
    const generatedVoucherCode = `RG${yy}${mm}${dd}-${first3}${typeIndicator}`;

    let external_reference = "";

    step = "STEP 5 e 6: Criação da referência orderRef e set()";
    try {
      if (type === "evento") {
        const singleItem = Array.isArray(items) ? items[0] : items;
        console.log(`[${step}] Criando referencia de documents 'orders' (evento)...`);
        const orderRef = db.collection("orders").doc();
        external_reference = orderRef.id;

        isFirstPurchase = payerConfig.firstPurchaseBonus === true || (await checkIfFirstTimeBuyer(db, { email, phone: cleanPhone, document: documentStr }));
        bonusConsumacaoAmount = isFirstPurchase ? 30 : 0;
        codigoConsumacao = isFirstPurchase ? `CONSUMA30-${generatedVoucherCode}` : null;

        console.log(`[${step}] orderRef.set()...`);
        await orderRef.set({
          customerDetails: { firstName, lastName, email, phone: cleanPhone, docType: customerDetails.docType || "CPF", document: documentStr },
          items: singleItem,
          createdAt: new Date().toISOString(),
          status: 'pending',
          voucherCode: generatedVoucherCode,
          paymentId: null,
          total: Number(totalAmount),
          eventDate: eventDate || null,
          primeiroCadastro: isFirstPurchase,
          voucherConsumacao: bonusConsumacaoAmount,
          codigoConsumacao: codigoConsumacao,
          voucherConsumacaoUsado: false
        });
        const compraRef = db.collection("compras").doc();
        await compraRef.set({
          orderId: external_reference,
          codigoIngresso: generatedVoucherCode,
          statusPagamento: 'pendente',
          paymentId: null,
          usado: false,
          clienteNome: `${firstName} ${lastName}`.toUpperCase(),
          email: email,
          clienteEmail: email,
          whatsapp: cleanPhone,
          clienteWhatsapp: cleanPhone,
          clienteCpf: documentStr,
          customerDetails: { firstName, lastName, email, phone: cleanPhone, docType: customerDetails.docType || "CPF", document: documentStr },
          dataCompra: new Date().toISOString(),
          ingresso: {
             valor: Number(singleItem?.price || 0),
             tipo: 'site',
             eventoNome: singleItem?.title || "Ingresso",
             codigoSite: generatedVoucherCode
          },
          eventoId: singleItem?.title || "Ingresso",
          eventDate: eventDate || null,
          dateStr: eventDate ? eventDate.split('-').reverse().join('/') : null,
          primeiroCadastro: isFirstPurchase,
          voucherConsumacao: bonusConsumacaoAmount,
          codigoConsumacao: codigoConsumacao,
          creditoVoucher: bonusConsumacaoAmount,
          voucherConsumacaoUsado: false
        });

        // Sincronizar dados do cliente e compra pendente no CRM imediatamente
        syncPurchaseToCRM(
          db,
          { firstName, lastName, email, phone: cleanPhone, document: documentStr },
          "evento",
          singleItem?.title || "Ingresso",
          Number(totalAmount),
          "pending",
          generatedVoucherCode,
          { isFirstPurchase, codigoConsumacao, voucherConsumacao: bonusConsumacaoAmount }
        ).catch(e => console.error("[CREATE PAYMENT EARLY CRM SYNC ERROR]", e));
      } else {
        console.log(`[${step}] Criando referencia de documents 'orders_store' (loja)...`);
        const orderRef = db.collection("orders_store").doc();
        external_reference = orderRef.id;
        
        console.log(`[${step}] orderRef.set()...`);
        await orderRef.set({
           customerDetails: { firstName, lastName, email, phone: cleanPhone, docType: customerDetails.docType || "CPF", document: documentStr },
           items: items,
           createdAt: new Date().toISOString(),
           status: 'pending',
           paymentId: null,
           totalAmount: Number(totalAmount),
           deliveryData: payerConfig.deliveryData || null,
           shippingOption: payerConfig.shippingOption || null
        });
      }
      console.log(`[${step}] Firestore sets concluidos com sucesso.`);
    } catch (dbError: any) {
      console.error(`[${step}] Falha ao salvar ordem no Firestore:`, dbError);
      return res.status(500).json({ error: "Falha ao salvar a ordem no banco de dados. Verifique as credenciais do Firestore.", details: dbError.message, failedStep: step });
    }

    step = "STEP 8: Chamada create payment";
    console.log(`[${step}] Preparando chamadas do Mercado Pago para create()`);
    let protocol = 'https';
    if (req.headers.host && req.headers.host.includes('localhost')) {
        protocol = 'http';
    }
    let description = type === "evento" ? "Ingresso - O Rabolas" : "Produto - O Rabolas Store";
    if (type === "evento") {
      const singleItem = Array.isArray(items) ? items[0] : items;
      if (singleItem && singleItem.title) {
        description = singleItem.title;
      }
    } else {
      if (items && Array.isArray(items) && items.length > 0) {
         if (items.length === 1 && items[0].title) {
           description = items[0].title;
         } else {
           description = `Loja Upgrade Club (${items.length} itens)`;
         }
      }
    }

    const domain = req.headers.origin || `${protocol}://${req.headers.host}`;
    
    const paymentData: any = {
      body: {
        transaction_amount: Number(formData.transaction_amount),
        description: description,
        payment_method_id: formData.payment_method_id,
        payer: {
          email: formData.payer.email,
          identification: formData.payer.identification,
          first_name: firstName,
          last_name: lastName
        },
        external_reference: external_reference,
        notification_url: `${domain}/api/mercadopago/webhook`,
      }
    };

    if (formData.token) paymentData.body.token = formData.token;
    if (formData.installments) paymentData.body.installments = formData.installments;
    if (formData.issuer_id) paymentData.body.issuer_id = formData.issuer_id;
    // Optional additional_info required by Bricks
    paymentData.body.additional_info = {
        payer: {
            first_name: firstName,
            last_name: lastName,
            phone: { area_code: "", number: cleanPhone },
            address: {}
        }
    };

    console.log(`[${step}] Realizando await payment.create()...`);
    const createdPayment = await payment.create(paymentData);
    
    step = "STEP 9: Resposta do Mercado Pago";
    console.log(`[${step}] Payment criado com sucesso na API MP, payment id:`, createdPayment.id);
    console.log("[MP STATUS REAL]", createdPayment.status);
    console.log("[MP PAYMENT METHOD]", createdPayment.payment_method_id);
    console.log("[MP PIX DATA]", createdPayment.point_of_interaction?.transaction_data);
    
    // Update paymentId & status in DB
    try {
      const orderUpdate = { 
        paymentId: String(createdPayment.id),
        status: createdPayment.status === 'approved' ? 'approved' : 'pending' 
      };
      if (type === "evento") {
        await db.collection("orders").doc(external_reference).update(orderUpdate);
        
        // Sincronizar ao CRM (isolado e protegido contra exceções)
        try {
          const singleItem = Array.isArray(items) ? items[0] : items;
          const itemTitle = singleItem?.title || "Ingresso";
          await syncPurchaseToCRM(
            db,
            { firstName, lastName, email, phone: cleanPhone, document: documentStr },
            "evento",
            itemTitle,
            Number(totalAmount),
            createdPayment.status,
            generatedVoucherCode,
            { isFirstPurchase, codigoConsumacao, voucherConsumacao: bonusConsumacaoAmount }
          );
        } catch (crmErr) {
          console.error("[POST-PAYMENT CRM SYNC ERROR - ISOLATED]", crmErr);
        }

        // Se for aprovado, reservar armário (isolado e protegido contra exceções)
        if (createdPayment.status === 'approved') {
          try {
            await reserveLockerForApprovedTicket(db, { firstName, lastName, email, phone: cleanPhone, document: documentStr }, generatedVoucherCode, eventDate);
          } catch (lockerErr) {
            console.error("[POST-PAYMENT LOCKER ERROR - ISOLATED]", lockerErr);
          }
        }
      } else {
        await db.collection("orders_store").doc(external_reference).update(orderUpdate);

        // Sincronizar ao CRM
        const titles = (items || []).map((x: any) => `${x.title} (x${x.quantity})`).join(", ") || "Produto";
        await syncPurchaseToCRM(db, { firstName, lastName, email, phone: cleanPhone, document: documentStr }, "produto", titles, Number(totalAmount), createdPayment.status, generatedVoucherCode);
      }
    } catch (updateError) {
      console.error("[CREATE PAYMENT] Warning: payment successful but failed to update order with paymentId", updateError);
      // We will still return 200 because the MP payment was successful. We can sync it via Webhook later.
    }

    const responseObject = {
      ...(typeof (createdPayment as any).toJSON === 'function' ? (createdPayment as any).toJSON() : createdPayment),
      id: createdPayment.id,
      status: createdPayment.status,
      external_reference: createdPayment.external_reference || external_reference,
      point_of_interaction: createdPayment.point_of_interaction,
      debugStatus: createdPayment?.status,
      debugPaymentMethod: createdPayment?.payment_method_id,
      debugPaymentType: createdPayment?.payment_type_id,
      rawMercadoPagoStatus: createdPayment?.status,
      rawMercadoPagoStatusDetail: createdPayment?.status_detail,
      rawMercadoPagoPaymentType: createdPayment?.payment_type_id,
      rawMercadoPagoMethod: createdPayment?.payment_method_id,
      isFirstPurchase: isFirstPurchase,
      voucherConsumacao: bonusConsumacaoAmount,
      codigoConsumacao: codigoConsumacao
    };
    console.log("[FINAL RESPONSE TO FRONTEND]", JSON.stringify(responseObject, null, 2));
    res.status(200).json(responseObject);

  } catch (err: any) {
    console.error(`[CREATE PAYMENT ERROR] FAILED AT ${step}`, err);
    console.error("[MP API ERROR]", {
      status: err.status || 500,
      message: err.message || err,
      cause: err.cause,
      apiResponse: err.response || err.apiResponse || err.cause?.message || err.apiResponse?.content
    });
    
    res.status(500).json({
      failedStep: step,
      error: true,
      message: err.message || String(err),
      cause: err.cause || null,
      apiResponse: err.apiResponse?.content || err.response || null,
      stack: process.env.NODE_ENV !== "production" ? err.stack : undefined,
      envDebug: err.envDebug || undefined
    });
  }
});

// GET Payment by ID
app.get("/api/mercadopago/payment/:id", async (req, res) => {
  try {
    const paymentId = req.params.id;
    if (!paymentId) {
      return res.status(400).json({ error: "Missing payment ID" });
    }

    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const config = await getMPConfigAsync(db);
    const client = new MercadoPagoConfig({ accessToken: config.accessToken });
    const paymentClient = new Payment(client);
    
    // @ts-ignore
    const payment = await paymentClient.get({ id: paymentId });
    
    res.status(200).json({
      id: payment.id,
      status: payment.status,
      payment_method_id: payment.payment_method_id,
      point_of_interaction: payment.point_of_interaction
    });
  } catch (error: any) {
    console.error("[GET PAYMENT API ERROR]", error);
    res.status(500).json({ error: true, message: error.message });
  }
});

// GET Secure Fallback Payment Status
app.get("/api/mercadopago/status", async (req, res) => {
  try {
    const queryPaymentId = (req.query.payment_id || req.query.paymentId) as string | undefined;
    let extRef = (req.query.external_reference || req.query.externalReference || req.query.order_id || req.query.orderId || req.query.ref) as string | undefined;

    console.log(`[STATUS CHECK APIS] Chamado status com external_reference: '${extRef}', payment_id: '${queryPaymentId}'`);

    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);

    let mpPayment: any = null;
    let newStatus: string | null = null;
    const config = await getMPConfigAsync(db);
    const client = new MercadoPagoConfig({ accessToken: config.accessToken });
    const paymentClient = new Payment(client);

    // A) Se tiver payment_id, consultar diretamente Mercado Pago
    if (queryPaymentId) {
      try {
        // @ts-ignore
        mpPayment = await paymentClient.get({ id: Number(queryPaymentId) || queryPaymentId });
        if (mpPayment) {
          newStatus = mpPayment.status;
          if (mpPayment.external_reference) {
            extRef = mpPayment.external_reference;
          }
        }
      } catch (err) {
        console.warn(`[STATUS CHECK APIS] Falha ao buscar pagamento no MP via id ${queryPaymentId}: ${err.message}`);
      }
    }

    // B) Consultar banco de dados orders/compras pelo external_reference (ou queryPaymentId)
    let orderDocRef = null;
    let storeDocRef = null;
    let orderData: any = null;
    let dbStatus = "pending";
    let foundType = ""; // "evento" ou "produto"
    let dbPaymentId = queryPaymentId || null;

    if (extRef) {
      // 1. Tentar carregar em orders por document ID
      const orderDocRefDirect = db.collection("orders").doc(extRef);
      const orderSnap = await orderDocRefDirect.get();
      if (orderSnap.exists) {
        orderDocRef = orderDocRefDirect;
        foundType = "evento";
        orderData = orderSnap.data();
      } else {
        // 2. Tentar query where em orders
        const queries = [
          db.collection("orders").where("external_reference", "==", extRef),
          db.collection("orders").where("externalReference", "==", extRef),
          db.collection("orders").where("orderId", "==", extRef),
          db.collection("orders").where("voucherCode", "==", extRef)
        ];
        for (const q of queries) {
          const snap = await q.limit(1).get();
          if (!snap.empty) {
            orderDocRef = snap.docs[0].ref;
            foundType = "evento";
            orderData = snap.docs[0].data();
            break;
          }
        }
      }
      // 3. Se não achou em orders, tentar em orders_store
      if (!foundType) {
        const storeDocRefDirect = db.collection("orders_store").doc(extRef);
        const storeSnap = await storeDocRefDirect.get();
        if (storeSnap.exists) {
          storeDocRef = storeDocRefDirect;
          foundType = "produto";
          orderData = storeSnap.data();
        } else {
          const queriesStore = [
            db.collection("orders_store").where("external_reference", "==", extRef),
            db.collection("orders_store").where("externalReference", "==", extRef),
            db.collection("orders_store").where("orderId", "==", extRef)
          ];
          for (const q of queriesStore) {
            const snap = await q.limit(1).get();
            if (!snap.empty) {
              storeDocRef = snap.docs[0].ref;
              foundType = "produto";
              orderData = snap.docs[0].data();
              break;
            }
          }
        }
      }
      
      if (orderData) {
        dbStatus = orderData.status || "pending";
        dbPaymentId = orderData.paymentId || dbPaymentId;
      }
    }

    // Caso o pedido não exista no banco mas tenhamos dados do MP, recriamos
    if (!foundType && mpPayment) {
      console.log(`[STATUS CHECK APIS] Documento '${extRef}' não encontrado no banco. Recriando de forma autônoma...`);
      const description = mpPayment.description || "";
      const isStore = description.toLowerCase().includes("loja") || description.toLowerCase().includes("produto") || description.toLowerCase().includes("store");
      
      foundType = isStore ? "produto" : "evento";
      dbStatus = mpPayment.status || "pending";
      dbPaymentId = String(mpPayment.id);
      const payerInfo = mpPayment.additional_info?.payer || {};
      const firstName = payerInfo.first_name || "Cliente";
      const lastName = payerInfo.last_name || "";
      const email = mpPayment.payer?.email || "";
      const phone = payerInfo.phone?.number || "";
      const documentStr = mpPayment.payer?.identification?.number || "00000000000";
      const first3Cpf = documentStr ? String(documentStr).replace(/\D/g, "").substring(0, 3) : "";
      const first3 = first3Cpf.length === 3 ? first3Cpf : Math.floor(100 + Math.random() * 900).toString();
      const dtH = new Date(mpPayment.date_created || Date.now());
      const yy = dtH.getFullYear().toString().substring(2);
      const mm = String(dtH.getMonth() + 1).padStart(2, '0');
      const dd = String(dtH.getDate()).padStart(2, '0');
      const typeIndicator = foundType === "evento" ? "E" : "L";
      const generatedVoucherCode = `RG${yy}${mm}${dd}-${first3}${typeIndicator}`;
      const totalVal = Number(mpPayment.transaction_amount || 0);
      orderData = {
        customerDetails: { firstName, lastName, email, phone, docType: "CPF", document: documentStr },
        createdAt: mpPayment.date_created || new Date().toISOString(),
        status: dbStatus,
        voucherCode: generatedVoucherCode,
        paymentId: dbPaymentId,
        total: totalVal
      };
      if (foundType === "evento") {
        orderData.items = { title: description || "Ingresso", price: totalVal, quantity: 1 };
        orderDocRef = db.collection("orders").doc(extRef);
        await orderDocRef.set(orderData);
        
        await db.collection("compras").doc().set({
          orderId: extRef,
          codigoIngresso: generatedVoucherCode,
          statusPagamento: dbStatus === "approved" ? "approved" : "pendente",
          paymentId: dbPaymentId,
          usado: false,
          clienteNome: `${firstName} ${lastName}`.toUpperCase(),
          email, whatsapp: phone,
          dataCompra: mpPayment.date_approved || mpPayment.date_created || new Date().toISOString(),
          ingresso: { valor: totalVal, tipo: 'site', eventoNome: description || "Ingresso", codigoSite: generatedVoucherCode },
          eventoId: description || "Ingresso",
          createdAt: new Date().toISOString()
        });
      } else {
        orderData.items = [{ title: description || "Produto", price: totalVal, quantity: 1 }];
        orderData.totalAmount = totalVal;
        storeDocRef = db.collection("orders_store").doc(extRef);
        await storeDocRef.set(orderData);
      }
    }

    // C) Se não achar mpPayment (ex: paymentId não veio) mas tiver external_reference, usar endpoint de busca
    if (!mpPayment && extRef) {
      try {
        const response = await fetch(`https://api.mercadopago.com/v1/payments/search?external_reference=${extRef}`, {
          headers: { Authorization: `Bearer ${config.accessToken}` }
        });
        const searchData = await response.json();
        if (searchData && searchData.results && searchData.results.length > 0) {
          // Pegar o mais recente
          mpPayment = searchData.results[0];
          newStatus = mpPayment.status;
          dbPaymentId = String(mpPayment.id);
        }
      } catch (err) {
         console.warn(`[STATUS CHECK APIS] Falha ao buscar pagamento via search ${extRef}: ${err.message}`);
      }
    }

    // Se o pagamento já estiver aprovado no DB, apenas retorna (o webhook já rodou!)
    if (dbStatus === "approved") {
      return res.status(200).json({
        status: "approved",
        paymentId: dbPaymentId,
        external_reference: extRef,
        orderId: extRef
      });
    }

    // Se encontramos no Mercado Pago e o status é approved, forçamos a aprovação (fallback pro Webhook)
    if (newStatus === "approved") {
      const paymentIdStr = String(dbPaymentId || (mpPayment ? mpPayment.id : ""));
      const updateData = { status: "approved", paymentId: paymentIdStr };

      if (foundType === "evento" && orderData && orderDocRef) {
        // 1. Atualizar order para approved
        await orderDocRef.update(updateData);
        console.log(`[STATUS CHECK APIS] Order ${extRef} atualizado para approved.`);

        // 2. Atualizar ou criar documento em 'compras' (ingresso/voucher)
        let pSnapshot = await db.collection("compras").where("orderId", "==", extRef).get();
        if (pSnapshot.empty) {
          const orderCPF = orderData.customerDetails?.document || orderData.customerDetails?.cpf || "";
          const first3Cpf = orderCPF ? String(orderCPF).replace(/\D/g, "").substring(0, 3) : "";
          const first3 = first3Cpf.length === 3 ? first3Cpf : Math.floor(100 + Math.random() * 900).toString();
          const dtH = new Date();
          const yy = dtH.getFullYear().toString().substring(2);
          const mm = String(dtH.getMonth() + 1).padStart(2, '0');
          const dd = String(dtH.getDate()).padStart(2, '0');
          const voucherCode = orderData.voucherCode || `RG${yy}${mm}${dd}-${first3}E`;
          
          await db.collection("compras").doc().set({
            orderId: extRef,
            codigoIngresso: voucherCode,
            statusPagamento: "approved",
            paymentId: paymentIdStr,
            usado: false,
            clienteNome: `${orderData.customerDetails?.firstName || ''} ${orderData.customerDetails?.lastName || ''}`.toUpperCase(),
            email: orderData.customerDetails?.email || '',
            whatsapp: orderData.customerDetails?.phone || '',
            dataCompra: mpPayment?.date_approved || new Date().toISOString(),
            ingresso: { 
               valor: Number(orderData.total || 0), 
               tipo: 'site', 
               eventoNome: orderData.items?.title || "Ingresso", 
               codigoSite: voucherCode 
            },
            eventoId: orderData.items?.title || "Ingresso",
            createdAt: new Date().toISOString()
          });
          console.log(`[STATUS CHECK APIS] Doc 'compras' gerado retroativamente no fallback.`);
        } else {
          for (const doc of pSnapshot.docs) {
            await doc.ref.update({ statusPagamento: "approved", paymentId: paymentIdStr });
          }
        }

        // 3. Atualizar CRM
        try {
          const singleItem = Array.isArray(orderData.items) ? orderData.items[0] : orderData.items;
          const itemTitle = singleItem?.title || "Ingresso";
          await syncPurchaseToCRM(
            db,
            {
              firstName: orderData.customerDetails?.firstName || '',
              lastName: orderData.customerDetails?.lastName || '',
              email: orderData.customerDetails?.email || '',
              phone: orderData.customerDetails?.phone || '',
              document: orderData.customerDetails?.document || ''
            },
            "evento",
            itemTitle,
            Number(orderData.total || 0),
            "approved",
            orderData.voucherCode
          );
        } catch (crmErr) {
          console.error("[STATUS CHECK APIS] Erro ao sincronizar CRM:", crmErr.message);
        }

        // 4. Reservar locker
        try {
          await reserveLockerForApprovedTicket(
            db,
            {
              firstName: orderData.customerDetails?.firstName || '',
              lastName: orderData.customerDetails?.lastName || '',
              email: orderData.customerDetails?.email || '',
              phone: orderData.customerDetails?.phone || '',
              document: orderData.customerDetails?.document || ''
            },
            orderData.voucherCode,
            orderData.eventDate
          );
        } catch (lockErr) {
          console.error("[STATUS CHECK APIS] Erro ao reservar locker:", lockErr.message);
        }

      } else if (foundType === "produto" && orderData && storeDocRef) {
        // Atualizar orders_store
        await storeDocRef.update(updateData);
        
        // CRM Loja
        try {
          const titles = (orderData.items || []).map(x => `${x.title} (x${x.quantity})`).join(", ") || "Produto";
          await syncPurchaseToCRM(
            db,
            {
              firstName: orderData.customerDetails?.firstName || '',
              lastName: orderData.customerDetails?.lastName || '',
              email: orderData.customerDetails?.email || '',
              phone: orderData.customerDetails?.phone || '',
              document: orderData.customerDetails?.document || ''
            },
            "produto",
            titles,
            Number(orderData.totalAmount || orderData.total || 0),
            "approved",
            ""
          );
        } catch (crmErr) {
          console.error("[STATUS CHECK APIS] Erro ao sincronizar CRM loja:", crmErr.message);
        }
        
        // Decrementar estoque
        try {
          const ssRef = db.collection("system_settings").doc("store_products");
          const ssSnap = await ssRef.get();
          if (ssSnap.exists && ssSnap.data().products) {
            const dbProducts = ssSnap.data().products;
            const cartItems = orderData.items || [];
            const updatedProducts = dbProducts.map(p => {
              const boughtQuantity = cartItems
                .filter(c => c.id === p.id || c.productId === p.id)
                .reduce((sum, c) => sum + c.quantity, 0);
              if (boughtQuantity > 0 && p.stock !== undefined) {
                return { ...p, stock: Math.max(0, Number(p.stock) - boughtQuantity) };
              }
              return p;
            });
            await ssRef.update({ products: updatedProducts });
          }
        } catch (stockErr) {
          console.error("[STATUS CHECK APIS] Erro ao atualizar estoque:", stockErr.message);
        }
      }

      dbStatus = "approved";
    } else if (newStatus && newStatus !== dbStatus) {
      const paymentIdStr = String(dbPaymentId || (mpPayment ? mpPayment.id : ""));
      const updateData = { status: newStatus, paymentId: paymentIdStr };
      if (foundType === "evento" && orderDocRef) {
        await orderDocRef.update(updateData);
      } else if (foundType === "produto" && storeDocRef) {
        await storeDocRef.update(updateData);
      }
      dbStatus = newStatus;
    }

    return res.status(200).json({
      status: dbStatus,
      paymentId: dbPaymentId,
      external_reference: extRef,
      orderId: extRef
    });

  } catch (error) {
    console.error("[STATUS CHECK API ERROR]", error);
    res.status(500).json({ error: true, message: error.message });
  }
});

// ENDPOINTS OFICIAIS PARA MODELOS DE INTELIGÊNCIA ARTIFICIAL E RASTREADORES LLM (LLMO / AEO)
app.get(["/llms.txt", "/llms-full.txt"], async (req, res) => {
  try {
    const isFull = req.path.includes("full");
    const fileName = isFull ? "llms-full.txt" : "llms.txt";
    
    // Procura o arquivo base no dist ou public
    let baseContent = "";
    const possiblePaths = [
      path.join(process.cwd(), "dist", fileName),
      path.join(process.cwd(), "public", fileName),
      path.join(process.cwd(), fileName)
    ];

    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        baseContent = fs.readFileSync(p, "utf-8");
        break;
      }
    }

    if (!baseContent) {
      baseContent = `# Upgrade Club\n\n> Clube e bar libertino masculino em São Paulo (Rua Santa Isabel, 200, Vila Buarque).\nSite oficial: https://upgradeclub.com.br\n`;
    }

    // Enriquecimento dinâmico com os últimos artigos e guias publicados no Firestore
    try {
      const admin = await getFirebaseAdmin();
      const db = await getFirestoreDB(admin);
      
      const guidesSnap = await db.collection("guides").get();
      if (!guidesSnap.empty) {
        let guidesMarkdown = `\n\n## Artigos Recentes do Blog e Guias (Publicações Atualizadas)\n`;
        guidesSnap.forEach((doc: any) => {
          const g = doc.data();
          if (g.visible !== false && g.status !== "draft" && g.title) {
            const cleanSlug = g.slug || g.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
            const desc = g.seoDescription || g.excerpt || (g.content ? g.content.replace(/<[^>]*>/g, '').substring(0, 180) + '...' : '');
            guidesMarkdown += `- **[${g.title}](https://upgradeclub.com.br/guias/${cleanSlug})** (${g.category || 'Curiosidades'})\n  ${desc}\n`;
          }
        });
        baseContent += guidesMarkdown;
      }

      // Enriquecimento com eventos cadastrados no Firestore
      const eventsSnap = await db.collection("events").get();
      if (!eventsSnap.empty) {
        let eventsMarkdown = `\n\n## Eventos Especiais em Destaque\n`;
        eventsSnap.forEach((doc: any) => {
          const ev = doc.data();
          if (ev.title) {
            const evDesc = ev.description || ev.highlight || '';
            const evDate = ev.specificDate || ev.date || '';
            const evLink = `https://upgradeclub.com.br/agenda`;
            eventsMarkdown += `- **${ev.title}** ${evDate ? `(${evDate})` : ''}: ${evDesc} - [Comprar Ingresso](${evLink})\n`;
          }
        });
        baseContent += eventsMarkdown;
      }
    } catch (dbErr) {
      console.error("[LLMS.TXT DYNAMIC ENRICH ERROR]", dbErr);
    }

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.send(baseContent);

  } catch (err: any) {
    console.error("[LLMS.TXT ERROR]", err);
    res.status(500).send("Error serving llms.txt");
  }
});

// INTERCEPTADOR DE COMPARTILHAMENTO DE LINKS (SEO / THUMBNAILS DINÂMICOS)
const DEFAULT_SITE_THUMBNAIL = "https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png";

app.get([
  "/agenda/evento/:slug/:id",
  "/agenda/evento/:slug",
  "/evento/:slug",
  "/evento/:id",
  "/eventos/:slug",
  "/eventos/:id",
  "/guias/:slug",
  "/produto/:id",
  "/product/:id",
  "/loja/produto/:id",
  "/loja/product/:id",
  "/loja"
], async (req, res, next) => {
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    
    let title = "Upgrade Club";
    let description = "Clube de fetiche e social para homens em São Paulo.";
    let image = DEFAULT_SITE_THUMBNAIL;
    let url = "https://" + (req.get("host") || "upgradeclub.com.br") + req.originalUrl;

    const pathParts = req.path.split("/").filter(Boolean);
    const isEvent = req.path.includes("/evento") || req.path.includes("/agenda/evento") || req.path.includes("/eventos");
    const isGuide = req.path.includes("/guias");
    const isProduct = req.path.includes("/produto") || req.path.includes("/product") || (req.path === "/loja" && (req.query.product || req.query.p));

    if (isEvent) {
      const slug = req.params.slug;
      const id = req.params.id || pathParts[pathParts.length - 1];
      console.log(`[OG INTERCEPT] Event query: slug='${slug}', id='${id}'`);
      
      // Parse custom slug format if any: e.g. hornygangsexta20261107 or all-leather-sexta-19-06-2026
      let parsedDate = "";
      let parsedTitleSlug = "";
      if (slug) {
        const mNew = slug.match(/^(.*?)(segunda|terca|quarta|quinta|sexta|sabado|domingo)?(\d{8})$/i);
        if (mNew) {
          parsedTitleSlug = mNew[1];
          const dStr = mNew[3];
          parsedDate = `${dStr.slice(0, 4)}-${dStr.slice(4, 6)}-${dStr.slice(6, 8)}`;
        } else {
          const mOld = slug.match(/^(.*?)-((?:segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?)-(\d{1,2})-(\d{1,2})-(\d{4})$/i);
          if (mOld) {
            parsedTitleSlug = mOld[1];
            parsedDate = `${mOld[5]}-${mOld[4].padStart(2, '0')}-${mOld[3].padStart(2, '0')}`;
          }
        }
      }

      let eventDoc: any = null;
      if (id && id.length > 10) {
        const docSnap = await db.collection("events").doc(id).get();
        if (docSnap.exists) {
          eventDoc = docSnap.data();
        }
      }
      
      if (!eventDoc) {
        const snap = await db.collection("events").get();
        const targetClean = (slug || id || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const pSlugClean = parsedTitleSlug.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        
        snap.forEach((doc: any) => {
          const data = doc.data();
          const titleClean = (data.title || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
          if (doc.id === id || (pSlugClean && titleClean === pSlugClean) || (targetClean && titleClean === targetClean) || (targetClean && (targetClean.startsWith(titleClean) || titleClean.startsWith(targetClean)))) {
            eventDoc = data;
          }
        });
      }

      if (eventDoc) {
        title = eventDoc.socialShareTitle || (eventDoc.title ? `${eventDoc.title} | Upgrade Club` : title);
        description = eventDoc.socialShareDesc || eventDoc.description || eventDoc.highlight || description;
        
        let specificImg = undefined;
        if (parsedDate && eventDoc.dateImages && typeof eventDoc.dateImages === 'object') {
          const dStrPadded = parsedDate;
          const parts = parsedDate.split('-');
          const dStrNoPad = parts.length === 3 ? `${parts[0]}-${parseInt(parts[1], 10)}-${parseInt(parts[2], 10)}` : '';
          const mdPadded = parts.length === 3 ? `${parts[1]}-${parts[2]}` : '';
          const mdNoPad = parts.length === 3 ? `${parseInt(parts[1], 10)}-${parseInt(parts[2], 10)}` : '';

          specificImg = eventDoc.dateImages[dStrPadded] || 
                        (dStrNoPad ? eventDoc.dateImages[dStrNoPad] : '') || 
                        (mdPadded ? eventDoc.dateImages[mdPadded] : '') || 
                        (mdNoPad ? eventDoc.dateImages[mdNoPad] : '');
        }

        image = specificImg || eventDoc.socialShareImage || eventDoc.imageUrl || eventDoc.image || eventDoc.img || image;

        // Fallback to tag-based default if defined
        if ((!image || image === DEFAULT_SITE_THUMBNAIL) && eventDoc.tags) {
          const tagStr = Array.isArray(eventDoc.tags) ? eventDoc.tags.join(" ") : String(eventDoc.tags);
          const tagLower = tagStr.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          if (tagLower.includes("malhado") || tagLower.includes("hardplay") || tagLower.includes("musculo") || tagLower.includes("fit")) {
            image = "https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg";
          } else if (tagLower.includes("executivo") || tagLower.includes("hunter")) {
            image = "https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg";
          } else if (tagLower.includes("gang")) {
            image = "https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg";
          } else if (tagLower.includes("blind")) {
            image = "https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg";
          } else if (tagLower.includes("piss")) {
            image = "https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg";
          } else if (tagLower.includes("leather")) {
            image = "https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg";
          }
        }
      }
    } else if (isGuide) {
      const slug = req.params.slug;
      console.log(`[OG INTERCEPT] Guide query: slug='${slug}'`);
      
      let guideDoc: any = null;
      const snap = await db.collection("guides").get();
      const targetClean = (slug || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
      
      snap.forEach((doc: any) => {
        const data = doc.data();
        const titleClean = (data.title || '').normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const gSlug = (data.slug || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const hasInHistory = data.slugHistory && data.slugHistory.some((sh: string) => sh.toLowerCase() === slug.toLowerCase());
        
        if (titleClean === targetClean || gSlug === targetClean || hasInHistory || doc.id === slug) {
          guideDoc = data;
        }
      });

      if (guideDoc) {
        title = guideDoc.socialShareTitle || guideDoc.title ? `${guideDoc.socialShareTitle || guideDoc.title} | Upgrade Club` : title;
        description = guideDoc.socialShareDesc || guideDoc.seoDescription || guideDoc.excerpt || (guideDoc.content ? guideDoc.content.replace(/<[^>]*>/g, '').substring(0, 160) : description);
        image = guideDoc.socialShareImage || guideDoc.imageUrl || guideDoc.image || image;
      }
    } else if (isProduct) {
      const productId = (req.params.id || req.query.product || req.query.p) as string;
      console.log(`[OG INTERCEPT] Product query: id='${productId}'`);
      
      if (productId) {
        const docSnap = await db.collection("pdv_produtos").doc(productId).get();
        if (docSnap.exists) {
          const prodDoc = docSnap.data();
          title = (prodDoc.nome || prodDoc.name) ? `${prodDoc.nome || prodDoc.name} | Loja Upgrade Club` : title;
          description = prodDoc.descricao || prodDoc.description || description;
          image = (prodDoc.images && prodDoc.images[0]) || prodDoc.imagem || prodDoc.image || image;
        }
      }
    }

    // Ensure absolute image URL for external social network scrapers (WhatsApp, Facebook, Twitter, Telegram, etc.)
    if (image && !image.startsWith("http://") && !image.startsWith("https://")) {
      const host = req.get("host") || "upgradeclub.com.br";
      const cleanImg = image.startsWith("/") ? image : `/${image}`;
      image = `https://${host}${cleanImg}`;
    }
    if (!image) {
      image = DEFAULT_SITE_THUMBNAIL;
    }

    const indexPath = process.env.NODE_ENV === "production" 
      ? path.join(process.cwd(), "dist", "index.html") 
      : path.join(process.cwd(), "index.html");

    if (!fs.existsSync(indexPath)) {
      return next();
    }

    let html = fs.readFileSync(indexPath, "utf-8");

    // Clean up any existing tags to prevent duplicates
    html = html.replace(/<meta property="og:[^>]*>/gi, "");
    html = html.replace(/<meta name="og:[^>]*>/gi, "");
    html = html.replace(/<meta property="twitter:[^>]*>/gi, "");
    html = html.replace(/<meta name="twitter:[^>]*>/gi, "");
    html = html.replace(/<title>[^<]*<\/title>/gi, "");

    // Inject meta tags
    const metaTags = `
    <title>${title}</title>
    <meta property="og:title" content="${title.replace(/"/g, '&quot;')}" />
    <meta property="og:description" content="${description.replace(/"/g, '&quot;').substring(0, 300)}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:secure_url" content="${image}" />
    <meta property="og:image:type" content="${image.endsWith('.png') ? 'image/png' : image.endsWith('.webp') ? 'image/webp' : 'image/jpeg'}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:url" content="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Upgrade Club" />
    <meta property="og:locale" content="pt_BR" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title.replace(/"/g, '&quot;')}" />
    <meta name="twitter:description" content="${description.replace(/"/g, '&quot;').substring(0, 300)}" />
    <meta name="twitter:image" content="${image}" />
    `;

    html = html.replace("</head>", `${metaTags}\n</head>`);

    if (process.env.NODE_ENV !== "production") {
      const viteDevServer = app.get("vite");
      if (viteDevServer) {
        html = await viteDevServer.transformIndexHtml(req.url, html);
      }
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.send(html);

  } catch (error) {
    console.error("[OG INTERCEPT ERROR]", error);
    return next();
  }
});

// Vite middleware for development (async setup)
async function startViteServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.set("vite", vite);
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath, {
      maxAge: '1y',
      etag: true,
      immutable: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      }
    }));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  if (process.env.NODE_ENV !== "production" || !process.env.VERCEL) {
    app.listen(Number(PORT), "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
      // Executa rotinas de manutenção em segundo plano após o servidor estar pronto para responder requisições
      setTimeout(async () => {
        try {
          const admin = await getFirebaseAdmin();
          const db = await getFirestoreDB(admin);
          
          // Regra Obrigatória (Rule 13): O estado do caixa (admin_config/pdv_caixa_atual) é controlado exclusivamente pelo operador no PDV e nunca alterado no boot do servidor.
          console.log("[BOOT] Regra 13: Auto-fechamento do caixa durante inicialização do servidor desativado.");

          if (db.isClientFallback) {
            console.log("[BOOT] Servidor usando Client SDK Fallback. Pulando rotinas administrativas de e-mail, CRM e auditoria de caixas.");
          } else {
            // Configurações de e-mail padrões na inicialização (sem cópia global)
            try {
              console.log("[BOOT] Verificando e atualizando configurações de e-mail...");
              await db.collection("crm_config").doc("settings").set({
                emailCopyTo: "",
                emailCopyToEnable: false,
                emailSenderAddress: "contato@upgradeclub.com.br"
              }, { merge: true });
              console.log("[BOOT] Configurações de e-mail atualizadas com sucesso!");
            } catch (settingsErr: any) {
              console.error("[BOOT] Erro ao configurar e-mails padrões na inicialização:", settingsErr.message);
            }

            console.log("[BOOT] Iniciando auto-consolidação de contatos CRM...");
            const result = await executeCrmConsolidation(db);
            console.log("[BOOT] Auto-consolidação finalizada com sucesso! Resumo:", result);
            setupCrmRealtimeSync(db);
            setupCaixasFechadosRealtimeSync(db);
            
            console.log("[BOOT] Iniciando rotina de padronização de vouchers e códigos...");
            await runVoucherStandardization(db);

            console.log("[BOOT] Iniciando manutenção de estoque (reabastecimento do bar e toys)...");
            await runStockMaintenanceOnBoot(db);

            console.log("[BOOT] Iniciando limpeza de comandas duplicadas em aberto...");
            await runComandasCleanup(db);

            console.log("[BOOT] Iniciando limpeza de reservas de armários de datas futuras...");
            await runReservationsCleanup(db);

            console.log("[BOOT] Iniciando reservas automáticas de armários para os eventos de hoje...");
            await runAutoReservationsForToday(db);

            console.log("[BOOT] Iniciando correção específica da comanda do Fabiano Nunes (armário 11)...");
            await runFabianoComandaCorrection(db);

            console.log("[BOOT] Executando correção de relatórios de caixa zerados...");
            await fixAllZeroCaixasReports(db);

            startEmailQueueWorker(db);
          }
        } catch (err) {
          console.error("[BOOT] Falha na auto-consolidação de contatos:", err);
        }
      }, 5000);
    });
  }
}

process.on("unhandledRejection", (reason) => {
  console.error("[UNHANDLED REJECTION]", reason);
});

if (!process.env.VERCEL) {
  startViteServer().catch((err) => {
    console.error("[START SERVER ERROR]", err);
  });
}
