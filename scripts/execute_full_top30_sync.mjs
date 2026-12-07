import { initializeApp } from 'firebase/app';
import { initializeFirestore, collection, doc, getDocs, setDoc, updateDoc, addDoc, writeBatch } from 'firebase/firestore';
import fs from 'fs';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: 'rgbarclub.firebaseapp.com',
  projectId: 'rgbarclub',
  storageBucket: 'rgbarclub.firebasestorage.app',
  messagingSenderId: '714023951034',
  appId: '1:714023951034:web:90fd7f32d3fc148f0dc083'
};
const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' && (i === 0 || line[i - 1] !== '\\')) {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result.map(s => s.replace(/^"|"$/g, '').trim());
}

function cleanStr(s) {
  return (s || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ALIASES EXPLÍCITOS DE MESCLAGEM
const ALIASES = {
  'MARCIO GIACOMASSI MARIDO': 'MARCIO GIACOMASSI',
  'MARCIO GIACOMASSI PIG': 'MARCIO GIACOMASSI',
  'MÁRCIO GIACOMASSI': 'MARCIO GIACOMASSI',
  'MÁRCIO GIACOMASSI MARIDO': 'MARCIO GIACOMASSI',
  'MÁRCIO GIACOMASSI PIG': 'MARCIO GIACOMASSI',
  'MARCIO GIACOMASSI': 'MARCIO GIACOMASSI',

  'MOACYR BARBARA': 'MOACIR BARBARA',
  'MOACIR BARBARA': 'MOACIR BARBARA',

  'NATAN MON RUIVO': 'NATAN RUIVO',
  'NATAN MON (RUIVO)': 'NATAN RUIVO',
  'NATAN RUIIVO': 'NATAN RUIVO',
  'NATAN RUIVO': 'NATAN RUIVO',

  'GIOVANI RIOS FRQ': 'GIOVANI RIOS',
  'GIOVANNI RIOS': 'GIOVANI RIOS',
  'GIOVANI RIOS': 'GIOVANI RIOS',

  'OSMAR ROSSI LEATHER HARLEY': 'OSMAR ROSSI',
  'OSMAR ROSSI': 'OSMAR ROSSI',

  'MILTON G.': 'MILTON G',
  'MILTON G': 'MILTON G',

  'DENIS (ATOR)': 'DENIS ATOR',
  'DENIS ATOR': 'DENIS ATOR',

  'DJALMA JORGE SHOW': 'DJALMA JORGE',
  'DJALMA JORGE': 'DJALMA JORGE',

  'TIAGO YOUSEF BKP': 'TIAGO YOUSEF',
  'TIAGO YOUSEF': 'TIAGO YOUSEF',

  'MARIO PIRES BKP': 'MARIO PIRES',
  'MARIO PIRES': 'MARIO PIRES',

  'JOAO SORIMA BKP': 'JOAO SORIMA',
  'JOAO SORIMA': 'JOAO SORIMA',

  'RICARDO CARECA LEATHER ZAP': 'RICARDO CARECA LEATHER',
  'RICARDO CARECA LEATHER': 'RICARDO CARECA LEATHER',

  'BETO LEATHER FIST': 'BETO LEATHER',
  'BETO LEATHER': 'BETO LEATHER',

  'KOOL CHINES BKP': 'KOOL CHINES',
  'KOOL CHINES': 'KOOL CHINES',

  'DENIS ROSA BKP': 'DENIS ROSA',
  'DENIS ROSA': 'DENIS ROSA',

  'THIAGO LEATHER BEZERRA': 'THIAGO LEATHER FISTER',
  'THIAGO LEATHER': 'THIAGO LEATHER FISTER'
};

function getCanonical(rawName) {
  let cleaned = cleanStr(rawName);
  if (ALIASES[cleaned]) return ALIASES[cleaned];

  let stripped = cleaned.replace(/\s+(BKP|ZAP)$/g, '').trim();
  if (ALIASES[stripped]) return ALIASES[stripped];

  let simplified = stripped
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\b(MARIDO|PIG|LEATHER HARLEY|FRQ|SHOW|OFT|ATOR)\b/g, '')
    .trim()
    .replace(/\s+/g, ' ');

  if (ALIASES[simplified]) return ALIASES[simplified];

  return stripped;
}

function generateVoucherCode(prefix) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let random = '';
  for (let i = 0; i < 6; i++) {
    random += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${random}`;
}

async function run() {
  console.log("=== INICIANDO INTEGRAÇÃO CONSOLIDADA 2022-2026 COM BANCO DE DADOS ===");

  // 1. Ler CSV
  const rawLines = fs.readFileSync('scripts/RG_Clientes_Consolidado.csv', 'utf8')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  const clusters = new Map();

  for (let i = 1; i < rawLines.length; i++) {
    const cols = parseCSVLine(rawLines[i]);
    if (!cols[0]) continue;
    
    const nomeOriginal = cols[0];
    const vendasDistintas = parseInt(cols[1], 10) || 0;
    const gastoStr = cols[2].replace('.', '').replace(',', '.');
    const gastoTotal = parseFloat(gastoStr) || 0;
    const linhasPgto = parseInt(cols[3], 10) || 0;
    const nomesEncontrados = cols[4] || cols[0];
    const anos = cols[5] || '';

    const targetKey = getCanonical(nomeOriginal);
    
    if (!clusters.has(targetKey)) {
      const anosSet = new Set(anos.split(',').map(s => s.trim()).filter(Boolean));
      const nomesSet = new Set(nomesEncontrados.split('|').map(s => s.trim()).filter(Boolean));
      nomesSet.add(nomeOriginal);

      clusters.set(targetKey, {
        nomeConsolidado: targetKey,
        vendasDistintas,
        gastoTotal,
        linhasPgto,
        nomesEncontrados: nomesSet,
        anos: anosSet
      });
    } else {
      const existing = clusters.get(targetKey);
      existing.vendasDistintas += vendasDistintas;
      existing.gastoTotal += gastoTotal;
      existing.linhasPgto += linhasPgto;
      
      anos.split(',').map(s => s.trim()).filter(Boolean).forEach(a => existing.anos.add(a));
      nomesEncontrados.split('|').map(s => s.trim()).filter(Boolean).forEach(n => existing.nomesEncontrados.add(n));
      existing.nomesEncontrados.add(nomeOriginal);
    }
  }

  console.log(`Total de clientes consolidados e mesclados da planilha: ${clusters.size}`);

  const consolidatedList = Array.from(clusters.values()).map(c => ({
    ...c,
    nomesEncontrados: Array.from(c.nomesEncontrados).join(' | '),
    anos: Array.from(c.anos).sort().join(',')
  }));

  // 2. Filtrar consumidores não identificados e proprietário Anderson Alberto Gomes
  const filteredForRanking = consolidatedList.filter(c => {
    const norm = cleanStr(c.nomeConsolidado);
    if (norm.includes('CONSUMIDOR NAO IDENTIFICADO') || norm.includes('CONSUMIDOR')) return false;
    if (norm.includes('CLIENTE AVULSO') || norm === 'AVULSO') return false;
    if (norm.includes('ANDERSON ALBERTO GOMES') || (norm.includes('ANDERSON') && (norm.includes('ALBERTO') || norm.includes('GOMES')))) return false;
    return true;
  });

  filteredForRanking.sort((a, b) => {
    if (b.gastoTotal !== a.gastoTotal) {
      return b.gastoTotal - a.gastoTotal;
    }
    return b.vendasDistintas - a.vendasDistintas;
  });

  const top30 = filteredForRanking.slice(0, 30);

  // 3. Carregar todos os contatos do Firestore
  console.log("\nCarregando contatos existentes do Firestore (crm_contatos)...");
  const crmSnap = await getDocs(collection(db, 'crm_contatos'));
  const dbContatos = crmSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  console.log(`Contatos existentes no Firestore: ${dbContatos.length}`);

  // 4. Cruzamento e Atualização / Cadastro no Firestore para o Top 30 e clientes notáveis
  console.log("\nProcessando Top 30 clientes para atribuição de Vouchers e Entrada VIP...");

  const top30Final = [];
  const emailsToQueue = [];

  for (let idx = 0; idx < top30.length; idx++) {
    const c = top30[idx];
    const pos = idx + 1;
    const cNomeNorm = cleanStr(c.nomeConsolidado);
    const words = cNomeNorm.split(' ');
    const firstWord = words[0];
    const lastWord = words.length > 1 ? words[words.length - 1] : '';

    // Match inteligente
    let matchedDoc = dbContatos.find(ct => {
      const ctNomeCompleto = cleanStr(`${ct.nome || ''} ${ct.sobrenome || ''}`);
      if (!ctNomeCompleto) return false;
      if (ctNomeCompleto === cNomeNorm) return true;
      if (c.nomesEncontrados.split('|').map(s => cleanStr(s)).includes(ctNomeCompleto)) return true;
      if (words.length >= 2) {
        const ctWords = ctNomeCompleto.split(' ');
        if (ctWords.length >= 2 && ctWords[0] === firstWord && ctWords[ctWords.length - 1] === lastWord) {
          return true;
        }
      }
      return false;
    });

    // Se for Thiago Leather Fister, match com Thiago Leather Bezerra se existir
    if (!matchedDoc && cNomeNorm.includes('THIAGO') && cNomeNorm.includes('LEATHER')) {
      matchedDoc = dbContatos.find(ct => ct.id === 'wc57azk5gie' || cleanStr(`${ct.nome || ''} ${ct.sobrenome || ''}`).includes('THIAGO LEATHER'));
    }
    // Se for Natan Ruivo, match com Natan Ruiivo
    if (!matchedDoc && cNomeNorm.includes('NATAN')) {
      matchedDoc = dbContatos.find(ct => ct.id === '2jofvse2q1q' || cleanStr(`${ct.nome || ''} ${ct.sobrenome || ''}`).includes('NATAN RUI'));
    }

    // Gerar Vouchers únicos para sábado 31 de Outubro
    const voucherConsumoCode = generateVoucherCode('VIP30');
    const voucherEntradaCode = generateVoucherCode('VIPENTRADA');
    const dataValidade = '2026-10-31';

    const voucherConsumoObj = {
      code: voucherConsumoCode,
      type: 'consumacao',
      title: 'Voucher R$ 30,00 Consumação Bar (Top 30 Membros)',
      amount: 30,
      validUntil: dataValidade,
      validade: dataValidade,
      used: false,
      createdAt: new Date().toISOString()
    };

    const voucherEntradaObj = {
      code: voucherEntradaCode,
      type: 'vip',
      title: 'Entrada VIP Cortesia - Sábado 31 de Outubro',
      amount: 0,
      validUntil: dataValidade,
      validade: dataValidade,
      used: false,
      createdAt: new Date().toISOString()
    };

    let targetDocId = '';
    let clienteNome = '';
    let clienteEmail = '';
    let clienteWhatsapp = '';
    let clienteCpf = '';

    if (matchedDoc) {
      targetDocId = matchedDoc.id;
      clienteNome = `${matchedDoc.nome || ''} ${matchedDoc.sobrenome || ''}`.trim() || c.nomeConsolidado;
      clienteEmail = (matchedDoc.email || '').trim().toLowerCase();
      clienteWhatsapp = matchedDoc.whatsapp || '';
      clienteCpf = matchedDoc.cpf || matchedDoc.documento || '';

      const existingVouchers = Array.isArray(matchedDoc.vouchers) ? matchedDoc.vouchers : [];
      const existingTags = Array.isArray(matchedDoc.tags) ? matchedDoc.tags : [];
      const updatedTags = Array.from(new Set([...existingTags, 'TOP_30_VIP', 'VOUCHER_30', 'VIP_31_OUT', 'CONSOLIDADO_DATACAIXA']));

      const updatedPayload = {
        valorTotalGasto: Math.max(Number(matchedDoc.valorTotalGasto || 0), c.gastoTotal),
        totalVisitas: Math.max(Number(matchedDoc.totalVisitas || 0), c.vendasDistintas),
        rankingTop30: pos,
        codigoVoucher: voucherConsumoCode,
        voucherStatus: 'Ativo',
        voucherValor: 30,
        validadeVoucher: dataValidade,
        vouchers: [...existingVouchers, voucherConsumoObj, voucherEntradaObj],
        tags: updatedTags,
        beneficioTop30: {
          ativo: true,
          posicaoRanking: pos,
          dataEvento: dataValidade,
          voucherConsumoCode,
          voucherEntradaCode,
          consumacaoValor: 30,
          entradaVip: true,
          geradoEm: new Date().toISOString()
        },
        historicoDataCaixa: {
          gastoConsolidado: c.gastoTotal,
          visitasConsolidadas: c.vendasDistintas,
          anos: c.anos,
          nomesEncontrados: c.nomesEncontrados
        },
        updatedAt: new Date().toISOString()
      };

      await updateDoc(doc(db, 'crm_contatos', targetDocId), updatedPayload);
      console.log(`[ATUALIZADO CRM] #${pos} ${c.nomeConsolidado} (ID: ${targetDocId}) -> Vouchers ${voucherConsumoCode} & ${voucherEntradaCode}`);

    } else {
      // Criar Novo Contato no CRM
      const newRef = doc(collection(db, 'crm_contatos'));
      targetDocId = newRef.id;
      clienteNome = c.nomeConsolidado;

      const wordsSplit = clienteNome.split(' ');
      const pNome = wordsSplit[0] || '';
      const sNome = wordsSplit.slice(1).join(' ') || '';

      const newContactPayload = {
        nome: pNome,
        sobrenome: sNome,
        email: '',
        whatsapp: '',
        cpf: '',
        documento: '',
        status: 'ATIVO',
        classificacao: 'MEMBRO_VIP',
        tags: ['TOP_30_VIP', 'VOUCHER_30', 'VIP_31_OUT', 'CONSOLIDADO_DATACAIXA', 'CLIENTE_HISTORICO'],
        canais: ['PDV', 'DATACAIXA'],
        origem: 'DataCaixa 2022-2026',
        valorTotalGasto: c.gastoTotal,
        totalVisitas: c.vendasDistintas,
        rankingTop30: pos,
        codigoVoucher: voucherConsumoCode,
        voucherStatus: 'Ativo',
        voucherValor: 30,
        validadeVoucher: dataValidade,
        vouchers: [voucherConsumoObj, voucherEntradaObj],
        beneficioTop30: {
          ativo: true,
          posicaoRanking: pos,
          dataEvento: dataValidade,
          voucherConsumoCode,
          voucherEntradaCode,
          consumacaoValor: 30,
          entradaVip: true,
          geradoEm: new Date().toISOString()
        },
        historicoDataCaixa: {
          gastoConsolidado: c.gastoTotal,
          visitasConsolidadas: c.vendasDistintas,
          anos: c.anos,
          nomesEncontrados: c.nomesEncontrados
        },
        dataCadastro: '28/10/2026',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await setDoc(newRef, newContactPayload);
      console.log(`[CRIADO NOVO CRM] #${pos} ${c.nomeConsolidado} (ID: ${targetDocId}) -> Vouchers ${voucherConsumoCode} & ${voucherEntradaCode}`);
    }

    // Registrar o ingresso VIP na coleção 'compras' para validação imediata no Balcão PDV
    const compraVipPayload = {
      codigoIngresso: voucherEntradaCode,
      codigoVoucher: voucherEntradaCode,
      clienteNome: clienteNome.toUpperCase(),
      email: clienteEmail || 'vip@rgbarclub.com.br',
      whatsapp: clienteWhatsapp || '',
      dataCompra: new Date().toISOString(),
      dataEvento: dataValidade,
      eventoNome: 'Festa de Sábado - 31 de Outubro (Entrada VIP Cortesia)',
      tipoIngresso: 'vip',
      subTipoIngresso: 'convidado',
      isVipCortesia: true,
      valor: 0,
      totalAmount: 0,
      status: 'approved',
      usado: false,
      origem: 'TOP_30_BENEFICIO',
      observacao: `Benefício Top 30 Membros Mais Assíduos (Posição #${pos})`
    };

    await addDoc(collection(db, 'compras'), compraVipPayload);

    // Preparar dados do Top 30
    top30Final.push({
      posicao: pos,
      nome: clienteNome,
      email: clienteEmail,
      whatsapp: clienteWhatsapp,
      gastoTotal: c.gastoTotal,
      visitas: c.vendasDistintas,
      anos: c.anos,
      voucherConsumoCode,
      voucherEntradaCode,
      crmDocId: targetDocId
    });

    // Se tiver email cadastrado, preparar o disparo pela fila oficial 'email_queue'
    if (clienteEmail && clienteEmail.includes('@') && !clienteEmail.includes('temp') && !clienteEmail.includes('exemplo')) {
      const emailHtml = `
      <div style="background-color: #0A0A0A; color: #FFFFFF; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #1A1A1A 0%, #000000 100%); padding: 32px 24px; text-align: center; border-bottom: 2px solid #FF4D00;">
          <h1 style="color: #FF4D00; font-size: 26px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; margin: 0 0 8px 0;">RG BAR CLUB</h1>
          <p style="color: #E0E0E0; font-size: 14px; letter-spacing: 1px; text-transform: uppercase; margin: 0;">Reconhecimento Oficial de Membro de Honra</p>
        </div>

        <div style="padding: 32px 24px;">
          <h2 style="color: #FFFFFF; font-size: 20px; font-weight: bold; margin-top: 0;">Olá, ${clienteNome}! 🏆</h2>
          <p style="color: #CCCCCC; font-size: 15px; line-height: 1.6;">
            É com enorme orgulho e gratidão que informamos que você é <strong>um dos frequentadores e membros mais assíduos do RG Bar Club</strong>, ocupando o <strong>Top 30 Oficial</strong> do nosso histórico consolidado de 2022 a 2026.
          </p>
          <p style="color: #CCCCCC; font-size: 15px; line-height: 1.6;">
            Para celebrar a sua parceria e lealdade, preparamos <strong>dois presentes VIP exclusivos</strong> para você aproveitar neste <strong>sábado agora, dia 31 de outubro</strong>:
          </p>

          <!-- BOX PRESENTE 1 -->
          <div style="background-color: #141414; border-left: 4px solid #10B981; padding: 20px; border-radius: 8px; margin: 24px 0;">
            <div style="display: flex; align-items: center; margin-bottom: 8px;">
              <span style="font-size: 24px; margin-right: 10px;">🍹</span>
              <strong style="color: #10B981; font-size: 16px; text-transform: uppercase; letter-spacing: 1px;">VOUCHER DE R$ 30,00 DE CONSUMAÇÃO</strong>
            </div>
            <p style="color: #EEEEEE; font-size: 14px; margin: 8px 0 12px 0;">
              Crédito livre para consumo no bar e drinks de sua preferência.
            </p>
            <div style="background-color: #000000; padding: 12px; border-radius: 6px; border: 1px dashed #10B981; text-align: center;">
              <span style="color: #888888; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; display: block; margin-bottom: 4px;">Código de Resgate no Bar</span>
              <strong style="color: #FFFFFF; font-family: monospace; font-size: 20px; letter-spacing: 3px;">${voucherConsumoCode}</strong>
            </div>
          </div>

          <!-- BOX PRESENTE 2 -->
          <div style="background-color: #141414; border-left: 4px solid #A855F7; padding: 20px; border-radius: 8px; margin: 24px 0;">
            <div style="display: flex; align-items: center; margin-bottom: 8px;">
              <span style="font-size: 24px; margin-right: 10px;">🎟️</span>
              <strong style="color: #A855F7; font-size: 16px; text-transform: uppercase; letter-spacing: 1px;">ENTRADA VIP CORTESIA</strong>
            </div>
            <p style="color: #EEEEEE; font-size: 14px; margin: 8px 0 12px 0;">
              Válido para entrada gratuita na festa deste <strong>sábado, dia 31 de Outubro</strong>.
            </p>
            <div style="background-color: #000000; padding: 12px; border-radius: 6px; border: 1px dashed #A855F7; text-align: center;">
              <span style="color: #888888; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; display: block; margin-bottom: 4px;">Código de Entrada VIP</span>
              <strong style="color: #FFFFFF; font-family: monospace; font-size: 20px; letter-spacing: 3px;">${voucherEntradaCode}</strong>
            </div>
          </div>

          <div style="background-color: #1A1A1A; border: 1px solid rgba(255,255,255,0.08); padding: 16px; border-radius: 8px; margin-top: 24px;">
            <h4 style="color: #FF4D00; font-size: 13px; text-transform: uppercase; margin: 0 0 8px 0;">Como utilizar seus benefícios:</h4>
            <p style="color: #AAAAAA; font-size: 13px; margin: 0; line-height: 1.5;">
              1. Na portaria de entrada, basta informar o seu nome ou apresentar o código <strong>${voucherEntradaCode}</strong>.<br />
              2. No bar, ao abrir sua comanda, informe o código <strong>${voucherConsumoCode}</strong> para aplicar o desconto de R$ 30,00 diretamente no seu consumo.
            </p>
          </div>

          <p style="color: #888888; font-size: 13px; text-align: center; margin-top: 32px;">
            Aguardamos você neste sábado para celebrarmos juntos mais uma noite inesquecível no RG Bar Club!
          </p>
        </div>

        <div style="background-color: #050505; padding: 20px 24px; text-align: center; border-top: 1px solid rgba(255,255,255,0.05); font-size: 12px; color: #666666;">
          RG Bar Club — São Paulo / SP<br />
          Este e-mail é exclusivo e intransferível para o membro associado.
        </div>
      </div>
      `;

      emailsToQueue.push({
        to: clienteEmail,
        subject: `🏆 ${clienteNome}, você ganhou um Voucher de R$ 30 + Entrada VIP para Sábado (31/10)!`,
        htmlContent: emailHtml,
        status: 'pending',
        flowId: 'top30_vip_beneficio',
        createdAt: new Date().toISOString(),
        scheduledAt: new Date().toISOString()
      });
    }
  }

  // 5. Salvar emails na fila 'email_queue'
  console.log(`\nEnfileirando ${emailsToQueue.length} e-mails na coleção email_queue...`);
  for (const mail of emailsToQueue) {
    await addDoc(collection(db, 'email_queue'), mail);
    console.log(`[EMAIL QUEUE ADICIONADO] Para: ${mail.to} | Assunto: ${mail.subject}`);
  }

  // 6. Gravar ranking consolidado no Firestore em 'config/ranking_clientes_consolidado'
  console.log("\nGravando ranking consolidado em config/ranking_clientes_consolidado...");
  await setDoc(doc(db, 'config', 'ranking_clientes_consolidado'), {
    totalClientesConsolidados: clusters.size,
    atualizadoEm: new Date().toISOString(),
    top30: top30Final,
    top100: filteredForRanking.slice(0, 100).map((c, i) => ({
      posicao: i + 1,
      nome: c.nomeConsolidado,
      gastoTotal: c.gastoTotal,
      visitas: c.vendasDistintas,
      anos: c.anos
    }))
  });

  // Salvar relatório local
  fs.writeFileSync('scripts/resultado_final_top30.json', JSON.stringify(top30Final, null, 2));
  console.log("\n=== PROCESSO CONCLUÍDO COM SUCESSO! ===");
}

run().catch(err => {
  console.error("Erro no processamento:", err);
  process.exit(1);
});
