import React, { useState, useEffect, useMemo } from "react";
import {
  Receipt,
  CreditCard,
  Bank,
  Money,
  Minus,
  MagnifyingGlass,
  Trash,
  CheckSquare,
  Square,
  MonitorPlay,
  Pencil,
  ArrowsSplit,
  Coins,
  CheckCircle,
  Wallet,
  ArrowLeft,
  ArrowRight,
  EnvelopeSimple,
  ArrowUUpLeft,
} from "@phosphor-icons/react";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  deleteDoc,
  setDoc,
  addDoc,
  arrayUnion,
  writeBatch,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { isVipVitalicio } from '../../../utils/crm';

import { generateFechamentoPDF, generateFechamentoHTML } from "../../../lib/fechamentoExport";
import { formatPhone, validatePhone } from "../../../utils/formValidation";

function sanitizeForFirestore(obj: any): any {
  if (obj === undefined) return null;
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) return obj.map(sanitizeForFirestore);
  const clean: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val !== undefined) {
      clean[key] = sanitizeForFirestore(val);
    }
  }
  return clean;
}

export function PDVFechamento({
  activeComandaId,
  setActiveComandaId,
  setActiveTab,
  caixaAberto,
  horaAbertura,
  funcionarioCaixa,
  eventoCaixa,
  valorInicialCaixa,
  onFecharCaixa,
  theme = "light",
  isBateVoltaMode = false,
  setIsBateVoltaMode,
}: any) {
  const isLight = theme === "light";
  const [comanda, setComanda] = useState<any>(null);
  const [localBateVolta, setLocalBateVolta] = useState<boolean | null>(null);
  const isBateVoltaActive = localBateVolta !== null ? localBateVolta : Boolean(isBateVoltaMode || comanda?.isBateVoltaMode);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [comandasAbertas, setComandasAbertas] = useState<any[]>([]);
  const [comandasPagas, setComandasPagas] = useState<any[]>([]);
  const [armariosOcupados, setArmariosOcupados] = useState<any[]>([]);
  const [tempoDecorrido, setTempoDecorrido] = useState("");
  const [tempoFaltante, setTempoFaltante] = useState("");
  const [alertaEvento, setAlertaEvento] = useState("");
  const [showRelatorio, setShowRelatorio] = useState(false);
  const [showFechamentoCaixaModal, setShowFechamentoCaixaModal] =
    useState(false);
  const [valorEspecieModal, setValorEspecieModal] = useState("");

  const [tributacaoSettings, setTributacaoSettings] = useState<Record<string, any>>({});
  const [tempoLimiteHoras, setTempoLimiteHoras] = useState<number>(6);
  const [horariosFechamentoSemana, setHorariosFechamentoSemana] = useState<Record<string, string>>({});
  const [horarioFechamentoPadrao, setHorarioFechamentoPadrao] = useState<string>("00:00");

  const isPrazoExpirado = useMemo(() => {
    if (!caixaAberto || !horaAbertura) return false;
    const refDate = new Date(horaAbertura);
    const diaSemanaKey = String(refDate.getDay());
    const closingTimeStr = 
      horariosFechamentoSemana?.[diaSemanaKey] || 
      horarioFechamentoPadrao || 
      eventoCaixa?.closingTime || 
      eventoCaixa?.endTime || 
      '00:00';
    const [clH, clM] = String(closingTimeStr).split(":").map(Number);
    if (isNaN(clH) || isNaN(clM)) return false;
    const eventEndDate = new Date(refDate);
    eventEndDate.setHours(clH, clM, 0, 0);
    if (clH === 0 && clM === 0) {
      eventEndDate.setDate(eventEndDate.getDate() + 1);
    } else if (clH < 12 && refDate.getHours() >= 12) {
      eventEndDate.setDate(eventEndDate.getDate() + 1);
    }
    const limiteTimestamp = eventEndDate.getTime() + (tempoLimiteHoras * 60 * 60 * 1000);
    return Date.now() >= limiteTimestamp;
  }, [caixaAberto, horaAbertura, eventoCaixa, tempoLimiteHoras, horariosFechamentoSemana, horarioFechamentoPadrao]);

  const [show24hAlert, setShow24hAlert] = useState(false);
  useEffect(() => {
    if (caixaAberto && horaAbertura) {
      if (isPrazoExpirado && !sessionStorage.getItem("dismissed24hAlert")) {
        setShow24hAlert(true);
      }
    }
  }, [caixaAberto, horaAbertura, isPrazoExpirado]);

  useEffect(() => {
    if (caixaAberto && valorInicialCaixa && !valorEspecieModal) {
       setValorEspecieModal(valorInicialCaixa.toString());
    }
  }, [caixaAberto, valorInicialCaixa]);

  const [valorMaquininhaModal, setValorMaquininhaModal] = useState("");
  const [justificativaDivergencia, setJustificativaDivergencia] = useState("");
  const [historicoFechamentos, setHistoricoFechamentos] = useState<any[]>([]);
  const [editableValorInicialCaixa, setEditableValorInicialCaixa] = useState(0);
  const [editingTroco, setEditingTroco] = useState(false);
  const [antecipadosTurno, setAntecipadosTurno] = useState<{ total: number; count: number; lista: any[] }>({
    total: 0,
    count: 0,
    lista: []
  });

  useEffect(() => {
    if (caixaAberto && valorInicialCaixa !== undefined && editableValorInicialCaixa === 0) {
      setEditableValorInicialCaixa(Number(valorInicialCaixa));
    }
  }, [caixaAberto, valorInicialCaixa]);

  // Carregar ingressos antecipados vendidos para o evento/data deste turno
  useEffect(() => {
    if (!caixaAberto) {
      setAntecipadosTurno({ total: 0, count: 0, lista: [] });
      return;
    }

    const fetchAntecipados = async () => {
      try {
        const [snapCompras, snapOrders, snapEvents] = await Promise.all([
          getDocs(collection(db, "compras")),
          getDocs(collection(db, "orders")),
          getDocs(collection(db, "events"))
        ]);

        const eventDateMap: Record<string, string> = {};
        snapEvents.docs.forEach(d => {
          const ed = d.data();
          if (ed.title && ed.date) {
            eventDateMap[ed.title.toLowerCase().trim()] = ed.date;
          }
        });

        const getShiftLocalDate = () => {
          if (eventoCaixa?.date) {
            const d = String(eventoCaixa.date).trim();
            if (d.includes('/')) {
              const parts = d.split('/');
              if (parts.length === 3) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            }
            return d.split('T')[0];
          }
          if (horaAbertura) {
            const d = horaAbertura instanceof Date ? horaAbertura : new Date(horaAbertura);
            const br = new Date(d.getTime() - 3 * 3600000);
            return br.toISOString().split('T')[0];
          }
          return new Date().toISOString().split('T')[0];
        };

        const shiftDateKey = getShiftLocalDate();
        const targetEventName = (eventoCaixa?.title || eventoCaixa?.titulo || "").replace(/^Antecipado:\s*/i, '').trim().toLowerCase();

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

        let totAnt = 0;
        let countAnt = 0;
        const lista: any[] = [];

        snapCompras.docs.forEach(d => {
          const c = d.data() as any;
          if (c.status === 'cancelado' || c.status === 'cancelled') return;
          const st = (c.statusPagamento || c.status || '').toLowerCase();
          const isApproved = ['approved', 'aprovado', 'pago', 'usado', 'concluido'].includes(st) || c.usado === true;
          if (!isApproved) return;

          let dt = normalizeTicketDate(c.eventDate || c.dateStr || c.dataEvento || c.date || c.ingresso?.dateStr || c.ingresso?.eventDate || c.ingresso?.dataEvento);
          const ev = (c.nomeEvento || c.title || c.items?.title || c.ingresso?.eventoNome || '').replace(/^Antecipado:\s*/i, '').trim().toLowerCase();
          if (!dt && ev && eventDateMap[ev]) dt = eventDateMap[ev];
          if (!dt && (c.dataCompra || c.createdAt || c.dataHora)) {
            const dObj = new Date(c.dataCompra || c.createdAt || c.dataHora);
            dt = new Date(dObj.getTime() - 3 * 3600000).toISOString().split('T')[0];
          }

          if (dt === shiftDateKey) {
            if (!targetEventName || targetEventName === 'sem evento' || !ev || targetEventName.includes(ev) || ev.includes(targetEventName)) {
              const val = Number(c.valorTotal || c.total || c.totalAmount || c.price || c.valor || c.ingresso?.valor || 0);
              totAnt += val;
              countAnt++;
              lista.push({
                id: d.id,
                clienteNome: c.clienteNome || c.nome || 'Cliente',
                valor: val,
                evento: c.nomeEvento || c.title || 'Evento',
                tipo: 'compras'
              });
            }
          }
        });

        snapOrders.docs.forEach(d => {
          const o = d.data() as any;
          if (o.status === 'cancelado' || o.status === 'cancelled') return;
          const isTicket = o.type === 'evento' || o.items?.title?.toLowerCase()?.includes('ingresso') || o.ingresso;
          const st = (o.status || '').toLowerCase();
          if (!isTicket || !['approved', 'aprovado', 'pago', 'paid'].includes(st)) return;

          let dt = normalizeTicketDate(o.eventDate || o.dateStr || o.dataEvento || o.date || o.ingresso?.dateStr || o.ingresso?.eventDate || o.ingresso?.dataEvento);
          const ev = (o.items?.title || o.nomeEvento || o.title || '').replace(/^Antecipado:\s*/i, '').trim().toLowerCase();
          if (!dt && ev && eventDateMap[ev]) dt = eventDateMap[ev];
          if (!dt && (o.createdAt || o.data || o.dataHora)) {
            const dObj = new Date(o.createdAt || o.data || o.dataHora);
            dt = new Date(dObj.getTime() - 3 * 3600000).toISOString().split('T')[0];
          }

          if (dt === shiftDateKey) {
            if (!targetEventName || targetEventName === 'sem evento' || !ev || targetEventName.includes(ev) || ev.includes(targetEventName)) {
              const val = Number(o.total || o.totalAmount || o.price || o.valor || 0);
              totAnt += val;
              countAnt++;
              lista.push({
                id: d.id,
                clienteNome: o.customerDetails?.firstName ? `${o.customerDetails.firstName} ${o.customerDetails.lastName || ''}`.trim() : (o.clienteNome || 'Cliente'),
                valor: val,
                evento: o.items?.title || o.nomeEvento || 'Evento',
                tipo: 'orders'
              });
            }
          }
        });

        setAntecipadosTurno({ total: totAnt, count: countAnt, lista });
      } catch (errAnt) {
        console.error("Erro ao carregar antecipados do turno no fechamento:", errAnt);
      }
    };

    fetchAntecipados();
  }, [caixaAberto, horaAbertura, eventoCaixa]);

  useEffect(() => {
    const fetchHistorico = async () => {
      try {
        const q = query(collection(db, "caixas_fechados"));
        const snap = await getDocs(q);
        const data = snap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .sort(
            (a: any, b: any) =>
              new Date(b.dataFechamento).getTime() -
              new Date(a.dataFechamento).getTime(),
          );
        setHistoricoFechamentos(data);
      } catch (e) {
        console.error("Failed to load historico: ", e);
      }
    };
    fetchHistorico();
  }, [caixaAberto]);

  const tributosTurnoEstimados = useMemo(() => {
    let totImposto = 0;
    let totProdutos = 0;
    let totServicos = 0;
    let impostoProdutos = 0;
    let impostoServicos = 0;

    comandasPagas.forEach((c) => {
      if (c.itens && Array.isArray(c.itens)) {
        c.itens.forEach((it: any) => {
          const cat = it.categoria || "Outros";
          const catTrib = tributacaoSettings?.[cat] || tributacaoSettings?.[cat.trim()] || {};
          const isService = catTrib.tipo === 'servico' || ['Serviços', 'Serviços adicionais', 'Locação', 'Barbearia', 'Massagem'].includes(cat);
          const alq = Number(catTrib.aliquota !== undefined && catTrib.aliquota !== null && catTrib.aliquota !== '' ? catTrib.aliquota : (isService ? 6.0 : 4.0));
          const v = Number(it.preco || 0) * Number(it.qtd || 1);
          const imp = v * (alq / 100);

          totImposto += imp;
          if (isService) {
            totServicos += v;
            impostoServicos += imp;
          } else {
            totProdutos += v;
            impostoProdutos += imp;
          }
        });
      }
    });

    return {
      totImposto,
      totProdutos,
      totServicos,
      impostoProdutos,
      impostoServicos
    };
  }, [comandasPagas, tributacaoSettings]);

  const totaisCaixa = useMemo(() => {
    let totDinheiro = Number(editableValorInicialCaixa || 0);
    let totMaquininha = 0;
    comandasPagas.forEach((c) => {
      const isDivPg = c.formaPagamento === "Dividido";
      if (isDivPg && c.divisaoPagamento) {
        c.divisaoPagamento.forEach((dp: any) => {
          const dV = Number(dp.valor || 0);
          if (dp.forma === "Dinheiro") totDinheiro += dV;
          else totMaquininha += dV;
        });
      } else {
        if (c.formaPagamento === "Dinheiro") {
          totDinheiro += Number(c.totalPago || 0);
        } else if (c.formaPagamento !== "Cortesia" && c.formaPagamento) {
          totMaquininha += Number(c.totalPago || 0);
        }
      }
    });
    return { totDinheiro, totMaquininha };
  }, [comandasPagas, editableValorInicialCaixa]);

  const diffDinheiro = Number(valorEspecieModal || 0) - totaisCaixa.totDinheiro;
  const diffMaq = Number(valorMaquininhaModal || 0) - totaisCaixa.totMaquininha;

  const hasDivergence =
    Math.abs(diffDinheiro) > 0.01 || Math.abs(diffMaq) > 0.01;

  const trocoEditado = editableValorInicialCaixa !== Number(valorInicialCaixa || 0);
  const needsJustification = hasDivergence || trocoEditado;

  useEffect(() => {
    if (hasDivergence && valorEspecieModal && !justificativaDivergencia) {
       setJustificativaDivergencia("");
    }
  }, [valorEspecieModal, valorMaquininhaModal, hasDivergence]);

  const comandasRealmenteAbertas = useMemo(() => {
    return comandasAbertas.filter(c => c.status === "aberta");
  }, [comandasAbertas]);

  const armariosRealmenteOcupados = useMemo(() => {
    return armariosOcupados.filter(a => a.status === "ocupado");
  }, [armariosOcupados]);

  const getCaixaEventDateISO = () => {
    if (eventoCaixa?.date) {
      const d = String(eventoCaixa.date).trim();
      if (d.includes('/')) {
        const parts = d.split('/');
        if (parts.length === 3) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
      return d.split('T')[0];
    }
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };

  const isFutureLockerReservation = (evDateStr?: string | null) => {
    if (!evDateStr) return false;
    const shiftDate = getCaixaEventDateISO();
    let clean = String(evDateStr).split('T')[0].trim();
    if (clean.includes('/')) {
      const parts = clean.split('/');
      if (parts.length === 3) clean = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
    return clean > shiftDate;
  };

  const armariosReservadosNoShow = useMemo(() => {
    return armariosOcupados.filter(a => a.status === "reservado" && !isFutureLockerReservation(a.eventDate));
  }, [armariosOcupados, eventoCaixa]);

  const handleGerarRelatorio = async () => {
    if (isPrazoExpirado) {
      alert("⚠️ O prazo para fechamento de caixa deste evento expirou (até 6h após o término do evento do dia). Não é permitido o fechamento em dia posterior. Este caixa deve ser encerrado automaticamente pelo SISTEMA.");
      return;
    }

    let finalJustificativa = justificativaDivergencia;
    if (trocoEditado) {
       const trocoMsg = `Dinheiro Abertura alterado de R$ ${Number(valorInicialCaixa||0).toFixed(2)} para R$ ${editableValorInicialCaixa.toFixed(2)}.`;
       if (!finalJustificativa.includes(trocoMsg)) {
          finalJustificativa = trocoMsg + (finalJustificativa.trim() ? " | " + finalJustificativa.trim() : "");
       }
    }

    if (hasDivergence && !justificativaDivergencia.trim()) {
      alert(
        "Por favor, informe uma justificativa para a divergência de caixa.",
      );
      return;
    }

    if (!window.confirm("⚠️ CONFIRMAÇÃO DE ENCERRAMENTO:\n\nDeseja realmente ENCERRAR O CAIXA GLOBALMENTE no sistema?\n\nIsso fechará o caixa para todos os computadores e operadores em tempo real.")) {
      return;
    }

    try {
      const dataFechamentoIso = new Date().toISOString();

      // 1. Fechar todas as comandas pendentes restantes (abertas e reservas) definindo como Crédito
      const snapComandasAbertas = await getDocs(query(collection(db, "comandas"), where("status", "in", ["aberta", "reservado", "reserva"])));
      let creditoAutoManual = 0;
      let countAutoFechadasManual = 0;
      for (const cDoc of snapComandasAbertas.docs) {
        try {
          const cData = cDoc.data() as any;
          const isVitalicioDoc = !!(cData?.isVipVitalicio || isVipVitalicio(cData) || cData?.ingresso?.subTipo === 'VIP VITALÍCIO');
          const vEntrada = isVitalicioDoc ? 0 : Number(cData?.ingresso?.tipo === 'site' ? 0 : cData?.ingresso?.valor || 0) || 0;
          const cSubtotal = Number(cData?.itens?.reduce((acc: number, it: any) => acc + (Number(it.preco || 0) * Number(it.qtd || 1)), 0)) || 0;
          const descSafe = Number(cData?.desconto || 0);
          const creditoVoucher = Number(cData?.creditoVoucher || 0);
          const totalLiquido = Math.max(0, cSubtotal + vEntrada - descSafe - creditoVoucher);

          await updateDoc(cDoc.ref, {
            status: "paga",
            formaPagamento: "Crédito",
            desconto: descSafe,
            totalPago: totalLiquido,
            horaSaida: dataFechamentoIso,
            observacaoFechamento: "Fechada automaticamente no encerramento do caixa como Crédito"
          });
          creditoAutoManual += totalLiquido;
          countAutoFechadasManual++;
        } catch (errCmd) {
          console.error(`[FECHAMENTO PDV] Erro ao fechar comanda ${cDoc.id}:`, errCmd);
        }
      }

      // 1.5 Baixa compulsória em todos os ingressos VIP de 31/10 (Top 30 Melhores Clientes) mesmo em no-show
      try {
        const snapVipHalloween = await getDocs(query(
          collection(db, "compras"),
          where("eventDate", "==", "2026-10-31")
        ));
        for (const docComp of snapVipHalloween.docs) {
          const compData = docComp.data();
          const isTop30VipDoc = (compData.codigo || compData.codigoIngresso || '').startsWith('VIPENTRADA-') || 
                                (compData.eventoNome || '').includes('Entrada VIP Cortesia') || 
                                compData.isTop30Vip || 
                                compData.subTipoVip === 'melhor_cliente';
          if (isTop30VipDoc && !compData.usado) {
            await updateDoc(docComp.ref, {
              usado: true,
              status: 'usado',
              dataUso: dataFechamentoIso,
              motivoBaixa: "Baixa no encerramento do evento Halloween 31/10 (no-show VIP)",
              armarioAlocado: null
            });
            console.log(`[FECHAMENTO] Baixa compulsória efetuada no VIP 31/10 de ${compData.clienteNome} (${compData.codigoIngresso || docComp.id})`);
          }
        }
      } catch (errVipBaixa) {
        console.error("Erro ao dar baixa em ingressos VIP 31/10 no fechamento:", errVipBaixa);
      }

      // 2. Liberar armários do turno (NUNCA liberar armários com reservas de eventos futuros)
      // REGRA: Armários extras além de 100 (> 100) são excluídos definitivamente no fechamento do caixa!
      const snapTodosArmarios = await getDocs(collection(db, "pdv_armarios"));
      for (const aDoc of snapTodosArmarios.docs) {
        try {
          const aData = aDoc.data();
          const numInt = parseInt(aData.numero || aDoc.id);

          // Se for armário extra adicionado além do limite de 100 (> 100), excluir definitivamente
          if (!isNaN(numInt) && numInt > 100) {
            console.log(`[FECHAMENTO PDV] Excluindo armário extra #${numInt} além de 100.`);
            await deleteDoc(aDoc.ref);
            continue;
          }

          if (aData.status !== "livre") {
            if (aData.status === "reservado" && isFutureLockerReservation(aData.eventDate)) {
              console.log(`[FECHAMENTO PDV] Preservando armário #${aData.numero} reservado para evento futuro (${aData.eventDate}).`);
              continue;
            }
            await updateDoc(aDoc.ref, {
              status: "livre",
              clienteNome: "",
              clienteEmail: "",
              clienteWhatsapp: "",
              clienteCpf: "",
              codigoSite: "",
              comandaAtualId: "",
              horaEntrada: null,
              eventDate: null,
              eventoNome: null,
              reservadoEm: null,
              tipoIngresso: null,
              subTipoIngresso: null,
              isNovoCliente: false,
              temEstrelaVisitas: false,
              visitas90Dias: 0,
              totalVisitas: 0,
              isAniversariante: false,
              isVipCortesia: false,
              isVipVitalicio: false,
              isAntecipado: false,
              isPromo: false,
            });
          }
        } catch (errArm) {
          console.error(`[FECHAMENTO PDV] Erro ao liberar armário ${aDoc.id}:`, errArm);
        }
      }

      const totDinheiroFinal = totaisCaixa.totDinheiro;
      const totMaquininhaFinal = totaisCaixa.totMaquininha + creditoAutoManual;
      const faturamentoBalcao = totDinheiroFinal + totMaquininhaFinal;
      const totalFatFinal = faturamentoBalcao + (antecipadosTurno.total || 0);

      // Verificação e cálculo de Locação do Espaço
      const isLoc = !!(eventoCaixa?.isLocacao || eventoCaixa?.locacaoData);
      let locacaoDetalhes = null;
      if (isLoc && eventoCaixa?.locacaoData) {
        const lData = eventoCaixa.locacaoData;
        const duracaoHoras = Number(lData.duracaoHoras || 2);
        const taxaHoraExtra = Number(lData.taxaHoraExtra || 50);
        const qtdPart = Number(lData.participantes?.length || 1);
        
        let horasExtrasCalculadas = 0;
        let valorHorasExtras = 0;

        if (horaAbertura) {
          const dtInicio = new Date(horaAbertura);
          const dtTermino = new Date(dtInicio.getTime() + duracaoHoras * 3600 * 1000);
          const dtFechamento = new Date(dataFechamentoIso);
          const diffMs = dtFechamento.getTime() - dtTermino.getTime();
          if (diffMs > 30 * 60 * 1000) {
            const minutosExcedentes = Math.floor(diffMs / 60000);
            horasExtrasCalculadas = Math.ceil(minutosExcedentes / 60);
            valorHorasExtras = horasExtrasCalculadas * taxaHoraExtra * qtdPart;
          }
        }

        const consumoBarTotal = comandasPagas.reduce((acc, c) => {
          const cSubtotal = Number(c.itens?.reduce((sAcc, it) => sAcc + (Number(it.preco || 0) * Number(it.qtd || 1)), 0)) || 0;
          return acc + cSubtotal;
        }, 0);

        const contratanteNomeCompleto = (
          `${lData.contratanteNome || ''} ${lData.contratanteSobrenome || ''}`.trim() ||
          lData.contratante?.nome ||
          lData.contratantePrincipal ||
          lData.nome ||
          eventoCaixa?.contratanteNome ||
          'Contratante'
        );
        const contratanteWhats = lData.contratanteWhatsapp || lData.contratante?.whatsapp || '';
        const contratanteEmail = lData.contratanteEmail || lData.contratante?.email || '';
        const contratanteCpf = lData.contratanteCpf || lData.contratante?.cpf || '';
        const metodoSinalStr = lData.metodoPagamentoSinal || lData.metodoSinal || 'Pix';

        locacaoDetalhes = {
          contratante: {
            nome: contratanteNomeCompleto,
            whatsapp: contratanteWhats,
            email: contratanteEmail,
            cpf: contratanteCpf
          },
          tipoNome: lData.nome || lData.tipoNome || eventoCaixa?.title || eventoCaixa?.titulo || 'Locação',
          valorTotal: Number(lData.valorTotal || 0),
          sinalPago: Number(lData.sinalPago || 0),
          metodoSinal: metodoSinalStr,
          saldoRestante: Number(lData.saldoRestante || 0),
          taxaHoraExtra,
          horasExtrasCalculadas,
          valorHorasExtras,
          participantesCount: qtdPart,
          consumoBarTotal
        };
      }

      const dataAberturaIso = horaAbertura
        ? (horaAbertura instanceof Date
            ? horaAbertura.toISOString()
            : (horaAbertura.toDate ? horaAbertura.toDate().toISOString() : new Date(horaAbertura).toISOString()))
        : new Date().toISOString();

      const relatorioObj = {
        isLocacao: isLoc,
        locacaoDetalhes,

        dataAbertura: dataAberturaIso,
        dataFechamento: dataFechamentoIso,
        funcionarioAbertura: funcionarioCaixa || "Operador",
        funcionarioFechamento: funcionarioCaixa || "Operador",
        evento: eventoCaixa?.title || eventoCaixa?.titulo || "Sem Evento",
        valorInicialCaixa: editableValorInicialCaixa,
        faturamentoTotal: totalFatFinal,
        faturamentoLiquido: totalFatFinal,
        faturamentoBalcao: faturamentoBalcao,
        totalAntecipado: antecipadosTurno.total || 0,
        qtdIngressosAntecipados: antecipadosTurno.count || 0,
        totalDinheiroSistema: totDinheiroFinal,
        totalMaquininhaSistema: totMaquininhaFinal,
        tributosEstimados: tributosTurnoEstimados.totImposto,
        receitaProdutos: tributosTurnoEstimados.totProdutos,
        tributosProdutos: tributosTurnoEstimados.impostoProdutos,
        receitaServicos: tributosTurnoEstimados.totServicos,
        tributosServicos: tributosTurnoEstimados.impostoServicos,
        valorInformadoDinheiro: Number(valorEspecieModal),
        valorInformadoMaquininha: Number(valorMaquininhaModal),
        diffDinheiro,
        diffMaquininha: diffMaq,
        justificativaDivergencia: finalJustificativa || "",
        createdAt: dataFechamentoIso,
      };

      const horaAberturaIso = dataAberturaIso || dataFechamentoIso;
      const deterministicCaixaId = `cx_${horaAberturaIso.replace(/[^0-9]/g, '').slice(0, 14)}`;
      const cleanRelatorio = sanitizeForFirestore({
        ...relatorioObj,
        id: deterministicCaixaId
      });
      await setDoc(doc(db, "caixas_fechados", deterministicCaixaId), cleanRelatorio);

      // Radar da Home mantido com dados fixos oficiais proporcionais fornecidos pelo cliente

      // Finalizar reservas de HOJE ou anteriores não utilizadas (no-show) no fechamento de caixa
      // NUNCA adiar para o dia seguinte e NUNCA tocar em eventos futuros
      const reservados = armariosOcupados.filter((a: any) => a.status === "reservado" && !isFutureLockerReservation(a.eventDate));
      for (const arm of reservados) {
        if (arm.codigoSite) {
          try {
            let compraRef = doc(db, "compras", arm.codigoSite);
            let compraSnap = await getDoc(compraRef);
            
            let docToUpdate = null;
            if (compraSnap.exists()) {
              docToUpdate = compraRef;
            } else {
              const qCode = query(
                collection(db, "compras"),
                where("codigoIngresso", "==", arm.codigoSite)
              );
              const qSnap = await getDocs(qCode);
              if (!qSnap.empty) {
                docToUpdate = qSnap.docs[0].ref;
              }
            }
            
            if (docToUpdate) {
              const dataCompra = (await getDoc(docToUpdate)).data() as any;
              await updateDoc(docToUpdate, {
                expirado: false,
                usado: true,
                status: 'usado',
                validadoNoPDV: true,
                dataUso: dataFechamentoIso,
                dataUtilizacao: dataFechamentoIso,
                motivoBaixa: "Baixa no fechamento do caixa (no-show)",
                armarioAlocado: null
              });

              if (dataCompra?.orderId) {
                try {
                  await updateDoc(doc(db, "orders", dataCompra.orderId), {
                    usado: true,
                    status: 'usado',
                    dataUso: dataFechamentoIso
                  });
                } catch (errOrd) {}
              }
              console.log(`Reserva ${arm.codigoSite} finalizada com sucesso no fechamento do caixa.`);
            }
          } catch (errFinalizar) {
            console.error("Erro ao finalizar compra na reserva:", arm.codigoSite, errFinalizar);
          }
        }
        
        try {
          await updateDoc(doc(db, "pdv_armarios", arm.id), {
            status: "livre",
            clienteNome: "",
            clienteEmail: "",
            clienteWhatsapp: "",
            codigoSite: "",
            comandaAtualId: "",
            eventDate: null,
            reservadoEm: null
          });
        } catch (errArmario) {
          console.error("Erro ao liberar armário no fechamento:", arm.id, errArmario);
        }
      }

      // LOG DE AUDITORIA DE FECHAMENTO DE CAIXA
      try {
        const { addDoc, collection } = await import("firebase/firestore");
        await addDoc(collection(db, "pdv_logs"), {
          tipoAcao: "fechamento_caixa",
          usuario: funcionarioCaixa || sessionStorage.getItem("adminUsername") || "Operador PDV",
          status: "concluido",
          timestamp: dataFechamentoIso,
          detalhes: cleanRelatorio
        });
      } catch (errLog) {
        console.error("Erro ao registrar log de fechamento de caixa:", errLog);
      }



      // REGISTER IN DB THAT CAIXA IS CLOSED GLOBALLY
      await setDoc(
        doc(db, "admin_config", "pdv_caixa_atual"),
        {
          aberto: false,
          dataFechamento: dataFechamentoIso,
        },
        { merge: true },
      );

      // Enviar relatório completo de fechamento formatado em HTML diretamente para o e-mail oficial do clube
      try {
        const htmlBody = await generateFechamentoHTML(relatorioObj, true);
        await fetch('/api/pdv/enviar-fechamento-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            relatorio: relatorioObj,
            htmlBody,
            subject: `[Upgrade Club] Relatório de Fechamento de Caixa - ${new Date().toLocaleDateString('pt-BR')} - ${relatorioObj.evento}`
          })
        });
        console.log("[FECHAMENTO] E-mail com relatório HTML completo de fechamento enviado com sucesso para o clube.");
      } catch (errEmail) {
        console.error("Erro ao enviar e-mail de fechamento de caixa:", errEmail);
      }

      // Disparar automações de e-mail do Fechamento de Caixa (pdv_fatura e pdv_estoque)
      fetch('/api/admin/automations/trigger-flow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flowId: 'pdv_fatura',
          recipient: 'contato@upgradeclub.com.br',
          data: {
            data: new Date().toLocaleDateString('pt-BR'),
            total: totaisCaixa.totDinheiro + totaisCaixa.totMaquininha
          },
          idempotencyKey: `pdv_fatura_${dataFechamentoIso.split('T')[0]}`
        })
      }).catch(e => console.error("Erro ao disparar fluxo pdv_fatura:", e));

      fetch('/api/admin/automations/trigger-flow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flowId: 'pdv_estoque',
          recipient: 'contato@upgradeclub.com.br',
          data: {
            data: new Date().toLocaleDateString('pt-BR')
          },
          idempotencyKey: `pdv_estoque_${dataFechamentoIso.split('T')[0]}`
        })
      }).catch(e => console.error("Erro ao disparar fluxo pdv_estoque:", e));

      alert("Relatório de caixa gerado e enviado para o e-mail do clube com sucesso! O PDF será gerado agora.");
      setShowFechamentoCaixaModal(false);
      onFecharCaixa?.();

      // Gera o PDF logo após fechar
      generateFechamentoPDF(relatorioObj, true);

      setActiveTab("dashboard");
    } catch (e: any) {
      alert("Erro ao salvar relatório: " + e.message);
    }
  };

  useEffect(() => {
    if (!caixaAberto || !horaAbertura) return;
    const t = setInterval(() => {
      const now = new Date();
      const diffMs = now.getTime() - horaAbertura.getTime();
      const h = Math.floor(diffMs / 3600000);
      const m = Math.floor((diffMs % 3600000) / 60000);
      setTempoDecorrido(`${h}h ${m}m`);

      if (eventoCaixa?.closingTime) {
        const [clH, clM] = eventoCaixa.closingTime.split(":").map(Number);
        const closeDate = new Date(now);
        closeDate.setHours(clH, clM, 0, 0);
        if (clH < 12 && now.getHours() >= 12) {
          closeDate.setDate(closeDate.getDate() + 1);
        }
        const remMs = closeDate.getTime() - now.getTime();
        if (remMs < 0) {
          setTempoFaltante("Passou do horário do evento");
          setAlertaEvento("passou");
        } else {
          const rh = Math.floor(remMs / 3600000);
          if (rh === 0) setAlertaEvento("1hora");
          else setAlertaEvento("");
          const rm = Math.floor((remMs % 3600000) / 60000);
          setTempoFaltante(`Faltam ${rh}h ${rm}m`);
        }
      }
    }, 60000);
    return () => clearInterval(t);
  }, [caixaAberto, horaAbertura, eventoCaixa]);


  const loadComandasShift = async (isBackground = false) => {
    if (!isBackground && comandasAbertas.length === 0 && comandasPagas.length === 0) {
      setLoading(true);
    }
    try {
      const q1 = query(
        collection(db, "comandas"),
        where("status", "==", "aberta"),
      );
      const q2 = query(
        collection(db, "comandas"),
        where("status", "==", "reservado"),
      );
      const q3 = query(collection(db, "comandas"), where("status", "==", "paga"));

      const qArmarios = query(
        collection(db, "pdv_armarios"),
        where("status", "in", ["ocupado", "reservado"]),
      );

      const [s1, s2, s3, sArmarios] = await Promise.all([
        getDocs(q1),
        getDocs(q2),
        getDocs(q3),
        getDocs(qArmarios),
      ]);

      const abertas = [...s1.docs, ...s2.docs].map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setComandasAbertas(abertas);

      const pagas = s3.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((c: any) => {
          if (!horaAbertura) return true;
          if (!c.horaSaida) return false;
          const hSaida = new Date(c.horaSaida);
          return hSaida >= horaAbertura;
        });
      setComandasPagas(pagas);

      const occupied = sArmarios.docs.map((d) => ({ id: d.id, ...d.data() }));
      setArmariosOcupados(occupied);
    } catch (error) {
      console.error("Error loading comandas:", error);
    } finally {
      setLoading(false);
    }
  };

  // Real-time listener para comandas e armários do turno sem piscar a tela
  useEffect(() => {
    if (!caixaAberto) return;
    
    const qOpen = query(collection(db, "comandas"), where("status", "in", ["aberta", "reservado"]));
    const unsubOpen = onSnapshot(qOpen, (snap) => {
      const abertas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setComandasAbertas(abertas);
    }, (err) => console.error("Erro listener comandas abertas fechamento:", err));

    const qArm = query(collection(db, "pdv_armarios"), where("status", "in", ["ocupado", "reservado"]));
    const unsubArm = onSnapshot(qArm, (snap) => {
      const occupied = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setArmariosOcupados(occupied);
    }, (err) => console.error("Erro listener armarios fechamento:", err));

    return () => {
      unsubOpen();
      unsubArm();
    };
  }, [caixaAberto]);

  const [desconto, setDesconto] = useState<number>(0);
  const [inputDesconto, setInputDesconto] = useState<string>("");
  const [formaPgto, setFormaPgto] = useState<string>("");
  const [isDividido, setIsDividido] = useState<boolean>(false);
  const [splitForma1, setSplitForma1] = useState<string>("Dinheiro");
  const [splitValor1, setSplitValor1] = useState<number>(0);
  const [splitForma2, setSplitForma2] = useState<string>("Pix");
  const [splitValor2, setSplitValor2] = useState<number>(0);
  const [finished, setFinished] = useState(false);
  const [pagamentosAceitos, setPagamentosAceitos] = useState<string[]>([
    "Dinheiro",
    "Pix",
    "Débito",
    "Crédito",
  ]);

  type CheckoutStep =
    | "initial"
    | "tipo_pagamento"
    | "parcial_valor"
    | "parcial_forma1"
    | "parcial_restante"
    | "payment_method"
    | "discount"
    | "ready";

  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>("initial");
  const [tipoPagamento, setTipoPagamento] = useState<"total" | "parcial">("total");
  const [valorParcialInput, setValorParcialInput] = useState<string>("");
  const [askDiscount, setAskDiscount] = useState<boolean | null>(false);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

  const [clientPoints, setClientPoints] = useState<number>(0);
  const [pointsLoading, setPointsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (comanda) {
      const fetchPoints = async () => {
        setPointsLoading(true);
        try {
          const { calculateAndSyncPoints } = await import("../../../utils/crm");
          const pts = await calculateAndSyncPoints(
            comanda.clienteEmail || "",
            comanda.clienteWhatsapp || "",
            comanda.clienteNome || "",
          );
          setClientPoints(pts);
        } catch (e) {
          console.error("Erro ao buscar pontos do cliente:", e);
        } finally {
          setPointsLoading(false);
        }
      };
      fetchPoints();
    } else {
      setClientPoints(0);
    }
  }, [
    comanda?.id,
    comanda?.clienteNome,
    comanda?.clienteWhatsapp,
    comanda?.clienteEmail,
  ]);

  useEffect(() => {
    if (activeComandaId) {
      localStorage.setItem(
        "checkoutStateMirror",
        JSON.stringify({
          desconto,
          metodoPagamento: formaPgto,
          isDividido,
          splitForma1,
          splitValor1,
          splitForma2,
          splitValor2,
          pago: finished,
          checkedItems,
          checkoutStep,
        }),
      );
    } else {
      localStorage.removeItem("checkoutStateMirror");
    }
  }, [
    desconto,
    formaPgto,
    isDividido,
    splitForma1,
    splitValor1,
    splitForma2,
    splitValor2,
    finished,
    activeComandaId,
    checkedItems,
    checkoutStep,
  ]);

  useEffect(() => {
    const loadConfig = async () => {
      const docRef = await getDoc(doc(db, "system_settings", "pdv"));
      if (docRef.exists()) {
        const d = docRef.data();
        if (d.tributacao) {
          setTributacaoSettings(d.tributacao);
        }
        if (d.pagamentos) {
          setPagamentosAceitos(
            d.pagamentos.map((p: any) => (typeof p === "string" ? p : p?.categoria || "")),
          );
        }
        if (d.sistema?.tempoLimiteFechamentoHoras !== undefined && !isNaN(Number(d.sistema.tempoLimiteFechamentoHoras))) {
          setTempoLimiteHoras(Number(d.sistema.tempoLimiteFechamentoHoras));
        }
        if (d.sistema?.horariosFechamentoSemana) {
          setHorariosFechamentoSemana(d.sistema.horariosFechamentoSemana);
        }
        if (d.sistema?.horarioFechamentoPadrao) {
          setHorarioFechamentoPadrao(d.sistema.horarioFechamentoPadrao);
        }
      }
    };
    loadConfig();

    if (activeComandaId) {
      loadComanda(activeComandaId);
      setCheckoutStep("initial");
      setTipoPagamento("total");
      setValorParcialInput("");
      setFormaPgto("");
      setIsDividido(false);
      setSplitForma1("Dinheiro");
      setSplitValor1(0);
      setSplitForma2("Pix");
      setSplitValor2(0);
      setAskDiscount(false);
      setDesconto(0);
      setInputDesconto("");
      setCheckedItems({});
    } else {
      loadComandasShift(true);
    }
  }, [activeComandaId, caixaAberto, horaAbertura ? horaAbertura.getTime() : null]);

  useEffect(() => {
    if (desconto > 0) {
      setInputDesconto(desconto.toFixed(2).replace(".", ","));
    } else {
      setInputDesconto("");
    }
  }, [desconto]);

  const loadComanda = async (id: string) => {
    if (!comanda) setLoading(true);
    const docRef = await getDoc(doc(db, "comandas", id));
    if (docRef.exists()) {
      const data: any = { id: docRef.id, ...docRef.data() };
      setComanda(data);
      if (data.clienteWhatsapp) {
        setWhatsappMsg(formatPhone(data.clienteWhatsapp));
      }

      const initialChecks: Record<number, boolean> = {};
      (data.itens || []).forEach(
        (_: any, i: number) => (initialChecks[i] = false),
      );
      setCheckedItems(initialChecks);
    }
    setLoading(false);
  };

  const [whatsappMsg, setWhatsappMsg] = useState("");

  const sendWhatsapp = () => {
    if (!whatsappMsg) {
      alert("Por favor, informe ou verifique o número do WhatsApp.");
      return;
    }
    const val = validatePhone(whatsappMsg);
    if (!val.isValid) {
      alert(val.error || "Número de WhatsApp inválido.");
      return;
    }
    let cleanNumber = whatsappMsg.replace(/\D/g, "");
    if (!whatsappMsg.trim().startsWith("+") && cleanNumber.length <= 11) {
      cleanNumber = `55${cleanNumber}`;
    }
    const url = `https://wa.me/${cleanNumber}?text=Olá!%20Obrigado%20por%20sua%20visita.%20Aqui%20está%20o%20comprovante%20da%20sua%20comanda%20finalizada.`;
    window.open(url, "_blank");
  };

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleRemoveItem = async (idx: number) => {
    if (!comanda) return;
    const novas = [...comanda.itens];
    const removedItem = novas.splice(idx, 1)[0];
    const updated = { ...comanda, itens: novas };
    setComanda(updated);

    const newChecks = { ...checkedItems };
    delete newChecks[idx];
    for (let i = idx; i < novas.length; i++) {
      newChecks[i] = checkedItems[i + 1] || false;
    }
    delete newChecks[novas.length];
    setCheckedItems(newChecks);

    await updateDoc(doc(db, "comandas", comanda.id), { itens: novas });

    // ESTORNO DE ESTOQUE: Se o item for removido antes de fechar a comanda, devolver a quantidade ao estoque
    if (removedItem) {
      try {
        if (removedItem.isCombo && Array.isArray(removedItem.comboItems)) {
          for (const ci of removedItem.comboItems) {
            const qtyToReturn = (Number(ci.qtdTotal) || Number(ci.quantidade) || 1) * (Number(removedItem.qtd) || 1);
            if (ci.produtoId) {
              const pRef = doc(db, "pdv_produtos", ci.produtoId);
              const pSnap = await getDoc(pRef);
              if (pSnap.exists()) {
                const curEst = Number(pSnap.data().estoqueAtual || 0);
                await updateDoc(pRef, { estoqueAtual: curEst + qtyToReturn });
              }
            }
          }
        } else if (removedItem.produtoId) {
          const pRef = doc(db, "pdv_produtos", removedItem.produtoId);
          const pSnap = await getDoc(pRef);
          if (pSnap.exists()) {
            const curEst = Number(pSnap.data().estoqueAtual || 0);
            await updateDoc(pRef, { estoqueAtual: curEst + (Number(removedItem.qtd) || 1) });
          }
        }
      } catch (errStock) {
        console.error("Erro ao estornar estoque no fechamento:", errStock);
      }
    }
  };

  const handleFinalizar = async () => {
    if (!comanda) return;
    if (!formaPgto) {
      alert("Selecione a forma de pagamento.");
      return;
    }

    setLoading(true);
    try {
      const isVitalicioCmd = !!(comanda?.isVipVitalicio || isVipVitalicio(comanda) || comanda?.ingresso?.subTipo === 'VIP VITALÍCIO');
      const vEntrada = isVitalicioCmd ? 0 :
        Number(
          comanda?.ingresso?.tipo === "site"
            ? 0
            : comanda?.ingresso?.valor || 0,
        ) || 0;
      const cSubtotal =
        Number(
          comanda?.itens?.reduce((acc: number, item: any, idx: number) => {
            if (!checkedItems[idx]) return acc;
            return acc + Number(item.preco || 0) * Number(item.qtd || 1);
          }, 0),
        ) || 0;

      const descSafe = Number(desconto) || 0;
      const creditoVoucher = Number(comanda?.creditoVoucher || 0);
      const finalLiquido = Math.max(
        0,
        cSubtotal + vEntrada - descSafe - creditoVoucher,
      );

      // Se houver itens desmarcados na finalização (não consumidos/pagos), devolver ao estoque
      if (Array.isArray(comanda.itens)) {
        for (let idx = 0; idx < comanda.itens.length; idx++) {
          if (!checkedItems[idx]) {
            const uncheckedItem = comanda.itens[idx];
            try {
              if (uncheckedItem.isCombo && Array.isArray(uncheckedItem.comboItems)) {
                for (const ci of uncheckedItem.comboItems) {
                  const qtyToReturn = (Number(ci.qtdTotal) || Number(ci.quantidade) || 1) * (Number(uncheckedItem.qtd) || 1);
                  if (ci.produtoId) {
                    const pRef = doc(db, "pdv_produtos", ci.produtoId);
                    const pSnap = await getDoc(pRef);
                    if (pSnap.exists()) {
                      const curEst = Number(pSnap.data().estoqueAtual || 0);
                      await updateDoc(pRef, { estoqueAtual: curEst + qtyToReturn });
                    }
                  }
                }
              } else if (uncheckedItem.produtoId) {
                const pRef = doc(db, "pdv_produtos", uncheckedItem.produtoId);
                const pSnap = await getDoc(pRef);
                if (pSnap.exists()) {
                  const curEst = Number(pSnap.data().estoqueAtual || 0);
                  await updateDoc(pRef, { estoqueAtual: curEst + (Number(uncheckedItem.qtd) || 1) });
                }
              }
            } catch (eUnchecked) {
              console.error("Erro ao estornar estoque de item desmarcado:", eUnchecked);
            }
          }
        }
      }

      const isDiv = formaPgto === "Dividido" || isDividido;
      const divisaoPayload = isDiv ? [
        { forma: splitForma1, valor: Number(splitValor1) },
        { forma: splitForma2, valor: Number(splitValor2) }
      ] : null;

      const agoraIso = new Date().toISOString();

      if (isBateVoltaActive) {
        // === MODO BATE E VOLTA ===
        // 1. Gera registro histórico da comanda paga no Firestore para computar no Caixa, Faturamento, DRE e Extratos
        const historicPayload = {
          ...sanitizeForFirestore(comanda),
          idOriginalComanda: comanda.id,
          status: "paga",
          tipoFechamento: "bate_volta",
          isBateVolta: true,
          formaPagamento: isDiv ? "Dividido" : formaPgto,
          ...(divisaoPayload ? { divisaoPagamento: divisaoPayload } : {}),
          desconto: descSafe,
          totalPago: finalLiquido,
          itens: (comanda.itens || []).filter((_: any, idx: number) => checkedItems[idx] !== false),
          valorEntrada: vEntrada,
          horaSaida: agoraIso,
          dataPagamento: agoraIso,
          observacaoFechamento: `Acerto Bate e Volta - Armário ${comanda.armarioNumero || comanda.armarioId || ''}`,
          createdAt: comanda.createdAt || agoraIso
        };
        delete (historicPayload as any).id;
        const comandaPagaDoc = await addDoc(collection(db, "comandas"), historicPayload);

        // 2. Atualiza a comanda ATIVA: permanece aberta, zerada de itens e valor de entrada, mantida para o mesmo cliente
        const batchBateVolta = writeBatch(db);
        const comandaRef = doc(db, "comandas", comanda.id);
        batchBateVolta.set(
          comandaRef,
          {
            status: "aberta",
            isBateVolta: true,
            bateVoltaReservada: true,
            isBateVoltaMode: false,
            itens: [], // Zerado!
            desconto: 0,
            creditoVoucher: 0,
            totalPago: 0,
            subtotal: 0,
            totalGeral: 0,
            ingresso: {
              ...(comanda.ingresso || {}),
              valor: 0 // Zerado! Entrada já foi paga no bate-volta
            },
            valorEntrada: 0,
            ultimaBaixaBateVolta: agoraIso,
            clienteWhatsapp: whatsappMsg || comanda.clienteWhatsapp,
            historicoBateVolta: arrayUnion({
              data: agoraIso,
              valorPago: finalLiquido,
              formaPagamento: isDiv ? "Dividido" : formaPgto,
              comandaPagaId: comandaPagaDoc.id,
              itensBaixados: comanda.itens?.length || 0
            })
          },
          { merge: true }
        );

        // 3. Atualiza o Armário: NÃO LIBERA! Mantém ocupado/reservado para o cliente
        if (comanda.armarioId || comanda.armarioNumero) {
          const targetArmarioStr = String(
            comanda.armarioNumero || comanda.armarioId,
          ).padStart(3, "0");
          const armRef = doc(db, "pdv_armarios", targetArmarioStr);
          batchBateVolta.set(
            armRef,
            {
              status: "ocupado",
              isBateVolta: true,
              bateVoltaReservada: true,
              comandaAtualId: comanda.id,
              clienteNome: comanda.clienteNome || "",
              ultimaBaixaBateVolta: agoraIso
            },
            { merge: true }
          );
        }

        // 4. Se whatsappMsg alterado ou CRM acumulado
        if (comanda.clienteId && comanda.clienteId.length > 5) {
          try {
            const { increment } = await import("firebase/firestore");
            const updates: any = {};
            if (cSubtotal > 0) updates.valorTotalConsumo = increment(cSubtotal);
            if (whatsappMsg && whatsappMsg !== comanda.clienteWhatsapp)
              updates.whatsapp = whatsappMsg;
            if (Object.keys(updates).length > 0) {
              const crmRef = doc(db, "crm_contatos", comanda.clienteId);
              batchBateVolta.set(crmRef, updates, { merge: true });
            }
          } catch (eOnCRM) {
            console.error("Erro ao atualizar CRM no Bate e Volta:", eOnCRM);
          }
        }

        await batchBateVolta.commit();

        if (setIsBateVoltaMode) setIsBateVoltaMode(false);
        setFinished(true);
      } else {
        // === FLUXO NORMAL (FECHAMENTO DEFINITIVO) ===
        const batch = writeBatch(db);

        const comandaRef = doc(db, "comandas", comanda.id);
        batch.set(
          comandaRef,
          {
            status: "paga",
            formaPagamento: isDiv ? "Dividido" : formaPgto,
            ...(divisaoPayload ? { divisaoPagamento: divisaoPayload } : {}),
            desconto: descSafe,
            totalPago: finalLiquido,
            horaSaida: agoraIso,
            clienteWhatsapp: whatsappMsg || comanda.clienteWhatsapp,
          },
          { merge: true },
        );

        // Rule: Se whatsappMsg foi alterado e atualizar o consumo
        if (comanda.clienteId && comanda.clienteId.length > 5) {
          try {
            const { increment } = await import("firebase/firestore");
            const updates: any = {};
            if (cSubtotal > 0) updates.valorTotalConsumo = increment(cSubtotal);
            if (whatsappMsg && whatsappMsg !== comanda.clienteWhatsapp)
              updates.whatsapp = whatsappMsg;
            if (Object.keys(updates).length > 0) {
              const crmRef = doc(db, "crm_contatos", comanda.clienteId);
              batch.set(crmRef, updates, { merge: true });
              console.log("Cadastro do cliente atualizado:", updates);
            }
          } catch (eOnCRM) {
            console.error(
              "Erro ao tentar atualizar cadastro do cliente no CRM:",
              eOnCRM,
            );
          }
        }

        if (comanda.armarioId || comanda.armarioNumero) {
          const targetArmarioStr = String(
            comanda.armarioNumero || comanda.armarioId,
          ).padStart(3, "0");
          const armRef = doc(db, "pdv_armarios", targetArmarioStr);
          batch.set(
            armRef,
            {
              status: "livre",
              clienteNome: "",
              clienteWhatsapp: "",
              clienteEmail: "",
              clienteCpf: "",
              comandaAtualId: "",
              horaEntrada: null,
              eventDate: null,
              eventoNome: null,
              tipoIngresso: null,
              subTipoIngresso: null,
              codigoSite: null,
              isNovoCliente: false,
              temEstrelaVisitas: false,
              visitas90Dias: 0,
              totalVisitas: 0,
              isAniversariante: false,
              isVipCortesia: false,
              isVipVitalicio: false,
              isAntecipado: false,
              isPromo: false,
              isBateVolta: false,
              bateVoltaReservada: false,
            },
            { merge: true },
          );
        }

        await batch.commit();
        setFinished(true);
      }

      if (comanda?.clienteEmail) {
        fetch('/api/admin/automations/trigger-flow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            flowId: 'pdv_fechamento',
            recipient: comanda.clienteEmail.toLowerCase(),
            data: {
              nome: comanda.clienteNome || 'Cliente',
              evento: comanda.ingresso?.eventoNome || 'Upgrade Club',
              data: new Date().toLocaleDateString('pt-BR'),
              entrada: comanda.horaEntrada ? new Date(comanda.horaEntrada).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '',
              saida: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
              itens: comanda.itens?.map((i: any) => `${i.qtd || 1}x ${i.nome}`).join(', ') || 'Sem consumo registrado',
              desconto: descSafe,
              total: finalLiquido,
              valorTotal: finalLiquido,
              forma_pagamento: isDiv
                ? (tipoPagamento === "parcial"
                    ? `Parcial: R$ ${splitValor1} (${splitForma1}) + R$ ${splitValor2} (${splitForma2})`
                    : `Dividido: R$ ${splitValor1} (${splitForma1}) + R$ ${splitValor2} (${splitForma2})`)
                : formaPgto,
              comandaId: comanda.id
            },
            idempotencyKey: `pdv_fechamento_${comanda.id}`
          })
        }).catch(e => console.error("Erro ao disparar fluxo pdv_fechamento:", e));
      }

      setFinished(true);
    } catch (err: any) {
      console.error(err);
      alert(
        "Erro ao finalizar comanda: " + (err.message || "Verifique a conexão."),
      );
    } finally {
      setLoading(false);
    }
  };

  if (!activeComandaId) {
    return (
      <div className="flex flex-col gap-6 w-full h-full pb-20 overflow-y-auto">
        {/* Cabeçalho do Caixa Aberto */}
        <div className={`border rounded p-6 shadow-md transition-colors ${isLight ? "bg-white border-2 border-[#d10a0a]/40 text-slate-800 shadow-sm" : "bg-black border-white/10 text-white"}`}>
          <div className={`flex flex-wrap justify-between items-center mb-4 pb-4 border-b gap-4 ${isLight ? "border-slate-200" : "border-white/10"}`}>
            <div>
              <h2 className={`font-oswald md:font-alfa font-bold text-3xl uppercase tracking-wider mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>
                Fechamento de Caixa
              </h2>
              <p className={`font-barlow text-sm ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                Gerencie o acerto das comandas e o fechamento do turno.
              </p>
            </div>
          
            {caixaAberto ? (
              <div className="text-right">
                <span
                  className={`text-sm font-oswald uppercase tracking-widest ${alertaEvento === "passou" ? "text-red-500" : alertaEvento === "1hora" ? "text-indigo-500" : "text-green-500"}`}
                >
                  {tempoFaltante}
                </span>
              </div>
            ) : (
              <span className="bg-red-500/20 text-red-500 border border-red-500/50 px-4 py-2 rounded font-oswald text-sm uppercase tracking-widest">
                Caixa Fechado
              </span>
            )}
          </div>

          {caixaAberto && (
            <div className="flex flex-wrap gap-6 font-barlow text-sm text-gray-300">
              <div className="flex flex-col">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-500">
                  Data de Abertura
                </span>
                <strong className="text-white text-lg">
                  {horaAbertura?.toLocaleString("pt-BR")}
                </strong>
              </div>
              <div className="flex flex-col">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-500">
                  Responsável
                </span>
                <strong className="text-white text-lg uppercase">
                  {funcionarioCaixa}
                </strong>
              </div>
              <div className="flex flex-col">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-500">
                  Tempo Aberto
                </span>
                <strong className="text-white text-lg">{tempoDecorrido}</strong>
              </div>
              <div className="flex flex-col">
                <span className="font-oswald text-xs uppercase tracking-widest text-gray-500">
                  Balcão (Comandas)
                </span>
                <strong className="text-white text-lg font-mono">
                  R$ {(totaisCaixa.totDinheiro + totaisCaixa.totMaquininha).toFixed(2).replace(".", ",")}
                </strong>
              </div>
              <div className="flex flex-col">
                <span className="font-oswald text-xs uppercase tracking-widest text-[#d10a0a]">
                  Ingressos Site (Antecipados)
                </span>
                <strong className="text-[#d10a0a] text-lg font-mono">
                  R$ {(antecipadosTurno.total || 0).toFixed(2).replace(".", ",")} <span className="text-xs text-gray-400 font-sans font-normal">({antecipadosTurno.count || 0})</span>
                </strong>
              </div>
              <div className="flex flex-col">
                <span className="font-oswald text-xs uppercase tracking-widest text-green-500">
                  Faturamento Total
                </span>
                <strong className="text-green-400 text-lg font-mono font-bold">
                  R$ {(totaisCaixa.totDinheiro + totaisCaixa.totMaquininha + (antecipadosTurno.total || 0)).toFixed(2).replace(".", ",")}
                </strong>
              </div>
            </div>
          )}
        </div>

        {caixaAberto ? (
          <>
            {isPrazoExpirado && (
              <div className="bg-gradient-to-r from-red-950 via-red-900 to-black border-2 border-red-600 rounded-lg p-5 text-white shadow-2xl mb-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-red-600/30 border border-red-500 flex items-center justify-center font-bold text-2xl text-red-400 shrink-0">
                    ⚠️
                  </div>
                  <div>
                    <h3 className="font-oswald text-xl uppercase font-bold text-white tracking-wider flex items-center gap-2">
                      PRAZO DE FECHAMENTO EXPIRADO, ENCERRAMENTO PELO SISTEMA
                    </h3>
                    <p className="font-barlow text-sm text-red-200 mt-1">
                      O prazo para fechamento de caixa é de <strong>até {tempoLimiteHoras}h após o horário final do evento do dia</strong>. Não é permitido o fechamento em dia posterior.
                    </p>
                    <div className="mt-3 bg-black/60 border border-red-500/30 rounded p-3 text-xs font-barlow text-gray-300">
                      O encerramento é processado automaticamente pelo <strong>SISTEMA</strong> e registrado com observação regulamentar no histórico oficial.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* CARD DE DETALHAMENTO DA LOCAÇÃO DO ESPAÇO */}
            {(eventoCaixa?.isLocacao || eventoCaixa?.locacaoData) && (
              <div className="bg-gradient-to-r from-neutral-900 via-neutral-900/90 to-black border-2 border-[#d10a0a]/40 rounded-xl p-6 mb-6 shadow-xl relative overflow-hidden">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/10 pb-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-[#d10a0a]/20 border border-[#d10a0a]/40 flex items-center justify-center text-[#d10a0a]">
                      <Receipt size={28} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-oswald text-xs uppercase px-2 py-0.5 rounded bg-[#d10a0a] text-white font-bold">
                          MODO LOCAÇÃO DO ESPAÇO
                        </span>
                        <span className="text-gray-400 text-xs font-barlow">
                          {eventoCaixa?.locacaoData?.duracaoHoras || 2}h contratadas
                        </span>
                      </div>
                      <h4 className="font-oswald text-xl uppercase font-bold text-white tracking-wider mt-1">
                        {eventoCaixa?.locacaoData?.locacaoNome || eventoCaixa?.title || "Locação Privada"}
                      </h4>
                      <p className="text-xs text-gray-400 font-barlow">
                        Contratante: <strong className="text-white">
                          {eventoCaixa?.locacaoData?.contratanteNome
                            ? `${eventoCaixa.locacaoData.contratanteNome} ${eventoCaixa.locacaoData.contratanteSobrenome || ''}`.trim()
                            : (eventoCaixa?.locacaoData?.contratante?.nome || eventoCaixa?.locacaoData?.contratantePrincipal || 'N/I')}
                        </strong>
                        {(eventoCaixa?.locacaoData?.contratanteWhatsapp || eventoCaixa?.locacaoData?.contratante?.whatsapp) && (
                          <span> • Tel: {eventoCaixa?.locacaoData?.contratanteWhatsapp || eventoCaixa?.locacaoData?.contratante?.whatsapp}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] font-oswald uppercase text-gray-500 tracking-wider block">Acerto Restante Estimado</span>
                    <span className="font-oswald text-2xl font-bold text-green-400">
                      R$ {Number(eventoCaixa?.locacaoData?.saldoRestante || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-barlow">
                  <div className={`p-3 rounded border ${isLight ? "bg-white border-2 border-[#d10a0a]/40 shadow-sm" : "bg-black/50 border-white/5"}`}>
                    <span className={`uppercase font-oswald text-[10px] tracking-wider block ${isLight ? "text-slate-500" : "text-gray-500"}`}>Valor Total Fechado</span>
                    <span className={`text-base font-bold font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
                      R$ {Number(eventoCaixa?.locacaoData?.valorTotal || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className={`p-3 rounded border ${isLight ? "bg-white border-2 border-[#d10a0a]/40 shadow-sm" : "bg-black/50 border-white/5"}`}>
                    <span className={`uppercase font-oswald text-[10px] tracking-wider block ${isLight ? "text-slate-500" : "text-gray-500"}`}>Sinal Já Pago</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-base font-bold text-sky-400 font-mono">
                        R$ {Number(eventoCaixa?.locacaoData?.sinalPago || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-[9px] font-oswald uppercase px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">
                        {eventoCaixa?.locacaoData?.metodoPagamentoSinal || eventoCaixa?.locacaoData?.metodoSinal || 'Pix'}
                      </span>
                    </div>
                  </div>

                  <div className={`p-3 rounded border ${isLight ? "bg-white border-2 border-[#d10a0a]/40 shadow-sm" : "bg-black/50 border-white/5"}`}>
                    <span className={`uppercase font-oswald text-[10px] tracking-wider block ${isLight ? "text-slate-500" : "text-gray-500"}`}>Saldo Restante</span>
                    <span className="text-base font-bold text-green-400 font-mono">
                      R$ {Number(eventoCaixa?.locacaoData?.saldoRestante || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className={`p-3 rounded border ${isLight ? "bg-white border-2 border-[#d10a0a]/40 shadow-sm" : "bg-black/50 border-white/5"}`}>
                    <span className={`uppercase font-oswald text-[10px] tracking-wider block ${isLight ? "text-slate-500" : "text-gray-500"}`}>Participantes</span>
                    <span className={`text-base font-bold font-mono ${isLight ? "text-slate-900" : "text-white"}`}>
                      {eventoCaixa?.locacaoData?.participantes?.length || 1} pessoas <span className="text-[10px] text-green-500 font-sans">(Entrada R$ 0,00)</span>
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mt-2 mb-6 border-b border-white/10 pb-4">
              <h3 className={`font-oswald text-2xl uppercase tracking-widest flex items-center gap-3 ${isLight ? "text-slate-900" : "text-white"}`}>
                Comandas do Turno
              </h3>
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:w-80">
                  <MagnifyingGlass
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    size={20}
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar Cliente ou Armário..."
                    className={`w-full p-3 pl-12 outline-none rounded text-sm transition-colors border ${isLight ? "bg-slate-50 border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-black border-white/10 text-white focus:border-[#d10a0a]"}`}
                  />
                </div>

                {caixaAberto && (
                  <div>
                    {isPrazoExpirado ? (
                      <button
                        disabled
                        title="Prazo limite expirado. O fechamento não pode ser realizado em dia posterior e é executado pelo SISTEMA."
                        className="bg-gray-800 text-red-400 border border-red-500/40 font-oswald font-bold uppercase tracking-widest px-6 py-3 rounded text-sm cursor-not-allowed opacity-80"
                      >
                        Encerrado pelo SISTEMA (Prazo Expirado)
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowFechamentoCaixaModal(true)}
                        className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest px-6 py-3 rounded shadow-lg text-lg transition-colors cursor-pointer"
                      >
                        Fechar o Caixa
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Aviso de Comandas ou Armários Pendentes */}
            {caixaAberto && (comandasRealmenteAbertas.length > 0 || armariosRealmenteOcupados.length > 0) && (
              <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 p-3.5 rounded mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-2 text-sm font-barlow">
                <p className="font-bold">
                  ℹ️ Existem {comandasRealmenteAbertas.length} comanda(s) e {armariosRealmenteOcupados.length} armário(s) em aberto. Ao clicar em "Fechar o Caixa", todas as comandas pendentes serão automaticamente baixadas como Débito e todos os armários serão liberados.
                </p>
                <div className="flex gap-3 shrink-0">
                  <button onClick={() => setActiveTab("entrada")} className="font-oswald uppercase text-[#d10a0a] underline hover:text-white text-xs">Ir para Armários</button>
                  <button onClick={() => setActiveTab("consumo")} className="font-oswald uppercase text-[#d10a0a] underline hover:text-white text-xs">Ir para Comandas</button>
                </div>
              </div>
            )}

            {/* Aviso de Reservas No-Show */}
            {caixaAberto && armariosReservadosNoShow.length > 0 && (
              <div className="mb-6 bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 p-4 rounded text-left font-barlow text-sm">
                <p className="font-bold uppercase tracking-wider mb-1">📢 Reservas não utilizadas hoje (No-Show): {armariosReservadosNoShow.length}</p>
                <p className="text-gray-300">
                  Estas reservas online não compareceram no evento. Ao fechar o caixa, elas serão <strong>automaticamente reagendadas</strong> para o próximo dia/evento e os armários correspondentes serão liberados.
                </p>
              </div>
            )}

            {/* Comandas Abertas */}
            <div className="mt-6">
              <h4 className="font-oswald text-xs uppercase tracking-widest text-[#d10a0a] mb-4 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse"></span>
                Comandas Abertas ({comandasAbertas.filter(c => c.clienteNome?.toLowerCase().includes(searchTerm.toLowerCase()) || String(c.armarioNumero).includes(searchTerm)).length})
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                {comandasAbertas
                  .filter(
                    (c) =>
                      c.clienteNome
                        ?.toLowerCase()
                        .includes(searchTerm.toLowerCase()) ||
                      String(c.armarioNumero).includes(searchTerm),
                  )
                  .map((c) => {
                    const cSubtotal =
                      Number(
                        c.itens?.reduce(
                          (acc: number, item: any) =>
                            acc +
                            Number(item.preco || 0) * Number(item.qtd || 1),
                          0,
                        ),
                      ) || 0;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setActiveComandaId(c.id)}
                        className={`border p-4 rounded-lg flex flex-col items-center justify-center gap-2 hover:border-[#d10a0a] transition-all text-center aspect-square shadow-md group relative overflow-hidden ${isLight ? "bg-white border-2 border-[#d10a0a]/40 hover:bg-indigo-50/50 text-slate-800" : "bg-black border-white/10 hover:bg-[#d10a0a]/5 text-white"}`}
                      >
                        <Receipt size={24} className="text-[#d10a0a] opacity-80 group-hover:scale-110 transition-transform" />
                        <h3 className={`font-alfa font-bold text-3xl leading-none ${isLight ? "text-slate-900" : "text-white"}`}>

                          {c.armarioNumero}
                        </h3>
                        <p className={`font-barlow text-xs font-bold uppercase truncate w-full px-1 ${isLight ? "text-slate-800" : "text-gray-300"}`}>
                          {c.clienteNome || "S/N"}
                        </p>
                        <span className="font-oswald text-[10px] text-gray-500 uppercase tracking-wider mt-auto">
                          Consumo: R$ {cSubtotal.toFixed(2).replace(".", ",")}
                        </span>
                      </button>
                    );
                  })}
                {comandasAbertas.filter(c => c.clienteNome?.toLowerCase().includes(searchTerm.toLowerCase()) || String(c.armarioNumero).includes(searchTerm)).length === 0 && (
                  <p className="text-gray-500 font-barlow text-sm col-span-full py-4">
                    Nenhuma comanda aberta localizada.
                  </p>
                )}
              </div>
            </div>

            {/* Comandas Fechadas / Pagas */}
            <div className="mt-10">
              <h4 className={`font-oswald text-xs uppercase tracking-widest mb-4 flex items-center gap-2 font-bold ${isLight ? "text-emerald-900" : "text-green-500"}`}>
                <span className={`w-2.5 h-2.5 rounded-full ${isLight ? "bg-emerald-600" : "bg-green-500"}`}></span>
                Comandas Fechadas / Pagas ({comandasPagas.filter(c => c.clienteNome?.toLowerCase().includes(searchTerm.toLowerCase()) || String(c.armarioNumero).includes(searchTerm)).length})
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4 opacity-75">
                {comandasPagas
                  .filter(
                    (c) =>
                      c.clienteNome
                        ?.toLowerCase()
                        .includes(searchTerm.toLowerCase()) ||
                      String(c.armarioNumero).includes(searchTerm),
                  )
                  .map((c) => {
                    const cSubtotal =
                      Number(
                        c.itens?.reduce(
                          (acc: number, item: any) =>
                            acc +
                            Number(item.preco || 0) * Number(item.qtd || 1),
                          0,
                        ),
                      ) || 0;
                    return (
                      <div
                        key={c.id}
                        className={`border p-4 rounded-lg flex flex-col items-center justify-center gap-2 text-center aspect-square shadow-sm relative overflow-hidden ${isLight ? "bg-white border-green-300 shadow-sm text-slate-800" : "bg-neutral-900/45 border-green-500/20 text-white"}`}
                      >
                        <i className="ph ph-check-circle text-green-500 text-2xl" />
                        <h3 className={`font-alfa font-bold text-3xl line-through leading-none ${isLight ? "text-slate-400" : "text-gray-500"}`}>

                          {c.armarioNumero}
                        </h3>
                        <p className={`font-barlow text-xs font-bold uppercase truncate w-full px-1 ${isLight ? "text-slate-700" : "text-gray-400"}`}>
                          {c.clienteNome || "S/N"}
                        </p>
                        <span className="font-oswald text-[10px] text-green-600 uppercase tracking-wider mt-auto">
                          Pago: R$ {Number(c.totalPago !== undefined ? c.totalPago : (c.totalFinal !== undefined ? c.totalFinal : cSubtotal)).toFixed(2).replace(".", ",")}
                        </span>
                      </div>
                    );
                  })}
                {comandasPagas.filter(c => c.clienteNome?.toLowerCase().includes(searchTerm.toLowerCase()) || String(c.armarioNumero).includes(searchTerm)).length === 0 && (
                  <p className="text-gray-500 font-barlow text-sm col-span-full py-4">
                    Nenhuma comanda fechada localizada.
                  </p>
                )}
              </div>
            </div>
          </>
        ) : null}

        <div className="mt-12 flex flex-col gap-4 pt-8">
          <div className="flex justify-between items-center">
            <h3 className={`font-oswald text-xl uppercase tracking-widest ${isLight ? "text-slate-900" : "text-white"}`}>
              Histórico de Fechamentos
            </h3>
            <button
              onClick={async () => {
                if (window.confirm("Deseja verificar e recalcular todos os relatórios com faturamento zerado no histórico com base nas comandas reais?")) {
                  try {
                    const res = await fetch("/api/admin/pdv/fix-caixas-zerados", { method: "POST" });
                    const data = await res.json();
                    if (data.success) {
                      alert(`Concluído! ${data.updatedCount} relatórios foram recalculados com o faturamento real.`);
                      // Recarrega histórico
                      const q = query(collection(db, "caixas_fechados"));
                      const snap = await getDocs(q);
                      const d = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
                        .sort((a: any, b: any) => new Date(b.dataFechamento).getTime() - new Date(a.dataFechamento).getTime());
                      setHistoricoFechamentos(d);
                    } else {
                      alert("Erro: " + (data.error || "Não foi possível recalcular."));
                    }
                  } catch (e: any) {
                    alert("Falha na requisição: " + e.message);
                  }
                }
              }}
              className="bg-white/10 hover:bg-[#d10a0a] hover:text-white text-gray-300 px-3 py-1.5 rounded text-xs font-oswald uppercase tracking-widest transition-colors flex items-center gap-1.5"
            >
              <i className="ph ph-arrows-clockwise text-sm"></i>
              Recalcular Fechamentos Zerados
            </button>
          </div>
          <div className={`rounded overflow-hidden border ${isLight ? "bg-white border-slate-200 shadow-sm" : "bg-[#111] border-white/10"}`}>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b font-oswald text-xs uppercase tracking-widest ${isLight ? "bg-slate-100 border-slate-200 text-slate-700" : "border-white/10 text-gray-500 bg-black"}`}>

                  <th className="py-3 px-4">Data Fechamento</th>
                  <th className="py-3 px-4">Abertura</th>
                  <th className="py-3 px-4">Evento</th>
                  <th className="py-3 px-4">Faturamento</th>
                  <th className="py-3 px-4">Responsável</th>
                  <th className="py-3 px-4">Ação</th>
                </tr>
              </thead>
              <tbody className={`font-barlow text-sm ${isLight ? "text-slate-800" : "text-gray-300"}`}>

                {historicoFechamentos.length > 0 ? (
                  historicoFechamentos.map((f) => (
                    <tr
                      key={f.id}
                      className={`border-b transition-colors ${isLight ? "border-slate-100 hover:bg-slate-50" : "border-white/5 hover:bg-white/5"}`}
                    >
                      <td className="py-3 px-4">
                        {new Date(f.dataFechamento).toLocaleDateString(
                          "pt-BR",
                        )}{" "}
                        {new Date(f.dataFechamento).toLocaleTimeString(
                          "pt-BR",
                          { hour: "2-digit", minute: "2-digit" },
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {new Date(f.dataAbertura).toLocaleDateString("pt-BR")}{" "}
                        {new Date(f.dataAbertura).toLocaleTimeString(
                          "pt-BR",
                          { hour: "2-digit", minute: "2-digit" },
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {(typeof f.evento === 'object' ? (f.evento?.title || f.evento?.nome || f.evento?.titulo) : f.evento) || "Sem Evento"}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`font-bold block ${isLight ? "text-emerald-900" : "text-green-500"}`}>
                          R${" "}
                          {Number(f.faturamentoTotal || 0)
                            .toFixed(2)
                            .replace(".", ",")}
                        </span>
                        {Number(f.totalAntecipado || 0) > 0 && (
                          <span className="text-[10px] text-gray-400 font-oswald block">
                            (Balcão: R$ {Number(f.faturamentoBalcao || (Number(f.totalDinheiroSistema || 0) + Number(f.totalMaquininhaSistema || 0))).toFixed(2).replace(".", ",")} + Site: R$ {Number(f.totalAntecipado).toFixed(2).replace(".", ",")})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {f.funcionarioFechamento || f.funcionarioAbertura}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => generateFechamentoPDF(f)}
                          className="text-[#d10a0a] hover:text-white underline font-oswald tracking-widest text-xs uppercase"
                        >
                          Baixar PDF
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-gray-500"
                    >
                      Nenhum fechamento registrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {showFechamentoCaixaModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100000] p-4 font-barlow backdrop-blur-sm">
            <div className={`border p-8 rounded-xl max-w-2xl w-full shadow-2xl ${isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#111] border-white/10 text-white"}`}>

              <h3 className="font-alfa text-2xl text-[#d10a0a] uppercase tracking-wider mb-2">
                Conferência de Caixa
              </h3>
              <p className={`mb-6 text-sm ${isLight ? "text-slate-600" : "text-gray-400"}`}>

                Informe os valores contados fisicamente (dinheiro na gaveta e
                comprovantes da maquininha) para batermos com o sistema.
              </p>

              <div className="space-y-4 mb-8">
                {/* Gaveta */}
                <div>
                   <h4 className="font-oswald text-[#d10a0a] uppercase tracking-widest text-sm mb-3">Dinheiro em Espécie (Gaveta)</h4>
                   <div className="grid grid-cols-2 gap-4">
                      {/* Left Column: System */}
                      <div className={`flex flex-col gap-2 p-4 rounded border ${isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-black border-white/10 text-white"}`}>

                        <label className="block text-gray-500 text-[10px] uppercase tracking-widest font-oswald flex justify-between items-center">
                          <span>Dinheiro Abertura</span>
                          <button onClick={() => setEditingTroco(true)} className="text-gray-400 hover:text-white transition-colors" title="Editar Dinheiro Abertura"><Pencil size={14}/></button>
                        </label>
                        {editingTroco ? (
                            <div className="relative">
                               <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">R$</span>
                               <input 
                                  type="number"
                                  value={editableValorInicialCaixa || ""}
                                  onChange={e => setEditableValorInicialCaixa(Number(e.target.value))}
                                  onBlur={() => setEditingTroco(false)}
                                  autoFocus
                                  className={`w-full rounded p-2 pl-8 font-bold outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-[#d10a0a] text-white"}`}
                               />
                            </div>
                        ) : (
                            <div className="font-barlow text-white font-bold text-lg">
                              R$ {Number(editableValorInicialCaixa).toFixed(2).replace(".", ",")}
                            </div>
                        )}
                      </div>

                      {/* Right Column: Physical */}
                      <div className={`flex flex-col justify-end p-4 rounded border ${isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-white/5 border-white/10 text-white"}`}>

                        <label className={`block text-[10px] uppercase tracking-widest font-oswald mb-2 ${isLight ? "text-slate-700" : "text-white"}`}>

                          Dinheiro Fechamento
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">
                            R$
                          </span>
                          <input
                            type="number"
                            value={valorEspecieModal}
                            onChange={(e) => setValorEspecieModal(e.target.value)}
                            placeholder="0,00"
                            className={`w-full rounded p-3 pl-10 outline-none text-lg font-bold font-barlow border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-black border-white/20 text-white focus:border-[#d10a0a]"}`}
                          />
                        </div>
                        {valorEspecieModal && (
                          <div
                            className={
                              "text-[10px] mt-2 font-oswald tracking-widest uppercase " +
                              (Math.abs(diffDinheiro) < 0.01
                                ? "text-green-500"
                                : diffDinheiro > 0
                                  ? "text-blue-400"
                                  : "text-red-500")
                            }
                          >
                            Diferença: R$ {diffDinheiro.toFixed(2).replace(".", ",")}
                          </div>
                        )}
                      </div>
                   </div>
                </div>

                {/* Maquininhas */}
                <div>
                   <h4 className="font-oswald text-[#d10a0a] uppercase tracking-widest text-sm mb-3">Faturamento Maquininhas (Cartão/Pix)</h4>
                   <div className="grid grid-cols-2 gap-4">
                      {/* Left Column: System */}
                      <div className="flex flex-col gap-2 p-4 bg-black border border-white/10 rounded">
                        <label className="block text-gray-500 text-[10px] uppercase tracking-widest font-oswald flex items-center gap-1">
                          Valor no Sistema
                        </label>
                        <div className={`font-barlow font-bold text-xl ${isLight ? "text-slate-900" : "text-white"}`}>
                          R$ {totaisCaixa.totMaquininha.toFixed(2).replace(".", ",")}
                        </div>
                      </div>

                      {/* Right Column: Physical */}
                      <div className="flex flex-col justify-end p-4 bg-white/5 border border-white/10 rounded">
                        <label className="block text-white text-[10px] uppercase tracking-widest font-oswald mb-2">
                          Valor Registrado nas Maquininhas
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">
                            R$
                          </span>
                          <input
                            type="number"
                            value={valorMaquininhaModal}
                            onChange={(e) => setValorMaquininhaModal(e.target.value)}
                            placeholder="0,00"
                            className="w-full bg-black border border-white/20 rounded p-3 pl-10 text-white outline-none focus:border-[#d10a0a] text-lg font-bold font-barlow"
                          />
                        </div>
                        {valorMaquininhaModal && (
                          <div
                            className={
                              "text-[10px] mt-2 font-oswald tracking-widest uppercase " +
                              (Math.abs(diffMaq) < 0.01
                                ? "text-green-500"
                                : diffMaq > 0
                                  ? "text-blue-400"
                                  : "text-red-500")
                            }
                          >
                            Diferença: R$ {diffMaq.toFixed(2).replace(".", ",")}
                          </div>
                        )}
                      </div>
                   </div>
                </div>
                {/* Ingressos Antecipados (Site) */}
                <div className={`rounded p-4 border ${isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-[#181818] border-white/10 text-white"}`}>

                   <div className="flex justify-between items-center">
                     <div>
                       <h4 className="font-oswald text-[#d10a0a] uppercase tracking-widest text-sm flex items-center gap-2">
                         <span>🎟️ Ingressos Antecipados (Site)</span>
                       </h4>
                       <p className="text-xs text-gray-400 font-barlow mt-0.5">
                         Pagos antecipadamente online via Mercado Pago para este evento/data.
                       </p>
                     </div>
                     <div className="text-right">
                       <div className="font-barlow text-white font-bold text-xl">
                         R$ {(antecipadosTurno.total || 0).toFixed(2).replace(".", ",")}
                       </div>
                       <span className="text-[10px] text-gray-500 font-oswald uppercase tracking-wider">
                         {antecipadosTurno.count || 0} ingresso(s) vendido(s)
                       </span>
                     </div>
                   </div>

                   {/* Resumo Consolidado do Turno */}
                   <div className={`mt-3 pt-3 border-t flex justify-between items-center p-2.5 rounded ${isLight ? "bg-white border-slate-200 text-slate-800" : "border-white/10 bg-black/40 text-white"}`}>

                     <span className="font-oswald text-xs uppercase tracking-widest text-gray-400">
                       Faturamento Total do Turno:
                     </span>
                     <div className="text-right">
                       <span className="font-barlow text-lg font-bold text-green-400">
                         R$ {(totaisCaixa.totDinheiro + totaisCaixa.totMaquininha + (antecipadosTurno.total || 0)).toFixed(2).replace(".", ",")}
                       </span>
                       <span className="text-[10px] text-gray-500 font-oswald block">
                         (Balcão: R$ {(totaisCaixa.totDinheiro + totaisCaixa.totMaquininha).toFixed(2).replace(".", ",")} + Antecipado: R$ {(antecipadosTurno.total || 0).toFixed(2).replace(".", ",")})
                       </span>
                     </div>
                   </div>

                    {/* Previsão de Tributos do Turno por Grupo de Produtos */}
                    <div className={`mt-3 pt-3 border-t flex flex-col gap-1.5 p-2.5 rounded ${isLight ? "bg-amber-50 border-amber-200 text-amber-900" : "border-amber-500/20 bg-amber-950/20 text-amber-200"}`}>
                      <div className="flex justify-between items-center">
                        <span className="font-oswald text-xs uppercase tracking-widest flex items-center gap-1.5 font-bold">
                          ⚖️ Tributação Estimada a Pagar (Simples Nacional):
                        </span>
                        <span className="font-barlow text-base font-bold text-amber-400">
                          R$ {tributosTurnoEstimados.totImposto.toFixed(2).replace(".", ",")}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-gray-400 font-barlow">
                        <span>
                          Produtos (4,0%): R$ {tributosTurnoEstimados.impostoProdutos.toFixed(2).replace(".", ",")} | Serviços (6,0%): R$ {tributosTurnoEstimados.impostoServicos.toFixed(2).replace(".", ",")}
                        </span>
                        <span className="font-oswald uppercase text-gray-500">
                          Apuração por Grupo
                        </span>
                      </div>
                    </div>
                </div>
              </div>

              <div className="mb-8">
                {!needsJustification ? (
                  <div className="bg-green-500/10 border border-green-500/30 p-4 rounded text-center">
                    <p className="font-oswald text-green-500 tracking-widest uppercase text-sm">
                      Caixa conciliado sem divergência.
                    </p>
                  </div>
                ) : (
                  <div className="bg-red-500/10 border border-red-500/30 p-4 rounded">
                    <p className="font-oswald font-bold text-red-500 tracking-widest uppercase text-sm mb-3">
                      Atenção: Existe divergência ou alteração no dinheiro de abertura.
                    </p>
                    
                    {trocoEditado && (
                       <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded text-sm text-red-200 font-barlow">
                         Dinheiro Abertura alterado de R$ {Number(valorInicialCaixa||0).toFixed(2).replace('.',',')} para R$ {editableValorInicialCaixa.toFixed(2).replace('.',',')}.
                       </div>
                    )}

                    {hasDivergence && (
                       <>
                          <label className="block text-gray-400 text-xs uppercase tracking-widest font-oswald mb-1">
                            Justificativa (Obrigatória)
                          </label>
                          <textarea
                            value={justificativaDivergencia}
                            onChange={(e) =>
                              setJustificativaDivergencia(e.target.value)
                            }
                            className={`w-full rounded p-3 outline-none min-h-[80px] border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-black border-white/10 text-white focus:border-[#d10a0a]"}`}
                            placeholder="Explique o motivo da diferença..."
                          />
                       </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setShowFechamentoCaixaModal(false)}
                  className={`flex-1 px-4 py-3 rounded uppercase font-oswald tracking-widest text-sm transition-colors border ${isLight ? "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200" : "bg-white/5 text-white border-white/10 hover:bg-white/10"}`}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleGerarRelatorio}
                  disabled={!valorEspecieModal || !valorMaquininhaModal}
                  className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald uppercase tracking-widest text-sm px-4 py-3 rounded transition-colors disabled:opacity-50 font-bold"
                >
                  Conferir e Gerar Relatório
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const ms = comanda?.horaEntrada
    ? new Date().getTime() - new Date(comanda.horaEntrada).getTime()
    : 0;
  const hrs = Math.floor(ms / 3600000);
  const mins = Math.floor((ms % 3600000) / 60000);
  const elapsed = `${hrs > 0 ? hrs + "h " : ""}${mins}m`;

  const valorEntrada =
    comanda?.ingresso?.tipo === "site" ? 0 : comanda?.ingresso?.valor || 0;

  const comandaAtualSubtotal =
    comanda?.itens?.reduce((acc: number, item: any, idx: number) => {
      if (!checkedItems[idx]) return acc;
      return acc + item.preco * item.qtd;
    }, 0) || 0;
  const totalBruto = comandaAtualSubtotal + valorEntrada;
  const creditoVoucher = comanda?.creditoVoucher
    ? Number(comanda.creditoVoucher)
    : 0;
  const totalLiquido = Math.max(0, totalBruto - desconto - creditoVoucher);

  const handleAplicarDesconto = () => {
    const raw = String(inputDesconto || "").trim();
    if (!raw) {
      setDesconto(0);
      setInputDesconto("");
      if (isDividido || formaPgto === "Dividido") {
        const novoTotal = Math.max(0, totalBruto - creditoVoucher);
        setSplitValor2(Math.max(0, Number((novoTotal - splitValor1).toFixed(2))));
      }
      return;
    }
    const clean = raw.replace("R$", "").trim().replace(/\./g, "").replace(",", ".");
    const val = parseFloat(clean);
    if (isNaN(val) || val <= 0) {
      setDesconto(0);
      setInputDesconto("");
      if (isDividido || formaPgto === "Dividido") {
        const novoTotal = Math.max(0, totalBruto - creditoVoucher);
        setSplitValor2(Math.max(0, Number((novoTotal - splitValor1).toFixed(2))));
      }
      return;
    }

    const maxDesconto = Math.max(0, totalBruto - creditoVoucher);
    const finalDesc = Math.min(val, maxDesconto);
    setDesconto(finalDesc);
    setInputDesconto(finalDesc.toFixed(2).replace(".", ","));

    if (isDividido || formaPgto === "Dividido") {
      const novoTotal = Math.max(0, totalBruto - finalDesc - creditoVoucher);
      if (splitValor1 >= novoTotal) {
        setSplitValor1(novoTotal);
        setSplitValor2(0);
      } else {
        setSplitValor2(Math.max(0, Number((novoTotal - splitValor1).toFixed(2))));
      }
    }
  };

  const handleLimparDesconto = () => {
    setDesconto(0);
    setInputDesconto("");
    if (isDividido || formaPgto === "Dividido") {
      const novoTotal = Math.max(0, totalBruto - creditoVoucher);
      setSplitValor2(Math.max(0, Number((novoTotal - splitValor1).toFixed(2))));
    }
  };

  return (
    <div className={`relative flex h-full w-full gap-6 pb-20 justify-center ${isLight ? "text-slate-800" : "text-white"}`}>
      <div className={`w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6 h-fit border rounded-xl overflow-hidden shadow-2xl ${
        isLight ? "bg-white border-slate-200 shadow-slate-200/50" : "bg-black border-white/10"
      }`}>
        <div className={`p-6 border-r flex flex-col h-[70vh] ${
          isLight ? "bg-[#f8fafc] border-slate-200 text-slate-800" : "bg-[#0a0a0a] border-white/10 text-white"
        }`}>
          <div className={`flex justify-between items-start mb-4 pb-4 border-b ${
            isLight ? "border-slate-200" : "border-white/10"
          }`}>
            <h2 className={`font-oswald md:font-alfa font-bold text-2xl uppercase tracking-wider ${
              isLight ? "text-slate-900" : "text-white"
            }`}>
              Fechamento
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const current = localStorage.getItem("activeEspelhoId");
                  if (current === comanda.id) {
                    localStorage.removeItem("activeEspelhoId");
                    window.dispatchEvent(
                      new StorageEvent("storage", {
                        key: "activeEspelhoId",
                        newValue: null,
                      }),
                    );
                  } else {
                    localStorage.setItem("activeEspelhoId", comanda.id);
                    window.dispatchEvent(
                      new StorageEvent("storage", {
                        key: "activeEspelhoId",
                        newValue: comanda.id,
                      }),
                    );
                  }
                }}
                className={`flex items-center gap-2 px-4 py-2 font-oswald uppercase text-xs tracking-widest rounded transition-colors border ${localStorage.getItem("activeEspelhoId") === comanda?.id ? "bg-green-500/20 text-green-500 border-green-500/50" : "bg-transparent text-gray-400 border-white/20 hover:text-white"}`}
              >
                <MonitorPlay size={16} /> Espelhar
              </button>
              <button
                onClick={() => setActiveComandaId(null)}
                className="bg-[#d10a0a] hover:bg-[#b00808] text-white px-4 py-2 font-oswald uppercase text-xs tracking-widest rounded transition-colors shadow-md cursor-pointer font-bold"
              >
                Voltar para o caixa
              </button>
            </div>
          </div>

          {/* Banner / Toggle de Modo Bate e Volta */}
          <div className={`p-3.5 rounded-lg mb-4 flex items-center justify-between border transition-all ${
            isBateVoltaActive 
              ? "bg-cyan-500/10 border-cyan-500/40 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.15)]"
              : isLight ? "bg-slate-100 border-slate-300 text-slate-700" : "bg-white/5 border-white/10 text-gray-400"
          }`}>
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold shrink-0 ${
                isBateVoltaActive ? "bg-cyan-500 text-black shadow-sm" : isLight ? "bg-slate-300 text-slate-700" : "bg-white/10 text-gray-300"
              }`}>
                <ArrowUUpLeft size={18} weight="bold" />
              </div>
              <div className="text-left leading-tight">
                <span className={`font-oswald uppercase font-bold tracking-wider text-xs block ${isBateVoltaActive ? "text-cyan-400" : isLight ? "text-slate-800" : "text-gray-200"}`}>
                  {isBateVoltaActive ? "MODO BATE E VOLTA ATIVO" : "MODO FECHAMENTO DEFINITIVO"}
                </span>
                <span className="font-barlow text-[11px] opacity-80">
                  {isBateVoltaActive 
                    ? "Após o pagamento, o valor de entrada e itens serão zerados, mantendo comanda e armário reservados." 
                    : "Após o pagamento, a comanda será encerrada e o armário liberado."}
                </span>
              </div>
            </div>
            <button
              onClick={() => {
                const nextState = !isBateVoltaActive;
                setLocalBateVolta(nextState);
                if (setIsBateVoltaMode) setIsBateVoltaMode(nextState);
                if (comanda?.id) {
                  updateDoc(doc(db, "comandas", comanda.id), { isBateVoltaMode: nextState }).catch(() => {});
                }
              }}
              className={`font-oswald text-[11px] uppercase tracking-wider px-3 py-1.5 rounded transition cursor-pointer font-bold ${
                isBateVoltaActive 
                  ? "bg-cyan-500/20 hover:bg-cyan-500 hover:text-black text-cyan-300 border border-cyan-500/40"
                  : "bg-white/10 hover:bg-cyan-500 hover:text-black text-gray-300 border border-white/20"
              }`}
            >
              {isBateVoltaActive ? "Mudar p/ Normal" : "Ativar Bate-Volta"}
            </button>
          </div>

          <div className={`flex flex-wrap justify-between items-center p-3 rounded border mb-6 gap-2 text-xs font-barlow ${
            isLight ? "bg-white border-slate-200 text-slate-600 shadow-sm" : "bg-white/5 border-white/10 text-gray-400"
          }`}>
            <div className="flex flex-col">
              <span className={`uppercase font-bold text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>Cliente</span>
              <span
                className={`text-sm truncate max-w-[120px] font-bold ${isLight ? "text-slate-900" : "text-white"}`}
                title={comanda?.clienteNome}
              >
                {comanda?.clienteNome}
              </span>
            </div>
            <div className="flex flex-col">
              <span className={`uppercase font-bold text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>Pontos</span>
              <span className="text-pink-500 text-sm font-bold font-mono">
                {pointsLoading ? "..." : `${clientPoints} pts`}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className={`uppercase font-bold text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>Armário</span>
              <span className="text-[#d10a0a] text-sm relative font-bold">
                {comanda?.armarioNumero}
              </span>
            </div>
            <div className="flex flex-col text-right hidden sm:flex">
              <span className={`uppercase font-bold text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>Entrada</span>
              <span className={`text-sm ${isLight ? "text-slate-800" : "text-white"}`}>
                {new Date(
                  comanda?.horaEntrada || Date.now(),
                ).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className={`uppercase font-bold text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>Permanência</span>
              <span className={`text-sm ${isLight ? "text-slate-800" : "text-white"}`}>{elapsed}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto mb-6 pr-2">
            <div className="flex justify-between items-center mb-2 pb-2 border-b border-white/10">
              <span className="font-oswald uppercase tracking-widest text-xs text-gray-500">
                Itens Consumidos
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const all: any = {};
                    comanda?.itens?.forEach(
                      (_: any, i: number) => (all[i] = true),
                    );
                    setCheckedItems(all);
                  }}
                  className="text-xs font-barlow text-green-500 hover:underline"
                >
                  Marcar Todos
                </button>
              </div>
            </div>
            <table className="w-full text-left font-barlow text-sm text-gray-300">
              <thead className="text-gray-500 font-oswald uppercase tracking-widest border-b border-white/10 hidden">
                <tr>
                  <th className="pb-2 w-8"></th>
                  <th className="pb-2">Qtd</th>
                  <th className="pb-2">Item</th>
                  <th className="pb-2 text-right">R$ Un</th>
                  <th className="pb-2 text-right">R$ Tot</th>
                  <th className="pb-2 w-8"></th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-white/5 bg-white/5">
                  <td className="py-3 px-2 text-center text-green-500">
                    <CheckSquare
                      size={16}
                      weight="fill"
                      className="opacity-50"
                    />
                  </td>
                  <td className="py-3 px-2 rounded-l">1</td>
                  <td className="py-3 text-[#d10a0a] uppercase font-bold text-xs sm:text-sm">
                    Ingresso {comanda?.ingresso?.tipo}{" "}
                    {comanda?.ingresso?.subTipo
                      ? `- ${comanda?.ingresso?.subTipo?.toUpperCase() === 'INTERATIVO' ? 'DESAFIO' : comanda?.ingresso?.subTipo}`
                      : ""}
                    {comanda?.ingresso?.tipo === "site" && (
                      <span className="block text-[10px] sm:text-xs font-barlow text-green-500 font-normal mt-1">
                        (Pago antecipadamente)
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right hidden sm:table-cell">
                    {(comanda?.ingresso?.valor || 0)
                      .toFixed(2)
                      .replace(".", ",")}
                  </td>
                  <td className="py-3 text-right pr-2 rounded-r">
                    {valorEntrada.toFixed(2).replace(".", ",")}
                  </td>
                  <td className="py-3 text-center"></td>
                </tr>
                {comanda?.itens?.map((item: any, idx: number) => (
                  <tr
                    key={idx}
                    className={`border-b border-white/5 transition-colors ${checkedItems[idx] ? "bg-white/5" : ""}`}
                  >
                    <td
                      className="py-3 px-2 cursor-pointer w-8"
                      onClick={() => toggleCheck(idx)}
                    >
                      {checkedItems[idx] ? (
                        <CheckSquare
                          size={16}
                          weight="fill"
                          className="text-[#d10a0a]"
                        />
                      ) : (
                        <Square
                          size={16}
                          className="text-gray-500 hover:text-white"
                        />
                      )}
                    </td>
                    <td
                      className={`py-3 ${!checkedItems[idx] && "text-gray-600 line-through"}`}
                    >
                      {item.qtd}
                    </td>
                    <td
                      className={`py-3 text-xs sm:text-sm ${!checkedItems[idx] && "text-gray-600 line-through"}`}
                    >
                      {item.nome}{item.embalagem || item.especificacao ? ` ${item.embalagem || item.especificacao}` : ''}
                    </td>
                    <td
                      className={`py-3 text-right hidden sm:table-cell ${!checkedItems[idx] && "text-gray-600 line-through"}`}
                    >
                      {item.preco.toFixed(2).replace(".", ",")}
                    </td>
                    <td
                      className={`py-3 text-right ${!checkedItems[idx] && "text-gray-600 line-through"}`}
                    >
                      {(item.preco * item.qtd).toFixed(2).replace(".", ",")}
                    </td>
                    <td className="py-3 w-8 text-center">
                      <button
                        onClick={() => handleRemoveItem(idx)}
                        className="text-red-500 hover:text-red-400 p-1 rounded-full hover:bg-white/10 transition-colors"
                      >
                        <Trash size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={`mt-auto space-y-2 border-t pt-4 font-barlow ${
            isLight ? "border-slate-200" : "border-white/10"
          }`}>
            <div className={`flex justify-between ${isLight ? "text-slate-600" : "text-gray-400"}`}>
              <span>Subtotal Bruto Conferido:</span>
              <span className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
                R$ {totalBruto.toFixed(2).replace(".", ",")}
              </span>
            </div>
            {desconto > 0 && (
              <div className="flex justify-between font-barlow items-center text-[#d10a0a]">
                <span>Desconto Aplicado (R$):</span>
                <span>- R$ {desconto.toFixed(2).replace(".", ",")}</span>
              </div>
            )}
            {creditoVoucher > 0 && (
              <div className="flex justify-between font-barlow items-center text-pink-500">
                <span>
                  Crédito de Voucher (
                  {comanda?.codigoVoucherAplicado || "Voucher"}):
                </span>
                <span>- R$ {creditoVoucher.toFixed(2).replace(".", ",")}</span>
              </div>
            )}
            <div className={`flex justify-between font-oswald md:font-alfa font-bold text-3xl mt-4 border-t pt-4 ${
              isLight ? "text-slate-900 border-slate-200" : "text-white border-white/10"
            }`}>
              <span>Total:</span>
              <span className="text-green-500">
                R$ {totalLiquido.toFixed(2).replace(".", ",")}
              </span>
            </div>
          </div>
        </div>

        <div className={`p-6 flex flex-col h-[70vh] ${isLight ? "bg-white text-slate-800" : "bg-[#111] text-white"}`}>
          {checkoutStep === "initial" && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
              <span className={`text-xs font-oswald uppercase tracking-widest px-3 py-1 rounded-full mb-3 ${isLight ? "bg-rose-100 text-[#d10a0a] font-bold" : "bg-[#d10a0a]/10 text-[#d10a0a]"}`}>
                Conferência de Comanda
              </span>
              <h3 className={`font-oswald md:font-alfa font-bold text-4xl uppercase tracking-wider mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>
                A Pagar: R$ {totalLiquido.toFixed(2).replace(".", ",")}
              </h3>
              <p className={`font-barlow mb-8 max-w-sm text-center text-sm ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                Confira os itens consumidos ao lado e avance para escolher se o pagamento será total ou parcial.
              </p>
              <button
                onClick={() => setCheckoutStep("tipo_pagamento")}
                disabled={
                  !(comanda?.itens
                    ? comanda.itens.every(
                        (_: any, idx: number) => checkedItems[idx],
                      )
                    : true)
                }
                className={`w-full font-oswald font-bold text-2xl uppercase py-5 rounded-lg tracking-widest transition-all ${
                  !(comanda?.itens
                    ? comanda.itens.every(
                        (_: any, idx: number) => checkedItems[idx],
                      )
                    : true)
                    ? isLight ? "bg-slate-200 text-slate-400 cursor-not-allowed" : "bg-white/10 text-white/30 cursor-not-allowed"
                    : "bg-[#d10a0a] text-white hover:bg-[#b00808] shadow-[0_0_20px_rgba(209,10,10,0.35)] cursor-pointer"
                }`}
              >
                PAGAR AGORA →
              </button>
            </div>
          )}

          {checkoutStep === "tipo_pagamento" && (
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <div className="text-center mb-6">
                  <span className={`text-[11px] font-oswald uppercase tracking-widest px-3 py-1 rounded-full ${isLight ? "bg-rose-100 text-[#d10a0a] font-bold" : "bg-[#d10a0a]/10 text-[#d10a0a]"}`}>
                    Tipo de Pagamento
                  </span>
                  <h3 className={`font-oswald text-2xl uppercase tracking-wider font-bold mt-2 ${isLight ? "text-slate-900" : "text-white"}`}>
                    Forma de Quitação
                  </h3>
                  <p className={`font-barlow text-sm mt-1 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                    Total: <strong className="text-[#d10a0a] font-bold">R$ {totalLiquido.toFixed(2).replace(".", ",")}</strong>
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {/* Opção 1: Pagamento Total */}
                  <button
                    type="button"
                    onClick={() => {
                      setTipoPagamento("total");
                      setIsDividido(false);
                      setCheckoutStep("payment_method");
                    }}
                    className={`p-5 rounded-xl border-2 text-left transition-all flex items-center justify-between group cursor-pointer ${
                      isLight
                        ? "bg-white border-slate-200 hover:border-green-500 hover:shadow-md hover:bg-green-50/20"
                        : "bg-black/60 border-white/15 hover:border-green-500 hover:bg-green-500/5"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-13 h-13 rounded-xl bg-green-500/15 text-green-500 border border-green-500/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <CheckCircle size={30} weight="fill" />
                      </div>
                      <div>
                        <h4 className={`font-oswald text-xl uppercase font-bold tracking-wide ${isLight ? "text-slate-900" : "text-white"}`}>
                          PAGAMENTO TOTAL
                        </h4>
                        <p className={`font-barlow text-xs ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                          Quitar valor integral de uma vez
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-oswald text-2xl font-bold text-green-500">
                        R$ {totalLiquido.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                  </button>

                  {/* Opção 2: Pagamento Parcial */}
                  <button
                    type="button"
                    onClick={() => {
                      setTipoPagamento("parcial");
                      setValorParcialInput("");
                      setCheckoutStep("parcial_valor");
                    }}
                    className={`p-5 rounded-xl border-2 text-left transition-all flex items-center justify-between group cursor-pointer ${
                      isLight
                        ? "bg-white border-slate-200 hover:border-[#d10a0a] hover:shadow-md hover:bg-indigo-50/20"
                        : "bg-black/60 border-white/15 hover:border-[#d10a0a] hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-13 h-13 rounded-xl bg-[#d10a0a]/15 text-[#d10a0a] border border-[#d10a0a]/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <ArrowsSplit size={30} weight="bold" />
                      </div>
                      <div>
                        <h4 className={`font-oswald text-xl uppercase font-bold tracking-wide ${isLight ? "text-slate-900" : "text-white"}`}>
                          PAGAMENTO PARCIAL
                        </h4>
                        <p className={`font-barlow text-xs ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                          Dividir em 2 formas (ex: Pix + Dinheiro)
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-oswald text-sm font-bold text-[#d10a0a] uppercase tracking-wider">
                        Dividir valor →
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              <button
                type="button"
                className={`w-full border uppercase font-oswald text-sm py-3 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                  isLight
                    ? "border-slate-300 text-slate-700 hover:bg-slate-100"
                    : "border-white/20 text-white hover:bg-white/5"
                }`}
                onClick={() => setCheckoutStep("initial")}
              >
                <ArrowLeft size={16} /> Voltar para Conferência
              </button>
            </div>
          )}

          {checkoutStep === "parcial_valor" && (
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <div className="text-center mb-5">
                  <span className={`text-[11px] font-oswald uppercase tracking-widest px-3 py-1 rounded-full ${isLight ? "bg-rose-100 text-[#d10a0a] font-bold" : "bg-[#d10a0a]/10 text-[#d10a0a]"}`}>
                    Pagamento Parcial • Etapa 1: Valor da 1ª Parcela
                  </span>
                  <h3 className={`font-oswald text-2xl uppercase tracking-wider font-bold mt-2 ${isLight ? "text-slate-900" : "text-white"}`}>
                    Digite o Valor a Pagar Agora
                  </h3>
                  <p className={`font-barlow text-xs mt-1 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                    Total da Comanda: <strong className="text-white font-bold font-oswald text-sm">R$ {totalLiquido.toFixed(2).replace(".", ",")}</strong>
                  </p>
                </div>

                {/* Input do valor parcial */}
                <div className={`p-5 rounded-xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-black/60 border-white/15"}`}>
                  <label className={`block font-oswald uppercase tracking-wider text-xs font-bold mb-2 ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                    Valor da 1ª Parcela (R$)
                  </label>
                  <div className="relative mb-3">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xl">R$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max={totalLiquido}
                      value={valorParcialInput}
                      onChange={(e) => setValorParcialInput(e.target.value)}
                      placeholder="0,00"
                      autoFocus
                      className={`w-full border-2 rounded-lg p-3.5 pl-12 font-oswald font-bold text-3xl outline-none transition-all ${
                        isLight
                          ? "bg-white text-slate-900 border-slate-300 focus:border-[#d10a0a]"
                          : "bg-black text-white border-white/20 focus:border-[#d10a0a]"
                      }`}
                    />
                  </div>

                  {/* Botões de Atalho */}
                  <div className="flex gap-2 mb-4">
                    <button
                      type="button"
                      onClick={() => setValorParcialInput((totalLiquido / 2).toFixed(2))}
                      className={`flex-1 py-1.5 px-3 rounded text-xs font-oswald uppercase tracking-wider font-bold border transition-colors ${
                        isLight
                          ? "bg-white border-slate-300 text-slate-700 hover:bg-indigo-50 hover:border-[#d10a0a]"
                          : "bg-white/5 border-white/15 text-gray-300 hover:bg-white/10 hover:border-white/30"
                      }`}
                    >
                      50% (R$ {(totalLiquido / 2).toFixed(2).replace(".", ",")})
                    </button>
                    {totalLiquido > 50 && (
                      <button
                        type="button"
                        onClick={() => setValorParcialInput("50.00")}
                        className={`py-1.5 px-3 rounded text-xs font-oswald uppercase tracking-wider font-bold border transition-colors ${
                          isLight
                            ? "bg-white border-slate-300 text-slate-700 hover:bg-indigo-50 hover:border-[#d10a0a]"
                            : "bg-white/5 border-white/15 text-gray-300 hover:bg-white/10 hover:border-white/30"
                        }`}
                      >
                        R$ 50,00
                      </button>
                    )}
                    {totalLiquido > 100 && (
                      <button
                        type="button"
                        onClick={() => setValorParcialInput("100.00")}
                        className={`py-1.5 px-3 rounded text-xs font-oswald uppercase tracking-wider font-bold border transition-colors ${
                          isLight
                            ? "bg-white border-slate-300 text-slate-700 hover:bg-indigo-50 hover:border-[#d10a0a]"
                            : "bg-white/5 border-white/15 text-gray-300 hover:bg-white/10 hover:border-white/30"
                        }`}
                      >
                        R$ 100,00
                      </button>
                    )}
                  </div>

                  {/* Previsão de cálculo */}
                  {(() => {
                    const parsedVal = Math.max(0, Number(valorParcialInput) || 0);
                    const diff = Number((totalLiquido - parsedVal).toFixed(2));
                    const isValido = parsedVal > 0 && parsedVal < totalLiquido;
                    const isMaiorOuIgual = parsedVal >= totalLiquido && parsedVal > 0;

                    if (isMaiorOuIgual) {
                      return (
                        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-400 text-xs font-barlow">
                          ⚠️ O valor parcial deve ser <strong>menor</strong> que o total (R$ {totalLiquido.toFixed(2).replace(".", ",")}). Para quitar tudo, volte e escolha <strong>Pagamento Total</strong>.
                        </div>
                      );
                    }

                    if (parsedVal > 0 && isValido) {
                      return (
                        <div className={`p-3 rounded-lg border text-xs font-barlow space-y-1.5 ${
                          isLight ? "bg-white border-slate-200 text-slate-700" : "bg-black/40 border-white/10 text-gray-300"
                        }`}>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-400">1ª Parcela a Pagar Agora:</span>
                            <strong className={`${isLight ? "text-slate-900" : "text-white"} font-oswald text-sm`}>R$ {parsedVal.toFixed(2).replace(".", ",")}</strong>
                          </div>
                          <div className="flex justify-between items-center pt-1 border-t border-white/10">
                            <span className="text-[#d10a0a] font-bold">Valor Restante a Pagar em Seguida:</span>
                            <strong className="text-[#d10a0a] font-oswald text-base">R$ {diff.toFixed(2).replace(".", ",")}</strong>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <p className={`text-xs font-barlow ${isLight ? "text-slate-400" : "text-gray-500"}`}>
                        Digite o valor que o cliente vai pagar nesta primeira parcela.
                      </p>
                    );
                  })()}
                </div>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  className={`border uppercase font-oswald text-sm py-3 px-5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                    isLight
                      ? "border-slate-300 text-slate-700 hover:bg-slate-100"
                      : "border-white/20 text-white hover:bg-white/5"
                  }`}
                  onClick={() => setCheckoutStep("tipo_pagamento")}
                >
                  <ArrowLeft size={16} /> Voltar
                </button>
                <button
                  type="button"
                  disabled={
                    !(Number(valorParcialInput) > 0 && Number(valorParcialInput) < totalLiquido)
                  }
                  onClick={() => {
                    const parsedVal = Number(valorParcialInput);
                    setSplitValor1(parsedVal);
                    setSplitValor2(Number((totalLiquido - parsedVal).toFixed(2)));
                    setCheckoutStep("parcial_forma1");
                  }}
                  className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-base uppercase py-3.5 rounded-lg tracking-wider transition-all disabled:opacity-30 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  Avançar para Formas de Pagamento <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {checkoutStep === "parcial_forma1" && (
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <div className="text-center mb-5">
                  <span className={`text-[11px] font-oswald uppercase tracking-widest px-3 py-1 rounded-full ${isLight ? "bg-rose-100 text-[#d10a0a] font-bold" : "bg-[#d10a0a]/10 text-[#d10a0a]"}`}>
                    Pagamento Parcial • Etapa 2: Forma da 1ª Parcela
                  </span>
                  <h3 className={`font-oswald text-2xl uppercase tracking-wider font-bold mt-2 ${isLight ? "text-slate-900" : "text-white"}`}>
                    Forma de Pgto da 1ª Parcela
                  </h3>
                  <div className="mt-2 inline-flex items-center gap-2 bg-[#d10a0a]/15 border border-[#d10a0a]/30 px-3 py-1 rounded-lg">
                    <span className="text-xs text-gray-300 font-barlow">Valor a pagar agora:</span>
                    <strong className="text-lg font-oswald font-bold text-[#d10a0a]">
                      R$ {Number(splitValor1 || 0).toFixed(2).replace(".", ",")}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  {pagamentosAceitos.map((pg) => {
                    let IconComponent = Bank;
                    const pgLow = (pg || "").toString().toLowerCase();

                    if (pgLow.includes("dinheiro")) {
                      IconComponent = Money;
                    } else if (pgLow.includes("pix")) {
                      IconComponent = Bank;
                    } else {
                      IconComponent = CreditCard;
                    }

                    return (
                      <button
                        key={`parcial1_${pg}`}
                        type="button"
                        onClick={() => {
                          setSplitForma1(String(pg));
                          setCheckoutStep("parcial_restante");
                        }}
                        className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2.5 transition-all group ${
                          isLight
                            ? "bg-white border-slate-200 text-slate-800 hover:border-[#d10a0a] hover:shadow-md"
                            : "bg-black border-white/15 text-white hover:border-[#d10a0a] hover:bg-white/5"
                        }`}
                      >
                        <IconComponent
                          size={32}
                          className="group-hover:scale-110 transition-transform text-[#d10a0a]"
                          weight={
                            pgLow.includes("crédito") || pgLow.includes("credito")
                              ? "fill"
                              : "regular"
                          }
                        />
                        <span className="font-oswald uppercase tracking-widest text-sm font-bold">
                          {String(pg)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                className={`w-full border uppercase font-oswald text-sm py-3 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                  isLight
                    ? "border-slate-300 text-slate-700 hover:bg-slate-100"
                    : "border-white/20 text-white hover:bg-white/5"
                }`}
                onClick={() => setCheckoutStep("parcial_valor")}
              >
                <ArrowLeft size={16} /> Voltar para Alterar Valor
              </button>
            </div>
          )}

          {checkoutStep === "parcial_restante" && (
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <div className="text-center mb-4">
                  <span className={`text-[11px] font-oswald uppercase tracking-widest px-3 py-1 rounded-full ${isLight ? "bg-rose-100 text-[#d10a0a] font-bold" : "bg-[#d10a0a]/10 text-[#d10a0a]"}`}>
                    Pagamento Parcial • Etapa Final: Quitação do Saldo
                  </span>
                  <h3 className={`font-oswald text-2xl uppercase tracking-wider font-bold mt-2 ${isLight ? "text-slate-900" : "text-white"}`}>
                    Pagar o Valor Restante
                  </h3>
                </div>

                {/* Card de resumo da 1ª parte já definida */}
                <div className={`p-3.5 rounded-lg border mb-3 flex justify-between items-center ${
                  isLight ? "bg-green-50 border-green-200" : "bg-green-500/10 border-green-500/30"
                }`}>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center font-bold">
                      ✓
                    </div>
                    <div>
                      <span className="text-[10px] font-oswald uppercase tracking-wider text-green-600 block font-bold">
                        1ª Parcela Registrada
                      </span>
                      <strong className={`font-oswald text-sm ${isLight ? "text-slate-900" : "text-white"}`}>
                        R$ {Number(splitValor1 || 0).toFixed(2).replace(".", ",")} no {splitForma1}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutStep("parcial_forma1")}
                    className="text-xs font-barlow text-gray-400 hover:text-[#d10a0a] underline"
                  >
                    Alterar
                  </button>
                </div>

                {/* Card de Destaque: VALOR RESTANTE DO TOTAL DA COMANDA */}
                <div className={`p-4 rounded-xl border-2 text-center mb-4 shadow-lg ${
                  isLight
                    ? "bg-indigo-50/50 border-[#d10a0a]"
                    : "bg-black/70 border-[#d10a0a]/60"
                }`}>
                  <span className="text-[11px] font-oswald uppercase tracking-widest text-[#d10a0a] font-bold block mb-1">
                    VALOR RESTANTE DO TOTAL DA COMANDA
                  </span>
                  <strong className="font-oswald font-bold text-4xl text-[#d10a0a] block tracking-wide">
                    R$ {Number(splitValor2 || 0).toFixed(2).replace(".", ",")}
                  </strong>
                  <span className={`text-[11px] font-barlow block mt-1 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                    Calculado: Total (R$ {totalLiquido.toFixed(2).replace(".", ",")}) - 1ª Parcela (R$ {Number(splitValor1 || 0).toFixed(2).replace(".", ",")})
                  </span>
                </div>

                <p className={`font-oswald text-xs uppercase tracking-wider text-center mb-3 font-bold ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                  Selecione a Forma de Pagamento do Valor Restante:
                </p>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  {pagamentosAceitos.map((pg) => {
                    let IconComponent = Bank;
                    const pgLow = (pg || "").toString().toLowerCase();

                    if (pgLow.includes("dinheiro")) {
                      IconComponent = Money;
                    } else if (pgLow.includes("pix")) {
                      IconComponent = Bank;
                    } else {
                      IconComponent = CreditCard;
                    }

                    return (
                      <button
                        key={`parcial2_${pg}`}
                        type="button"
                        onClick={() => {
                          setSplitForma2(String(pg));
                          setFormaPgto("Dividido");
                          setIsDividido(true);
                          setAskDiscount(false);
                          setDesconto(0);
                          setCheckoutStep("ready");
                        }}
                        className={`p-3.5 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all group ${
                          isLight
                            ? "bg-white border-slate-200 text-slate-800 hover:border-[#00bdae] hover:shadow-md"
                            : "bg-black border-white/15 text-white hover:border-[#00bdae] hover:bg-white/5"
                        }`}
                      >
                        <IconComponent
                          size={28}
                          className="group-hover:scale-110 transition-transform text-[#00bdae]"
                          weight={
                            pgLow.includes("crédito") || pgLow.includes("credito")
                              ? "fill"
                              : "regular"
                          }
                        />
                        <span className="font-oswald uppercase tracking-wider text-xs font-bold">
                          {String(pg)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                className={`w-full border uppercase font-oswald text-sm py-3 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                  isLight
                    ? "border-slate-300 text-slate-700 hover:bg-slate-100"
                    : "border-white/20 text-white hover:bg-white/5"
                }`}
                onClick={() => setCheckoutStep("parcial_forma1")}
              >
                <ArrowLeft size={16} /> Voltar para 1ª Forma
              </button>
            </div>
          )}

          {checkoutStep === "payment_method" && (
            <div className="flex-1 flex flex-col">
              <h3 className={`font-oswald text-xl uppercase tracking-widest mb-4 text-center ${isLight ? "text-slate-900" : "text-white"}`}>

                Selecione a Forma de Pagamento
              </h3>

              {/* Botões de Seleção de Modo: 1 Forma ou 2 Formas */}
              <div className={`flex p-1.5 rounded-lg border mb-6 ${isLight ? "bg-slate-100 border-slate-200" : "bg-black/60 border-white/15"}`}>

                <button
                  type="button"
                  onClick={() => setIsDividido(false)}
                  className={`flex-1 py-3 px-4 rounded font-oswald text-sm md:text-base uppercase tracking-wider font-bold transition-all flex items-center justify-center gap-2 ${
                    !isDividido
                      ? (isLight ? "bg-white text-slate-900 shadow-md border border-slate-200" : "bg-white text-black shadow-lg")
                      : (isLight ? "text-slate-600 hover:text-slate-900 hover:bg-slate-200" : "text-gray-400 hover:text-white hover:bg-white/5")
                  }`}
                >
                  <CreditCard size={18} />
                  1 Forma de Pagamento
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsDividido(true);
                    const half = Number((totalLiquido / 2).toFixed(2));
                    setSplitValor1(half);
                    setSplitValor2(Number((totalLiquido - half).toFixed(2)));
                    if (!splitForma1) setSplitForma1(pagamentosAceitos[0] || "Dinheiro");
                    if (!splitForma2) setSplitForma2(pagamentosAceitos[1] || "Pix");
                  }}
                  className={`flex-1 py-3 px-4 rounded font-oswald text-sm md:text-base uppercase tracking-wider font-bold transition-all flex items-center justify-center gap-2 ${
                    isDividido
                      ? "bg-[#d10a0a] text-white shadow-[0_0_15px_rgba(209,10,10,0.4)]"
                      : "text-[#d10a0a] border border-[#d10a0a]/30 hover:bg-[#d10a0a]/10"
                  }`}
                >
                  <Receipt size={18} />
                  💳 2 Formas de Pagamento
                </button>
              </div>

              {!isDividido ? (
                <>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    {pagamentosAceitos.map((pg) => {
                      let IconComponent = Bank;
                      let activeColor = "border-white text-white bg-white/10";
                      const pgLow = (pg || "").toString().toLowerCase();

                      if (pgLow.includes("dinheiro")) {
                        IconComponent = Money;
                        activeColor =
                          "border-green-500 text-green-500 bg-green-500/10";
                      } else if (pgLow.includes("pix")) {
                        activeColor =
                          "border-[#00bdae] text-[#00bdae] bg-[#00bdae]/10";
                      } else if (
                        pgLow.includes("débito") ||
                        pgLow.includes("debito")
                      ) {
                        IconComponent = CreditCard;
                        activeColor =
                          "border-blue-500 text-blue-500 bg-blue-500/10";
                      } else if (
                        pgLow.includes("crédito") ||
                        pgLow.includes("credito")
                      ) {
                        IconComponent = CreditCard;
                        activeColor =
                          "border-purple-500 text-purple-500 bg-purple-500/10";
                      } else {
                        IconComponent = CreditCard;
                        activeColor =
                          "border-[#d10a0a] text-[#d10a0a] bg-[#d10a0a]/10";
                      }

                      return (
                        <button
                          key={String(pg)}
                          onClick={() => {
                            setFormaPgto(String(pg));
                            setIsDividido(false);
                            setAskDiscount(false);
                            setDesconto(0);
                            setCheckoutStep("ready");
                          }}
                          className={`border p-4 rounded flex flex-col items-center justify-center gap-2 transition-colors ${formaPgto === String(pg) && !isDividido ? activeColor : (isLight ? "bg-white border-slate-200 text-slate-800 hover:border-[#d10a0a] hover:bg-indigo-50/30 shadow-sm" : "bg-black border-white/10 text-white hover:border-gray-300")}`}
                        >
                          <IconComponent
                            size={32}
                            weight={
                              pgLow.includes("crédito") || pgLow.includes("credito")
                                ? "fill"
                                : "regular"
                            }
                          />
                          <span className="font-oswald uppercase tracking-widest">
                            {String(pg)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className={`mt-auto p-4 rounded border flex justify-between items-center flex-wrap gap-2 ${isLight ? "bg-indigo-50/50 border-[#d10a0a]/30 text-slate-800" : "bg-white/5 border-[#d10a0a]/30 text-white"}`}>

                    <div>
                      <span className={`font-oswald font-bold uppercase text-xs block ${isLight ? "text-slate-900" : "text-white"}`}>
                        Cliente quer pagar em 2 formas?
                      </span>
                      <span className={`font-barlow text-xs ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                        Divida em Dinheiro + Pix, Cartão + Dinheiro, etc.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDividido(true);
                        const half = Number((totalLiquido / 2).toFixed(2));
                        setSplitValor1(half);
                        setSplitValor2(Number((totalLiquido - half).toFixed(2)));
                        if (!splitForma1) setSplitForma1(pagamentosAceitos[0] || "Dinheiro");
                        if (!splitForma2) setSplitForma2(pagamentosAceitos[1] || "Pix");
                      }}
                      className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase text-xs px-4 py-2.5 rounded tracking-wider transition-colors shadow-md flex items-center gap-1.5 cursor-pointer"
                    >
                      <Receipt size={16} />
                      Dividir em 2 Formas →
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4 mb-auto overflow-y-auto max-h-[50vh] pr-1">
                  <div className={`border rounded-lg p-3 flex justify-between items-center ${
                    isLight ? "bg-white border-slate-200 text-slate-800" : "bg-white/5 border-white/10 text-white"
                  }`}>
                    <div>
                      <span className={`text-[11px] font-oswald uppercase block tracking-wider ${isLight ? "text-slate-400" : "text-gray-400"}`}>Total a Pagar</span>
                      <strong className={`text-2xl font-oswald ${isLight ? "text-slate-900" : "text-white"}`}>R$ {totalLiquido.toFixed(2).replace(".", ",")}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const half = Number((totalLiquido / 2).toFixed(2));
                        setSplitValor1(half);
                        setSplitValor2(Number((totalLiquido - half).toFixed(2)));
                      }}
                      className={`font-oswald text-xs uppercase px-3 py-1.5 rounded tracking-wider border transition-colors ${
                        isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300" : "bg-white/10 hover:bg-white/20 text-white border-white/20"
                      }`}
                    >
                      Dividir 50% / 50%
                    </button>
                  </div>

                  {/* 1ª Forma */}
                  <div className={`border rounded-lg p-3.5 ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-black border-white/15"
                  }`}>
                    <div className="flex justify-between items-center mb-2">
                      <label className="font-oswald text-xs uppercase text-[#d10a0a] tracking-widest font-bold flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-[#d10a0a] text-white flex items-center justify-center font-bold text-xs">1</span>
                        1ª Forma de Pagamento
                      </label>
                      <span className={`font-oswald text-xs ${isLight ? "text-slate-600 font-bold" : "text-gray-300"}`}>R$ {Number(splitValor1 || 0).toFixed(2).replace(".", ",")}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 mb-2.5">
                      {pagamentosAceitos.map((pg) => {
                        const isSel = splitForma1 === String(pg);
                        return (
                          <button
                            key={`split1_${pg}`}
                            type="button"
                            onClick={() => setSplitForma1(String(pg))}
                            className={`py-2 px-1 text-center font-oswald uppercase text-[11px] rounded border transition-all ${
                              isSel
                                ? "bg-[#d10a0a] text-white font-bold border-[#d10a0a] shadow"
                                : isLight
                                  ? "bg-white text-slate-700 border-slate-300 hover:bg-indigo-50 hover:border-[#d10a0a]"
                                  : "bg-white/5 text-gray-300 border-white/10 hover:border-white/30"
                            }`}
                          >
                            {String(pg)}
                          </button>
                        );
                      })}
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">R$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={splitValor1 === 0 ? "" : splitValor1}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setSplitValor1(val);
                          setSplitValor2(Math.max(0, Number((totalLiquido - val).toFixed(2))));
                        }}
                        placeholder="0,00"
                        className={`w-full border rounded p-2.5 pl-10 font-oswald font-bold text-lg outline-none ${
                          isLight
                            ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]"
                            : "bg-[#111] border-white/20 text-white focus:border-[#d10a0a]"
                        }`}
                      />
                    </div>
                  </div>

                  {/* 2ª Forma */}
                  <div className={`border rounded-lg p-3.5 ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-black border-white/15"
                  }`}>
                    <div className="flex justify-between items-center mb-2">
                      <label className="font-oswald text-xs uppercase text-[#00bdae] tracking-widest font-bold flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-[#00bdae] text-black flex items-center justify-center font-bold text-xs">2</span>
                        2ª Forma de Pagamento
                      </label>
                      <span className={`font-oswald text-xs ${isLight ? "text-slate-600 font-bold" : "text-gray-300"}`}>R$ {Number(splitValor2 || 0).toFixed(2).replace(".", ",")}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 mb-2.5">
                      {pagamentosAceitos.map((pg) => {
                        const isSel = splitForma2 === String(pg);
                        return (
                          <button
                            key={`split2_${pg}`}
                            type="button"
                            onClick={() => setSplitForma2(String(pg))}
                            className={`py-2 px-1 text-center font-oswald uppercase text-[11px] rounded border transition-all ${
                              isSel
                                ? "bg-[#00bdae] text-black font-bold border-[#00bdae] shadow"
                                : isLight
                                  ? "bg-white text-slate-700 border-slate-300 hover:bg-teal-50 hover:border-[#00bdae]"
                                  : "bg-white/5 text-gray-300 border-white/10 hover:border-white/30"
                            }`}
                          >
                            {String(pg)}
                          </button>
                        );
                      })}
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">R$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={splitValor2 === 0 ? "" : splitValor2}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setSplitValor2(val);
                          setSplitValor1(Math.max(0, Number((totalLiquido - val).toFixed(2))));
                        }}
                        placeholder="0,00"
                        className={`w-full border rounded p-2.5 pl-10 font-oswald font-bold text-lg outline-none ${
                          isLight
                            ? "bg-white border-slate-300 text-slate-900 focus:border-[#00bdae]"
                            : "bg-[#111] border-white/20 text-white focus:border-[#00bdae]"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Validação de soma */}
                  {(() => {
                    const soma = Number((Number(splitValor1 || 0) + Number(splitValor2 || 0)).toFixed(2));
                    const diff = Number((totalLiquido - soma).toFixed(2));
                    const isExato = Math.abs(diff) < 0.01 && splitValor1 > 0 && splitValor2 > 0;

                    return (
                      <div className={`p-3 rounded border text-xs font-oswald uppercase tracking-wider flex justify-between items-center ${
                        isExato 
                          ? "bg-green-500/10 border-green-500/40 text-green-400" 
                          : "bg-red-500/10 border-red-500/40 text-red-400"
                      }`}>
                        <span>Soma: R$ {soma.toFixed(2).replace(".", ",")}</span>
                        {isExato ? (
                          <span className="font-bold">✓ Total conferido</span>
                        ) : (
                          <span>Diferença: R$ {diff.toFixed(2).replace(".", ",")}</span>
                        )}
                      </div>
                    );
                  })()}

                  <button
                    type="button"
                    disabled={
                      Math.abs((Number(splitValor1 || 0) + Number(splitValor2 || 0)) - totalLiquido) >= 0.01 ||
                      Number(splitValor1 || 0) <= 0 ||
                      Number(splitValor2 || 0) <= 0 ||
                      !splitForma1 ||
                      !splitForma2
                    }
                    onClick={() => {
                      setFormaPgto("Dividido");
                      setAskDiscount(false);
                      setDesconto(0);
                      setCheckoutStep("ready");
                    }}
                    className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-lg uppercase py-3.5 rounded tracking-wider transition-colors disabled:opacity-30 disabled:cursor-not-allowed shadow-lg cursor-pointer"
                  >
                    Confirmar as 2 Formas Selecionadas →
                  </button>
                </div>
              )}

              <button
                className={`w-full border uppercase font-oswald text-sm mt-4 py-3 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                  isLight ? "border-slate-300 text-slate-700 hover:bg-slate-100" : "border-white/20 text-white hover:bg-white/5"
                }`}
                onClick={() => {
                  setCheckoutStep("tipo_pagamento");
                  setFormaPgto("");
                  setIsDividido(false);
                }}
              >
                <ArrowLeft size={16} /> Voltar para Escolha de Pagamento
              </button>
            </div>
          )}

          {checkoutStep === "discount" && (
            <div className="flex-1 flex flex-col items-center justify-center">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6 text-center">
                Aplicar Desconto?
              </h3>
              {askDiscount === null && (
                <div className="flex gap-4 w-full">
                  <button
                    onClick={() => setAskDiscount(true)}
                    className={`flex-1 p-6 rounded font-oswald text-lg uppercase transition-colors border ${isLight ? "border-slate-300 text-slate-800 hover:border-[#d10a0a] hover:bg-indigo-50 bg-white" : "border-white/20 hover:border-[#d10a0a] hover:bg-[#d10a0a]/10 text-white"}`}
                  >
                    Sim
                  </button>
                  <button
                    onClick={() => {
                      setAskDiscount(false);
                      setDesconto(0);
                      setCheckoutStep("ready");
                    }}
                    className={`flex-1 p-6 rounded font-oswald text-lg uppercase transition-colors border ${isLight ? "bg-white border-slate-300 text-slate-800 hover:border-[#d10a0a] hover:bg-indigo-50 shadow-sm" : "bg-black border-white/20 hover:border-[#d10a0a] hover:bg-[#d10a0a]/10 text-white"}`}
                  >
                    Não
                  </button>
                </div>
              )}

              {askDiscount === true && (
                <div className="w-full animate-fade-in">
                  <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">
                    Valor do Desconto (R$)
                  </label>
                  <input
                    type="number"
                    value={desconto === 0 ? "" : desconto}
                    onChange={(e) => setDesconto(Number(e.target.value) || 0)}
                    className={`w-full p-4 font-oswald md:font-alfa font-bold text-2xl outline-none rounded mb-6 border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-black border-white/20 text-white focus:border-[#d10a0a]"}`}
                    placeholder="0.00"
                  />
                  <button
                    onClick={() => setCheckoutStep("ready")}
                    className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-xl uppercase py-4 rounded transition-colors cursor-pointer shadow-md"
                  >
                    Confirmar Desconto
                  </button>
                </div>
              )}

              <button
                className={`w-full uppercase font-oswald text-sm mt-8 py-4 rounded transition-colors border ${isLight ? "border-slate-300 text-slate-700 hover:bg-slate-100" : "border-white/20 text-white hover:bg-white/5"}`}
                onClick={() => {
                  setAskDiscount(null);
                  setDesconto(0);
                  setCheckoutStep("payment_method");
                }}
              >
                Voltar
              </button>
            </div>
          )}

          {checkoutStep === "ready" && (
            <div className="flex-1 flex flex-col">
              <h3 className={`font-oswald text-xl uppercase tracking-widest mb-6 text-center ${
                isLight ? "text-slate-900" : "text-white"
              }`}>
                Resumo do Pagamento
              </h3>
              <div className={`flex-1 rounded-xl p-6 border ${
                isLight ? "bg-slate-50 border-slate-200" : "bg-black border-white/10"
              }`}>
                <div className={`flex justify-between items-center mb-4 pb-4 border-b ${
                  isLight ? "border-slate-200" : "border-white/10"
                }`}>
                  <span className={`font-barlow ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                    Total Bruto Conferido:
                  </span>
                  <span className={`font-barlow font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
                    R$ {totalBruto.toFixed(2).replace(".", ",")}
                  </span>
                </div>
                <div className={`mb-4 pb-4 border-b ${isLight ? "border-slate-200" : "border-white/10"}`}>
                  <div className="flex justify-between items-center">
                    <span className={`font-barlow ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                      Forma de Pgto:
                    </span>
                    <span className={`font-oswald uppercase tracking-widest font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
                      {isDividido || formaPgto === "Dividido"
                        ? (tipoPagamento === "parcial" ? "PAGAMENTO PARCIAL (2 FORMAS)" : "2 FORMAS (DIVIDIDO)")
                        : formaPgto}
                    </span>
                  </div>
                  {(isDividido || formaPgto === "Dividido") && (
                    <div className={`rounded-lg p-3 mt-3 space-y-2 font-barlow text-xs ${
                      isLight ? "bg-white border border-slate-200 text-slate-700 shadow-sm" : "bg-white/5 text-gray-300"
                    }`}>
                      <div className="flex justify-between items-center">
                        <span className="text-[#d10a0a] font-bold">1ª Parcela ({splitForma1}):</span>
                        <strong className={`font-oswald text-sm ${isLight ? "text-slate-900" : "text-white"}`}>
                          R$ {Number(splitValor1 || 0).toFixed(2).replace(".", ",")}
                        </strong>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[#00bdae] font-bold">{tipoPagamento === "parcial" ? "Valor Restante" : "2ª Parcela"} ({splitForma2}):</span>
                        <strong className={`font-oswald text-sm ${isLight ? "text-slate-900" : "text-white"}`}>
                          R$ {Number(splitValor2 || 0).toFixed(2).replace(".", ",")}
                        </strong>
                      </div>
                    </div>
                  )}
                </div>

                {/* Linha Desconto */}
                <div className={`mb-4 pb-4 border-b ${isLight ? "border-slate-200" : "border-white/10"}`}>
                  <div className="flex justify-between items-center gap-3">
                    <span className={`font-barlow font-medium ${isLight ? "text-slate-600" : "text-gray-300"}`}>
                      Desconto:
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="relative flex items-center">
                        <span className={`absolute left-3 text-xs font-bold pointer-events-none ${
                          isLight ? "text-slate-400" : "text-gray-500"
                        }`}>
                          R$
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0,00"
                          value={inputDesconto}
                          onChange={(e) => setInputDesconto(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAplicarDesconto();
                            }
                          }}
                          className={`w-32 pl-9 pr-3 py-2 text-right font-oswald font-bold text-base rounded border outline-none transition-colors ${
                            isLight
                              ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]"
                              : "bg-black border-white/20 text-white focus:border-[#d10a0a]"
                          }`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAplicarDesconto}
                        className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald uppercase text-sm font-bold px-4 py-2 rounded transition-colors shadow cursor-pointer active:scale-95"
                      >
                        OK
                      </button>
                      {desconto > 0 && (
                        <button
                          type="button"
                          onClick={handleLimparDesconto}
                          title="Remover desconto"
                          className={`text-xs px-2.5 py-2 rounded border font-barlow transition-colors cursor-pointer ${
                            isLight
                              ? "border-slate-300 text-slate-500 hover:text-red-500 hover:border-red-300 bg-white"
                              : "border-white/20 text-gray-400 hover:text-red-400 hover:border-red-400 bg-white/5"
                          }`}
                        >
                          Limpar
                        </button>
                      )}
                    </div>
                  </div>
                  {desconto > 0 && (
                    <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-dashed border-[#d10a0a]/30 text-xs font-barlow text-[#d10a0a]">
                      <span>Desconto Aplicado:</span>
                      <span className="font-bold font-oswald text-base">
                        - R$ {desconto.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center pt-2">
                  <span className={`font-oswald md:font-alfa font-bold text-xl ${isLight ? "text-slate-900" : "text-white"}`}>
                    Total a Pagar:
                  </span>
                  <span className="font-oswald md:font-alfa font-bold text-3xl text-green-500">
                    R$ {totalLiquido.toFixed(2).replace(".", ",")}
                  </span>
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  className={`border px-6 rounded-lg font-oswald uppercase text-sm w-36 transition-colors ${
                    isLight ? "border-slate-300 text-slate-700 hover:bg-slate-100" : "border-white/20 text-white hover:bg-white/5"
                  }`}
                  onClick={() => {
                    if (tipoPagamento === "parcial") {
                      setCheckoutStep("parcial_restante");
                    } else {
                      setCheckoutStep("payment_method");
                    }
                  }}
                >
                  Voltar
                </button>
                <button
                  onClick={handleFinalizar}
                  className={`flex-1 font-oswald font-bold text-xl uppercase py-5 rounded transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                    isBateVoltaActive
                      ? "bg-cyan-500 hover:bg-cyan-400 text-black shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                      : "bg-[#d10a0a] hover:bg-[#b00808] text-white"
                  }`}
                  disabled={loading || !formaPgto}
                >
                  {loading
                    ? "Processando..."
                    : isBateVoltaActive
                    ? `FECHAR BATE E VOLTA (R$ ${totalLiquido.toFixed(2).replace(".", ",")})`
                    : (desconto > 0 ? `FECHAR COMANDA (R$ ${totalLiquido.toFixed(2).replace(".", ",")})` : "FECHAR COMANDA")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {finished && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-4">
          <div className={`border rounded-xl p-8 w-full max-w-md flex flex-col items-center shadow-2xl relative transition-all ${
            isLight ? "bg-white border-slate-200" : "bg-[#111] border-white/10"
          }`}>
            <div className="w-20 h-20 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center mb-6">
              <Receipt size={40} weight="fill" />
            </div>
            <h2 className="font-oswald md:font-alfa font-bold text-3xl text-green-500 uppercase tracking-wider mb-2 text-center text-shadow-glow">
              Finalizado!
            </h2>
            <p className={`font-barlow mb-4 text-center text-sm ${isLight ? "text-slate-600" : "text-gray-400"}`}>
              O armário <strong className={isLight ? "text-slate-900" : "text-white"}>{comanda?.armarioNumero}</strong> já está livre novamente.
            </p>

            {/* Confirmação do Envio Automático por E-mail */}
            {comanda?.clienteEmail ? (
              <div className={`w-full p-3.5 rounded-lg mb-4 flex items-center gap-3 border ${
                isLight ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              }`}>
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <EnvelopeSimple size={20} weight="fill" className="text-emerald-500" />
                </div>
                <div className="text-left font-barlow text-xs leading-tight">
                  <p className="font-oswald uppercase tracking-wider font-bold text-emerald-600 text-[11px] mb-0.5">
                    Comprovante Enviado por E-mail
                  </p>
                  <p className={`truncate max-w-[270px] ${isLight ? "text-slate-600" : "text-gray-300"}`}>
                    Disparado automaticamente para <strong>{comanda.clienteEmail}</strong>
                  </p>
                </div>
              </div>
            ) : (
              <div className={`w-full p-3.5 rounded-lg mb-4 flex items-center gap-3 border ${
                isLight ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-amber-500/10 border-amber-500/30 text-amber-300"
              }`}>
                <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
                  <EnvelopeSimple size={20} className="text-amber-500" />
                </div>
                <div className="text-left font-barlow text-xs leading-tight">
                  <p className="font-oswald uppercase tracking-wider font-bold text-amber-600 text-[11px] mb-0.5">
                    Sem e-mail cadastrado
                  </p>
                  <p className={isLight ? "text-slate-600" : "text-gray-400"}>
                    Envie o comprovante para o cliente pelo WhatsApp abaixo.
                  </p>
                </div>
              </div>
            )}

            <div className={`w-full border p-4 rounded-lg mb-6 ${
              isLight ? "bg-slate-50 border-slate-200" : "bg-black border-white/10"
            }`}>
              <label className={`font-oswald text-xs uppercase tracking-widest block mb-2 font-bold ${
                isLight ? "text-slate-700" : "text-gray-400"
              }`}>
                WhatsApp do Cliente
              </label>
              <input
                type="text"
                value={whatsappMsg}
                onChange={(e) => setWhatsappMsg(formatPhone(e.target.value))}
                placeholder="(11) 98029-5452"
                className={`w-full border p-3 rounded outline-none font-barlow text-sm transition-colors ${
                  isLight
                    ? "bg-white border-slate-300 text-slate-800 focus:border-green-500"
                    : "bg-[#111] border-white/20 text-white focus:border-green-500"
                }`}
              />
              <button
                onClick={sendWhatsapp}
                className="w-full mt-3 flex items-center justify-center gap-2 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-black font-oswald uppercase tracking-widest py-3 rounded transition-colors border border-green-500/50 cursor-pointer font-bold"
              >
                Enviar Comprovante por WhatsApp
              </button>
            </div>

            {isBateVoltaActive ? (
              <div className="w-full flex flex-col gap-3">
                <div className="bg-cyan-500/10 border border-cyan-500/40 p-4 rounded-lg text-center">
                  <span className="font-oswald text-cyan-400 font-bold uppercase tracking-wider text-base block mb-1">
                    Comanda e Armário Mantidos Reservados!
                  </span>
                  <p className="font-barlow text-xs text-gray-300">
                    O acerto de bate e volta foi registrado. Entrada e consumo foram baixados e zerados para <strong>{comanda?.clienteNome}</strong>, sem duplicar o cadastro.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setFinished(false);
                    if (setIsBateVoltaMode) setIsBateVoltaMode(false);
                    setLocalBateVolta(false);
                    setActiveTab("consumo");
                  }}
                  className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-oswald font-bold text-xl uppercase py-4 rounded transition-colors cursor-pointer shadow-lg shadow-[0_0_15px_rgba(6,182,212,0.35)]"
                >
                  Voltar para Comanda Reservada
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setActiveComandaId(null);
                  setFinished(false);
                  setActiveTab("entrada");
                }}
                className="w-full bg-[#d10a0a] text-white font-oswald font-bold text-xl uppercase py-4 rounded hover:bg-[#b00808] transition-colors cursor-pointer"
              >
                Concluir
              </button>
            )}
          </div>
        </div>
      )}

      {show24hAlert && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-fade-in">
          <div className={`border border-red-500/30 rounded-lg p-6 w-full max-w-2xl flex flex-col shadow-2xl relative ${isLight ? "bg-white text-slate-900" : "bg-[#0f0f0f] text-white"}`}>

            <div className="flex items-center gap-4 border-b border-white/10 pb-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center animate-pulse shrink-0">
                <Receipt size={24} className="text-red-500" />
              </div>
              <div>
                <h2 className="font-oswald font-bold text-xl text-red-500 uppercase tracking-wider">
                  Prazo de Fechamento Expirado!
                </h2>
                <p className="font-barlow text-gray-400 text-xs">
                  O prazo para fechamento de caixa é de até {tempoLimiteHoras}h após o horário final do evento do dia.
                </p>
              </div>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 p-3.5 rounded font-barlow text-xs mb-4 text-gray-200">
              <p className="mb-1 font-semibold text-red-300">
                ⚠️ Não é permitido o fechamento manual de caixa no dia posterior.
              </p>
              <p>
                Como o prazo limite de {tempoLimiteHoras}h após o término do evento expirou, este caixa é fechado automaticamente pelo <strong>SISTEMA</strong>, que gera o respectivo relatório com a observação regulamentar.
              </p>
            </div>
            <h3 className="font-oswald text-xs uppercase tracking-widest text-[#d10a0a] mb-2">
              Comandas do Turno ({comandasAbertas.length} em aberto)
            </h3>
            
            <div className={`flex-1 overflow-y-auto max-h-[30vh] border rounded p-2 custom-scrollbar mb-4 ${isLight ? "bg-slate-50 border-slate-200" : "border-white/10 bg-black/50"}`}>

              {comandasAbertas.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {comandasAbertas.map((c) => {
                    const cSubtotal =
                      Number(
                        c.itens?.reduce(
                          (acc: number, item: any) =>
                            acc +
                            Number(item.preco || 0) * Number(item.qtd || 1),
                          0,
                        ),
                      ) || 0;
                    const isReserved = c.status === "reservado";
                    
                    return (
                      <div
                        key={c.id}
                        className={`flex justify-between items-center p-3 rounded transition-colors gap-4 text-left border ${isLight ? "bg-white border-slate-200 hover:border-[#d10a0a]/50 shadow-sm" : "bg-white/5 border-white/5 hover:border-[#d10a0a]/30"}`}
                      >
                        <div className="flex items-center gap-3">
                          <Receipt size={18} className={isReserved ? "text-blue-400 animate-pulse" : "text-[#d10a0a]"} />
                          <div>
                            <span className={`font-oswald font-bold text-sm ${isLight ? "text-slate-900" : "text-white"}`}>
                              Armário {c.armarioNumero}
                            </span>
                            <span className="font-barlow text-xs text-gray-400 block uppercase truncate max-w-[150px]">
                              {c.clienteNome || "Sem Nome"}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className={`font-mono text-sm font-bold block ${isLight ? "text-slate-800" : "text-gray-300"}`}>
                              R$ {cSubtotal.toFixed(2).replace(".", ",")}
                            </span>
                            <span className={`text-[9px] font-oswald uppercase tracking-widest px-1.5 py-0.5 rounded ${isReserved ? "bg-blue-500/10 text-blue-400" : "bg-indigo-500/10 text-indigo-400"}`}>
                              {isReserved ? "Reserva" : "Aberta"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 text-gray-500 font-barlow text-sm">
                  Nenhuma comanda pendente neste turno.
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 border-t border-white/10 pt-4 mt-auto">
              <button
                onClick={() => {
                  setShow24hAlert(false);
                  sessionStorage.setItem("dismissed24hAlert", "true");
                }}
                className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald uppercase text-xs tracking-widest px-6 py-3 rounded transition-colors font-bold shadow-lg"
              >
                Entendido (Fechado pelo SISTEMA)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
