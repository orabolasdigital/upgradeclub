import { useState, useEffect, useRef } from 'react';
import { getDocs, query, collection, doc, getDoc, updateDoc, where, limit } from 'firebase/firestore';
import { db } from '../../../../lib/pdvDb';
import { adminGet, adminList } from '../../../../utils/adminApi';
import { isAndersonProprietario } from '../../../../utils/crm';
import { 
  TICKETS_MEDIOS_5_ANOS, 
  METAS_MENSAIS_SAZONAIS,
  METAS_FIXAS_MENSAIS, 
  ULTIMOS_12_MESES_HISTORICO, 
  DIAS_SEMANA_FATURAMENTO_GRAFICO,
  TOP_5_EVENTOS_OFICIAIS,
  TOP_10_EVENTOS_OFICIAIS,
  MEDIAS_NOITE_2026,
  METAS_DIARIAS_CRESCIMENTO_30,
  METAS_PROPORCIONAIS_TIPOS_2026,
  TICKETS_MEDIOS_MENSAIS_HISTORICO,
  getTicketsMediosMes
} from '../../../../data/historicoFaturamento';
import { redistribuirHorariosClientes } from '../../../../lib/radarMovementService';
import { TOP_5_CLIENTES_OFICIAIS, TOP_10_CLIENTES_OFICIAIS, TOP_30_CLIENTES_CONSOLIDADOS } from '../../../../data/historicoClientesConsolidado';

const parseAnyDate = (dateVal: any): number => {
  if (!dateVal) return 0;
  
  if (dateVal instanceof Date) {
    return dateVal.getTime();
  }
  
  if (typeof dateVal === 'object') {
    if (typeof dateVal.toDate === 'function') {
      return dateVal.toDate().getTime();
    }
    if (typeof dateVal.seconds === 'number') {
      return dateVal.seconds * 1000;
    }
  }
  
  if (typeof dateVal === 'number') {
    return dateVal;
  }
  
  if (typeof dateVal === 'string') {
    const trimmed = dateVal.trim();
    
    // Check DD/MM/YYYY or DD/MM/YYYY HH:mm:ss first
    if (trimmed.includes('/')) {
      const parts = trimmed.split(/[\s,]+/);
      const datePart = parts[0];
      const timePart = parts[1] || '00:00:00';
      
      const dateSubparts = datePart.split('/');
      const timeSubparts = timePart.split(':');
      
      if (dateSubparts.length === 3) {
        const day = parseInt(dateSubparts[0], 10);
        const month = parseInt(dateSubparts[1], 10) - 1;
        const year = parseInt(dateSubparts[2], 10);
        
        let hour = 0;
        let minute = 0;
        let second = 0;
        if (timeSubparts.length >= 2) {
          hour = parseInt(timeSubparts[0], 10);
          minute = parseInt(timeSubparts[1], 10);
          if (timeSubparts.length >= 3) {
            second = parseInt(timeSubparts[2], 10);
          }
        }
        
        return new Date(year, month, day, hour, minute, second).getTime();
      }
    }

    // Check YYYY-MM-DD
    if (trimmed.includes('-')) {
      const parts = trimmed.split(/[\s,T]+/);
      const datePart = parts[0];
      const timePart = parts[1] || '00:00:00';
      const dateSubparts = datePart.split('-');
      const timeSubparts = timePart.split(':');

      if (dateSubparts.length === 3) {
        const year = parseInt(dateSubparts[0], 10);
        const month = parseInt(dateSubparts[1], 10) - 1;
        const day = parseInt(dateSubparts[2], 10);

        let hour = 0;
        let minute = 0;
        let second = 0;
        if (timeSubparts.length >= 2) {
          hour = parseInt(timeSubparts[0], 10);
          minute = parseInt(timeSubparts[1], 10);
          if (timeSubparts.length >= 3) {
            second = parseInt(timeSubparts[2], 10);
          }
        }

        return new Date(year, month, day, hour, minute, second).getTime();
      }
    }
    
    const parsed = Date.parse(trimmed);
    if (!isNaN(parsed)) {
      return parsed;
    }
  }
  
  return 0;
};

export function useDashboardData(caixaAberto: boolean, horaAbertura: Date | null, eventoCaixa?: any) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const hasLoadedRef = useRef(false);

  const refreshData = async (isBackground = false) => {
    if (!isBackground && !hasLoadedRef.current) {
      setLoading(true);
    }
    try {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const currentMonthStart = new Date(currentYear, currentMonth, 1, 0, 0, 0, 0);
      const currentMonthEnd = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999);
      const currentMonthKey = `${currentYear}-${(currentMonth + 1).toString().padStart(2, '0')}`;

      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(now.getMonth() - 12);
      
      const yesterdayStart = new Date(now);
      yesterdayStart.setDate(now.getDate() - 1);
      yesterdayStart.setHours(0,0,0,0);
      const yesterdayEnd = new Date(yesterdayStart);
      yesterdayEnd.setHours(23,59,59,999);

      const todayStart = new Date(now);
      todayStart.setHours(0,0,0,0);

      const fetchAdminSnap = async (colName: string) => {
         try {
            const items = await adminList(colName);
            const clean = (items || []).filter((it: any) => it && it.id && it.id !== '_init');
            return { docs: clean.map((it: any) => ({ id: it.id, data: () => it })) };
         } catch {
            return { docs: [] as Array<{ id: string; data: () => any }> };
         }
      };

      // --- CONFIG & ESTIMATES ---
      const settings = (await adminGet('system_settings', 'pdv').catch(() => null)) || {};
      const estimativas = settings.estimativas || {};
      const dayOfWeek = now.getDay().toString();
      const currentEstimates = estimativas[dayOfWeek] || {};

      // Meta mensal oficial fixa para cada mês vigente (Jan 25k, Fev 30k, Mar 35k, Abr 35k, Mai 25k, Jun 25k, Jul 25k, Ago 35k, Set 25k, Out 30k, Nov 30k, Dez 25k)
      const mesAtualNum = now.getMonth() + 1;
      const metaMesObj = METAS_MENSAIS_SAZONAIS.find(m => m.mesNumero === mesAtualNum) || METAS_MENSAIS_SAZONAIS[9];
      const metaFixaMesVigente = METAS_FIXAS_MENSAIS[mesAtualNum] ?? metaMesObj?.metaFaturamento30 ?? 0;
      const metaMensal = metaFixaMesVigente;
      const metaClientesMes = metaMesObj?.metaClientes30 ?? 0;

      // --- FETCH COMANDAS (HISTORY & CURRENT) ---
      const twelveMonthsIso = twelveMonthsAgo.toISOString();
      const comandasRawSnap = await fetchAdminSnap('comandas');
      const comandasSnap = {
         docs: comandasRawSnap.docs.filter((d) => {
            const dt = d.data()?.horaEntrada;
            return !dt || String(dt) >= twelveMonthsIso;
         }),
      };
      
      let histReceitaEntrada = 0;
      let histReceitaConsumo = 0;
      let histTotalClientes = 0;
      
      let currentReceitaEntrada = 0;
      let currentReceitaConsumo = 0;
      let currentTotalClientes = 0;
      let clientesAbertos = 0;
      let clientesFechados = 0;
      let faturamentoAbertas = 0;
      let faturamentoFechadas = 0;
      let currentClientesCadastrados = 0;
      let currentClientesNovos = 0;

      let currentEntradasBalcao = 0;
      let currentEntradasPromo = 0;
      let currentEntradasVIP = 0;
      let currentEntradasSite = 0;

      const eventsStats: Record<string, {
         name: string;
         clientes: number;
         entrada: number;
         consumo: number;
         total: number;
         edicoesBase: number;
         edicoes: Set<string>;
      }> = {};

      TOP_10_EVENTOS_OFICIAIS.forEach(ev => {
         eventsStats[ev.name] = {
            name: ev.name,
            clientes: ev.clientes,
            entrada: 0,
            consumo: 0,
            total: ev.total,
            edicoesBase: ev.edicoes,
            edicoes: new Set<string>()
         };
      });

      const rawHourlyCounts: Record<number, number> = {};

      const [crmRawSnap, allEventsSnap] = await Promise.all([
        fetchAdminSnap('crm_contatos'),
        fetchAdminSnap('events')
      ]);
      const crmSnap = {
        docs: crmRawSnap.docs.filter((d) => {
          const dt = d.data()?.createdAt;
          return !dt || String(dt) >= twelveMonthsIso;
        }),
      };
      
      const eventsDict = allEventsSnap.docs.reduce((acc, d) => {
         const data = d.data();
         if (data.title) {
            let dt = data.date;
            if (!dt && Array.isArray(data.selectedDates) && data.selectedDates.length > 0) {
               const sorted = [...data.selectedDates].sort();
               const today = new Date().toISOString().split('T')[0];
               const upcoming = sorted.find((d: string) => d >= today);
               dt = upcoming || sorted[0];
            }
            acc[data.title.toLowerCase().trim()] = dt || '';
         }
         return acc;
      }, {} as Record<string, string>);

      const crmMap = new Map();
      crmSnap.docs.forEach(d => {
         const crmData = d.data();
         crmMap.set(d.id, crmData);
         if (crmData.whatsapp) crmMap.set(crmData.whatsapp, crmData);
      });

      // --- ESTRUTURA PARA CÁLCULO DE MOVIMENTO POR DIA DA SEMANA DO MÊS VIGENTE ---
      // Dias de funcionamento: Quarta (3), Quinta (4), Sexta (5), Sábado (6), Domingo (0)
      type DiaSemanaData = {
        novos: number;
        membros: number;
        balcao: number;
        promo: number;
        vip: number;
        site: number;
        total: number;
      };

      type MovimentoItem = {
        data: string; // YYYY-MM-DD
        dow: number;
        isNewClient: boolean;
        tipo: 'balcao' | 'promo' | 'vip' | 'site';
      };

      const movRecords: MovimentoItem[] = [];

      const diasDoMesStats: Record<number, DiaSemanaData> = {
        3: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0 }, // Quarta
        4: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0 }, // Quinta
        5: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0 }, // Sexta
        6: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0 }, // Sábado
        0: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0 }  // Domingo
      };

      let clientesMesAtual = 0;
      let novosMesAtual = 0;
      let membrosMesAtual = 0;
      let faturamentoComandasPagasMes = 0;

      // Ranking de clientes por faturamento (Inicializado com a base consolidada histórica oficial 2022-2026)
      const clientesAgrupados: Record<string, {
        nome: string;
        whatsapp: string;
        email: string;
        totalGasto: number;
        eventos: Set<string>;
        visitas: number;
        anos?: string;
        voucherConsumoCode?: string;
        voucherEntradaCode?: string;
        crmDocId?: string;
        posicaoOriginal?: number;
      }> = {};

      TOP_30_CLIENTES_CONSOLIDADOS.forEach((cli, idx) => {
        const cleanNome = (cli.nome || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        const cleanPhone = (cli.whatsapp || '').replace(/\D/g, '');
        const cleanEmail = (cli.email || '').toLowerCase().trim();
        const key = cleanPhone || cleanEmail || cleanNome;
        if (!key) return;

        clientesAgrupados[key] = {
          nome: cli.nome,
          whatsapp: cli.whatsapp,
          email: cli.email,
          totalGasto: Number(cli.gastoTotal || 0),
          eventos: new Set<string>(['Consolidado 2022-2026']),
          visitas: Number(cli.visitas || 1),
          anos: cli.anos,
          voucherConsumoCode: cli.voucherConsumoCode,
          voucherEntradaCode: cli.voucherEntradaCode,
          crmDocId: cli.crmDocId,
          posicaoOriginal: idx + 1
        };
      });

      const findMatchingClientKey = (nome: string, phone: string, email: string) => {
        const cleanNome = (nome || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        const cleanPhone = (phone || '').replace(/\D/g, '');
        const cleanEmail = (email || '').toLowerCase().trim();

        for (const [k, c] of Object.entries(clientesAgrupados)) {
          const cPhone = (c.whatsapp || '').replace(/\D/g, '');
          const cEmail = (c.email || '').toLowerCase().trim();
          const cNome = (c.nome || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

          if (cleanPhone && cPhone && (cleanPhone === cPhone || cleanPhone.endsWith(cPhone) || cPhone.endsWith(cleanPhone))) return k;
          if (cleanEmail && cEmail && cleanEmail === cEmail) return k;
          if (cleanNome && cNome) {
            if (cleanNome === cNome) return k;
            const n1 = cleanNome.replace(/y/g, 'i');
            const n2 = cNome.replace(/y/g, 'i');
            if (n1 === n2) return k;
          }
        }
        return cleanPhone || cleanEmail || cleanNome;
      };

      // Records detalhados para filtro dinâmico de eventos e clientes por período
      type EventRecordItem = {
        data: string; // YYYY-MM-DD
        eventoNome: string;
        total: number;
        clientes: number;
        isFechamento?: boolean;
      };

      type ClientRecordItem = {
        data: string; // YYYY-MM-DD
        clienteNome: string;
        whatsapp: string;
        email: string;
        valor: number;
        eventoNome: string;
      };

      const rawEventsRecords: EventRecordItem[] = [];
      const rawClientsRecords: ClientRecordItem[] = [];

      comandasSnap.docs.forEach(d => {
         const c = d.data();
         if (!c.horaEntrada) return;
         if (c.status === 'cancelada') return;

         const comandaDate = new Date(c.horaEntrada);
         const isLast12Months = comandaDate >= twelveMonthsAgo;
         const isMesAtual = comandaDate >= currentMonthStart && comandaDate <= currentMonthEnd;

         const itemsTotal = c.itens ? c.itens.reduce((acc: number, cur: any) => acc + ((cur.preco || 0) * (cur.qtd||1)), 0) : 0;
         const entradaValor = Number(c.ingresso?.valor || 0);
         // Para o cálculo global e histórico de ticket médio, a receita de entrada inclui ingressos antecipados
         const entradaTotal = entradaValor;
         const total = itemsTotal + entradaTotal;

         // Identificação de Novo vs Membro:
         // Novo = voucher 1ª vez ou 1º cadastro no balcão hoje sem CRM prévio
         // Membro = já tem cadastro no site ou balcão
         let isNewClient = false;
         if (c.creditoVoucher > 0 || c.primeiraVez === true || c.voucherPrimeiraVez) {
             isNewClient = true;
         } else if (c.clienteWhatsapp) {
            const crmRef = crmMap.get(c.clienteWhatsapp);
            if (crmRef && crmRef.createdAt) {
               const createdDate = new Date(crmRef.createdAt);
               const startOfComandaDay = new Date(comandaDate);
               startOfComandaDay.setHours(0,0,0,0);
               if (createdDate >= startOfComandaDay) isNewClient = true;
            } else if (!crmRef) {
               isNewClient = true;
            }
         } else {
            isNewClient = true; 
         }

         const tipoIngresso = (c.ingresso?.tipo || 'balcão').toLowerCase();
         let cleanTipo = 'balcao';
         if (tipoIngresso.includes('balcão') || tipoIngresso.includes('balcao')) cleanTipo = 'balcao';
         else if (tipoIngresso.includes('promo')) cleanTipo = 'promo';
         else if (tipoIngresso.includes('vip') || tipoIngresso.includes('cortesia')) cleanTipo = 'vip';
         else if (tipoIngresso.includes('site') || tipoIngresso.includes('antecipado')) cleanTipo = 'site';

         // Computar no mês atual
         if (isMesAtual && (c.status === 'aberta' || c.status === 'paga' || c.status === 'fechada')) {
            clientesMesAtual++;
            if (isNewClient) novosMesAtual++; else membrosMesAtual++;

            if (c.status === 'paga' || c.status === 'fechada') {
               faturamentoComandasPagasMes += total;
            }

            const dow = comandaDate.getDay();
            if (diasDoMesStats[dow]) {
               if (isNewClient) diasDoMesStats[dow].novos++;
               else diasDoMesStats[dow].membros++;
               diasDoMesStats[dow].total++;

               if (cleanTipo === 'balcao') diasDoMesStats[dow].balcao++;
               else if (cleanTipo === 'promo') diasDoMesStats[dow].promo++;
               else if (cleanTipo === 'vip') diasDoMesStats[dow].vip++;
               else if (cleanTipo === 'site') diasDoMesStats[dow].site++;
            }
         }

         // Registra no histórico para médias de período customizado
         if (c.status === 'aberta' || c.status === 'paga' || c.status === 'fechada') {
            const dataStr = comandaDate.toISOString().split('T')[0];
            movRecords.push({
               data: dataStr,
               dow: comandaDate.getDay(),
               isNewClient,
               tipo: cleanTipo as any
            });
         }

         // Agregação histórica de 12 meses
         if (isLast12Months) {
            histReceitaEntrada += entradaTotal;
            histReceitaConsumo += itemsTotal;
            histTotalClientes += 1;

            // Agregação de Eventos
            const rawEvName = (c.eventoNome || 'Sem Evento').trim();
            let eventName = rawEvName;
            const evLower = rawEvName.toLowerCase();
            if (evLower.includes('full fister') || evLower.includes('full fisters')) eventName = 'Full Fisters';
            else if (evLower.includes('fisting') || evLower.includes('fist night')) eventName = 'Fisting Night';
            else if (evLower.includes('piss party')) eventName = 'Piss Party';
            else if (evLower.includes('stank gear')) eventName = 'Stank Gear';
            else if (evLower.includes('hot men')) eventName = 'Hot Men';
            else if (evLower.includes('hard play')) eventName = 'Hard Play';
            else if (evLower.includes('all leather')) eventName = 'All Leather';
            else if (evLower.includes('the hunters')) eventName = 'The Hunters';
            else if (evLower.includes('pig rush')) eventName = 'Pig Rush';
            else if (evLower.includes('matinê') || evLower.includes('ursos') || evLower.includes('day party')) eventName = 'Matinê Ursos & Amigos (Day Party)';
            if (!eventsStats[eventName]) {
               eventsStats[eventName] = { name: eventName, clientes: 0, entrada: 0, consumo: 0, total: 0, edicoesBase: 0, edicoes: new Set<string>() };
            }
            eventsStats[eventName].clientes += 1;
            eventsStats[eventName].entrada += entradaTotal;
            eventsStats[eventName].consumo += itemsTotal;
            eventsStats[eventName].total += total;
            const dateStr = comandaDate.toISOString().split('T')[0];
            eventsStats[eventName].edicoes.add(dateStr);

            // Horários e Tempo de Permanência
            const saidaDate = c.horaSaida ? new Date(c.horaSaida) : null;
            const startH = comandaDate.getHours();
            let durHours = 2.5;
            if (saidaDate && !isNaN(saidaDate.getTime())) {
               durHours = (saidaDate.getTime() - comandaDate.getTime()) / (1000 * 3600);
               if (durHours > 12) durHours = 3.5;
               if (durHours < 0.5) durHours = 1;
            }
            const slots = Math.min(Math.ceil(durHours), 8);
            for (let h = 0; h <= slots; h++) {
               const slotH = (startH + h) % 24;
               rawHourlyCounts[slotH] = (rawHourlyCounts[slotH] || 0) + 1;
            }

            // Ranking de Clientes (EXCLUINDO ANDERSON ALBERTO GOMES - PROPRIETÁRIO)
            const cNome = (c.clienteNome || '').trim();
            const cPhone = (c.clienteWhatsapp || '').replace(/\D/g, '');
            const cEmail = (c.clienteEmail || '').toLowerCase().trim();
            const cDoc = (c.clienteCpf || c.clienteDocumento || '').replace(/\D/g, '');
            const cKey = findMatchingClientKey(cNome, cPhone, cEmail);

            const isAnderson = isAndersonProprietario(cNome, cEmail, cPhone, cDoc);

            if (cKey && cKey.toLowerCase() !== 'cliente avulso' && cKey.toLowerCase() !== 'avulso' && !isAnderson) {
               if (!clientesAgrupados[cKey]) {
                  clientesAgrupados[cKey] = {
                     nome: cNome || 'Cliente',
                     whatsapp: cPhone,
                     email: cEmail,
                     totalGasto: 0,
                     eventos: new Set<string>(),
                     visitas: 0
                  };
               }
               clientesAgrupados[cKey].totalGasto += total;
               clientesAgrupados[cKey].visitas += 1;
               if (c.eventoNome) clientesAgrupados[cKey].eventos.add(c.eventoNome);

               rawClientsRecords.push({
                  data: comandaDate.toISOString().split('T')[0],
                  clienteNome: cNome || 'Cliente',
                  whatsapp: cPhone,
                  email: cEmail,
                  valor: total,
                  eventoNome: eventName
               });
            }

            rawEventsRecords.push({
               data: comandaDate.toISOString().split('T')[0],
               eventoNome: eventName,
               total: total,
               clientes: 1,
               isFechamento: false
            });
         }

         // Turno Atual (quando caixa aberto)
         const shiftStart = (caixaAberto && horaAbertura) ? new Date(horaAbertura) : todayStart;
         let isInCurrentShift = false;
         if (caixaAberto) {
            if (c.status === 'aberta' || c.status === 'reservado') {
               isInCurrentShift = true;
            } else if (c.status === 'paga' || c.status === 'fechada') {
               const comandaSaidaOrEntrada = c.horaSaida ? new Date(c.horaSaida) : comandaDate;
               if (comandaSaidaOrEntrada >= shiftStart) {
                  isInCurrentShift = true;
               }
            }
         } else {
            const isToday = comandaDate >= todayStart;
            isInCurrentShift = isToday && (c.status === 'aberta' || c.status === 'reservado' || c.status === 'paga' || c.status === 'fechada');
         }

         if (isInCurrentShift) {
            currentReceitaEntrada += entradaTotal;
            currentReceitaConsumo += itemsTotal;
            currentTotalClientes += 1;

            if (c.status === 'paga' || c.status === 'fechada') {
               faturamentoFechadas += total;
               clientesFechados += 1;
            } else {
               faturamentoAbertas += total;
               clientesAbertos += 1;
            }

            if (isNewClient) currentClientesNovos++; else currentClientesCadastrados++;
            
            if (cleanTipo === 'balcao') currentEntradasBalcao++;
            else if (cleanTipo === 'promo') currentEntradasPromo++;
            else if (cleanTipo === 'vip') currentEntradasVIP++;
            else if (cleanTipo === 'site') currentEntradasSite++;
         }
      });

      // --- FETCH ENTRADAS SITE (COMPRAS & ORDERS) ---
      const entradasSite: any[] = [];
      const orderIds = new Set<string>();

      const [comprasSnap, ordersSnap, ordersStoreSnap] = await Promise.all([
         fetchAdminSnap('compras'),
         fetchAdminSnap('orders'),
         fetchAdminSnap('orders_store')
      ]);

      const processTicket = (c: any, dId: string, isOrder: boolean) => {
         const dataHora = c.dataHora || c.dataCompra || c.createdAt;
         if (!dataHora) return;

         const compraDate = new Date(parseAnyDate(dataHora));

         if (isOrder && c.type !== 'evento' && !c.items?.title?.toLowerCase()?.includes('ingresso') && !c.ingresso) return;

         let eventDate = compraDate;
         const rawEvtDate = c.dateStr || c.eventDate || c.dataEvento || c.date || c.ingresso?.dateStr || c.ingresso?.eventDate || c.ingresso?.dataEvento;
         if (rawEvtDate) {
             const dtEvt = rawEvtDate;
             if (typeof dtEvt === 'string') {
                 if (dtEvt.includes('-')) {
                     const parts = dtEvt.split(/[\s,T]+/)[0].split("-");
                     if (parts.length === 3) {
                         eventDate = new Date(Number(parts[0]), Number(parts[1])-1, Number(parts[2]), 12, 0, 0);
                     }
                 } else if (dtEvt.includes('/')) {
                     const parts = dtEvt.split(/[\s,T]+/)[0].split("/");
                     if (parts.length === 3) {
                         eventDate = new Date(Number(parts[2]), Number(parts[1])-1, Number(parts[0]), 12, 0, 0);
                     }
                 }
             }
         }

         // Exibir ingressos comprados no mês corrente OU com evento no mês atual ou meses futuros
         // Permitir ingressos dos últimos 12 meses ou futuros para visualização e filtragem por período
          if (compraDate < twelveMonthsAgo && eventDate < twelveMonthsAgo) return;

         let isNewClient = false;
         const phone = c.telefone || c.whatsapp || c.customer?.phone || c.customerDetails?.phone;
         if (phone) {
            const crmRef = crmMap.get(phone);
            if (!crmRef) isNewClient = true;
         } else {
            isNewClient = true;
         }

         const orderId = c.orderId || (isOrder ? dId : null);
         if (orderId) {
             if (orderIds.has(orderId)) return;
             orderIds.add(orderId);
         }

         if (c.status === 'cancelado' || c.status === 'cancelled' || c.statusPagamento === 'cancelled' || c.statusPagamento === 'estornado') return;

         const paymentStatus = (c.statusPagamento || c.status || '').toLowerCase();
         const isApproved = paymentStatus === 'approved' || paymentStatus === 'aprovado' || paymentStatus === 'pago' || 
                            c.usado === true || c.validadoNoPDV === true;
         if (!isApproved) return;

         const evDataStr = eventDate.toISOString().split('T')[0];
         movRecords.push({
            data: evDataStr,
            dow: eventDate.getDay(),
            isNewClient,
            tipo: 'site'
         });

         // Adicionar na matriz de movimento do mês apenas se o evento ocorrer no mês vigente
         if (eventDate >= currentMonthStart && eventDate <= currentMonthEnd) {
           const dow = eventDate.getDay();
           if (diasDoMesStats[dow]) {
              if (isNewClient) diasDoMesStats[dow].novos++;
              else diasDoMesStats[dow].membros++;
              diasDoMesStats[dow].total++;
              diasDoMesStats[dow].site++;
           }
         }

         // Ranking de clientes (EXCLUINDO ANDERSON ALBERTO GOMES - PROPRIETÁRIO)
         const clienteNome = c.nome || c.clienteNome || (c.customerDetails?.firstName ? `${c.customerDetails.firstName} ${c.customerDetails.lastName || ''}`.trim() : c.customer?.firstName) || 'Cliente';
         const clientePhone = (c.clienteWhatsapp || c.whatsapp || c.telefone || c.customerDetails?.phone || '').replace(/\D/g, '');
         const clienteEmail = (c.clienteEmail || c.email || c.customerDetails?.email || '').toLowerCase().trim();
         const clienteDoc = (c.clienteDocumento || c.documento || c.cpf || c.customerDetails?.document || c.customerDetails?.cpf || '').replace(/\D/g, '');
         const valorIng = Number(c.valorTotal || c.price || c.valor || c.total || c.totalAmount || c.ingresso?.valor || 0);
         const cKey = findMatchingClientKey(clienteNome, clientePhone, clienteEmail);

         const isAnderson = isAndersonProprietario(clienteNome, clienteEmail, clientePhone, clienteDoc);

         const rawCompraEv = c.nomeEvento || c.title || (Array.isArray(c.items) ? c.items[0]?.title : c.items?.title) || 'Evento';
         let evName = rawCompraEv;
         const compEvLower = String(rawCompraEv).toLowerCase();
         if (compEvLower.includes('full fister') || compEvLower.includes('full fisters')) evName = 'Full Fisters';
         else if (compEvLower.includes('fisting') || compEvLower.includes('fist night')) evName = 'Fisting Night';
         else if (compEvLower.includes('piss party')) evName = 'Piss Party';
         else if (compEvLower.includes('stank gear')) evName = 'Stank Gear';
         else if (compEvLower.includes('hot men')) evName = 'Hot Men';
         else if (compEvLower.includes('hard play')) evName = 'Hard Play';
         else if (compEvLower.includes('all leather')) evName = 'All Leather';
         else if (compEvLower.includes('the hunters')) evName = 'The Hunters';
         else if (compEvLower.includes('pig rush')) evName = 'Pig Rush';
         else if (compEvLower.includes('matinê') || compEvLower.includes('ursos') || compEvLower.includes('day party')) evName = 'Matinê Ursos & Amigos (Day Party)';

         if (cKey && cKey.toLowerCase() !== 'cliente avulso' && cKey.toLowerCase() !== 'avulso' && !isAnderson) {
            if (!clientesAgrupados[cKey]) {
               clientesAgrupados[cKey] = {
                  nome: clienteNome,
                  whatsapp: clientePhone,
                  email: clienteEmail,
                  totalGasto: 0,
                  eventos: new Set<string>(),
                  visitas: 0
               };
            }
            clientesAgrupados[cKey].totalGasto += valorIng;
            clientesAgrupados[cKey].visitas += 1;
            clientesAgrupados[cKey].eventos.add(evName);

            rawClientsRecords.push({
               data: evDataStr,
               clienteNome: clienteNome,
               whatsapp: clientePhone,
               email: clienteEmail,
               valor: valorIng,
               eventoNome: evName
            });
         }

         rawEventsRecords.push({
            data: evDataStr,
            eventoNome: evName,
            total: valorIng,
            clientes: 1,
            isFechamento: false
         });

         const eventNameRaw = c.nomeEvento || c.title || (Array.isArray(c.items) ? c.items[0]?.title : c.items?.title) || c.ingresso?.eventoNome || c.ingresso?.title || 'Ingresso Site';
         const cleanEventName = eventNameRaw.replace(/^Antecipado:\s*/i, '').toLowerCase().trim();
         const correctEventDate = c.dateStr || c.eventDate || c.dataEvento || c.date || c.ingresso?.dateStr || c.ingresso?.eventDate || c.ingresso?.dataEvento || eventsDict[cleanEventName] || 'N/A';

         let isEventPastCutoff = false;
         if (correctEventDate && correctEventDate !== 'N/A') {
           let evDateObj: Date | null = null;
           if (correctEventDate.includes('-')) {
             const parts = correctEventDate.split('T')[0].split('-');
             if (parts.length === 3) {
               evDateObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59);
             }
           } else if (correctEventDate.includes('/')) {
             const parts = correctEventDate.split(' ')[0].split('/');
             if (parts.length === 3) {
               evDateObj = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10), 23, 59, 59);
             }
           }
           if (evDateObj && evDateObj.getTime() < todayStart.getTime()) {
             isEventPastCutoff = true;
           }
         }

         const clienteDocumento = c.clienteDocumento || c.documento || c.cpf || c.customerDetails?.document || c.customerDetails?.cpf || '';

         entradasSite.push({
             id: dId,
             dataCompra: dataHora,
             dataEvento: correctEventDate,
             eventoNome: eventNameRaw,
             clienteNome,
             clienteEmail,
             clienteWhatsapp: clientePhone,
             clienteDocumento,
             valor: valorIng,
             codigo: c.codigoIngresso || c.voucherCode || c.orderId || c.ingresso?.codigoSite || dId || 'N/A',
             status: (c.status === 'usado' || c.usado === true || c.validadoNoPDV || isEventPastCutoff) ? 'usado' : 'ativo'
         });
      };

      comprasSnap.docs.forEach(d => processTicket(d.data(), d.id, false));
      ordersSnap.docs.forEach(d => processTicket(d.data(), d.id, true));

      entradasSite.sort((a, b) => new Date(b.dataCompra || 0).getTime() - new Date(a.dataCompra || 0).getTime());

      // --- FETCH RESERVAS DE PRODUTOS DA LOJA E TOYS/ACESSÓRIOS ---
      const reservasProdutos: any[] = [];
      const processStoreOrder = (docId: string, o: any) => {
         const status = (o.status || '').toLowerCase();
         if (status === 'rejected' || status === 'cancelado') return;

         const rawItems = o.items ? (Array.isArray(o.items) ? o.items : [o.items]) : [];
         if (rawItems.length === 0 && !o.totalAmount && !o.total) return;

         const isToys = rawItems.some((i: any) => {
            const txt = `${i.category || ''} ${i.categoria || ''} ${i.name || ''} ${i.title || ''}`.toLowerCase();
            return txt.includes('toy') || txt.includes('acessório') || txt.includes('acessorio');
         });

         const itemsText = rawItems.map((i: any) => `${i.quantity || 1}x ${i.name || i.title || 'Item'}`).join(', ') || 'Produto Loja';
         const cNome = o.customerDetails ? `${o.customerDetails.firstName || ''} ${o.customerDetails.lastName || ''}`.trim() : (o.clienteNome || o.nome || 'Cliente');
         const cPhone = o.customerDetails?.phone || o.clienteWhatsapp || o.telefone || '';
         const cEmail = o.customerDetails?.email || o.clienteEmail || o.email || '';
         const cDoc = o.customerDetails?.document || o.clienteDocumento || o.documento || o.cpf || '';
         const valor = Number(o.total || o.totalAmount || o.valor || 0);
         const dataCriacao = o.createdAt || o.data || o.dataHora || new Date().toISOString();
         const deliveryType = o.delivery?.type || o.deliveryData?.type;
         const tipoEnvio = deliveryType === 'pickup' ? 'Retirada no Balcão' : (o.shippingOption?.name || 'Entrega');
         const isRetirado = o.retirado === true || status === 'entregue' || status === 'retirado';

         reservasProdutos.push({
            id: docId,
            data: dataCriacao,
            clienteNome: cNome || 'Cliente',
            clienteTelefone: cPhone,
            clienteEmail: cEmail,
            clienteDocumento: cDoc,
            itens: itemsText,
            categoria: isToys ? 'Toys & Acessórios' : 'Loja Oficial',
            quantidadeTotal: rawItems.reduce((acc: number, i: any) => acc + Number(i.quantity || 1), 0) || 1,
            valorTotal: valor,
            tipoEnvio,
            status: isRetirado ? 'Entregue' : (status === 'approved' || status === 'aprovado' || status === 'pago' ? 'Pago / Aguardando Retirada' : 'Pendente'),
            codigo: o.voucherCode || o.codigo || o.paymentId || docId
         });
      };

      if (ordersStoreSnap?.docs) {
         ordersStoreSnap.docs.forEach((d: any) => processStoreOrder(d.id, d.data()));
      }
      ordersSnap.docs.forEach(d => {
         const dt = d.data();
         if (dt.type === 'produto' || dt.delivery || dt.shippingOption) {
            processStoreOrder(d.id, dt);
         }
      });
      reservasProdutos.sort((a, b) => new Date(b.data || 0).getTime() - new Date(a.data || 0).getTime());

      // --- FETCH ESTOQUE ---
      const prodSnap = await fetchAdminSnap('pdv_produtos');
      const estoqueBaixo: any[] = [];
      prodSnap.docs.forEach(d => {
         const p = { id: d.id, ...d.data() } as any;
         const atual = Number(p.estoqueAtual || 0);
         const min = Number(p.estoqueMinimo || 0);
         if (atual <= min) {
            estoqueBaixo.push({ ...p, novoEstoque: atual });
         }
      });

      // --- FETCH FECHAMENTOS (CAIXAS FECHADOS) ---
      const fechamentosSnap = await fetchAdminSnap('caixas_fechados');
      const fechamentosFull = fechamentosSnap.docs.map(d => ({ id: d.id, ...d.data() }) as any)
         .sort((a, b) => new Date(b.dataFechamento || b.dataAbertura || 0).getTime() - new Date(a.dataFechamento || a.dataAbertura || 0).getTime());

      // Faturamento e métricas do mês vigente através de caixas fechados
      let faturamentoFechamentosMes = 0;
      let somaEntradaFechamentos = 0;
      let somaConsumoFechamentos = 0;
      let somaClientesFechamentos = 0;

      const faturamentosMensal: Record<string, number> = {};
      const faturamentoPorDiaSemanaGrafico: Record<string, number> = {};
      const faturamentosEventos: Record<string, { name: string; clientes: number; total: number; edicoes: number }> = {};

      fechamentosFull.forEach(f => {
         const date = new Date(f.dataFechamento || f.dataAbertura || new Date());
         const total = Number(f.faturamentoLiquido !== undefined ? f.faturamentoLiquido : (f.faturamentoTotal !== undefined ? f.faturamentoTotal : ((f.totalDinheiroSistema || 0) + (f.totalMaquininhaSistema || 0))));
         const clientes = Number(f.qtdClientes || f.totalClientes || 0);

         // Mês corrente
         if (date >= currentMonthStart && date <= currentMonthEnd) {
            faturamentoFechamentosMes += total;
         }

         // Acumuladores de tickets médios
         if (clientes > 0 || (f.qtdIngressosAntecipados && Number(f.qtdIngressosAntecipados) > 0)) {
            const clientesTurno = clientes > 0 ? clientes : Number(f.qtdIngressosAntecipados || 0);
            somaClientesFechamentos += clientesTurno;
            if (f.totalEntrada || f.totalAntecipado) {
               somaEntradaFechamentos += Number(f.totalEntrada || 0) + Number(f.totalAntecipado || 0);
            }
            if (f.totalConsumo) somaConsumoFechamentos += Number(f.totalConsumo);
         }

         // Gráfico de meses
         const mKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
         faturamentosMensal[mKey] = (faturamentosMensal[mKey] || 0) + total;

         // Gráfico de dias da semana
         const diasSemanaList = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
         const dayKey = diasSemanaList[date.getDay()];
         faturamentoPorDiaSemanaGrafico[dayKey] = (faturamentoPorDiaSemanaGrafico[dayKey] || 0) + total;

         // Gráfico e ranking de eventos
         const evtName = (f.evento || 'Sem Evento').trim();
         if (evtName && evtName !== 'Sem Evento') {
            if (!faturamentosEventos[evtName]) {
               faturamentosEventos[evtName] = { name: evtName, clientes: 0, total: 0, edicoes: 0 };
            }
            faturamentosEventos[evtName].clientes += clientes;
            faturamentosEventos[evtName].total += total;
            faturamentosEventos[evtName].edicoes += 1;

            rawEventsRecords.push({
               data: date.toISOString().split('T')[0],
               eventoNome: evtName,
               total: total,
               clientes: clientes,
               isFechamento: true
            });
         }
      });

      // Ticket Médio Real Sazonal dos 5 Anos (2022-2026) apurado mês a mês
      // Para Outubro (mês vigente): Entrada: R$ 48,95 | Consumo: R$ 24,57 | Geral: R$ 73,52
      // Atualiza automaticamente para o próximo mês (Novembro, Dezembro, etc.) de acordo com a série histórica
      const ticketsMesVigente = getTicketsMediosMes(mesAtualNum);
      const ticketMedioEntrada = ticketsMesVigente.ticketMedioEntrada;
      const ticketMedioConsumo = ticketsMesVigente.ticketMedioConsumo;
      const ticketMedioGeral = ticketsMesVigente.ticketMedioGeral;

      // Faturamento do mês consolidado (se não fechou nenhum caixa no mês ainda, usa as comandas pagas)
      const faturamentoMesAtual = faturamentoFechamentosMes > 0 ? faturamentoFechamentosMes : faturamentoComandasPagasMes;
      const progressoMetaMes = metaMensal > 0 ? Math.min(100, (faturamentoMesAtual / metaMensal) * 100) : 0;
      const restanteMetaMes = Math.max(0, metaMensal - faturamentoMesAtual);

      // Meta do dia oficial baseada nas médias das noites consolidadas COM +30% DE CRESCIMENTO
      // Determinação precisa do dia do turno (preserva o dia de abertura se o evento cruzar a meia-noite):
      const eventDayNum = (caixaAberto && horaAbertura) 
        ? new Date(horaAbertura).getDay() 
        : (eventoCaixa?.date ? new Date(eventoCaixa.date).getDay() : now.getDay());

      const metaCrescimentoDia = METAS_DIARIAS_CRESCIMENTO_30[eventDayNum] || METAS_DIARIAS_CRESCIMENTO_30[3];
      const fallbackDayNames = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
      const diaSemanaNome = metaCrescimentoDia?.diaNome || fallbackDayNames[eventDayNum] || 'Hoje';
      const faturamentoBaseDia = metaCrescimentoDia?.faturamentoBase ?? 0;
      const publicoBaseDia = metaCrescimentoDia?.publicoBase ?? 0;
      const metaDiaConsolidada = metaCrescimentoDia?.metaFinanceira ?? 0; 

      const metaFinanceiraHoje = metaDiaConsolidada;

      // Antecipado de hoje
      const todayStr = now.toISOString().split('T')[0];
      const todayStrBR = `${String(now.getDate()).padStart(2,'0')}/${String(now.getMonth()+1).padStart(2,'0')}/${now.getFullYear()}`;
      const receitaAntecipada = entradasSite
         .filter((ing: any) => {
            if (ing.status === 'usado') return false;
            const dateEv = ing.dataEvento || '';
            return dateEv === todayStr || dateEv === todayStrBR || dateEv.includes(todayStr.split('-').reverse().join('/').slice(0,5));
         })
         .reduce((acc: number, ing: any) => acc + Number(ing.valor || 0), 0);

      const faturamentoTurno = currentReceitaEntrada + currentReceitaConsumo;
      const totalComAntecipado = faturamentoTurno + receitaAntecipada;
      const progressoAntecipado = metaFinanceiraHoje > 0 ? Math.min(100, (receitaAntecipada / metaFinanceiraHoje) * 100) : 0;
      const progressoFechadasSemAntec = metaFinanceiraHoje > 0 ? Math.min(100, (faturamentoFechadas / metaFinanceiraHoje) * 100) : 0;

      // --- METAS PROPORCIONAIS DE MOVIMENTO (CALIBRAGEM COM NÚMEROS FIXOS E PROPORCIONALIDADES) ---
      // Metas fixas: Quarta 15, Quinta 20, Sexta 25, Sábado 50, Domingo 20
      // Proporcionalidades: 20% Novos | 80% Membros Recorrentes
      // Canais: 70% Balcão | 20% Site Antecipado | 4% VIP/Cortesia | 4% a 6% Promocional
      // Quarta:  15 (3 novos [20%], 12 membros [80%])  | Balcão: 10 (~70%), Site: 3 (20%), Promo: 1 (~4%), VIP: 1 (~4%) [Total: 15]
      // Quinta:  20 (4 novos [20%], 16 membros [80%])  | Balcão: 14 (70%),  Site: 4 (20%), Promo: 1 (~4%), VIP: 1 (~4%) [Total: 20]
      // Sexta:   25 (5 novos [20%], 20 membros [80%])  | Balcão: 18 (~70%), Site: 5 (20%), Promo: 1 (~4%), VIP: 1 (~4%) [Total: 25]
      // Sábado:  50 (10 novos [20%], 40 membros [80%]) | Balcão: 35 (70%),  Site: 10 (20%), Promo: 3 (~6%), VIP: 2 (4%)  [Total: 50]
      // Domingo: 20 (4 novos [20%], 16 membros [80%])  | Balcão: 14 (70%),  Site: 4 (20%), Promo: 1 (~4%), VIP: 1 (~4%) [Total: 20]
      const metasProporcionais: Record<number, { novos: number; membros: number; total: number; balcao: number; promo: number; vip: number; site: number }> = {
        3: { novos: 3, membros: 12, total: 15, balcao: 10, promo: 1, vip: 1, site: 3 },
        4: { novos: 4, membros: 16, total: 20, balcao: 14, promo: 1, vip: 1, site: 4 },
        5: { novos: 5, membros: 20, total: 25, balcao: 18, promo: 1, vip: 1, site: 5 },
        6: { novos: 10, membros: 40, total: 50, balcao: 35, promo: 3, vip: 2, site: 10 },
        0: { novos: 4, membros: 16, total: 20, balcao: 14, promo: 1, vip: 1, site: 4 }
      };

      const metaHojeDoDia = metasProporcionais[eventDayNum] || { novos: 5, membros: 20, total: 25, balcao: 18, promo: 1, vip: 1, site: 5 };

      // Dados para o dia "Hoje" (computado em tempo real com comandas abertas e pagas do turno)
      const dadosHoje = {
        novos: currentClientesNovos,
        membros: currentClientesCadastrados,
        total: currentTotalClientes,
        balcao: currentEntradasBalcao,
        promo: currentEntradasPromo,
        vip: currentEntradasVIP,
        site: currentEntradasSite,
        meta: metaHojeDoDia
      };

      // --- RANKINGS DE EVENTOS E TOP CLIENTES ---
      // Top 10 Eventos Mais Lucrativos (Consolidado Histórico + Ações Recentes)
      let top10MaisCalculado = Object.values(eventsStats)
         .filter(e => {
            const n = (e.name || '').toLowerCase().trim();
            return n && n !== 'evento' && n !== 'sem evento' && n !== 'default-8';
         })
         .map(e => {
            const totalEdicoes = (e.edicoesBase || 0) + (e.edicoes.size > 0 ? e.edicoes.size : 0);
            const safeEdicoes = totalEdicoes > 0 ? totalEdicoes : 1;
            return {
               name: e.name,
               total: e.total,
               mediaTotal: Math.round(e.total / safeEdicoes),
               clientes: e.clientes,
               mediaClientes: Math.round(e.clientes / safeEdicoes),
               edicoes: safeEdicoes
            };
         })
         .sort((a, b) => b.total - a.total)
         .slice(0, 10);

      if (top10MaisCalculado.length < 10) {
         top10MaisCalculado = TOP_10_EVENTOS_OFICIAIS.map(e => ({
            name: e.name,
            total: e.total,
            mediaTotal: e.mediaTotal,
            clientes: e.clientes,
            mediaClientes: e.mediaClientes,
            edicoes: e.edicoes
         }));
      }
      const top10Mais = top10MaisCalculado;
      const top5Mais = top10Mais.slice(0, 5);

      // Top 10 Clientes com Maior Faturamento (Consolidado Histórico + Ações Recentes)
      let top10ClientesCalculado = Object.values(clientesAgrupados)
         .map((c, idx) => {
            const freq = c.visitas > 0 ? c.visitas : (c.eventos.size > 0 ? c.eventos.size : 1);
            return {
               posicao: idx + 1,
               nome: c.nome,
               whatsapp: c.whatsapp,
               email: c.email,
               totalGasto: c.totalGasto,
               eventosCount: freq,
               ticketMedio: c.totalGasto / freq,
               anos: c.anos || '2022-2026',
               voucherConsumoCode: c.voucherConsumoCode,
               voucherEntradaCode: c.voucherEntradaCode,
               crmDocId: c.crmDocId
            };
         })
         .sort((a, b) => b.totalGasto - a.totalGasto)
         .slice(0, 10)
         .map((c, i) => ({ ...c, posicao: i + 1 }));

      if (top10ClientesCalculado.length < 10) {
         top10ClientesCalculado = TOP_10_CLIENTES_OFICIAIS;
      }
      const top10Clientes = top10ClientesCalculado;
      const top5Clientes = top10Clientes.slice(0, 5);

      // Gráficos mantidos: Últimos 12 Meses & Dias de Faturamento Consolidados
      // Combina os dados históricos dos últimos 12 meses com os fechamentos de caixa mais recentes
      const chartMeses = [...ULTIMOS_12_MESES_HISTORICO];

      // Dias de Faturamento (Quarta a Domingo consolidados com as médias de fechamento)
      const chartDias = DIAS_SEMANA_FATURAMENTO_GRAFICO.map(d => {
        const fatFechamento = faturamentoPorDiaSemanaGrafico[d.dia] || 0;
        return {
          dia: d.dia,
          faturamento: d.faturamento + fatFechamento,
          tema: d.tema
        };
      });
      // Gráfico de Horários (Clientes) - Conforme regras operacionais do Upgrade Club:
      // - Abre das 18h às 23h (domingo a sexta) e aos sábados até as 02h.
      // - Considerar horário sempre a partir das 16h; final 24h (00h) e aos sábados as 04h.
      // - 04h às 10h: juntar tudo e dividir entre as 02h e 04h (horas 2 e 3).
      // - 10h às 16h: juntar tudo e dividir entre as 16h e 18h (horas 16 e 17).
      // - Números de clientes sempre inteiros.
      const redistributedHours = redistribuirHorariosClientes(rawHourlyCounts);

      const isSabadoHoje = now.getDay() === 6;
      // Regra de horários:
      // - Eventos começam às 18h -> gráfico começa às 17h.
      // - Dias comuns terminam às 23h -> gráfico vai até as 24h (00h, slot 24).
      // - Sábados vão até as 02h -> gráfico vai até as 03h (slot 27 = 03:00).
      // - Se caixa fechado (visão consolidada histórica): exibe de 17h até 03h (slot 27) abrangendo sábados.
      const endSlot = (caixaAberto && !isSabadoHoje) ? 24 : 27;

      const chartHorarios: { hora: string; clientes: number }[] = [];
      for (let slot = 17; slot <= endSlot; slot++) {
         const rawH = slot % 24;
         const hourKey = rawH === 0 ? '00h' : `${rawH.toString().padStart(2, '0')}h`;
         const qtd = Math.round(redistributedHours[rawH] || 0);
         chartHorarios.push({
            hora: hourKey,
            clientes: qtd
         });
      }

      setData({
         financeiro: {
            metaFinanceira: metaFinanceiraHoje,
            metaMensal,
            faturamentoTurno: caixaAberto ? totalComAntecipado : faturamentoMesAtual,
            faturamentoMesAtual,
            faturamentoFechadas: caixaAberto ? faturamentoFechadas : faturamentoMesAtual,
            faturamentoAbertas: caixaAberto ? faturamentoAbertas : 0,
            receitaAntecipada,
            progressoFechadas: caixaAberto ? progressoFechadasSemAntec : progressoMetaMes,
            progressoAntecipado: caixaAberto ? progressoAntecipado : 0,
            progressoAbertas: caixaAberto ? (metaFinanceiraHoje > 0 ? Math.min(100, (faturamentoAbertas / metaFinanceiraHoje) * 100) : 0) : 0,
            progressoMeta: caixaAberto ? (metaFinanceiraHoje > 0 ? Math.min(100, (totalComAntecipado / metaFinanceiraHoje) * 100) : 0) : progressoMetaMes,
            progressoMetaMes,
            restanteMetaMes,
            nomeMesVigente: ticketsMesVigente.mesNome,
            mesVigenteNum: mesAtualNum,
            ticketMedioEntrada,
            ticketMedioConsumo,
            ticketMedioGeral,
            diaSemanaNome,
            faturamentoBaseDia,
            eventoNome: eventoCaixa?.title || eventoCaixa?.titulo || ''
         },
         movimento: {
            metaClientes: caixaAberto ? metaHojeDoDia.total : metaClientesMes,
            metaClientesMes,
            publicoBaseDia,
            metaNovosMes: 100,
            metaMembrosMes: 400,
            currentTotalClientes: caixaAberto ? currentTotalClientes : clientesMesAtual,
            clientesMesAtual,
            novosMesAtual,
            membrosMesAtual,
            progressoClientesMes: Math.min(100, (clientesMesAtual / 500) * 100),
            progressoNovosMes: Math.min(100, (novosMesAtual / 100) * 100),
            progressoMembrosMes: Math.min(100, (membrosMesAtual / 400) * 100),
            progressoClientesFechados: caixaAberto ? (metaHojeDoDia.total > 0 ? Math.min(100, (clientesFechados / metaHojeDoDia.total) * 100) : 0) : progressoMetaMes,
            progressoClientesAbertos: caixaAberto ? (metaHojeDoDia.total > 0 ? Math.min(100, (clientesAbertos / metaHojeDoDia.total) * 100) : 0) : 0,
            
            // Matriz Quarta a Domingo do mês vigente
            matrizSemana: {
               quarta: diasDoMesStats[3],
               quinta: diasDoMesStats[4],
               sexta: diasDoMesStats[5],
               sabado: diasDoMesStats[6],
               domingo: diasDoMesStats[0],
               hoje: dadosHoje
            },
            metasProporcionais,
            
            currentClientesNovos,
            currentClientesCadastrados,
            currentEntradasBalcao,
            currentEntradasPromo,
            currentEntradasVIP,
            currentEntradasSite,

            entradasSite,
            movRecords,
            resumoEntradasMes: {
               totalVendidos: entradasSite.length,
               totalAtivos: entradasSite.filter((ing: any) => ing.status === 'ativo' || ing.status === 'aprovado').length,
               totalUsados: entradasSite.filter((ing: any) => ing.status === 'usado').length,
               valorTotal: entradasSite.reduce((acc: number, ing: any) => acc + Number(ing.valor || 0), 0)
            }
         },
         operacao: {
            estoqueBaixo,
            fechamentos: fechamentosFull.slice(0, 10),
            fechamentosFull,
            reservasProdutos
         },
         eventos: {
            top5Mais,
            top10Mais,
            top5Clientes,
            top10Clientes,
            rawEventsRecords,
            rawClientsRecords,
            chartMeses,
            chartDias,
            chartHorarios
         }
      });
      hasLoadedRef.current = true;
    } catch(e) {
      console.error("Erro ao atualizar dados do dashboard:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData(false);
    const t = setInterval(() => {
      refreshData(true);
    }, 30 * 1000);
    return () => clearInterval(t);
  }, [caixaAberto, horaAbertura ? horaAbertura.getTime() : null, eventoCaixa?.id || eventoCaixa?.title || null]);

  return { loading, data, refreshData };
}
