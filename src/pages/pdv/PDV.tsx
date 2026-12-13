import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Monitor,
  Wallet,
  Door,
  Wine,
  Receipt,
  Package,
  ChartLineUp,
  Gear,
  ArrowLeft,
  List,
  CaretLeft,
  CaretRight,
  Calculator,
  Ticket,
  ShoppingCart,
  Desktop,
  ArrowSquareOut,
  CornersOut,
  ChartBar,
  Money,
  House,
  Clock,
  Warning,
  Sun,
  Moon,
  Lock,
} from "@phosphor-icons/react";
import { Link } from "react-router-dom";

// Import Tabs
import { PDVDashboard } from "./tabs/PDVDashboard";
import { PDVCaixa } from "./tabs/PDVCaixa";
import { PDVEntrada } from "./tabs/PDVEntrada";
import { PDVConsumo } from "./tabs/PDVConsumo";
import { PDVEspelhamento } from "./tabs/PDVEspelhamento";
import { PDVFechamento } from "./tabs/PDVFechamento";
import { PDVProdutosConsolidado } from "./tabs/PDVProdutosConsolidado";
import { PDVCustos } from "./tabs/PDVCustos";
import { PDVConfiguracoes } from "./tabs/PDVConfiguracoes";
import {
  ensurePdvArmariosSeeded,
  ensurePdvBarMenuSeeded,
  ensurePdvCustosSeeded,
} from "../../utils/pdvSeedHelper";

export function PDV() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    return (localStorage.getItem("pdv_theme") as "light" | "dark") || "light";
  });

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("pdv_theme", nextTheme);
  };

  const resolveCurrentPdvFlow = (): "recepcao" | "barman" | "default" => {
    try {
      const explicit = sessionStorage.getItem("adminPdvFlow");
      if (explicit === "recepcao" || explicit === "barman") return explicit;
      const rawUser =
        sessionStorage.getItem("adminDisplayName") ||
        sessionStorage.getItem("adminUsername") ||
        "";
      const norm = rawUser
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
      if (norm === "recepcao") return "recepcao";
      if (norm === "barman") return "barman";
    } catch {
      // ignore storage access issues
    }
    return "default";
  };

  const pdvFlowRef = useRef<"recepcao" | "barman" | "default">(resolveCurrentPdvFlow());
  const recepcaoAutoAdvancedRef = useRef(false);

  const [activeTab, setActiveTab] = useState(() => {
    const flow = pdvFlowRef.current;
    if (flow === "barman") return "consumo";
    if (flow === "recepcao") return "caixa";
    return "dashboard";
  });
  const [caixaAberto, setCaixaAberto] = useState(false);
  const [horaAbertura, setHoraAbertura] = useState<Date | null>(null);
  const [activeComandaId, setActiveComandaId] = useState<string | null>(() => {
    return localStorage.getItem("activeComandaId") || null;
  });
  const [modules, setModules] = useState<any>({
    operacoes: true,
    presenca: true,
    retencao: true,
    expansao: true,
  });
  const [modulesLoaded, setModulesLoaded] = useState(true);

  useEffect(() => {
    fetch("/api/public/checkout-config")
      .then((res) => res.json())
      .then((data) => {
        if (data && data.modules) setModules(data.modules);
        setModulesLoaded(true);
      })
      .catch((e) => {
        console.error(e);
        setModulesLoaded(true);
      });
  }, []);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "activeComandaId") {
        setActiveComandaId(e.newValue);
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const handleSetActiveComandaId = (id: string | null) => {
    setActiveComandaId(id);
    if (id) {
      localStorage.setItem("activeComandaId", id);
    } else {
      localStorage.removeItem("activeComandaId");
    }
  };
  const [isMenuOpen, setIsMenuOpen] = useState(true);
  const [isBateVoltaMode, setIsBateVoltaMode] = useState(false);

  // Caixa Details
  const [funcionarioCaixa, setFuncionarioCaixa] = useState("");
  const [eventoCaixa, setEventoCaixa] = useState<any>(null);
  const [valorInicialCaixa, setValorInicialCaixa] = useState(0);
  const [passouDaHora, setPassouDaHora] = useState(false);
  const [avisoFechamento, setAvisoFechamento] = useState(false);
  const [tempoRestanteFechamento, setTempoRestanteFechamento] = useState("");
  const [horarioEncerramentoEvento, setHorarioEncerramentoEvento] = useState("23:00");
  const [tempoLimiteHoras, setTempoLimiteHoras] = useState(6);

  // Timer e Overtime da Locação de Espaço
  const [locacaoTimerInfo, setLocacaoTimerInfo] = useState<{
    ativo: boolean;
    isOvertime: boolean;
    isUltimos15Min: boolean;
    isTolerancia: boolean;
    tempoTexto: string;
    subTexto: string;
    horasExtras: number;
    valorHorasExtras: number;
    horarioTerminoStr: string;
  }>({
    ativo: false,
    isOvertime: false,
    isUltimos15Min: false,
    isTolerancia: false,
    tempoTexto: "",
    subTexto: "",
    horasExtras: 0,
    valorHorasExtras: 0,
    horarioTerminoStr: ""
  });

  useEffect(() => {
    const isLoc = caixaAberto && (eventoCaixa?.isLocacao || eventoCaixa?.locacaoData);
    if (!isLoc || !horaAbertura) {
      setLocacaoTimerInfo(prev => prev.ativo ? { ...prev, ativo: false } : prev);
      return;
    }

    const duracaoHoras = Number(eventoCaixa?.duracaoHoras || eventoCaixa?.locacaoData?.duracaoHoras || 2);
    const taxaHoraExtra = Number(eventoCaixa?.locacaoData?.taxaHoraExtra || 50);
    const qtdParticipantes = Number(eventoCaixa?.locacaoData?.participantes?.length || 1);

    const updateTimer = () => {
      const now = new Date();
      const dtInicio = horaAbertura instanceof Date ? horaAbertura : (horaAbertura && ((horaAbertura as any).toDate ? (horaAbertura as any).toDate() : new Date(horaAbertura)));
      if (!dtInicio || isNaN(dtInicio.getTime())) return;
      const dtTermino = new Date(dtInicio.getTime() + duracaoHoras * 3600 * 1000);
      const horarioTerminoStr = dtTermino.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

      const diffMs = dtTermino.getTime() - now.getTime();

      if (diffMs > 0) {
        // Dentro do horário contratado
        const h = Math.floor(diffMs / 3600000);
        const m = Math.floor((diffMs % 3600000) / 60000);
        const s = Math.floor((diffMs % 60000) / 1000);
        const isUltimos15Min = diffMs <= 15 * 60 * 1000;
        const pad = (n: number) => String(n).padStart(2, '0');

        setLocacaoTimerInfo({
          ativo: true,
          isOvertime: false,
          isUltimos15Min,
          isTolerancia: false,
          tempoTexto: h > 0 ? `${h}h ${pad(m)}m ${pad(s)}s` : `${pad(m)}m ${pad(s)}s`,
          subTexto: isUltimos15Min 
            ? "⚠️ ÚLTIMOS 15 MINUTOS: Avisar contratante do término!" 
            : `Término previsto às ${horarioTerminoStr} (${duracaoHoras}h contratadas)`,
          horasExtras: 0,
          valorHorasExtras: 0,
          horarioTerminoStr
        });
      } else {
        // Passou do horário contratado
        const atrasoMs = Math.abs(diffMs);
        const atrasoTotalMinutos = Math.floor(atrasoMs / 60000);
        const atrasoSegundos = Math.floor((atrasoMs % 60000) / 1000);
        const pad = (n: number) => String(n).padStart(2, '0');

        if (atrasoTotalMinutos <= 30) {
          // Dentro do período de tolerância de 30 min
          const tolRestante = 30 - atrasoTotalMinutos;
          setLocacaoTimerInfo({
            ativo: true,
            isOvertime: false,
            isUltimos15Min: false,
            isTolerancia: true,
            tempoTexto: `+${pad(atrasoTotalMinutos)}m ${pad(atrasoSegundos)}s`,
            subTexto: `Período de tolerância (${tolRestante} min restantes para cobrança de hora extra)`,
            horasExtras: 0,
            valorHorasExtras: 0,
            horarioTerminoStr
          });
        } else {
          // Ultrapassou a tolerância -> cobra 1h cheia a cada fração de 60 min
          const horasExtrasCalculadas = Math.ceil(atrasoTotalMinutos / 60);
          const valorExtra = horasExtrasCalculadas * taxaHoraExtra * qtdParticipantes;
          const hAtraso = Math.floor(atrasoTotalMinutos / 60);
          const mAtraso = atrasoTotalMinutos % 60;

          setLocacaoTimerInfo({
            ativo: true,
            isOvertime: true,
            isUltimos15Min: false,
            isTolerancia: false,
            tempoTexto: `+${hAtraso}h ${pad(mAtraso)}m ${pad(atrasoSegundos)}s`,
            subTexto: `OVERTIME: ${horasExtrasCalculadas}h extra(s) = R$ ${valorExtra.toFixed(2)} (${qtdParticipantes} pessoas x R$ ${taxaHoraExtra}/h)`,
            horasExtras: horasExtrasCalculadas,
            valorHorasExtras: valorExtra,
            horarioTerminoStr
          });
        }
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [caixaAberto, horaAbertura, eventoCaixa]);

  useEffect(() => {
    document.title = "PDV | Frente de Caixa | Upgrade Club";
    // Garante persistência dos 100 armários, catálogo completo do bar/cervejas e custos fixos
    // Regra 13: NUNCA altera ou reseta admin_config/pdv_caixa_atual
    Promise.all([
      ensurePdvArmariosSeeded(),
      ensurePdvBarMenuSeeded(),
      ensurePdvCustosSeeded(),
    ]).catch((err) => console.warn("[PDV] Aviso ao verificar cadastros padrão:", err));
  }, []);

  // Sincronização em tempo real do Caixa Global (admin_config/pdv_caixa_atual)
  useEffect(() => {
    let unsubscribe: () => void;
    (async () => {
      try {
        const { doc, onSnapshot } = await import("firebase/firestore");
        const { db } = await import("../../lib/pdvDb");
        unsubscribe = onSnapshot(doc(db, "admin_config", "pdv_caixa_atual"), (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data?.aberto) {
              setCaixaAberto((prev: boolean) => prev === true ? prev : true);
              const dt = data.horaAbertura?.toDate
                ? data.horaAbertura.toDate()
                : (data.horaAbertura ? new Date(data.horaAbertura) : new Date());
              setHoraAbertura((prev: Date | null) => {
                if (prev && dt && prev.getTime() === dt.getTime()) return prev;
                return dt;
              });
              const fName = data.funcionario || "";
              setFuncionarioCaixa((prev: string) => prev === fName ? prev : fName);
              const ev = data.evento || null;
              setEventoCaixa((prev: any) => {
                if (JSON.stringify(prev) === JSON.stringify(ev)) return prev;
                return ev;
              });
              const vInit = Number(data.valorInicial || 0);
              setValorInicialCaixa((prev: number) => prev === vInit ? prev : vInit);
              if (data.funcionario) {
                localStorage.setItem("pdv_funcionarioCaixa", data.funcionario);
              }
              // Recepção: se o caixa já estiver aberto na entrada do PDV, avança automaticamente para Armários
              if (pdvFlowRef.current === "recepcao" && !recepcaoAutoAdvancedRef.current) {
                recepcaoAutoAdvancedRef.current = true;
                setActiveTab((prevTab) => (prevTab === "caixa" ? "entrada" : prevTab));
              }
            } else {
              setCaixaAberto((prev: boolean) => prev === false ? prev : false);
              setHoraAbertura((prev: Date | null) => prev === null ? prev : null);
              setFuncionarioCaixa((prev: string) => prev === "" ? prev : "");
              setEventoCaixa((prev: any) => prev === null ? prev : null);
              setValorInicialCaixa((prev: number) => prev === 0 ? prev : 0);

              // Conciliação de segurança: com o caixa fechado, nenhuma comanda pode ficar aberta e nenhum armário pode ficar ocupado
              import("firebase/firestore").then(async ({ collection, query, where, getDocs, updateDoc }) => {
                try {
                  const qOpen = query(collection(db, "comandas"), where("status", "in", ["aberta", "reservado", "reserva"]));
                  const snapOpen = await getDocs(qOpen);
                  for (const cDoc of snapOpen.docs) {
                    const cData = cDoc.data() as any;
                    const vEntrada = Number(cData?.ingresso?.tipo === "site" ? 0 : cData?.ingresso?.valor || 0) || 0;
                    const cSubtotal = Number(cData?.itens?.reduce((acc: number, it: any) => acc + (Number(it.preco || 0) * Number(it.qtd || 1)), 0)) || 0;
                    const descSafe = Number(cData?.desconto || 0);
                    const creditoVoucher = Number(cData?.creditoVoucher || 0);
                    const totalLiquido = Math.max(0, cSubtotal + vEntrada - descSafe - creditoVoucher);
                    await updateDoc(cDoc.ref, {
                      status: "paga",
                      formaPagamento: "Crédito",
                      desconto: descSafe,
                      totalPago: totalLiquido,
                      horaSaida: new Date().toISOString(),
                      observacaoFechamento: "Fechada automaticamente - Caixa Fechado (SISTEMA) como Crédito"
                    });
                  }
                  const qArmOcupado = query(collection(db, "pdv_armarios"), where("status", "==", "ocupado"));
                  const snapArm = await getDocs(qArmOcupado);
                  for (const aDoc of snapArm.docs) {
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
                      reservadoEm: null
                    });
                  }
                } catch (eClean) {
                  console.error("Erro na conciliação de caixa fechado:", eClean);
                }
              });
            }
          } else {
            setCaixaAberto((prev: boolean) => prev === false ? prev : false);
            setHoraAbertura((prev: Date | null) => prev === null ? prev : null);
            setFuncionarioCaixa((prev: string) => prev === "" ? prev : "");
            setEventoCaixa((prev: any) => prev === null ? prev : null);
            setValorInicialCaixa((prev: number) => prev === 0 ? prev : 0);

            // Conciliação de segurança caso o doc não exista
            import("firebase/firestore").then(async ({ collection, query, where, getDocs, updateDoc }) => {
              try {
                const qArmOcupado = query(collection(db, "pdv_armarios"), where("status", "==", "ocupado"));
                const snapArm = await getDocs(qArmOcupado);
                for (const aDoc of snapArm.docs) {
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
                    reservadoEm: null
                  });
                }
              } catch (_) {}
            });
          }
        });
      } catch (e) {
        console.error("Erro ao sincronizar status global do caixa:", e);
      }
    })();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const isAutoClosingRef = useRef(false);

  const executeAutoFechamentoCaixa = async (limiteHorasVal: number) => {
    if (isAutoClosingRef.current) return;
    isAutoClosingRef.current = true;

    try {
      const { doc, getDoc, setDoc, getDocs, collection, query, where, updateDoc } = await import('firebase/firestore');
      const { db } = await import('../../lib/pdvDb');
      
      const obsTexto = "Fechamento automático executado pelo SISTEMA. O prazo para fechamento de caixa é de até 6h após o horário de fechamento estipulado para o evento, não sendo permitido o fechamento em dia posterior.";
      const dataFechamentoIso = new Date().toISOString();
      const horaAberturaIso = horaAbertura ? new Date(horaAbertura).toISOString() : dataFechamentoIso;

      // Trava atômica no documento do caixa atual
      const caixaAtualRef = doc(db, "admin_config", "pdv_caixa_atual");
      const caixaAtualSnap = await getDoc(caixaAtualRef);
      if (!caixaAtualSnap.exists() || !caixaAtualSnap.data()?.aberto) {
        console.log("[AUTO-FECHAMENTO PDV] Caixa já se encontra encerrado.");
        isAutoClosingRef.current = false;
        return;
      }
      if (caixaAtualSnap.data()?.fechamentoEmAndamento) {
        console.log("[AUTO-FECHAMENTO PDV] Encerramento já está em andamento por outro processo.");
        return;
      }

      await setDoc(caixaAtualRef, { fechamentoEmAndamento: true }, { merge: true });

      // ID determinístico baseado no instante de abertura: impede relatórios duplicados
      const deterministicCaixaId = `cx_${horaAberturaIso.replace(/[^0-9]/g, '').slice(0, 14)}`;
      const reportDocRef = doc(db, "caixas_fechados", deterministicCaixaId);
      const reportSnap = await getDoc(reportDocRef);

      const getShiftDateISO = () => {
        if (eventoCaixa?.date) {
          const d = String(eventoCaixa.date).trim();
          if (d.includes('/')) {
            const parts = d.split('/');
            if (parts.length === 3) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
          }
          return d.split('T')[0];
        }
        return new Date().toISOString().split('T')[0];
      };
      const shiftDate = getShiftDateISO();

      // Função central para fechar comandas pendentes como Crédito e liberar armários
      const fecharComandasELiberarArmariosTurno = async (motivo: string) => {
        // 1. Fechar todas as comandas pendentes como Crédito
        const qPendentes = query(collection(db, "comandas"), where("status", "in", ["aberta", "reservado", "reserva"]));
        const snapPendentes = await getDocs(qPendentes);
        let countFechadas = 0;
        let totCredito = 0;

        for (const cDoc of snapPendentes.docs) {
          try {
            const cData = cDoc.data() as any;
            const vEntrada = Number(cData?.ingresso?.tipo === 'site' ? 0 : cData?.ingresso?.valor || 0) || 0;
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
              observacaoFechamento: motivo
            });

            totCredito += totalLiquido;
            countFechadas++;
          } catch (errCmd) {
            console.error(`[AUTO-FECHAMENTO] Erro ao fechar comanda ${cDoc.id}:`, errCmd);
          }
        }

        // 2. Liberar armários do turno (preservando reservas de eventos futuros)
        const isFutureLockerReservation = (evDateStr?: string | null) => {
          if (!evDateStr) return false;
          let clean = String(evDateStr).split('T')[0].trim();
          if (clean.includes('/')) {
            const parts = clean.split('/');
            if (parts.length === 3) clean = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
          }
          return clean > shiftDate;
        };

        const snapArmarios = await getDocs(collection(db, 'pdv_armarios'));
        let liberadosCount = 0;
        for (const d of snapArmarios.docs) {
          try {
            const armData = d.data();
            if (armData.status !== 'livre') {
              if (armData.status === 'reservado' && isFutureLockerReservation(armData.eventDate)) {
                console.log(`[AUTO-FECHAMENTO PDV] Preservando armário #${armData.numero} reservado para evento futuro (${armData.eventDate}).`);
                continue;
              }
              if (armData.codigoSite) {
                try {
                  const compDocRef = doc(db, 'compras', armData.codigoSite);
                  const compSnap = await getDoc(compDocRef);
                  let targetRef = null;
                  if (compSnap.exists()) {
                    targetRef = compDocRef;
                  } else {
                    const qVoucher = query(collection(db, 'compras'), where('codigoIngresso', '==', armData.codigoSite));
                    const snapVoucher = await getDocs(qVoucher);
                    if (!snapVoucher.empty) {
                      targetRef = snapVoucher.docs[0].ref;
                    }
                  }

                  if (targetRef) {
                    const targetSnap = await getDoc(targetRef);
                    const targetData = targetSnap.data() as any;
                    await updateDoc(targetRef, {
                      usado: true,
                      status: 'usado',
                      validadoNoPDV: true,
                      dataUso: dataFechamentoIso,
                      dataUtilizacao: dataFechamentoIso,
                      motivoBaixa: "Baixa automática no fechamento do caixa (SISTEMA) - no-show considerado utilizado",
                      armarioAlocado: null
                    });

                    if (targetData?.orderId) {
                      try {
                        await updateDoc(doc(db, 'orders', targetData.orderId), {
                          usado: true,
                          status: 'usado',
                          dataUso: dataFechamentoIso
                        });
                      } catch (errOrd) {}
                    }
                    console.log(`[AUTO-FECHAMENTO PDV] Compra ${armData.codigoSite} baixada automaticamente.`);
                  }
                } catch (errCompra) {
                  console.error(`[AUTO-FECHAMENTO PDV] Erro ao dar baixa na compra ${armData.codigoSite}:`, errCompra);
                }
              }

              await updateDoc(d.ref, {
                status: 'livre',
                clienteNome: '',
                clienteEmail: '',
                clienteWhatsapp: '',
                clienteCpf: '',
                codigoSite: '',
                comandaAtualId: '',
                horaEntrada: null,
                eventDate: null,
                reservadoEm: null
              });
              liberadosCount++;
            }
          } catch (errArm) {
            console.error(`[AUTO-FECHAMENTO PDV] Erro ao liberar armário ${d.id}:`, errArm);
          }
        }

        return { countFechadas, totCredito, liberadosCount };
      };

      if (reportSnap.exists()) {
        console.log(`[AUTO-FECHAMENTO PDV] Relatório determinístico ${deterministicCaixaId} já existe. Finalizando caixa e garantindo limpeza de comandas e armários.`);
        await fecharComandasELiberarArmariosTurno("Fechada automaticamente no encerramento do caixa (SISTEMA) como Crédito");
        await setDoc(caixaAtualRef, {
          aberto: false,
          dataFechamento: dataFechamentoIso,
          funcionarioFechamento: "SISTEMA",
          autoFechado: true,
          fechamentoEmAndamento: false
        }, { merge: true });
        setCaixaAberto(false);
        setHoraAbertura(null);
        setAvisoFechamento(false);
        setPassouDaHora(false);
        isAutoClosingRef.current = false;
        return;
      }

      // 1. Fechar todas as comandas pendentes como Crédito e liberar armários
      const { countFechadas: autoFechadasCredito, totCredito: totCreditoAuto, liberadosCount } = await fecharComandasELiberarArmariosTurno("Fechada automaticamente no encerramento do caixa (SISTEMA) como Crédito");

      // 2. Carregar comandas pagas do turno para apuração financeira do relatório
      let totDinheiro = 0;
      let totMaquininha = totCreditoAuto;
      let countComandas = autoFechadasCredito;
      try {
        const qPagas = query(collection(db, "comandas"), where("status", "==", "paga"));
        const snapComandas = await getDocs(qPagas);
        const refDate = horaAbertura ? new Date(horaAbertura) : new Date(0);
        snapComandas.docs.forEach(d => {
          const c = d.data() as any;
          const hSaida = c.horaSaida ? new Date(c.horaSaida) : new Date(0);
          if (hSaida >= refDate && c.observacaoFechamento !== "Fechada automaticamente no encerramento do caixa (SISTEMA) como Crédito") {
            countComandas++;
            if (c.formaPagamento === "Dividido" && Array.isArray(c.divisaoPagamento)) {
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
          }
        });
      } catch (errCom) {
        console.error("[AUTO-FECHAMENTO] Erro ao carregar comandas pagas do turno:", errCom);
      }

      // 2.1. Carregar ingressos antecipados vendidos para o evento/data deste turno
      let totalAntecipado = 0;
      let qtdIngressosAntecipados = 0;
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
          if (horaAberturaIso) {
            const d = new Date(horaAberturaIso);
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
              totalAntecipado += Number(c.valorTotal || c.total || c.totalAmount || c.price || c.valor || c.ingresso?.valor || 0);
              qtdIngressosAntecipados++;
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
              totalAntecipado += Number(o.total || o.totalAmount || o.price || o.valor || 0);
              qtdIngressosAntecipados++;
            }
          }
        });
      } catch (errAnt) {
        console.error("[AUTO-FECHAMENTO] Erro ao carregar ingressos antecipados:", errAnt);
      }

      const faturamentoBalcao = totDinheiro + totMaquininha;
      const faturamentoTotal = faturamentoBalcao + totalAntecipado;

      // 3. Registrar o relatório oficial em caixas_fechados de forma determinística (setDoc)
      const relatorioObj = {
        id: deterministicCaixaId,
        dataAbertura: horaAberturaIso,
        dataFechamento: dataFechamentoIso,
        funcionarioAbertura: funcionarioCaixa || "Operador",
        funcionarioFechamento: "SISTEMA",
        evento: eventoCaixa?.title || eventoCaixa?.titulo || "Sem Evento",
        valorInicialCaixa: Number(valorInicialCaixa || 0),
        faturamentoTotal: faturamentoTotal,
        faturamentoLiquido: faturamentoTotal,
        faturamentoBalcao: faturamentoBalcao,
        totalAntecipado: totalAntecipado,
        qtdIngressosAntecipados: qtdIngressosAntecipados,
        totalDinheiroSistema: totDinheiro,
        totalMaquininhaSistema: totMaquininha,
        valorInformadoDinheiro: totDinheiro,
        valorInformadoMaquininha: totMaquininha,
        diffDinheiro: 0,
        diffMaquininha: 0,
        observacao: obsTexto,
        justificativaDivergencia: obsTexto,
        motivoFechamento: `Auto-fechado pelo SISTEMA após expiração do prazo de ${limiteHorasVal}h após o término do evento. Comandas em aberto fechadas em Crédito.`,
        autoFechado: true,
        comandas: countComandas,
        hasDivergence: false,
        createdAt: dataFechamentoIso
      };

      await setDoc(reportDocRef, relatorioObj);

      // 4. Atualizar o caixa no Firestore como fechado pelo SISTEMA
      await setDoc(caixaAtualRef, {
        aberto: false,
        dataFechamento: dataFechamentoIso,
        funcionarioFechamento: "SISTEMA",
        autoFechado: true,
        fechamentoEmAndamento: false,
        motivoFechamento: `Auto-fechado pelo SISTEMA por ultrapassar o limite de ${limiteHorasVal}h após o término do evento. Comandas em aberto fechadas em Crédito.`,
        observacao: obsTexto
      }, { merge: true });

      console.log(`[AUTO-FECHAMENTO PDV] Caixa fechado automaticamente pelo SISTEMA. ${autoFechadasCredito} comandas baixadas como Crédito e ${liberadosCount} armários liberados.`);

      // 6. Enviar relatório completo por e-mail para o clube
      try {
        const { generateFechamentoHTML } = await import('../../lib/fechamentoExport');
        const htmlBody = await generateFechamentoHTML(relatorioObj, true);
        await fetch('/api/pdv/enviar-fechamento-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            relatorio: relatorioObj,
            htmlBody,
            subject: `[FECHADO PELO SISTEMA - FORA DO PRAZO] [UPGRADE CLUB] Relatório de Fechamento de Caixa - ${new Date().toLocaleDateString('pt-BR')} (${relatorioObj.evento})`
          })
        });
      } catch (errEmail) {
        console.error("Erro ao enviar email de auto-fechamento:", errEmail);
      }

      setCaixaAberto(false);
      setHoraAbertura(null);
      setAvisoFechamento(false);
      setPassouDaHora(false);
      
      alert(`⚠️ O tempo limite de ${limiteHorasVal}h após o término do evento expirou. O caixa foi fechado automaticamente pelo SISTEMA e o relatório oficial foi gerado.\n\nObservação: ${obsTexto}`);
    } catch (err) {
      console.error("Erro ao executar auto-fechamento do caixa:", err);
    } finally {
      isAutoClosingRef.current = false;
    }
  };

  useEffect(() => {
    let timerId: any = null;

    const checkClosingRule = async () => {
      if (!caixaAberto) {
        setAvisoFechamento(false);
        setPassouDaHora(false);
        setTempoRestanteFechamento("");
        return;
      }
      if (eventoCaixa?.isLocacao || eventoCaixa?.locacaoData) {
        setAvisoFechamento(false);
        setPassouDaHora(false);
        setTempoRestanteFechamento("");
        return;
      }

      try {
        const { doc, getDoc } = await import('firebase/firestore');
        const { db } = await import('../../lib/pdvDb');

        let limiteHoras = 6;
        let closingTimeStr = '00:00';

        try {
          const sysDoc = await getDoc(doc(db, 'system_settings', 'pdv'));
          if (sysDoc.exists() && sysDoc.data().sistema) {
            const sysData = sysDoc.data().sistema;
            if (sysData.tempoLimiteFechamentoHoras !== undefined && !isNaN(Number(sysData.tempoLimiteFechamentoHoras))) {
              limiteHoras = Number(sysData.tempoLimiteFechamentoHoras);
            }
            // Obter horário do dia da semana (0 = Domingo, 1 = Segunda, etc.)
            const refDate = horaAbertura ? new Date(horaAbertura) : new Date();
            const diaSemanaKey = String(refDate.getDay());
            if (sysData.horariosFechamentoSemana && sysData.horariosFechamentoSemana[diaSemanaKey]) {
              closingTimeStr = sysData.horariosFechamentoSemana[diaSemanaKey];
            } else if (sysData.horarioFechamentoPadrao) {
              closingTimeStr = sysData.horarioFechamentoPadrao;
            } else if (eventoCaixa?.closingTime || eventoCaixa?.endTime) {
              closingTimeStr = eventoCaixa.closingTime || eventoCaixa.endTime;
            }
          } else if (eventoCaixa?.closingTime || eventoCaixa?.endTime) {
            closingTimeStr = eventoCaixa.closingTime || eventoCaixa.endTime;
          }
        } catch(eConfig) {
          if (eventoCaixa?.closingTime || eventoCaixa?.endTime) {
            closingTimeStr = eventoCaixa.closingTime || eventoCaixa.endTime;
          }
        }

        setTempoLimiteHoras(limiteHoras);
        setHorarioEncerramentoEvento(closingTimeStr);

        const [clH, clM] = closingTimeStr.split(":").map(Number);
        if (isNaN(clH) || isNaN(clM)) return;

        const now = new Date();
        const refDate = horaAbertura ? new Date(horaAbertura) : new Date();
        const eventEndDate = new Date(refDate);
        eventEndDate.setHours(clH, clM, 0, 0);

        // Se o horário estipulado for 00:00 ou de madrugada e a abertura tiver sido no mesmo dia antes da meia-noite
        if (clH === 0 && clM === 0) {
          eventEndDate.setDate(eventEndDate.getDate() + 1);
        } else if (clH < 12 && refDate.getHours() >= 12) {
          eventEndDate.setDate(eventEndDate.getDate() + 1);
        }

        // A contagem regressiva inicia logo após o horário de fechamento estipulado
        const limiteTimestamp = eventEndDate.getTime() + (limiteHoras * 60 * 60 * 1000);

        if (now.getTime() >= limiteTimestamp) {
          // Limite de 6h expirou -> Auto-fechamento único
          if (!isAutoClosingRef.current) {
            executeAutoFechamentoCaixa(limiteHoras);
          }
        } else if (now.getTime() >= eventEndDate.getTime()) {
          // Após o horário estipulado -> Exibir aviso com contagem regressiva de até 6h
          setAvisoFechamento(true);
          setPassouDaHora(true);
          const diffMs = Math.max(0, limiteTimestamp - now.getTime());
          const totalSeconds = Math.floor(diffMs / 1000);
          const h = Math.floor(totalSeconds / 3600);
          const m = Math.floor((totalSeconds % 3600) / 60);
          const s = totalSeconds % 60;
          setTempoRestanteFechamento(
            `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`
          );
        } else {
          setAvisoFechamento(false);
          setPassouDaHora(false);
          setTempoRestanteFechamento("");
        }
      } catch (err) {
        console.error("Erro ao verificar regras de fechamento:", err);
      }
    };

    checkClosingRule();
    timerId = setInterval(checkClosingRule, 3000);

    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [caixaAberto, horaAbertura, eventoCaixa]);

  const handleAbrirCaixa = (valor: number, func: string, evt: any) => {
    setCaixaAberto(true);
    setHoraAbertura(new Date());
    setFuncionarioCaixa(func);
    setEventoCaixa(evt);
    setValorInicialCaixa(valor);
    recepcaoAutoAdvancedRef.current = true;
    // Após abrir o caixa, exibe na sequência a página de Armários (exceto Barman que permanece na Comanda)
    setActiveTab(pdvFlowRef.current === "barman" ? "consumo" : "entrada");
    localStorage.setItem("pdv_funcionarioCaixa", func);
  };

  const handleFecharCaixa = () => {
    setCaixaAberto(false);
    setHoraAbertura(null);
    setFuncionarioCaixa("");
    setEventoCaixa(null);
    setValorInicialCaixa(0);
    localStorage.removeItem("pdv_funcionarioCaixa");
  };

  const tabs = [
    { id: "dashboard", label: "Painel", icon: Monitor },
    { id: "caixa", label: "Caixa", icon: Calculator },
    { id: "entrada", label: "Armário", icon: Ticket },
    { id: "consumo", label: "Comanda", icon: Receipt },
    { id: "fechamento", label: "Fechamento", icon: ShoppingCart },
    { id: "custos", label: "Custos", icon: Money },
    { id: "espelhamento", label: "Exibição", icon: Desktop },
    { id: "configuracoes", label: "Configurações", icon: Gear },
  ];

  const renderTab = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <PDVDashboard
            caixaAberto={caixaAberto}
            horaAbertura={horaAbertura}
            eventoCaixa={eventoCaixa}
            setActiveTab={setActiveTab}
            theme={theme}
          />
        );
      case "caixa":
        return (
          <PDVCaixa
            caixaAberto={caixaAberto}
            onFecharCaixa={handleFecharCaixa}
            onAbrirCaixa={handleAbrirCaixa}
            horaAbertura={horaAbertura}
            funcionarioAbertura={funcionarioCaixa}
            eventoCaixa={eventoCaixa}
            valorInicialCaixa={valorInicialCaixa}
            setActiveTab={setActiveTab}
            theme={theme}
          />
        );
      case "entrada":
        return (
          <PDVEntrada
            setActiveTab={setActiveTab}
            setActiveComandaId={handleSetActiveComandaId}
            eventoCaixa={eventoCaixa}
            caixaAberto={caixaAberto}
            theme={theme}
          />
        );
      case "consumo":
        return (
          <PDVConsumo
            activeComandaId={activeComandaId}
            setActiveComandaId={handleSetActiveComandaId}
            setActiveTab={setActiveTab}
            eventoCaixa={eventoCaixa}
            caixaAberto={caixaAberto}
            theme={theme}
            isBateVoltaMode={isBateVoltaMode}
            setIsBateVoltaMode={setIsBateVoltaMode}
          />
        );
      case "fechamento":
        return (
          <PDVFechamento
            activeComandaId={activeComandaId}
            setActiveComandaId={handleSetActiveComandaId}
            setActiveTab={setActiveTab}
            caixaAberto={caixaAberto}
            horaAbertura={horaAbertura}
            funcionarioCaixa={funcionarioCaixa}
            eventoCaixa={eventoCaixa}
            valorInicialCaixa={valorInicialCaixa}
            onFecharCaixa={handleFecharCaixa}
            theme={theme}
            isBateVoltaMode={isBateVoltaMode}
            setIsBateVoltaMode={setIsBateVoltaMode}
          />
        );
      case "custos":
        return <PDVCustos theme={theme} />;
      case "espelhamento":
        return (
          <PDVEspelhamento
            activeComandaId={activeComandaId}
            caixaAberto={caixaAberto}
            eventoCaixa={eventoCaixa}
            funcionarioCaixa={funcionarioCaixa}
            theme={theme}
          />
        );
      case "configuracoes":
        return <PDVConfiguracoes theme={theme} />;
      default:
        return (
          <PDVDashboard
            caixaAberto={caixaAberto}
            horaAbertura={horaAbertura}
            eventoCaixa={eventoCaixa}
            setActiveTab={setActiveTab}
            theme={theme}
          />
        );
    }
  };



  return (
    <div className={`flex flex-col h-screen w-full overflow-hidden relative z-[99999] fixed top-0 left-0 right-0 bottom-0 painel-controle ${
      theme === 'light' ? "font-['Arial',sans-serif] bg-[#f4f5f7] text-slate-900 pdv-light-mode" : 'font-roboto bg-[var(--theme-bg-primary,#000000)] text-[var(--theme-text-primary,#ffffff)]'
    }`}>
      {/* HEADER PADRÃO CADASTROS */}
      <div className={`flex-none p-4 md:p-6 lg:p-7 border-b w-full animate-in fade-in slide-in-from-top-2 ${
        theme === 'light' ? 'bg-white border-b-2 border-[#d10a0a]/30 text-slate-900 shadow-sm' : 'bg-[var(--theme-bg-secondary,#050505)] border-[var(--theme-color-lines,#333333)] text-white'
      }`}>
        <div className="flex justify-between items-center mb-4 md:mb-5">
          <div className="flex items-center gap-4">
            <Link
              to="/painel"
              className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors ${
                theme === 'light' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-white/5 hover:bg-white/10 text-white'
              }`}
            >
              <ArrowLeft className="text-xl" />
            </Link>
            <div>
              <h2 className="font-oswald md:font-alfa text-2xl text-[#d10a0a] uppercase tracking-widest leading-none">
                BALCÃO PDV
              </h2>
              <p className={`font-barlow text-sm mt-1 ${theme === 'light' ? 'text-slate-500' : 'text-gray-400'}`}>
                {caixaAberto ? (
                  <span className="font-bold flex items-center gap-1.5 flex-wrap">
                    <span className={theme === 'light' ? 'bg-emerald-700 text-white font-bold text-xs px-2.5 py-0.5 rounded shadow-sm' : 'text-[#d10a0a]'}>
                      ● CAIXA ABERTO
                    </span>
                    {eventoCaixa?.title && (
                      <span className={`uppercase text-xs px-2 py-0.5 rounded tracking-wider ${
                        theme === 'light' ? 'bg-slate-700 text-white font-bold shadow-sm' : 'bg-white/10 text-white font-oswald'
                      }`}>
                        {eventoCaixa.title}
                      </span>
                    )}
                    {(() => {
                      const cleanDateTag = String(eventoCaixa?.edicaoTag || '').replace(/#\S+/g, '').trim();
                      if (!cleanDateTag) return null;
                      return (
                        <span className={`uppercase text-[10px] px-1.5 py-0.5 rounded font-black tracking-wider ${theme === 'light' ? 'bg-purple-800 text-white shadow-sm' : 'bg-purple-600 text-white font-oswald'}`}>
                          {cleanDateTag}
                        </span>
                      );
                    })()}
                  </span>
                ) : (
                  <span className={`text-xs px-2.5 py-0.5 rounded font-black uppercase inline-flex items-center gap-1 shadow-sm ${theme === 'light' ? 'bg-rose-800 text-white' : 'bg-red-600 text-white'}`}>
                    ● CAIXA FECHADO
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className={`px-3 py-1.5 rounded transition-all flex items-center gap-2 text-xs md:text-sm uppercase font-oswald tracking-widest font-bold border ${
                theme === 'light'
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 shadow-sm'
                  : 'bg-white/5 hover:bg-white/10 text-gray-200 border-white/10 hover:text-[#d10a0a]'
              }`}
              title={theme === 'light' ? 'Alternar para Tema Escuro' : 'Alternar para Tema Claro'}
            >
              {theme === 'light' ? (
                <>
                  <Moon size={16} weight="fill" className="text-[#d10a0a]" />
                  <span className="hidden sm:inline">Tema Escuro</span>
                </>
              ) : (
                <>
                  <Sun size={16} weight="fill" className="text-[#d10a0a]" />
                  <span className="hidden sm:inline">Tema Claro</span>
                </>
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                window.open("/pdv/espelho", "_blank");
              }}
              className={`p-2 rounded transition-colors flex items-center gap-2 text-sm uppercase font-oswald tracking-widest ${
                theme === 'light' ? 'text-slate-600 hover:text-[#d10a0a] hover:bg-slate-100' : 'text-gray-400 hover:text-[#d10a0a] hover:bg-white/5'
              }`}
              title="Abrir Exibição Espelhada"
            >
              <ArrowSquareOut size={20} /> <span className="hidden sm:inline">ESPELHAR</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen().catch((err) => {
                    console.error(
                      `Erro ao alternar tela cheia: ${err.message}`,
                    );
                  });
                } else {
                  document.exitFullscreen();
                }
              }}
              className={`p-2 rounded transition-colors flex items-center gap-2 text-sm uppercase font-oswald tracking-widest ${
                theme === 'light' ? 'text-slate-600 hover:text-[#d10a0a] hover:bg-slate-100' : 'text-gray-400 hover:text-[#d10a0a] hover:bg-white/5'
              }`}
              title="Alternar Tela Cheia"
            >
              <CornersOut size={20} /> <span className="hidden sm:inline">TELA CHEIA</span>
            </button>
          </div>
        </div>

        <div className="shrink-0 custom-scrollbar overflow-x-auto pb-1 -mx-2 md:mx-0 px-2 md:px-0 snap-x snap-mandatory">
          <div className="flex gap-2 min-w-max">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const IconComponent = tab.icon;
              const isLockedTab = !caixaAberto && (tab.id === 'caixa' || tab.id === 'entrada' || tab.id === 'consumo');
              
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                     setActiveTab(tab.id);
                  }}
                  className={`flex items-center gap-2 font-oswald text-sm md:text-base uppercase tracking-widest px-4 md:px-6 py-2 md:py-2.5 min-h-[42px] rounded-t-lg transition-all relative select-none touch-manipulation active:scale-[0.98] snap-start ${
                    isActive
                      ? "border-b-2 border-[#d10a0a] text-[#d10a0a] font-bold " + (theme === 'light' ? 'bg-indigo-50/80' : 'bg-white/10')
                      : (theme === 'light' ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-b-2 border-transparent' : 'text-gray-400 hover:text-white hover:bg-white/5 border-b-2 border-transparent')
                  } ${isLockedTab ? "opacity-80" : ""}`}
                >
                  <IconComponent
                    size={20}
                    className="shrink-0"
                    weight={isActive ? "fill" : "regular"}
                  />
                  <span>{tab.label}</span>
                  {isLockedTab && (
                    <span title="Caixa Fechado" className="inline-flex items-center shrink-0 ml-0.5">
                      <Lock
                        size={15}
                        weight="bold"
                        className={isActive ? 'text-[#d10a0a]' : (theme === 'light' ? 'text-slate-500' : 'text-gray-400')}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {avisoFechamento && (
          <div className="bg-red-700 border border-red-600 text-white font-barlow py-3 px-4 shadow-2xl mt-3 rounded flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-black/30 border border-white/20 flex items-center justify-center text-white shrink-0 text-xl font-bold">
                ⏰
              </div>
              <div>
                <div className="font-oswald uppercase tracking-wider text-sm md:text-base font-bold flex items-center gap-2 flex-wrap">
                  <span className="text-white">ATENÇÃO: O EVENTO ENCERROU ÀS {horarioEncerramentoEvento}</span>
                  <span className="bg-black/40 text-white text-[11px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border border-white/20">
                    FECHAMENTO PENDENTE
                  </span>
                </div>
                <div className="text-xs md:text-sm text-gray-100 mt-0.5">
                  O caixa deve ser fechado. Tempo restante para auto-fechamento e liberação de armários:{" "}
                  <strong className="text-yellow-300 font-mono text-sm md:text-base bg-black/40 px-2 py-0.5 rounded border border-yellow-300/30 inline-block mt-0.5">
                    {tempoRestanteFechamento || `até ${tempoLimiteHoras}h`}
                  </strong>
                </div>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('fechamento')}
              className="bg-[#d10a0a] hover:bg-[#b00808] text-white px-5 py-2.5 rounded text-xs md:text-sm font-oswald uppercase tracking-widest font-bold transition-colors shadow-lg shrink-0 flex items-center gap-2"
            >
              Ir para Fechamento de Caixa →
            </button>
          </div>
        )}
      </div>

      {/* ÁREA PRINCIPAL */}
      <main className={`flex-1 flex flex-col overflow-hidden ${
        theme === 'light' ? 'bg-[#f0f2f5]' : 'bg-[var(--theme-bg-primary,#000000)]'
      }`}>
        {/* Dynamic content rendering based on active tab */}
        <div className={`flex-1 custom-scrollbar ${activeTab === 'consumo' ? 'overflow-hidden p-2 md:p-4 flex flex-col min-h-0' : 'overflow-y-auto p-4 md:p-8'}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full flex flex-col min-h-0"
            >
              {renderTab()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
