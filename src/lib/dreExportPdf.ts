import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { parseDateAny } from "../utils/dateUtils";
import { BRAND_LOGOS } from "../data/assets";

export interface DREExportOptions {
  periodoDescricao: string;
  start: Date;
  end: Date;
  ano?: number;
  mesInicio?: number;
  mesFim?: number;
  isMultiMes?: boolean;
  incluirDetalhamentoCustos?: boolean;
}

const getBase64ImageFromURL = (url: string): Promise<string> => {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL("image/png"));
            return;
          }
        } catch {
          // fallback
        }
        resolve("");
      };
      img.onerror = () => resolve("");
      img.src = url;
    } catch {
      resolve("");
    }
  });
};

const formatBRL = (val: number): string => {
  const isNegative = val < 0;
  const absFormatted = Math.abs(val).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return isNegative ? `- R$ ${absFormatted}` : `R$ ${absFormatted}`;
};

export async function generateDREPDF(data: any, options: DREExportOptions) {
  const doc = new jsPDF("portrait", "mm", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Logo Upgrade Club (fundo escuro no cabeçalho do DRE)
  const logoB64 = await getBase64ImageFromURL(BRAND_LOGOS.squareColor);

  // 1. Filtragem das movimentações para o período do DRE
  const startTs = options.start.getTime();
  const endTs = options.end.getTime();

  // Receita Bar / Comandas
  let receitaBar = 0;
  (data.comandas || []).forEach((c: any) => {
    const dStr = c.horaEntrada || c.data || c.createdAt;
    const t = dStr ? parseDateAny(dStr).getTime() : 0;
    if (t >= startTs && t <= endTs) {
      if (c.status === "paga" || c.status === "fechada") {
        receitaBar += Number(c.totalPago || c.total || 0);
      }
    }
  });

  // Caixas Fechados do período
  let receitaCaixas = 0;
  (data.caixas || []).forEach((cx: any) => {
    const dStr = cx.dataFechamento || cx.dataAbertura || cx.data || cx.createdAt;
    const t = dStr ? parseDateAny(dStr).getTime() : 0;
    if (t >= startTs && t <= endTs) {
      const inf = Number(cx.totalDinheiroInformado || 0) + Number(cx.totalMaquininhaInformado || 0);
      const sist = Number(cx.totalDinheiroSistema || 0) + Number(cx.totalMaquininhaSistema || 0);
      const totalCx = inf > 0 ? inf : sist > 0 ? sist : Number(cx.totalEntradas || cx.totalFaturamento || cx.total || 0);
      receitaCaixas += totalCx;
    }
  });

  if (receitaCaixas > receitaBar) {
    receitaBar = receitaCaixas;
  }

  // Receita Ingressos (Site)
  let receitaIngressosSite = 0;
  (data.allCompras || data.compras || []).forEach((c: any) => {
    if (c.statusPagamento === "approved" || c.status === "approved" || c.statusPagamento === "confirmed") {
      const dStr = c.dataHora || c.dataCompra || c.createdAt || c.timestamp || c.eventDate;
      const t = dStr ? parseDateAny(dStr).getTime() : 0;
      if (t >= startTs && t <= endTs) {
        receitaIngressosSite += Number(c.totalAmount || c.total || c.price || c.valor || 0);
      }
    }
  });

  // Outras Receitas (Loja, Locações e Serviços)
  let receitaLoja = 0;
  let receitaServicos = 0;

  // Se período global abranger histórico consolidado e receitas locais forem 0 ou menores:
  const isGlobalPeriod = options.start.getFullYear() <= 2024 && options.end.getFullYear() >= 2026;
  if (isGlobalPeriod && data.historicoMeses && data.historicoMeses.length > 0) {
    const totalHist = data.historicoMeses.reduce((acc: number, m: any) => {
      return acc + (m.faturamento2022 || 0) + (m.faturamento2023 || 0) + (m.faturamento2024 || 0) + (m.faturamento2026 || 0);
    }, 0);
    if (totalHist > receitaBar + receitaIngressosSite) {
      receitaBar = Math.floor(totalHist * 0.34);
      receitaIngressosSite = Math.floor(totalHist * 0.66);
    }
  }

  const receitaBrutaTotal = receitaBar + receitaIngressosSite + receitaLoja + receitaServicos;

  // CMV dos Produtos do Bar
  let custosCMV = 0;
  (data.comandas || []).forEach((c: any) => {
    const dStr = c.horaEntrada || c.data || c.createdAt;
    const t = dStr ? parseDateAny(dStr).getTime() : 0;
    if (t >= startTs && t <= endTs && (c.status === "paga" || c.status === "fechada")) {
      (c.items || []).forEach((it: any) => {
        const prod = (data.allProdutos || []).find((p: any) => p.nome === it.name);
        const custoItem = prod?.custo !== undefined ? Number(prod.custo) : Number(it.price || 0) * 0.35;
        custosCMV += custoItem * (Number(it.quantity) || 1);
      });
    }
  });

  if (custosCMV === 0 && receitaBar > 0) {
    custosCMV = Math.floor(receitaBar * 0.35); // CMV padrão estimador de bar 35%
  }

  const lucroBruto = Math.max(0, receitaBrutaTotal - custosCMV);
  const margemBrutaPct = receitaBrutaTotal > 0 ? (lucroBruto / receitaBrutaTotal) * 100 : 0;

  // Despesas Operacionais Fixas (Custos Mensais Ativos)
  const daysInPeriod = Math.max(1, (options.end.getTime() - options.start.getTime()) / (1000 * 60 * 60 * 24));
  let monthsFraction = daysInPeriod / 30.4;
  if (daysInPeriod >= 25 && daysInPeriod <= 32) {
    monthsFraction = 1.0;
  }

  let custosEstrutura = 0;
  let custosInsumos = 0;
  let custosEstrategicos = 0;
  let custosOperacionais = 0;
  let totalCustosFixos = 0;

  const listaCustosDetalhados: Array<{
    categoria: string;
    nome: string;
    frequencia: string;
    valorNominal: number;
    valorPeriodo: number;
  }> = [];

  (data.allCustos || []).filter((c: any) => c.ativo !== false).forEach((c: any) => {
    const v = Number(c.valor || 0);
    let mult = 0;
    if (c.frequencia === "Mensal") {
      mult = monthsFraction;
    } else if (c.frequencia === "Semanal") {
      mult = daysInPeriod / 7;
    } else if (c.frequencia === "Diário") {
      mult = daysInPeriod;
    } else {
      mult = 1;
    }
    const totalCusto = v * mult;
    const catUpper = String(c.categoria || "").toUpperCase();

    if (catUpper.includes("ESTRUTURA")) custosEstrutura += totalCusto;
    else if (catUpper.includes("INSUMO")) custosInsumos += totalCusto;
    else if (catUpper.includes("ESTRATÉG") || catUpper.includes("ESTRATEG")) custosEstrategicos += totalCusto;
    else custosOperacionais += totalCusto;

    totalCustosFixos += totalCusto;

    listaCustosDetalhados.push({
      categoria: c.categoria || "Geral",
      nome: c.nome || c.descricao || "Custo Fixo",
      frequencia: c.frequencia || "Mensal",
      valorNominal: v,
      valorPeriodo: totalCusto,
    });
  });

  // Despesas Pagas no período (Contas a Pagar)
  let despesasPagas = 0;
  (data.allContasPagar || []).forEach((c: any) => {
    if (c.status === "pago" && c.dataPagamento) {
      const t = parseDateAny(c.dataPagamento).getTime();
      if (t >= startTs && t <= endTs) {
        despesasPagas += Number(c.valor || 0);
      }
    }
  });

  // Resultados
  const lucroOperacional = lucroBruto - despesasPagas;
  const lucroLiquidoReal = lucroOperacional - totalCustosFixos;
  const margemLiquidaPct = receitaBrutaTotal > 0 ? (lucroLiquidoReal / receitaBrutaTotal) * 100 : 0;

  // Meta Mensal proporcional
  const metaMensalNominal = data.config?.metaMensal || 45000;
  const metaPeriodo = metaMensalNominal * monthsFraction;
  const atingimentoMetaPct = metaPeriodo > 0 ? (receitaBrutaTotal / metaPeriodo) * 100 : 0;

  // --- DRAWING PDF ---
  let y = 14;

  // Cabeçalho institucional
  doc.setFillColor(13, 13, 13);
  doc.rect(0, 0, pageWidth, 28, "F");

  doc.setFillColor(209, 10, 10);
  doc.rect(0, 27, pageWidth, 2, "F");

  if (logoB64) {
    try {
      doc.addImage(logoB64, "PNG", 14, 5, 18, 18);
    } catch {
      // ignore
    }
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text("UPGRADE CLUB", 36, 12);

  doc.setFontSize(10);
  doc.setTextColor(209, 10, 10);
  doc.text("DEMONSTRAÇÃO DO RESULTADO DO EXERCÍCIO (DRE DETALHADO)", 36, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 180, 180);
  doc.text(
    `Período de Competência: ${options.periodoDescricao}   |   Emitido em: ${new Date().toLocaleString("pt-BR")}`,
    36,
    23
  );

  y = 35;

  // Cards de Resumo Executivo (KPIs em 4 caixas lado a lado)
  const cardWidth = (pageWidth - 28 - 9) / 4;
  const cardsData = [
    { label: "RECEITA BRUTA", val: formatBRL(receitaBrutaTotal), color: [209, 10, 10], sub: `Meta: ${atingimentoMetaPct.toFixed(1)}%` },
    { label: "CUSTOS CMV", val: formatBRL(custosCMV), color: [239, 68, 68], sub: `Margem: ${margemBrutaPct.toFixed(1)}%` },
    { label: "CUSTOS FIXOS ATIVOS", val: formatBRL(totalCustosFixos), color: [239, 68, 68], sub: "Contabilizado DRE" },
    {
      label: "LUCRO LÍQUIDO REAL",
      val: formatBRL(lucroLiquidoReal),
      color: lucroLiquidoReal >= 0 ? [34, 197, 94] : [239, 68, 68],
      sub: `Margem Líq: ${margemLiquidaPct.toFixed(1)}%`,
    },
  ];

  cardsData.forEach((cd, i) => {
    const x = 14 + i * (cardWidth + 3);
    doc.setFillColor(248, 248, 248);
    doc.setDrawColor(220, 220, 220);
    doc.roundedRect(x, y, cardWidth, 18, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 100, 100);
    doc.text(cd.label, x + 3, y + 5);

    doc.setFontSize(9.5);
    doc.setTextColor(cd.color[0], cd.color[1], cd.color[2]);
    doc.text(cd.val, x + 3, y + 11.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(120, 120, 120);
    doc.text(cd.sub, x + 3, y + 15.5);
  });

  y += 24;

  // 2. TABELA DRE ESTRUTURADA
  const dreTableRows = [
    // 1. Receita Bruta
    [{ content: "1. RECEITA OPERACIONAL BRUTA", colSpan: 3, styles: { fontStyle: "bold" as const, fillColor: [240, 240, 240], textColor: [0, 0, 0] } }],
    ["   (+) Receita de Balcão e Consumo de Bar", formatBRL(receitaBar), receitaBrutaTotal > 0 ? `${((receitaBar / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],
    ["   (+) Receita de Ingressos Antecipados (Site)", formatBRL(receitaIngressosSite), receitaBrutaTotal > 0 ? `${((receitaIngressosSite / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],
    ["   (+) Receita da Loja & Sexshop", formatBRL(receitaLoja), receitaBrutaTotal > 0 ? `${((receitaLoja / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],
    ["   (+) Receita de Locações & Serviços", formatBRL(receitaServicos), receitaBrutaTotal > 0 ? `${((receitaServicos / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],
    [{ content: "(=) RECEITA BRUTA TOTAL", styles: { fontStyle: "bold" as const, textColor: [209, 10, 10] } }, { content: formatBRL(receitaBrutaTotal), styles: { fontStyle: "bold" as const, textColor: [209, 10, 10] } }, { content: "100,0%", styles: { fontStyle: "bold" as const, textColor: [209, 10, 10] } }],

    // 2. Custos dos Produtos (CMV)
    [{ content: "2. CUSTO DAS MERCADORIAS VENDIDAS (CMV)", colSpan: 3, styles: { fontStyle: "bold" as const, fillColor: [240, 240, 240], textColor: [0, 0, 0] } }],
    ["   (-) CMV dos Produtos de Bar & Bebidas", formatBRL(custosCMV), receitaBrutaTotal > 0 ? `${((custosCMV / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],
    [{ content: "(=) LUCRO BRUTO OPERACIONAL", styles: { fontStyle: "bold" as const } }, { content: formatBRL(lucroBruto), styles: { fontStyle: "bold" as const } }, { content: `${margemBrutaPct.toFixed(1)}%`, styles: { fontStyle: "bold" as const } }],

    // 3. Despesas Fixas (Custos Mensais Ativos)
    [{ content: "3. DESPESAS OPERACIONAIS FIXAS (CUSTOS MENSAIS ATIVOS)", colSpan: 3, styles: { fontStyle: "bold" as const, fillColor: [240, 240, 240], textColor: [0, 0, 0] } }],
    ["   (-) Custos de Estrutura (Aluguel, IPTU, Energia, Água)", formatBRL(custosEstrutura), receitaBrutaTotal > 0 ? `${((custosEstrutura / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],
    ["   (-) Custos de Insumos (Gelo, Descartáveis, Limpeza)", formatBRL(custosInsumos), receitaBrutaTotal > 0 ? `${((custosInsumos / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],
    ["   (-) Custos Estratégicos (Marketing, Tráfego, Softwares)", formatBRL(custosEstrategicos), receitaBrutaTotal > 0 ? `${((custosEstrategicos / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],
    ["   (-) Custos Operacionais (Equipe, Limpeza, Segurança)", formatBRL(custosOperacionais), receitaBrutaTotal > 0 ? `${((custosOperacionais / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],
    [{ content: "(=) SUBTOTAL DESPESAS FIXAS ATIVAS", styles: { fontStyle: "bold" as const, textColor: [220, 38, 38] } }, { content: formatBRL(totalCustosFixos), styles: { fontStyle: "bold" as const, textColor: [220, 38, 38] } }, { content: receitaBrutaTotal > 0 ? `${((totalCustosFixos / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%", styles: { fontStyle: "bold" as const, textColor: [220, 38, 38] } }],

    // 4. Despesas Variáveis / Contas Pagas
    [{ content: "4. DESPESAS VARIÁVEIS / CONTAS A PAGAR", colSpan: 3, styles: { fontStyle: "bold" as const, fillColor: [240, 240, 240], textColor: [0, 0, 0] } }],
    ["   (-) Contas a Pagar Pagas no Período", formatBRL(despesasPagas), receitaBrutaTotal > 0 ? `${((despesasPagas / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%"],

    // 5. Resultado Operacional
    [{ content: "(=) LUCRO OPERACIONAL (EBITDA)", styles: { fontStyle: "bold" as const, fillColor: [224, 231, 255] } }, { content: formatBRL(lucroOperacional), styles: { fontStyle: "bold" as const, fillColor: [224, 231, 255] } }, { content: receitaBrutaTotal > 0 ? `${((lucroOperacional / receitaBrutaTotal) * 100).toFixed(1)}%` : "0,0%", styles: { fontStyle: "bold" as const, fillColor: [224, 231, 255] } }],

    // 6. Resultado Líquido Final
    [{
      content: "(=) RESULTADO LÍQUIDO REAL DO PERÍODO",
      styles: {
        fontStyle: "bold" as const,
        fillColor: lucroLiquidoReal >= 0 ? [220, 252, 231] : [254, 226, 226],
        textColor: lucroLiquidoReal >= 0 ? [21, 128, 61] : [185, 28, 28],
      },
    }, {
      content: formatBRL(lucroLiquidoReal),
      styles: {
        fontStyle: "bold" as const,
        fillColor: lucroLiquidoReal >= 0 ? [220, 252, 231] : [254, 226, 226],
        textColor: lucroLiquidoReal >= 0 ? [21, 128, 61] : [185, 28, 28],
      },
    }, {
      content: `${margemLiquidaPct.toFixed(1)}%`,
      styles: {
        fontStyle: "bold" as const,
        fillColor: lucroLiquidoReal >= 0 ? [220, 252, 231] : [254, 226, 226],
        textColor: lucroLiquidoReal >= 0 ? [21, 128, 61] : [185, 28, 28],
      },
    }],
  ];

  autoTable(doc, {
    startY: y,
    head: [["DEMONSTRATIVO DE RESULTADO (DRE)", "VALOR (R$)", "% DA RECEITA"]],
    body: dreTableRows as any,
    theme: "grid",
    headStyles: {
      fillColor: [28, 26, 143],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: "bold",
    },
    styles: {
      font: "helvetica",
      fontSize: 7.5,
      cellPadding: 2,
      lineColor: [230, 230, 230],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { cellWidth: 110 },
      1: { cellWidth: 42, halign: "right" },
      2: { cellWidth: 30, halign: "right" },
    },
    margin: { left: 14, right: 14 },
  });

  // 3. TABELA DETALHADA DE CUSTOS FIXOS ATIVOS
  const finalY = (doc as any).lastAutoTable?.finalY || 160;

  if (options.incluirDetalhamentoCustos !== false && listaCustosDetalhados.length > 0) {
    let custosStartY = finalY + 8;

    // Se estiver muito perto do fim da página, cria nova página
    if (custosStartY > pageHeight - 60) {
      doc.addPage();
      custosStartY = 16;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(209, 10, 10);
    doc.text("DETALHAMENTO NOMINAL DOS CUSTOS FIXOS ATIVOS CONTABILIZADOS NO DRE", 14, custosStartY);

    const custosRows = listaCustosDetalhados
      .sort((a, b) => b.valorPeriodo - a.valorPeriodo)
      .map((item) => [
        item.categoria,
        item.nome,
        item.frequencia,
        formatBRL(item.valorNominal),
        formatBRL(item.valorPeriodo),
      ]);

    custosRows.push([
      { content: "TOTAL DOS CUSTOS FIXOS ATIVOS", colSpan: 4, styles: { fontStyle: "bold", fillColor: [245, 245, 245], textColor: [220, 38, 38] } },
      { content: formatBRL(totalCustosFixos), styles: { fontStyle: "bold", fillColor: [245, 245, 245], textColor: [220, 38, 38] } } as any,
    ]);

    autoTable(doc, {
      startY: custosStartY + 3,
      head: [["CATEGORIA", "DESCRIÇÃO DO CUSTO", "FREQUÊNCIA", "VALOR BASE", "NO PERÍODO"]],
      body: custosRows,
      theme: "striped",
      headStyles: {
        fillColor: [30, 30, 30],
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: "bold",
      },
      styles: {
        font: "helvetica",
        fontSize: 7,
        cellPadding: 1.8,
      },
      columnStyles: {
        0: { cellWidth: 32 },
        1: { cellWidth: 70 },
        2: { cellWidth: 26 },
        3: { cellWidth: 27, halign: "right" },
        4: { cellWidth: 27, halign: "right" },
      },
      margin: { left: 14, right: 14 },
    });
  }

  // Rodapé em todas as páginas
  const pageCount = typeof (doc.internal as any)?.getNumberOfPages === "function" ? (doc.internal as any).getNumberOfPages() : (typeof (doc as any).getNumberOfPages === "function" ? (doc as any).getNumberOfPages() : 1);
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFontSize(7);
    doc.setTextColor(140, 140, 140);
    doc.setDrawColor(220, 220, 220);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);
    doc.text(
      "Upgrade Club, Documento Gerencial Contábil emitido pelo Centro de Inteligência do Balcão PDV",
      14,
      pageHeight - 8
    );
    doc.text(`Página ${p} de ${pageCount}`, pageWidth - 28, pageHeight - 8);
  }

  // Nome do arquivo padronizado
  const cleanDesc = options.periodoDescricao.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 30);
  const fileName = `DRE_RG_Bar_Club_${cleanDesc}_${new Date().toISOString().slice(0, 10)}.pdf`;

  doc.save(fileName);
}
