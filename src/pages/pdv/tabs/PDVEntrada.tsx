import React, { useState, useEffect } from 'react';
import { Door, Package, LockKey, Backpack, Wind, Plus, Trash, MagnifyingGlass, X, Gear, IdentificationCard, WhatsappLogo, EnvelopeSimple, Warning, CheckCircle, ClockCountdown, Receipt, ArrowsLeftRight } from '@phosphor-icons/react';
import { collection, doc, getDocs, getDoc, setDoc, query, where, updateDoc, writeBatch, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '../../../lib/pdvDb';
import { PDVCrmSearchModal } from './PDVCrmSearchModal';
import { registrarAuditoria } from '../utils/auditoria';
import { isVipVitalicio } from '../../../utils/crm';
import { ensurePdvArmariosSeeded } from '../../../utils/pdvSeedHelper';

export function PDVEntrada({ setActiveTab, setActiveComandaId, eventoCaixa, caixaAberto, theme = "light" }: any) {
  const isLight = theme === "light";
  const [armarios, setArmarios] = useState<any[]>([]);
  const [showModalSemCaixa, setShowModalSemCaixa] = useState<any | null>(null);
  const [finalizandoSemCaixa, setFinalizandoSemCaixa] = useState(false);
  const [locTimer, setLocTimer] = useState<{
    status: 'aguardando' | 'em_andamento' | 'tolerancia' | 'overtime';
    tempoTexto: string;
    subTexto: string;
    inicioStr: string;
    fimStr: string;
  }>({
    status: 'em_andamento',
    tempoTexto: '--:--',
    subTexto: '',
    inicioStr: '20:00',
    fimStr: '22:00'
  });

  useEffect(() => {
    if (!eventoCaixa?.isLocacao) return;

    const calc = () => {
      const now = new Date();
      const dateStr = eventoCaixa?.date || eventoCaixa?.locacaoData?.dataLocacao || now.toISOString().split('T')[0];
      const startStr = eventoCaixa?.startTime || eventoCaixa?.locacaoData?.horarioInicio || '20:00';
      const endStr = eventoCaixa?.closingTime || eventoCaixa?.locacaoData?.horarioFimPrevisto || '22:00';
      const duracaoHoras = Number(eventoCaixa?.duracaoHoras || eventoCaixa?.locacaoData?.duracaoHoras || 2);

      const [y, m, d] = dateStr.includes('-') ? dateStr.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1, now.getDate()];
      const [startH, startM] = startStr.includes(':') ? startStr.split(':').map(Number) : [20, 0];
      const dtInicio = new Date(y, m - 1, d, startH, startM, 0, 0);

      let dtTermino: Date;
      if (endStr && endStr.includes(':')) {
        const [endH, endM] = endStr.split(':').map(Number);
        dtTermino = new Date(y, m - 1, d, endH, endM, 0, 0);
        if (dtTermino <= dtInicio) {
          dtTermino.setDate(dtTermino.getDate() + 1);
        }
      } else {
        dtTermino = new Date(dtInicio.getTime() + duracaoHoras * 3600 * 1000);
      }

      const diffMs = dtTermino.getTime() - now.getTime();
      const diffStartMs = now.getTime() - dtInicio.getTime();
      const pad = (n: number) => String(n).padStart(2, '0');

      if (diffStartMs < 0) {
        // Antes do início contratado
        const faltaMs = Math.abs(diffStartMs);
        const h = Math.floor(faltaMs / 3600000);
        const min = Math.floor((faltaMs % 3600000) / 60000);
        const sec = Math.floor((faltaMs % 60000) / 1000);
        setLocTimer({
          status: 'aguardando',
          tempoTexto: h > 0 ? `Inicia em ${h}h ${pad(min)}m` : `Inicia em ${pad(min)}m ${pad(sec)}s`,
          subTexto: 'Aguardando início',
          inicioStr: startStr,
          fimStr: endStr
        });
        return;
      }

      if (diffMs > 0) {
        // Em andamento dentro do horário contratado
        const h = Math.floor(diffMs / 3600000);
        const min = Math.floor((diffMs % 3600000) / 60000);
        const sec = Math.floor((diffMs % 60000) / 1000);
        const isUltimos15 = diffMs <= 15 * 60 * 1000;
        setLocTimer({
          status: 'em_andamento',
          tempoTexto: h > 0 ? `${h}h ${pad(min)}m ${pad(sec)}s` : `${pad(min)}m ${pad(sec)}s`,
          subTexto: isUltimos15 ? '⚠️ Últimos 15 min' : 'Tempo restante',
          inicioStr: startStr,
          fimStr: endStr
        });
      } else {
        // Passou do horário previsto
        const atrasoMs = Math.abs(diffMs);
        const atrasoMin = Math.floor(atrasoMs / 60000);
        const atrasoSec = Math.floor((atrasoMs % 60000) / 1000);

        if (atrasoMin <= 30) {
          const tolRestante = 30 - atrasoMin;
          setLocTimer({
            status: 'tolerancia',
            tempoTexto: `+${pad(atrasoMin)}m ${pad(atrasoSec)}s`,
            subTexto: `Tolerância (${tolRestante}m rest.)`,
            inicioStr: startStr,
            fimStr: endStr
          });
        } else {
          const hExtra = Math.ceil(atrasoMin / 60);
          const hCount = Math.floor(atrasoMs / 3600000);
          const mCount = Math.floor((atrasoMs % 3600000) / 60000);
          const sCount = Math.floor((atrasoMs % 60000) / 1000);
          setLocTimer({
            status: 'overtime',
            tempoTexto: `+${hCount}h ${pad(mCount)}m ${pad(sCount)}s`,
            subTexto: `Hora Extra (+${hExtra}h)`,
            inicioStr: startStr,
            fimStr: endStr
          });
        }
      }
    };

    calc();
    const interval = setInterval(calc, 1000);
    return () => clearInterval(interval);
  }, [eventoCaixa]);
  const [loading, setLoading] = useState(true);
  const [filtroCat, setFiltroCat] = useState('Todos');
  const [showConfig, setShowConfig] = useState(false);
  const [showEntryModal, setShowEntryModal] = useState<any>(null); // holds locker object
  const [showCaixaClosedModal, setShowCaixaClosedModal] = useState(false);
  const [categorias, setCategorias] = useState<string[]>([]);
  const [catConfig, setCatConfig] = useState<any[]>([]);
  const [comandasAbertasMap, setComandasAbertasMap] = useState<Record<string, any>>({});
  const [clientsWithStar, setClientsWithStar] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const checkClientsStar = async () => {
      const activeComandas = Object.values(comandasAbertasMap);
      if (activeComandas.length === 0) return;

      const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
      const nowMs = Date.now();
      const newStarMap: Record<string, boolean> = { ...clientsWithStar };
      let hasChanges = false;

      for (const cmd of activeComandas) {
        const cId = cmd.clienteId;
        const cCpf = (cmd.clienteCpf || '').replace(/\D/g, '');
        const key = cId || cCpf;
        if (!key || newStarMap[key] !== undefined) continue;

        if (cmd.temEstrelaVisitas !== undefined) {
          newStarMap[key] = !!cmd.temEstrelaVisitas;
          hasChanges = true;
          continue;
        }

        try {
          const pastSnap = await getDocs(
            query(collection(db, 'comandas'), where('clienteId', '==', cId))
          );
          let count90 = 0;
          pastSnap.forEach((d) => {
            const data = d.data();
            const dStr = data.horaEntrada || data.createdAt || data.data || data.horaSaida;
            if (dStr) {
              const t = new Date(dStr).getTime();
              if (!isNaN(t) && (nowMs - t) <= ninetyDaysMs) {
                count90++;
              }
            }
          });
          newStarMap[key] = count90 >= 15;
          hasChanges = true;
        } catch (e) {
          // ignore
        }
      }

      if (hasChanges) {
        setClientsWithStar(newStarMap);
      }
    };

    checkClientsStar();
  }, [comandasAbertasMap]);

  const getIconForCategory = (cat: string) => {
     const cfg = catConfig.find(c => c.nome === cat);
     const iconeStr = cfg?.icone?.toLowerCase() || cat.toLowerCase();
     if (iconeStr.includes('fumante') || iconeStr.includes('wind')) return Wind;
     if (iconeStr.includes('extra') || iconeStr.includes('bag') || iconeStr.includes('package')) return Package;
     if (iconeStr.includes('grande') || iconeStr.includes('backpack')) return Backpack;
     return LockKey;
  };

  const getActiveDate = () => {
    if (eventoCaixa && eventoCaixa.date) {
      return eventoCaixa.date;
    }
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  };

  const isEventToday = (evDateStr: string | null) => {
    if (!evDateStr) return false;
    const actDate = getActiveDate();
    const actDateBR = actDate.split('-').reverse().join('/');
    const clean = evDateStr.split(/[\s,T]+/)[0].trim();
    if (clean === actDate || clean === actDateBR) return true;
    if (clean.includes('/')) {
      const [d, m, y] = clean.split('/');
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` === actDate;
    }
    if (clean.includes('-')) {
      const [y, m, d] = clean.split('-');
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` === actDate;
    }
    return false;
  };

  const isEventPast = (evDateStr: string | null) => {
    if (!evDateStr) return false;
    const actDate = getActiveDate();
    const clean = evDateStr.split(/[\s,T]+/)[0].trim();
    let ymd = '';
    if (clean.includes('/')) {
      const [d, m, y] = clean.split('/');
      ymd = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    } else if (clean.includes('-')) {
      const [y, m, d] = clean.split('-');
      ymd = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
    if (!ymd) return false;
    return ymd < actDate;
  };

  const isEventFuture = (evDateStr: string | null) => {
    if (!evDateStr) return false;
    const actDate = getActiveDate();
    const clean = evDateStr.split(/[\s,T]+/)[0].trim();
    let ymd = '';
    if (clean.includes('/')) {
      const [d, m, y] = clean.split('/');
      ymd = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    } else if (clean.includes('-')) {
      const [y, m, d] = clean.split('-');
      ymd = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
    if (!ymd) return false;
    return ymd > actDate;
  };

  const formatDateDisplay = (dateStr: string | null) => {
    if (!dateStr) return '';
    const clean = String(dateStr).split(/[\s,T]+/)[0].trim();
    if (clean.includes('/')) return clean;
    if (clean.includes('-')) {
      const [y, m, d] = clean.split('-');
      return `${d}/${m}/${y}`;
    }
    return clean;
  };

  const fetchArmarios = async (isBackground = false) => {
    if (!isBackground && armarios.length === 0) {
      setLoading(true);
    }
    
    // Garante configuração e documentos 001 a 100 na coleção pdv_armarios (não destrutivo)
    const { configsArm, armariosList } = await ensurePdvArmariosSeeded();
    setCatConfig(configsArm);
    let data = armariosList as any[];
    
    // extrair categorias unicas
    const cats = configsArm.map((c: any) => c.nome);
    setCategorias(cats);

    // Quando o caixa está fechado, NENHUM armário pode permanecer ocupado (shifts encerrados)
    if (!caixaAberto) {
      data.forEach((a: any) => {
        if (a.status === 'ocupado') {
          updateDoc(doc(db, 'pdv_armarios', a.id), {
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
          }).catch((err) => console.error(`[PDVEntrada] Erro ao liberar armário órfão #${a.numero}:`, err));
          a.status = 'livre';
          a.clienteNome = '';
          a.comandaAtualId = '';
          a.horaEntrada = null;
        }
      });
    }
    
    // Normalize reservations so that only reservations matching the active date are displayed
    const getActiveDate = () => {
      if (eventoCaixa && eventoCaixa.date) {
        return eventoCaixa.date;
      }
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    };

    const activeDate = getActiveDate();
    const activeDateBR = activeDate.split('-').reverse().join('/');

    // 1. RETRIEVE ALL EVENTS TO MAP TITLES TO DATES
    const eventDateMap: Record<string, string> = {};
    let eventsSnap: any = null;
    try {
      eventsSnap = await getDocs(collection(db, 'events'));
      eventsSnap.docs.forEach((doc: any) => {
        const evData = doc.data();
        if (evData.title && evData.date) {
          eventDateMap[evData.title.toUpperCase().trim()] = evData.date;
        }
      });
    } catch (errEv) {
      console.error("Erro ao carregar eventos:", errEv);
    }

    // Helper to get eventDate from purchase/order document
    const getEventDateOfDoc = (c: any) => {
      if (c.eventDate) return c.eventDate;
      if (c.dateStr) {
        const parts = c.dateStr.split('/');
        if (parts.length === 3) {
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
      }
      if (c.dataEvento) return c.dataEvento;
      
      const title = (c.ingresso?.eventoNome || c.eventoId || c.eventoNome || c.items?.title || "").toUpperCase().trim();
      if (title && eventDateMap[title]) {
        return eventDateMap[title];
      }
      return null;
    };

    const isEventToday = (evDateStr: string | null) => {
      if (!evDateStr) return false;
      const clean = evDateStr.split(/[\s,T]+/)[0].trim();
      if (clean === activeDate || clean === activeDateBR) return true;
      if (clean.includes('/')) {
        const [d, m, y] = clean.split('/');
        return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` === activeDate;
      }
      if (clean.includes('-')) {
        const [y, m, d] = clean.split('-');
        return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` === activeDate;
      }
      return false;
    };

    const isDateValidForReservation = (evDateStr: string | null) => {
      if (!evDateStr) return false;
      const clean = evDateStr.split(/[\s,T]+/)[0].trim();
      let evD: Date;
      if (clean.includes('/')) {
        const [d, m, y] = clean.split('/');
        evD = new Date(Number(y), Number(m)-1, Number(d));
      } else if (clean.includes('-')) {
        const [y, m, d] = clean.split('-');
        evD = new Date(Number(y), Number(m)-1, Number(d));
      } else {
        return false;
      }
      if (isNaN(evD.getTime())) return false;
      const actD = new Date(activeDate + 'T00:00:00'); 
      const diffTime = actD.getTime() - evD.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      // diffDays <= 0 significa que o evento é hoje ou no futuro
      // Aceitamos até 7 dias no passado se por acaso não tiver sido limpo
      return diffDays <= 7;
    };

    // Ensure reserved lockers start ONLY from locker #30 onwards.
    // Re-allocate any locker < 30 currently marked as 'reservado' to a locker >= 30.
    // Reservas automáticas iniciam estritamente a partir do armário 61
    const misplaced = data.filter((a: any) => a.status === 'reservado' && parseInt(a.numero) < 61);
    if (misplaced.length > 0) {
      const freeArmarios61Plus = data.filter((a: any) => 
        a.categoria === 'Armário' && 
        a.status === 'livre' && 
        parseInt(a.numero) >= 61 && 
        parseInt(a.numero) <= 100
      ).sort((a: any, b: any) => parseInt(b.numero) - parseInt(a.numero));

      for (const oldArm of misplaced) {
        const freeData = {
          status: 'livre',
          clienteNome: '',
          clienteEmail: '',
          clienteWhatsapp: '',
          clienteCpf: '',
          codigoSite: '',
          eventDate: null,
          reservadoEm: null
        };
        updateDoc(doc(db, 'pdv_armarios', oldArm.id), freeData).catch(e => console.error(e));

        const targetArm = freeArmarios61Plus.pop();
        if (targetArm) {
          const reservedData = {
            status: 'reservado',
            clienteNome: oldArm.clienteNome || '',
            clienteEmail: oldArm.clienteEmail || '',
            clienteWhatsapp: oldArm.clienteWhatsapp || '',
            clienteCpf: oldArm.clienteCpf || '',
            codigoSite: oldArm.codigoSite || '',
            eventDate: oldArm.eventDate || null,
            reservadoEm: oldArm.reservadoEm || new Date().toISOString()
          };
          updateDoc(doc(db, 'pdv_armarios', targetArm.id), reservedData).catch(e => console.error(e));

          const targetIdx = data.findIndex((x: any) => x.id === targetArm.id);
          if (targetIdx !== -1) {
            data[targetIdx] = { ...data[targetIdx], ...reservedData };
          }
        }

        const oldIdx = data.findIndex((x: any) => x.id === oldArm.id);
        if (oldIdx !== -1) {
          data[oldIdx] = { ...data[oldIdx], ...freeData };
        }
      }
    }

        // 1.5 DEDUPLICAR AUTOMATICAMENTE RESERVAS DUPLICADAS (ANTI-DUPLICAÇÃO ESTRITA)
    // Se dois armários tiverem o mesmo codigoSite, mantém apenas um e libera o duplicado
    const reservedCodeMap = new Map<string, any[]>();
    data.forEach((a: any) => {
      if ((a.status === 'reservado' || a.isAntecipado) && a.codigoSite) {
        const cleanCode = a.codigoSite.trim();
        if (!reservedCodeMap.has(cleanCode)) {
          reservedCodeMap.set(cleanCode, []);
        }
        reservedCodeMap.get(cleanCode)!.push(a);
      }
    });

    for (const [code, lockerList] of reservedCodeMap.entries()) {
      if (lockerList.length > 1) {
        console.warn(`[ANTI-DUPLICAÇÃO] Detectado voucher duplicado ${code} em ${lockerList.length} armários!`);
        // Manter o primeiro e liberar os outros
        const keepLocker = lockerList[0];
        for (let i = 1; i < lockerList.length; i++) {
          const dupLocker = lockerList[i];
          console.warn(`[ANTI-DUPLICAÇÃO] Liberando armário duplicado #${dupLocker.numero} (mantendo #${keepLocker.numero})`);
          const freeData = {
            status: 'livre',
            clienteNome: '',
            clienteEmail: '',
            clienteWhatsapp: '',
            clienteCpf: '',
            codigoSite: '',
            eventDate: null,
            reservadoEm: null,
            isAntecipado: false
          };
          updateDoc(doc(db, 'pdv_armarios', dupLocker.id), freeData).catch(err => console.error("Erro ao liberar duplicado:", err));
          const idx = data.findIndex((x: any) => x.id === dupLocker.id);
          if (idx !== -1) {
            data[idx] = { ...data[idx], ...freeData };
          }
        }
      }
    }

    // 2. AUTO-ALLOCATE LOCKERS FOR TODAY'S COMPRAS (APPROVED OR PENDING)
    // Regra 1: Toda compra de ingresso antecipado pelo site deve aparecer como reservado, independente se o caixa estiver aberto ou fechado.
    // Regra 2: A reserva do armário deve ser correspondente à data do evento comprado e nunca à data da compra.
    const activeEvt = eventoCaixa || (eventsSnap?.docs ? eventsSnap.docs.map((d: any) => ({ id: d.id, ...d.data() })).find((ev: any) => {
      if (ev.date === activeDate) return true;
      if (Array.isArray(ev.selectedDates) && ev.selectedDates.includes(activeDate)) return true;
      return false;
    }) : null);

    try {
      const armariosDisponiveis = data.filter((a: any) => 
        a.categoria === 'Armário' && 
        a.status === 'livre' && 
        parseInt(a.numero) >= 61 && 
        parseInt(a.numero) <= 100
      ).sort((a: any, b: any) => parseInt(a.numero) - parseInt(b.numero));

      if (armariosDisponiveis.length > 0) {
        const snapCompras = await getDocs(collection(db, 'compras')).catch(() => ({ docs: [] } as any));

        for (const compDoc of snapCompras.docs) {
          if (armariosDisponiveis.length === 0) break;
          const c = compDoc.data();

          const evDateStr = getEventDateOfDoc(c);
          const matchDate = isEventToday(evDateStr);

          let matchEvent = true;
          if (activeEvt) {
            const targetTitle = (activeEvt.title || "").toUpperCase().trim();
            const targetId = String(activeEvt.id || "");
            const docTitle = (c.nomeEvento || c.eventoId || c.ingresso?.eventoNome || c.items?.title || "").toUpperCase().trim();

            const isSpecificMatch = 
              (c.eventId && String(c.eventId) === targetId) ||
              (c.eventoId && String(c.eventoId) === targetId) ||
              (targetTitle && docTitle.includes(targetTitle));

            // Se a data bate com hoje, dá match mesmo se o título divergir levemente
            matchEvent = matchDate || isSpecificMatch;
          }

          const isEligibleStatus = ['aprovado', 'approved', 'confirmed', 'pendente', 'pending', 'pendente_mp'].includes(c.statusPagamento || c.status);

          // Quando o caixa está aberto: aloca compras de HOJE
          // Quando o caixa está fechado: aloca compras de HOJE e também compras FUTURAS para visualização de vendas futuras
          const isFuture = (evDateStr && evDateStr >= activeDate);
          const shouldAllocate = caixaAberto ? (matchDate && matchEvent) : (matchDate || isFuture);

          const voucherCode = c.codigoIngresso || compDoc.id;
          const cpfClean = (c.clienteCpf || c.customerDetails?.document || '').replace(/\D/g, '');
          const emailClean = (c.email || c.customerEmail || c.clienteEmail || '').toLowerCase().trim();

          const isUsedTicket = c.usado === true || c.status === 'usado' || c.status === 'utilizado' || c.validadoNoPDV === true || !!c.dataUso || !!c.motivoBaixa || !!c.comandaId;
          const isAlreadyInClub = Object.values(comandasAbertasMap || {}).some((cmd: any) => {
            const cmdDocSite = (cmd.ingresso?.codigoSite || '').trim();
            const cmdCpf = (cmd.clienteCpf || '').replace(/\D/g, '');
            const cmdEmail = (cmd.clienteEmail || '').toLowerCase().trim();
            return (
              (voucherCode && cmdDocSite && cmdDocSite === voucherCode) ||
              (cpfClean && cmdCpf && cmdCpf === cpfClean) ||
              (emailClean && cmdEmail && cmdEmail === emailClean)
            );
          });

          if (shouldAllocate && isEligibleStatus && !isUsedTicket && !isAlreadyInClub) {

            const existingLocker = data.find((a: any) => 
              (voucherCode && a.codigoSite === voucherCode) ||
              (cpfClean && a.clienteCpf && a.clienteCpf.replace(/\D/g, '') === cpfClean) ||
              (emailClean && a.clienteEmail && a.clienteEmail.toLowerCase().trim() === emailClean)
            );

            if (existingLocker) {
              if (!c.armarioAlocado || c.armarioAlocado !== existingLocker.numero) {
                await updateDoc(compDoc.ref, { armarioAlocado: existingLocker.numero });
              }
              continue;
            }

            let armAlocado: any = null;
            if (c.armarioAlocado) {
              const preferredLocker = armariosDisponiveis.find((a: any) => a.numero === c.armarioAlocado);
              if (preferredLocker) {
                armAlocado = preferredLocker;
                const pIdx = armariosDisponiveis.indexOf(preferredLocker);
                if (pIdx !== -1) armariosDisponiveis.splice(pIdx, 1);
              }
            }
            if (!armAlocado && armariosDisponiveis.length > 0) {
              armAlocado = armariosDisponiveis.shift();
            }

            if (armAlocado) {
              console.log(`[AUTO ALLOCATION] Automatically reserving locker #${armAlocado.numero} for ${c.clienteNome || c.nome || 'Comprador Online'} (${c.codigoIngresso})`);
              const vConsuma = Number(c.voucherConsumacao || c.creditoVoucher || (c.primeiroCadastro ? 30 : 0) || 0);
              const codConsuma = c.codigoConsumacao || (vConsuma > 0 ? `CONSUMA30-${voucherCode}` : '');
              const isPrimeiro = !!c.primeiroCadastro;

              const updateObj = {
                status: 'reservado',
                clienteNome: c.clienteNome || c.nome || c.customerName || 'Comprador Online',
                clienteEmail: c.email || c.customerEmail || c.clienteEmail || '',
                clienteWhatsapp: c.whatsapp || c.celular || c.customerCel || '',
                clienteCpf: c.clienteCpf || c.customerDetails?.document || '',
                codigoSite: voucherCode,
                eventDate: evDateStr || activeDate,
                eventoNome: c.nomeEvento || c.items?.title || c.ingresso?.eventoNome || 'Ingresso Antecipado',
                reservadoEm: new Date().toISOString(),
                isAntecipado: true,
                voucherConsumacao: vConsuma,
                creditoVoucher: vConsuma,
                codigoConsumacao: codConsuma,
                primeiroCadastro: isPrimeiro
              };
              const batch = writeBatch(db);
              batch.update(doc(db, 'pdv_armarios', armAlocado.id), updateObj);
              batch.update(compDoc.ref, { armarioAlocado: armAlocado.numero });
              await batch.commit();

              const localIdx = data.findIndex((a: any) => a.id === armAlocado.id);
              if (localIdx !== -1) {
                data[localIdx] = { ...data[localIdx], ...updateObj };
              }
            }
          }
        }
      }
    } catch (errAlloc) {
      console.error("Erro ao rodar auto alocacao em fetchArmarios:", errAlloc);
    }

    // 3. FETCH DETAILED VOUCHERS FOR ALL CURRENTLY RESERVED LOCKERS TO VERIFY DATES
    const reservedVouchers = data
      .filter((a: any) => a.status === 'reservado' && a.codigoSite)
      .map((a: any) => a.codigoSite);

    const voucherDocMap: Record<string, any> = {};

    if (reservedVouchers.length > 0) {
      try {
        const chunks: string[][] = [];
        for (let i = 0; i < reservedVouchers.length; i += 30) {
          chunks.push(reservedVouchers.slice(i, i + 30));
        }

        for (const chunk of chunks) {
          const comprasQuery = query(collection(db, 'compras'), where('codigoIngresso', 'in', chunk));
          const comprasRes = await getDocs(comprasQuery);
          comprasRes.docs.forEach(doc => {
            const d = doc.data();
            if (d.codigoIngresso) {
              voucherDocMap[d.codigoIngresso] = d;
            }
          });

          const ordersQuery = query(collection(db, 'orders'), where('voucherCode', 'in', chunk));
          const ordersRes = await getDocs(ordersQuery);
          ordersRes.docs.forEach(doc => {
            const d = doc.data();
            if (d.voucherCode && !voucherDocMap[d.voucherCode]) {
              voucherDocMap[d.voucherCode] = d;
            }
          });
        }
      } catch (err) {
        console.error("Error fetching voucher documents for normalization:", err);
      }
    }

    // 4. MAP AND FILTER RESERVATIONS THAT DO NOT BELONG TO TODAY
    const normalizedData = data.map((arm: any) => {
      if (arm.status === 'reservado') {
        if (arm.codigoSite) {
          const docData = voucherDocMap[arm.codigoSite];
          if (docData) {
            const evDate = getEventDateOfDoc(docData);
            const isToday = isEventToday(evDate) || isEventToday(arm.eventDate);
            const isValid = evDate ? isDateValidForReservation(evDate) : false;
            const isAlreadyUsed = docData.usado === true || docData.status === 'utilizado' || docData.statusPagamento === 'estornado' || docData.statusPagamento === 'cancelled';
            const hasAnotherOccupied = data.some((other: any) => other.id !== arm.id && other.status === 'ocupado' && other.codigoSite === arm.codigoSite);

            if ((!isValid && !isToday) || isAlreadyUsed || hasAnotherOccupied) {
              console.log(`[NORMALIZATION] Freeing invalid/used locker #${arm.id} for ${arm.clienteNome} (Already Used: ${isAlreadyUsed}, Another Occupied: ${hasAnotherOccupied}, Date Valid: ${isValid})`);
              
              // Free in database as well to correct bad data
              updateDoc(doc(db, 'pdv_armarios', arm.id), {
                status: 'livre',
                clienteNome: '',
                clienteEmail: '',
                clienteWhatsapp: '',
                clienteCpf: '',
                codigoSite: '',
                eventDate: null,
                reservadoEm: null,
                comandaAtualId: ''
              }).catch(e => console.error(e));

              return {
                ...arm,
                status: 'livre',
                clienteNome: '',
                clienteEmail: '',
                clienteWhatsapp: '',
                clienteCpf: '',
                codigoSite: '',
                eventDate: null,
                reservadoEm: null,
                comandaAtualId: ''
              };
            }
          }
        }
      }
      return arm;
    });

    // Sort by numero
    normalizedData.sort((a: any, b: any) => parseInt(a.numero) - parseInt(b.numero));
    setArmarios(normalizedData);
    setLoading(false);
  };

  useEffect(() => {
    fetchArmarios(false);

    // Listener em tempo real sem piscar a tela (nunca zera a grade caso venha vazio antes do seed)
    const unsub = onSnapshot(collection(db, 'pdv_armarios'), (snap) => {
      const liveData = snap.docs
        .filter((d) => d.id !== '_init')
        .map(d => ({ id: d.id, ...d.data() }));
      if (liveData.length > 0) {
        liveData.sort((a: any, b: any) => parseInt(a.numero) - parseInt(b.numero));
        setArmarios(liveData);
      }
      setLoading(false);
    }, (err) => {
      console.error("Erro no listener de armários:", err);
      setLoading(false);
    });

    // Listener em tempo real das comandas abertas para sincronizar tags dos armários
    const qComandas = query(collection(db, 'comandas'), where('status', 'in', ['aberta', 'reservado']));
    const unsubComandas = onSnapshot(qComandas, (snap) => {
      const map: Record<string, any> = {};
      snap.docs.forEach((d) => {
        map[d.id] = { id: d.id, ...d.data() };
      });
      setComandasAbertasMap(map);
    }, (err) => {
      console.error("Erro no listener de comandas no PDVEntrada:", err);
    });

    return () => {
      unsub();
      unsubComandas();
    };
  }, []);

  // Para gerenciar armários (adicionar/remover fast)
  const addArmario = async (cat: string) => {
    const numMax = Math.max(0, ...armarios.map(a => parseInt(a.numero)));
    const novoNum = (numMax + 1).toString().padStart(3, '0');
    const novo = { numero: novoNum, categoria: cat, status: 'livre', clienteNome: '', comandaAtualId: '' };
    await setDoc(doc(db, 'pdv_armarios', novoNum), novo);
    fetchArmarios(true);
  };

  const removeArmario = async (id: string, status: string) => {
    if (status !== 'livre') {
       alert("Não é possível remover armário ocupado.");
       return;
    }
    if (window.confirm("Remover este armário?")) {
      const { deleteDoc, doc: d } = await import('firebase/firestore');
      await deleteDoc(d(db, 'pdv_armarios', id));
      fetchArmarios(true);
    }
  };

  const [showOccupiedActionModal, setShowOccupiedActionModal] = useState<any>(null);
  const [transferLockerMode, setTransferLockerMode] = useState<any>(null); // holds the source armário to transfer FROM
  const [confirmTransfer, setConfirmTransfer] = useState<{from: any, to: any, displacementLocker?: any} | null>(null);

  const executeTransfer = async () => {
     if (!confirmTransfer) return;
     const { from: fromArm, to: toArm, displacementLocker } = confirmTransfer;
     try {
        setLoading(true);
        const { updateDoc, addDoc, collection, doc, getDoc } = await import('firebase/firestore');
        
        // 0. Verify destination locker
        const destArmDoc = await getDoc(doc(db, 'pdv_armarios', toArm.id));
        if (destArmDoc.exists()) {
           const destArmData = destArmDoc.data();
           if (destArmData.comandaAtualId) {
              alert(`O armário ${toArm.numero} já possui comanda ativa em uso por outro cliente!`);
              setConfirmTransfer(null);
              setTransferLockerMode(null);
              fetchArmarios();
              return;
           }
        }

        const batch = writeBatch(db);

        // Se o armário de destino tiver uma reserva e houver armário de realocação:
        if (toArm.status === 'reservado' && displacementLocker) {
           const dispRef = doc(db, 'pdv_armarios', displacementLocker.id);
           batch.update(dispRef, {
              status: 'reservado',
              clienteNome: toArm.clienteNome || '',
              clienteWhatsapp: toArm.clienteWhatsapp || '',
              clienteEmail: toArm.clienteEmail || '',
              clienteCpf: toArm.clienteCpf || '',
              codigoSite: toArm.codigoSite || null,
              eventoNome: toArm.eventoNome || null,
              eventDate: toArm.eventDate || null,
              reservadoEm: toArm.reservadoEm || new Date().toISOString(),
              isAntecipado: true,
              primeiroCadastro: !!toArm.primeiroCadastro,
              creditoVoucher: toArm.creditoVoucher || 0,
              voucherConsumacao: toArm.voucherConsumacao || 0,
              codigoConsumacao: toArm.codigoConsumacao || null
           });

           if (toArm.codigoSite) {
              const qDisplaced = query(collection(db, 'compras'), where('codigoIngresso', '==', toArm.codigoSite.trim()));
              const snapDisplaced = await getDocs(qDisplaced);
              snapDisplaced.forEach(cd => {
                 batch.update(cd.ref, { armarioAlocado: displacementLocker.numero });
              });
           }
        }

        const comandaData = fromArm.comandaAtualId ? comandasAbertasMap[fromArm.comandaAtualId] : null;
        const tipoIngresso = fromArm.tipoIngresso || comandaData?.ingresso?.tipo || comandaData?.tipoIngresso || null;
        const subTipoIngresso = fromArm.subTipoIngresso || comandaData?.ingresso?.subTipo || comandaData?.subTipoIngresso || null;
        const isVipCortesia = !!(fromArm.isVipCortesia || comandaData?.isVipCortesia || (tipoIngresso && tipoIngresso.toLowerCase().includes('vip')));
        const isAniversariante = !!(fromArm.isAniversariante || comandaData?.isAniversariante || (subTipoIngresso && subTipoIngresso.toLowerCase().includes('aniver')));
        const isNovoCliente = !!(fromArm.isNovoCliente || comandaData?.isNovoCliente);
        const isAntecipado = !!(fromArm.isAntecipado || comandaData?.isAntecipado || (tipoIngresso && tipoIngresso.toLowerCase().includes('site')));
        const isPromo = !!(fromArm.isPromo || comandaData?.isPromo || (tipoIngresso && tipoIngresso.toLowerCase().includes('promo')));
        const temEstrelaVisitas = !!(fromArm.temEstrelaVisitas || comandaData?.temEstrelaVisitas || (Number(fromArm.visitas90Dias || comandaData?.visitas90Dias || 0) >= 15));
        const visitas90Dias = Number(fromArm.visitas90Dias || comandaData?.visitas90Dias || 0);
        const totalVisitas = Number(fromArm.totalVisitas || comandaData?.totalVisitas || 0);

        const isVipVitalicioFlag = !!(
           fromArm.isVipVitalicio ||
           comandaData?.isVipVitalicio ||
           isVipVitalicio(fromArm) ||
           isVipVitalicio(comandaData)
        );

        // 1. Update comanda to point to new armário (se houver comanda vinculada)
        if (fromArm.comandaAtualId) {
           const comandaRef = doc(db, 'comandas', fromArm.comandaAtualId);
           batch.update(comandaRef, { 
              armarioNumero: toArm.numero,
              armarioId: toArm.id
           });
        }
        
        // 2. Update new armário with client/comanda info
        const novoArmRef = doc(db, 'pdv_armarios', toArm.id);
        batch.update(novoArmRef, {
           status: 'ocupado',
           clienteNome: fromArm.clienteNome || comandaData?.clienteNome || '',
           clienteWhatsapp: fromArm.clienteWhatsapp || comandaData?.clienteWhatsapp || '',
           clienteEmail: fromArm.clienteEmail || comandaData?.clienteEmail || '',
           clienteCpf: fromArm.clienteCpf || comandaData?.clienteCpf || '',
           comandaAtualId: fromArm.comandaAtualId || '',
           horaEntrada: fromArm.horaEntrada || new Date().toISOString(),
           eventDate: fromArm.eventDate || null,
           eventoNome: fromArm.eventoNome || null,
           tipoIngresso,
           subTipoIngresso,
           isVipCortesia,
           isVipVitalicio: isVipVitalicioFlag,
           isAniversariante,
           isNovoCliente,
           temEstrelaVisitas,
           visitas90Dias,
           totalVisitas,
           isAntecipado,
           isPromo,
           codigoSite: fromArm.codigoSite || comandaData?.ingresso?.codigoSite || null
        });

        // 3. Clear old armário completely
        const velhoArmRef = doc(db, 'pdv_armarios', fromArm.id);
        batch.update(velhoArmRef, {
           status: 'livre',
           codigoConsumacao: null,
           codigoVoucherAplicado: null,
           creditoVoucher: 0,
           voucherConsumacao: 0,
           reservadoEm: null,
           clienteNome: '',
           clienteWhatsapp: '',
           clienteEmail: '',
           clienteCpf: '',
           comandaAtualId: '',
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
           isPromo: false
        });

        // 4. Log transfer
        const logRef = doc(collection(db, 'pdv_logs'));
        batch.set(logRef, {
           type: 'transfer_comanda',
           armarioAntigo: fromArm.numero,
           armarioNovo: toArm.numero,
           comandaId: fromArm.comandaAtualId,
           clienteNome: fromArm.clienteNome || '',
           dataHora: new Date().toISOString(),
           operador: localStorage.getItem('pdv_funcionarioCaixa') || 'Operador',
        });

        // Sincronizar compras do cliente transferido (atualiza para novo armário e marca usado)
        const movedSiteCode = fromArm.codigoSite || comandaData?.ingresso?.codigoSite;
        if (movedSiteCode) {
           const qMoved = query(collection(db, 'compras'), where('codigoIngresso', '==', movedSiteCode.trim()));
           const snapMoved = await getDocs(qMoved);
           snapMoved.forEach(cd => {
              batch.update(cd.ref, { 
                 armarioAlocado: toArm.numero,
                 usado: true,
                 status: 'usado',
                 validadoNoPDV: true,
                 dataUso: new Date().toISOString()
              });
           });
        }

        // Desvincular qualquer compra que ainda aponte para o armário antigo liberado
        const qOldComp = query(collection(db, 'compras'), where('armarioAlocado', '==', fromArm.numero));
        const snapOld = await getDocs(qOldComp);
        snapOld.forEach(cd => {
           if (cd.data().codigoIngresso !== movedSiteCode) {
              batch.update(cd.ref, { armarioAlocado: null });
           }
        });

        await batch.commit();

        setConfirmTransfer(null);
        setTransferLockerMode(null);
        fetchArmarios();
     } catch (e) {
        console.error(e);
        alert("Erro ao transferir comanda.");
     } finally {
        setLoading(false);
     }
  };

  const handleOpenLocker = async (arm: any) => {
    // Se for reserva de evento passado (sem caixa aberto), abre o modal de resolução mesmo se caixa fechado
    if (arm.status === 'reservado' && isEventPast(arm.eventDate)) {
      setShowModalSemCaixa(arm);
      return;
    }

    if (!caixaAberto) {
      setShowCaixaClosedModal(true);
      return;
    }

    if (transferLockerMode) {
      if (arm.id === transferLockerMode.id) {
         setTransferLockerMode(null);
         return;
      }
      if (arm.comandaAtualId) {
         alert(`O armário ${arm.numero} já possui uma comanda ativa em uso por outro cliente.`);
         return;
      }

      let displacementLocker: any = null;
      if (arm.status === 'reservado') {
         // Encontra o próximo armário livre para realocar a reserva existente (prioriza >= 61)
         const free61Plus = armarios.filter((a: any) => 
            a.categoria === 'Armário' && 
            a.status === 'livre' && 
            a.id !== transferLockerMode.id && 
            a.id !== arm.id && 
            parseInt(a.numero) >= 61 && 
            parseInt(a.numero) <= 100
         ).sort((a: any, b: any) => parseInt(a.numero) - parseInt(b.numero));

         if (free61Plus.length > 0) {
            displacementLocker = free61Plus[0];
         } else {
            const anyFree = armarios.filter((a: any) => 
               a.categoria === 'Armário' && 
               a.status === 'livre' && 
               a.id !== transferLockerMode.id && 
               a.id !== arm.id
            ).sort((a: any, b: any) => parseInt(a.numero) - parseInt(b.numero));
            if (anyFree.length > 0) {
               displacementLocker = anyFree[0];
            }
         }
      }
      
      setConfirmTransfer({ from: transferLockerMode, to: arm, displacementLocker });
      return;
    }

    if (arm.status === 'livre' || arm.status === 'reservado') {
       setShowEntryModal(arm);
    } else {
       if (setActiveComandaId && setActiveTab && arm.comandaAtualId) {
          setShowOccupiedActionModal(arm);
       } else {
          alert(`Armário ${arm.numero} em uso por ${arm.clienteNome || 'Cliente não identificado'}, mas sem comanda vinculada no sistema atual.`);
       }
    }
  };

  const isOver24h = (isoString?: string) => {
    if (!isoString) return false;
    const then = new Date(isoString).getTime();
    const now = Date.now();
    return (now - then) > 24 * 60 * 60 * 1000;
  };

  const addArmarioExtra = async () => {
    if (!caixaAberto) {
       setShowCaixaClosedModal(true);
       return;
    }
    const todosExtras = armarios.filter(a => a.categoria === 'Extra');
    const todosNums = todosExtras.map(a => parseInt(a.numero)).filter(n => !isNaN(n));
    const maxNum = todosNums.length > 0 ? Math.max(...todosNums) : Math.max(0, ...armarios.map(a => parseInt(a.numero)).filter(n => !isNaN(n)));
    const novoNum = (maxNum + 1).toString().padStart(3, '0');
    
    const novo = {
      numero: novoNum,
      categoria: 'Extra',
      status: 'livre',
      clienteNome: '',
      comandaAtualId: ''
    };
    
    setLoading(true);
    try {
      await setDoc(doc(db, 'pdv_armarios', novoNum), novo);
      await fetchArmarios();
    } catch (error) {
      console.error("Erro ao criar armário extra:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizarReservaSemCaixa = async (arm: any) => {
    if (!arm) return;
    const confirmAction = window.confirm(`Deseja realmente finalizar a reserva e dar baixa no ingresso de ${arm.clienteNome || 'Cliente'} (Armário #${arm.numero})?`);
    if (!confirmAction) return;

    setFinalizandoSemCaixa(true);
    try {
      const agora = new Date().toISOString();
      if (arm.codigoSite) {
        let targetRef = null;
        const compRef = doc(db, 'compras', arm.codigoSite);
        const compSnap = await getDoc(compRef);
        if (compSnap.exists()) {
          targetRef = compRef;
        } else {
          const qCode = query(collection(db, 'compras'), where('codigoIngresso', '==', arm.codigoSite));
          const snapCode = await getDocs(qCode);
          if (!snapCode.empty) targetRef = snapCode.docs[0].ref;
        }

        if (targetRef) {
          const compData = (await getDoc(targetRef)).data() as any;
          await updateDoc(targetRef, {
            usado: true,
            status: 'usado',
            validadoNoPDV: true,
            dataUso: agora,
            dataUtilizacao: agora,
            motivoBaixa: 'Baixa manual no PDV - evento passado sem abertura de caixa',
            armarioAlocado: null
          });

          if (compData?.orderId) {
            try {
              await updateDoc(doc(db, 'orders', compData.orderId), {
                usado: true,
                status: 'usado',
                dataUso: agora
              });
            } catch (eOrd) {}
          }
        }
      }

      await updateDoc(doc(db, 'pdv_armarios', arm.id), {
        status: 'livre',
        clienteNome: '',
        clienteEmail: '',
        clienteWhatsapp: '',
        clienteCpf: '',
        codigoSite: '',
        comandaAtualId: '',
        horaEntrada: null,
        eventDate: null,
        eventoNome: '',
        reservadoEm: null,
        isAntecipado: false
      });

      try {
        await addDoc(collection(db, 'pdv_logs'), {
          tipoAcao: 'baixa_reserva_sem_caixa',
          usuario: sessionStorage.getItem('adminUsername') || 'Balcão PDV',
          status: 'ativo',
          timestamp: agora,
          detalhes: {
            armarioNumero: arm.numero,
            clienteNome: arm.clienteNome,
            codigoSite: arm.codigoSite,
            eventoNome: arm.eventoNome,
            eventDate: arm.eventDate
          }
        });
      } catch (eLog) {}

      setShowModalSemCaixa(null);
      await fetchArmarios();
      alert(`✅ Reserva do Armário #${arm.numero} finalizada e armário liberado!`);
    } catch (err: any) {
      console.error('Erro ao finalizar reserva sem caixa:', err);
      alert('Erro ao finalizar reserva: ' + (err.message || 'Erro desconhecido'));
    } finally {
      setFinalizandoSemCaixa(false);
    }
  };

  const handleFinalizarTodosSemCaixa = async () => {
    const list = armarios.filter((a: any) => a.status === 'reservado' && isEventPast(a.eventDate));
    if (list.length === 0) return;

    const confirmAction = window.confirm(`Deseja realmente finalizar todas as ${list.length} reservas de eventos passados e liberar os armários?`);
    if (!confirmAction) return;

    setFinalizandoSemCaixa(true);
    try {
      const agora = new Date().toISOString();
      for (const arm of list) {
        if (arm.codigoSite) {
          try {
            let targetRef = null;
            const compRef = doc(db, 'compras', arm.codigoSite);
            const compSnap = await getDoc(compRef);
            if (compSnap.exists()) {
              targetRef = compRef;
            } else {
              const qCode = query(collection(db, 'compras'), where('codigoIngresso', '==', arm.codigoSite));
              const snapCode = await getDocs(qCode);
              if (!snapCode.empty) targetRef = snapCode.docs[0].ref;
            }

            if (targetRef) {
              const compData = (await getDoc(targetRef)).data() as any;
              await updateDoc(targetRef, {
                usado: true,
                status: 'usado',
                validadoNoPDV: true,
                dataUso: agora,
                dataUtilizacao: agora,
                motivoBaixa: 'Baixa manual em lote no PDV - eventos passados sem abertura de caixa',
                armarioAlocado: null
              });

              if (compData?.orderId) {
                try {
                  await updateDoc(doc(db, 'orders', compData.orderId), {
                    usado: true,
                    status: 'usado',
                    dataUso: agora
                  });
                } catch (eOrd) {}
              }
            }
          } catch (eComp) {
            console.error(`Erro ao dar baixa na compra ${arm.codigoSite}:`, eComp);
          }
        }

        try {
          await updateDoc(doc(db, 'pdv_armarios', arm.id), {
            status: 'livre',
            clienteNome: '',
            clienteEmail: '',
            clienteWhatsapp: '',
            clienteCpf: '',
            codigoSite: '',
            comandaAtualId: '',
            horaEntrada: null,
            eventDate: null,
            eventoNome: '',
            reservadoEm: null,
            isAntecipado: false
          });
        } catch (eArm) {
          console.error(`Erro ao liberar armário ${arm.id}:`, eArm);
        }
      }

      await fetchArmarios();
      alert(`✅ ${list.length} reservas de eventos passados foram finalizadas com sucesso e os armários liberados!`);
    } catch (err: any) {
      console.error('Erro ao finalizar reservas em lote:', err);
      alert('Erro ao finalizar reservas: ' + (err.message || 'Erro desconhecido'));
    } finally {
      setFinalizandoSemCaixa(false);
    }
  };

  const displayedArmarios = armarios.map(arm => {
    // Quando o caixa estiver aberto, exibe como livre apenas reservas de eventos FUTUROS (liberando armários para o turno de hoje)
    // Reservas de eventos PASSADOS (SEM CAIXA) e de HOJE permanecem visíveis para atendimento ou finalização!
    if (caixaAberto && arm.status === 'reservado') {
      if (isEventFuture(arm.eventDate)) {
        return {
          ...arm,
          status: 'livre',
          clienteNome: '',
          eventoNome: '',
          codigoSite: '',
          isAntecipado: false
        };
      }
    }
    return arm;
  });

  const filteredArmarios = filtroCat === 'Todos' ? displayedArmarios : displayedArmarios.filter(a => a.categoria === filtroCat);

  const getIconColorForCat = (cat: string) => {
     if (isLight) {
       if (cat === 'Fumante') return 'text-cyan-800';
       if (cat === 'Armário') return 'text-amber-800';
       if (cat === 'Grande') return 'text-rose-800';
       if (cat === 'Extra') return 'text-purple-900';
       return 'text-slate-700';
     }
     if (cat === 'Fumante') return 'text-cyan-500';
     if (cat === 'Armário') return 'text-yellow-600';
     if (cat === 'Grande') return 'text-rose-400';
     if (cat === 'Extra') return 'text-purple-400';
     return 'text-white';
  };

  const getLockerTag = (arm: any, comanda?: any): { label: string; bgClass: string } | null => {
    // 0. SE O ARMÁRIO ESTIVER LIVRE, NUNCA EXIBE TAG! A tag pertence exclusivamente à pessoa/comanda ativa
    if (arm.status === 'livre' || !arm.status) {
      return null;
    }

    // 1. Overdue (+24h)
    if (arm.status === 'ocupado' && isOver24h(arm.horaEntrada)) {
      return { 
        label: '+24H', 
        bgClass: isLight 
          ? 'bg-rose-800 text-white font-bold shadow-sm' 
          : 'bg-red-600 text-white font-black' 
      };
    }

    // 1.5 Bate e Volta Ativo
    const isLockerBateVolta = comanda ? !!(comanda.isBateVolta || comanda.bateVoltaReservada) : !!(arm.isBateVolta || arm.bateVoltaReservada);
    if (isLockerBateVolta) {
      return { 
        label: 'BATE E VOLTA', 
        bgClass: isLight 
          ? 'bg-cyan-700 text-white font-bold shadow-sm' 
          : 'bg-cyan-500 text-black font-black shadow-[0_0_8px_rgba(6,182,212,0.4)]' 
      };
    }

    // 2. TAG antecipado enquanto NÃO ATIVADO (status === 'reservado')
    if (arm.status === 'reservado') {
      if (isEventPast(arm.eventDate)) {
        return { 
          label: 'SEM CAIXA', 
          bgClass: isLight 
            ? 'bg-amber-700 text-white font-bold shadow-sm' 
            : 'bg-amber-600 text-white font-black' 
        };
      }

      // Identificação visual de VIP Melhores Clientes (Halloween 31/10)
      const isMelhorClienteVip = !!(
        arm.isTop30Vip ||
        arm.subTipoVip === 'melhor_cliente' ||
        arm.subTipoIngresso === 'melhor_cliente' ||
        (arm.codigoSite && String(arm.codigoSite).startsWith('VIPENTRADA-')) ||
        (arm.eventoNome && String(arm.eventoNome).includes('Entrada VIP Cortesia'))
      );

      if (isMelhorClienteVip) {
        return { 
          label: 'MELHOR CLIENTE', 
          bgClass: isLight 
            ? 'bg-purple-900 text-amber-300 font-bold shadow-sm border border-amber-400/50' 
            : 'bg-purple-950 text-amber-300 font-black shadow-md border border-amber-400/50' 
        };
      }

      const hasConsumo = Number(arm.voucherConsumacao || arm.creditoVoucher || 0) > 0 || arm.primeiroCadastro;
      return { 
        label: hasConsumo ? 'ANTECIPADO • $30' : 'ANTECIPADO', 
        bgClass: isLight 
          ? 'bg-purple-800 text-white font-bold shadow-sm' 
          : 'bg-purple-600 text-white font-black' 
      };
    }

    const tipoIng = (comanda?.ingresso?.tipo || comanda?.tipoIngresso || arm.tipoIngresso || '').toLowerCase();
    const subTipoIng = (comanda?.ingresso?.subTipo || comanda?.subTipoIngresso || arm.subTipoIngresso || '').toLowerCase();

    // 2.5 TAG PARCEIRO (Cristiano Garcia)
    const isVitalicio = !!(
      arm.isVipVitalicio ||
      comanda?.isVipVitalicio ||
      subTipoIng.includes('vitalicio') ||
      isVipVitalicio(arm) ||
      isVipVitalicio(comanda)
    );
    if (isVitalicio) {
      return { 
        label: 'PARCEIRO', 
        bgClass: isLight 
          ? 'bg-amber-600 text-white font-bold shadow-sm' 
          : 'bg-amber-400 text-black font-black' 
      };
    }

    // 3. TAG vip (cortesia, niver)
    const isAniv = !!(
      arm.isAniversariante ||
      comanda?.isAniversariante ||
      subTipoIng.includes('aniver') ||
      tipoIng.includes('aniver')
    );
    if (isAniv) {
      return { 
        label: 'NIVER', 
        bgClass: isLight 
          ? 'bg-pink-800 text-white font-bold shadow-sm' 
          : 'bg-pink-600 text-white font-black' 
      };
    }

    const isVip = !!(
      arm.isVipCortesia ||
      comanda?.isVipCortesia ||
      tipoIng.includes('vip') ||
      tipoIng.includes('cortesia') ||
      subTipoIng.includes('vip') ||
      subTipoIng.includes('cortesia')
    );
    if (isVip) {
      const isCortesia = tipoIng.includes('cortesia') || subTipoIng.includes('cortesia');
      return { 
        label: isCortesia ? 'CORTESIA' : 'VIP', 
        bgClass: isLight 
          ? 'bg-amber-700 text-white font-bold shadow-sm' 
          : 'bg-amber-500 text-black font-black' 
      };
    }

    // 4. TAG promo (replay, novatos, first time, upgrade boy, desafio)
    const isPromo = !!(
      arm.isPromo ||
      comanda?.isPromo ||
      tipoIng.includes('promo') ||
      subTipoIng.includes('promo') ||
      subTipoIng.includes('replay') ||
      subTipoIng.includes('novatos') ||
      subTipoIng.includes('first') ||
      subTipoIng.includes('upgrade boy') ||
      subTipoIng.includes('desafio') ||
      subTipoIng.includes('fist') ||
      subTipoIng.includes('leather') ||
      subTipoIng.includes('1ª') ||
      subTipoIng.includes('1a')
    );
    if (isPromo) {
      return { 
        label: 'PROMO', 
        bgClass: isLight 
          ? 'bg-emerald-700 text-white font-bold shadow-sm' 
          : 'bg-emerald-600 text-white font-black' 
      };
    }

    // Identificação de Antecipado Ativado vs Balcão
    const isAntecipado = !!(
      arm.isAntecipado ||
      comanda?.isAntecipado ||
      arm.codigoSite ||
      comanda?.codigoSite ||
      comanda?.voucher ||
      tipoIng.includes('site') ||
      tipoIng.includes('antecip')
    );

    // TAG novo: quando é cadastro pela primeira vez no balcão ou compra pela primeira vez no site
    const isNovo = !!(
      arm.isNovoCliente ||
      comanda?.isNovoCliente
    );

    // Estrela para clientes com mais de 15 visitas em 90 dias
    const clientKey = comanda?.clienteId || (comanda?.clienteCpf ? (comanda.clienteCpf || '').replace(/\D/g, '') : '') || (arm?.clienteCpf ? (arm.clienteCpf || '').replace(/\D/g, '') : '');
    const temEstrela = !!(
      arm.temEstrelaVisitas ||
      comanda?.temEstrelaVisitas ||
      (typeof arm.visitas90Dias === 'number' && arm.visitas90Dias >= 15) ||
      (typeof comanda?.visitas90Dias === 'number' && comanda.visitas90Dias >= 15) ||
      (clientKey && clientsWithStar[clientKey])
    );

    // 5. TAG antecipado que foi ativado (vira novo ou cliente, mas mantem a cor de antecipado roxa)
    if (isAntecipado) {
      if (isNovo) {
        return { 
          label: 'NOVO', 
          bgClass: isLight 
            ? 'bg-purple-800 text-white font-bold shadow-sm' 
            : 'bg-purple-600 text-white font-black' 
        };
      }
      return { 
        label: temEstrela ? '⭐ CLIENTE' : 'CLIENTE', 
        bgClass: isLight 
          ? 'bg-purple-800 text-white font-bold shadow-sm' 
          : 'bg-purple-600 text-white font-black' 
      };
    }

    // 6. Balcão normal:
    if (isNovo) {
      return { 
        label: 'NOVO', 
        bgClass: isLight 
          ? 'bg-sky-800 text-white font-bold shadow-sm' 
          : 'bg-blue-600 text-white font-black' 
      };
    }

    // TAG cliente: já tem cadastro no banco de dados. Mais de 15 visitas em 90 dias ganha estrela
    return {
      label: temEstrela ? '⭐ CLIENTE' : 'CLIENTE',
      bgClass: temEstrela 
        ? (isLight 
            ? 'bg-amber-700 text-white font-bold shadow-sm' 
            : 'bg-amber-400 text-black font-black border border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.4)]')
        : (isLight 
            ? 'bg-slate-700 text-white font-bold shadow-sm' 
            : 'bg-slate-700 text-white font-black border border-white/20')
    };
  };

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 relative">
      <div className={`flex justify-between items-center p-6 rounded-xl border shadow-sm flex-wrap gap-4 transition-colors ${isLight ? "bg-white border border-[#d10a0a]/50 text-slate-800" : "bg-black border-white/5 text-white"}`}>
        <div>
          <h2 className={`font-oswald md:font-alfa font-bold text-3xl uppercase tracking-wider mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>Armários</h2>
          <p className={`font-barlow text-sm ${isLight ? "text-slate-600 font-medium" : "text-gray-400"}`}>Gerencie o fluxo de clientes e status das comandas.</p>
        </div>
        
        <div className={`flex gap-4 font-oswald text-xs uppercase tracking-widest p-3 rounded-xl flex-wrap border ${isLight ? "bg-slate-50 text-slate-800 border-[#d10a0a]/50 shadow-sm" : "bg-white/5 text-gray-300 border-white/10"}`}>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div> Livre</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-600"></div> Ocupado</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-purple-600"></div> Antecipado</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-amber-600"></div> Sem Caixa</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-rose-700"></div> +24h</div>
        </div>
      </div>

      {eventoCaixa?.isLocacao && (
        <div className="bg-[#d10a0a]/10 border border-[#d10a0a]/40 p-4 rounded-lg flex items-center justify-between flex-wrap gap-4 shadow-md">
          {/* Identificação da Locação e Contratante */}
          <div className="flex items-center gap-3">
             <div className="p-2.5 bg-[#d10a0a] text-white rounded font-bold font-oswald text-lg">
                🏠
             </div>
             <div>
                <span className={`font-oswald text-base uppercase font-bold block ${isLight ? "text-slate-900" : "text-white"}`}>

                   Locação: {eventoCaixa.title || 'Evento Privado'}
                </span>
                <span className="text-xs text-gray-300 font-barlow">
                   Contratante: <strong className="text-white">{eventoCaixa.locacaoData?.contratanteNome} {eventoCaixa.locacaoData?.contratanteSobrenome || ''}</strong> ({eventoCaixa.locacaoData?.contratanteWhatsapp || 'Sem tel'})
                </span>
             </div>
          </div>

          {/* Boxes: Cota, Pessoa Adicional, Início, Fim e Cronograma */}
          <div className="flex items-center gap-2.5 text-xs font-oswald uppercase tracking-wider flex-wrap">
             {/* 1. Cota Inclusa */}
             <div className="bg-black/60 px-3 py-1.5 rounded border border-white/10 text-center">
                <span className="text-gray-400 block text-[10px]">Cota Inclusa</span>
                <span className="text-green-400 font-bold text-sm">Até {eventoCaixa.capacidadeBase || 6} pess. (R$ 0,00)</span>
             </div>

             {/* 2. Pessoa Adicional */}
             <div className="bg-black/60 px-3 py-1.5 rounded border border-white/10 text-center">
                <span className="text-gray-400 block text-[10px]">Pessoa Adicional</span>
                <span className="text-amber-400 font-bold text-sm">+ R$ {eventoCaixa.valorPessoaExtra || 150},00</span>
             </div>

             {/* 3. Horário de Início */}
             <div className="bg-black/60 px-3 py-1.5 rounded border border-white/10 text-center">
                <span className="text-gray-400 block text-[10px]">Início Contratado</span>
                <span className="text-white font-bold text-sm font-mono">{locTimer.inicioStr}</span>
             </div>

             {/* 4. Previsão do Fim */}
             <div className="bg-black/60 px-3 py-1.5 rounded border border-white/10 text-center">
                <span className="text-gray-400 block text-[10px]">Previsão do Fim</span>
                <span className="text-white font-bold text-sm font-mono">{locTimer.fimStr}</span>
             </div>

             {/* 5. Cronograma em Tempo Real */}
             <div className={`px-3 py-1.5 rounded border text-center transition-all ${
               locTimer.status === 'overtime'
                 ? 'bg-red-500/20 border-red-500 text-red-400 ring-2 ring-red-500/40 animate-pulse'
                 : locTimer.status === 'tolerancia'
                 ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-300'
                 : locTimer.status === 'aguardando'
                 ? 'bg-blue-500/20 border-blue-500/40 text-blue-300'
                 : 'bg-[#d10a0a]/20 border-[#d10a0a]/50 text-[#d10a0a]'
             }`}>
                <span className="text-[10px] block opacity-90">
                   {locTimer.status === 'overtime'
                     ? '⚡ Hora Extra'
                     : locTimer.status === 'tolerancia'
                     ? '⏳ Tolerância'
                     : locTimer.status === 'aguardando'
                     ? '📅 Aguardando'
                     : '⏱️ Cronograma'}
                </span>
                <div className="flex items-center gap-1.5 justify-center">
                   <span className="font-mono text-sm font-extrabold tracking-normal">
                      {locTimer.tempoTexto}
                   </span>
                   {locTimer.subTexto && (
                      <span className="text-[10px] opacity-80 font-barlow lowercase">
                         ({locTimer.subTexto})
                      </span>
                   )}
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Alerta de Reservas de Datas Passadas Sem Caixa Aberto */}
      {(() => {
        const armariosSemCaixa = armarios.filter((a: any) => a.status === 'reservado' && isEventPast(a.eventDate));
        if (armariosSemCaixa.length === 0) return null;
        return (
          <div className={`rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-lg mb-6 ${isLight ? "bg-amber-50 border border-amber-300 text-amber-950" : "bg-amber-950/40 border border-amber-500/50"}`}>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
                <Warning size={22} className="text-amber-400" weight="bold" />
              </div>
              <div>
                <h4 className={`font-oswald font-bold uppercase tracking-wider text-sm flex items-center gap-2 ${isLight ? "text-amber-800" : "text-amber-300"}`}>

                  {armariosSemCaixa.length} Reserva(s) de Data Passada Sem Caixa Aberto
                </h4>
                <p className={`text-xs font-barlow mt-0.5 ${isLight ? "text-amber-900/80" : "text-gray-300"}`}>

                  Ingressos comprados para eventos anteriores que não tiveram abertura/fechamento de caixa. Finalize para liberar os armários.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleFinalizarTodosSemCaixa}
              disabled={finalizandoSemCaixa}
              className="bg-[#d10a0a] hover:bg-[#b00808] active:scale-95 text-white font-oswald font-bold uppercase text-xs tracking-wider px-4 py-2.5 rounded shadow flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <CheckCircle size={16} weight="bold" />
              <span>{finalizandoSemCaixa ? 'Finalizando...' : `Finalizar Todas (${armariosSemCaixa.length})`}</span>
            </button>
          </div>
        );
      })()}

      <div className={`border-b mb-6 shrink-0 overflow-x-auto pb-2 -mx-2 md:mx-0 px-2 md:px-0 ${isLight ? "border-slate-200" : "border-white/10"}`}>

        <div className="flex gap-2 min-w-max">
          {[
            { id: 'Todos', label: 'Todos' },
            { id: 'Fumante', label: 'Fumante' },
            { id: 'Armário', label: 'Armários' },
            { id: 'Grande', label: 'Grande' },
            { id: 'Extra', label: 'Extra' }
          ].map(tab => {
             const isActive = filtroCat === tab.id;
             const inCat = tab.id === 'Todos' ? armarios : armarios.filter(a => a.categoria === tab.id);
             const count = inCat.length;
             return (
                <button
                   key={tab.id}
                   onClick={() => setFiltroCat(tab.id)}
                   className={`flex items-center gap-2 font-oswald text-sm md:text-base uppercase tracking-widest px-4 md:px-6 py-2 md:py-3 transition-colors ${
                     isActive 
                        ? 'border-b-2 border-[#d10a0a] text-[#d10a0a] font-bold bg-[#d10a0a]/10 rounded-t'
                        : isLight ? 'text-slate-600 hover:text-black hover:bg-slate-100 border-b-2 border-transparent font-medium' : 'text-gray-400 hover:text-white hover:bg-white/5 border-b-2 border-transparent'
                   }`}
                >
                   {tab.label} ({count})
                </button>
             );
          })}
        </div>
      </div>

      {transferLockerMode && (
         <div className="bg-[#d10a0a]/20 border border-[#d10a0a]/50 p-4 rounded text-[#d10a0a] font-oswald flex items-center justify-between mb-6 shadow-[0_0_15px_rgba(209, 10, 10,0.2)] animate-pulse">
            <div>
               <span className="font-bold uppercase tracking-widest text-sm md:text-base">Modo Transferência:</span> <span className="font-barlow text-sm">Selecione o NOVO armário LIVRE para transferir o cliente <span className={`${isLight ? "text-slate-900 bg-white border border-slate-300" : "text-white bg-black/50"} px-2 py-1 rounded font-bold`}>Armário {transferLockerMode.numero} - {transferLockerMode.clienteNome || 'Desconhecido'}</span></span>
            </div>
            <button onClick={() => setTransferLockerMode(null)} className="text-xs uppercase tracking-widest border border-[#d10a0a] text-red-400 px-3 py-1.5 rounded hover:bg-[#d10a0a] hover:text-white transition cursor-pointer">Cancelar</button>
         </div>
      )}

      {loading && armarios.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-[#d10a0a] font-oswald font-bold">Carregando Armários...</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-10 gap-3 w-full">
          {filteredArmarios.map(arm => {
            const comandaVinculada = arm.comandaAtualId ? comandasAbertasMap[arm.comandaAtualId] : null;
            const tag = getLockerTag(arm, comandaVinculada);

            const isSemCaixa = arm.status === 'reservado' && isEventPast(arm.eventDate);

            let colorClass = isLight
              ? 'border border-[#d10a0a]/50 hover:border-[#d10a0a] hover:bg-indigo-50/40 bg-white text-slate-700 shadow-sm'
              : 'border-[#d10a0a]/40 hover:border-[#d10a0a] hover:bg-white/5 bg-[#0a0a0a] text-gray-300';
            
            if (arm.status === 'ocupado') {
                if (isOver24h(arm.horaEntrada)) {
                   colorClass = isLight
                     ? 'border border-rose-800 bg-rose-700 hover:bg-rose-800 text-white shadow-md'
                     : 'border-red-500 shadow-[0_0_15px_rgba(220,38,38,0.5)] bg-red-600/20 text-red-100';
                } else if (comandaVinculada ? !!(comandaVinculada.isBateVolta || comandaVinculada.bateVoltaReservada) : !!(arm.isBateVolta || arm.bateVoltaReservada)) {
                   colorClass = isLight
                     ? 'border border-cyan-700 bg-cyan-600 hover:bg-cyan-700 text-white shadow-md'
                     : 'border-cyan-500 bg-cyan-500/10 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)]';
                } else {
                   colorClass = isLight
                     ? 'border border-emerald-700 bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
                     : 'border-green-500/80 bg-green-500/10 text-green-400 shadow-[0_0_12px_rgba(34,197,94,0.2)]';
                }
            } else if (arm.status === 'reservado') {
                if (isSemCaixa) {
                   colorClass = isLight
                     ? 'border border-amber-700 bg-amber-600 hover:bg-amber-700 text-white shadow-md'
                     : 'border-amber-500/90 bg-amber-500/10 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.25)]';
                } else {
                   colorClass = isLight
                     ? 'border border-purple-700 bg-purple-600 hover:bg-purple-700 text-white shadow-md'
                     : 'border-purple-500/80 bg-purple-500/10 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.2)]';
                }
            }

            const primeiroNome = arm.clienteNome ? arm.clienteNome.trim().split(' ')[0] : '';

            return (
              <button 
                onClick={() => handleOpenLocker(arm)} 
                key={arm.id} 
                className={`w-full min-h-[148px] h-[155px] rounded-xl flex flex-col items-center justify-between py-2.5 px-2 transition-all ${colorClass} relative overflow-hidden group select-none`}
              >
                {/* Tag no canto superior direito */}
                {tag && (
                  <div className={`absolute top-1.5 right-1.5 text-[9px] uppercase font-black px-1.5 py-0.5 rounded shadow-sm z-10 max-w-[85%] truncate tracking-wider ${tag.bgClass} ${isLight && (arm.status === 'ocupado' || arm.status === 'reservado') ? 'border border-white/30' : ''}`}>
                    {tag.label}
                  </div>
                )}

                {/* Top: Ícone da categoria */}
                <div className={`pt-0.5 ${isLight ? (arm.status === 'ocupado' || arm.status === 'reservado' ? 'text-white' : getIconColorForCat(arm.categoria)) : getIconColorForCat(arm.categoria)}`}>
                  {React.createElement(getIconForCategory(arm.categoria), { 
                     size: 24, 
                     weight: arm.status === 'ocupado' ? 'fill' : 'duotone', 
                     className: "opacity-90" 
                  })}
                </div>

                {/* Centro: Número do armário (bem bold e destacado) */}
                <div className="flex flex-col items-center justify-center my-auto">
                   <span className={`font-oswald font-black text-3xl sm:text-4xl tracking-wider leading-none ${
                     arm.status === 'livre' 
                       ? (isLight ? 'text-slate-800' : 'text-white') 
                       : (isLight ? 'text-white drop-shadow-sm' : arm.status === 'ocupado' ? 'text-green-400' : isSemCaixa ? 'text-amber-400' : arm.status === 'reservado' ? 'text-purple-300' : 'text-red-400')
                   }`}>
                      {arm.numero}
                   </span>
                </div>

                {/* Rodapé: Informações do ocupante e ação de finalização */}
                <div className="w-full flex items-center justify-center min-h-[20px]">
                   {isSemCaixa ? (
                      <div className="flex flex-col items-center justify-center w-full px-1 gap-0.5">
                        <span className="text-xs font-barlow font-bold uppercase tracking-normal truncate max-w-full text-center leading-tight text-white">
                          {arm.clienteNome ? arm.clienteNome.trim().split(' ')[0] : 'S/ CAIXA'}
                        </span>
                        <span className="text-[9px] font-barlow text-amber-300 uppercase tracking-tight truncate max-w-full text-center leading-none" title={`${formatDateDisplay(arm.eventDate)} - ${arm.eventoNome || ''}`}>
                          {formatDateDisplay(arm.eventDate)} • {arm.eventoNome?.replace(/^(Antecipado:\s*|Ingresso:\s*)/i, '') || 'Evento'}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowModalSemCaixa(arm);
                          }}
                          className="mt-1 w-full bg-[#d10a0a] hover:bg-[#b00808] active:scale-95 text-white font-oswald font-bold uppercase text-[10px] tracking-wider py-1 px-1 rounded shadow flex items-center justify-center gap-1 transition-colors cursor-pointer z-20"
                          title="Finalizar esta reserva de evento passado"
                        >
                          <span>Finalizar</span>
                        </button>
                      </div>
                   ) : arm.status === 'reservado' && !caixaAberto ? (
                      <div className="flex flex-col items-center justify-center w-full px-1">
                        <span className="text-sm sm:text-base font-barlow font-black uppercase tracking-wide truncate max-w-full text-center leading-tight text-purple-200 drop-shadow-sm">
                          {arm.clienteNome ? ((arm.isTop30Vip || arm.subTipoVip === 'melhor_cliente' || (arm.codigoSite && String(arm.codigoSite).startsWith('VIPENTRADA-'))) ? `⭐ ${arm.clienteNome.trim().split(' ')[0]}` : arm.clienteNome.trim().split(' ')[0]) : 'RESERVADO'}
                        </span>
                        {arm.eventoNome && (
                          <span className={`text-[9px] font-barlow uppercase tracking-tight truncate max-w-full text-center leading-none mt-0.5 ${isLight ? "text-purple-800 font-medium" : "text-purple-300"}`} title={arm.eventoNome}>
                            {arm.eventoNome.replace(/^(Antecipado:\s*|Ingresso:\s*)/i, '')}
                          </span>
                        )}
                      </div>
                    ) : primeiroNome ? (
                      <span className={`text-sm sm:text-base font-barlow font-black uppercase tracking-wide truncate max-w-full px-1 text-center leading-tight drop-shadow-sm ${arm.status === 'reservado' ? (isLight ? "text-purple-900" : "text-purple-200") : (isLight ? (arm.status === "ocupado" ? "text-white font-black" : "text-slate-900") : "text-white")}`}>
                        {(arm.isTop30Vip || arm.subTipoVip === 'melhor_cliente' || (arm.codigoSite && String(arm.codigoSite).startsWith('VIPENTRADA-'))) ? `⭐ ${primeiroNome}` : primeiroNome}
                      </span>
                    ) : arm.status === 'reservado' ? (
                      <span className={`text-[11px] font-barlow font-bold uppercase tracking-wider truncate max-w-full px-1 text-center leading-tight ${isLight ? "text-white font-bold" : "text-purple-300"}`}>
                        RESERVADO
                      </span>
                    ) : (
                      <span className={`text-[11px] font-barlow font-bold uppercase tracking-wider truncate max-w-full px-1 text-center ${isLight ? (arm.status === "ocupado" ? "text-white font-bold" : "text-slate-500 opacity-80") : "text-gray-500 opacity-70"}`}>
                        {arm.status === "ocupado" ? "OCUPADO" : arm.categoria}
                      </span>
                    )}
                </div>
              </button>
            );
          })}

          {(filtroCat === 'Extra' || filtroCat === 'Todos') && (
             <button 
                onClick={addArmarioExtra}
                className={`w-full min-h-[148px] h-[155px] rounded-xl border flex flex-col items-center justify-center transition-all relative ${isLight ? "bg-white border-dashed border-[#d10a0a]/50 hover:bg-indigo-50/50 shadow-sm text-slate-700" : "border-dashed border-[#d10a0a]/30 hover:border-[#d10a0a] hover:bg-white/5 bg-[#0a0a0a] text-gray-400 hover:text-[#d10a0a]"}`}
                title="Adicionar Armário Extra"
             >
                <Plus size={32} weight="bold" className="mb-1 text-[#d10a0a]" />
                <span className={`font-oswald tracking-widest text-xs uppercase font-bold ${isLight ? "text-slate-700" : "text-gray-300"}`}>Novo Extra</span>
             </button>
          )}
        </div>
      )}

      {/* Modal Nova Entrada */}
      {showEntryModal && (
        <PDVCrmSearchModal 
           armario={showEntryModal} 
           eventoCaixa={eventoCaixa}
           onClose={() => setShowEntryModal(null)} 
           onSuccess={(data: any) => {
              // Aqui a comanda foi aberta e salva
              setShowEntryModal(null);
              fetchArmarios();

              // LOG AUDITORIA: check-in e cadastro (se novo)
              registrarAuditoria('checkin', {
                armarioNumero: data.armarioNumero || showEntryModal?.numero || 'N/A',
                clienteNome: data.clienteNome || data.nome || 'N/A',
                clienteWhatsapp: data.clienteWhatsapp || '',
                tipoIngresso: data.tipoIngresso || data.ingresso?.tipo || 'Balcão',
                voucher: data.voucher || data.codigoSite || '',
                comandaId: data.comandaId,
                isNovo: !!data.isNovoCliente,
              }).catch(() => {});

              if (data.isNovoCliente) {
                registrarAuditoria('cadastro_cliente', {
                  clienteNome: data.clienteNome || data.nome || 'N/A',
                  whatsapp: data.clienteWhatsapp || '',
                  email: data.clienteEmail || '',
                  armarioNumero: data.armarioNumero || showEntryModal?.numero || 'N/A',
                }).catch(() => {});
              }

              if (setActiveComandaId && setActiveTab) {
                 setActiveComandaId(data.comandaId);
                 setActiveTab('consumo');
              }
           }} 
        />
      )}

      {/* Modal Ações Armário Ocupado */}
      {showOccupiedActionModal && (
         <div className="fixed inset-0 bg-black/80 backdrop-blur z-[60] flex items-center justify-center p-4">
            <div className={`p-6 rounded border w-full max-w-sm shadow-2xl ${isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#111] border-white/10 text-white"}`}>

               <div className="flex justify-between items-start mb-6">
                  <div>
                     <h3 className={`font-oswald font-bold text-xl uppercase ${isLight ? "text-slate-900" : "text-white"}`}>Armário {showOccupiedActionModal.numero}</h3>
                     <p className="font-barlow text-sm text-gray-400">{showOccupiedActionModal.clienteNome || 'Cliente não identificado'}</p>
                  </div>
                  <button onClick={() => setShowOccupiedActionModal(null)} className="text-gray-400 hover:text-white"><X size={24} /></button>
               </div>
               <div className="grid grid-cols-2 gap-4">
                  {/* Botão Sólido 1: Abrir / Acessar Comanda (Laranja Oficial) */}
                  <button 
                     onClick={() => {
                        setActiveComandaId(showOccupiedActionModal.comandaAtualId);
                        setActiveTab('consumo');
                        setShowOccupiedActionModal(null);
                     }}
                     className="h-28 rounded-2xl flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-lg bg-[#d10a0a] hover:bg-[#b00808] text-white border border-[#d10a0a] shadow-[0_0_15px_rgba(209,10,10,0.35)]"
                     title="Acessar / Abrir Comanda"
                  >
                     <Receipt size={44} weight="bold" />
                  </button>

                  {/* Botão Sólido 2: Trocar / Transferir Armário (Azul Royal) */}
                  <button 
                     onClick={() => {
                        setTransferLockerMode(showOccupiedActionModal);
                        setShowOccupiedActionModal(null);
                     }}
                     className="h-28 rounded-2xl flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-lg bg-blue-600 hover:bg-blue-500 text-white border border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.35)]"
                     title="Trocar / Transferir Armário"
                  >
                     <ArrowsLeftRight size={44} weight="bold" />
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* Modal Confirm Transfer */}
      {confirmTransfer && (
         <div className="fixed inset-0 bg-black/80 backdrop-blur z-[70] flex items-center justify-center p-4">
            <div className={`p-6 rounded border w-full max-w-md shadow-2xl ${isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#111] border-white/10 text-white"}`}>

               <h3 className={`font-oswald font-bold text-2xl uppercase mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>Confirmar Transferência</h3>
               <p className={`font-barlow mb-4 ${isLight ? "text-slate-600" : "text-gray-400"}`}>Você está transferindo o cliente <strong className={isLight ? "text-slate-900" : "text-white"}>{confirmTransfer.from.clienteNome || 'Desconhecido'}</strong> do <strong className={`text-xl ${isLight ? "text-slate-900" : "text-white"}`}>Armário {confirmTransfer.from.numero}</strong> para o <strong className={`text-xl ${isLight ? "text-slate-900" : "text-white"}`}>Armário {confirmTransfer.to.numero}</strong>.</p>
                {confirmTransfer.to.status === 'reservado' && (
                   <div className="mb-5 p-3.5 rounded-lg border border-purple-500/40 bg-purple-500/10 text-purple-200 text-sm">
                      <div className="flex items-center gap-2 mb-1.5 text-purple-300 font-oswald font-bold text-sm uppercase tracking-wider">
                         <span>⚠️ Armário com Reserva Pendente</span>
                      </div>
                      <p className="font-barlow text-xs leading-relaxed text-purple-100">
                         O Armário <strong>#{confirmTransfer.to.numero}</strong> possui reserva de <strong>{confirmTransfer.to.clienteNome || 'Comprador Online'}</strong> ({confirmTransfer.to.eventoNome || 'Ingresso Site'}).
                      </p>
                      {confirmTransfer.displacementLocker ? (
                         <div className="mt-2.5 p-2 bg-black/40 rounded border border-purple-400/30 text-xs">
                            ✨ Ao confirmar, esta reserva pulará automaticamente para o <strong className="text-amber-300 font-bold">Armário #{confirmTransfer.displacementLocker.numero}</strong> (desocupado).
                         </div>
                      ) : (
                         <div className="mt-2.5 p-2 bg-red-950/60 rounded border border-red-500/40 text-red-200 text-xs">
                            ⚠️ Atenção: Não foram encontrados outros armários livres disponíveis para realocar esta reserva.
                         </div>
                      )}
                   </div>
                )}
               
               <div className="flex gap-4">
                  <button onClick={() => setConfirmTransfer(null)} className={`flex-1 font-oswald font-bold py-3 uppercase tracking-widest rounded transition border ${isLight ? "bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200" : "bg-white/5 text-white border-transparent hover:bg-white/10"}`}>

                     Cancelar
                  </button>
                  <button onClick={executeTransfer} className="flex-1 bg-[#d10a0a] text-white font-oswald font-bold py-3 uppercase tracking-widest rounded hover:bg-[#b00808] transition cursor-pointer">
                     Confirmar Transferência
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* Modal de Finalização de Reserva Sem Caixa */}
      {showModalSemCaixa && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-in fade-in">
          <div className={`border border-amber-500/40 rounded-xl p-6 max-w-md w-full shadow-2xl relative text-left ${isLight ? "bg-white text-slate-900" : "bg-[#0f0f0f] text-white"}`}>

            <button 
              type="button"
              onClick={() => setShowModalSemCaixa(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                <Warning size={22} weight="bold" />
              </div>
              <div>
                <h3 className={`font-oswald text-xl uppercase tracking-wider ${isLight ? "text-slate-900" : "text-white"}`}>

                  Reserva S/ Caixa • Armário #{showModalSemCaixa.numero}
                </h3>
                <span className="text-xs font-oswald uppercase tracking-widest text-amber-400 font-bold">
                  Evento Passado Sem Abertura de Caixa
                </span>
              </div>
            </div>

            <div className={`rounded-lg p-3.5 space-y-2 mb-4 text-sm font-barlow border ${isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-white/5 border-white/10 text-white"}`}>

              <div className="flex justify-between">
                <span className="text-gray-400">Cliente:</span>
                <span className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{showModalSemCaixa.clienteNome || 'Cliente'}</span>
              </div>
              {showModalSemCaixa.clienteWhatsapp && (
                <div className="flex justify-between">
                  <span className="text-gray-400">WhatsApp:</span>
                  <span className="text-gray-200 font-mono">{showModalSemCaixa.clienteWhatsapp}</span>
                </div>
              )}
              {showModalSemCaixa.clienteCpf && (
                <div className="flex justify-between">
                  <span className="text-gray-400">CPF:</span>
                  <span className="text-gray-200 font-mono">{showModalSemCaixa.clienteCpf}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-400">Evento Original:</span>
                <span className="text-amber-300 font-semibold">{showModalSemCaixa.eventoNome || 'Ingresso Antecipado'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Data do Evento:</span>
                <span className="text-amber-300 font-bold font-mono">{formatDateDisplay(showModalSemCaixa.eventDate)}</span>
              </div>
              {showModalSemCaixa.codigoSite && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Código Ingresso:</span>
                  <span className="text-gray-300 font-mono text-xs">{showModalSemCaixa.codigoSite}</span>
                </div>
              )}
            </div>

            <p className="text-xs font-barlow text-gray-400 mb-5 leading-relaxed">
              Este ingresso foi comprado para uma data passada em que não houve abertura ou fechamento de caixa. Para evitar o acúmulo de armários travados, você pode finalizar a reserva e liberar o armário agora.
            </p>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={finalizandoSemCaixa}
                onClick={() => handleFinalizarReservaSemCaixa(showModalSemCaixa)}
                className="w-full bg-red-600 hover:bg-red-500 active:scale-95 text-white font-oswald font-bold uppercase tracking-wider py-3 px-4 rounded shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <CheckCircle size={18} weight="bold" />
                <span>{finalizandoSemCaixa ? 'Finalizando...' : 'Finalizar Reserva e Liberar Armário'}</span>
              </button>

              {caixaAberto && (
                <button
                  type="button"
                  onClick={() => {
                    const arm = showModalSemCaixa;
                    setShowModalSemCaixa(null);
                    setShowEntryModal(arm);
                  }}
                  className={`w-full active:scale-95 font-oswald font-bold uppercase tracking-wider py-2.5 px-4 rounded border flex items-center justify-center gap-2 transition-all cursor-pointer ${isLight ? "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300" : "bg-white/10 hover:bg-white/20 text-gray-200 border-white/10"}`}
                >
                  <span>Fazer Check-in no Turno de Hoje</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowModalSemCaixa(null)}
                className="w-full text-center text-gray-400 hover:text-white font-oswald text-xs uppercase tracking-wider py-2 transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {showCaixaClosedModal && (
         <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <div className={`border border-red-500/50 p-6 rounded-lg max-w-md w-full shadow-2xl ${isLight ? "bg-white text-slate-900" : "bg-[#111] text-white"}`}>

               <div className="flex flex-col items-center text-center">
                  <LockKey size={48} className="text-red-500 mb-4" />
                  <h3 className={`font-oswald text-2xl uppercase tracking-widest mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>Caixa Fechado</h3>
                  <p className="font-barlow text-gray-400 mb-6">É obrigatório abrir o caixa antes de adicionar qualquer cliente ou abrir comandas nos armários.</p>
                  <div className="flex gap-4 w-full">
                     <button onClick={() => setShowCaixaClosedModal(false)} className={`flex-1 border py-3 font-oswald uppercase tracking-widest rounded transition ${isLight ? "border-slate-300 text-slate-700 hover:bg-slate-100" : "border-white/20 text-white hover:bg-white/10"}`}>Cancelar</button>
                     <button onClick={() => { setShowCaixaClosedModal(false); setActiveTab('caixa'); }} className="flex-1 bg-red-600 hover:bg-red-500 text-white py-3 font-oswald uppercase tracking-widest rounded transition">Abrir Caixa</button>
                  </div>
               </div>
            </div>
         </div>
      )}
    </div>
  );
}
