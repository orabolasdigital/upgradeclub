import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { collection, query, where, getDocs, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import { BRAND_LOGOS } from "../data/assets";

// Helper to format currency
const formatMoney = (val: number) => `R$ ${Number(val || 0).toFixed(2).replace(".", ",")}`;
const parseDate = (d: any) => d ? new Date(d) : new Date();

const getBase64ImageWithRatioFromURL = (url: string): Promise<{ dataUrl: string; ratio: number }> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const ratio = img.height > 0 ? img.width / img.height : 1;
            resolve({ dataUrl: canvas.toDataURL('image/png'), ratio });
            return;
          }
        } catch {
          // fallback
        }
        resolve({ dataUrl: "", ratio: 1 });
      };
      img.onerror = () => resolve({ dataUrl: "", ratio: 1 });
      img.src = url;
    });
};

async function getReportData(relatorio: any, isFinalizing = false) {
  const dataAbertura = parseDate(relatorio.dataAbertura);
  const dataFechamento = relatorio.dataFechamento ? parseDate(relatorio.dataFechamento) : new Date();

  // 1. Fetch all products and PDV category taxation settings
  const [pdvSettingsSnap, prodsSnap] = await Promise.all([
    getDoc(doc(db, "system_settings", "pdv")),
    getDocs(collection(db, "pdv_produtos"))
  ]);
  const tributacaoConfig: Record<string, any> = pdvSettingsSnap.exists() ? (pdvSettingsSnap.data().tributacao || {}) : {};
  const catMap = new Map();
  const prodMap = new Map();
  prodsSnap.forEach((d) => {
    const p = d.data();
    prodMap.set(p.nome, p);
    prodMap.set(d.id, p);
  });

  // 2. Fetch all comandas pagas between abertura and fechamento (with tolerance window for events)
  const qComandas = query(collection(db, "comandas"), where("status", "==", "paga"));
  const comSnap = await getDocs(qComandas);
  const inicioJanela = new Date(dataAbertura.getTime() - 3600000); // 1h antes
  const fimJanela = new Date(dataFechamento.getTime() + 1800000);   // 30m após

  let comandas = comSnap.docs
    .map(d => ({ id: d.id, ...d.data() } as any))
    .filter(c => {
       const hSaida = c.horaSaida ? new Date(c.horaSaida) : null;
       const hEntrada = c.horaEntrada ? new Date(c.horaEntrada) : null;
       const cDate = c.createdAt ? new Date(c.createdAt) : null;
       const dates = [hSaida, hEntrada, cDate].filter(Boolean) as Date[];
       return dates.some(d => d >= inicioJanela && d <= fimJanela);
    });

  // 3. Fetch compras, orders e events for this event/day
  const [comprasSnap, ordersSnap, eventsSnap] = await Promise.all([
    getDocs(collection(db, "compras")),
    getDocs(collection(db, "orders")),
    getDocs(collection(db, "events"))
  ]);

  const eventDateMap: Record<string, string> = {};
  eventsSnap.docs.forEach(d => {
    const ed = d.data();
    if (ed.title && ed.date) {
      eventDateMap[ed.title.toLowerCase().trim()] = ed.date;
    }
  });

  const normalizeTicketDate = (raw: any): string | null => {
    if (!raw || typeof raw !== 'string') return null;
    const clean = raw.split(/[\s,T]+/)[0].trim();
    if (clean.includes('/')) {
      const parts = clean.split('/');
      if (parts.length === 3) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    } else if (clean.includes('-')) {
      const parts = clean.split('-');
      if (parts.length === 3) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    }
    return null;
  };

  const getLocalDateStr = (dVal: any): string | null => {
    if (!dVal) return null;
    try {
      const d = dVal?.toDate ? dVal.toDate() : new Date(dVal);
      if (isNaN(d.getTime())) return null;
      const br = new Date(d.getTime() - 3 * 3600000);
      return br.toISOString().split('T')[0];
    } catch {
      return null;
    }
  };

  const shiftDateKey = getLocalDateStr(dataAbertura) || (relatorio.dataFechamento ? getLocalDateStr(dataFechamento) : null);
  const targetEventName = (relatorio.evento || "").replace(/^Antecipado:\s*/i, '').trim().toLowerCase();

  const isTicketMatch = (dt: string | null, ev: string) => {
    if (!shiftDateKey) return false;
    if (dt === shiftDateKey) {
      if (!targetEventName || targetEventName === 'sem evento' || !ev || targetEventName.includes(ev) || ev.includes(targetEventName)) {
        return true;
      }
    }
    return false;
  };

  const compras = comprasSnap.docs
    .map(d => ({ id: d.id, ...d.data() } as any))
    .filter(c => {
       if (c.status === 'cancelado' || c.status === 'cancelled') return false;
       const st = (c.statusPagamento || c.status || '').toLowerCase();
       const isApproved = ['approved', 'aprovado', 'pago', 'usado', 'concluido'].includes(st) || c.usado === true;
       if (!isApproved) return false;

       let dt = normalizeTicketDate(c.eventDate || c.dateStr || c.dataEvento || c.date || c.ingresso?.dateStr || c.ingresso?.eventDate || c.ingresso?.dataEvento);
       const ev = (c.nomeEvento || c.title || c.items?.title || c.ingresso?.eventoNome || '').replace(/^Antecipado:\s*/i, '').trim().toLowerCase();
       if (!dt && ev && eventDateMap[ev]) dt = eventDateMap[ev];
       if (!dt) dt = getLocalDateStr(c.dataCompra || c.createdAt || c.dataHora);

       return isTicketMatch(dt, ev);
    });

  const ordersTickets = ordersSnap.docs
    .map(d => ({ id: d.id, ...d.data() } as any))
    .filter(o => {
       if (o.status === 'cancelado' || o.status === 'cancelled') return false;
       const isTicket = o.type === 'evento' || o.items?.title?.toLowerCase()?.includes('ingresso') || o.ingresso;
       const st = (o.status || '').toLowerCase();
       const isApproved = isTicket && ['approved', 'aprovado', 'pago', 'paid'].includes(st);
       if (!isApproved) return false;

       let dt = normalizeTicketDate(o.eventDate || o.dateStr || o.dataEvento || o.date || o.ingresso?.dateStr || o.ingresso?.eventDate || o.ingresso?.dataEvento);
       const ev = (o.items?.title || o.nomeEvento || o.title || '').replace(/^Antecipado:\s*/i, '').trim().toLowerCase();
       if (!dt && ev && eventDateMap[ev]) dt = eventDateMap[ev];
       if (!dt) dt = getLocalDateStr(o.createdAt || o.data || o.dataHora);

       return isTicketMatch(dt, ev);
    });

  const allOnlinePurchases = [
    ...compras,
    ...ordersTickets.map(o => ({
      ...o,
      valorTotal: o.total || o.totalAmount || o.price || o.valor || 0,
      clienteNome: o.customerDetails?.firstName ? `${o.customerDetails.firstName} ${o.customerDetails.lastName || ''}`.trim() : (o.clienteNome || 'Cliente'),
      codigoIngresso: o.id
    }))
  ];

  // Index all online purchases to cross-reference ticket values and attendance
  const onlineByCode = new Map<string, any>();
  const onlineByCpf = new Map<string, any>();
  const onlineByEmail = new Map<string, any>();
  const onlineByName = new Map<string, any>();

  allOnlinePurchases.forEach((p) => {
    const cod = String(p.codigoIngresso || p.id || "").trim();
    if (cod) {
      onlineByCode.set(cod, p);
      onlineByCode.set(cod.toUpperCase(), p);
    }

    const cpfClean = String(p.clienteCpf || p.customerDetails?.document || "").replace(/\D/g, "");
    if (cpfClean.length >= 11) {
      onlineByCpf.set(cpfClean, p);
    }

    const emailClean = String(p.email || p.customerEmail || p.clienteEmail || "").toLowerCase().trim();
    if (emailClean && emailClean.includes("@")) {
      onlineByEmail.set(emailClean, p);
    }

    const nameClean = String(p.clienteNome || p.nome || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (nameClean && nameClean.length > 5 && !nameClean.includes("cliente")) {
      onlineByName.set(nameClean, p);
    }
  });

  // Calculate Blocks
  let totaisGlobais = {
     entradas: 0, // value
     qtdEntradas: 0,
     consumo: 0, // value
     qtdItensConsumidos: 0,
     vendido: 0, // value
     descontos: 0,
     ticketMedioEntrada: 0,
     ticketMedioConsumo: 0,
     ticketMedioGeral: 0,
     qtdComandas: comandas.length,
     qtdClientes: 0,
     qtdArmarios: new Set()
  };

  const blocosPagamento: Record<string, any> = {
    "Débito": { qtdEntradas: 0, valorEntradas: 0, qtdItens: 0, valorConsumo: 0, total: 0, qtdComandas: 0, comandas: [] },
    "Crédito": { qtdEntradas: 0, valorEntradas: 0, qtdItens: 0, valorConsumo: 0, total: 0, qtdComandas: 0, comandas: [] },
    "PIX": { qtdEntradas: 0, valorEntradas: 0, qtdItens: 0, valorConsumo: 0, total: 0, qtdComandas: 0, comandas: [] },
    "Dinheiro": { qtdEntradas: 0, valorEntradas: 0, qtdItens: 0, valorConsumo: 0, total: 0, qtdComandas: 0, comandas: [] }
  };

  const produtosVendidos: Record<string, Record<string, any>> = {};
  
  let receitaTributavel = 0;
  let tributosEstimados = 0;

  // Indicadores extras
  let clientesNovos = 0;
  let entradasBalcao = 0;
  let entradasSite = 0;
  let entradasPromo = 0;
  let entradasVIP = 0;
  let somaPermanenciaMins = 0;

  for (const c of comandas) {
    const desc = Number(c.desconto || 0);

    const norm = (s: any) =>
      String(s || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

    const cTipoIngresso = norm(c.tipoIngresso);
    const cSubTipoIngresso = norm(c.subTipoIngresso);
    const cIngTipo = norm(c.ingresso?.tipo);
    const cIngSubTipo = norm(c.ingresso?.subTipo);

    // Find match in online purchases
    const codSite = String(c.codigoSite || c.ingresso?.codigoSite || "").trim();
    const cCpfClean = String(c.clienteCpf || c.clienteDocumento || "").replace(/\D/g, "");
    const cEmailClean = String(c.clienteEmail || "").toLowerCase().trim();
    const cNameClean = norm(c.clienteNome).replace(/\s+/g, " ");

    let matchedPurchase: any = null;
    if (codSite && (onlineByCode.has(codSite) || onlineByCode.has(codSite.toUpperCase()))) {
      matchedPurchase = onlineByCode.get(codSite) || onlineByCode.get(codSite.toUpperCase());
    } else if (cCpfClean && cCpfClean.length >= 11 && onlineByCpf.has(cCpfClean)) {
      matchedPurchase = onlineByCpf.get(cCpfClean);
    } else if (cEmailClean && cEmailClean.includes("@") && onlineByEmail.has(cEmailClean)) {
      matchedPurchase = onlineByEmail.get(cEmailClean);
    } else if (cNameClean && cNameClean.length > 5 && onlineByName.has(cNameClean)) {
      matchedPurchase = onlineByName.get(cNameClean);
    }

    // Classification of ticket type
    const isAniversariante = Boolean(
      c.isAniversariante ||
      cSubTipoIngresso.includes("aniver") ||
      cTipoIngresso.includes("aniver") ||
      cIngSubTipo.includes("aniver") ||
      cIngTipo.includes("aniver")
    );

    const isVip = Boolean(
      !isAniversariante && (
        c.isVipCortesia ||
        c.isVipVitalicio ||
        cTipoIngresso.includes("vip") ||
        cTipoIngresso.includes("cortesia") ||
        cSubTipoIngresso.includes("vip") ||
        cSubTipoIngresso.includes("cortesia") ||
        cSubTipoIngresso.includes("vitalicio") ||
        cIngTipo.includes("vip") ||
        cIngTipo.includes("cortesia") ||
        cIngSubTipo.includes("vip") ||
        cIngSubTipo.includes("cortesia") ||
        cIngSubTipo.includes("vitalicio")
      )
    );

    const isPromo = Boolean(
      !isAniversariante && !isVip && (
        c.isPromo ||
        cTipoIngresso.includes("promo") ||
        cSubTipoIngresso.includes("promo") ||
        cSubTipoIngresso.includes("desafio") ||
        cSubTipoIngresso.includes("fist") ||
        cSubTipoIngresso.includes("leather") ||
        cSubTipoIngresso.includes("hora") ||
        cSubTipoIngresso.includes("interativo") ||
        cSubTipoIngresso.includes("fidelidade") ||
        cIngTipo.includes("promo") ||
        cIngSubTipo.includes("promo") ||
        cIngSubTipo.includes("desafio") ||
        cIngSubTipo.includes("fist") ||
        cIngSubTipo.includes("leather") ||
        cIngSubTipo.includes("hora")
      )
    );

    const isSite = Boolean(
      !isAniversariante && !isVip && !isPromo && (
        matchedPurchase ||
        c.isAntecipado ||
        Boolean(codSite) ||
        cTipoIngresso.includes("site") ||
        cTipoIngresso.includes("antecipado") ||
        cIngTipo.includes("site") ||
        cIngTipo.includes("antecipado")
      )
    );

    let tipoEntradaFormatada = "Balcão";
    let vEntrada = 0;

    if (isAniversariante) {
      tipoEntradaFormatada = "Aniversariante";
      vEntrada = 0;
      entradasVIP++;
    } else if (isVip) {
      tipoEntradaFormatada = "VIP Cortesia";
      vEntrada = 0;
      entradasVIP++;
    } else if (isPromo) {
      tipoEntradaFormatada = "Promocional";
      const rawVal = Number(c.ingresso?.valor !== undefined ? c.ingresso.valor : (c.valorEntrada || 0));
      vEntrada = isNaN(rawVal) ? 0 : rawVal;
      entradasPromo++;
    } else if (isSite) {
      tipoEntradaFormatada = "Site Antecipado";
      if (matchedPurchase) {
        vEntrada = Number(matchedPurchase.valorTotal || matchedPurchase.valor || matchedPurchase.total || matchedPurchase.price || 0);
      }
      if (!vEntrada && Number(c.ingresso?.valor || 0) > 0) {
        vEntrada = Number(c.ingresso.valor);
      }
      if (!vEntrada && Number(c.valorEntrada || 0) > 0) {
        vEntrada = Number(c.valorEntrada);
      }
      if (!vEntrada) {
        const configuredAdvance = relatorio.eventoPriceAdvance ? Number(relatorio.eventoPriceAdvance) : 60;
        vEntrada = configuredAdvance;
      }
      entradasSite++;
    } else {
      tipoEntradaFormatada = "Balcão";
      const rawVal = Number(c.ingresso?.valor !== undefined ? c.ingresso.valor : (c.valorEntrada || 0));
      vEntrada = isNaN(rawVal) ? 0 : rawVal;
      entradasBalcao++;
    }

    const vConsumo = c.itens ? c.itens.reduce((acc: number, it: any) => acc + (Number(it.preco)*Number(it.qtd)), 0) : 0;
    const vTotal = vEntrada + vConsumo - desc;
    
    // Store back on object so table generation uses the correct values
    c.valorEntrada = vEntrada;
    c.tipoEntrada = tipoEntradaFormatada;
    c.valorConsumo = vConsumo;
    c.valorTotal = vTotal;
    
    totaisGlobais.entradas += vEntrada;
    if (vEntrada > 0) totaisGlobais.qtdEntradas++;
    totaisGlobais.consumo += vConsumo;
    totaisGlobais.vendido += vTotal;
    totaisGlobais.descontos += desc;
    totaisGlobais.qtdClientes += Number(c.qtdPessoas || 1);
    if (c.armarioNumero) totaisGlobais.qtdArmarios.add(c.armarioNumero);
    
    let comandasQtdItens = 0;
    if (c.itens && Array.isArray(c.itens)) {
        c.itens.forEach((i: any) => { comandasQtdItens += Number(i.qtd || 1); });
    }
    totaisGlobais.qtdItensConsumidos += comandasQtdItens;

    // Calculate permanencia
    let durMins = 0;
    let perm = "-";
    if (c.horaEntrada && c.horaSaida) {
       durMins = (new Date(c.horaSaida).getTime() - new Date(c.horaEntrada).getTime()) / 60000;
       perm = `${Math.floor(durMins/60)}h ${Math.floor(durMins%60)}m`;
       somaPermanenciaMins += durMins;
    }

    const normalizePgForm = (val: string) => {
      const p = (val || "").toLowerCase();
      if (p.includes("debito") || p.includes("débito")) return "Débito";
      if (p.includes("credito") || p.includes("crédito")) return "Crédito";
      if (p.includes("pix")) return "PIX";
      if (p.includes("dinheiro")) return "Dinheiro";
      return "Dinheiro";
    };

    // Process payment forms (supports single and divided payments)
    const isDividido = c.formaPagamento === "Dividido" && Array.isArray(c.divisaoPagamento) && c.divisaoPagamento.length > 0;
    
    if (isDividido) {
      c.divisaoPagamento.forEach((dp: any) => {
        const partForm = normalizePgForm(dp.forma);

        if (!blocosPagamento[partForm]) blocosPagamento[partForm] = { qtdEntradas: 0, valorEntradas: 0, qtdItens: 0, valorConsumo: 0, total: 0, qtdComandas: 0, comandas: [] };
        blocosPagamento[partForm].total += Number(dp.valor || 0);
      });

      // Add to primary block's list of comandas for the detail breakdown table
      const primaryForm = normalizePgForm(c.divisaoPagamento[0]?.forma);

      if (!blocosPagamento[primaryForm]) blocosPagamento[primaryForm] = { qtdEntradas: 0, valorEntradas: 0, qtdItens: 0, valorConsumo: 0, total: 0, qtdComandas: 0, comandas: [] };
      if (vEntrada > 0) blocosPagamento[primaryForm].qtdEntradas++;
      blocosPagamento[primaryForm].valorEntradas += vEntrada;
      blocosPagamento[primaryForm].qtdItens += comandasQtdItens;
      blocosPagamento[primaryForm].valorConsumo += vConsumo;
      blocosPagamento[primaryForm].qtdComandas++;
      blocosPagamento[primaryForm].comandas.push({
        horaEntrada: c.horaEntrada ? new Date(c.horaEntrada).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}) : "-",
        horaSaida: c.horaSaida ? new Date(c.horaSaida).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}) : "-",
        permanencia: perm,
        clienteNome: c.clienteNome || "Não informado",
        numeroComanda: c.id.slice(-4).toUpperCase(),
        armario: c.armarioNumero ? String(c.armarioNumero).padStart(3, '0') : "-",
        valorEntrada: vEntrada,
        tipoEntrada: tipoEntradaFormatada,
        qtdItens: comandasQtdItens,
        valorConsumo: vConsumo,
        valorTotal: vTotal,
        formaPagamento: `Dividido (${c.divisaoPagamento.map((d: any) => `${d.forma}: R$${Number(d.valor || 0).toFixed(2).replace('.', ',')}`).join(" + ")})`
      });
    } else {
      const pgForm = normalizePgForm(c.formaPagamento);

      if (!blocosPagamento[pgForm]) blocosPagamento[pgForm] = { qtdEntradas: 0, valorEntradas: 0, qtdItens: 0, valorConsumo: 0, total: 0, qtdComandas: 0, comandas: [] };
      
      if (vEntrada > 0) blocosPagamento[pgForm].qtdEntradas++;
      blocosPagamento[pgForm].valorEntradas += vEntrada;
      blocosPagamento[pgForm].qtdItens += comandasQtdItens;
      blocosPagamento[pgForm].valorConsumo += vConsumo;
      blocosPagamento[pgForm].total += vTotal;
      blocosPagamento[pgForm].qtdComandas++;
      blocosPagamento[pgForm].comandas.push({
        horaEntrada: c.horaEntrada ? new Date(c.horaEntrada).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}) : "-",
        horaSaida: c.horaSaida ? new Date(c.horaSaida).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}) : "-",
        permanencia: perm,
        clienteNome: c.clienteNome || "Não informado",
        numeroComanda: c.id.slice(-4).toUpperCase(),
        armario: c.armarioNumero ? String(c.armarioNumero).padStart(3, '0') : "-",
        valorEntrada: vEntrada,
        tipoEntrada: tipoEntradaFormatada,
        qtdItens: comandasQtdItens,
        valorConsumo: vConsumo,
        valorTotal: vTotal,
        formaPagamento: c.formaPagamento || "-"
      });
    }

    // Process Products
    if (c.itens && Array.isArray(c.itens)) {
      c.itens.forEach((item: any) => {
        const prodData = prodMap.get(item.nome) || prodMap.get(item.id) || {};
        const cat = item.categoria || prodData.categoria || prodData.category || "Outros";
        const qty = Number(item.qtd || 1);
        const precoUn = Number(item.preco || 0);
        const faturamento = qty * precoUn;
        const custoUn = Number(prodData.precoCusto || prodData.custo || item.precoCusto || 0);
        const custoTotal = qty * custoUn;
        const lucroBruto = faturamento - custoTotal;

        // Herança da tributação diretamente da categoria / grupo de produtos
        const catTrib = tributacaoConfig[cat] || tributacaoConfig[cat.trim()] || {};
        const isService = catTrib.tipo === 'servico' || ['Serviços', 'Outros', 'Serviços adicionais', 'Locação', 'Barbearia', 'Massagem'].includes(cat);
        const impostoAlq = Number(
          catTrib.aliquota !== undefined && catTrib.aliquota !== null && catTrib.aliquota !== ''
            ? catTrib.aliquota
            : (prodData.aliquota !== undefined && prodData.aliquota !== null && prodData.aliquota !== '' ? prodData.aliquota : (isService ? 6.0 : 4.0))
        );
        const codTributario = catTrib.cfop
          ? `${catTrib.cfop} (CSOSN ${catTrib.csosn || (isService ? '0400' : '0500')})`
          : (catTrib.ncm || prodData.tributacao || (isService ? "5933 (ISS)" : "5405 (ICMS-ST)"));

        if (!produtosVendidos[cat]) {
          produtosVendidos[cat] = {};
        }
        if (!produtosVendidos[cat][item.nome]) {
          produtosVendidos[cat][item.nome] = {
             produto: item.nome,
             quantidade: 0,
             custoUn: custoUn,
             precoVenda: precoUn,
             lucroUn: precoUn - custoUn,
             lucroPerc: precoUn > 0 ? ((precoUn - custoUn)/precoUn)*100 : 0,
             faturamento: 0,
             custoTotal: 0,
             lucroBruto: 0,
             codTributario: codTributario,
             aliquota: impostoAlq
          };
        }
        const pStat = produtosVendidos[cat][item.nome];
        pStat.quantidade += qty;
        pStat.faturamento += faturamento;
        pStat.custoTotal += custoTotal;
        pStat.lucroBruto += lucroBruto;
      });
    }
  }

  const numComandas = totaisGlobais.qtdComandas || 1;
  const numClientes = totaisGlobais.qtdClientes || 1;
  totaisGlobais.ticketMedioEntrada = totaisGlobais.entradas / numClientes;
  totaisGlobais.ticketMedioConsumo = totaisGlobais.consumo / numClientes;
  totaisGlobais.ticketMedioGeral = totaisGlobais.vendido / numClientes;

  let tempoTotalCaixa = "-";
  if (dataAbertura && dataFechamento) {
     const diffMs = dataFechamento.getTime() - dataAbertura.getTime();
     const hh = Math.floor(diffMs / 3600000);
     const mm = Math.floor((diffMs % 3600000) / 60000);
     tempoTotalCaixa = `${hh}h ${mm}m`;
  }
  
  // Categorias Totals & Taxation (Segregação de Produtos e Serviços)
  const resCategorias: any[] = [];
  const taxSimul: any[] = [];
  let totalCustoGlobal = 0;
  let totalLucroGlobal = 0;
  let receitaProdutos = 0;
  let tributosProdutos = 0;
  let receitaServicos = 0;
  let tributosServicos = 0;

  Object.keys(produtosVendidos).forEach(cat => {
     let catVendido = 0;
     let catCusto = 0;
     let catLucro = 0;
     let catImposto = 0;
     let catTaxCode = "-";
     let catAliquota = 0;

     const catTrib = tributacaoConfig[cat] || tributacaoConfig[cat.trim()] || {};
     const isService = catTrib.tipo === 'servico' || ['Serviços', 'Outros', 'Serviços adicionais', 'Locação', 'Barbearia', 'Massagem'].includes(cat);
     const alqDefinida = Number(catTrib.aliquota !== undefined && catTrib.aliquota !== null && catTrib.aliquota !== '' ? catTrib.aliquota : (isService ? 6.0 : 4.0));
     const codDefinido = catTrib.cfop ? `${catTrib.cfop} / CSOSN ${catTrib.csosn || (isService ? '0400' : '0500')}` : (isService ? "5933 (ISS)" : "5405 (ICMS-ST)");

     const prods = Object.values(produtosVendidos[cat]);
     prods.forEach((p: any) => {
        catVendido += p.faturamento;
        catCusto += p.custoTotal;
        catLucro += p.lucroBruto;
        catImposto += p.faturamento * (p.aliquota / 100);
        catTaxCode = p.codTributario || codDefinido;
        catAliquota = p.aliquota || alqDefinida;
     });

     resCategorias.push({
       categoria: cat,
       produtos: prods,
       totalVendido: catVendido,
       totalCusto: catCusto,
       lucroBruto: catLucro,
       margemPerc: catVendido > 0 ? (catLucro / catVendido) * 100 : 0
     });

     totalCustoGlobal += catCusto;
     totalLucroGlobal += catLucro;

     if (catVendido > 0) {
       receitaTributavel += catVendido;
       tributosEstimados += catImposto;

       if (isService) {
         receitaServicos += catVendido;
         tributosServicos += catImposto;
       } else {
         receitaProdutos += catVendido;
         tributosProdutos += catImposto;
       }

       taxSimul.push({
         categoria: cat,
         tipo: isService ? "Serviço" : "Produto",
         receita: catVendido,
         codTributario: catTaxCode,
         cfop: catTrib.cfop || (isService ? "5933" : "5405"),
         csosn: catTrib.csosn || (isService ? "0400" : "0500"),
         ncm: catTrib.ncm || (isService ? "0000.00.00" : "2203.00.00"),
         aliquota: catAliquota,
         impostoEstimado: catImposto
       });
     }
  });

  // Ordenação oficial solicitada das categorias de produtos:
  // 1. cervejas, 2. refrigerante, 3. drinks, 4. coquetéis, 5. sucos e águas, 6. energéticos, 7. autorais, 8. combos, 9. serviços, 10. doses, 11. toys, 12. loja
  const getCategoryPriority = (rawCat: string): number => {
    const c = String(rawCat || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

    // 1. cervejas
    if (c.includes("cervej")) return 1;
    // 2. refrigerante
    if (c.includes("refrigeran")) return 2;
    // 3. drinks (não autorais)
    if (c.includes("drink") && !c.includes("autorai")) return 3;
    // 4. coquetéis / drinques
    if (c.includes("coquetel") || c.includes("coquetei") || c.includes("drinque")) return 4;
    // 5. sucos e águas
    if (c.includes("suco") || c.includes("agua")) return 5;
    // 6. energéticos
    if (c.includes("energetic")) return 6;
    // 7. autorais
    if (c.includes("autorai") || c.includes("autoral")) return 7;
    // 8. combos
    if (c.includes("combo")) return 8;
    // 9. serviços
    if (c.includes("servic")) return 9;
    // 10. doses (por último doses)
    if (c.includes("dose")) return 10;
    // 11. toys (depois de doses, toys)
    if (c.includes("toy")) return 11;
    // 12. loja (por último loja)
    if (c.includes("loja")) return 12;

    return 99;
  };

  resCategorias.sort((a, b) => {
    const pa = getCategoryPriority(a.categoria);
    const pb = getCategoryPriority(b.categoria);
    if (pa !== pb) return pa - pb;
    return a.categoria.localeCompare(b.categoria, "pt-BR");
  });

  taxSimul.sort((a, b) => {
    const pa = getCategoryPriority(a.categoria);
    const pb = getCategoryPriority(b.categoria);
    if (pa !== pb) return pa - pb;
    return a.categoria.localeCompare(b.categoria, "pt-BR");
  });

  // Indicadores
  const tempoMedio = numComandas > 0 ? Math.floor(somaPermanenciaMins / numComandas) : 0;
  const indicadores = {
     totalClientes: totaisGlobais.qtdClientes,
     clientesNovos: 0,
     clientesRecorrentes: totaisGlobais.qtdClientes,
     entradasBalcao,
     entradasSite,
     entradasPromo,
     entradasVIP,
     tempoMedioPerm: `${Math.floor(tempoMedio/60)}h ${Math.floor(tempoMedio%60)}m`,
     consumoMedio: totaisGlobais.ticketMedioConsumo,
     vendaMedia: totaisGlobais.ticketMedioGeral
  };

  // Mov Financeira
  const financeiro = {
     saldoInicial: Number(relatorio.valorInicialCaixa || relatorio.valorInicial || 0),
     entradasDin: blocosPagamento["Dinheiro"]?.total || 0,
     entradasPix: blocosPagamento["PIX"]?.total || 0,
     entradasDeb: blocosPagamento["Débito"]?.total || 0,
     entradasCred: blocosPagamento["Crédito"]?.total || 0,
     outros: 0,
     descontos: totaisGlobais.descontos,
     estornos: 0,
     cancelamentos: 0,
     sangrias: 0,
     suprimentos: 0,
     diferenca: Number(relatorio.diffDinheiro || 0) + Number(relatorio.diffMaquininha || 0),
     saldoInformado: Number(relatorio.valorInformadoDinheiro || 0) + Number(relatorio.valorInformadoMaquininha || 0)
  } as any;
  financeiro.totalRecebido = financeiro.entradasDin + financeiro.entradasPix + financeiro.entradasDeb + financeiro.entradasCred + financeiro.outros;
  financeiro.saldoEsperado = financeiro.saldoInicial + financeiro.entradasDin + financeiro.suprimentos - financeiro.sangrias;

  // Acumulado Mes
  const currentMonth = dataAbertura.toISOString().slice(0, 7);
  const acmRef = doc(db, "acumulados_mensais", currentMonth);
  let acmData = {
     receitaAcumulada: totaisGlobais.vendido,
     consumoAcumulado: totaisGlobais.consumo,
     entradasAcumuladas: totaisGlobais.entradas,
     lucroBrutoAcumulado: totalLucroGlobal,
     tributacaoAcumulada: tributosEstimados,
     qtdClientesAcumulado: totaisGlobais.qtdClientes
  };
  const acmSnap = await getDoc(acmRef);
  if (acmSnap.exists()) {
     const ext = acmSnap.data();
     acmData.receitaAcumulada += Number(ext.receitaAcumulada || 0);
     acmData.consumoAcumulado += Number(ext.consumoAcumulado || 0);
     acmData.entradasAcumuladas += Number(ext.entradasAcumuladas || 0);
     acmData.lucroBrutoAcumulado += Number(ext.lucroBrutoAcumulado || 0);
     acmData.tributacaoAcumulada += Number(ext.tributacaoAcumulada || 0);
     acmData.qtdClientesAcumulado += Number(ext.qtdClientesAcumulado || 0);
     if (isFinalizing) await updateDoc(acmRef, acmData as any);
  } else {
     if (isFinalizing) {
       await setDoc(acmRef, acmData);
       // Add a notification for the PREVIOUS month closing
       try {
          const prevMonth = new Date(dataAbertura.getFullYear(), dataAbertura.getMonth(), 0);
          const prevStr = prevMonth.toISOString().slice(0, 7);
          const { addDoc } = await import("firebase/firestore");
          await addDoc(collection(db, "admin_notifications"), {
             title: "Resumo Tributário Mensal",
             message: `Resumo tributário mensal (${prevStr}) disponível para conferência e envio à contabilidade.`,
             type: "system",
             read: false,
             createdAt: new Date().toISOString()
          });
       } catch (e) { console.error("Erro notificacao mensal", e); }
     }
  }

  // Find max stats
  let produtoMaisVendido = "-";
  let maxProdQty = 0;
  let maxProdFaturamento = 0;
  let prodMaiorFaturamento = "-";
  let prodMaiorMargem = "-";
  let maxMargem = 0;
  let prodMenorMargem = "-";
  let minMargem = 100;
  let catMaisVendida = "-";
  let maxCatFat = 0;

  resCategorias.forEach(c => {
     if (c.totalVendido > maxCatFat) {
       maxCatFat = c.totalVendido;
       catMaisVendida = c.categoria;
     }
     c.produtos.forEach((p: any) => {
       if (p.quantidade > maxProdQty) {
          maxProdQty = p.quantidade;
          produtoMaisVendido = p.produto;
       }
       if (p.faturamento > maxProdFaturamento) {
          maxProdFaturamento = p.faturamento;
          prodMaiorFaturamento = p.produto;
       }
       if (p.lucroPerc > maxMargem) {
          maxMargem = p.lucroPerc;
          prodMaiorMargem = p.produto;
       }
       if (p.lucroPerc < minMargem) {
          minMargem = p.lucroPerc;
          prodMenorMargem = p.produto;
       }
     });
  });

  const isAutoFechado = Boolean(
    relatorio.autoFechado === true ||
    relatorio.funcionarioFechamento === "SISTEMA" ||
    relatorio.operador === "SISTEMA" ||
    (typeof relatorio.motivoFechamento === "string" && /auto-fech|sistema|toler[âa]ncia|expir/i.test(relatorio.motivoFechamento)) ||
    (typeof relatorio.observacao === "string" && /auto-fech|sistema|automaticamente|expirou/i.test(relatorio.observacao))
  );

  return {
    codigo: dataAbertura.toISOString().replace(/\D/g, '').slice(0,12),
    dataAbertura,
    dataFechamento,
    tempoTotalCaixa,
    evento: relatorio.evento || "Sem Evento",
    funcAbertura: relatorio.funcionarioAbertura || "Não informado",
    funcFechamento: relatorio.funcionarioFechamento || "Não informado",
    status: relatorio.hasDivergence ? "Com divergência" : "Sem divergência",
    autoFechado: isAutoFechado,
    motivoFechamento: relatorio.motivoFechamento || relatorio.observacao || "",
    
    totaisGlobais,
    blocosPagamento,
    resCategorias,
    taxSimul,
    receitaTributavel,
    tributosEstimados,
    receitaProdutos,
    tributosProdutos,
    receitaServicos,
    tributosServicos,
    indicadores,
    financeiro,
    acmData,
    totalLucroGlobal,
    
    resumo: {
       produtoMaisVendido,
       catMaisVendida,
       prodMaiorFaturamento,
       prodMaiorMargem,
       prodMenorMargem
    }
  };
}

export async function generateFechamentoPDF(relatorio: any, isFinalizing = false) {
  try {
    const data = await getReportData(relatorio, isFinalizing);
    const logoInfo = await getBase64ImageWithRatioFromURL(BRAND_LOGOS.horizontalDark);
    
    const doc = new jsPDF('landscape', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 15;

    const drawHeader = (d: jsPDF, pageNumber: number) => {
        if (logoInfo?.dataUrl) {
           const maxW = 36;
           const maxH = 16;
           const ratio = logoInfo.ratio || 2.5;
           let drawW = maxH * ratio;
           let drawH = maxH;
           if (drawW > maxW) {
             drawW = maxW;
             drawH = drawW / ratio;
           }
           d.addImage(logoInfo.dataUrl, 'PNG', 14, 12, drawW, drawH);
        }
        d.setFont("helvetica", "bold");
        d.setFontSize(14);
        d.setTextColor(0, 0, 0);
        d.text("RELATÓRIO DE FECHAMENTO DE CAIXA", 54, 15);
        d.setFont("helvetica", "normal");
        d.setFontSize(9);
        d.text(`Código: ${data.codigo}`, 54, 22);
        d.text(`Data: ${data.dataAbertura.toLocaleDateString("pt-BR")}   Tempo: ${data.tempoTotalCaixa}`, 54, 27);
        d.text(`Abertura: ${data.dataAbertura.toLocaleTimeString("pt-BR", {hour: '2-digit', minute:'2-digit'})}   Fechamento: ${data.dataFechamento.toLocaleTimeString("pt-BR", {hour: '2-digit', minute:'2-digit'})}`, 54, 32);
        d.text(`Responsável: ${data.funcFechamento !== 'Não informado' ? data.funcFechamento : data.funcAbertura}${data.autoFechado ? ' (SISTEMA - FORA DO PRAZO)' : ''}`, 54, 37);
        d.text(`Evento: ${data.evento}`, 165, 22);
        d.text(`Status: ${data.status} ${data.autoFechado ? '[FORA DO PRAZO]' : ''}`, 165, 27);
        d.text(`Clientes: ${data.totaisGlobais.qtdClientes}`, 165, 32);
    };

    const drawFooter = (d: jsPDF, pageNumber: number, pageCount: number) => {
        d.setFontSize(8);
        d.setTextColor(100, 100, 100);
        d.text(`Emitido em: ${new Date().toLocaleDateString('pt-BR')}`, 14, d.internal.pageSize.getHeight() - 10);
        d.text(`Pág. ${pageNumber}/${pageCount}`, pageWidth - 25, d.internal.pageSize.getHeight() - 10);
    };

    y = 45; // start after header

    const addSubTitle = (txt: string) => {
      doc.setFillColor(209, 10, 10);
      doc.rect(14, y - 5, pageWidth - 28, 7, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(255, 255, 255); 
      doc.text(txt, 16, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      y += 6;
    };

    const addGreyHeader = (txt: string) => {
      doc.setFillColor(235, 235, 235);
      doc.rect(14, y - 5, pageWidth - 28, 8, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
      doc.text(txt, 16, y);
      doc.setFont("helvetica", "normal");
      y += 5;
    };

    // VENDAS
    addSubTitle("VENDAS");
    const order = ["Débito", "Crédito", "PIX", "Dinheiro"];
    
    order.forEach(pg => {
       const info = data.blocosPagamento[pg];
       if (info && info.qtdComandas > 0) {
           addGreyHeader(pg.toUpperCase());
           
           const rows = info.comandas.map((c:any) => [
              c.horaEntrada, c.horaSaida, c.permanencia, c.clienteNome, c.armario, 
              formatMoney(c.valorEntrada), c.tipoEntrada, String(c.qtdItens), formatMoney(c.valorConsumo), formatMoney(c.valorTotal)
           ]);

           rows.push([
             "", "", "", "", "", 
             { content: formatMoney(info.valorEntradas), styles: { fontStyle: 'bold' } }, 
             "", 
             { content: String(info.qtdItens), styles: { fontStyle: 'bold' } }, 
             { content: formatMoney(info.valorConsumo), styles: { fontStyle: 'bold' } }, 
             { content: formatMoney(info.total), styles: { fontStyle: 'bold' } }
           ]);

           autoTable(doc, {
              margin: { top: 45 },
              startY: y,
              head: [['IN', 'OUT', 'TOTAL', 'CLIENTE', 'LOCK', 'ENTRADA (R$)', 'TIPO', 'QUANT', 'CONSUMO (R$)', 'TOTAL (R$)']],
              body: rows,
              theme: 'grid',
              styles: { fontSize: 7, textColor: [0,0,0], lineColor: [240, 240, 240], lineWidth: 0.1, halign: 'center' },
              headStyles: { fillColor: [245, 245, 245], textColor: [0,0,0], fontStyle: 'bold', halign: 'center', fontSize: 7 },
              columnStyles: { 
                 3: { halign: 'left' },
                 5: { halign: 'right' },
                 6: { halign: 'center' },
                 8: { halign: 'right' },
                 9: { halign: 'right' }
              }
           });
           
           y = (doc as any).lastAutoTable.finalY + 8;
       }
    });

    // Resumo Geral Vendas
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.text(`Resumo Geral - Vendas:`, pageWidth - 14, y, { align: "right" });
    doc.setFont("helvetica", "normal");
    y += 4;
    
    const addResumoItemRight = (label: string, val: string) => {
        doc.text(label, pageWidth - 35, y, { align: "right" });
        doc.text(val, pageWidth - 14, y, { align: "right" });
        y += 4;
    };

    addResumoItemRight("Total de entradas:", String(data.totaisGlobais.qtdEntradas));
    addResumoItemRight("Total de valor das entradas:", formatMoney(data.totaisGlobais.entradas));
    addResumoItemRight("Total de itens de consumo:", String(data.totaisGlobais.qtdItensConsumidos));
    addResumoItemRight("Total do valor do consumo:", formatMoney(data.totaisGlobais.consumo));
    addResumoItemRight("Ticket médio de entrada:", formatMoney(data.totaisGlobais.ticketMedioEntrada));
    addResumoItemRight("Ticket médio de consumo:", formatMoney(data.totaisGlobais.ticketMedioConsumo));
    addResumoItemRight("Ticket médio geral:", formatMoney(data.totaisGlobais.ticketMedioGeral));
    addResumoItemRight("Descontos concedidos:", formatMoney(data.totaisGlobais.descontos));
    
    doc.setFont("helvetica", "bold");
    addResumoItemRight("Faturamento bruto:", formatMoney(data.totaisGlobais.vendido));
    doc.setFont("helvetica", "normal");
    y += 6;

    // PRODUTOS VENDIDOS
    if (y > doc.internal.pageSize.getHeight() - 60) { doc.addPage(); y = 45; }
    addSubTitle("PRODUTOS VENDIDOS");
    
    data.resCategorias.forEach(cat => {
       if (y > doc.internal.pageSize.getHeight() - 30) { doc.addPage(); y = 45; }
       addGreyHeader(cat.categoria.toUpperCase());
       
       const rows = cat.produtos.map((p:any) => [
          p.produto, String(p.quantidade), formatMoney(p.custoUn), formatMoney(p.faturamento), `${p.lucroPerc.toFixed(1)}%`
       ]);
       
       const qtdCat = cat.produtos.reduce((acc:any, p:any) => acc + p.quantidade, 0);
       rows.push([
         "TOTAL", 
         { content: String(qtdCat), styles: { fontStyle: 'bold' } }, 
         { content: formatMoney(cat.totalCusto), styles: { fontStyle: 'bold' } }, 
         { content: formatMoney(cat.totalVendido), styles: { fontStyle: 'bold' } }, 
         { content: `${cat.margemPerc.toFixed(1)}%`, styles: { fontStyle: 'bold' } }
       ]);

       autoTable(doc, {
          margin: { top: 45 },
          startY: y,
          head: [['PRODUTO', 'QUANT', 'CUSTO', 'VENDA', 'LUCRO %']],
          body: rows,
          theme: 'grid',
          styles: { fontSize: 7, textColor: [0,0,0], lineColor: [240, 240, 240], lineWidth: 0.1, halign: 'center' },
          headStyles: { fillColor: [245, 245, 245], textColor: [0,0,0], fontStyle: 'bold', halign: 'center', fontSize: 7 },
          columnStyles: { 
             2: { halign: 'right' },
             3: { halign: 'right' },
             4: { halign: 'right' }
          }
       });
       y = (doc as any).lastAutoTable.finalY + 8;
    });
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.text(`Total Geral de Produtos Vendidos: ${formatMoney(data.totaisGlobais.vendido)}`, pageWidth - 14, y, { align: "right" });
    doc.setFont("helvetica", "normal");
    y += 10;

    // MOVIMENTAÇÃO FINANCEIRA
    if (y > doc.internal.pageSize.getHeight() - 60) { doc.addPage(); y = 45; }
    addSubTitle("MOVIMENTAÇÃO FINANCEIRA");
    
    autoTable(doc, {
        margin: { top: 45 },
        startY: y,
        head: [['', 'DINHEIRO', 'DÉBITO', 'CRÉDITO', 'PIX', 'TOTAL RECEBIDO']],
        body: [
            ['ABERTURA', formatMoney(data.financeiro.saldoInicial), formatMoney(0), formatMoney(0), formatMoney(0), formatMoney(data.financeiro.saldoInicial)],
            ['VENDAS', formatMoney(data.financeiro.entradasDin), formatMoney(data.financeiro.entradasDeb), formatMoney(data.financeiro.entradasCred), formatMoney(data.financeiro.entradasPix), formatMoney(data.financeiro.totalRecebido)],
            ['FECHAMENTO', formatMoney(data.financeiro.saldoInicial + data.financeiro.entradasDin), formatMoney(data.financeiro.entradasDeb), formatMoney(data.financeiro.entradasCred), formatMoney(data.financeiro.entradasPix), formatMoney(data.financeiro.saldoInicial + data.financeiro.totalRecebido)]
        ],
        theme: 'grid',
        styles: { fontSize: 7, textColor: [0,0,0], lineColor: [240, 240, 240], lineWidth: 0.1, halign: 'center' },
        headStyles: { fillColor: [245, 245, 245], textColor: [0,0,0], fontStyle: 'bold', halign: 'center', fontSize: 7 },
        columnStyles: { 
           1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }
        }
    });
    y = (doc as any).lastAutoTable.finalY + 5;

    autoTable(doc, {
        margin: { top: 45 },
        startY: y,
        head: [['DESCONTOS', 'ESTORNOS', 'CANCELAMENTOS']],
        body: [
            [formatMoney(data.financeiro.descontos), formatMoney(0), formatMoney(0)]
        ],
        theme: 'grid',
        styles: { fontSize: 7, textColor: [0,0,0], lineColor: [240, 240, 240], lineWidth: 0.1, halign: 'center' },
        headStyles: { fillColor: [245, 245, 245], textColor: [0,0,0], fontStyle: 'bold', halign: 'center', fontSize: 7 },
        columnStyles: { 
           0: { halign: 'right' }, 1: { halign: 'right' }, 2: { halign: 'right' }
        }
    });
    y = (doc as any).lastAutoTable.finalY + 5;

    doc.setFontSize(7);
    addResumoItemRight("Sangrias:", formatMoney(data.financeiro.sangrias));
    addResumoItemRight("Suprimentos:", formatMoney(data.financeiro.suprimentos));
    addResumoItemRight("Saldo final esperado:", formatMoney(data.financeiro.saldoEsperado));
    addResumoItemRight("Saldo informado:", formatMoney(data.financeiro.saldoInformado));
    addResumoItemRight("Diferença encontrada:", formatMoney(data.financeiro.diferenca));
    y += 10;

    // TRIBUTAÇÃO POR GRUPO DE PRODUTOS
    if (y > doc.internal.pageSize.getHeight() - 60) { doc.addPage(); y = 45; }
    addSubTitle("TRIBUTAÇÃO POR GRUPO DE PRODUTOS");
    
    autoTable(doc, {
        margin: { top: 45 },
        startY: y,
        head: [['CATEGORIA / GRUPO', 'TIPO', 'RECEITA', 'CÓD. FISCAL / CFOP', 'ALÍQUOTA', 'TRIBUTO ESTIMADO']],
        body: data.taxSimul.map(t => [
          t.categoria,
          t.tipo,
          formatMoney(t.receita),
          t.codTributario,
          `${t.aliquota.toFixed(1)}%`,
          formatMoney(t.impostoEstimado)
        ]),
        theme: 'grid',
        styles: { fontSize: 7, textColor: [0,0,0], lineColor: [240, 240, 240], lineWidth: 0.1, halign: 'center' },
        headStyles: { fillColor: [245, 245, 245], textColor: [0,0,0], fontStyle: 'bold', halign: 'center', fontSize: 7 },
        columnStyles: { 
           0: { halign: 'left' },
           2: { halign: 'right' }, 
           5: { halign: 'right' }
        }
    });
    y = (doc as any).lastAutoTable.finalY + 5;

    doc.setFontSize(7);
    addResumoItemRight("Venda de Produtos (Simples Anexo I):", formatMoney(data.receitaProdutos || 0));
    addResumoItemRight("Tributos sobre Produtos:", formatMoney(data.tributosProdutos || 0));
    addResumoItemRight("Prestação de Serviços (Anexo III - ISS):", formatMoney(data.receitaServicos || 0));
    addResumoItemRight("Tributos sobre Serviços:", formatMoney(data.tributosServicos || 0));
    addResumoItemRight("Receita tributável total:", formatMoney(data.receitaTributavel));
    addResumoItemRight("Total de tributos a pagar (estimado):", formatMoney(data.tributosEstimados));
    addResumoItemRight("Receita líquida estimada:", formatMoney(data.receitaTributavel - data.tributosEstimados));
    y += 4;
    
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.text("Esta área é apenas uma simulação para apoio contábil.", 14, y);
    doc.setFont("helvetica", "normal");
    y += 10;

    // ACUMULADO DO MÊS
    if (y > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); y = 45; }
    addSubTitle("ACUMULADO DO MÊS");
    
    doc.setFontSize(7);
    addResumoItemRight("Receita acumulada:", formatMoney(data.acmData.receitaAcumulada));
    addResumoItemRight("Consumo acumulado:", formatMoney(data.acmData.consumoAcumulado));
    addResumoItemRight("Entradas acumuladas:", formatMoney(data.acmData.entradasAcumuladas));
    addResumoItemRight("Lucro bruto:", formatMoney(data.acmData.lucroBrutoAcumulado));
    addResumoItemRight("Tributação acumulada:", formatMoney(data.acmData.tributacaoAcumulada));
    addResumoItemRight("Quantidade de clientes:", String(data.acmData.qtdClientesAcumulado));
    
    const tmMes = data.acmData.qtdClientesAcumulado > 0 ? (data.acmData.receitaAcumulada / data.acmData.qtdClientesAcumulado) : 0;
    addResumoItemRight("Ticket médio do mês:", formatMoney(tmMes));
    addResumoItemRight("Comparação mês anterior:", "Sem histórico");
    y += 10;

    // OBSERVAÇÕES
    if (relatorio.observacao || relatorio.justificativaDivergencia) {
      if (y > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); y = 45; }
      addSubTitle("OBSERVAÇÕES DO FECHAMENTO");
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(209, 10, 10);
      const splitObs = doc.splitTextToSize(relatorio.observacao || relatorio.justificativaDivergencia, pageWidth - 28);
      doc.text(splitObs, 14, y);
      doc.setTextColor(0, 0, 0);
      y += (splitObs.length * 4) + 6;
    }

    const pageCount = (doc.internal as any).getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
       doc.setPage(i);
       drawHeader(doc, i);
       drawFooter(doc, i, pageCount);
    }

    doc.save(`Fechamento_Caixa_${data.codigo}.pdf`);
  } catch (err) {
    console.error("Erro gerando PDF:", err);
    alert("Houve um erro ao gerar o PDF. Verifique os logs.");
  }
}

export async function generateFechamentoExcel(relatorio: any, isFinalizing = false) {
  try {
    const data = await getReportData(relatorio, isFinalizing);
    let csv = "\uFEFF"; // BOM for UTF-8

    // CABEÇALHO
    csv += `RELATORIO DE FECHAMENTO DE CAIXA\n`;
    csv += `Codigo;${data.codigo}\n`;
    csv += `Data;${data.dataFechamento.toLocaleDateString("pt-BR")}\n`;
    csv += `Tempo;${data.tempoTotalCaixa}\n`;
    csv += `Abertura;${data.dataAbertura.toLocaleTimeString("pt-BR", {hour: '2-digit', minute:'2-digit'})}\n`;
    csv += `Fechamento;${data.dataFechamento.toLocaleTimeString("pt-BR", {hour: '2-digit', minute:'2-digit'})}\n`;
    csv += `Responsavel;${data.funcFechamento !== 'Não informado' ? data.funcFechamento : data.funcAbertura}\n`;
    csv += `Evento;${data.evento}\n`;
    csv += `Status;${data.status}\n`;
    csv += `Clientes;${data.indicadores.totalClientes}\n\n`;

    // BLOCO 1 - VENDAS
    csv += `BLOCO 1 - VENDAS\n\n`;
    const order = ["Débito", "Crédito", "PIX", "Dinheiro"];
    order.forEach(pg => {
       const info = data.blocosPagamento[pg];
       if (info && info.qtdComandas > 0) {
           csv += `${pg}\n`;
           csv += `Entrada;Saída;Total (Tempo);Nome completo;Armário;Entrada (R$);Tipo;Quant;Consumo (R$);Total (R$)\n`;
           info.comandas.forEach((c:any) => {
              csv += `${c.horaEntrada};${c.horaSaida};${c.permanencia};${c.clienteNome};${c.armario};${c.valorEntrada.toFixed(2)};${c.tipoEntrada};${c.qtdItens};${c.valorConsumo.toFixed(2)};${c.valorTotal.toFixed(2)}\n`;
           });
           csv += `Total ${pg};;;;;${info.valorEntradas.toFixed(2)};;${info.qtdItens};${info.valorConsumo.toFixed(2)};${info.total.toFixed(2)}\n\n`;
       }
    });

    csv += `Resumo Geral - Vendas\n`;
    csv += `Total de entradas;${data.totaisGlobais.qtdEntradas}\n`;
    csv += `Total de valor das entradas;${data.totaisGlobais.entradas.toFixed(2)}\n`;
    csv += `Total de itens de consumo;${data.totaisGlobais.qtdItensConsumidos}\n`;
    csv += `Total do valor do consumo;${data.totaisGlobais.consumo.toFixed(2)}\n`;
    csv += `Ticket médio de entrada;${data.totaisGlobais.ticketMedioEntrada.toFixed(2)}\n`;
    csv += `Ticket médio de consumo;${data.totaisGlobais.ticketMedioConsumo.toFixed(2)}\n`;
    csv += `Ticket médio geral;${data.totaisGlobais.ticketMedioGeral.toFixed(2)}\n`;
    csv += `Descontos concedidos;${data.totaisGlobais.descontos.toFixed(2)}\n`;
    csv += `Faturamento bruto;${data.totaisGlobais.vendido.toFixed(2)}\n\n`;

    // BLOCO 2 - PRODUTOS VENDIDOS
    csv += `BLOCO 2 - PRODUTOS VENDIDOS\n\n`;
    data.resCategorias.forEach(cat => {
       csv += `${cat.categoria}\n`;
       csv += `Produto;Quant;Custo;Venda;Lucro %\n`;
       cat.produtos.forEach((p:any) => {
          csv += `${p.produto};${p.quantidade};${p.custoUn.toFixed(2)};${p.faturamento.toFixed(2)};${p.lucroPerc.toFixed(1)}%\n`;
       });
       const qtdCat = cat.produtos.reduce((acc:any, p:any) => acc + p.quantidade, 0);
       csv += `Total Categoria;${qtdCat};${cat.totalCusto.toFixed(2)};${cat.totalVendido.toFixed(2)};${cat.margemPerc.toFixed(1)}%\n\n`;
    });
    csv += `Total Geral de Produtos Vendidos;${data.totaisGlobais.vendido.toFixed(2)}\n\n`;

    // BLOCO 3 - MOVIMENTAÇÃO FINANCEIRA
    csv += `BLOCO 3 - MOVIMENTACAO FINANCEIRA\n\n`;
    csv += `;Dinheiro;Débito;Crédito;PIX;Total recebido\n`;
    csv += `Abertura;${data.financeiro.saldoInicial.toFixed(2)};0.00;0.00;0.00;${data.financeiro.saldoInicial.toFixed(2)}\n`;
    csv += `Vendas;${data.financeiro.entradasDin.toFixed(2)};${data.financeiro.entradasDeb.toFixed(2)};${data.financeiro.entradasCred.toFixed(2)};${data.financeiro.entradasPix.toFixed(2)};${data.financeiro.totalRecebido.toFixed(2)}\n`;
    csv += `Fechamento;${(data.financeiro.saldoInicial + data.financeiro.entradasDin).toFixed(2)};${data.financeiro.entradasDeb.toFixed(2)};${data.financeiro.entradasCred.toFixed(2)};${data.financeiro.entradasPix.toFixed(2)};${(data.financeiro.saldoInicial + data.financeiro.totalRecebido).toFixed(2)}\n\n`;

    csv += `Descontos;Estornos;Cancelamentos\n`;
    csv += `${data.financeiro.descontos.toFixed(2)};0.00;0.00\n\n`;

    csv += `Sangrias;${data.financeiro.sangrias.toFixed(2)}\n`;
    csv += `Suprimentos;${data.financeiro.suprimentos.toFixed(2)}\n`;
    csv += `Saldo final esperado;${data.financeiro.saldoEsperado.toFixed(2)}\n`;
    csv += `Saldo informado;${data.financeiro.saldoInformado.toFixed(2)}\n`;
    csv += `Diferenca encontrada;${data.financeiro.diferenca.toFixed(2)}\n\n`;

    // BLOCO 4 - TRIBUTAÇÃO
    csv += `BLOCO 4 - TRIBUTACAO POR GRUPO DE PRODUTOS\n\n`;
    csv += `Categoria;Tipo;Receita;Cod Tributario;Aliquota cadastrada;Valor estimado de imposto\n`;
    data.taxSimul.forEach(t => {
       csv += `${t.categoria};${t.tipo};${t.receita.toFixed(2)};${t.codTributario};${t.aliquota.toFixed(1)}%;${t.impostoEstimado.toFixed(2)}\n`;
    });
    csv += `Receita de Produtos;${(data.receitaProdutos || 0).toFixed(2)}\n`;
    csv += `Tributos sobre Produtos;${(data.tributosProdutos || 0).toFixed(2)}\n`;
    csv += `Receita de Servicos;${(data.receitaServicos || 0).toFixed(2)}\n`;
    csv += `Tributos sobre Servicos;${(data.tributosServicos || 0).toFixed(2)}\n`;
    csv += `Receita tributavel total;${data.receitaTributavel.toFixed(2)}\n`;
    csv += `Total de tributos a pagar (estimado);${data.tributosEstimados.toFixed(2)}\n`;
    csv += `Receita liquida estimada;${(data.receitaTributavel - data.tributosEstimados).toFixed(2)}\n`;
    csv += `Esta área é apenas uma simulação para apoio contábil.\n\n`;

    // BLOCO 5 - ACUMULADO DO MÊS
    csv += `BLOCO 5 - ACUMULADO DO MES\n\n`;
    csv += `Receita acumulada;${data.acmData.receitaAcumulada.toFixed(2)}\n`;
    csv += `Consumo acumulado;${data.acmData.consumoAcumulado.toFixed(2)}\n`;
    csv += `Entradas acumuladas;${data.acmData.entradasAcumuladas.toFixed(2)}\n`;
    csv += `Lucro bruto;${data.acmData.lucroBrutoAcumulado.toFixed(2)}\n`;
    csv += `Tributacao acumulada;${data.acmData.tributacaoAcumulada.toFixed(2)}\n`;
    csv += `Quantidade de clientes;${data.acmData.qtdClientesAcumulado}\n`;
    const tmMes = data.acmData.qtdClientesAcumulado > 0 ? (data.acmData.receitaAcumulada / data.acmData.qtdClientesAcumulado) : 0;
    csv += `Ticket medio do mes;${tmMes.toFixed(2)}\n`;
    csv += `Comparacao mes anterior;Sem historico\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Fechamento_Caixa_${data.codigo}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error("Erro gerando CSV:", err);
    alert("Houve um erro ao gerar a planilha. Verifique os logs.");
  }
}

export async function generateFechamentoHTML(relatorio: any, isFinalizing = false): Promise<string> {
  try {
    const data = await getReportData(relatorio, isFinalizing);
    
    let html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8"/>
      <title>Relatório de Fechamento de Caixa - ${data.codigo}</title>
      <style>
        body { font-family: Arial, Helvetica, sans-serif; background-color: #0c0c0c; color: #e5e5e5; margin: 0; padding: 20px; font-size: 12px; }
        .container { max-width: 1000px; margin: 0 auto; background-color: #141414; border: 1px solid #262626; border-radius: 8px; overflow: hidden; }
        .header { background: linear-gradient(135deg, #1f1f1f 0%, #0a0a0a 100%); border-bottom: 2px solid #d10a0a; padding: 24px; }
        .header-top { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #333; padding-bottom: 16px; margin-bottom: 16px; }
        .logo-title { display: flex; align-items: center; gap: 16px; }
        .logo-title h1 { color: #ffffff; font-size: 20px; text-transform: uppercase; margin: 0; letter-spacing: 1px; }
        .logo-title h1 span { color: #3b4cff; }
        .meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; font-size: 12px; }
        .meta-item { background: rgba(255,255,255,0.03); padding: 8px 12px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.05); }
        .meta-label { color: #888; text-transform: uppercase; font-size: 10px; font-weight: bold; margin-bottom: 2px; }
        .meta-val { color: #fff; font-weight: bold; }
        .section-title { background: linear-gradient(90deg, #1c1a8f 0%, #d10a0a 100%); color: #fff; font-weight: bold; text-transform: uppercase; padding: 8px 16px; font-size: 13px; letter-spacing: 1px; margin-top: 24px; border-radius: 4px 4px 0 0; }
        .sub-header { background-color: #262626; color: #fff; font-weight: bold; text-transform: uppercase; padding: 6px 14px; font-size: 11px; margin-top: 12px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11px; background: #111; }
        th { background-color: #1a1a1a; color: #aaa; text-transform: uppercase; font-size: 10px; padding: 8px 6px; text-align: center; border: 1px solid #2a2a2a; }
        td { padding: 6px 8px; border: 1px solid #222; text-align: center; color: #ddd; }
        td.text-left { text-align: left; }
        td.text-right { text-align: right; }
        tr.total-row { background-color: rgba(209, 10, 10, 0.12); font-weight: bold; color: #ffffff; }
        tr.total-row td { border-top: 2px solid #d10a0a; }
        .summary-card { background: #181818; border: 1px solid #2a2a2a; border-radius: 6px; padding: 16px; margin: 16px 0; }
        .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
        .summary-row { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,0.05); }
        .highlight-val { color: #3b4cff; font-weight: bold; }
        .status-badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; text-transform: uppercase; }
        .status-badge.ok { background: rgba(34, 197, 94, 0.2); color: #22c55e; border: 1px solid #22c55e; }
        .status-badge.divergencia { background: rgba(239, 68, 68, 0.2); color: #ef4444; border: 1px solid #ef4444; }
        .footer { padding: 20px; text-align: center; color: #666; font-size: 11px; border-top: 1px solid #222; background: #0d0d0d; }
      </style>
    </head>
    <body>
      <div class="container">
        <!-- CABEÇALHO -->
        <div class="header">
          <div class="header-top">
            <div class="logo-title">
              <img src="${BRAND_LOGOS.squareColor}" alt="RG Logo" width="48" height="48" style="object-fit: contain; vertical-align: middle;"/>
              <div>
                <h1>RELATÓRIO DE <span>FECHAMENTO DE CAIXA</span></h1>
                <span style="color: #888; font-size: 11px;">UPGRADE CLUB, SISTEMA PDV OFICIAL</span>
              </div>
            </div>
            <div>
              ${data.autoFechado ? `
              <span class="status-badge" style="background: rgba(239, 68, 68, 0.25); color: #ef4444; border: 1px solid #ef4444; margin-right: 6px; font-weight: bold;">
                🚨 FECHADO PELO SISTEMA (FORA DO PRAZO)
              </span>
              ` : ''}
              <span class="status-badge ${data.status.includes('Sem') ? 'ok' : 'divergencia'}">${data.status}</span>
            </div>
          </div>
          
          <div class="meta-grid">
            <div class="meta-item"><div class="meta-label">Código Fechamento</div><div class="meta-val">${data.codigo}</div></div>
            <div class="meta-item"><div class="meta-label">Data e Duração</div><div class="meta-val">${data.dataAbertura.toLocaleDateString("pt-BR")} (${data.tempoTotalCaixa})</div></div>
            <div class="meta-item"><div class="meta-label">Horários</div><div class="meta-val">${data.dataAbertura.toLocaleTimeString("pt-BR", {hour: '2-digit', minute:'2-digit'})} às ${data.dataFechamento.toLocaleTimeString("pt-BR", {hour: '2-digit', minute:'2-digit'})}</div></div>
            <div class="meta-item">
              <div class="meta-label">Responsável</div>
              <div class="meta-val" style="${data.autoFechado ? 'color: #ef4444;' : ''}">
                ${data.funcFechamento !== 'Não informado' ? data.funcFechamento : data.funcAbertura}
                ${data.autoFechado ? ' (SISTEMA - FORA DO PRAZO)' : ''}
              </div>
            </div>
            <div class="meta-item"><div class="meta-label">Evento</div><div class="meta-val">${data.evento}</div></div>
            <div class="meta-item"><div class="meta-label">Total de Clientes</div><div class="meta-val">${data.totaisGlobais.qtdClientes}</div></div>
            ${data.autoFechado ? `
            <div class="meta-item" style="border: 1px solid rgba(239, 68, 68, 0.4); background: rgba(239, 68, 68, 0.1);">
              <div class="meta-label" style="color: #ef4444;">Status do Prazo</div>
              <div class="meta-val" style="color: #ef4444; font-weight: bold;">❌ FORA DO PRAZO REGULAMENTAR</div>
            </div>
            ` : ''}
          </div>
        </div>

        <div style="padding: 20px;">
          ${(relatorio.isLocacao || relatorio.locacaoDetalhes) ? `
          <!-- DETALHAMENTO DA LOCAÇÃO DO ESPAÇO -->
          <div class="summary-card" style="border: 2px solid #d10a0a; background: rgba(209, 10, 10, 0.05); margin-bottom: 24px; padding: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(59, 76, 255, 0.3); padding-bottom: 12px; margin-bottom: 16px;">
              <div>
                <span class="status-badge" style="background: #d10a0a; color: #fff; font-weight: bold; margin-bottom: 4px;">MODO LOCAÇÃO DO ESPAÇO</span>
                <h3 style="color: #ffffff; margin: 4px 0 0 0; font-size: 16px; text-transform: uppercase;">
                  ${relatorio.locacaoDetalhes?.contratante?.nome ? 'Locação: ' + relatorio.locacaoDetalhes.contratante.nome : 'Locação do Espaço'}
                </h3>
              </div>
              <div style="text-align: right;">
                <span style="font-size: 10px; color: #888; text-transform: uppercase;">Saldo Restante da Locação</span>
                <div style="font-size: 18px; font-weight: bold; color: #22c55e;">${formatMoney(relatorio.locacaoDetalhes?.saldoRestante || 0)}</div>
              </div>
            </div>

            <div class="summary-grid">
              <div class="summary-row"><span>Contratante:</span><span class="meta-val">${relatorio.locacaoDetalhes?.contratante?.nome || 'Não informado'}</span></div>
              <div class="summary-row"><span>WhatsApp Contratante:</span><span class="meta-val">${relatorio.locacaoDetalhes?.contratante?.whatsapp || 'Não informado'}</span></div>
              <div class="summary-row"><span>Valor Total Contratado:</span><span class="meta-val" style="color: #22c55e;">${formatMoney(relatorio.locacaoDetalhes?.valorTotal || 0)}</span></div>
              <div class="summary-row"><span>Sinal Já Pago:</span><span class="meta-val" style="color: #38bdf8; font-weight: bold;">${formatMoney(relatorio.locacaoDetalhes?.sinalPago || 0)} (Método: ${relatorio.locacaoDetalhes?.metodoSinal || 'Pix'})</span></div>
              <div class="summary-row"><span>Participantes (Entrada R$ 0,00):</span><span class="meta-val">${relatorio.locacaoDetalhes?.participantesCount || 0} pessoas</span></div>
              <div class="summary-row"><span>Horas Extras (Overtime):</span><span class="meta-val" style="color: ${Number(relatorio.locacaoDetalhes?.valorHorasExtras || 0) > 0 ? '#ef4444' : '#888'};">${Number(relatorio.locacaoDetalhes?.horasExtrasCalculadas || 0)}h (${formatMoney(relatorio.locacaoDetalhes?.valorHorasExtras || 0)})</span></div>
              <div class="summary-row"><span>Consumo de Bar no Turno:</span><span class="meta-val">${formatMoney(relatorio.locacaoDetalhes?.consumoBarTotal || 0)}</span></div>
            </div>
          </div>
          ` : ''}
          <!-- BLOCO 1 - VENDAS -->
          <div class="section-title">BLOCO 1, VENDAS POR FORMA DE PAGAMENTO</div>
          `;

    const order = ["Débito", "Crédito", "PIX", "Dinheiro"];
    order.forEach(pg => {
       const info = data.blocosPagamento[pg];
       if (info && info.qtdComandas > 0) {
          html += `
          <div class="sub-header">${pg.toUpperCase()} (${info.qtdComandas} comandas)</div>
          <table>
            <thead>
              <tr>
                <th>IN</th>
                <th>OUT</th>
                <th>TEMPO</th>
                <th style="text-align: left;">CLIENTE</th>
                <th>ARMÁRIO</th>
                <th style="text-align: right;">ENTRADA</th>
                <th>TIPO</th>
                <th>QTD ITENS</th>
                <th style="text-align: right;">CONSUMO</th>
                <th style="text-align: right;">TOTAL</th>
              </tr>
            </thead>
            <tbody>`;

          info.comandas.forEach((c: any) => {
             html += `
              <tr>
                <td>${c.horaEntrada}</td>
                <td>${c.horaSaida}</td>
                <td>${c.permanencia}</td>
                <td class="text-left" style="font-weight: bold; color: #fff;">${c.clienteNome}</td>
                <td>${c.armario}</td>
                <td class="text-right">${formatMoney(c.valorEntrada)}</td>
                <td>${c.tipoEntrada}</td>
                <td>${c.qtdItens}</td>
                <td class="text-right">${formatMoney(c.valorConsumo)}</td>
                <td class="text-right" style="font-weight: bold; color: #3b4cff;">${formatMoney(c.valorTotal)}</td>
              </tr>`;
          });

          html += `
              <tr class="total-row">
                <td colspan="5" class="text-left">SUBTOTAL ${pg.toUpperCase()}</td>
                <td class="text-right">${formatMoney(info.valorEntradas)}</td>
                <td></td>
                <td>${info.qtdItens}</td>
                <td class="text-right">${formatMoney(info.valorConsumo)}</td>
                <td class="text-right">${formatMoney(info.total)}</td>
              </tr>
            </tbody>
          </table>`;
       }
    });

    html += `
          <div class="summary-card">
            <h3 style="color: #d10a0a; margin: 0 0 12px 0; font-size: 14px; text-transform: uppercase;">Resumo Geral de Vendas</h3>
            <div class="summary-grid">
              <div class="summary-row"><span>Total de Entradas:</span><span class="meta-val">${data.totaisGlobais.qtdEntradas}</span></div>
              <div class="summary-row"><span>Valor das Entradas:</span><span class="meta-val">${formatMoney(data.totaisGlobais.entradas)}</span></div>
              <div class="summary-row"><span>Itens Consumidos:</span><span class="meta-val">${data.totaisGlobais.qtdItensConsumidos}</span></div>
              <div class="summary-row"><span>Valor do Consumo:</span><span class="meta-val">${formatMoney(data.totaisGlobais.consumo)}</span></div>
              <div class="summary-row"><span>Ticket Médio Entrada:</span><span class="meta-val">${formatMoney(data.totaisGlobais.ticketMedioEntrada)}</span></div>
              <div class="summary-row"><span>Ticket Médio Consumo:</span><span class="meta-val">${formatMoney(data.totaisGlobais.ticketMedioConsumo)}</span></div>
              <div class="summary-row"><span>Ticket Médio Geral:</span><span class="meta-val">${formatMoney(data.totaisGlobais.ticketMedioGeral)}</span></div>
              <div class="summary-row"><span>Descontos Concedidos:</span><span class="meta-val">${formatMoney(data.totaisGlobais.descontos)}</span></div>
              <div class="summary-row" style="grid-column: 1 / -1; border-top: 1px solid #d10a0a; padding-top: 8px; font-size: 14px;">
                <span><strong>FATURAMENTO BRUTO TOTAL:</strong></span>
                <span class="highlight-val" style="font-size: 16px;">${formatMoney(data.totaisGlobais.vendido)}</span>
              </div>
            </div>
          </div>

          <!-- BLOCO 2 - PRODUTOS VENDIDOS -->
          <div class="section-title">BLOCO 2, PRODUTOS VENDIDOS POR CATEGORIA</div>
          `;

    data.resCategorias.forEach(cat => {
       const qtdCat = cat.produtos.reduce((acc: any, p: any) => acc + p.quantidade, 0);
       html += `
       <div class="sub-header">${cat.categoria.toUpperCase()}</div>
       <table>
         <thead>
           <tr>
             <th style="text-align: left;">PRODUTO</th>
             <th>QUANTIDADE</th>
             <th style="text-align: right;">CUSTO UNIT.</th>
             <th style="text-align: right;">FATURAMENTO</th>
             <th style="text-align: right;">MARGEM LUCRO %</th>
           </tr>
         </thead>
         <tbody>`;

       cat.produtos.forEach((p: any) => {
          html += `
           <tr>
             <td class="text-left" style="color: #fff;">${p.produto}</td>
             <td>${p.quantidade}</td>
             <td class="text-right">${formatMoney(p.custoUn)}</td>
             <td class="text-right">${formatMoney(p.faturamento)}</td>
             <td class="text-right" style="color: #22c55e;">${p.lucroPerc.toFixed(1)}%</td>
           </tr>`;
       });

       html += `
           <tr class="total-row">
             <td class="text-left">TOTAL ${cat.categoria.toUpperCase()}</td>
             <td>${qtdCat}</td>
             <td class="text-right">${formatMoney(cat.totalCusto)}</td>
             <td class="text-right">${formatMoney(cat.totalVendido)}</td>
             <td class="text-right">${cat.margemPerc.toFixed(1)}%</td>
           </tr>
         </tbody>
       </table>`;
    });

    html += `
          <!-- BLOCO 3 - MOVIMENTAÇÃO FINANCEIRA -->
          <div class="section-title">BLOCO 3, MOVIMENTAÇÃO FINANCEIRA</div>
          <table>
            <thead>
              <tr>
                <th style="text-align: left;">ETAPA</th>
                <th style="text-align: right;">DINHEIRO</th>
                <th style="text-align: right;">DÉBITO</th>
                <th style="text-align: right;">CRÉDITO</th>
                <th style="text-align: right;">PIX</th>
                <th style="text-align: right;">TOTAL RECEBIDO</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="text-left">ABERTURA (TROCO)</td>
                <td class="text-right">${formatMoney(data.financeiro.saldoInicial)}</td>
                <td class="text-right">${formatMoney(0)}</td>
                <td class="text-right">${formatMoney(0)}</td>
                <td class="text-right">${formatMoney(0)}</td>
                <td class="text-right" style="font-weight: bold;">${formatMoney(data.financeiro.saldoInicial)}</td>
              </tr>
              <tr>
                <td class="text-left">VENDAS NO TURNO</td>
                <td class="text-right">${formatMoney(data.financeiro.entradasDin)}</td>
                <td class="text-right">${formatMoney(data.financeiro.entradasDeb)}</td>
                <td class="text-right">${formatMoney(data.financeiro.entradasCred)}</td>
                <td class="text-right">${formatMoney(data.financeiro.entradasPix)}</td>
                <td class="text-right" style="font-weight: bold; color: #22c55e;">${formatMoney(data.financeiro.totalRecebido)}</td>
              </tr>
              <tr class="total-row">
                <td class="text-left">TOTAL ESPERADO (ABERTURA + VENDAS)</td>
                <td class="text-right">${formatMoney(data.financeiro.saldoInicial + data.financeiro.entradasDin)}</td>
                <td class="text-right">${formatMoney(data.financeiro.entradasDeb)}</td>
                <td class="text-right">${formatMoney(data.financeiro.entradasCred)}</td>
                <td class="text-right">${formatMoney(data.financeiro.entradasPix)}</td>
                <td class="text-right">${formatMoney(data.financeiro.saldoInicial + data.financeiro.totalRecebido)}</td>
              </tr>
            </tbody>
          </table>

          <div class="summary-card">
            <h3 style="color: #d10a0a; margin: 0 0 12px 0; font-size: 14px; text-transform: uppercase;">Conferência de Fechamento</h3>
            <div class="summary-grid">
              <div class="summary-row"><span>Sangrias Efetuadas:</span><span class="meta-val">${formatMoney(data.financeiro.sangrias)}</span></div>
              <div class="summary-row"><span>Suprimentos Adicionados:</span><span class="meta-val">${formatMoney(data.financeiro.suprimentos)}</span></div>
              <div class="summary-row"><span>Saldo Final Esperado:</span><span class="meta-val">${formatMoney(data.financeiro.saldoEsperado)}</span></div>
              <div class="summary-row"><span>Saldo Informado pelo Operador:</span><span class="meta-val">${formatMoney(data.financeiro.saldoInformado)}</span></div>
              <div class="summary-row" style="grid-column: 1 / -1; border-top: 1px solid #333; padding-top: 6px;">
                <span>Diferença Apurada:</span>
                <span class="meta-val" style="color: ${Math.abs(data.financeiro.diferenca) > 0.01 ? '#ef4444' : '#22c55e'}; font-weight: bold;">
                  ${formatMoney(data.financeiro.diferenca)} (${Math.abs(data.financeiro.diferenca) > 0.01 ? 'DIVERGÊNCIA' : 'CAIXA QUADRADO'})
                </span>
              </div>
              ${(relatorio.observacao || relatorio.justificativaDivergencia) ? `
              <div class="summary-row" style="grid-column: 1 / -1; background: rgba(255,255,255,0.03); padding: 10px; border-radius: 4px; border-left: 3px solid #d10a0a;">
                <span><strong>Observações / Justificativa:</strong></span>
                <span style="color: #ffaa00;">${relatorio.observacao || relatorio.justificativaDivergencia}</span>
              </div>` : ''}
            </div>
          </div>

          <!-- BLOCO 4 - TRIBUTAÇÃO -->
          <div class="section-title">BLOCO 4, TRIBUTAÇÃO ESTIMADA POR GRUPO DE PRODUTOS</div>
          <table>
            <thead>
              <tr>
                <th style="text-align: left;">CATEGORIA / GRUPO</th>
                <th>TIPO</th>
                <th style="text-align: right;">RECEITA</th>
                <th>CÓD. FISCAL / CFOP</th>
                <th>ALÍQUOTA</th>
                <th style="text-align: right;">TRIBUTO ESTIMADO</th>
              </tr>
            </thead>
            <tbody>
              ${data.taxSimul.map((t: any) => `
              <tr>
                <td class="text-left font-bold">${t.categoria}</td>
                <td><span style="font-size: 9px; font-weight: bold; padding: 2px 6px; border-radius: 4px; background: ${t.tipo === 'Serviço' ? '#f3e8ff; color: #7e22ce' : '#fef3c7; color: #b45309'}">${t.tipo.toUpperCase()}</span></td>
                <td class="text-right">${formatMoney(t.receita)}</td>
                <td>${t.codTributario}</td>
                <td>${t.aliquota.toFixed(1)}%</td>
                <td class="text-right font-bold">${formatMoney(t.impostoEstimado)}</td>
              </tr>
              `).join('')}
              <tr class="total-row">
                <td class="text-left" colspan="2">RECEITA TRIBUTÁVEL TOTAL</td>
                <td class="text-right">${formatMoney(data.receitaTributavel)}</td>
                <td></td>
                <td></td>
                <td class="text-right">${formatMoney(data.tributosEstimados)}</td>
              </tr>
            </tbody>
          </table>
          
          <div class="summary-card" style="margin-top: 10px;">
            <div class="summary-grid">
              <div class="summary-row"><span>Venda de Produtos (Anexo I):</span><span class="meta-val">${formatMoney(data.receitaProdutos || 0)}</span></div>
              <div class="summary-row"><span>Tributos s/ Produtos:</span><span class="meta-val">${formatMoney(data.tributosProdutos || 0)}</span></div>
              <div class="summary-row"><span>Prestação de Serviços (Anexo III - ISS):</span><span class="meta-val">${formatMoney(data.receitaServicos || 0)}</span></div>
              <div class="summary-row"><span>Tributos s/ Serviços:</span><span class="meta-val">${formatMoney(data.tributosServicos || 0)}</span></div>
              <div class="summary-row"><span>Total de Tributos a Pagar:</span><span class="meta-val" style="color: #d10a0a; font-weight: bold;">${formatMoney(data.tributosEstimados)}</span></div>
              <div class="summary-row"><span>Receita Líquida Estimada:</span><span class="meta-val" style="color: #16a34a; font-weight: bold;">${formatMoney(data.receitaTributavel - data.tributosEstimados)}</span></div>
            </div>
          </div>
          <p style="font-size: 10px; color: #888; margin-top: 4px; margin-bottom: 16px; font-style: italic;">* Esta área é uma apuração gerencial para apoio contábil e fiscal do Simples Nacional.</p>

          <!-- BLOCO 5 - ACUMULADO DO MÊS -->
          <div class="section-title">BLOCO 5, ACUMULADO DO MÊS ATUAL</div>
          <div class="summary-card">
            <div class="summary-grid">
              <div class="summary-row"><span>Receita Acumulada:</span><span class="meta-val">${formatMoney(data.acmData.receitaAcumulada)}</span></div>
              <div class="summary-row"><span>Consumo Acumulado:</span><span class="meta-val">${formatMoney(data.acmData.consumoAcumulado)}</span></div>
              <div class="summary-row"><span>Entradas Acumuladas:</span><span class="meta-val">${formatMoney(data.acmData.entradasAcumuladas)}</span></div>
              <div class="summary-row"><span>Lucro Bruto Acumulado:</span><span class="meta-val">${formatMoney(data.acmData.lucroBrutoAcumulado)}</span></div>
              <div class="summary-row"><span>Tributação Estimada Acumulada:</span><span class="meta-val">${formatMoney(data.acmData.tributacaoAcumulada)}</span></div>
              <div class="summary-row"><span>Clientes Atendidos no Mês:</span><span class="meta-val">${data.acmData.qtdClientesAcumulado}</span></div>
            </div>
          </div>
        </div>

        <div class="footer">
          <p style="margin: 0 0 4px 0;"><strong>UPGRADE CLUB</strong>, São Paulo / SP</p>
          <p style="margin: 0;">Relatório gerado automaticamente pelo Sistema Central PDV em ${new Date().toLocaleString("pt-BR")}</p>
        </div>
      </div>
    </body>
    </html>
    `;

    return html;
  } catch (err) {
    console.error("Erro gerando HTML de fechamento:", err);
    return `<p>Erro ao gerar relatório HTML de fechamento.</p>`;
  }
}
