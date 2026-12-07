import React, { useState } from 'react';
import { Target, Wallet, TrendUp, Receipt, Users, Monitor, UserPlus, Star, CaretUp, CaretDown, CheckCircle, Warning, Clock, Ticket, BeerBottle, Money, Tag, MagnifyingGlass, X, WhatsappLogo, Phone, Envelope, Printer, Article, UserCircle, Package, ArrowLeft, ArrowRight, CaretLeft, CaretRight, Calendar, CalendarBlank } from '@phosphor-icons/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useDashboardData } from './dashboard/useDashboardData';
import { PDVHistoricoMetricas } from './dashboard/PDVHistoricoMetricas';
import { isAndersonProprietario } from '../../../utils/crm';
import { TOP_10_EVENTOS_OFICIAIS } from '../../../data/historicoFaturamento';
import { TOP_10_CLIENTES_OFICIAIS } from '../../../data/historicoClientesConsolidado';

export function PDVDashboard({ caixaAberto, horaAbertura, eventoCaixa, setActiveTab, theme = "light" }: any) {
  const isLight = theme === "light";
  const { loading, data, refreshData } = useDashboardData(caixaAberto, horaAbertura, eventoCaixa);
  const [updatingStock, setUpdatingStock] = useState(false);
  const [localStock, setLocalStock] = useState<any[]>([]);

  // State for Entradas Antecipadas search, sort & contact profile modal
  const [entradasSearch, setEntradasSearch] = useState('');
  const [entradasSortField, setEntradasSortField] = useState<'dataCompra' | 'clienteNome' | 'dataEvento' | 'eventoNome' | 'valor' | 'codigo' | 'validade' | 'status'>('dataCompra');
  const [entradasSortDirection, setEntradasSortDirection] = useState<'asc' | 'desc'>('desc');
  const [selectedContact, setSelectedContact] = useState<any>(null);
  const [loadingContact, setLoadingContact] = useState(false);
  const [processingBaixa, setProcessingBaixa] = useState(false);

  // State for Reservas de Produtos da Loja & Toys
  const [reservasSearch, setReservasSearch] = useState('');

  // State for Fechamentos search & pagination
  const [fechamentoSearch, setFechamentoSearch] = useState('');
  const [fechamentoPage, setFechamentoPage] = useState(1);
  const FECHAMENTOS_PER_PAGE = 10;

  // State for Filtro de Período dos Tipos de Cliente e Tipos de Entrada
  // 'geral' (todo o período), 'mes' (mês vigente), 'custom' (datas selecionadas) ou 'relatorios' (dados históricos DataCaixa 2026)
  const [movPeriodMode, setMovPeriodMode] = useState<'geral' | 'mes' | 'custom' | 'relatorios'>('geral');
  const [movViewMode, setMovViewMode] = useState<'media' | 'soma'>('media');
  const [movDataInicio, setMovDataInicio] = useState('');
  const [movDataFim, setMovDataFim] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  // State for Filtro de Período e Critério de Data de Entradas Antecipadas
  const [entradasPeriodMode, setEntradasPeriodMode] = useState<'mes' | 'geral' | 'custom'>('mes');
  const [entradasDateTarget, setEntradasDateTarget] = useState<'dataCompra' | 'dataEvento'>('dataCompra');
  const [entradasDataInicio, setEntradasDataInicio] = useState('');
  const [entradasDataFim, setEntradasDataFim] = useState('');
  const [showEntradasDatePicker, setShowEntradasDatePicker] = useState(false);

  // State for Filtro de Período do Top 5 Eventos Mais Lucrativos
  const [eventosPeriodMode, setEventosPeriodMode] = useState<'geral' | 'mes' | 'custom'>('geral');
  const [eventosDataInicio, setEventosDataInicio] = useState('');
  const [eventosDataFim, setEventosDataFim] = useState('');
  const [showEventosDatePicker, setShowEventosDatePicker] = useState(false);

  // State for Filtro de Período do Top 5 Clientes com Maior Faturamento
  const [clientesPeriodMode, setClientesPeriodMode] = useState<'geral' | 'mes' | 'custom'>('geral');
  const [clientesDataInicio, setClientesDataInicio] = useState('');
  const [clientesDataFim, setClientesDataFim] = useState('');
  const [showClientesDatePicker, setShowClientesDatePicker] = useState(false);

  // Helper para normalizar data (compra ou evento) para 'YYYY-MM-DD'
  const parseDateToYMD = (dateVal: any): string => {
    if (!dateVal || dateVal === 'N/A' || dateVal === '-') return '';
    if (typeof dateVal === 'string') {
      const clean = dateVal.trim();
      if (clean.includes('/')) {
        const parts = clean.split(/[\s,T]+/)[0].split('/');
        if (parts.length === 3) {
          const dd = parts[0].padStart(2, '0');
          const mm = parts[1].padStart(2, '0');
          const yyyy = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
          return `${yyyy}-${mm}-${dd}`;
        }
      }
      if (clean.includes('-')) {
        const parts = clean.split(/[\s,T]+/)[0].split('-');
        if (parts.length === 3) {
          const yyyy = parts[0];
          const mm = parts[1].padStart(2, '0');
          const dd = parts[2].padStart(2, '0');
          return `${yyyy}-${mm}-${dd}`;
        }
      }
    }
    try {
      const d = new Date(dateVal);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
      }
    } catch {
      // ignore
    }
    return '';
  };

  const getValidadeDate = (dataEventoStr: string, dataCompraStr?: string) => {
    let baseDate: Date | null = null;
    if (dataEventoStr && dataEventoStr !== 'N/A') {
      if (dataEventoStr.includes('-')) {
        const parts = dataEventoStr.split('T')[0].split('-');
        if (parts.length === 3) {
          baseDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 12, 0, 0);
        }
      } else if (dataEventoStr.includes('/')) {
        const parts = dataEventoStr.split(' ')[0].split('/');
        if (parts.length === 3) {
          baseDate = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10), 12, 0, 0);
        }
      }
    }
    if (!baseDate && dataCompraStr) {
      baseDate = new Date(dataCompraStr);
    }
    if (!baseDate || isNaN(baseDate.getTime())) return '-';
    const validadeDate = new Date(baseDate);
    validadeDate.setDate(validadeDate.getDate() + 7);
    const dd = String(validadeDate.getDate()).padStart(2, '0');
    const mm = String(validadeDate.getMonth() + 1).padStart(2, '0');
    const yyyy = validadeDate.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const handleOpenClientProfile = async (c: any) => {
    setLoadingContact(true);
    try {
      const { collection, query, where, getDocs, limit, doc, getDoc } = await import('firebase/firestore');
      let contactMatch: any = null;

      // 1. Se tiver crmDocId
      if (c.crmDocId) {
        try {
          const docSnap = await getDoc(doc(db, 'crm_contatos', c.crmDocId));
          if (docSnap.exists()) {
            contactMatch = { id: docSnap.id, ...docSnap.data() };
          }
        } catch (err) {
          console.warn('Erro ao buscar crmDocId:', err);
        }
      }

      // 2. Busca por email
      const termEmail = (c.email || '').trim().toLowerCase();
      if (!contactMatch && termEmail) {
        const qEmail = query(collection(db, 'crm_contatos'), where('email', '==', termEmail), limit(1));
        const sEmail = await getDocs(qEmail);
        if (!sEmail.empty) contactMatch = { id: sEmail.docs[0].id, ...sEmail.docs[0].data() };
      }

      // 3. Busca por whatsapp
      const termPhone = (c.whatsapp || '').replace(/\D/g, '');
      if (!contactMatch && termPhone) {
        const qPhone = query(collection(db, 'crm_contatos'), where('whatsapp', '==', termPhone), limit(1));
        const sPhone = await getDocs(qPhone);
        if (!sPhone.empty) contactMatch = { id: sPhone.docs[0].id, ...sPhone.docs[0].data() };
      }

      // 4. Busca por nome
      const termName = (c.nome || '').trim();
      if (!contactMatch && termName) {
        const parts = termName.split(' ');
        const firstName = parts[0];
        const qName = query(collection(db, 'crm_contatos'), where('nome', '==', firstName), limit(50));
        const sName = await getDocs(qName);
        if (!sName.empty) {
          const match = sName.docs.find(d => {
            const dData = d.data();
            const fullName = `${dData.nome || ''} ${dData.sobrenome || ''}`.trim().toLowerCase();
            return fullName.includes(termName.toLowerCase()) || termName.toLowerCase().includes(fullName);
          });
          if (match) contactMatch = { id: match.id, ...match.data() };
        }
      }

      const profileData = {
        id: contactMatch?.id || c.crmDocId || 'temp_' + Date.now(),
        posicao: c.posicao,
        nome: contactMatch?.nome || c.nome,
        sobrenome: contactMatch?.sobrenome || '',
        email: contactMatch?.email || c.email || '',
        whatsapp: contactMatch?.whatsapp || c.whatsapp || '',
        documento: contactMatch?.documento || contactMatch?.cpf || '',
        status: contactMatch?.status || 'VIP ATIVO',
        valorTotalGasto: c.totalGasto || contactMatch?.valorTotalGasto || 0,
        visitas: c.eventosCount || contactMatch?.visitas || 1,
        ticketMedio: c.ticketMedio || (c.totalGasto / (c.eventosCount || 1)),
        anos: c.anos || contactMatch?.anos || '2022 a 2026',
        voucherConsumoCode: c.voucherConsumoCode || contactMatch?.voucherConsumoCode || '',
        voucherEntradaCode: c.voucherEntradaCode || contactMatch?.voucherEntradaCode || '',
        historico: contactMatch?.historico || [
          {
            date: new Date().toISOString(),
            description: `Ranking Oficial: #${c.posicao || 'Top'} com ${c.eventosCount} visitas registradas e R$ ${Number(c.totalGasto).toFixed(2).replace('.', ',')} consumidos no clube.`,
            canal: 'Consolidado Bar + Balcão'
          }
        ]
      };

      setSelectedContact(profileData);
    } catch (e) {
      console.error('Erro ao abrir perfil do cliente:', e);
    } finally {
      setLoadingContact(false);
    }
  };

  const handleOpenContactProfile = async (ing: any) => {
    setLoadingContact(true);
    try {
      const { collection, query, where, getDocs, limit } = await import('firebase/firestore');
      const termName = (ing.clienteNome || '').trim();
      const termEmail = (ing.clienteEmail || ing.email || '').trim().toLowerCase();
      const termPhone = (ing.clienteWhatsapp || ing.whatsapp || ing.telefone || '').replace(/\D/g, '');
      const termDoc = (ing.clienteDocumento || ing.documento || ing.cpf || '').replace(/\D/g, '');

      let contactMatch: any = null;

      if (termEmail) {
        const qEmail = query(collection(db, 'crm_contatos'), where('email', '==', termEmail), limit(1));
        const sEmail = await getDocs(qEmail);
        if (!sEmail.empty) contactMatch = { id: sEmail.docs[0].id, ...sEmail.docs[0].data() };
      }

      if (!contactMatch && termPhone) {
        const qPhone = query(collection(db, 'crm_contatos'), where('whatsapp', '==', termPhone), limit(1));
        const sPhone = await getDocs(qPhone);
        if (!sPhone.empty) contactMatch = { id: sPhone.docs[0].id, ...sPhone.docs[0].data() };
      }

      if (!contactMatch && termDoc) {
        const qDoc = query(collection(db, 'crm_contatos'), where('documento', '==', termDoc), limit(1));
        const sDoc = await getDocs(qDoc);
        if (!sDoc.empty) contactMatch = { id: sDoc.docs[0].id, ...sDoc.docs[0].data() };
      }

      if (!contactMatch && termName) {
        const parts = termName.split(' ');
        const firstName = parts[0];
        const qName = query(collection(db, 'crm_contatos'), where('nome', '==', firstName), limit(50));
        const sName = await getDocs(qName);
        if (!sName.empty) {
          const match = sName.docs.find(d => {
            const dData = d.data();
            const fullName = `${dData.nome || ''} ${dData.sobrenome || ''}`.trim().toLowerCase();
            return fullName.includes(termName.toLowerCase()) || termName.toLowerCase().includes(fullName);
          });
          if (match) {
            contactMatch = { id: match.id, ...match.data() };
          }
        }
      }

      if (contactMatch) {
        if (!contactMatch.email && ing.clienteEmail) contactMatch.email = ing.clienteEmail;
        if (!contactMatch.whatsapp && ing.clienteWhatsapp) contactMatch.whatsapp = ing.clienteWhatsapp;
        if (!contactMatch.documento && ing.clienteDocumento) contactMatch.documento = ing.clienteDocumento;
      } else {
        contactMatch = {
          id: ing.id || 'temp_' + Date.now(),
          nome: ing.clienteNome || 'Cliente',
          sobrenome: '',
          email: ing.clienteEmail || '',
          whatsapp: ing.clienteWhatsapp || '',
          documento: ing.clienteDocumento || '',
          status: 'ATIVO',
          canais: ['INGRESSOS', 'SITE'],
          tags: ['SITE', 'CLIENTE', 'INGRESSOS'],
          valorTotalGasto: ing.valor || 0,
          createdAt: ing.dataCompra,
          updatedAt: ing.dataCompra,
          historico: [
            {
              date: ing.dataCompra,
              description: `Compra Ingresso Antecipado: ${ing.eventoNome?.replace(/^Antecipado:\s*/i, '')} (${ing.codigo})`,
              canal: 'Ingressos'
            }
          ]
        };
      }

      setSelectedContact(contactMatch);
    } catch (e) {
      console.error('Erro ao buscar contato no CRM:', e);
    } finally {
      setLoadingContact(false);
    }
  };

  const handleBaixarExpirados7Dias = async () => {
    const confirm = window.confirm("Deseja dar baixa automática em todas as entradas antecipadas com mais de 7 dias de validade?");
    if (!confirm) return;

    setProcessingBaixa(true);
    try {
      const res = await fetch('/api/admin/pdv/baixar-antecipados-expirados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const resData = await res.json();
      if (resData.success) {
        alert(resData.message || 'Baixa realizada com sucesso!');
        refreshData();
      } else {
        alert(resData.error || 'Erro ao dar baixa em entradas expiradas.');
      }
    } catch (e: any) {
      alert('Erro de comunicação com o servidor: ' + e.message);
    } finally {
      setProcessingBaixa(false);
    }
  };

  const handleEntradasSort = (field: 'dataCompra' | 'clienteNome' | 'eventoNome' | 'valor' | 'codigo' | 'dataEvento' | 'status') => {
    if (entradasSortField === field) {
      setEntradasSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setEntradasSortField(field);
      setEntradasSortDirection(field === 'dataCompra' ? 'desc' : 'asc');
    }
  };

  React.useEffect(() => {
     if (data?.operacao?.estoqueBaixo) {
        setLocalStock(data.operacao.estoqueBaixo);
     }
  }, [data]);

  const { financeiro, movimento, operacao, eventos } = data || {};

  const filteredAndSortedEntradas = React.useMemo(() => {
    const rawList = movimento?.entradasSite || [];
    let list = [...rawList];

    // Filtro por Período e Critério de Data
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    if (entradasPeriodMode === 'mes') {
      list = list.filter((ing: any) => {
        const rawDate = entradasDateTarget === 'dataCompra' ? ing.dataCompra : ing.dataEvento;
        const ymd = parseDateToYMD(rawDate);
        return ymd ? ymd.startsWith(currentMonthPrefix) : false;
      });
    } else if (entradasPeriodMode === 'custom') {
      list = list.filter((ing: any) => {
        const rawDate = entradasDateTarget === 'dataCompra' ? ing.dataCompra : ing.dataEvento;
        const ymd = parseDateToYMD(rawDate);
        if (!ymd) return false;
        if (entradasDataInicio && ymd < entradasDataInicio) return false;
        if (entradasDataFim && ymd > entradasDataFim) return false;
        return true;
      });
    }
    // 'geral' mantém todos os registros disponíveis

    if (entradasSearch.trim()) {
      const q = entradasSearch.toLowerCase().trim();
      list = list.filter((ing: any) => {
        const cliente = (ing.clienteNome || '').toLowerCase();
        const evento = (ing.eventoNome || '').replace(/^Antecipado:\s*/i, '').toLowerCase();
        const codigo = (ing.codigo || '').toLowerCase();
        const valor = String(ing.valor || '').toLowerCase();
        const dataEv = (ing.dataEvento || '').toLowerCase();
        const dataComp = (ing.dataCompra ? new Date(ing.dataCompra).toLocaleString('pt-BR') : '').toLowerCase();
        const statusStr = (ing.status === 'usado' ? 'usado' : 'aprovado').toLowerCase();

        return cliente.includes(q) ||
               evento.includes(q) ||
               codigo.includes(q) ||
               valor.includes(q) ||
               dataEv.includes(q) ||
               dataComp.includes(q) ||
               statusStr.includes(q);
      });
    }

    list.sort((a: any, b: any) => {
      let valA: any = a[entradasSortField];
      let valB: any = b[entradasSortField];

      if (entradasSortField === 'dataCompra') {
        valA = new Date(a.dataCompra || 0).getTime();
        valB = new Date(b.dataCompra || 0).getTime();
      } else if (entradasSortField === 'valor') {
        valA = Number(a.valor || 0);
        valB = Number(b.valor || 0);
      } else if (entradasSortField === 'eventoNome') {
        valA = (a.eventoNome || '').replace(/^Antecipado:\s*/i, '').toLowerCase();
        valB = (b.eventoNome || '').replace(/^Antecipado:\s*/i, '').toLowerCase();
      } else if (entradasSortField === 'validade') {
        valA = getValidadeDate(a.dataEvento, a.dataCompra);
        valB = getValidadeDate(b.dataEvento, b.dataCompra);
      } else if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB || '').toString().toLowerCase();
      }

      if (valA < valB) return entradasSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return entradasSortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [
    movimento?.entradasSite,
    entradasSearch,
    entradasSortField,
    entradasSortDirection,
    entradasPeriodMode,
    entradasDateTarget,
    entradasDataInicio,
    entradasDataFim
  ]);

  // Resumo dinâmico calculado a partir das entradas filtradas
  const resumoEntradasFiltradas = React.useMemo(() => {
    let totalVendidos = filteredAndSortedEntradas.length;
    let totalAtivos = 0;
    let totalUsados = 0;
    let valorTotal = 0;

    filteredAndSortedEntradas.forEach((ing: any) => {
      const st = String(ing.status || '').toLowerCase();
      if (st === 'usado') {
        totalUsados++;
      } else {
        totalAtivos++;
      }
      valorTotal += Number(ing.valor || 0);
    });

    let labelPeriodo = 'Mês Vigente';
    if (entradasPeriodMode === 'geral') {
      labelPeriodo = 'Todo o Período';
    } else if (entradasPeriodMode === 'custom') {
      if (entradasDataInicio && entradasDataFim) {
        labelPeriodo = `${entradasDataInicio.split('-').reverse().join('/')} até ${entradasDataFim.split('-').reverse().join('/')}`;
      } else if (entradasDataInicio) {
        labelPeriodo = `A partir de ${entradasDataInicio.split('-').reverse().join('/')}`;
      } else if (entradasDataFim) {
        labelPeriodo = `Até ${entradasDataFim.split('-').reverse().join('/')}`;
      } else {
        labelPeriodo = 'Período Selecionado';
      }
    }

    return {
      totalVendidos,
      totalAtivos,
      totalUsados,
      valorTotal,
      labelPeriodo
    };
  }, [filteredAndSortedEntradas, entradasPeriodMode, entradasDataInicio, entradasDataFim]);

  // Reservas de produtos filtradas
  const filteredReservas = React.useMemo(() => {
    const rawList = operacao?.reservasProdutos || [];
    if (!reservasSearch.trim()) return rawList;
    const q = reservasSearch.toLowerCase().trim();
    return rawList.filter((r: any) => {
      const cli = (r.clienteNome || '').toLowerCase();
      const itens = (r.itens || '').toLowerCase();
      const cod = (r.codigo || '').toLowerCase();
      const cat = (r.categoria || '').toLowerCase();
      return cli.includes(q) || itens.includes(q) || cod.includes(q) || cat.includes(q);
    });
  }, [operacao?.reservasProdutos, reservasSearch]);

  // Fechamentos filtrados e paginados
  const { paginatedFechamentos, totalFechamentoPages, totalFechamentosCount } = React.useMemo(() => {
    const rawList = operacao?.fechamentosFull || operacao?.fechamentos || [];
    let list = [...rawList];

    if (fechamentoSearch.trim()) {
      const q = fechamentoSearch.toLowerCase().trim();
      list = list.filter((f: any) => {
        const dtFech = f.dataFechamento ? new Date(f.dataFechamento).toLocaleDateString('pt-BR') : '';
        const dtAbert = f.dataAbertura ? new Date(f.dataAbertura).toLocaleDateString('pt-BR') : '';
        const evt = (typeof f.evento === 'object' ? (f.evento?.title || f.evento?.nome || f.evento?.titulo || '') : (f.evento || '')).toLowerCase();
        const op = (f.operadorResponsavel || f.funcionarioFechamento || f.usuarioNome || '').toLowerCase();
        return dtFech.includes(q) || dtAbert.includes(q) || evt.includes(q) || op.includes(q) || String(f.id || '').includes(q);
      });
    }

    const totalCount = list.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / FECHAMENTOS_PER_PAGE));
    const safePage = Math.min(fechamentoPage, totalPages);
    const startIndex = (safePage - 1) * FECHAMENTOS_PER_PAGE;
    const pageItems = list.slice(startIndex, startIndex + FECHAMENTOS_PER_PAGE);

    return {
      paginatedFechamentos: pageItems,
      totalFechamentoPages: totalPages,
      totalFechamentosCount: totalCount
    };
  }, [operacao?.fechamentosFull, operacao?.fechamentos, fechamentoSearch, fechamentoPage]);

  // Cálculo dinâmico do Top 10 Eventos Mais Lucrativos conforme o período selecionado
  const top10EventosFiltrados = React.useMemo(() => {
    const rawEvents: any[] = eventos?.rawEventsRecords || [];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const curMonthStartStr = new Date(currentYear, currentMonth, 1).toISOString().split('T')[0];
    const curMonthEndStr = new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0];

    // MODO GERAL: Reflete os Top 10 Eventos Consolidados Oficiais + Ações em tempo real
    if (eventosPeriodMode === 'geral') {
      const baseTop10 = (eventos?.top10Mais && eventos.top10Mais.length > 0)
        ? eventos.top10Mais
        : (eventos?.top5Mais && eventos.top5Mais.length > 0)
          ? eventos.top5Mais
          : TOP_10_EVENTOS_OFICIAIS;

      return {
        top10: baseTop10.slice(0, 10),
        top5: baseTop10.slice(0, 5),
        labelPeriodo: 'Todo o Período (Consolidado)'
      };
    }

    let list = rawEvents;
    let labelPeriodo = 'Todo o Período';

    if (eventosPeriodMode === 'mes') {
      list = rawEvents.filter(e => e.data >= curMonthStartStr && e.data <= curMonthEndStr);
      const nomeMes = now.toLocaleString('pt-BR', { month: 'long' });
      labelPeriodo = `Mês Vigente (${nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1)}/${currentYear})`;
    } else if (eventosPeriodMode === 'custom') {
      if (eventosDataInicio && eventosDataFim) {
        list = rawEvents.filter(e => e.data >= eventosDataInicio && e.data <= eventosDataFim);
        labelPeriodo = `${eventosDataInicio.split('-').reverse().join('/')} até ${eventosDataFim.split('-').reverse().join('/')}`;
      } else if (eventosDataInicio) {
        list = rawEvents.filter(e => e.data >= eventosDataInicio);
        labelPeriodo = `A partir de ${eventosDataInicio.split('-').reverse().join('/')}`;
      } else if (eventosDataFim) {
        list = rawEvents.filter(e => e.data <= eventosDataFim);
        labelPeriodo = `Até ${eventosDataFim.split('-').reverse().join('/')}`;
      } else {
        labelPeriodo = 'Período Selecionado';
      }
    }

    const agregados: Record<string, { name: string; total: number; clientes: number; edicoes: Set<string> }> = {};
    list.forEach(item => {
      let name = (item.eventoNome || 'Sem Evento').trim();
      const nLower = name.toLowerCase();
      if (!name || nLower === 'evento' || nLower === 'sem evento' || nLower.startsWith('default-')) return;
      
      // Padronização rigorosamente SEPARADA para Fisting Night e Full Fisters
      if (nLower.includes('full fister') || nLower.includes('full fisters')) name = 'Full Fisters';
      else if (nLower.includes('fisting') || nLower.includes('fist night')) name = 'Fisting Night';
      else if (nLower.includes('piss party')) name = 'Piss Party';
      else if (nLower.includes('stank gear')) name = 'Stank Gear';
      else if (nLower.includes('hot men')) name = 'Hot Men';
      else if (nLower.includes('hard play')) name = 'Hard Play';
      else if (nLower.includes('all leather')) name = 'All Leather';
      else if (nLower.includes('the hunters')) name = 'The Hunters';
      else if (nLower.includes('pig rush')) name = 'Pig Rush';
      else if (nLower.includes('matinê') || nLower.includes('ursos') || nLower.includes('day party')) name = 'Matinê Ursos & Amigos (Day Party)';

      if (!agregados[name]) {
        agregados[name] = { name, total: 0, clientes: 0, edicoes: new Set() };
      }
      agregados[name].total += Number(item.total || 0);
      agregados[name].clientes += Number(item.clientes || 0);
      if (item.data) agregados[name].edicoes.add(item.data);
    });

    let sorted = Object.values(agregados)
      .filter(e => {
        const n = (e.name || '').toLowerCase().trim();
        return n && n !== 'evento' && n !== 'sem evento' && !n.startsWith('default-');
      })
      .map(e => {
        const edicoesCount = e.edicoes.size > 0 ? e.edicoes.size : 1;
        const medCli = Math.max(1, Math.round(e.clientes / edicoesCount));
        return {
          name: e.name,
          total: e.total,
          mediaTotal: e.total / edicoesCount,
          clientes: e.clientes,
          mediaClientes: medCli,
          edicoes: edicoesCount
        };
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    return {
      top10: sorted,
      top5: sorted.slice(0, 5),
      labelPeriodo
    };
  }, [eventos?.rawEventsRecords, eventos?.top10Mais, eventos?.top5Mais, eventosPeriodMode, eventosDataInicio, eventosDataFim]);

  const top5EventosFiltrados = top10EventosFiltrados;

  // Cálculo dinâmico do Top 10 Clientes com Maior Faturamento conforme o período selecionado
  const top10ClientesFiltrados = React.useMemo(() => {
    const rawClients: any[] = eventos?.rawClientsRecords || [];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const curMonthStartStr = new Date(currentYear, currentMonth, 1).toISOString().split('T')[0];
    const curMonthEndStr = new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0];

    // MODO GERAL: Reflete os Top 10 Clientes com Maior Faturamento (Consolidado Histórico + Ações Recentes)
    if (clientesPeriodMode === 'geral') {
      const baseTop10 = (eventos?.top10Clientes && eventos.top10Clientes.length > 0)
        ? eventos.top10Clientes
        : (eventos?.top5Clientes && eventos.top5Clientes.length > 0)
          ? eventos.top5Clientes
          : TOP_10_CLIENTES_OFICIAIS;

      const filtered = baseTop10.filter((c: any) => !isAndersonProprietario(c.nome, c.email, c.whatsapp));
      return {
        top10: filtered.slice(0, 10).map((c: any, i: number) => ({ ...c, posicao: i + 1 })),
        top5: filtered.slice(0, 5),
        labelPeriodo: 'Consolidado Histórico + Atual (2022-2026)'
      };
    }

    let list = rawClients;
    let labelPeriodo = 'Todo o Período';

    if (clientesPeriodMode === 'mes') {
      list = rawClients.filter(c => c.data >= curMonthStartStr && c.data <= curMonthEndStr);
      const nomeMes = now.toLocaleString('pt-BR', { month: 'long' });
      labelPeriodo = `Mês Vigente (${nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1)}/${currentYear})`;
    } else if (clientesPeriodMode === 'custom') {
      if (clientesDataInicio && clientesDataFim) {
        list = rawClients.filter(c => c.data >= clientesDataInicio && c.data <= clientesDataFim);
        labelPeriodo = `${clientesDataInicio.split('-').reverse().join('/')} até ${clientesDataFim.split('-').reverse().join('/')}`;
      } else if (clientesDataInicio) {
        list = rawClients.filter(c => c.data >= clientesDataInicio);
        labelPeriodo = `A partir de ${clientesDataInicio.split('-').reverse().join('/')}`;
      } else if (clientesDataFim) {
        list = rawClients.filter(c => c.data <= clientesDataFim);
        labelPeriodo = `Até ${clientesDataFim.split('-').reverse().join('/')}`;
      } else {
        labelPeriodo = 'Período Selecionado';
      }
    }

    const agregados: Record<string, { nome: string; whatsapp: string; email: string; totalGasto: number; eventos: Set<string>; visitas: number }> = {};
    list.forEach(c => {
      const cNome = (c.clienteNome || '').trim();
      const cPhone = (c.whatsapp || '').replace(/\D/g, '');
      const cEmail = (c.email || '').toLowerCase().trim();
      const cKey = cPhone || cEmail || cNome;

      if (isAndersonProprietario(cNome, cEmail, cPhone)) return;
      if (!cKey || cKey.toLowerCase() === 'cliente avulso' || cKey.toLowerCase() === 'avulso') return;

      if (!agregados[cKey]) {
        agregados[cKey] = {
          nome: cNome || 'Cliente',
          whatsapp: cPhone,
          email: cEmail,
          totalGasto: 0,
          eventos: new Set(),
          visitas: 0
        };
      }
      agregados[cKey].totalGasto += Number(c.valor || 0);
      agregados[cKey].visitas += 1;
      if (c.eventoNome) agregados[cKey].eventos.add(c.eventoNome);
    });

    const sorted = Object.values(agregados)
      .map(c => {
        const freq = c.eventos.size > 0 ? c.eventos.size : (c.visitas > 0 ? c.visitas : 1);
        return {
          nome: c.nome,
          whatsapp: c.whatsapp,
          email: c.email,
          totalGasto: c.totalGasto,
          eventosCount: freq,
          ticketMedio: c.totalGasto / freq
        };
      })
      .sort((a, b) => b.totalGasto - a.totalGasto)
      .slice(0, 10)
      .map((c, i) => ({ ...c, posicao: i + 1 }));

    return {
      top10: sorted,
      top5: sorted.slice(0, 5),
      labelPeriodo
    };
  }, [eventos?.rawClientsRecords, eventos?.top10Clientes, eventos?.top5Clientes, clientesPeriodMode, clientesDataInicio, clientesDataFim]);

  const top5ClientesFiltrados = top10ClientesFiltrados;

  const handleUpdateStock = async (idx: number) => {
     const p = localStock[idx];
     if (p.novoEstoque === p.estoqueAtual) return;
     setUpdatingStock(true);
     try {
        await updateDoc(doc(db, 'pdv_produtos', p.id), { estoqueAtual: Number(p.novoEstoque) });
        await refreshData();
     } catch(e) {
        alert("Erro ao atualizar estoque.");
     }
     setUpdatingStock(false);
  };

  const getMetaIndicator = (real: number, target: number) => {
    if (target === undefined || target === 0) return null;
    const superou = real >= target;
    return superou ? (
      <CaretUp className={`inline-block align-middle ml-1 ${isLight ? "text-emerald-800" : "text-green-500"}`} size={14} weight="bold" />
    ) : (
      <CaretDown className={`inline-block align-middle ml-1 ${isLight ? "text-rose-800" : "text-red-500"}`} size={14} weight="bold" />
    );
  };

  const diasSemanaNomes = [
    { key: 'quarta', diaNum: 3, label: 'Quarta' },
    { key: 'quinta', diaNum: 4, label: 'Quinta' },
    { key: 'sexta', diaNum: 5, label: 'Sexta' },
    { key: 'sabado', diaNum: 6, label: 'Sábado' },
    { key: 'domingo', diaNum: 0, label: 'Domingo' }
  ];

  // Cálculo de dados para a Matriz de Tipos de Cliente e Tipos de Entrada
  // Permite alternar entre "Todo o Período", "Mês Vigente", "Relatórios Oficiais (2026)" e "Período Personalizado"
  const movFiltradoDados = React.useMemo(() => {
    // 1. MODO RELATÓRIOS OFICIAIS DO DATACAIXA (BASE CONSOLIDADA DE 2026)
    if (movPeriodMode === 'relatorios') {
      const relatorios2026: Record<string, any> = {
        quarta: { 
          novos: 61, membros: 241, balcao: 216, promo: 84, vip: 2, site: 0, total: 302, noites: 43,
          mediaNovos: 1, mediaMembros: 6, mediaBalcao: 5, mediaPromo: 2, mediaVip: 0, mediaSite: 0, mediaTotal: 7
        },
        quinta: { 
          novos: 124, membros: 467, balcao: 442, promo: 1, vip: 30, site: 118, total: 591, noites: 43,
          mediaNovos: 3, mediaMembros: 11, mediaBalcao: 10, mediaPromo: 0, mediaVip: 1, mediaSite: 3, mediaTotal: 14
        },
        sexta: { 
          novos: 163, membros: 517, balcao: 508, promo: 26, vip: 27, site: 119, total: 680, noites: 43,
          mediaNovos: 4, mediaMembros: 12, mediaBalcao: 12, mediaPromo: 1, mediaVip: 1, mediaSite: 3, mediaTotal: 16
        },
        sabado: { 
          novos: 350, membros: 1170, balcao: 968, promo: 27, vip: 64, site: 461, total: 1520, noites: 43,
          mediaNovos: 8, mediaMembros: 27, mediaBalcao: 23, mediaPromo: 1, mediaVip: 2, mediaSite: 11, mediaTotal: 35
        },
        domingo: { 
          novos: 53, membros: 186, balcao: 167, promo: 13, vip: 10, site: 49, total: 239, noites: 20,
          mediaNovos: 3, mediaMembros: 9, mediaBalcao: 8, mediaPromo: 1, mediaVip: 1, mediaSite: 3, mediaTotal: 12
        },
        hoje: movimento?.matrizSemana?.hoje
      };
      return {
        matriz: relatorios2026,
        labelPeriodo: 'Relatórios Oficiais DataCaixa (2026 - Classificados)',
        totalGeralNovos: 751,
        totalGeralMembros: 2581,
        totalGeralEntradas: 3332,
        recordsCount: 3332
      };
    }

    const records: any[] = movimento?.movRecords || [];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const curMonthStartStr = new Date(currentYear, currentMonth, 1).toISOString().split('T')[0];
    const curMonthEndStr = new Date(currentYear, currentMonth + 1, 0).toISOString().split('T')[0];

    let filteredRecords = records;
    let labelPeriodo = 'Todo o Período (PDV)';

    if (movPeriodMode === 'mes') {
      filteredRecords = records.filter(r => r.data >= curMonthStartStr && r.data <= curMonthEndStr);
      const nomeMes = now.toLocaleString('pt-BR', { month: 'long' });
      labelPeriodo = `Mês Vigente (${nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1)}/${currentYear})`;
    } else if (movPeriodMode === 'custom') {
      if (movDataInicio && movDataFim) {
        filteredRecords = records.filter(r => r.data >= movDataInicio && r.data <= movDataFim);
        const [yI, mI, dI] = movDataInicio.split('-');
        const [yF, mF, dF] = movDataFim.split('-');
        labelPeriodo = `Período: ${dI}/${mI}/${yI} até ${dF}/${mF}/${yF}`;
      } else if (movDataInicio) {
        filteredRecords = records.filter(r => r.data >= movDataInicio);
        const [yI, mI, dI] = movDataInicio.split('-');
        labelPeriodo = `A partir de ${dI}/${mI}/${yI}`;
      } else if (movDataFim) {
        filteredRecords = records.filter(r => r.data <= movDataFim);
        const [yF, mF, dF] = movDataFim.split('-');
        labelPeriodo = `Até ${dF}/${mF}/${yF}`;
      }
    }

    // Agrupamento por dia da semana (0=Dom, 3=Qua, 4=Qui, 5=Sex, 6=Sáb)
    const dowStats: Record<number, any> = {
      3: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0, diasDistintos: new Set() },
      4: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0, diasDistintos: new Set() },
      5: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0, diasDistintos: new Set() },
      6: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0, diasDistintos: new Set() },
      0: { novos: 0, membros: 0, balcao: 0, promo: 0, vip: 0, site: 0, total: 0, diasDistintos: new Set() }
    };

    let totalGeralNovos = 0;
    let totalGeralMembros = 0;
    let totalGeralEntradas = 0;

    filteredRecords.forEach(r => {
      const d = dowStats[r.dow];
      if (d) {
        d.total++;
        totalGeralEntradas++;
        if (r.data) d.diasDistintos.add(r.data);
        if (r.isNewClient) {
          d.novos++;
          totalGeralNovos++;
        } else {
          d.membros++;
          totalGeralMembros++;
        }

        if (r.tipo === 'balcao') d.balcao++;
        else if (r.tipo === 'promo') d.promo++;
        else if (r.tipo === 'vip') d.vip++;
        else if (r.tipo === 'site') d.site++;
      }
    });

    // Calcular as médias por noite com base nos dias operados reais do período
    [3, 4, 5, 6, 0].forEach(dow => {
      const d = dowStats[dow];
      const noites = Math.max(1, d.diasDistintos.size);
      d.noites = noites;
      d.mediaBalcao = Math.round(d.balcao / noites);
      d.mediaPromo = Math.round(d.promo / noites);
      d.mediaVip = Math.round(d.vip / noites);
      d.mediaSite = Math.round(d.site / noites);
      d.mediaNovos = Math.round(d.novos / noites);
      d.mediaMembros = Math.round(d.membros / noites);
      d.mediaTotal = Math.round(d.total / noites);
    });

    const matrizResult: Record<string, any> = {
      quarta: dowStats[3],
      quinta: dowStats[4],
      sexta: dowStats[5],
      sabado: dowStats[6],
      domingo: dowStats[0],
      hoje: movimento?.matrizSemana?.hoje
    };

    return {
      matriz: matrizResult,
      labelPeriodo,
      totalGeralNovos,
      totalGeralMembros,
      totalGeralEntradas,
      recordsCount: filteredRecords.length
    };
  }, [movimento?.movRecords, movimento?.matrizSemana?.hoje, movPeriodMode, movDataInicio, movDataFim]);

  if (!data) {
     return <div className={`p-10 font-barlow text-center ${isLight ? "text-slate-800" : "text-white"}`}>Calculando métricas e histórico em tempo real...</div>;
  }


  const sectionClass = isLight 
    ? "bg-white p-6 rounded-xl border border-[#d10a0a]/50 shadow-sm flex flex-col gap-6"
    : "bg-black p-6 rounded border border-white/5 shadow-md flex flex-col gap-6";

  const cardContainerClass = isLight
    ? "bg-slate-50 p-6 rounded-xl border border-[#d10a0a]/50 flex flex-col gap-4 shadow-sm"
    : "bg-white/5 p-6 rounded border border-white/10 flex flex-col gap-4";

  const boxCardClass = isLight
    ? "bg-white border border-[#d10a0a]/50 rounded-xl p-4 flex flex-col shadow-sm"
    : "bg-white/5 border border-white/10 rounded p-4 flex flex-col";

  const smallCardClass = isLight
    ? "bg-white border border-[#d10a0a]/50 rounded-xl p-4 flex flex-col items-center text-center gap-2 shadow-sm"
    : "bg-white/5 border border-white/10 rounded p-4 flex flex-col items-center text-center gap-2";

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 p-2 animate-in slide-in-from-bottom-4">
      
      {/* 1. SEÇÃO FINANCEIRO */}
      <section className={sectionClass}>
         <h2 className="font-oswald md:font-alfa font-bold text-2xl text-[#d10a0a] uppercase tracking-wider">Financeiro</h2>
         
         {/* META DO DIA / FATURAMENTO DO MÊS */}
         <div className={cardContainerClass}>
            <div className="flex justify-between items-end">
               <div>
                  <h3 className="font-barlow font-bold text-xl uppercase tracking-widest text-[#d10a0a] flex items-center gap-2 mb-1">
                     <Target size={24} /> {caixaAberto ? `Meta do Dia: ${financeiro.diaSemanaNome || 'Hoje'}` : `Faturamento do Mês (${financeiro.nomeMesVigente || 'Mês Atual'})`}
                  </h3>
                  <p className={`font-barlow text-sm ${isLight ? "text-slate-600 font-medium" : "text-gray-400"}`}>
                     {caixaAberto 
                       ? (financeiro.faturamentoTurno < financeiro.metaFinanceira 
                         ? `Faltam R$ ${(financeiro.metaFinanceira - financeiro.faturamentoTurno).toFixed(2).replace('.', ',')} para atingir a meta de hoje.` 
                         : `Meta do dia atingida com ${((financeiro.faturamentoTurno / financeiro.metaFinanceira) * 100).toFixed(0)}%! Parabéns!`)
                       : (financeiro.restanteMetaMes > 0 
                         ? `Faltam R$ ${financeiro.restanteMetaMes.toFixed(2).replace('.', ',')} para atingir a meta do mês.`
                         : `Meta do mês atingida! Parabéns!`)}
                  </p>
               </div>
               <div className="text-right">
                  <h2 className={`font-oswald md:font-alfa font-bold text-3xl ${isLight ? "text-slate-900" : "text-white"}`}>
                     R$ {financeiro.faturamentoTurno.toFixed(2).replace('.', ',')}
                  </h2>
                  <p className={`font-barlow font-bold tracking-widest text-xs uppercase mt-1 ${isLight ? "text-slate-600" : "text-gray-500"}`}>
                     Meta: R$ {(caixaAberto ? financeiro.metaFinanceira : financeiro.metaMensal).toFixed(2).replace('.', ',')}
                  </p>
               </div>
            </div>

            {/* BARRA DE PROGRESSO DO FINANCEIRO (CAIXA ABERTO OU FECHADO) */}
            {caixaAberto ? (
               <>
                  <div className={`w-full h-4 rounded-full overflow-hidden mt-2 flex border ${isLight ? "bg-slate-100 border-slate-200" : "bg-white/5 border-white/10"}`}>

                     <div className="h-full transition-all duration-1000 bg-gradient-to-r from-[#d10a0a] to-[#ff6a2a]" style={{ width: `${financeiro.progressoFechadas}%` }}></div>
                     <div className="h-full transition-all duration-1000 bg-[#b33000]" title={`Antecipado: R$ ${(financeiro.receitaAntecipada || 0).toFixed(2).replace('.', ',')}`} style={{ width: `${financeiro.progressoAntecipado ?? 0}%` }}></div>
                     <div className="h-full transition-all duration-1000 bg-white/15 animate-pulse" style={{ width: `${financeiro.progressoAbertas}%` }}></div>
                  </div>
                  <div className={`flex justify-between font-barlow text-xs font-bold mt-1 ${isLight ? "text-slate-700" : "text-gray-500"}`}>
                     <div className="flex gap-4">
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#d10a0a]"></div> Confirmado</span>
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#b33000]"></div> Antecipado (R$ {(financeiro.receitaAntecipada || 0).toFixed(2).replace('.', ',')})</span>
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-white/20 animate-pulse"></div> Pendente</span>
                     </div>
                     <span>{financeiro.progressoMeta.toFixed(1)}%</span>
                  </div>
               </>
            ) : (
               <>
                  <div className={`w-full h-4 rounded-full overflow-hidden mt-2 flex border ${isLight ? "bg-slate-100 border-slate-200" : "bg-white/5 border-white/10"}`}>

                     <div className="h-full transition-all duration-1000 bg-gradient-to-r from-[#d10a0a] to-[#ff6a2a]" style={{ width: `${Math.min(100, financeiro.progressoMetaMes)}%` }}></div>
                  </div>
                  <div className="flex justify-between font-barlow text-xs text-gray-400 font-bold mt-1">
                     <div className="flex gap-4 items-center">
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#d10a0a]"></div> Faturado no Mês: R$ {financeiro.faturamentoTurno.toFixed(2).replace('.', ',')}</span>
                        <span className="text-gray-500">|</span>
                        <span className="text-gray-400">Meta: R$ {financeiro.metaMensal.toFixed(2).replace('.', ',')}</span>
                     </div>
                     <span className="text-[#d10a0a] font-black">{financeiro.progressoMetaMes.toFixed(1)}%</span>
                  </div>
               </>
            )}
         </div>

         {/* TICKETS MÉDIOS (BASEADOS NA MÉDIA HISTÓRICA DO MÊS VIGENTE) */}
         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={smallCardClass}>
               <Ticket size={32} className="text-[#d10a0a]" weight="duotone" />
               <p className={`font-barlow font-bold text-xs uppercase tracking-widest ${isLight ? "text-slate-700" : "text-gray-400"}`}>
                  Ticket Médio Entrada {financeiro.nomeMesVigente && <span className="text-[10px] text-gray-500 font-normal lowercase">({financeiro.nomeMesVigente})</span>}
               </p>
               <h3 className={`font-oswald text-2xl ${isLight ? "text-slate-900" : "text-white"}`}>R$ {financeiro.ticketMedioEntrada.toFixed(2).replace('.', ',')}</h3>
            </div>
            <div className={smallCardClass}>
               <BeerBottle size={32} className="text-[#d10a0a]" weight="duotone" />
               <p className={`font-barlow font-bold text-xs uppercase tracking-widest ${isLight ? "text-slate-700" : "text-gray-400"}`}>
                  Ticket Médio Consumo {financeiro.nomeMesVigente && <span className="text-[10px] text-gray-500 font-normal lowercase">({financeiro.nomeMesVigente})</span>}
               </p>
               <h3 className={`font-oswald text-2xl ${isLight ? "text-slate-900" : "text-white"}`}>R$ {financeiro.ticketMedioConsumo.toFixed(2).replace('.', ',')}</h3>
            </div>
            <div className={smallCardClass}>
               <Money size={32} className="text-[#d10a0a]" weight="duotone" />
               <p className="font-barlow font-bold text-xs uppercase tracking-widest text-[#d10a0a]">
                  Ticket Médio Geral {financeiro.nomeMesVigente && <span className="text-[10px] text-[#ff6a2a] font-normal lowercase">({financeiro.nomeMesVigente})</span>}
               </p>
               <h3 className="font-oswald text-2xl text-[#d10a0a]">R$ {financeiro.ticketMedioGeral.toFixed(2).replace('.', ',')}</h3>
            </div>
         </div>
      </section>

      {/* 2. SEÇÃO MOVIMENTO */}
      <section className={sectionClass}>
         <h2 className="font-oswald md:font-alfa font-bold text-2xl text-[#d10a0a] uppercase tracking-wider">Movimento</h2>
         
         {/* META DE CLIENTES (HOJE OU MÊS VIGENTE) */}
         <div className={cardContainerClass}>
            <div className="flex justify-between items-end">
               <div>
                  <h3 className="font-barlow font-bold text-xl uppercase tracking-widest text-[#d10a0a] flex items-center gap-2 mb-1">
                     <Users size={24} /> {caixaAberto ? `Meta de Clientes: ${financeiro.diaSemanaNome || 'Hoje'}` : 'Meta de Clientes no Mês'}
                  </h3>
                  <p className="font-barlow text-sm text-gray-400">
                     {caixaAberto
                       ? (movimento.currentTotalClientes < movimento.metaClientes 
                         ? `Faltam ${Math.round(movimento.metaClientes - movimento.currentTotalClientes)} clientes para a meta de hoje.` 
                         : `Meta de clientes de hoje atingida!`)
                       : (movimento.clientesMesAtual < 500 
                         ? `Faltam ${500 - movimento.clientesMesAtual} clientes para atingir a meta mensal de 500 clientes.` 
                         : `Meta mensal de 500 clientes atingida com sucesso!`)}
                  </p>
               </div>
               <div className="text-right">
                  <h2 className={`font-oswald font-bold text-3xl ${isLight ? "text-slate-900" : "text-white"}`}>
                     {caixaAberto ? movimento.currentTotalClientes : movimento.clientesMesAtual} 
                     <span className="text-sm text-gray-500"> / {caixaAberto ? Math.round(movimento.metaClientes) : 500}</span>
                  </h2>
               </div>
            </div>

            {caixaAberto ? (
               <>
                  <div className={`w-full h-4 rounded-full overflow-hidden mt-2 flex border ${isLight ? "bg-slate-100 border-slate-200" : "bg-white/5 border-white/10"}`}>

                     <div className="h-full transition-all duration-1000 bg-gradient-to-r from-[#d10a0a] to-[#ff6a2a]" style={{ width: `${movimento.progressoClientesFechados}%` }}></div>
                     <div className="h-full transition-all duration-1000 bg-white/15 animate-pulse" style={{ width: `${movimento.progressoClientesAbertos}%` }}></div>
                  </div>
                  <div className="flex justify-between font-barlow text-xs text-gray-500 font-bold mt-1">
                     <div className="flex gap-4">
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#d10a0a]"></div> Confirmado</span>
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-white/20 animate-pulse"></div> Pendente</span>
                     </div>
                     <span>{movimento.progressoClientesFechados.toFixed(1)}%</span>
                  </div>
               </>
            ) : (
               <>
                  <div className={`w-full h-4 rounded-full overflow-hidden mt-2 flex border ${isLight ? "bg-slate-100 border-slate-200" : "bg-white/5 border-white/10"}`}>

                     <div className="h-full transition-all duration-1000 bg-gradient-to-r from-[#d10a0a] to-[#ff6a2a]" style={{ width: `${Math.min(100, movimento.progressoClientesMes)}%` }}></div>
                  </div>
                  <div className="flex justify-between font-barlow text-xs text-gray-400 font-bold mt-1">
                     <div className="flex gap-4">
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#d10a0a]"></div> Novos: {movimento.novosMesAtual} / 100</span>
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-white/50"></div> Membros: {movimento.membrosMesAtual} / 400</span>
                     </div>
                     <span className="text-[#d10a0a] font-bold">{movimento.progressoClientesMes.toFixed(1)}% da Meta</span>
                  </div>
               </>
            )}
         </div>

         {/* SELETOR DE PERÍODO & CALENDÁRIO PARA TIPOS DE CLIENTE E TIPOS DE ENTRADA */}
         <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${isLight ? "bg-slate-50 border-[#d10a0a]/50 shadow-sm" : "bg-white/5 border-white/10"}`}>
            <div className="flex items-center gap-2">
               <Calendar className="text-[#d10a0a]" size={20} weight="duotone" />
               <span className={`font-barlow font-bold text-xs uppercase tracking-wider ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                  Período da Análise:
               </span>
               <span className={`font-barlow text-xs font-semibold px-2 py-0.5 rounded uppercase shadow-sm ${isLight ? "bg-slate-700 text-white" : "text-[#d10a0a] bg-[#d10a0a]/10 border border-[#d10a0a]/20"}`}>
                  {movFiltradoDados.labelPeriodo}
               </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
               {/* BOTÃO TODO O PERÍODO */}
               <button
                  type="button"
                  onClick={() => { setMovPeriodMode('geral'); setShowDatePicker(false); }}
                  className={`px-3 py-1 rounded text-xs font-barlow font-bold uppercase tracking-wider transition-colors ${
                     movPeriodMode === 'geral'
                        ? 'bg-[#d10a0a] text-white shadow'
                        : isLight
                           ? 'bg-white text-slate-700 hover:bg-black hover:text-white border border-slate-300'
                           : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                  }`}
               >
                  Todo o Período
               </button>

               {/* BOTÃO MÊS VIGENTE */}
               <button
                  type="button"
                  onClick={() => { setMovPeriodMode('mes'); setShowDatePicker(false); }}
                  className={`px-3 py-1 rounded text-xs font-barlow font-bold uppercase tracking-wider transition-colors ${
                     movPeriodMode === 'mes'
                        ? 'bg-[#d10a0a] text-white shadow'
                        : isLight
                           ? 'bg-white text-slate-700 hover:bg-black hover:text-white border border-slate-300'
                           : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                  }`}
               >
                  Mês Vigente
               </button>

               {/* BOTÃO RELATÓRIOS OFICIAIS */}
               <button
                  type="button"
                  onClick={() => { setMovPeriodMode('relatorios'); setShowDatePicker(false); }}
                  className={`px-3 py-1 rounded text-xs font-barlow font-bold uppercase tracking-wider transition-colors ${
                     movPeriodMode === 'relatorios'
                        ? 'bg-[#d10a0a] text-white shadow'
                        : isLight
                           ? 'bg-white text-slate-700 hover:bg-black hover:text-white border border-slate-300'
                           : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                  }`}
                  title="Base Histórica Oficial dos Relatórios (DataCaixa 2026)"
               >
                  Relatórios (2026)
               </button>

               {/* BOTÃO CALENDÁRIO (SELECIONAR PERÍODO) */}
               <button
                  type="button"
                  onClick={() => setShowDatePicker(prev => !prev)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-barlow font-bold uppercase tracking-wider transition-colors ${
                     movPeriodMode === 'custom' || showDatePicker
                        ? 'bg-[#d10a0a] text-white shadow'
                        : isLight
                           ? 'bg-white text-slate-700 hover:bg-black hover:text-white border border-slate-300'
                           : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                  }`}
                  title="Selecionar período por calendário"
               >
                  <CalendarBlank size={16} weight="bold" />
                  <span>Selecionar Período</span>
               </button>

               <span className={`text-xs ${isLight ? "text-slate-400" : "text-gray-600"}`}>|</span>

               {/* TOGGLE: MÉDIA POR NOITE vs SOMA DO PERÍODO */}
               <div className={`flex items-center rounded p-0.5 border ${isLight ? "bg-slate-200/60 border-slate-300" : "bg-black/60 border-white/10"}`}>
                  <button
                     type="button"
                     onClick={() => setMovViewMode('media')}
                     className={`px-2.5 py-0.5 rounded text-[11px] font-barlow font-bold uppercase tracking-wider transition-colors ${
                        movViewMode === 'media'
                           ? 'bg-[#d10a0a] text-white shadow-sm'
                           : isLight ? 'text-slate-700 hover:text-black' : 'text-gray-400 hover:text-white'
                     }`}
                     title="Exibir média de clientes por noite/evento"
                  >
                     Média / Noite
                  </button>
                  <button
                     type="button"
                     onClick={() => setMovViewMode('soma')}
                     className={`px-2.5 py-0.5 rounded text-[11px] font-barlow font-bold uppercase tracking-wider transition-colors ${
                        movViewMode === 'soma'
                           ? 'bg-[#d10a0a] text-white shadow-sm'
                           : isLight ? 'text-slate-700 hover:text-black' : 'text-gray-400 hover:text-white'
                     }`}
                     title="Exibir soma acumulada no período selecionado"
                  >
                     Soma Período
                  </button>
               </div>
            </div>

            {/* PAINEL DE DATAS PERSONALIZADAS (EXPANSÍVEL) */}
            {showDatePicker && (
               <div className={`w-full pt-3 mt-1 border-t flex flex-wrap items-center gap-3 animate-in fade-in slide-in-from-top-1 ${isLight ? "border-slate-200" : "border-white/10"}`}>
                  <div className="flex items-center gap-2">
                     <label className={`text-xs font-barlow ${isLight ? "text-slate-700 font-semibold" : "text-gray-400"}`}>De:</label>
                     <input
                        type="date"
                        value={movDataInicio}
                        onChange={e => setMovDataInicio(e.target.value)}
                        className={`rounded px-2.5 py-1 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black/60 border-white/20 text-white"}`}
                     />
                  </div>
                  <div className="flex items-center gap-2">
                     <label className={`text-xs font-barlow ${isLight ? "text-slate-700 font-semibold" : "text-gray-400"}`}>Até:</label>
                     <input
                        type="date"
                        value={movDataFim}
                        onChange={e => setMovDataFim(e.target.value)}
                        className={`rounded px-2.5 py-1 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black/60 border-white/20 text-white"}`}
                     />
                  </div>
                  <button
                     type="button"
                     onClick={() => {
                        if (movDataInicio || movDataFim) {
                           setMovPeriodMode('custom');
                           setShowDatePicker(false);
                        }
                     }}
                     className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-barlow font-bold text-xs uppercase px-3 py-1 rounded transition-colors cursor-pointer"
                  >
                     Aplicar Filtro
                  </button>
                  <button
                     type="button"
                     onClick={() => {
                        setMovDataInicio('');
                        setMovDataFim('');
                        setMovPeriodMode('geral');
                        setShowDatePicker(false);
                     }}
                     className={`text-xs underline ml-auto ${isLight ? "text-slate-600 hover:text-black font-medium" : "text-gray-400 hover:text-white"}`}
                  >
                     Limpar datas
                  </button>
               </div>
            )}
         </div>

         {/* TABELAS: TIPOS DE CLIENTES & TIPOS DE ENTRADAS (QUARTA A DOMINGO + HOJE) */}
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* TABELA: TIPOS DE CLIENTES */}
            <div className={`${boxCardClass} justify-between`}>
               <div>
                  <div className={`flex justify-between items-center mb-4 border-b pb-2 ${isLight ? "border-slate-200" : "border-white/5"}`}>
                     <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest flex items-center gap-2 ${isLight ? "text-slate-900" : "text-gray-300"}`}>
                        <Users size={18} className="text-[#d10a0a]" /> Tipos de Cliente ({movViewMode === 'media' ? 'Média por Noite' : 'Soma'} - {movPeriodMode === 'mes' ? 'Mês Vigente' : (movPeriodMode === 'custom' ? 'Período' : (movPeriodMode === 'relatorios' ? 'Relatórios 2026' : 'Todo o Período'))})
                     </h4>
                     <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase shadow-sm ${isLight ? "bg-slate-700 text-white" : "bg-[#d10a0a]/10 text-[#d10a0a] border border-[#d10a0a]/20"}`}>
                        {movViewMode === 'media' ? 'Média por Noite' : (movPeriodMode === 'mes' ? 'Meta: 500/mês' : 'Soma Período')}
                     </span>
                  </div>
                  <div className="overflow-x-auto">
                     <table className="w-full text-left border-collapse text-sm font-barlow">
                        <thead>
                           <tr className={`border-b text-xs uppercase ${isLight ? "border-slate-200 text-slate-700 bg-slate-50" : "border-white/10 text-gray-500"}`}>
                              <th className="py-2">Perfil</th>
                              {diasSemanaNomes.map(d => (
                                 <th key={d.key} className="py-2 text-center">{d.label}</th>
                              ))}
                              {caixaAberto && (
                                 <th className="py-2 text-center text-[#d10a0a] font-bold bg-[#d10a0a]/10 rounded">Hoje</th>
                              )}
                           </tr>
                        </thead>
                        <tbody>
                           {/* LINHA NOVOS */}
                           <tr className={`border-b ${isLight ? "border-slate-100 text-slate-900" : "border-white/5 text-white"}`}>
                              <td className="py-2 flex items-center gap-2 whitespace-nowrap">
                                 <UserPlus className="text-[#d10a0a]" size={16} /> Novos
                              </td>
                              {diasSemanaNomes.map(d => {
                                 const dadosDia = movFiltradoDados.matriz?.[d.key] || {};
                                 const metaDiaria = movimento.metasProporcionais?.[d.diaNum]?.novos || 0;
                                 const noites = dadosDia.noites || 1;
                                 const isMedia = movViewMode === 'media';
                                  const rawVal = isMedia
                                     ? (dadosDia.mediaNovos !== undefined ? dadosDia.mediaNovos : (noites > 0 ? (dadosDia.novos / noites) : dadosDia.novos || 0))
                                     : (dadosDia.novos || 0);
                                  const val = Math.round(Number(rawVal) || 0);
                                 const target = isMedia ? metaDiaria : (metaDiaria * noites);
                                 return (
                                    <td key={d.key} className="py-2 text-center font-oswald text-base">
                                       <div className="flex flex-col items-center">
                                          <div className="flex items-center justify-center font-bold text-[#d10a0a]">
                                             <span>{Math.round(Number(val) || 0)}</span>
                                             {getMetaIndicator(val, target)}
                                          </div>
                                          <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>
                                             Meta: {Math.round(Number(target) || 0)}{isMedia ? '/noite' : ''}
                                          </span>
                                       </div>
                                    </td>
                                 );
                              })}
                              {caixaAberto && (
                                 <td className="py-2 text-center font-oswald text-base bg-[#d10a0a]/5">
                                    <div className="flex flex-col items-center">
                                       <div className="flex items-center justify-center font-bold text-[#d10a0a]">
                                          <span>{movimento.matrizSemana?.hoje?.novos || 0}</span>
                                          {getMetaIndicator(movimento.matrizSemana?.hoje?.novos || 0, movimento.matrizSemana?.hoje?.meta?.novos || 0)}
                                       </div>
                                       <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                                          Meta: {movimento.matrizSemana?.hoje?.meta?.novos || 0}
                                       </span>
                                    </div>
                                 </td>
                              )}
                           </tr>

                           {/* LINHA MEMBROS */}
                           <tr className={`border-b ${isLight ? "border-slate-100 text-slate-900" : "border-white/5 text-white"}`}>
                              <td className="py-2 flex items-center gap-2 whitespace-nowrap">
                                 <Users className="text-[#d10a0a]" size={16} /> Membros
                              </td>
                              {diasSemanaNomes.map(d => {
                                 const dadosDia = movFiltradoDados.matriz?.[d.key] || {};
                                 const metaDiaria = movimento.metasProporcionais?.[d.diaNum]?.membros || 0;
                                 const noites = dadosDia.noites || 1;
                                 const isMedia = movViewMode === 'media';
                                  const rawVal = isMedia
                                     ? (dadosDia.mediaMembros !== undefined ? dadosDia.mediaMembros : (noites > 0 ? (dadosDia.membros / noites) : dadosDia.membros || 0))
                                     : (dadosDia.membros || 0);
                                  const val = Math.round(Number(rawVal) || 0);
                                 const target = isMedia ? metaDiaria : (metaDiaria * noites);
                                 return (
                                    <td key={d.key} className="py-2 text-center font-oswald text-base">
                                       <div className="flex flex-col items-center">
                                          <div className={`flex items-center justify-center font-bold ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                                             <span>{Math.round(Number(val) || 0)}</span>
                                             {getMetaIndicator(val, target)}
                                          </div>
                                          <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>
                                             Meta: {Math.round(Number(target) || 0)}{isMedia ? '/noite' : ''}
                                          </span>
                                       </div>
                                    </td>
                                 );
                              })}
                              {caixaAberto && (
                                 <td className="py-2 text-center font-oswald text-base bg-[#d10a0a]/5">
                                    <div className="flex flex-col items-center">
                                       <div className={`flex items-center justify-center font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
                                          <span>{movimento.matrizSemana?.hoje?.membros || 0}</span>
                                          {getMetaIndicator(movimento.matrizSemana?.hoje?.membros || 0, movimento.matrizSemana?.hoje?.meta?.membros || 0)}
                                       </div>
                                       <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                                          Meta: {movimento.matrizSemana?.hoje?.meta?.membros || 0}
                                       </span>
                                    </div>
                                 </td>
                              )}
                           </tr>
                        </tbody>
                     </table>
                  </div>
               </div>

               {/* BARRA DE PROGRESSO DE CLIENTES (NOVOS X MEMBROS) */}
               <div className={`mt-4 pt-3 border-t flex flex-col gap-2 ${isLight ? "border-slate-200" : "border-white/10"}`}>
                  <div className={`flex justify-between items-center text-xs font-barlow ${isLight ? "text-slate-700 font-medium" : "text-gray-400"}`}>
                     <span>
                        {movPeriodMode === 'mes'
                           ? 'Progresso da Meta Mensal de Clientes (Novos 100 / Membros 400):'
                           : `Total de Clientes no Período (${movFiltradoDados.labelPeriodo}):`}
                     </span>
                     <span className="text-[#d10a0a] font-bold">
                        {movPeriodMode === 'mes' ? movimento.clientesMesAtual : (movFiltradoDados.totalGeralNovos + movFiltradoDados.totalGeralMembros)}
                        {movPeriodMode === 'mes' ? ` de 500 (${movimento.progressoClientesMes.toFixed(1)}%)` : ' clientes'}
                     </span>
                  </div>
                  <div className={`w-full h-2.5 rounded-full overflow-hidden flex border ${isLight ? "bg-slate-200 border-slate-300" : "bg-white/5 border-white/10"}`}>
                     <div
                        className="h-full bg-[#d10a0a]"
                        title={`Novos: ${movPeriodMode === 'mes' ? movimento.novosMesAtual : movFiltradoDados.totalGeralNovos}`}
                        style={{
                           width: movPeriodMode === 'mes'
                              ? `${Math.min(20, (movimento.novosMesAtual / 500) * 100)}%`
                              : `${(movFiltradoDados.totalGeralNovos + movFiltradoDados.totalGeralMembros) > 0 ? (movFiltradoDados.totalGeralNovos / (movFiltradoDados.totalGeralNovos + movFiltradoDados.totalGeralMembros)) * 100 : 0}%`
                        }}
                     ></div>
                     <div
                        className={`h-full ${isLight ? "bg-slate-700" : "bg-white/40"}`}
                        title={`Membros: ${movPeriodMode === 'mes' ? movimento.membrosMesAtual : movFiltradoDados.totalGeralMembros}`}
                        style={{
                           width: movPeriodMode === 'mes'
                              ? `${Math.min(80, (movimento.membrosMesAtual / 500) * 100)}%`
                              : `${(movFiltradoDados.totalGeralNovos + movFiltradoDados.totalGeralMembros) > 0 ? (movFiltradoDados.totalGeralMembros / (movFiltradoDados.totalGeralNovos + movFiltradoDados.totalGeralMembros)) * 100 : 0}%`
                        }}
                     ></div>
                  </div>
                  <div className={`flex justify-between text-[11px] ${isLight ? "text-slate-600 font-medium" : "text-gray-500"}`}>
                     <span>Novos: {movPeriodMode === 'mes' ? movimento.novosMesAtual : movFiltradoDados.totalGeralNovos} {movPeriodMode === 'mes' ? (movimento.novosMesAtual < 100 ? `(faltam ${100 - movimento.novosMesAtual})` : '✓ Concluído') : ''}</span>
                     <span>Membros: {movPeriodMode === 'mes' ? movimento.membrosMesAtual : movFiltradoDados.totalGeralMembros} {movPeriodMode === 'mes' ? (movimento.membrosMesAtual < 400 ? `(faltam ${400 - movimento.membrosMesAtual})` : '✓ Concluído') : ''}</span>
                  </div>
               </div>
            </div>

            {/* TABELA: TIPOS DE ENTRADAS */}
            <div className={`${boxCardClass} justify-between`}>
               <div>
                  <div className={`flex justify-between items-center mb-4 border-b pb-2 ${isLight ? "border-slate-200" : "border-white/5"}`}>
                     <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest flex items-center gap-2 ${isLight ? "text-slate-900" : "text-gray-300"}`}>
                        <Ticket size={18} className="text-[#d10a0a]" /> Tipos de Entrada ({movViewMode === 'media' ? 'Média por Noite' : 'Soma'} - {movPeriodMode === 'mes' ? 'Mês Vigente' : (movPeriodMode === 'custom' ? 'Período' : (movPeriodMode === 'relatorios' ? 'Relatórios 2026' : 'Todo o Período'))})
                     </h4>
                     <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase shadow-sm ${isLight ? "bg-emerald-800 text-white" : "bg-green-500/10 text-green-400 border border-green-500/20"}`}>
                        {movViewMode === 'media' ? 'Média por Noite' : (movPeriodMode === 'mes' ? 'Soma do Mês' : 'Soma do Período')}
                     </span>
                  </div>
                  <div className="overflow-x-auto">
                     <table className="w-full text-left border-collapse text-sm font-barlow">
                        <thead>
                           <tr className={`border-b text-xs uppercase ${isLight ? "border-slate-200 text-slate-700 bg-slate-50" : "border-white/10 text-gray-500"}`}>
                              <th className="py-2">Tipo</th>
                              {diasSemanaNomes.map(d => (
                                 <th key={d.key} className="py-2 text-center">{d.label}</th>
                              ))}
                              {caixaAberto && (
                                 <th className="py-2 text-center text-[#d10a0a] font-bold bg-[#d10a0a]/10 rounded">Hoje</th>
                              )}
                           </tr>
                        </thead>
                        <tbody>
                           {/* BALCÃO */}
                           <tr className={`border-b ${isLight ? "border-slate-100 text-slate-900" : "border-white/5 text-white"}`}>
                              <td className="py-2 flex items-center gap-2 whitespace-nowrap"><Ticket className="text-[#d10a0a]" size={16} /> Balcão</td>
                              {diasSemanaNomes.map(d => {
                                 const dadosDia = movFiltradoDados.matriz?.[d.key] || {};
                                 const metaDiaria = movimento.metasProporcionais?.[d.diaNum]?.balcao || 0;
                                 const noites = dadosDia.noites || 1;
                                 const isMedia = movViewMode === 'media';
                                  const rawVal = isMedia
                                     ? (dadosDia.mediaBalcao !== undefined ? dadosDia.mediaBalcao : (noites > 0 ? (dadosDia.balcao / noites) : dadosDia.balcao || 0))
                                     : (dadosDia.balcao || 0);
                                  const val = Math.round(Number(rawVal) || 0);
                                 const target = isMedia ? metaDiaria : (metaDiaria * noites);
                                 return (
                                    <td key={d.key} className="py-2 text-center font-oswald text-base">
                                       <div className="flex flex-col items-center">
                                          <div className={`flex items-center justify-center font-bold ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                                             <span>{Math.round(Number(val) || 0)}</span>
                                             {getMetaIndicator(val, target)}
                                          </div>
                                          <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>
                                             Meta: {Math.round(Number(target) || 0)}{isMedia ? '/noite' : ''}
                                          </span>
                                       </div>
                                    </td>
                                 );
                              })}
                              {caixaAberto && (
                                 <td className="py-2 text-center font-oswald text-base bg-[#d10a0a]/5">
                                    <div className="flex flex-col items-center">
                                       <div className={`flex items-center justify-center font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
                                          <span>{movimento.matrizSemana?.hoje?.balcao || 0}</span>
                                          {getMetaIndicator(movimento.matrizSemana?.hoje?.balcao || 0, movimento.matrizSemana?.hoje?.meta?.balcao || 0)}
                                       </div>
                                       <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                                          Meta: {movimento.matrizSemana?.hoje?.meta?.balcao || 0}
                                       </span>
                                    </div>
                                 </td>
                              )}
                           </tr>

                           {/* PROMO */}
                           <tr className={`border-b ${isLight ? "border-slate-100 text-slate-900" : "border-white/5 text-white"}`}>
                              <td className="py-2 flex items-center gap-2 whitespace-nowrap"><Tag className="text-[#d10a0a]" size={16} /> Promo</td>
                              {diasSemanaNomes.map(d => {
                                 const dadosDia = movFiltradoDados.matriz?.[d.key] || {};
                                 const metaDiaria = movimento.metasProporcionais?.[d.diaNum]?.promo || 0;
                                 const noites = dadosDia.noites || 1;
                                 const isMedia = movViewMode === 'media';
                                  const rawVal = isMedia
                                     ? (dadosDia.mediaPromo !== undefined ? dadosDia.mediaPromo : (noites > 0 ? (dadosDia.promo / noites) : dadosDia.promo || 0))
                                     : (dadosDia.promo || 0);
                                  const val = Math.round(Number(rawVal) || 0);
                                 const target = isMedia ? metaDiaria : (metaDiaria * noites);
                                 return (
                                    <td key={d.key} className="py-2 text-center font-oswald text-base">
                                       <div className="flex flex-col items-center">
                                          <div className={`flex items-center justify-center font-bold ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                                             <span>{Math.round(Number(val) || 0)}</span>
                                             {getMetaIndicator(val, target)}
                                          </div>
                                          <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>
                                             Meta: {Math.round(Number(target) || 0)}{isMedia ? '/noite' : ''}
                                          </span>
                                       </div>
                                    </td>
                                 );
                              })}
                              {caixaAberto && (
                                 <td className="py-2 text-center font-oswald text-base bg-[#d10a0a]/5">
                                    <div className="flex flex-col items-center">
                                       <div className={`flex items-center justify-center font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
                                          <span>{movimento.matrizSemana?.hoje?.promo || 0}</span>
                                          {getMetaIndicator(movimento.matrizSemana?.hoje?.promo || 0, movimento.matrizSemana?.hoje?.meta?.promo || 0)}
                                       </div>
                                       <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                                          Meta: {movimento.matrizSemana?.hoje?.meta?.promo || 0}
                                       </span>
                                    </div>
                                 </td>
                              )}
                           </tr>

                           {/* VIP */}
                           <tr className={`border-b ${isLight ? "border-slate-100 text-slate-900" : "border-white/5 text-white"}`}>
                              <td className="py-2 flex items-center gap-2 whitespace-nowrap"><Star className="text-[#d10a0a]" size={16} /> VIP</td>
                              {diasSemanaNomes.map(d => {
                                 const dadosDia = movFiltradoDados.matriz?.[d.key] || {};
                                 const metaDiaria = movimento.metasProporcionais?.[d.diaNum]?.vip || 0;
                                 const noites = dadosDia.noites || 1;
                                 const isMedia = movViewMode === 'media';
                                  const rawVal = isMedia
                                     ? (dadosDia.mediaVip !== undefined ? dadosDia.mediaVip : (noites > 0 ? (dadosDia.vip / noites) : dadosDia.vip || 0))
                                     : (dadosDia.vip || 0);
                                  const val = Math.round(Number(rawVal) || 0);
                                 const target = isMedia ? metaDiaria : (metaDiaria * noites);
                                 return (
                                    <td key={d.key} className="py-2 text-center font-oswald text-base">
                                       <div className="flex flex-col items-center">
                                          <div className={`flex items-center justify-center font-bold ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                                             <span>{Math.round(Number(val) || 0)}</span>
                                             {getMetaIndicator(val, target)}
                                          </div>
                                          <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>
                                             Meta: {Math.round(Number(target) || 0)}{isMedia ? '/noite' : ''}
                                          </span>
                                       </div>
                                    </td>
                                 );
                              })}
                              {caixaAberto && (
                                 <td className="py-2 text-center font-oswald text-base bg-[#d10a0a]/5">
                                    <div className="flex flex-col items-center">
                                       <div className={`flex items-center justify-center font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
                                          <span>{movimento.matrizSemana?.hoje?.vip || 0}</span>
                                          {getMetaIndicator(movimento.matrizSemana?.hoje?.vip || 0, movimento.matrizSemana?.hoje?.meta?.vip || 0)}
                                       </div>
                                       <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                                          Meta: {movimento.matrizSemana?.hoje?.meta?.vip || 0}
                                       </span>
                                    </div>
                                 </td>
                              )}
                           </tr>

                           {/* SITE */}
                           <tr className={`border-b ${isLight ? "border-slate-100 text-slate-900" : "border-white/5 text-white"}`}>
                              <td className="py-2 flex items-center gap-2 whitespace-nowrap"><Monitor className="text-[#d10a0a]" size={16} /> Site</td>
                              {diasSemanaNomes.map(d => {
                                 const dadosDia = movFiltradoDados.matriz?.[d.key] || {};
                                 const metaDiaria = movimento.metasProporcionais?.[d.diaNum]?.site || 0;
                                 const noites = dadosDia.noites || 1;
                                 const isMedia = movViewMode === 'media';
                                  const rawVal = isMedia
                                     ? (dadosDia.mediaSite !== undefined ? dadosDia.mediaSite : (noites > 0 ? (dadosDia.site / noites) : dadosDia.site || 0))
                                     : (dadosDia.site || 0);
                                  const val = Math.round(Number(rawVal) || 0);
                                 const target = isMedia ? metaDiaria : (metaDiaria * noites);
                                 return (
                                    <td key={d.key} className="py-2 text-center font-oswald text-base">
                                       <div className="flex flex-col items-center">
                                          <div className="flex items-center justify-center font-bold text-[#d10a0a]">
                                             <span>{Math.round(Number(val) || 0)}</span>
                                             {getMetaIndicator(val, target)}
                                          </div>
                                          <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>
                                             Meta: {Math.round(Number(target) || 0)}{isMedia ? '/noite' : ''}
                                          </span>
                                       </div>
                                    </td>
                                 );
                              })}
                              {caixaAberto && (
                                 <td className="py-2 text-center font-oswald text-base bg-[#d10a0a]/5">
                                    <div className="flex flex-col items-center">
                                       <div className="flex items-center justify-center font-bold text-[#d10a0a]">
                                          <span>{movimento.matrizSemana?.hoje?.site || 0}</span>
                                          {getMetaIndicator(movimento.matrizSemana?.hoje?.site || 0, movimento.matrizSemana?.hoje?.meta?.site || 0)}
                                       </div>
                                       <span className={`text-[10px] font-medium ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                                          Meta: {movimento.matrizSemana?.hoje?.meta?.site || 0}
                                       </span>
                                    </div>
                                 </td>
                              )}
                           </tr>
                        </tbody>
                     </table>
                  </div>
               </div>

               {/* BARRA DE PROGRESSO DE ENTRADAS */}
               <div className={`mt-4 pt-3 border-t flex flex-col gap-2 ${isLight ? "border-slate-200" : "border-white/10"}`}>
                  <div className={`flex justify-between items-center text-xs font-barlow ${isLight ? "text-slate-700 font-medium" : "text-gray-400"}`}>
                     <span>
                        {movPeriodMode === 'mes' ? 'Total de Entradas Computadas no Mês:' : `Total de Entradas (${movFiltradoDados.labelPeriodo}):`}
                     </span>
                     <span className="text-[#d10a0a] font-bold">
                        {movPeriodMode === 'mes' ? movimento.clientesMesAtual : movFiltradoDados.totalGeralEntradas}
                        {movPeriodMode === 'mes' ? ` de 500 (${movimento.progressoClientesMes.toFixed(1)}%)` : ' entradas'}
                     </span>
                  </div>
                  <div className={`w-full h-2.5 rounded-full overflow-hidden flex border ${isLight ? "bg-slate-200 border-slate-300" : "bg-white/5 border-white/10"}`}>
                     <div
                        className="h-full bg-gradient-to-r from-[#d10a0a] to-[#ff6a2a]"
                        style={{
                           width: movPeriodMode === 'mes'
                              ? `${Math.min(100, movimento.progressoClientesMes)}%`
                              : `${Math.min(100, (movFiltradoDados.totalGeralEntradas / 500) * 100)}%`
                        }}
                     ></div>
                  </div>
                  <div className={`flex justify-between text-[11px] ${isLight ? "text-slate-600 font-medium" : "text-gray-500"}`}>
                     <span>
                        {movPeriodMode === 'mes'
                           ? (movimento.clientesMesAtual < 500 ? `Faltam ${500 - movimento.clientesMesAtual} entradas para fechar a meta mensal.` : 'Meta mensal de 500 entradas superada!')
                           : `${movFiltradoDados.totalGeralEntradas} entradas registradas no período selecionado.`}
                     </span>
                     {movPeriodMode === 'mes' && (
                        <span className="text-[#d10a0a] font-bold">{movimento.progressoClientesMes.toFixed(1)}%</span>
                     )}
                  </div>
               </div>
            </div>

         </div>

         {/* ENTRADAS ANTECIPADAS */}
         <div className={boxCardClass}>
            {/* BARRA SUPERIOR: TÍTULO, SELETOR DE PERÍODO E CALENDÁRIO */}
            <div className={`flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b pb-3 ${isLight ? "border-slate-200" : "border-white/10"}`}>
               <div className="flex items-center gap-2 flex-wrap">
                  <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest flex items-center gap-2 ${isLight ? "text-slate-900" : "text-gray-300"}`}>
                     <Ticket size={18} className="text-[#d10a0a]" />
                     Entradas Antecipadas
                  </h4>
                  <span className={`font-barlow text-xs font-semibold px-2.5 py-0.5 rounded shadow-sm ${isLight ? "bg-slate-700 text-white" : "text-[#d10a0a] bg-[#d10a0a]/10 border border-[#d10a0a]/20"}`}>
                     {resumoEntradasFiltradas.labelPeriodo}
                  </span>
               </div>

               {/* CONTROLES: DATA ALVO (COMPRA X EVENTO) E BOTÕES DE PERÍODO */}
               <div className="flex items-center gap-2 flex-wrap">
                  {/* SELETOR DE CRITÉRIO DE DATA */}
                  <div className={`flex items-center rounded p-0.5 text-xs font-barlow border ${isLight ? "bg-slate-100 border-slate-300" : "bg-black/60 border-white/15"}`}>
                     <span className={`text-[11px] px-2 uppercase font-semibold ${isLight ? "text-slate-700" : "text-gray-400"}`}>Filtrar por:</span>
                     <button
                        type="button"
                        onClick={() => setEntradasDateTarget('dataCompra')}
                        className={`px-2.5 py-1 rounded transition-colors uppercase font-bold text-[11px] ${
                           entradasDateTarget === 'dataCompra'
                              ? 'bg-[#d10a0a] text-white shadow'
                              : isLight ? 'text-slate-700 hover:bg-black hover:text-white' : 'text-gray-400 hover:text-white'
                        }`}
                        title="Filtrar com base na data em que o cliente comprou o ingresso"
                     >
                        Data da Compra
                     </button>
                     <button
                        type="button"
                        onClick={() => setEntradasDateTarget('dataEvento')}
                        className={`px-2.5 py-1 rounded transition-colors uppercase font-bold text-[11px] ${
                           entradasDateTarget === 'dataEvento'
                              ? 'bg-[#d10a0a] text-white shadow'
                              : isLight ? 'text-slate-700 hover:bg-black hover:text-white' : 'text-gray-400 hover:text-white'
                        }`}
                        title="Filtrar com base na data em que ocorrerá o evento do ingresso"
                     >
                        Data do Evento
                     </button>
                  </div>

                  {/* BOTÃO MÊS VIGENTE */}
                  <button
                     type="button"
                     onClick={() => { setEntradasPeriodMode('mes'); setShowEntradasDatePicker(false); }}
                     className={`px-3 py-1 rounded text-xs font-barlow font-bold uppercase tracking-wider transition-colors ${
                        entradasPeriodMode === 'mes'
                           ? 'bg-[#d10a0a] text-white shadow'
                           : isLight ? 'bg-white text-slate-700 hover:text-white hover:bg-black border border-slate-300' : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                     }`}
                  >
                     Mês Vigente
                  </button>

                  {/* BOTÃO TODO O PERÍODO */}
                  <button
                     type="button"
                     onClick={() => { setEntradasPeriodMode('geral'); setShowEntradasDatePicker(false); }}
                     className={`px-3 py-1 rounded text-xs font-barlow font-bold uppercase tracking-wider transition-colors ${
                        entradasPeriodMode === 'geral'
                           ? 'bg-[#d10a0a] text-white shadow'
                           : isLight ? 'bg-white text-slate-700 hover:text-white hover:bg-black border border-slate-300' : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                     }`}
                  >
                     Todo o Período
                  </button>

                  {/* BOTÃO CALENDÁRIO */}
                  <button
                     type="button"
                     onClick={() => setShowEntradasDatePicker(prev => !prev)}
                     className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-barlow font-bold uppercase tracking-wider transition-colors ${
                        entradasPeriodMode === 'custom' || showEntradasDatePicker
                           ? 'bg-[#d10a0a] text-white shadow'
                           : isLight ? 'bg-white text-slate-700 hover:text-white hover:bg-black border border-slate-300' : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                     }`}
                     title="Selecionar período por calendário"
                  >
                     <CalendarBlank size={16} weight="bold" />
                     <span>Selecionar Período</span>
                  </button>
               </div>
            </div>

            {/* PAINEL DE DATAS PERSONALIZADAS DO CALENDÁRIO (EXPANSÍVEL) */}
            {showEntradasDatePicker && (
               <div className={`w-full p-3 rounded flex flex-wrap items-center gap-3 animate-in fade-in slide-in-from-top-1 border ${isLight ? "bg-slate-50 border-slate-200" : "bg-black/40 border-white/10"}`}>

                  <div className="flex items-center gap-2">
                     <label className={`text-xs font-barlow ${isLight ? "text-slate-700 font-semibold" : "text-gray-400"}`}>De:</label>
                     <input
                        type="date"
                        value={entradasDataInicio}
                        onChange={e => setEntradasDataInicio(e.target.value)}
                        className={`rounded px-2.5 py-1 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black/80 border-white/20 text-white"}`}
                     />
                  </div>
                  <div className="flex items-center gap-2">
                     <label className={`text-xs font-barlow ${isLight ? "text-slate-700 font-semibold" : "text-gray-400"}`}>Até:</label>
                     <input
                        type="date"
                        value={entradasDataFim}
                        onChange={e => setEntradasDataFim(e.target.value)}
                        className={`rounded px-2.5 py-1 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black/80 border-white/20 text-white"}`}
                     />
                  </div>
                  <button
                     type="button"
                     onClick={() => {
                        if (entradasDataInicio || entradasDataFim) {
                           setEntradasPeriodMode('custom');
                           setShowEntradasDatePicker(false);
                        }
                     }}
                     className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-barlow font-bold text-xs uppercase px-3 py-1 rounded transition-colors cursor-pointer"
                  >
                     Aplicar Filtro
                  </button>
                  <button
                     type="button"
                     onClick={() => {
                        setEntradasDataInicio('');
                        setEntradasDataFim('');
                        setEntradasPeriodMode('mes');
                        setShowEntradasDatePicker(false);
                     }}
                     className={`${isLight ? "text-slate-600 hover:text-black font-medium" : "text-gray-400 hover:text-white"} text-xs underline ml-auto`}
                  >
                     Voltar ao mês vigente
                  </button>
               </div>
            )}

            {/* SEGUNDA LINHA: CARDS DE MÉTRICAS DINÂMICAS + BARRA DE PESQUISA E AÇÃO */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
               {/* CARDS DINÂMICOS CONFORME O PERÍODO */}
               <div className="flex items-center gap-2 flex-wrap text-xs font-oswald tracking-widest">
                  <span className={`px-2.5 py-1 rounded font-bold shadow-sm ${isLight ? "bg-slate-800 text-white" : "bg-white/10 border border-white/20 text-white"}`}>
                     TOTAL NO PERÍODO: <span className="text-[#d10a0a] font-black">{resumoEntradasFiltradas.totalVendidos}</span>
                  </span>
                  <span className={`px-2.5 py-1 rounded font-bold shadow-sm ${isLight ? "bg-emerald-800 text-white" : "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"}`}>
                     ATIVOS: <span className={isLight ? "text-white font-black" : "text-emerald-400 font-black"}>{resumoEntradasFiltradas.totalAtivos}</span>
                  </span>
                  <span className={`px-2.5 py-1 rounded font-bold shadow-sm ${isLight ? "bg-rose-800 text-white" : "bg-red-500/15 border border-red-500/30 text-red-400"}`}>
                     USADOS: <span className={isLight ? "text-white font-black" : "text-red-400 font-black"}>{resumoEntradasFiltradas.totalUsados}</span>
                  </span>
                  <span className={`px-2.5 py-1 rounded font-bold shadow-sm ${isLight ? "bg-amber-800 text-white" : "bg-[#d10a0a]/15 border border-[#d10a0a]/30 text-[#d10a0a]"}`}>
                     VALOR TOTAL: R$ {resumoEntradasFiltradas.valorTotal.toFixed(2).replace('.', ',')}
                  </span>
               </div>

               {/* PESQUISA E BOTÃO BAIXAR +7 DIAS */}
               <div className="flex items-center gap-2">
                  <div className="relative w-full sm:w-72">
                     <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                     <input
                        type="text"
                        placeholder="Pesquisar cliente, evento, código, valor..."
                        value={entradasSearch}
                        onChange={(e) => setEntradasSearch(e.target.value)}
                        className={`w-full rounded pl-9 pr-8 py-2 text-xs outline-none transition-colors border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400" : "bg-black/80 border-white/15 text-white placeholder-gray-500"}`}
                     />
                     {entradasSearch && (
                        <button
                           onClick={() => setEntradasSearch('')}
                           className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs px-1"
                           title="Limpar pesquisa"
                        >
                           ✕
                        </button>
                     )}
                  </div>
                  <button
                     onClick={handleBaixarExpirados7Dias}
                     disabled={processingBaixa}
                     className={`px-3 py-2 rounded text-xs font-oswald uppercase tracking-widest transition-colors whitespace-nowrap font-bold border ${isLight ? "bg-[#d10a0a] text-white hover:bg-[#b00808] border-transparent" : "bg-white/10 hover:bg-[#d10a0a] hover:text-white text-gray-300 border-transparent"}`}
                     title="Dar baixa automática em entradas com mais de 7 dias de validade"
                  >
                     {processingBaixa ? 'Processando...' : 'Baixar +7 Dias'}
                  </button>
               </div>
            </div>

            <div className="overflow-x-auto">
               <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
               <table className="w-full text-left border-collapse text-sm font-barlow">
                  <thead className={`sticky top-0 z-10 ${isLight ? "bg-slate-900 text-white" : "bg-black text-gray-400"}`}>
                     <tr className={`border-b ${isLight ? "border-slate-700 text-slate-200" : "border-white/10 text-gray-400"} uppercase text-xs tracking-wider select-none font-bold`}>
                        <th className="py-2.5 px-2 cursor-pointer hover:text-[#d10a0a] transition-colors" onClick={() => handleEntradasSort('dataCompra')}>
                           <div className="flex items-center gap-1">
                              <span>Cadastro</span>
                              {entradasSortField === 'dataCompra' ? (
                                 entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#d10a0a]" weight="bold" /> : <CaretDown size={14} className="text-[#d10a0a]" weight="bold" />
                              ) : <span className={isLight ? "text-slate-400 text-[10px]" : "text-gray-600 text-[10px]"}>↕</span>}
                           </div>
                        </th>
                        <th className="py-2.5 px-2 cursor-pointer hover:text-[#d10a0a] transition-colors" onClick={() => handleEntradasSort('clienteNome')}>
                           <div className="flex items-center gap-1">
                              <span>Cliente</span>
                              {entradasSortField === 'clienteNome' ? (
                                 entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#d10a0a]" weight="bold" /> : <CaretDown size={14} className="text-[#d10a0a]" weight="bold" />
                              ) : <span className={isLight ? "text-slate-400 text-[10px]" : "text-gray-600 text-[10px]"}>↕</span>}
                           </div>
                        </th>
                        <th className="py-2.5 px-2 cursor-pointer hover:text-[#d10a0a] transition-colors" onClick={() => handleEntradasSort('dataEvento')}>
                           <div className="flex items-center gap-1">
                              <span>Data do Evento</span>
                              {entradasSortField === 'dataEvento' ? (
                                 entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#d10a0a]" weight="bold" /> : <CaretDown size={14} className="text-[#d10a0a]" weight="bold" />
                              ) : <span className={isLight ? "text-slate-400 text-[10px]" : "text-gray-600 text-[10px]"}>↕</span>}
                           </div>
                        </th>
                        <th className="py-2.5 px-2 cursor-pointer hover:text-[#d10a0a] transition-colors" onClick={() => handleEntradasSort('eventoNome')}>
                           <div className="flex items-center gap-1">
                              <span>Evento</span>
                              {entradasSortField === 'eventoNome' ? (
                                 entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#d10a0a]" weight="bold" /> : <CaretDown size={14} className="text-[#d10a0a]" weight="bold" />
                              ) : <span className={isLight ? "text-slate-400 text-[10px]" : "text-gray-600 text-[10px]"}>↕</span>}
                           </div>
                        </th>
                        <th className="py-2.5 px-2 cursor-pointer hover:text-[#d10a0a] transition-colors" onClick={() => handleEntradasSort('valor')}>
                           <div className="flex items-center gap-1">
                              <span>Valor</span>
                              {entradasSortField === 'valor' ? (
                                 entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#d10a0a]" weight="bold" /> : <CaretDown size={14} className="text-[#d10a0a]" weight="bold" />
                              ) : <span className={isLight ? "text-slate-400 text-[10px]" : "text-gray-600 text-[10px]"}>↕</span>}
                           </div>
                        </th>
                        <th className="py-2.5 px-2 cursor-pointer hover:text-[#d10a0a] transition-colors" onClick={() => handleEntradasSort('codigo')}>
                           <div className="flex items-center gap-1">
                              <span>Código</span>
                              {entradasSortField === 'codigo' ? (
                                 entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#d10a0a]" weight="bold" /> : <CaretDown size={14} className="text-[#d10a0a]" weight="bold" />
                              ) : <span className={isLight ? "text-slate-400 text-[10px]" : "text-gray-600 text-[10px]"}>↕</span>}
                           </div>
                        </th>
                        <th className="py-2.5 px-2 cursor-pointer hover:text-[#d10a0a] transition-colors" onClick={() => handleEntradasSort('status')}>
                           <div className="flex items-center gap-1">
                              <span>Status</span>
                              {entradasSortField === 'status' ? (
                                 entradasSortDirection === 'asc' ? <CaretUp size={14} className="text-[#d10a0a]" weight="bold" /> : <CaretDown size={14} className="text-[#d10a0a]" weight="bold" />
                              ) : <span className={isLight ? "text-slate-400 text-[10px]" : "text-gray-600 text-[10px]"}>↕</span>}
                           </div>
                        </th>
                        <th className="py-2.5 px-2 text-center">Ações</th>
                     </tr>
                  </thead>
                  <tbody>
                     {filteredAndSortedEntradas.map((ing: any) => {
                        const isUsado = ing.status === 'usado';
                        return (
                           <tr key={ing.id} className={`border-b transition-colors ${isLight ? "border-slate-200 hover:bg-slate-50 text-slate-900" : "border-white/5 hover:bg-white/[0.02] text-white"}`}>

                              <td className={`py-2 px-2 text-xs font-medium ${isLight ? "text-slate-700" : "text-gray-400"}`}>
                                 {ing.dataCompra ? new Date(ing.dataCompra).toLocaleString('pt-BR') : '-'}
                              </td>
                              <td className={`py-2 px-2 font-bold ${isLight ? "text-slate-900" : "text-white"}`}>

                                 {ing.clienteNome}
                              </td>
                              <td className={`py-2 px-2 text-xs font-medium ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                                 {ing.dataEvento || '-'}
                              </td>
                              <td className={`py-2 px-2 font-medium ${isLight ? "text-slate-900" : "text-gray-200"}`}>

                                 {ing.eventoNome?.replace(/^Antecipado:\s*/i, '') || 'Ingresso'}
                              </td>
                              <td className="py-2 px-2 font-oswald text-[#d10a0a] font-bold">
                                 R$ {Number(ing.valor || 0).toFixed(2).replace('.', ',')}
                              </td>
                              <td className={`py-2 px-2 font-mono text-xs font-medium ${isLight ? "text-slate-700" : "text-gray-400"}`}>
                                 {ing.codigo}
                              </td>
                              <td className="py-2 px-2">
                                 {isUsado ? (
                                    <span className={`px-2 py-0.5 rounded text-[11px] font-oswald uppercase tracking-wider font-bold shadow-sm ${isLight ? "bg-rose-800 text-white" : "bg-red-500/10 text-red-400 border border-red-500/20"}`}>Usado</span>
                                 ) : (
                                    <span className={`px-2 py-0.5 rounded text-[11px] font-oswald uppercase tracking-wider font-bold shadow-sm ${isLight ? "bg-emerald-800 text-white" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"}`}>Ativo</span>
                                 )}
                              </td>
                              <td className="py-2 px-2 text-center">
                                 <button
                                    onClick={() => handleOpenContactProfile(ing)}
                                    className={`p-1 transition-colors ${isLight ? "text-slate-600 hover:text-black" : "text-gray-400 hover:text-[#d10a0a]"}`}
                                    title="Ver perfil completo do cliente"
                                 >
                                    <UserCircle size={20} />
                                 </button>
                              </td>
                           </tr>
                        );
                     })}
                     {filteredAndSortedEntradas.length === 0 && (
                        <tr>
                           <td colSpan={8} className="py-6 text-center text-gray-500">
                              Nenhuma entrada antecipada encontrada.
                           </td>
                        </tr>
                     )}
                  </tbody>
               </table>
               </div>
            </div>
         </div>
      </section>

      {/* 3. SEÇÃO OPERAÇÕES */}
      <section className={sectionClass}>
         <h2 className="font-oswald md:font-alfa font-bold text-2xl text-[#d10a0a] uppercase tracking-wider">Operações</h2>
         
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* BOX: PRODUTOS EM ESTOQUE CRÍTICO */}
            <div className={boxCardClass}>
               <div className={`flex justify-between items-center mb-4 border-b pb-2 ${isLight ? "border-slate-200" : "border-white/5"}`}>
                  <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest flex items-center gap-2 ${isLight ? "text-slate-900" : "text-gray-300"}`}>
                     <Warning className="text-[#d10a0a]" size={18} /> Produtos em Estoque Crítico
                  </h4>
                  <span className={`text-xs font-oswald font-medium ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                     {localStock.length} produto(s)
                  </span>
               </div>
               {localStock.length === 0 ? (
                  <p className={`text-sm py-4 text-center font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>Nenhum produto em nível crítico de estoque.</p>
               ) : (
                  <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                     <table className="w-full text-left border-collapse text-sm font-barlow">
                        <thead>
                           <tr className={`border-b text-xs uppercase font-bold ${isLight ? "border-slate-200 text-slate-700" : "border-white/10 text-gray-500"}`}>
                              <th className="py-2">Produto</th>
                              <th className="py-2">Categoria</th>
                              <th className="py-2 text-center">Atual</th>
                              <th className="py-2 text-center">Mín</th>
                              <th className="py-2 text-center">Novo</th>
                              <th className="py-2 text-center">Ação</th>
                           </tr>
                        </thead>
                        <tbody>
                           {localStock.map((p, idx) => (
                              <tr key={p.id} className={`border-b transition-colors ${isLight ? "border-slate-200 hover:bg-slate-50 text-slate-900" : "border-white/5 hover:bg-white/[0.02] text-white"}`}>
                                 <td className="py-2 font-bold">{p.nome}</td>
                                 <td className={`py-2 text-xs font-medium ${isLight ? "text-slate-700" : "text-gray-400"}`}>{p.categoria || 'Geral'}</td>
                                 <td className={`py-2 text-center font-bold ${isLight ? "text-red-700" : "text-red-400"}`}>{p.estoqueAtual}</td>
                                 <td className={`py-2 text-center font-medium ${isLight ? "text-slate-700" : "text-gray-500"}`}>{p.estoqueMinimo}</td>
                                 <td className="py-2 text-center">
                                    <input
                                       type="number"
                                       className={`w-16 p-1 text-center rounded outline-none text-xs border ${isLight ? "bg-white border-slate-300 text-slate-900 focus:border-[#d10a0a]" : "bg-[#111] border-white/20 text-white"}`}
                                       value={p.novoEstoque}
                                       onChange={e => {
                                          const n = [...localStock];
                                          n[idx].novoEstoque = Number(e.target.value);
                                          setLocalStock(n);
                                       }}
                                    />
                                 </td>
                                 <td className="py-2 text-center">
                                    <button
                                       onClick={() => handleUpdateStock(idx)}
                                       disabled={updatingStock}
                                       className="bg-[#d10a0a] text-white px-2.5 py-1 font-oswald text-xs uppercase font-bold rounded hover:bg-[#b00808] transition-colors cursor-pointer"
                                    >
                                       Salvar
                                    </button>
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               )}
            </div>

            {/* BOX: RESERVA DE PRODUTOS DA LOJA & TOYS/ACESSÓRIOS */}
            <div className={boxCardClass}>
               <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-b pb-2 ${isLight ? "border-slate-200" : "border-white/5"}`}>
                  <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest flex items-center gap-2 ${isLight ? "text-slate-900" : "text-gray-300"}`}>
                     <Package className="text-[#d10a0a]" size={18} /> Reservas da Loja & Toys/Acessórios
                  </h4>
                  <div className="relative w-full sm:w-52">
                     <MagnifyingGlass className={`absolute left-2.5 top-1/2 -translate-y-1/2 ${isLight ? "text-slate-500" : "text-gray-500"}`} size={14} />
                     <input
                        type="text"
                        placeholder="Buscar reserva..."
                        value={reservasSearch}
                        onChange={e => setReservasSearch(e.target.value)}
                        className={`w-full rounded pl-8 pr-2 py-1 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400" : "bg-black/80 border-white/15 text-white placeholder-gray-500"}`}
                     />
                  </div>
               </div>

               {filteredReservas.length === 0 ? (
                  <p className={`text-sm py-8 text-center font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>
                     Nenhum produto da loja ou toy reservado no momento.
                  </p>
               ) : (
                  <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                     <table className="w-full text-left border-collapse text-sm font-barlow">
                        <thead>
                           <tr className={`border-b text-xs uppercase font-bold ${isLight ? "border-slate-200 text-slate-700" : "border-white/10 text-gray-500"}`}>
                              <th className="py-2">Cliente</th>
                              <th className="py-2">Itens</th>
                              <th className="py-2">Tipo</th>
                              <th className="py-2 text-right">Valor</th>
                              <th className="py-2 text-center">Status</th>
                           </tr>
                        </thead>
                        <tbody>
                           {filteredReservas.map((r: any) => (
                              <tr key={r.id} className={`border-b transition-colors ${isLight ? "border-slate-200 hover:bg-slate-50 text-slate-900" : "border-white/5 hover:bg-white/[0.02] text-white"}`}>

                                 <td className="py-2">
                                    <div className="flex flex-col">
                                       <span className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{r.clienteNome}</span>
                                       <span className={`text-[10px] ${isLight ? "text-slate-600 font-medium" : "text-gray-500"}`}>{r.clienteTelefone || r.clienteEmail || r.codigo}</span>
                                    </div>
                                 </td>
                                 <td className={`py-2 text-xs max-w-[160px] truncate ${isLight ? "text-slate-800 font-medium" : "text-gray-300"}`} title={r.itens}>
                                    {r.itens}
                                 </td>
                                 <td className="py-2">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-oswald uppercase tracking-wider font-bold shadow-sm ${r.categoria.includes('Toy') ? (isLight ? 'bg-purple-800 text-white' : 'bg-purple-500/15 text-purple-400 border border-purple-500/20') : (isLight ? 'bg-blue-800 text-white' : 'bg-blue-500/15 text-blue-400 border border-blue-500/20')}`}>
                                       {r.categoria}
                                    </span>
                                 </td>
                                 <td className="py-2 text-right font-oswald text-[#d10a0a] font-bold">
                                    R$ {Number(r.valorTotal || 0).toFixed(2).replace('.', ',')}
                                 </td>
                                 <td className="py-2 text-center">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-oswald uppercase tracking-wider font-bold shadow-sm ${r.status === 'Entregue' ? (isLight ? 'bg-slate-700 text-white' : 'bg-gray-500/20 text-gray-400') : (isLight ? 'bg-emerald-800 text-white' : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30')}`}>
                                       {r.status}
                                    </span>
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               )}
            </div>

         </div>

         {/* BOX: FECHAMENTOS (10 LINHAS COM PESQUISA POR DATA E PAGINAÇÃO) */}
         <div className={boxCardClass}>

            <div className={`flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pb-3 ${isLight ? "border-slate-200" : "border-white/10"}`}>
               <div>
                  <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest flex items-center gap-2 ${isLight ? "text-slate-900" : "text-gray-300"}`}>
                     <Receipt className="text-[#d10a0a]" size={18} /> Fechamentos de Caixa (Relatórios)
                  </h4>
                  <p className={`text-xs font-barlow ${isLight ? "text-slate-600 font-medium" : "text-gray-500"}`}>
                     Exibindo até 10 fechamentos por página. Utilize a pesquisa para buscar por data ou evento.
                  </p>
               </div>
               <div className="relative w-full md:w-80">
                  <MagnifyingGlass className={`absolute left-3 top-1/2 -translate-y-1/2 ${isLight ? "text-slate-400" : "text-gray-400"}`} size={16} />
                  <input
                     type="text"
                     placeholder="Pesquisar por data (DD/MM/AAAA), evento ou operador..."
                     value={fechamentoSearch}
                     onChange={e => {
                        setFechamentoSearch(e.target.value);
                        setFechamentoPage(1);
                     }}
                     className={`w-full rounded pl-9 pr-8 py-2 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400" : "bg-black/80 border-white/15 text-white placeholder-gray-500"}`}
                  />
                  {fechamentoSearch && (
                     <button
                        onClick={() => {
                           setFechamentoSearch('');
                           setFechamentoPage(1);
                        }}
                        className={`absolute right-2.5 top-1/2 -translate-y-1/2 text-xs px-1 ${isLight ? "text-slate-400 hover:text-black" : "text-gray-400 hover:text-white"}`}
                     >
                        ✕
                     </button>
                  )}
               </div>
            </div>

            <div className="overflow-x-auto">
               <table className="w-full text-left border-collapse text-sm font-barlow">
                  <thead>
                     <tr className={`border-b text-xs uppercase font-bold ${isLight ? "border-slate-200 text-slate-700" : "border-white/10 text-gray-500"}`}>
                        <th className="py-2.5 px-3">Data</th>
                        <th className="py-2.5 px-3">Evento</th>
                        <th className="py-2.5 px-3">Operador</th>
                        <th className="py-2.5 px-3 text-right">V. Sistema</th>
                        <th className="py-2.5 px-3 text-right">V. Informado</th>
                        <th className="py-2.5 px-3 text-right">Diferença</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                     </tr>
                  </thead>
                  <tbody>
                     {paginatedFechamentos.map((f: any) => {
                        const sist = f.faturamentoLiquido !== undefined ? Number(f.faturamentoLiquido) : ((Number(f.totalDinheiroSistema || 0) + Number(f.totalMaquininhaSistema || 0)) || 0);
                        const inf = f.valorInformado !== undefined ? Number(f.valorInformado) : ((Number(f.valorInformadoDinheiro || 0) + Number(f.valorInformadoMaquininha || 0)) || sist);
                        const diff = f.diferenca !== undefined ? Number(f.diferenca) : ((Number(f.diffDinheiro || 0) + Number(f.diffMaquininha || 0)) || (inf - sist));
                        let status = f.hasDivergence ? 'divergente' : 'correto';
                        if (f.status === 'pendente') status = 'pendente';
                        if (f.status === 'nulo') status = 'nulo';

                        return (
                           <tr key={f.id} className={`border-b transition-colors ${isLight ? "border-slate-200 hover:bg-slate-50 text-slate-900" : "border-white/5 hover:bg-white/[0.02] text-white"}`}>

                              <td className={`py-2 px-3 text-xs whitespace-nowrap font-medium ${isLight ? "text-slate-700" : "text-gray-400"}`}>
                                 {new Date(f.dataFechamento || f.dataAbertura || new Date()).toLocaleString('pt-BR')}
                              </td>
                              <td className={`py-2 px-3 font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{(typeof f.evento === 'object' ? (f.evento?.title || f.evento?.nome || f.evento?.titulo) : f.evento) || 'Geral'}</td>
                              <td className={`py-2 px-3 text-xs font-medium ${isLight ? "text-slate-700" : "text-gray-300"}`}>{f.funcionarioFechamento || f.operadorResponsavel || f.usuarioNome || 'Operador'}</td>
                              <td className={`py-2 px-3 text-right font-oswald font-bold ${isLight ? "text-slate-900" : "text-white"}`}>R$ {sist.toFixed(2).replace('.', ',')}</td>
                              <td className={`py-2 px-3 text-right font-oswald font-medium ${isLight ? "text-slate-700" : "text-gray-300"}`}>R$ {inf.toFixed(2).replace('.', ',')}</td>
                              <td className={`py-2 px-3 text-right font-oswald font-bold ${diff < -1 ? (isLight ? 'text-rose-700' : 'text-red-400') : diff > 1 ? (isLight ? 'text-amber-700' : 'text-yellow-400') : (isLight ? 'text-emerald-700' : 'text-green-400')}`}>
                                 R$ {diff.toFixed(2).replace('.', ',')}
                              </td>
                              <td className="py-2 px-3 text-center">
                                 {status === 'correto' && <span className={`px-2 py-0.5 rounded text-[11px] font-oswald uppercase font-bold shadow-sm ${isLight ? "bg-emerald-800 text-white" : "text-green-400 bg-green-500/10 border border-green-500/20"}`}>Correto</span>}
                                 {status === 'pendente' && <span className={`px-2 py-0.5 rounded text-[11px] font-oswald uppercase font-bold shadow-sm ${isLight ? "bg-amber-700 text-white" : "text-yellow-400 bg-yellow-500/10 border border-yellow-500/20"}`}>Pendente</span>}
                                 {status === 'divergente' && <span className={`px-2 py-0.5 rounded text-[11px] font-oswald uppercase font-bold shadow-sm ${isLight ? "bg-rose-800 text-white" : "text-red-400 bg-red-500/10 border border-red-500/20"}`}>Divergente</span>}
                                 {status === 'nulo' && <span className={`px-2 py-0.5 rounded text-[11px] font-oswald uppercase font-bold shadow-sm ${isLight ? "bg-slate-700 text-white" : "text-gray-400 bg-white/5 border border-white/10"}`}>Nulo</span>}
                              </td>
                           </tr>
                        );
                     })}
                     {paginatedFechamentos.length === 0 && (
                        <tr>
                           <td colSpan={7} className={`py-6 text-center font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>
                              Nenhum fechamento registrado para o filtro pesquisado.
                           </td>
                        </tr>
                     )}
                  </tbody>
               </table>
            </div>

            {/* CONTROLES DE PAGINAÇÃO (EXATAMENTE 10 LINHAS) */}
            <div className={`flex justify-between items-center pt-3 border-t text-xs font-barlow ${isLight ? "border-slate-200 text-slate-700 font-medium" : "border-white/10 text-gray-400"}`}>
               <span>
                  Mostrando {paginatedFechamentos.length} de {totalFechamentosCount} registros (Página {fechamentoPage} de {totalFechamentoPages})
               </span>
               <div className="flex gap-2">
                  <button
                     onClick={() => setFechamentoPage(prev => Math.max(1, prev - 1))}
                     disabled={fechamentoPage <= 1}
                     className={`px-3 py-1 rounded font-oswald uppercase tracking-wider flex items-center gap-1 transition-colors border disabled:opacity-30 ${isLight ? "bg-slate-100 text-slate-800 hover:bg-black hover:text-white border-slate-300" : "bg-white/10 hover:bg-[#d10a0a] hover:text-white text-white border-transparent"}`}
                  >
                     <CaretLeft size={14} /> Anterior
                  </button>
                  <button
                     onClick={() => setFechamentoPage(prev => Math.min(totalFechamentoPages, prev + 1))}
                     disabled={fechamentoPage >= totalFechamentoPages}
                     className={`px-3 py-1 rounded font-oswald uppercase tracking-wider flex items-center gap-1 transition-colors border disabled:opacity-30 ${isLight ? "bg-slate-100 text-slate-800 hover:bg-black hover:text-white border-slate-300" : "bg-white/10 hover:bg-[#d10a0a] hover:text-white text-white border-transparent"}`}
                  >
                     Próxima <CaretRight size={14} />
                  </button>
               </div>
            </div>
         </div>
      </section>

      {/* 4. SEÇÃO EVENTOS */}
      <section className={sectionClass}>
         <h2 className="font-oswald md:font-alfa font-bold text-2xl text-[#d10a0a] uppercase tracking-wider">Eventos</h2>
         
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* BOX 1: EVENTOS MAIS LUCRATIVOS (TOP 10) */}
            <div className={boxCardClass}>
               <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2 ${isLight ? "border-slate-200" : "border-white/5"}`}>
                  <div className="flex items-center gap-2 flex-wrap">
                     <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest flex items-center gap-2 ${isLight ? "text-slate-900" : "text-gray-300"}`}>
                        <Star size={18} className="text-[#d10a0a]" /> Top 10 Eventos Mais Lucrativos
                     </h4>
                     <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase shadow-sm ${isLight ? "bg-emerald-800 text-white" : "bg-green-500/10 text-green-400 border border-green-500/20"}`}>
                        {top10EventosFiltrados.labelPeriodo}
                     </span>
                  </div>

                  {/* CONTROLE DE PERÍODO & CALENDÁRIO PARA TOP EVENTOS */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                     <button
                        type="button"
                        onClick={() => { setEventosPeriodMode('geral'); setShowEventosDatePicker(false); }}
                        className={`px-2 py-0.5 rounded text-[11px] font-barlow font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                           eventosPeriodMode === 'geral'
                              ? 'bg-[#d10a0a] text-white shadow'
                              : isLight ? 'bg-white text-slate-700 hover:text-white hover:bg-black border border-slate-300' : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                     >
                        Geral
                     </button>
                     <button
                        type="button"
                        onClick={() => { setEventosPeriodMode('mes'); setShowEventosDatePicker(false); }}
                        className={`px-2 py-0.5 rounded text-[11px] font-barlow font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                           eventosPeriodMode === 'mes'
                              ? 'bg-[#d10a0a] text-white shadow'
                              : isLight ? 'bg-white text-slate-700 hover:text-white hover:bg-black border border-slate-300' : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                     >
                        Mês
                     </button>
                     <button
                        type="button"
                        onClick={() => setShowEventosDatePicker(prev => !prev)}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-barlow font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                           eventosPeriodMode === 'custom' || showEventosDatePicker
                              ? 'bg-[#d10a0a] text-white shadow'
                              : isLight ? 'bg-white text-slate-700 hover:text-white hover:bg-black border border-slate-300' : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                        title="Filtrar eventos por período no calendário"
                     >
                        <CalendarBlank size={14} weight="bold" />
                        <span>Período</span>
                     </button>
                  </div>
               </div>

               {/* PAINEL DE DATAS PERSONALIZADAS DE EVENTOS */}
               {showEventosDatePicker && (
                  <div className={`w-full p-2.5 rounded flex flex-wrap items-center gap-2 animate-in fade-in slide-in-from-top-1 text-xs border ${isLight ? "bg-slate-50 border-slate-200" : "bg-black/50 border-white/10"}`}>
                     <div className="flex items-center gap-1.5">
                        <label className={`font-barlow text-[11px] ${isLight ? "text-slate-700 font-semibold" : "text-gray-400"}`}>De:</label>
                        <input
                           type="date"
                           value={eventosDataInicio}
                           onChange={e => setEventosDataInicio(e.target.value)}
                           className={`rounded px-2 py-0.5 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black/80 border-white/20 text-white"}`}
                        />
                     </div>
                     <div className="flex items-center gap-1.5">
                        <label className={`font-barlow text-[11px] ${isLight ? "text-slate-700 font-semibold" : "text-gray-400"}`}>Até:</label>
                        <input
                           type="date"
                           value={eventosDataFim}
                           onChange={e => setEventosDataFim(e.target.value)}
                           className={`rounded px-2 py-0.5 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black/80 border-white/20 text-white"}`}
                        />
                     </div>
                     <button
                        type="button"
                        onClick={() => {
                           if (eventosDataInicio || eventosDataFim) {
                              setEventosPeriodMode('custom');
                              setShowEventosDatePicker(false);
                           }
                        }}
                        className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-barlow font-bold text-[11px] uppercase px-2.5 py-0.5 rounded transition-colors cursor-pointer"
                     >
                        Filtrar
                     </button>
                     <button
                        type="button"
                        onClick={() => {
                           setEventosDataInicio('');
                           setEventosDataFim('');
                           setEventosPeriodMode('geral');
                           setShowEventosDatePicker(false);
                        }}
                        className={`${isLight ? "text-slate-600 hover:text-black font-medium" : "text-gray-400 hover:text-white"} text-[11px] underline ml-auto cursor-pointer`}
                     >
                        Limpar
                     </button>
                  </div>
               )}

               <table className="w-full text-left text-sm font-barlow">
                  <thead>
                     <tr className={`border-b text-xs uppercase font-bold ${isLight ? "border-slate-200 text-slate-700" : "border-white/10 text-gray-500"}`}>
                        <th className="py-2">Evento</th>
                        <th className="py-2 text-center">Média Clientes</th>
                        <th className="py-2 text-right">Média Faturamento</th>
                        <th className="py-2 text-right">Total Acumulado</th>
                     </tr>
                  </thead>
                  <tbody>
                     {top10EventosFiltrados.top10.map((e: any, i: number) => (
                        <tr key={i} className={`border-b transition-colors ${isLight ? "border-slate-200 hover:bg-slate-50 text-slate-900" : "border-white/5 hover:bg-white/[0.02] text-white"}`}>
                           <td className="py-2 font-bold">
                              <span className="text-[#d10a0a] mr-1">{i + 1}.</span> {e.name}
                           </td>
                           <td className={`py-2 text-center font-oswald font-medium ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                              {e.mediaClientes || e.clientes}
                           </td>
                           <td className={`py-2 text-right font-oswald font-medium ${isLight ? "text-slate-700" : "text-gray-200"}`}>
                              R$ {Number(e.mediaTotal || e.total).toFixed(2).replace('.', ',')}
                           </td>
                           <td className={`py-2 text-right font-oswald font-bold ${isLight ? "text-emerald-700" : "text-green-400"}`}>
                              R$ {Number(e.total).toFixed(2).replace('.', ',')}
                           </td>
                        </tr>
                     ))}
                     {top10EventosFiltrados.top10.length === 0 && (
                        <tr><td colSpan={4} className={`py-4 text-center font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>Nenhum evento registrado no período selecionado.</td></tr>
                     )}
                  </tbody>
               </table>
            </div>
            
            {/* BOX 2: TOP 10 CLIENTES COM MAIOR FATURAMENTO */}
            <div className={boxCardClass}>

               <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2 ${isLight ? "border-slate-200" : "border-white/5"}`}>
                  <div className="flex items-center gap-2 flex-wrap">
                     <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest flex items-center gap-2 ${isLight ? "text-slate-900" : "text-gray-300"}`}>
                        <Users size={18} className="text-[#d10a0a]" /> Top 10 Clientes (Maior Faturamento)
                     </h4>
                     <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase shadow-sm ${isLight ? "bg-slate-700 text-white" : "bg-[#d10a0a]/10 text-[#d10a0a] border border-[#d10a0a]/20"}`}>
                        {top10ClientesFiltrados.labelPeriodo}
                     </span>
                  </div>

                  {/* CONTROLE DE PERÍODO & CALENDÁRIO PARA TOP CLIENTES */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                     <button
                        type="button"
                        onClick={() => { setClientesPeriodMode('geral'); setShowClientesDatePicker(false); }}
                        className={`px-2 py-0.5 rounded text-[11px] font-barlow font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                           clientesPeriodMode === 'geral'
                              ? 'bg-[#d10a0a] text-white shadow'
                              : isLight
                                 ? 'bg-white text-slate-700 hover:bg-black hover:text-white border border-slate-300'
                                 : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                     >
                        Geral
                     </button>
                     <button
                        type="button"
                        onClick={() => { setClientesPeriodMode('mes'); setShowClientesDatePicker(false); }}
                        className={`px-2 py-0.5 rounded text-[11px] font-barlow font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                           clientesPeriodMode === 'mes'
                              ? 'bg-[#d10a0a] text-white shadow'
                              : isLight
                                 ? 'bg-white text-slate-700 hover:bg-black hover:text-white border border-slate-300'
                                 : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                     >
                        Mês
                     </button>
                     <button
                        type="button"
                        onClick={() => setShowClientesDatePicker(prev => !prev)}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-barlow font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                           clientesPeriodMode === 'custom' || showClientesDatePicker
                              ? 'bg-[#d10a0a] text-white shadow'
                              : isLight
                                 ? 'bg-white text-slate-700 hover:bg-black hover:text-white border border-slate-300'
                                 : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/10'
                        }`}
                        title="Filtrar clientes por período no calendário"
                     >
                        <CalendarBlank size={14} weight="bold" />
                        <span>Período</span>
                     </button>
                  </div>
               </div>

               {/* PAINEL DE DATAS PERSONALIZADAS DE CLIENTES */}
               {showClientesDatePicker && (
                  <div className={`w-full p-2.5 rounded flex flex-wrap items-center gap-2 animate-in fade-in slide-in-from-top-1 text-xs border ${isLight ? "bg-slate-50 border-slate-200" : "bg-black/50 border-white/10"}`}>
                     <div className="flex items-center gap-1.5">
                        <label className={`font-barlow text-[11px] ${isLight ? "text-slate-700 font-semibold" : "text-gray-400"}`}>De:</label>
                        <input
                           type="date"
                           value={clientesDataInicio}
                           onChange={e => setClientesDataInicio(e.target.value)}
                           className={`rounded px-2 py-0.5 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black/80 border-white/20 text-white"}`}
                        />
                     </div>
                     <div className="flex items-center gap-1.5">
                        <label className={`font-barlow text-[11px] ${isLight ? "text-slate-700 font-semibold" : "text-gray-400"}`}>Até:</label>
                        <input
                           type="date"
                           value={clientesDataFim}
                           onChange={e => setClientesDataFim(e.target.value)}
                           className={`rounded px-2 py-0.5 text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black/80 border-white/20 text-white"}`}
                        />
                     </div>
                     <button
                        type="button"
                        onClick={() => {
                           if (clientesDataInicio || clientesDataFim) {
                              setClientesPeriodMode('custom');
                              setShowClientesDatePicker(false);
                           }
                        }}
                        className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-barlow font-bold text-[11px] uppercase px-2.5 py-0.5 rounded transition-colors cursor-pointer"
                     >
                        Filtrar
                     </button>
                     <button
                        type="button"
                        onClick={() => {
                           setClientesDataInicio('');
                           setClientesDataFim('');
                           setClientesPeriodMode('geral');
                           setShowClientesDatePicker(false);
                        }}
                        className={`text-[11px] underline ml-auto cursor-pointer ${isLight ? "text-slate-600 hover:text-black font-medium" : "text-gray-400 hover:text-white"}`}
                     >
                        Limpar
                     </button>
                  </div>
               )}

               <table className="w-full text-left text-sm font-barlow">
                  <thead>
                     <tr className={`border-b text-xs uppercase ${isLight ? "text-slate-700 border-slate-200 bg-slate-100" : "text-gray-500 border-white/10"}`}>
                        <th className="py-2">Cliente</th>
                        <th className="py-2 text-center">Eventos / Visitas</th>
                        <th className="py-2 text-right">T.M. / Visita</th>
                        <th className="py-2 text-right">Total Gasto</th>
                     </tr>
                  </thead>
                  <tbody>
                     {top10ClientesFiltrados.top10?.map((c: any, i: number) => (
                        <tr key={i} className={`border-b transition-colors ${isLight ? "border-slate-100 hover:bg-slate-50 text-slate-900" : "border-white/5 hover:bg-white/[0.02] text-white"}`}>
                           <td className="py-2">
                              <span className="text-[#d10a0a] font-bold mr-1">{i + 1}.</span> 
                              <button
                                 type="button"
                                 onClick={() => handleOpenClientProfile(c)}
                                 className={`font-semibold text-left transition-colors cursor-pointer hover:text-[#d10a0a] underline-offset-2 hover:underline ${isLight ? "text-slate-900" : "text-white"}`}
                                 title="Clique para ver a ficha completa do cliente"
                              >
                                 {c.nome}
                              </button>
                           </td>
                           <td className={`py-2 text-center font-oswald ${isLight ? "text-slate-700 font-semibold" : "text-gray-300"}`}>
                              {c.eventosCount} visita(s)
                           </td>
                           <td className={`py-2 text-right font-oswald ${isLight ? "text-slate-700 font-semibold" : "text-gray-300"}`}>
                              R$ {Number(c.ticketMedio || 0).toFixed(2).replace('.', ',')}
                           </td>
                           <td className={`py-2 text-right font-oswald font-bold ${isLight ? "text-red-700" : "text-[#d10a0a]"}`}>
                              R$ {Number(c.totalGasto || 0).toFixed(2).replace('.', ',')}
                           </td>
                        </tr>
                     ))}
                     {(!top10ClientesFiltrados.top10 || top10ClientesFiltrados.top10.length === 0) && (
                        <tr><td colSpan={4} className={`py-4 text-center font-medium ${isLight ? "text-slate-600" : "text-gray-500"}`}>Nenhum cliente registrado no período selecionado.</td></tr>
                     )}
                  </tbody>
               </table>
            </div>
         </div>

         {/* GRÁFICOS MANTIDOS: MESES, DIAS E HORÁRIOS */}
         {/* MÓDULO DE INTELIGÊNCIA & HISTÓRICO DE FATURAMENTO (2022-2026) */}
         <PDVHistoricoMetricas theme={theme} />

         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className={`p-4 h-64 flex flex-col shadow-sm ${boxCardClass}`}>
               <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest mb-4 text-center ${isLight ? "text-slate-900" : "text-gray-400"}`}>Receita por Mês</h4>
               <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventos.chartMeses}>
                     <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#333"} vertical={false} />
                     <XAxis dataKey="mes" stroke={isLight ? "#64748b" : "#666"} tick={{fill: isLight ? '#475569' : '#666', fontSize: 10}} />
                     <Tooltip cursor={{fill: isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'}} contentStyle={{backgroundColor: isLight ? '#ffffff' : '#111', borderColor: isLight ? '#cbd5e1' : '#333', color: isLight ? '#0f172a' : '#ffffff'}} />
                     <Bar dataKey="receita" fill="#d10a0a" radius={[4,4,0,0]} />
                  </BarChart>
               </ResponsiveContainer>
            </div>
            <div className={`p-4 h-64 flex flex-col shadow-sm ${boxCardClass}`}>
               <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest mb-4 text-center ${isLight ? "text-slate-900" : "text-gray-400"}`}>Dias (Faturamento)</h4>
               <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventos.chartDias}>
                     <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#333"} vertical={false} />
                     <XAxis dataKey="dia" stroke={isLight ? "#64748b" : "#666"} tick={{fill: isLight ? '#475569' : '#666', fontSize: 10}} />
                     <Tooltip cursor={{fill: isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'}} contentStyle={{backgroundColor: isLight ? '#ffffff' : '#111', borderColor: isLight ? '#cbd5e1' : '#333', color: isLight ? '#0f172a' : '#ffffff'}} />
                     <Bar dataKey="faturamento" fill="#d10a0a" radius={[4,4,0,0]} />
                  </BarChart>
               </ResponsiveContainer>
            </div>
            <div className={`p-4 h-64 flex flex-col shadow-sm ${boxCardClass}`}>
               <div className="flex justify-between items-center mb-2">
                  <h4 className={`font-barlow font-bold text-sm uppercase tracking-widest flex items-center gap-2 ${isLight ? "text-slate-900" : "text-gray-300"}`}>
                     <Clock size={16} className="text-[#d10a0a]" /> Horários (Clientes)
                  </h4>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase shadow-sm ${isLight ? "bg-slate-700 text-white" : "bg-[#d10a0a]/15 text-[#d10a0a] border border-[#d10a0a]/30"}`} title="Alimenta proporcionalmente o gráfico de horários de pico da página inicial">
                     Radar da Home
                  </span>
               </div>
               <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventos.chartHorarios}>
                     <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#333"} vertical={false} />
                     <XAxis dataKey="hora" stroke={isLight ? "#64748b" : "#666"} tick={{fill: isLight ? '#475569' : '#666', fontSize: 10}} />
                     <Tooltip cursor={{fill: isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'}} contentStyle={{backgroundColor: isLight ? '#ffffff' : '#111', borderColor: isLight ? '#cbd5e1' : '#333', color: isLight ? '#0f172a' : '#ffffff'}} />
                     <Bar dataKey="clientes" fill="#d10a0a" radius={[4,4,0,0]} />
                  </BarChart>
               </ResponsiveContainer>
            </div>
         </div>
       </section>

      {/* POPUP / SIDEBAR DO PERFIL COMPLETO DO CONTATO (CRM) */}
      {selectedContact && (
        <>
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[140] transition-opacity" onClick={() => setSelectedContact(null)}></div>
          <div className={`fixed top-0 right-0 h-full w-[500px] max-w-full z-[150] p-6 flex flex-col gap-6 font-barlow border-l shadow-2xl transition-all ${isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#0A0A0A] border-white/10 text-white"}`}>
            <div className="flex justify-between items-center border-b border-white/10 pb-4 shrink-0">
              <h3 className={`font-oswald text-2xl uppercase tracking-wider flex items-center gap-2 ${isLight ? "text-slate-900" : "text-white"}`}>

                 <UserCircle className="text-[#d10a0a]" size={28} /> Perfil Completo do Cliente
              </h3>
              <button onClick={() => setSelectedContact(null)} className={`${isLight ? "text-slate-600 hover:text-black" : "text-gray-400 hover:text-white"} p-1 transition-colors`}>
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-6 custom-scrollbar">
               {/* Status & Gasto */}
               <div className="flex flex-wrap gap-2 items-center shrink-0">
                 {selectedContact.posicao && (
                   <span className="px-2.5 py-1 text-xs font-oswald uppercase tracking-widest rounded font-bold bg-[#d10a0a] text-white shadow-sm">
                     #{selectedContact.posicao} TOP FATURAMENTO
                   </span>
                 )}
                 <span className={`px-2.5 py-1 text-xs font-oswald uppercase tracking-widest rounded font-bold flex items-center gap-1.5 shadow-sm ${isLight ? "bg-emerald-800 text-white" : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"}`}>
                   <span className={`w-2 h-2 rounded-full ${isLight ? "bg-emerald-300" : "bg-emerald-400"} animate-pulse`}></span>
                   {selectedContact.status || 'VIP ATIVO'}
                 </span>
                 <span className={`px-2.5 py-1 text-xs font-oswald uppercase tracking-widest rounded font-bold shadow-sm ${isLight ? "bg-amber-800 text-white" : "bg-[#d10a0a]/20 text-[#d10a0a] border border-[#d10a0a]/30"}`}>
                   Gasto Total: R$ {Number(selectedContact.valorTotalGasto || selectedContact.totalGasto || 0).toFixed(2).replace('.', ',')}
                 </span>
                </div>

                {/* Card de Métricas de Faturamento & Frequência Consolidada */}
                <div className={`grid grid-cols-3 gap-2 p-3 rounded-xl border ${isLight ? "bg-slate-100 border-slate-300 text-slate-800" : "bg-white/5 border-white/10 text-white"}`}>
                   <div className="text-center">
                     <span className="block text-[10px] font-oswald uppercase text-gray-400">Total Gasto</span>
                     <strong className="font-oswald text-sm text-[#d10a0a]">R$ {Number(selectedContact.valorTotalGasto || selectedContact.totalGasto || 0).toFixed(2).replace('.', ',')}</strong>
                   </div>
                   <div className="text-center border-x border-white/10">
                     <span className="block text-[10px] font-oswald uppercase text-gray-400">Visitas Totais</span>
                     <strong className="font-oswald text-sm">{selectedContact.visitas || selectedContact.eventosCount || 1}</strong>
                   </div>
                   <div className="text-center">
                     <span className="block text-[10px] font-oswald uppercase text-gray-400">T.M. / Visita</span>
                     <strong className="font-oswald text-sm text-emerald-400">R$ {Number(selectedContact.ticketMedio || ((selectedContact.valorTotalGasto || selectedContact.totalGasto || 0) / (selectedContact.visitas || selectedContact.eventosCount || 1))).toFixed(2).replace('.', ',')}</strong>
                   </div>
                   {selectedContact.anos && (
                     <div className="col-span-3 pt-2 mt-1 border-t border-white/5 text-center text-[11px] text-gray-400">
                       Frequência Registrada: <strong className="text-white font-mono">{selectedContact.anos} (5 Anos)</strong>
                     </div>
                   )}
                </div>

                {/* Card de Vouchers VIP (se houver) */}
                {(selectedContact.voucherConsumoCode || selectedContact.voucherEntradaCode) && (
                  <div className="p-3 rounded-xl bg-[#d10a0a]/10 border border-[#d10a0a]/30 flex flex-col gap-2">
                     <span className="text-[11px] font-oswald uppercase font-bold text-[#d10a0a] tracking-wider">Benefícios VIP Atribuídos</span>
                     <div className="grid grid-cols-2 gap-2 text-xs">
                        {selectedContact.voucherConsumoCode && (
                           <div className="bg-black/50 p-2 rounded border border-white/10">
                              <span className="text-[10px] text-gray-400 block uppercase">Voucher Consumo R$ 30</span>
                              <strong className="font-mono text-emerald-400">{selectedContact.voucherConsumoCode}</strong>
                           </div>
                        )}
                        {selectedContact.voucherEntradaCode && (
                           <div className="bg-black/50 p-2 rounded border border-white/10">
                              <span className="text-[10px] text-gray-400 block uppercase">Entrada VIP Cortesia</span>
                              <strong className="font-mono text-[#d10a0a]">{selectedContact.voucherEntradaCode}</strong>
                           </div>
                        )}
                     </div>
                  </div>
                )}

                {/* Grid de Informações Rápidas */}
                <div className={`grid grid-cols-2 gap-4 p-4 rounded-xl border ${isLight ? "bg-slate-50 border-[#d10a0a]/50 text-slate-800" : "bg-white/5 border-white/10 text-white"}`}>

                   <div>
                     <label className={`block text-[11px] font-oswald uppercase mb-1 ${isLight ? "text-slate-700 font-bold" : "text-gray-400"}`}>Nome</label>
                     <div className={`w-full px-3 py-2 font-barlow rounded text-sm font-semibold border ${isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#111] border-white/10 text-white"}`}>
                       {selectedContact.nome || '-'} {selectedContact.sobrenome || ''}
                     </div>
                   </div>
                   <div>
                     <label className={`block text-[11px] font-oswald uppercase mb-1 ${isLight ? "text-slate-700 font-bold" : "text-gray-400"}`}>CPF / Documento</label>
                     <div className={`w-full px-3 py-2 font-barlow rounded text-sm border ${isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#111] border-white/10 text-white"}`}>
                       {selectedContact.documento || '-'}
                     </div>
                   </div>
                   <div className="col-span-2">
                     <label className={`block text-[11px] font-oswald uppercase mb-1 ${isLight ? "text-slate-700 font-bold" : "text-gray-400"}`}>WhatsApp</label>
                     <div className={`w-full px-3 py-2 font-barlow rounded text-sm flex justify-between items-center border ${isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#111] border-white/10 text-white"}`}>
                       <span>{selectedContact.whatsapp || '-'}</span>
                       {selectedContact.whatsapp && (
                          <a
                             href={`https://wa.me/55${selectedContact.whatsapp.replace(/\D/g, '')}`}
                             target="_blank"
                             rel="noopener noreferrer"
                             className={`flex items-center gap-1 text-xs font-bold ${isLight ? "text-emerald-700 hover:text-emerald-800" : "text-emerald-400 hover:text-emerald-300"}`}
                          >
                             <WhatsappLogo size={16} /> Abrir Chat
                          </a>
                       )}
                     </div>
                   </div>
                   <div className="col-span-2">
                     <label className={`block text-[11px] font-oswald uppercase mb-1 ${isLight ? "text-slate-700 font-bold" : "text-gray-400"}`}>E-mail</label>
                     <div className={`w-full px-3 py-2 font-barlow rounded text-sm truncate border ${isLight ? "bg-white border-slate-200 text-slate-900" : "bg-[#111] border-white/10 text-white"}`}>
                       {selectedContact.email || '-'}
                     </div>
                   </div>
                </div>

                {/* Histórico Recente */}
                <div>
                   <h4 className={`font-oswald text-sm uppercase tracking-widest mb-2 ${isLight ? "text-slate-900 font-bold" : "text-gray-400"}`}>Histórico Registrado</h4>
                   <div className="flex flex-col gap-2">
                      {selectedContact.historico?.map((h: any, i: number) => (
                         <div key={i} className={`p-2.5 rounded text-xs border ${isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-white/5 border-white/10 text-white"}`}>

                            <div className={`flex justify-between mb-1 ${isLight ? "text-slate-600 font-medium" : "text-gray-400"}`}>
                               <span>{h.date ? new Date(h.date).toLocaleString('pt-BR') : '-'}</span>
                               <span className="text-[#d10a0a] font-bold">{h.canal || 'Geral'}</span>
                            </div>
                            <p className={isLight ? "text-slate-900 font-medium" : "text-white"}>{h.description}</p>
                         </div>
                      ))}
                      {(!selectedContact.historico || selectedContact.historico.length === 0) && (
                         <p className={`text-xs ${isLight ? "text-slate-500 font-medium" : "text-gray-500"}`}>Nenhum evento histórico detalhado.</p>
                      )}
                   </div>
                </div>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
