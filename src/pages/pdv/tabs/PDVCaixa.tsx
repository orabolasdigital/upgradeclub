import React, { useState, useEffect } from 'react';
import { Wallet, VideoCamera, Handshake, Star, Warning, LockKeyOpen, LockKey, CalendarBlank, MagnifyingGlass, ArrowLeft, ArrowRight, CheckCircle, FloppyDisk, DownloadSimple, Article, Phone, House, UsersThree, Clock, Plus, Trash, CreditCard, CurrencyDollar, UserPlus } from '@phosphor-icons/react';
import { collection, query, getDocs, doc, setDoc, addDoc, where, limit, onSnapshot, writeBatch } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { generateFechamentoPDF, generateFechamentoExcel } from '../../../lib/fechamentoExport';
import { registrarAuditoria } from '../utils/auditoria';
import { formatName, formatPhone } from '../../../utils/formValidation';
import { isAndersonProprietario } from '../../../utils/crm';

const cleanNameText = (val: string) => {
  if (!val) return '';
  return val.replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDC00-\uDFFF])/g, '').trim();
};

const TIPOS_LOCACAO_PADRAO = [
  {
    id: 'gravacao-conteudo',
    nome: 'Gravação de Conteúdo',
    categoria: 'Locações Privadas',
    valorDesc: 'R$ 100,00 / Pessoa',
    valorBase: 600,
    valorPorPessoa: 100,
    duracaoHoras: 2,
    capacidadeBase: 6,
    valorPessoaExtra: 150,
    taxaHoraExtra: 50,
    descricao: 'Acesso completo a todas as dependências do clube e limpeza. Base de até 6 pessoas (adicionais R$ 150/pessoa).'
  },
  {
    id: 'locacao-prive',
    nome: 'Locação Privê',
    categoria: 'Locações Privadas',
    valorDesc: 'R$ 900,00',
    valorBase: 900,
    valorPorPessoa: 0,
    duracaoHoras: 4,
    capacidadeBase: 10,
    valorPessoaExtra: 80,
    taxaHoraExtra: 80,
    descricao: 'Acesso completo, barman exclusivo e limpeza. Base de até 10 pessoas (adicionais R$ 80/pessoa).'
  },
  {
    id: 'festa-grupal',
    nome: 'Festa Grupal',
    categoria: 'Festas e Collabs',
    valorDesc: 'R$ 10 OFF no ingresso',
    valorBase: 0,
    valorPorPessoa: 0,
    duracaoHoras: 6,
    capacidadeBase: 15,
    valorPessoaExtra: 0,
    taxaHoraExtra: 50,
    descricao: 'Mínimo de 15 participantes pagantes. Acesso completo e barman exclusivo.'
  },
  {
    id: 'eventos-parceria',
    nome: 'Eventos Parceria',
    categoria: 'Festas e Collabs',
    valorDesc: 'R$ 20 OFF no ingresso',
    valorBase: 0,
    valorPorPessoa: 0,
    duracaoHoras: 6,
    capacidadeBase: 20,
    valorPessoaExtra: 0,
    taxaHoraExtra: 50,
    descricao: 'Mínimo de 20 participantes na lista. Divulgação em mailing e participação na bilheteria.'
  }
];

export const cleanEventTitle = (title: string) => {
  if (!title) return '';
  return title
    .replace(/^(domingo|segunda-feira|segunda|terça-feira|terça|quarta-feira|quarta|quinta-feira|quinta|sexta-feira|sexta|sábado|sabado|seg|ter|qua|qui|sex|sáb|sab|dom)\s*[-–:]?\s*/i, '')
    .trim();
};

export const formatDateBR = (dateStr: string) => {
  if (!dateStr) return '';
  const clean = dateStr.split('T')[0].trim();
  const parts = clean.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return clean;
};

export const getEventTagForDate = (evt: any, dateStr: string): string => {
  if (!evt || !dateStr) return '';
  const clean = dateStr.split('T')[0].trim();
  const [y, m, d] = clean.split('-');
  if (!y || !m || !d) return '';
  const dateStrPadded = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  const dateStrNoPad = `${Number(y)}-${Number(m)}-${Number(d)}`;
  const mdPadded = `${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  const mdNoPad = `${Number(m)}-${Number(d)}`;

  let tag = '';
  if (evt.dateTags && typeof evt.dateTags === 'object') {
    tag = evt.dateTags[dateStrPadded] ||
          evt.dateTags[dateStrNoPad] ||
          evt.dateTags[mdPadded] ||
          evt.dateTags[mdNoPad] ||
          evt.dateTags[clean] || '';
  }
  if (!tag && evt.editionTag) tag = String(evt.editionTag);
  if (!tag && Array.isArray(evt.tags) && evt.tags.length > 0) tag = evt.tags.join(' ');
  if (!tag && typeof evt.tags === 'string') tag = evt.tags;
  if (!tag && (typeof window !== 'undefined' && (window as any)?.EDITION_TAGS)) {
    tag = (window as any).EDITION_TAGS[mdNoPad] || (window as any).EDITION_TAGS[mdPadded] || '';
  }
  return (tag || '').trim();
};

export const SUGGESTED_EVENT_TAGS: Record<string, string[]> = {
  'hot men': ['Malhados', 'Executivos'],
  'stank gear': ['Fit', 'Troca de Cuecas'],
  'hard play': ['Gang Bang', 'Bondage'],
  'hardplay': ['Gang Bang', 'Bondage'],
  'full fisters': ['Spank', 'Fisting'],
  'blind control': ['Dark Room', 'Sigilo'],
  'all leather': ['Bazar Leather', 'Dress Code'],
  'truck beer': ['Ursos & Chubs', 'Bears'],
  'novatos': ['First Time', 'Iniciantes'],
  'the hunters': ['Dominadores', 'BDSM'],
  'piss party': ['Água Viva', 'Chuveirão'],
  'fisting night': ['Full Fisting', 'Dark'],
  'pig rush': ['Lama & Suor', 'Dirty'],
  'red night': ['Sensorial', 'Luz Vermelha'],
  'scat raw': ['Extremo', 'Restrito']
};

export const getSuggestedTags = (eventTitle: string): string[] => {
  const clean = cleanEventTitle(eventTitle).toLowerCase();
  for (const [key, tags] of Object.entries(SUGGESTED_EVENT_TAGS)) {
    if (clean.includes(key)) return tags;
  }
  return [];
};

export function PDVCaixa({ caixaAberto, onFecharCaixa, onAbrirCaixa, horaAbertura, funcionarioAbertura, eventoCaixa, valorInicialCaixa, setActiveTab, theme = "light" }: any) {
  const isLight = theme === "light";
  const [valorInicial, setValorInicial] = useState('');
  const [funcionario, setFuncionario] = useState('');
  const [bloqueado, setBloqueado] = useState(false);

  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);
  const [produtosDB, setProdutosDB] = useState<any[]>([]);
  const [eventoSelecionado, setEventoSelecionado] = useState('');
  const [buscaEvento, setBuscaEvento] = useState('');
  const [tagEdicaoSelecionada, setTagEdicaoSelecionada] = useState('');

  const [dataAberturaBase, setDataAberturaBase] = useState(() => {
     const now = new Date();
     return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  });
  const [dataEdicaoEvento, setDataEdicaoEvento] = useState('');

  const [comandasAbertas, setComandasAbertas] = useState<any[]>([]);
  const [comandasPagas, setComandasPagas] = useState<any[]>([]);
  const [tempoDecorrido, setTempoDecorrido] = useState('');
  const [tempoFaltante, setTempoFaltante] = useState('');
  const [alertaEvento, setAlertaEvento] = useState('');
  const [showRelatorio, setShowRelatorio] = useState(false);

  // Novos states para o fluxo passo a passo de abertura obrigatorio
  const [stepAbertura, setStepAbertura] = useState<string>('responsavel');
  const [savingEstoqueId, setSavingEstoqueId] = useState<string | null>(null);
  const [recentCaixas, setRecentCaixas] = useState<any[]>([]);
  const [filterLowStockOnly, setFilterLowStockOnly] = useState(true);
  const [searchStockTerm, setSearchStockTerm] = useState('');
  const [globalCaixa, setGlobalCaixa] = useState<any>(null);

  // STATES EXCLUSIVOS DO MODO LOCAÇÃO DO ESPAÇO
  const [tipoTurno, setTipoTurno] = useState<'evento' | 'locacao'>('evento');
  const [leadsLocacao, setLeadsLocacao] = useState<any[]>([]);
  const [loadingLeadsLocacao, setLoadingLeadsLocacao] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');

  const [locacaoNome, setLocacaoNome] = useState('Gravação de Conteúdo');
  const [tipoLocacaoSelecionadoId, setTipoLocacaoSelecionadoId] = useState<string>('gravacao-conteudo');
  const [tiposLocacaoDisponiveis, setTiposLocacaoDisponiveis] = useState<any[]>(TIPOS_LOCACAO_PADRAO);
  const [capacidadeBase, setCapacidadeBase] = useState<number>(6);
  const [valorPorPessoa, setValorPorPessoa] = useState<number>(100);
  const [valorPessoaExtra, setValorPessoaExtra] = useState<number>(150);
  const [locacaoContratanteNome, setLocacaoContratanteNome] = useState('');
  const [locacaoContratanteSobrenome, setLocacaoContratanteSobrenome] = useState('');
  const [locacaoContratanteWhatsapp, setLocacaoContratanteWhatsapp] = useState('');
  const [locacaoContratanteEmail, setLocacaoContratanteEmail] = useState('');
  const [locacaoContratanteCpf, setLocacaoContratanteCpf] = useState('');
  const [locacaoData, setLocacaoData] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  });
  const [locacaoHorarioInicio, setLocacaoHorarioInicio] = useState('15:00');
  const [locacaoDuracaoHoras, setLocacaoDuracaoHoras] = useState(2);

  const [locacaoValorTotal, setLocacaoValorTotal] = useState('600.00');
  const [locacaoSinalPago, setLocacaoSinalPago] = useState('300.00');
  const [locacaoMetodoSinal, setLocacaoMetodoSinal] = useState('Pix');
  const [locacaoTaxaHoraExtra, setLocacaoTaxaHoraExtra] = useState(50);

  const [locacaoParticipantes, setLocacaoParticipantes] = useState<Array<{
    id: string;
    nome: string;
    sobrenome: string;
    whatsapp: string;
    email: string;
    cpf: string;
  }>>([]);
  const [novoPartNome, setNovoPartNome] = useState('');
  const [novoPartSobrenome, setNovoPartSobrenome] = useState('');
  const [novoPartWhatsapp, setNovoPartWhatsapp] = useState('');
  const [novoPartEmail, setNovoPartEmail] = useState('');
  const [novoPartCpf, setNovoPartCpf] = useState('');

  // Estados para busca de clientes no Banco de Dados (CRM & Leads)
  const [crmCache, setCrmCache] = useState<any[] | null>(null);
  const [loadingCrm, setLoadingCrm] = useState(false);
  const [crmSearchContratante, setCrmSearchContratante] = useState('');
  const [crmResultsContratante, setCrmResultsContratante] = useState<any[]>([]);
  const [crmSearchConvidado, setCrmSearchConvidado] = useState('');
  const [crmResultsConvidado, setCrmResultsConvidado] = useState<any[]>([]);

  const carregarCrmCache = async () => {
    if (crmCache !== null) return crmCache;
    setLoadingCrm(true);
    try {
      const snapCrm = await getDocs(query(collection(db, 'crm_contatos'), limit(1000)));
      const snapLeads = await getDocs(query(collection(db, 'leads'), limit(500)));
      const list: any[] = [];
      const seen = new Set<string>();

      snapCrm.docs.forEach(d => {
        const data = d.data();
        const nomeCompleto = `${data.nome || ''} ${data.sobrenome || ''}`.trim() || data.name || '';
        const phone = (data.whatsapp || data.telefone || '').replace(/\D/g, '');
        const cpf = (data.documento || data.cpf || '').replace(/\D/g, '');
        const email = (data.email || '').toLowerCase().trim();
        const key = `${phone}_${cpf}_${email}_${nomeCompleto.toLowerCase()}`;
        if (!seen.has(key) && nomeCompleto) {
          seen.add(key);
          list.push({
            id: d.id,
            nome: data.nome || nomeCompleto.split(' ')[0] || '',
            sobrenome: data.sobrenome || nomeCompleto.split(' ').slice(1).join(' ') || '',
            nomeCompleto,
            whatsapp: data.whatsapp || data.telefone || '',
            cpf: data.documento || data.cpf || '',
            email: data.email || '',
            origem: 'CRM'
          });
        }
      });

      snapLeads.docs.forEach(d => {
        const data = d.data();
        const nomeCompleto = (data.name || '').trim();
        const phone = (data.phone || data.whatsapp || '').replace(/\D/g, '');
        const cpf = (data.cpf || data.documento || '').replace(/\D/g, '');
        const email = (data.email || '').toLowerCase().trim();
        const key = `${phone}_${cpf}_${email}_${nomeCompleto.toLowerCase()}`;
        if (!seen.has(key) && nomeCompleto) {
          seen.add(key);
          const parts = nomeCompleto.split(' ');
          list.push({
            id: d.id,
            nome: parts[0] || '',
            sobrenome: parts.slice(1).join(' ') || '',
            nomeCompleto,
            whatsapp: data.phone || data.whatsapp || '',
            cpf: data.cpf || data.documento || '',
            email: data.email || '',
            origem: 'Leads'
          });
        }
      });

      setCrmCache(list);
      return list;
    } catch(err) {
      console.error("Erro ao carregar contatos do CRM:", err);
      return [];
    } finally {
      setLoadingCrm(false);
    }
  };

  const buscarClientesNoBanco = async (termo: string) => {
    const limpo = termo.trim().toLowerCase();
    if (!limpo || limpo.length < 2) return [];
    const base = await carregarCrmCache();
    const numLimpo = termo.replace(/\D/g, '');
    return base.filter(c => {
      if (c.nomeCompleto.toLowerCase().includes(limpo)) return true;
      if (c.email && c.email.toLowerCase().includes(limpo)) return true;
      if (numLimpo && numLimpo.length >= 3) {
        const pClean = c.whatsapp.replace(/\D/g, '');
        const cClean = c.cpf.replace(/\D/g, '');
        if (pClean.includes(numLimpo) || cClean.includes(numLimpo)) return true;
      }
      return false;
    }).slice(0, 8);
  };

  const handleSelectContratanteCrm = (cliente: any) => {
    setLocacaoContratanteNome(cliente.nome);
    setLocacaoContratanteSobrenome(cliente.sobrenome);
    setLocacaoContratanteWhatsapp(cliente.whatsapp);
    setLocacaoContratanteCpf(cliente.cpf);
    setLocacaoContratanteEmail(cliente.email);
    if (!locacaoNome.trim() || locacaoNome.startsWith('Locação')) {
      setLocacaoNome(`Locação: ${cliente.nomeCompleto}`);
    }
    setCrmSearchContratante(cliente.nomeCompleto);
    setCrmResultsContratante([]);
  };

  const handleSelectConvidadoCrm = (cliente: any) => {
    const nomeCompleto = cliente.nomeCompleto || `${cliente.nome} ${cliente.sobrenome}`.trim();
    const exists = locacaoParticipantes.some(p => 
      (cliente.cpf && p.cpf && cliente.cpf.replace(/\D/g, '') === p.cpf.replace(/\D/g, '')) ||
      (cliente.whatsapp && p.whatsapp && cliente.whatsapp.replace(/\D/g, '') === p.whatsapp.replace(/\D/g, '')) ||
      (p.nome.toLowerCase() === cliente.nome.toLowerCase() && p.sobrenome.toLowerCase() === cliente.sobrenome.toLowerCase())
    );
    if (exists) {
      alert("Este participante já está adicionado na lista!");
      return;
    }
    setLocacaoParticipantes(prev => [...prev, {
      id: `crm-${cliente.id}-${Date.now()}`,
      nome: cliente.nome,
      sobrenome: cliente.sobrenome,
      whatsapp: cliente.whatsapp,
      cpf: cliente.cpf,
      email: cliente.email
    }]);
    setCrmSearchConvidado('');
    setCrmResultsConvidado([]);
  };

  useEffect(() => {
     import('firebase/firestore').then(({ doc, onSnapshot }) => {
        const unsub = onSnapshot(doc(db, "admin_config", "pdv_caixa_atual"), (snap) => {
           if (snap.exists() && snap.data().aberto) {
              setGlobalCaixa(snap.data());
           } else {
              setGlobalCaixa(null);
           }
        });
        return () => unsub();
     });
  }, []);

  // Sincronizar ultimos caixas fechados para download
  useEffect(() => {
     if (!caixaAberto) {
        getDocs(collection(db, 'caixas_fechados')).then(snap => {
           const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
           list.sort((a: any, b: any) => new Date(b.dataFechamento || 0).getTime() - new Date(a.dataFechamento || 0).getTime());
           setRecentCaixas(list.slice(0, 10));
        }).catch(err => console.error("Erro ao carregar historico de caixas", err));
     }
  }, [caixaAberto]);

  useEffect(() => {
     const now = new Date();
     const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
     if (dataAberturaBase !== todayStr) {
        setDataAberturaBase(todayStr); // Force to always be today
     }
  }, [dataAberturaBase]);

  useEffect(() => {
    if (caixaAberto && horaAbertura) {
      const now = new Date();
      const diffHrs = (now.getTime() - horaAbertura.getTime()) / (1000 * 60 * 60);
      if (diffHrs >= 24) setBloqueado(true);
      else setBloqueado(false);

      const qOpen = query(collection(db, 'comandas'), where('status', 'in', ['aberta', 'reservado']));
      const qRecentPaid = query(collection(db, 'comandas'), where('createdAt', '>=', horaAbertura.toISOString()), limit(500));
      
      const unsubOpen = onSnapshot(qOpen, (sOpen) => {
        const abertas = sOpen.docs.map(d => ({ id: d.id, ...d.data() }));
        setComandasAbertas(abertas);
      }, (err) => console.error("Erro listener comandas abertas no caixa:", err));

      const unsubPaid = onSnapshot(qRecentPaid, (sPaid) => {
        const pagas = sPaid.docs.map(d => ({ id: d.id, ...d.data() })).filter((c: any) => {
          if (c.status !== 'paga') return false;
          const hSaida = c.horaSaida ? new Date(c.horaSaida) : null;
          return hSaida && hSaida > horaAbertura;
        });
        setComandasPagas(pagas);
      }, (err) => console.error("Erro listener comandas pagas no caixa:", err));

      return () => {
        unsubOpen();
        unsubPaid();
      };
    }
  }, [caixaAberto, horaAbertura ? horaAbertura.getTime() : null]);

  useEffect(() => {
     if (!caixaAberto || !horaAbertura) return;
     const t = setInterval(() => {
        const now = new Date();
        const diffMs = now.getTime() - horaAbertura.getTime();
        const h = Math.floor(diffMs / 3600000);
        const m = Math.floor((diffMs % 3600000) / 60000);
        setTempoDecorrido(`${h}h ${m}m`);

        if (eventoCaixa?.closingTime) {
           const [clH, clM] = eventoCaixa.closingTime.split(':').map(Number);
           const closeDate = new Date(now);
           closeDate.setHours(clH, clM, 0, 0);
           // if closingTime is early morning like 04:00, we might need to add 1 day if it's currently 22:00
           if (clH < 12 && now.getHours() >= 12) {
              closeDate.setDate(closeDate.getDate() + 1);
           }
           const remMs = closeDate.getTime() - now.getTime();
           if (remMs < 0) {
              setTempoFaltante('Passou do horário do evento');
              setAlertaEvento('passou');
           } else {
              const rh = Math.floor(remMs / 3600000);
              if (rh === 0) setAlertaEvento('1hora');
              else setAlertaEvento('');
              const rm = Math.floor((remMs % 3600000) / 60000);
              setTempoFaltante(`Faltam ${rh}h ${rm}m`);
           }
        }
     }, 60000);
     return () => clearInterval(t);
  }, [caixaAberto, horaAbertura, eventoCaixa]);

  useEffect(() => {
    const fetchDados = async () => {
      try {
        const deduplicated = [
           { id: '1', name: 'Rodrigo' },
           { id: '2', name: 'Recepção' },
           { id: '3', name: 'Barman' }
        ];
        
        setFuncionarios(deduplicated);
        try {
          const logged = (sessionStorage.getItem('adminDisplayName') || sessionStorage.getItem('adminUsername') || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
          const matchedOp = deduplicated.find((f) =>
            f.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === logged
          );
          if (matchedOp) {
            setFuncionario((prev) => prev || matchedOp.name);
          }
        } catch {
          // ignore
        }

        const snapE = await getDocs(query(collection(db, 'events')));
        const eList = snapE.docs.map(d => ({ id: d.id, ...d.data() as any }));

        setEventos(eList);

        const snapP = await getDocs(query(collection(db, 'pdv_produtos')));
        setProdutosDB(snapP.docs.map(d => ({id: d.id, ...d.data()})));

      } catch (err) {
        console.error(err);
      }
    };
    fetchDados();
  }, []);

  // Carregar categorias e itens cadastrados no site (/locacao)
  useEffect(() => {
    (async () => {
      try {
        const { doc, getDoc } = await import('firebase/firestore');
        const snap = await getDoc(doc(db, 'site-content', 'location'));
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.categories) && data.categories.length > 0) {
            const list: any[] = [];
            data.categories.forEach((cat: any) => {
              (cat.items || []).forEach((it: any) => {
                const isGravacao = it.id?.includes('gravacao') || it.name?.toLowerCase().includes('gravação');
                const isPrive = it.id?.includes('prive') || it.name?.toLowerCase().includes('privê');
                const isFesta = it.id?.includes('festa') || it.name?.toLowerCase().includes('festa');
                const dur = parseInt(it.duracao) || (isGravacao ? 2 : isPrive ? 4 : 6);
                const cap = parseInt(it.capacidade?.replace(/\D/g, '')) || (isGravacao ? 6 : isPrive ? 10 : isFesta ? 15 : 20);
                list.push({
                  id: it.id || it.name,
                  nome: it.name,
                  categoria: cat.name,
                  valorDesc: it.valor,
                  valorBase: isGravacao ? 600 : isPrive ? 900 : 0,
                  valorPorPessoa: isGravacao ? 100 : 0,
                  duracaoHoras: dur,
                  capacidadeBase: cap,
                  valorPessoaExtra: isGravacao ? 150 : isPrive ? 80 : 0,
                  taxaHoraExtra: 50,
                  descricao: (it.incluso || []).join(' ') || it.capacidade
                });
              });
            });
            if (list.length > 0) {
              setTiposLocacaoDisponiveis(list);
            }
          }
        }
      } catch (e) {
        console.error("Erro ao carregar tipos de locação do site:", e);
      }
    })();
  }, []);

  const recalcularValoresComParticipantes = (participantesCount: number, tipoId = tipoLocacaoSelecionadoId) => {
    const isGravacao = tipoId.includes('gravacao') || locacaoNome.toLowerCase().includes('gravação');
    const isPrive = tipoId.includes('prive') || locacaoNome.toLowerCase().includes('privê');

    if (isGravacao) {
      const extras = Math.max(0, participantesCount - 6);
      const total = 600 + (extras * 150);
      setLocacaoValorTotal(total.toFixed(2));
    } else if (isPrive) {
      const extras = Math.max(0, participantesCount - 10);
      const total = 900 + (extras * 80);
      setLocacaoValorTotal(total.toFixed(2));
    }
  };

  const handleSelecionarTipoLocacao = (tipo: any) => {
    setTipoLocacaoSelecionadoId(tipo.id);
    setLocacaoNome(tipo.nome);
    setLocacaoDuracaoHoras(tipo.duracaoHoras);
    setCapacidadeBase(tipo.capacidadeBase);
    setValorPorPessoa(tipo.valorPorPessoa || 0);
    setValorPessoaExtra(tipo.valorPessoaExtra || 0);
    setLocacaoTaxaHoraExtra(tipo.taxaHoraExtra || 50);

    const qtdTotal = Math.max(1, locacaoParticipantes.length);
    if (tipo.id.includes('gravacao') || tipo.nome.toLowerCase().includes('gravação')) {
      const extras = Math.max(0, qtdTotal - 6);
      const total = 600 + (extras * 150);
      setLocacaoValorTotal(total.toFixed(2));
      setLocacaoSinalPago((total * 0.5).toFixed(2));
    } else if (tipo.id.includes('prive') || tipo.nome.toLowerCase().includes('privê')) {
      const extras = Math.max(0, qtdTotal - 10);
      const total = 900 + (extras * 80);
      setLocacaoValorTotal(total.toFixed(2));
      setLocacaoSinalPago((total * 0.5).toFixed(2));
    } else {
      const baseVal = tipo.valorBase || 0;
      setLocacaoValorTotal(baseVal > 0 ? baseVal.toFixed(2) : '0.00');
      setLocacaoSinalPago((baseVal * 0.5).toFixed(2));
    }
  };

  // Carregar solicitações do formulário da página /locacao
  useEffect(() => {
    if (!caixaAberto && tipoTurno === 'locacao') {
      setLoadingLeadsLocacao(true);
      getDocs(collection(db, 'leads')).then(snap => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() as any }))
          .filter(lead => {
            const orig = (lead.origin || '').toLowerCase();
            return orig.includes('locação') || orig.includes('locacao') || (Array.isArray(lead.tags) && lead.tags.includes('RES_LOCACAO'));
          });
        list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        setLeadsLocacao(list);
      }).catch(err => {
        console.error("Erro ao buscar leads de locação:", err);
      }).finally(() => {
        setLoadingLeadsLocacao(false);
      });
    }
  }, [caixaAberto, tipoTurno]);

  const calculateHorarioFim = (horaInicio: string, duracaoHoras: number) => {
    if (!horaInicio) return '17:00';
    const [h, m] = horaInicio.split(':').map(Number);
    const endH = (h + Number(duracaoHoras || 2)) % 24;
    return `${String(endH).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`;
  };

  const handleSelectLeadLocacao = (lead: any) => {
    setSelectedLeadId(lead.id);
    const fullName = lead.name || '';
    const parts = fullName.trim().split(' ');
    const fName = parts[0] || '';
    const lName = parts.slice(1).join(' ') || '';

    const orig = (lead.origin || '').trim();
    setLocacaoNome(orig ? `Locação: ${orig.replace('Reserva Form:', '').trim()}` : `Locação: ${fullName}`);
    setLocacaoContratanteNome(fName);
    setLocacaoContratanteSobrenome(lName);
    setLocacaoContratanteWhatsapp(lead.phone || '');
    setLocacaoContratanteEmail(lead.email || '');
    setLocacaoContratanteCpf(lead.cpf || '');

    if (lead.reservationDate) {
      setLocacaoData(lead.reservationDate);
    }
    if (lead.reservationTime) {
      setLocacaoHorarioInicio(lead.reservationTime);
    }

    const origLower = orig.toLowerCase();
    if (origLower.includes('gravacao') || origLower.includes('gravação')) {
      setLocacaoDuracaoHoras(2);
      setLocacaoValorTotal('600.00'); // 6 pessoas x 100
      setLocacaoSinalPago('300.00');
    } else if (origLower.includes('prive') || origLower.includes('privê')) {
      setLocacaoDuracaoHoras(4);
      setLocacaoValorTotal('900.00');
      setLocacaoSinalPago('450.00');
    }

    if (fullName) {
      if (isAndersonProprietario(fullName, lead.email, lead.phone, lead.cpf)) {
        alert("AÇÃO NÃO PERMITIDA: Não é possível associar comanda a Anderson Alberto Gomes porque ele é o proprietário do estabelecimento. Por favor, escolha outro contato ou cadastre um novo usuário.");
        return;
      }
      setLocacaoParticipantes([
        {
          id: 'lead-master-1',
          nome: fName,
          sobrenome: lName,
          whatsapp: lead.phone || '',
          email: lead.email || '',
          cpf: lead.cpf || ''
        }
      ]);
    }
  };

  const handleAddParticipant = () => {
    if (!novoPartNome.trim()) {
      alert("Por favor, informe ao menos o primeiro nome do participante.");
      return;
    }
    const fullNamePart = `${novoPartNome} ${novoPartSobrenome}`.trim();
    if (isAndersonProprietario(fullNamePart, novoPartEmail, novoPartWhatsapp, novoPartCpf)) {
      alert("AÇÃO NÃO PERMITIDA: Não é possível abrir comanda para Anderson Alberto Gomes porque ele é o proprietário do estabelecimento. Por favor, escolha outro contato ou cadastre um novo usuário.");
      return;
    }
    const novo = {
      id: `part-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      nome: formatName(novoPartNome),
      sobrenome: formatName(novoPartSobrenome),
      whatsapp: formatPhone(novoPartWhatsapp),
      email: novoPartEmail.toLowerCase().trim(),
      cpf: novoPartCpf.replace(/\D/g, '')
    };
    setLocacaoParticipantes(prev => { const updated = [...prev, novo]; recalcularValoresComParticipantes(updated.length); return updated; });
    setNovoPartNome('');
    setNovoPartSobrenome('');
    setNovoPartWhatsapp('');
    setNovoPartEmail('');
    setNovoPartCpf('');
  };

  const handleRemoveParticipant = (id: string) => {
    setLocacaoParticipantes(prev => { const updated = prev.filter(p => p.id !== id); recalcularValoresComParticipantes(updated.length); return updated; });
  };

  const handleAbrirCaixaLocacao = async () => {
    if (!funcionario || funcionario === 'novo') {
      alert("Selecione o funcionário responsável pela abertura.");
      return;
    }
    if (!locacaoNome.trim()) {
      alert("Por favor, selecione o tipo de locação.");
      return;
    }
    if (!locacaoContratanteNome.trim()) {
      alert("Por favor, informe o nome do contratante responsável pela locação.");
      return;
    }
    if (!locacaoContratanteSobrenome.trim()) {
      alert("Por favor, informe o sobrenome do contratante.");
      return;
    }
    const temContatoContratante = locacaoContratanteWhatsapp.trim() !== '' || locacaoContratanteEmail.trim() !== '' || locacaoContratanteCpf.trim() !== '';
    if (!temContatoContratante) {
      alert("É obrigatório informar ao menos uma forma de contato do contratante: WhatsApp, E-mail ou CPF.");
      return;
    }
    const valorTotCheck = parseFloat(locacaoValorTotal || '0');
    if (isNaN(valorTotCheck) || valorTotCheck <= 0) {
      alert("Por favor, informe o valor total acordado para a locação.");
      return;
    }

    // Verificar se há comandas abertas de turnos anteriores
    try {
      const { collection, getDocs, query, where } = await import('firebase/firestore');
      const qComandas = query(collection(db, 'comandas'), where('status', '==', 'aberta'));
      const snapComandas = await getDocs(qComandas);
      if (!snapComandas.empty) {
        const detalhesAbertas = snapComandas.docs.map(d => {
          const cd = d.data();
          return `• ${cd.clienteNome || 'Cliente'} (Armário ${cd.armarioNumero || cd.armarioId || 'S/N'})`;
        }).join('\n');

        const msg = `Atenção: Existem comanda(s) em aberto no sistema:\n\n${detalhesAbertas}\n\nDeseja cancelar estas comandas pendentes automaticamente para poder abrir o caixa agora? Clique em OK para cancelar e abrir, ou Cancelar para ir conferir.`;
        const limparAuto = window.confirm(msg);
        if (limparAuto) {
          const { writeBatch: wbClean } = await import('firebase/firestore');
          const batchClean = wbClean(db);
          snapComandas.docs.forEach(d => batchClean.delete(d.ref));
          await batchClean.commit();
        } else {
          if (setActiveTab) setActiveTab('fechamento');
          return;
        }
      }
    } catch(errComandas) {
      console.error("Erro ao verificar comandas abertas:", errComandas);
    }

    const valTroco = parseFloat(valorInicial || '0');
    const valorTotalNum = parseFloat(locacaoValorTotal || '0');
    const sinalPagoNum = parseFloat(locacaoSinalPago || '0');
    const saldoRestanteNum = Math.max(0, valorTotalNum - sinalPagoNum);
    const horaFimPrevisto = calculateHorarioFim(locacaoHorarioInicio, locacaoDuracaoHoras);

    try {
      // 1. Alocar armários livres para cada participante
      const snapArm = await getDocs(collection(db, 'pdv_armarios'));
      const armariosLivres = snapArm.docs
        .map(d => ({ id: d.id, ...d.data() as any }))
        .filter(a => a.categoria === 'Armário' && a.status === 'livre');

      const { doc, setDoc, updateDoc, writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(db);

      const participantesAlocados: any[] = [];
      let armIdx = 0;

      for (const p of locacaoParticipantes) {
        const arm = armariosLivres[armIdx];
        armIdx++;
        const armNumero = arm ? (arm.numero || arm.id) : null;
        const comandaId = `LOC_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
        const comandaNumero = armNumero ? parseInt(armNumero, 10) : (100 + armIdx);

        const nomeCompleto = `${p.nome} ${p.sobrenome}`.trim();
        const comandaData = {
          id: comandaId,
          numeroComanda: comandaNumero,
          clienteNome: nomeCompleto,
          clienteWhatsapp: p.whatsapp,
          clienteEmail: p.email,
          clienteCpf: p.cpf,
          armarioNumero: armNumero,
          armarioId: armNumero,
          status: 'aberta',
          tipoEntrada: 'Locação',
          valorEntrada: 0, // Regra solicitada: entrada zerada, só cobra produtos consumidos!
          itens: [],
          totalConsumo: 0,
          totalPago: 0,
          horaEntrada: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          isLocacao: true,
          locacaoNome: locacaoNome,
          contratantePrincipal: `${locacaoContratanteNome} ${locacaoContratanteSobrenome}`.trim()
        };

        batch.set(doc(db, 'comandas', comandaId), comandaData);

        if (arm) {
          batch.update(doc(db, 'pdv_armarios', arm.id), {
            status: 'ocupado',
            clienteNome: nomeCompleto,
            clienteWhatsapp: p.whatsapp,
            clienteEmail: p.email,
            clienteCpf: p.cpf,
            comandaAtualId: comandaId,
            horaEntrada: new Date().toISOString(),
            reservadoEm: null,
            eventDate: locacaoData
          });
        }

        participantesAlocados.push({
          ...p,
          comandaId,
          armarioNumero: armNumero
        });
      }

      if (locacaoParticipantes.length > 0) {
        await batch.commit();
      }

      // 2. Montar objeto com metadados completos da locação
      const tipoObj = tiposLocacaoDisponiveis.find((t: any) => t.id === tipoLocacaoSelecionadoId);
      const capBase = tipoObj?.capacidadeBase || 6;
      const valPessoaExtra = tipoObj?.valorPessoaExtra || 150;
      const locacaoObj = {
        isLocacao: true,
        tipoId: tipoLocacaoSelecionadoId,
        nome: locacaoNome,
        capacidadeBase: capBase,
        valorPessoaExtra: valPessoaExtra,
        contratanteNome: locacaoContratanteNome,
        contratanteSobrenome: locacaoContratanteSobrenome,
        contratanteWhatsapp: locacaoContratanteWhatsapp,
        contratanteEmail: locacaoContratanteEmail,
        contratanteCpf: locacaoContratanteCpf,
        dataLocacao: locacaoData,
        horarioInicio: locacaoHorarioInicio,
        duracaoHoras: Number(locacaoDuracaoHoras),
        horarioFimPrevisto: horaFimPrevisto,
        valorTotal: valorTotalNum,
        sinalPago: sinalPagoNum,
        metodoPagamentoSinal: locacaoMetodoSinal,
        saldoRestante: saldoRestanteNum,
        taxaHoraExtraPessoa: Number(locacaoTaxaHoraExtra || 50),
        participantes: participantesAlocados,
        quantidadeParticipantes: participantesAlocados.length
      };

      const eventoObj = {
        id: 'locacao-privada',
        title: locacaoNome,
        date: locacaoData,
        isLocacao: true,
        capacidadeBase: capBase,
        valorPessoaExtra: valPessoaExtra,
        startTime: locacaoHorarioInicio,
        closingTime: horaFimPrevisto,
        duracaoHoras: Number(locacaoDuracaoHoras),
        locacaoData: locacaoObj
      };

      // 3. Salvar no admin_config/pdv_caixa_atual
      await setDoc(doc(db, 'admin_config', 'pdv_caixa_atual'), {
        aberto: true,
        isLocacao: true,
        horaAbertura: new Date(),
        funcionario: funcionario,
        valorInicial: valTroco,
        evento: eventoObj
      });

      // 4. Se veio de um lead de locação, atualizar status
      if (selectedLeadId) {
        try {
          await updateDoc(doc(db, 'leads', selectedLeadId), {
            status: 'atendido_pdv',
            dataAtendimento: new Date().toISOString(),
            caixaAbertoPor: funcionario
          });
        } catch(eLeadUp) {
          console.error("Erro ao atualizar lead de locação:", eLeadUp);
        }
      }

      // 5. Auditoria
      await registrarAuditoria('abertura_caixa_locacao', {
        funcionario,
        locacao: locacaoNome,
        valorTotal: valorTotalNum,
        sinalPago: sinalPagoNum,
        metodoPagamentoSinal: locacaoMetodoSinal,
        saldoRestante: saldoRestanteNum,
        duracaoHoras: locacaoDuracaoHoras,
        participantes: participantesAlocados.length
      }, funcionario);

      onAbrirCaixa(valTroco, funcionario, eventoObj);
      alert("Caixa de locação aberto com sucesso! Você já pode abrir as comandas dos participantes no balcão de armários.");
      if (setActiveTab) setActiveTab('entrada');

    } catch (err) {
      console.error("Erro ao abrir caixa de locação:", err);
      alert("Erro ao abrir caixa de locação. Verifique o console.");
    }
  };

  const handleConfirmaAbertura = async () => {
    if (tipoTurno === 'locacao') {
      return handleAbrirCaixaLocacao();
    }
    if (!funcionario || funcionario === 'novo') {
      alert("Selecione o funcionário responsável pela abertura.");
      return;
    }
    if (!eventoSelecionado) {
      alert("Selecione o evento do dia para abrir o caixa.");
      return;
    }
    if (!dataEdicaoEvento) {
      alert("Selecione a data/edição do evento antes de abrir o caixa.");
      return;
    }
    const val = parseFloat(valorInicial || '0');
    if (isNaN(val)) {
       alert("Valor inválido");
       return;
    }

    const evt = eventos.find((e: any) => e.id === eventoSelecionado);

    if (globalCaixa?.aberto) {
      alert("O caixa deste evento já está aberto no sistema!");
      const cleanTitle = cleanEventTitle(evt?.title || '');
      onAbrirCaixa(Number(globalCaixa.valorInicial || 0), globalCaixa.funcionario || funcionario, globalCaixa.evento || { ...evt, title: cleanTitle, edicaoTag: tagEdicaoSelecionada || '', date: dataEdicaoEvento || dataAberturaBase });
      return;
    }

    try {
      const { collection, getDocs, query, where } = await import('firebase/firestore');
      const qComandas = query(collection(db, 'comandas'), where('status', '==', 'aberta'));
      const snapComandas = await getDocs(qComandas);
      if (!snapComandas.empty) {
        const detalhesAbertas = snapComandas.docs.map(d => {
          const cd = d.data();
          return `• ${cd.clienteNome || 'Cliente'} (Armário ${cd.armarioNumero || cd.armarioId || 'S/N'})`;
        }).join('\n');

        const msg = `Não é possível abrir um novo caixa enquanto houver comanda(s) em aberto:\n\n${detalhesAbertas}\n\nÉ obrigatório dar baixa ou cancelar as comandas pendentes antes de iniciar um novo turno.`;
        if (setActiveTab) {
          const querIrFechamento = window.confirm(`${msg}\n\nDeseja ir para a tela de Fechamento/Comandas para verificar estas comandas?`);
          if (querIrFechamento) {
            setActiveTab('fechamento');
          }
        } else {
          alert(msg);
        }
        return;
      }
    } catch(errComandas) {
      console.error("Erro ao verificar comandas abertas:", errComandas);
    }

    // SALVAR ESTOQUES DE FORMA AUTOMÁTICA
    const { doc, updateDoc } = await import('firebase/firestore');
    for (const p of produtosDB) {
       const inp = document.getElementById(`est-${p.id}`) as HTMLInputElement;
       if (inp) {
          const valNum = parseInt(inp.value || '0');
          if (valNum !== p.estoqueAtual) {
             try {
                await updateDoc(doc(db, 'pdv_produtos', p.id), { estoqueAtual: Number(valNum) });
                console.log(`Estoque de ${p.nome} autoverificado e salvo como ${valNum}`);
             } catch (eOnEstoque) {
                console.error(`Erro ao salvar estoque para ${p.nome}:`, eOnEstoque);
             }
          }
       }
    }

    // RESERVA AUTOMATICA DE ARMARIOS
    try {
        if (evt) {
            const qsArm = await getDocs(collection(db, 'pdv_armarios'));
            const todosArmarios = qsArm.docs.map(d => ({id: d.id, ...d.data() as any}));
            const armariosDisponiveis = todosArmarios
              .filter(a => a.categoria === 'Armário' && a.status === 'livre' && parseInt(a.numero) >= 61 && parseInt(a.numero) <= 100)
              .sort((a, b) => parseInt(a.numero) - parseInt(b.numero));

            const qCompras = query(collection(db, 'compras'));
            const snapCompras = await getDocs(qCompras);
            
            let alocadosCount = 0;
            const evtDateBR = dataEdicaoEvento.split('-').reverse().join('/');
            
            const eventDateMap: Record<string, string> = {};
            eventos.forEach((ev: any) => {
              if (ev.title && ev.date) {
                eventDateMap[ev.title.toUpperCase().trim()] = ev.date;
              }
            });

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

            const targetTitle = (evt.title || "").toUpperCase().trim();
            const targetId = String(eventoSelecionado || "");

            for (const compDoc of snapCompras.docs) {
               const c = compDoc.data();
               const docTitle = (c.nomeEvento || c.eventoId || c.ingresso?.eventoNome || c.items?.title || "").toUpperCase().trim();
               const matchEvent = 
                  (c.eventId && String(c.eventId) === targetId) ||
                  (c.eventoId && String(c.eventoId) === targetId) ||
                  (targetTitle && docTitle.includes(targetTitle));
               
               const evDateStr = getEventDateOfDoc(c);
               const cleanEvDate = evDateStr ? evDateStr.split('T')[0].trim() : '';
               const cleanEvDateBR = cleanEvDate.includes('-') ? cleanEvDate.split('-').reverse().join('/') : cleanEvDate;
               const matchDate = cleanEvDate === dataEdicaoEvento || cleanEvDateBR === evtDateBR;

               const isApproved = ['aprovado', 'approved', 'confirmed', 'pendente', 'pending', 'pendente_mp'].includes(c.statusPagamento || c.status);
               
               if (matchEvent && matchDate && isApproved && !c.usado) {
                  const voucherCode = c.codigoIngresso || compDoc.id;
                  const cpfClean = (c.clienteCpf || c.customerDetails?.document || '').replace(/\D/g, '');
                  const emailClean = (c.email || c.customerEmail || c.clienteEmail || '').toLowerCase().trim();

                  // Checar se já existe armário alocado/reservado para este voucher, CPF ou e-mail
                  const existingLocker = todosArmarios.find(a => 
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
                      const vConsuma = Number(c.voucherConsumacao || c.creditoVoucher || (c.primeiroCadastro ? 30 : 0) || 0);
                      const codConsuma = c.codigoConsumacao || (vConsuma > 0 ? `CONSUMA30-${voucherCode}` : '');
                      const newArmData = {
                         status: 'reservado',
                         clienteNome: c.nome || c.customerName || c.clienteNome || 'Comprador Online',
                         clienteEmail: c.email || c.customerEmail || c.clienteEmail || '',
                         clienteWhatsapp: c.whatsapp || c.celular || c.customerCel || '',
                         clienteCpf: c.clienteCpf || c.customerDetails?.document || '',
                         codigoSite: voucherCode,
                         eventDate: dataEdicaoEvento,
                         reservadoEm: new Date().toISOString(),
                         isAntecipado: true,
                         voucherConsumacao: vConsuma,
                         creditoVoucher: vConsuma,
                         codigoConsumacao: codConsuma,
                         primeiroCadastro: !!c.primeiroCadastro
                      };
                      await updateDoc(doc(db, 'pdv_armarios', armAlocado.id), newArmData);
                      await updateDoc(compDoc.ref, { armarioAlocado: armAlocado.numero });
                      todosArmarios.push({ id: armAlocado.id, ...newArmData, numero: armAlocado.numero });
                      alocadosCount++;
                  }
               }
            }
            console.log(`Reservados ${alocadosCount} armários automaticamente para compras online.`);
        }
    } catch(errA) {
       console.error("Erro na alocação automatica de armarios:", errA);
    }

    const cleanTitle = cleanEventTitle(evt?.title || '');
    const eventoParaSalvar = {
       ...evt,
       title: cleanTitle,
       originalTitle: evt?.title,
       edicaoTag: tagEdicaoSelecionada || '',
       subTitulo: tagEdicaoSelecionada ? `Edição ${tagEdicaoSelecionada}` : '',
       date: dataEdicaoEvento || dataAberturaBase
    };
    
    // REGISTRAR NO BANCO QUE O CAIXA ESTÁ ABERTO
    try {
        const { doc, setDoc } = await import('firebase/firestore');
        await setDoc(doc(db, 'admin_config', 'pdv_caixa_atual'), {
           aberto: true,
           horaAbertura: new Date(),
           funcionario: funcionario,
           evento: eventoParaSalvar,
           valorInicial: val
        });
        setGlobalCaixa({
           aberto: true,
           horaAbertura: new Date().toISOString(),
           funcionario: funcionario,
           evento: eventoParaSalvar,
           valorInicial: val
        });
    } catch(errCaixa) {
        console.error("Erro ao registrar abertura global do caixa:", errCaixa);
    }

    // LOG ABERTURA DE CAIXA NA AUDITORIA
    try {
        await registrarAuditoria('abertura_caixa', {
            evento: cleanTitle || 'N/A',
            edicaoTag: tagEdicaoSelecionada || '',
            funcionario: funcionario,
            valorInicial: val,
            dataAbertura: new Date().toISOString(),
        }, funcionario);
    } catch(errLog) {
        console.error('[Auditoria] Erro ao registrar abertura de caixa:', errLog);
    }

    onAbrirCaixa(val, funcionario, eventoParaSalvar);
  };

  const handleUpdateEstoque = async (prodId: string, novoEstoqueVal: number) => {
     setSavingEstoqueId(prodId);
     try {
        const { doc, updateDoc } = await import('firebase/firestore');
        await updateDoc(doc(db, 'pdv_produtos', prodId), { estoqueAtual: Number(novoEstoqueVal) });
        setProdutosDB(prev => prev.map(p => p.id === prodId ? { ...p, estoqueAtual: Number(novoEstoqueVal) } : p));
     } catch (err) {
        console.error("Erro ao salvar produto estoque:", err);
        alert("Erro ao salvar o estoque");
     } finally {
        setSavingEstoqueId(null);
     }
  };

  const getWeekDay = (dateStr: string) => {
    if(!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    const dias = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    return dias[date.getDay()];
  };
  
  const getDayOfWeekNum = (dateStr: string) => {
    if(!dateStr) return -1;
    const clean = dateStr.split('T')[0].trim();
    const [year, month, day] = clean.split('-');
    return new Date(Number(year), Number(month) - 1, Number(day)).getDay();
  };

  const [diaSemanaSelecionado, setDiaSemanaSelecionado] = useState(() => {
     return new Date().getDay();
  });

  const evtDayStr = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'][diaSemanaSelecionado];

  // Determina a data exata no calendário deste evento para o dia da semana selecionado
  const getEventTargetDate = (evt: any, diaSemana: number, baseDate: string): string => {
    if (!evt) return baseDate;
    if (evt.frequencyType === 'especial' && evt.specificDate) {
      return evt.specificDate.split('T')[0].trim();
    }
    if (evt.selectedDates && Array.isArray(evt.selectedDates) && evt.selectedDates.length > 0) {
      const matching = evt.selectedDates
        .map((d: string) => d.split('T')[0].trim())
        .filter((d: string) => getDayOfWeekNum(d) === diaSemana)
        .sort();
      if (matching.length > 0) {
        if (matching.includes(baseDate)) return baseDate;
        const future = matching.filter((d: string) => d >= baseDate);
        if (future.length > 0) return future[0];
        return matching[matching.length - 1];
      }
    }
    // Para semanal ou sem selectedDates, projeta a data mais próxima
    const [y, m, d] = baseDate.split('-');
    const curr = new Date(Number(y), Number(m) - 1, Number(d));
    const diff = diaSemana - curr.getDay();
    const addDays = diff >= 0 ? diff : diff + 7;
    curr.setDate(curr.getDate() + addDays);
    const dy = curr.getFullYear();
    const dm = String(curr.getMonth() + 1).padStart(2, '0');
    const dd = String(curr.getDate()).padStart(2, '0');
    return `${dy}-${dm}-${dd}`;
  };

  // Filtra os eventos que acontecem no dia da semana selecionado
  const eventosDoDia = eventos.filter(ev => {
    const freq = (ev.frequencyType || '').toLowerCase();
    
    // Check if specific date matches the weekday
    if (freq === 'especial' && ev.specificDate && getDayOfWeekNum(ev.specificDate) === diaSemanaSelecionado) return true;
    
    // For weekly events, if dayOfWeek matches the selected day
    if (freq === 'semanal' && parseInt(ev.dayOfWeek) === diaSemanaSelecionado) return true;
    
    // For arrays of selectedDates (can be in mensal ou semanal)
    if (ev.selectedDates && Array.isArray(ev.selectedDates)) {
       if (ev.selectedDates.some((d: string) => getDayOfWeekNum(d) === diaSemanaSelecionado)) return true;
    }
    
    return false;
  }).filter(e => e.title?.toLowerCase().includes(buscaEvento.toLowerCase()));

  // Mapeia os eventos com suas respectivas datas de ocorrência e ordena em ordem cronológica de calendário
  const eventosDoDiaOrdenados = eventosDoDia.map(evt => {
    const targetDate = getEventTargetDate(evt, diaSemanaSelecionado, dataAberturaBase);
    const tag = getEventTagForDate(evt, targetDate);
    return {
      ...evt,
      targetDate,
      tag
    };
  }).sort((a, b) => a.targetDate.localeCompare(b.targetDate));

  // Retorna as 4 próximas datas/edições do evento selecionado
  const getUpcomingDatesForEvent = (ev: any, diaSemana: number, baseDate: string): string[] => {
    if (!ev) return [];
    const dates: string[] = [];

    if (ev.frequencyType === 'especial' && ev.specificDate) {
      return [ev.specificDate.split('T')[0].trim()];
    }

    if (ev.selectedDates && Array.isArray(ev.selectedDates) && ev.selectedDates.length > 0) {
      const filteredDays = ev.selectedDates
        .map((d: string) => d.split('T')[0].trim())
        .filter((d: string) => getDayOfWeekNum(d) === diaSemana)
        .sort();
      
      const futureOrToday = filteredDays.filter((d: string) => d >= baseDate);
      if (futureOrToday.length > 0) {
        dates.push(...futureOrToday);
      } else {
        dates.push(...filteredDays.slice(-4));
      }
    }

    // Se faltarem datas para completar 4, projeta ocorrências futuras do dia da semana
    if (dates.length < 4) {
      const [y, m, d] = baseDate.split('-');
      let curr = new Date(Number(y), Number(m) - 1, Number(d));
      const diff = diaSemana - curr.getDay();
      const addDays = diff >= 0 ? diff : diff + 7;
      curr.setDate(curr.getDate() + addDays);

      while (dates.length < 4) {
        const dy = curr.getFullYear();
        const dm = String(curr.getMonth() + 1).padStart(2, '0');
        const dd = String(curr.getDate()).padStart(2, '0');
        const dStr = `${dy}-${dm}-${dd}`;
        if (!dates.includes(dStr)) {
          dates.push(dStr);
        }
        curr.setDate(curr.getDate() + 7);
      }
    }

    return Array.from(new Set(dates)).sort().slice(0, 4);
  };

  // Efeito de auto-seleção inteligente:
  // Se houver evento na data de abertura do caixa (hoje), seleciona ele obrigatoriamente
  // e sincroniza a tag cadastrada automaticamente.
  useEffect(() => {
    if (eventosDoDiaOrdenados.length === 0) {
      if (eventoSelecionado) {
        setEventoSelecionado('');
        setDataEdicaoEvento('');
        setTagEdicaoSelecionada('');
      }
      return;
    }

    const eventoDeHoje = eventosDoDiaOrdenados.find(e => e.targetDate === dataAberturaBase);

    if (eventoDeHoje) {
      if (eventoSelecionado !== eventoDeHoje.id || dataEdicaoEvento !== dataAberturaBase) {
        setEventoSelecionado(eventoDeHoje.id);
        setDataEdicaoEvento(dataAberturaBase);
        const tag = getEventTagForDate(eventoDeHoje, dataAberturaBase);
        setTagEdicaoSelecionada(tag);
      }
    } else {
      const currentValid = eventosDoDiaOrdenados.find(e => e.id === eventoSelecionado);
      if (!currentValid) {
        const first = eventosDoDiaOrdenados[0];
        setEventoSelecionado(first.id);
        setDataEdicaoEvento(first.targetDate);
        const tag = getEventTagForDate(first, first.targetDate);
        setTagEdicaoSelecionada(tag);
      }
    }
  }, [diaSemanaSelecionado, eventosDoDiaOrdenados.length, dataAberturaBase]);

  const handleSelectEventoCard = (evt: any) => {
    setEventoSelecionado(evt.id);
    const targetDate = evt.targetDate || dataAberturaBase;
    setDataEdicaoEvento(targetDate);
    const tag = getEventTagForDate(evt, targetDate);
    setTagEdicaoSelecionada(tag);
  };

  const handleSelectDataEdicao = (d: string) => {
    setDataEdicaoEvento(d);
    const selectedEvtObj = eventos.find(e => e.id === eventoSelecionado);
    const tag = getEventTagForDate(selectedEvtObj, d);
    setTagEdicaoSelecionada(tag);
  };


  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 overflow-y-auto">
      <div className={`flex justify-between items-center p-6 rounded border-2 shadow-md transition-colors ${isLight ? "bg-white border-[#d10a0a]/40 text-slate-800 shadow-sm" : "bg-black border-white/5 text-white"}`}>
        <div>
          <h2 className={`font-oswald md:font-alfa font-bold text-3xl uppercase tracking-wider mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>Caixa</h2>
          <p className={`font-barlow text-sm ${isLight ? "text-slate-600" : "text-gray-400"}`}>Controle de abertura e fechamento de caixa.</p>
        </div>
        
        <div>
          {caixaAberto ? (
            <span className={`px-4 py-2 rounded font-oswald text-sm uppercase tracking-widest flex items-center gap-2 shadow-sm ${
              bloqueado 
                ? (isLight ? 'bg-amber-700 text-white font-bold' : 'bg-indigo-500/20 text-indigo-500 border border-indigo-500/50') 
                : (isLight ? 'bg-emerald-700 text-white font-bold' : 'bg-green-500/20 text-green-500 border border-green-500/50')
            }`}>
               <LockKeyOpen size={18} /> {bloqueado ? 'Caixa Travado (>24h)' : 'Caixa Aberto'}
            </span>
          ) : (
            <span className={`px-4 py-2 rounded font-oswald text-sm uppercase tracking-widest flex items-center gap-2 shadow-sm ${
              isLight ? 'bg-rose-800 text-white font-bold' : 'bg-red-500/20 text-red-500 border border-red-500/50'
            }`}>
               <LockKey size={18} /> Caixa Fechado
            </span>
          )}
        </div>
      </div>

      {!caixaAberto ? (
        <div className="flex flex-col gap-8 w-full mt-4">
           {/* Assistente de Passos de Abertura */}
           <div className={`p-6 rounded shadow-lg max-w-3xl mx-auto w-full border-2 transition-colors ${isLight ? "bg-white border-[#d10a0a]/40 text-slate-800 shadow-sm" : "bg-black/50 border-white/10 text-white"}`}>
               <div className={`flex items-center justify-between mb-8 border-b pb-4 ${isLight ? "border-slate-200" : "border-white/5"}`}>
               
                   {(tipoTurno === 'locacao' ? [
                      { key: 'responsavel', label: '1. Responsável', emoji: '👤' },
                      { key: 'evento', label: '2. Horários', emoji: '🏠' },
                      { key: 'contratante', label: '3. Contratante', emoji: '🧑‍💼' },
                      { key: 'valores_locacao', label: '4. Valores & Sinal', emoji: '💵' },
                      { key: 'participantes', label: '5. Convidados', emoji: '👥' }
                   ] : [
                      { key: 'responsavel', label: '1. Responsável', emoji: '👤' },
                      { key: 'evento', label: '2. Evento', emoji: '📅' },
                      { key: 'valor_inicial', label: '3. Valor Inicial', emoji: '💵' },
                      { key: 'estoque', label: '4. Estoque', emoji: '📦' }
                   ]).map((stepItem, idx, allSteps) => {
                      const currentIdx = allSteps.findIndex(s => s.key === stepAbertura);
                      const isPassed = currentIdx >= idx;
                      const isCurrent = stepAbertura === stepItem.key;
                     return (
                        <div key={stepItem.key} className="flex flex-col items-center gap-1 shrink-0">
                           <div className={`w-8 h-8 rounded-full flex items-center justify-center font-oswald text-xs font-bold transition-all ${isCurrent ? 'bg-[#d10a0a] text-white font-extrabold ring-4 ring-[#d10a0a]/20 scale-110' : isPassed ? 'bg-green-500 text-white' : 'bg-[#0f0f0f] border border-white/20 text-gray-400'}`}>
                              {isPassed && !isCurrent ? '✓' : idx + 1}
                           </div>
                           <span className={`text-[10px] md:text-xs font-oswald uppercase tracking-wider ${isCurrent ? 'text-[#d10a0a] font-bold' : isPassed ? 'text-green-500' : 'text-gray-500'}`}>
                              {stepItem.label.split('. ')[1]}
                           </span>
                        </div>
                     );
                  })}
               </div>

               {/* PASSO 1 - RESPONSÁVEL */}
               {stepAbertura === 'responsavel' && (
                  <div className="animate-fadeIn">
                     <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a] uppercase mb-4 flex items-center gap-2">
                        <span>👤</span> Escolha o Responsável pelo Caixa
                     </h3>
                     <p className={`font-barlow text-sm mb-6 ${isLight ? "text-slate-600" : "text-gray-400"}`}>Selecione o operador responsável pelo turno atual.</p>

                     <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {funcionarios.map(f => {
                          const mNome = cleanNameText(f.name || f.nome || 'Desconhecido');
                          return (
                            <button 
                               key={f.id}
                               onClick={() => setFuncionario(mNome)}
                               className={`border p-4 rounded font-oswald uppercase tracking-widest transition-all text-sm flex flex-col items-center justify-center gap-2 ${funcionario === mNome ? 'border-[#d10a0a] bg-[#d10a0a]/15 text-[#d10a0a] font-bold shadow-[0_0_15px_rgba(242,34,136,0.1)]' : (isLight ? 'border-2 border-[#d10a0a]/30 text-slate-800 bg-white hover:bg-indigo-50/50 hover:border-[#d10a0a]' : 'border-white/10 text-white bg-black/45 hover:bg-white/5 hover:border-gray-500')}`}
                            >
                               <span>{mNome}</span>
                            </button>
                          );
                        })}
                     </div>

                     <div className="flex justify-end gap-3 mt-8 border-t border-white/10 pt-4">
                        <button
                           onClick={() => {
                              if (!funcionario) {
                                 alert("Por favor, selecione o responsável!");
                                 return;
                              }
                              setStepAbertura('evento');
                           }}
                           className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded transition-colors flex items-center gap-2 cursor-pointer shadow-md"
                        >
                           Continuar <ArrowRight size={16} />
                        </button>
                     </div>
                  </div>
               )}

               {/* PASSO 2 - EVENTO OU LOCAÇÃO */}
               {stepAbertura === 'evento' && (
                  <div className="animate-fadeIn">
                     {/* SELETOR DE MODALIDADE DE TURNO */}
                     <div className={`flex p-1.5 rounded-lg border mb-6 gap-2 ${isLight ? "bg-slate-100 border-slate-200" : "bg-[#0a0a0a] border-white/10"}`}>
                        <button
                           type="button"
                           onClick={() => setTipoTurno('evento')}
                           className={`flex-1 py-3 px-4 rounded font-oswald uppercase tracking-wider text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all ${tipoTurno === 'evento' ? 'bg-[#d10a0a] text-white shadow-md' : (isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200' : 'text-gray-400 hover:text-white hover:bg-white/5')}`}
                        >
                           <CalendarBlank size={18} />
                           <span>Evento do Clube (Qua - Dom)</span>
                        </button>
                        <button
                           type="button"
                           onClick={() => {
                              setTipoTurno('locacao');
                              if (!locacaoNome) setLocacaoNome('Locação Privada do Espaço');
                           }}
                           className={`flex-1 py-3 px-4 rounded font-oswald uppercase tracking-wider text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all ${tipoTurno === 'locacao' ? 'bg-[#d10a0a] text-white shadow-md' : (isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200' : 'text-gray-400 hover:text-white hover:bg-white/5')}`}
                        >
                           <House size={18} />
                           <span>Locação do Espaço (Privado)</span>
                        </button>
                     </div>

                     {tipoTurno === 'evento' ? (
                        <>
                           <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a] uppercase mb-4 flex items-center gap-2">
                              <span>📅</span> Selecione o Evento do Turno
                           </h3>
                           <p className="font-barlow text-gray-400 text-sm mb-6">Defina o evento e a edição/data correspondente para realizar as vendas.</p>

                           <div className="mb-6">
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Filtrar por dia da semana</label>
                              <div className="grid grid-cols-5 gap-2 mb-6">
                                 {[
                                   { id: 3, label: 'Qua' },
                                   { id: 4, label: 'Qui' },
                                   { id: 5, label: 'Sex' },
                                   { id: 6, label: 'Sáb' },
                                   { id: 0, label: 'Dom' }
                                 ].map(d => (
                                    <button
                                       key={d.id}
                                       type="button"
                                       onClick={() => { setDiaSemanaSelecionado(d.id); }}
                                       className={`p-2 rounded border font-oswald uppercase tracking-widest text-xs transition-colors ${diaSemanaSelecionado === d.id ? 'bg-[#d10a0a] text-white border-[#d10a0a] font-bold' : (isLight ? 'bg-slate-100 text-slate-700 border-slate-300 hover:border-slate-400' : 'bg-[#0a0a0a] text-white border-white/10 hover:border-gray-400')}`}
                                    >
                                       {d.label}
                                    </button>
                                 ))}
                              </div>

                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Eventos de {evtDayStr.toLowerCase()} *</label>

                              {/* Grid com dois boxes por linha mantido, estilo negativo clean de duas cores */}
                              {eventosDoDiaOrdenados.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-2 custom-scrollbar">
                                  {eventosDoDiaOrdenados.map(evt => {
                                     const cleanTitle = cleanEventTitle(evt.title);
                                     const isSelected = eventoSelecionado === evt.id;
                                     const isToday = evt.targetDate === dataAberturaBase;

                                     // Linha de contorno no evento do dia (abertura do caixa) ou no evento selecionado
                                     const hasHighlightBorder = isToday || isSelected;

                                     return (
                                        <button 
                                          key={evt.id} 
                                          type="button"
                                          onClick={() => handleSelectEventoCard(evt)}
                                          className={`p-3.5 rounded-lg flex items-center justify-between transition-all text-left relative cursor-pointer ${
                                             hasHighlightBorder
                                                ? 'border-2 border-[#d10a0a] bg-[#0a0a0a] text-white shadow-md'
                                                : 'border border-white/10 bg-[#0a0a0a] text-white hover:border-white/30 hover:bg-white/5'
                                          }`}
                                        >
                                           <div className="flex items-center gap-3 min-w-0">
                                              <span className="text-2xl shrink-0">{evt.emoji || '📅'}</span>
                                              <div className="flex flex-col min-w-0">
                                                 <span className={`font-oswald uppercase tracking-wider text-base md:text-lg font-bold truncate ${isLight ? "text-slate-900" : "text-white"}`}>

                                                    {cleanTitle}
                                                 </span>
                                                 {evt.tag && (
                                                    <span className="text-xs font-oswald uppercase tracking-wider text-gray-400 mt-0.5 truncate">
                                                       {evt.tag}
                                                    </span>
                                                 )}
                                              </div>
                                           </div>
                                        </button>
                                     );
                                  })}
                                </div>
                              ) : (
                                <div className={`p-6 text-center text-xs font-barlow border rounded-lg ${isLight ? "border-slate-200 bg-white text-slate-600" : "border-white/10 bg-[#0a0a0a] text-gray-400"}`}>

                                   Nenhum evento cadastrado para {evtDayStr}.
                                </div>
                              )}

                              {/* SELETOR DAS 4 PRÓXIMAS DATAS DO EVENTO SELECIONADO - CLEAN, SEM TAG REPETIDA */}
                              {(() => {
                                 const selectedEvtObj = eventos.find(e => e.id === eventoSelecionado);
                                 if (!selectedEvtObj || eventosDoDiaOrdenados.length === 0) return null;
                                 const cleanTitle = cleanEventTitle(selectedEvtObj.title || '');
                                 const upcomingDates = getUpcomingDatesForEvent(selectedEvtObj, diaSemanaSelecionado, dataAberturaBase);

                                 return (
                                    <div className={`mt-5 p-4 rounded-lg border ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#0a0a0a] border-white/10"}`}>

                                       <div className="mb-3">
                                          <label className="font-oswald uppercase tracking-widest text-xs text-gray-300 font-bold flex items-center gap-2">
                                             <span>🗓️</span> Próximas Datas de <span className={isLight ? "text-slate-900" : "text-white"}>{cleanTitle}</span>
                                          </label>
                                       </div>

                                       <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                                          {upcomingDates.map(d => {
                                             const isSelected = dataEdicaoEvento === d;
                                             const isToday = d === dataAberturaBase;
                                             const dFmt = formatDateBR(d);

                                             return (
                                                <button
                                                   key={d}
                                                   type="button"
                                                   onClick={() => handleSelectDataEdicao(d)}
                                                   className={`p-3 rounded-lg border text-center transition-all flex flex-col items-center justify-center cursor-pointer ${
                                                      isSelected
                                                         ? 'bg-[#d10a0a] text-white border-[#d10a0a] font-black shadow-md'
                                                         : isToday
                                                         ? 'bg-black text-white border-2 border-[#d10a0a] font-bold'
                                                         : 'bg-[#0a0a0a] text-white border-white/10 hover:border-white/30 hover:bg-white/5'
                                                   }`}
                                                >
                                                   <span className="font-oswald text-sm uppercase tracking-wider flex items-center gap-1.5 font-bold">
                                                      {dFmt}
                                                      {isToday && (
                                                         <span className={`text-[10px] px-1.5 py-0.2 rounded font-black uppercase ${
                                                            isSelected ? 'bg-white text-[#d10a0a]' : 'bg-[#d10a0a] text-white'
                                                         }`}>
                                                            Hoje
                                                         </span>
                                                      )}
                                                   </span>
                                                </button>
                                             );
                                          })}
                                       </div>
                                    </div>
                                 );
                              })()}
                           </div>
                        </>
                     ) : (
                                                 /* MODO LOCAÇÃO DO ESPAÇO - SELEÇÃO DO TIPO E HORÁRIOS */
                         <div className="space-y-6">
                            <div>
                               <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a] uppercase mb-1 flex items-center gap-2">
                                  <House size={22} /> Selecione o Tipo de Locação
                               </h3>
                               <p className="font-barlow text-gray-400 text-sm">
                                  Escolha uma das modalidades cadastradas na página de locação. Os valores, duração e capacidade serão preenchidos automaticamente.
                               </p>
                            </div>

                            {/* 1. SELETOR DOS TIPOS DE LOCAÇÃO CADASTRADOS */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                               {tiposLocacaoDisponiveis.map((tipo: any) => {
                                  const isSel = tipoLocacaoSelecionadoId === tipo.id;
                                  return (
                                     <button
                                        key={tipo.id}
                                        type="button"
                                        onClick={() => handleSelecionarTipoLocacao(tipo)}
                                        className={`p-4 rounded-lg border text-left transition-all flex flex-col justify-between gap-3 ${
                                           isSel 
                                              ? 'border-[#d10a0a] bg-[#d10a0a]/15 ring-2 ring-[#d10a0a]/40 shadow-lg' 
                                              : (isLight ? 'border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50 text-slate-800 shadow-sm' : 'border-white/10 bg-black/40 hover:border-gray-500 hover:bg-white/5')
                                        }`}
                                     >
                                        <div className="flex items-start justify-between w-full">
                                           <div className="flex items-center gap-3">
                                              <div className={`p-2.5 rounded ${isSel ? 'bg-[#d10a0a] text-white' : 'bg-white/10 text-white'}`}>
                                                 {tipo.id.includes('gravacao') ? <VideoCamera size={22} /> :
                                                  tipo.id.includes('prive') ? <LockKey size={22} /> :
                                                  tipo.id.includes('festa') ? <UsersThree size={22} /> :
                                                  <Handshake size={22} />}
                                              </div>
                                              <div>
                                                 <span className={`font-oswald text-base font-bold uppercase block ${isLight ? "text-slate-900" : "text-white"}`}>

                                                    {tipo.nome}
                                                 </span>
                                                 <span className="text-[11px] text-gray-400 font-barlow">
                                                    {tipo.categoria}
                                                 </span>
                                              </div>
                                           </div>
                                           <span className={`text-[10px] font-oswald uppercase px-2 py-0.5 rounded font-bold ${
                                              isSel ? 'bg-[#d10a0a] text-white' : 'bg-white/10 text-gray-400'
                                           }`}>
                                              {isSel ? '✓ Selecionado' : 'Selecionar'}
                                           </span>
                                        </div>

                                        <div className={`grid grid-cols-3 gap-2 p-2.5 rounded border text-center w-full ${isLight ? "bg-slate-100 border-slate-200" : "bg-black/50 border-white/5"}`}>

                                           <div>
                                              <span className="text-[10px] font-barlow text-gray-500 block uppercase">Valor Base</span>
                                              <span className="font-oswald text-xs font-bold text-[#d10a0a]">{tipo.valorDesc}</span>
                                           </div>
                                           <div>
                                              <span className="text-[10px] font-barlow text-gray-500 block uppercase">Duração</span>
                                              <span className="font-oswald text-xs font-bold text-white">{tipo.duracaoHoras} Horas</span>
                                           </div>
                                           <div>
                                              <span className="text-[10px] font-barlow text-gray-500 block uppercase">Capacidade</span>
                                              <span className="font-oswald text-xs font-bold text-green-400">Até {tipo.capacidadeBase} pess.</span>
                                           </div>
                                        </div>

                                        {tipo.valorPessoaExtra > 0 && (
                                           <p className="text-[11px] font-barlow text-amber-300/90 leading-tight">
                                              ⚡ Participante adicional: + R$ {tipo.valorPessoaExtra},00 por pessoa além de {tipo.capacidadeBase} integrantes
                                           </p>
                                        )}
                                     </button>
                                  );
                               })}
                            </div>

                            {/* 2. DATA E HORÁRIO DE INÍCIO */}
                            <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg border ${isLight ? "bg-slate-50 border-slate-200" : "bg-black/40 border-white/10"}`}>

                               <div>
                                  <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                     Data da Locação *
                                  </label>
                                  <input
                                     type="date"
                                     value={locacaoData}
                                     onChange={e => setLocacaoData(e.target.value)}
                                     className={`w-full p-3 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                  />
                               </div>

                               <div>
                                  <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                     Horário de Início *
                                  </label>
                                  <input
                                     type="time"
                                     value={locacaoHorarioInicio}
                                     onChange={e => setLocacaoHorarioInicio(e.target.value)}
                                     className={`w-full p-3 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                  />
                               </div>
                            </div>

                            {/* 3. Previsão de Encerramento */}
                            <div className="bg-gradient-to-r from-[#d10a0a]/10 to-transparent border border-[#d10a0a]/30 p-4 rounded-lg flex items-center justify-between">
                               <div className="flex items-center gap-3">
                                  <Clock size={24} className="text-[#d10a0a]" />
                                  <div>
                                     <p className={`font-oswald text-sm uppercase tracking-wider font-bold ${isLight ? "text-slate-900" : "text-white"}`}>

                                        Modalidade: {locacaoNome} ({locacaoDuracaoHoras}h) → Início: {locacaoHorarioInicio} → Término Previsto: {calculateHorarioFim(locacaoHorarioInicio, locacaoDuracaoHoras)}
                                     </p>
                                     <p className="text-xs text-gray-400 font-barlow">
                                        Tolerância de 30 minutos após o término antes da contagem de horas extras.
                                     </p>
                                  </div>
                               </div>
                            </div>

                            {/* 4. Importar Solicitações do Site (Opcional) */}
                            {leadsLocacao.length > 0 && (
                               <div className="bg-[#0f0f0f] border border-white/10 p-4 rounded-lg">
                                  <div className="flex items-center justify-between mb-3">
                                     <label className="font-oswald text-xs uppercase tracking-wider text-[#d10a0a] flex items-center gap-2">
                                        <Clock size={16} /> Vincular Solicitação Recebida pelo Site (/locacao)
                                     </label>
                                     <span className="text-[11px] text-gray-400 font-barlow">
                                        {leadsLocacao.length} solicitação(ões) disponível(is)
                                     </span>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                                     {leadsLocacao.map(lead => {
                                        const isSelected = selectedLeadId === lead.id;
                                        const dtFmt = lead.reservationDate ? lead.reservationDate.split('-').reverse().join('/') : (lead.eventDate || 'Data a confirmar');
                                        return (
                                           <button
                                              key={lead.id}
                                              type="button"
                                              onClick={() => handleSelectLeadLocacao(isSelected ? '' : lead.id)}
                                              className={`text-left p-3 rounded border transition-all flex flex-col justify-between gap-1 ${isSelected ? 'border-[#d10a0a] bg-[#d10a0a]/15 ring-2 ring-[#d10a0a]/30' : 'border-white/10 bg-black/40 hover:border-gray-500'}`}
                                           >
                                              <div className="flex items-center justify-between">
                                                 <span className="font-oswald text-sm text-white font-bold uppercase">{lead.name || 'Sem Nome'}</span>
                                                 <span className={`text-[10px] font-oswald uppercase px-2 py-0.5 rounded ${isSelected ? 'bg-[#d10a0a] text-white font-bold' : 'bg-white/10 text-gray-400'}`}>
                                                    {isSelected ? '✓ Vinculado' : 'Vincular'}
                                                 </span>
                                              </div>
                                              <div className="text-xs font-barlow text-gray-400 flex items-center gap-3">
                                                 <span>📅 {dtFmt}</span>
                                                 {lead.reservationTime && <span>⏰ {lead.reservationTime}</span>}
                                              </div>
                                           </button>
                                        );
                                     })}
                                  </div>
                               </div>
                            )}
                         </div>
                      )}
                      <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                        <button
                           onClick={() => setStepAbertura('responsavel')}
                           className={`font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded transition-all flex items-center gap-2 border ${isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200" : "bg-white/10 text-white hover:bg-white/20 border-transparent"}`}
                        >
                           <ArrowLeft size={16} /> Voltar
                        </button>
                        <button
                           onClick={() => {
                              if (tipoTurno === 'evento') {
                                  if (!eventoSelecionado) {
                                     alert("Selecione o evento!");
                                     return;
                                  }
                                  if (!dataEdicaoEvento) {
                                     setDataEdicaoEvento(dataAberturaBase);
                                  }
                                  setStepAbertura('valor_inicial');
                               } else {
                                  if (!locacaoNome.trim()) {
                                     alert("Por favor, informe o nome ou identificador da locação.");
                                     return;
                                  }
                                  if (!locacaoHorarioInicio) {
                                     alert("Por favor, informe o horário de início da locação.");
                                     return;
                                  }
                                  setStepAbertura('contratante');
                               }
                           }}
                           className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded transition-colors flex items-center gap-2 cursor-pointer shadow-md"
                        >
                           Continuar <ArrowRight size={16} />
                        </button>
                     </div>
                  </div>
               )}

               {/* PASSO 3 - CONTRATANTE (EXCLUSIVO LOCAÇÃO) */}
               {stepAbertura === 'contratante' && (
                  <div className="animate-fadeIn space-y-6">
                     <div>
                        <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a] uppercase mb-1 flex items-center gap-2">
                           <span>🧑‍💼</span> 3. Contratante Responsável pela Locação
                        </h3>
                        <p className="font-barlow text-gray-400 text-sm">
                           Pesquise no banco de dados para importar o cadastro ou preencha as informações do contratante.
                        </p>
                     </div>

                     {/* Barra de Pesquisa no Banco (CRM & Leads) */}
                     <div className="bg-[#0f0f0f] border border-white/10 p-4 rounded-lg">
                        <label className="block font-oswald text-xs uppercase tracking-wider text-[#d10a0a] mb-2 flex items-center gap-2">
                           <MagnifyingGlass size={16} /> Pesquisar Contratante no Banco de Dados (CRM & Leads)
                        </label>
                        <div className="relative">
                           <input
                              type="text"
                              value={crmSearchContratante}
                              onChange={async (e) => {
                                 const val = e.target.value;
                                 setCrmSearchContratante(val);
                                 if (val.trim().length >= 2) {
                                    const res = await buscarClientesNoBanco(val);
                                    setCrmResultsContratante(res);
                                 } else {
                                    setCrmResultsContratante([]);
                                 }
                              }}
                              placeholder="Digite nome, telefone/whatsapp ou CPF para buscar..."
                              className={`w-full p-3 pl-10 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                           />
                           <MagnifyingGlass size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                           {loadingCrm && (
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-barlow text-gray-400 animate-pulse">
                                 Buscando...
                              </span>
                           )}
                        </div>

                        {/* Resultados da Busca */}
                        {crmResultsContratante.length > 0 && (
                           <div className="mt-2 bg-[#141414] border border-white/15 rounded-lg max-h-56 overflow-y-auto divide-y divide-white/5 custom-scrollbar">
                              {crmResultsContratante.map((cli) => (
                                 <button
                                    key={cli.id}
                                    type="button"
                                    onClick={() => handleSelectContratanteCrm(cli)}
                                    className="w-full text-left p-3 hover:bg-[#d10a0a]/15 transition-colors flex items-center justify-between group"
                                 >
                                    <div>
                                       <p className="font-oswald text-sm font-bold text-white group-hover:text-[#d10a0a] transition-colors">
                                          {cli.nomeCompleto}
                                       </p>
                                       <div className="flex items-center gap-3 text-xs text-gray-400 font-barlow">
                                          {cli.whatsapp && <span>📱 {cli.whatsapp}</span>}
                                          {cli.cpf && <span>🪪 CPF: {cli.cpf}</span>}
                                          {cli.email && <span>✉️ {cli.email}</span>}
                                       </div>
                                    </div>
                                    <span className="bg-[#d10a0a] text-white font-oswald text-[10px] uppercase font-bold px-2 py-1 rounded">
                                       Selecionar
                                    </span>
                                 </button>
                              ))}
                           </div>
                        )}
                     </div>

                     {/* Formulário com Informações para Completar ou Cadastrar */}
                     <div className="bg-black/40 p-5 rounded-lg border border-white/10 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                           <span className="font-oswald text-xs uppercase tracking-wider text-gray-300">
                              Dados do Contratante (Complete ou altere se necessário)
                           </span>
                           <span className="text-[11px] text-gray-500 font-barlow">
                              Nome e Sobrenome são obrigatórios (*). Preencha ao menos WhatsApp, E-mail ou CPF.
                           </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <div>
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 Primeiro Nome *
                              </label>
                              <input
                                 type="text"
                                 value={locacaoContratanteNome}
                                 onChange={e => setLocacaoContratanteNome(e.target.value)}
                                 placeholder="Primeiro Nome"
                                 className={`w-full p-3 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                              />
                           </div>

                           <div>
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 Sobrenome *
                              </label>
                              <input
                                 type="text"
                                 value={locacaoContratanteSobrenome}
                                 onChange={e => setLocacaoContratanteSobrenome(e.target.value)}
                                 placeholder="Sobrenome"
                                 className={`w-full p-3 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                              />
                           </div>

                           <div>
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 WhatsApp *
                              </label>
                              <input
                                 type="text"
                                 value={locacaoContratanteWhatsapp}
                                 onChange={e => setLocacaoContratanteWhatsapp(e.target.value)}
                                 placeholder="(11) 99999-9999"
                                 className={`w-full p-3 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                              />
                           </div>

                           <div>
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 CPF (Opcional)
                              </label>
                              <input
                                 type="text"
                                 value={locacaoContratanteCpf}
                                 onChange={e => setLocacaoContratanteCpf(e.target.value)}
                                 placeholder="000.000.000-00"
                                 className={`w-full p-3 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                              />
                           </div>

                           <div className="md:col-span-2">
                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                 E-mail (Opcional)
                              </label>
                              <input
                                 type="email"
                                 value={locacaoContratanteEmail}
                                 onChange={e => setLocacaoContratanteEmail(e.target.value)}
                                 placeholder="cliente@email.com"
                                 className={`w-full p-3 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                              />
                           </div>
                        </div>
                     </div>

                                           {/* Resumo Financeiro & Condições da Locação */}
                      <div className="bg-[#0f0f0f] border border-white/10 p-5 rounded-lg space-y-4">
                         <div className="flex items-center justify-between border-b border-white/10 pb-3">
                            <h4 className="font-oswald text-base uppercase text-white font-bold flex items-center gap-2">
                               <CurrencyDollar size={20} className="text-[#d10a0a]" /> Valores, Sinal e Condições Financeiras
                            </h4>
                            <span className="text-xs font-oswald uppercase px-2.5 py-1 rounded bg-[#d10a0a]/15 text-[#d10a0a] font-bold border border-[#d10a0a]/30">
                               {locacaoNome || 'Locação'}
                            </span>
                         </div>

                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Valor Total Fechado */}
                            <div>
                               <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                  Valor Total da Locação *
                               </label>
                               <div className="relative">
                                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                  <input
                                     type="number"
                                     value={locacaoValorTotal}
                                     onChange={e => setLocacaoValorTotal(e.target.value)}
                                     placeholder="600,00"
                                     className={`w-full p-3 pl-10 rounded font-barlow font-bold text-lg focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                  />
                               </div>
                               <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Valor total acordado com o contratante</span>
                            </div>

                            {/* Sinal Já Pago */}
                            <div>
                               <div className="flex justify-between items-center mb-1">
                                  <label className="font-oswald uppercase tracking-widest text-xs text-gray-400">
                                     Sinal Já Pago (Entrada) *
                                  </label>
                                  <button
                                     type="button"
                                     onClick={() => {
                                        const tot = parseFloat(locacaoValorTotal || '0');
                                        if (tot > 0) setLocacaoSinalPago((tot * 0.5).toFixed(2));
                                     }}
                                     className="text-[10px] text-[#d10a0a] hover:underline font-oswald uppercase"
                                  >
                                     Preencher 50%
                                  </button>
                               </div>
                               <div className="relative">
                                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                  <input
                                     type="number"
                                     value={locacaoSinalPago}
                                     onChange={e => setLocacaoSinalPago(e.target.value)}
                                     placeholder="300,00"
                                     className={`w-full p-3 pl-10 rounded font-barlow font-bold text-lg focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                  />
                               </div>
                               <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Valor recebido antecipadamente</span>
                            </div>

                            {/* Forma de Pagamento do Sinal */}
                            <div>
                               <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                  Forma de Pagamento do Sinal *
                               </label>
                               <select
                                  value={locacaoMetodoSinal}
                                  onChange={e => setLocacaoMetodoSinal(e.target.value)}
                                  className={`w-full p-3 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                               >
                                  <option value="Pix">Pix (Recomendado)</option>
                                  <option value="Cartão de Crédito">Cartão de Crédito</option>
                                  <option value="Cartão de Débito">Cartão de Débito</option>
                                  <option value="Dinheiro">Dinheiro</option>
                                  <option value="Transferência Bancária">Transferência Bancária</option>
                               </select>
                               <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Aparece como sinal no fechamento</span>
                            </div>

                            {/* Saldo Restante a Cobrar */}
                            <div className="bg-black/50 border border-white/10 p-3 rounded flex flex-col justify-center">
                               <span className="text-xs font-oswald uppercase tracking-wider text-gray-400">Saldo Restante a Receber:</span>
                               <span className="text-2xl font-bold font-barlow text-green-400 mt-1">
                                  R$ {Math.max(0, (parseFloat(locacaoValorTotal || '0') - parseFloat(locacaoSinalPago || '0'))).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                               <span className="text-[11px] text-gray-500 font-barlow">A ser cobrado no fechamento da locação</span>
                            </div>

                            {/* Troco em Gaveta */}
                            <div>
                               <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                  Troco em Dinheiro no Caixa (Opcional)
                               </label>
                               <div className="relative">
                                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                  <input
                                     type="number"
                                     value={valorInicial}
                                     onChange={e => setValorInicial(e.target.value)}
                                     placeholder="0,00"
                                     className={`w-full p-3 pl-10 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                  />
                               </div>
                               <span className="text-[10px] text-gray-500 font-barlow mt-1 block">Dinheiro inicial para troco no bar durante a locação</span>
                            </div>

                            {/* Regras e Cotas de Participantes */}
                            <div className="bg-black/40 border border-white/10 p-3 rounded flex flex-col justify-center">
                               <span className="text-xs font-oswald uppercase tracking-wider text-[#d10a0a] font-bold mb-1">Regras de Comandas da Locação:</span>
                               <ul className="text-xs font-barlow text-gray-300 space-y-1">
                                  <li>• Cota inclusa: até <strong className="text-white">6 pessoas</strong> (entrada R$ 0,00 por comanda).</li>
                                  <li>• Convidado extra: <strong className="text-amber-400">+ R$ 150,00</strong> por pessoa além de 6 integrantes.</li>
                                  <li>• As comandas dos participantes são abertas diretamente no balcão de armários.</li>
                                </ul>
                            </div>
                         </div>
                      </div>

                      <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                         <button
                            type="button"
                            onClick={() => setStepAbertura('evento')}
                            className={`font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded transition-all flex items-center gap-2 border ${isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200" : "bg-white/10 text-white hover:bg-white/20 border-transparent"}`}
                         >
                            <ArrowLeft size={16} /> Voltar
                         </button>
                         <button
                            type="button"
                            onClick={handleAbrirCaixaLocacao}
                            className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-base uppercase px-8 py-3.5 rounded transition-colors flex items-center gap-3 shadow-lg cursor-pointer"
                         >
                            <Wallet size={20} /> Abrir Caixa de Locação
                         </button>
                      </div>
                   </div>
                )}

                {/* PASSO 3 - VALOR INICIAL (EXCLUSIVO EVENTO DO CLUBE) */}
               {stepAbertura === 'valor_inicial' && (
                  <div className="animate-fadeIn">
                     {tipoTurno === 'evento' ? (
                        <>
                           <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a] uppercase mb-4 flex items-center gap-2">
                              <span>💵</span> Defina o Saldo Inicial em Caixa
                           </h3>
                           <p className="font-barlow text-gray-400 text-sm mb-6">Com quanto em dinheiro (troco inicial) o caixa está iniciando as operações de hoje?</p>

                           <div className={`mb-6 p-6 rounded border ${isLight ? "bg-slate-50 border-slate-200" : "bg-black/35 border-white/5"}`}>

                              <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Dinheiro de Abertura *</label>
                              <div className="relative">
                                 <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-barlow text-lg">R$</span>
                                 <input 
                                   type="number" 
                                   value={valorInicial}
                                   onChange={e => setValorInicial(e.target.value)}
                                   placeholder="0,00"
                                   className={`w-full p-4 pl-12 font-barlow font-bold text-2xl focus:border-[#d10a0a] outline-none transition-colors border rounded ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                 />
                              </div>
                           </div>
                        </>
                     ) : (
                        /* VALORES DA LOCAÇÃO */
                        <div className="space-y-6">
                           <div>
                              <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a] uppercase mb-1 flex items-center gap-2">
                                 <CurrencyDollar size={22} /> Valores e Pagamento da Locação
                              </h3>
                              <p className="font-barlow text-gray-400 text-sm">
                                 Informe o valor total fechado, o sinal recebido na reserva e o método de pagamento utilizado.
                              </p>
                           </div>

                           <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 p-5 rounded-lg border ${isLight ? "bg-slate-50 border-slate-200" : "bg-black/40 border-white/10"}`}>

                              {/* Valor Total Fechado */}
                              <div>
                                 <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                    Valor Total da Locação *
                                 </label>
                                 <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                    <input
                                       type="number"
                                       value={locacaoValorTotal}
                                       onChange={e => setLocacaoValorTotal(e.target.value)}
                                       placeholder="600,00"
                                       className={`w-full p-3 pl-10 rounded font-barlow font-bold text-lg focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                    />
                                 </div>
                                 <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Ex: R$ 600,00 (6 pessoas x R$ 100)</span>
                              </div>

                              {/* Sinal Já Pago */}
                              <div>
                                 <div className="flex justify-between items-center mb-1">
                                    <label className="font-oswald uppercase tracking-widest text-xs text-gray-400">
                                       Sinal Já Pago (Entrada) *
                                    </label>
                                    <button
                                       type="button"
                                       onClick={() => {
                                          const tot = parseFloat(locacaoValorTotal || '0');
                                          if (tot > 0) setLocacaoSinalPago((tot * 0.5).toFixed(2));
                                       }}
                                       className="text-[10px] text-[#d10a0a] hover:underline font-oswald uppercase"
                                    >
                                       Preencher 50%
                                    </button>
                                 </div>
                                 <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                    <input
                                       type="number"
                                       value={locacaoSinalPago}
                                       onChange={e => setLocacaoSinalPago(e.target.value)}
                                       placeholder="300,00"
                                       className={`w-full p-3 pl-10 rounded font-barlow font-bold text-lg focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                    />
                                 </div>
                                 <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Geralmente 50% pago antecipadamente</span>
                              </div>

                              {/* Método de Pagamento do Sinal */}
                              <div>
                                 <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                    Forma de Pagamento do Sinal *
                                 </label>
                                 <select
                                    value={locacaoMetodoSinal}
                                    onChange={e => setLocacaoMetodoSinal(e.target.value)}
                                    className={`w-full p-3 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                 >
                                    <option value="Pix">Pix (Recomendado)</option>
                                    <option value="Cartão de Crédito">Cartão de Crédito</option>
                                    <option value="Cartão de Débito">Cartão de Débito</option>
                                    <option value="Dinheiro">Dinheiro</option>
                                    <option value="Transferência Bancária">Transferência Bancária</option>
                                 </select>
                                 <span className="text-[11px] text-gray-500 font-barlow mt-1 block">Será discriminado no relatório oficial de fechamento</span>
                              </div>

                              {/* Saldo Restante a Cobrar */}
                              <div className={`p-3 rounded border flex flex-col justify-center ${isLight ? "bg-white border-slate-200 shadow-sm" : "bg-[#0f0f0f] border-white/10"}`}>

                                 <span className="text-xs font-oswald uppercase tracking-wider text-gray-400">Saldo Restante da Locação:</span>
                                 <span className="text-xl font-bold font-barlow text-green-400 mt-1">
                                    R$ {Math.max(0, (parseFloat(locacaoValorTotal || '0') - parseFloat(locacaoSinalPago || '0'))).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                 </span>
                                 <span className="text-[11px] text-gray-500 font-barlow">A ser cobrado no fechamento do caixa</span>
                              </div>

                              {/* Taxa de Hora Extra */}
                              <div>
                                 <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                    Taxa de Hora Extra (por Pessoa)
                                 </label>
                                 <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                    <input
                                       type="number"
                                       value={locacaoTaxaHoraExtra}
                                       onChange={e => setLocacaoTaxaHoraExtra(Number(e.target.value) || 0)}
                                       className={`w-full p-3 pl-10 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                    />
                                 </div>
                                 <span className="text-[10px] text-gray-500 font-barlow mt-1 block">Regra: 30 min de tolerância; após 30 min, 1h cheia</span>
                              </div>

                              {/* Troco em Dinheiro no Caixa */}
                              <div>
                                 <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-1">
                                    Troco em Gaveta (Opcional)
                                 </label>
                                 <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-barlow font-bold text-sm">R$</span>
                                    <input
                                       type="number"
                                       value={valorInicial}
                                       onChange={e => setValorInicial(e.target.value)}
                                       placeholder="0,00"
                                       className={`w-full p-3 pl-10 rounded font-barlow text-sm focus:border-[#d10a0a] outline-none border ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-[#0a0a0a] border-white/20 text-white"}`}
                                    />
                                 </div>
                                 <span className="text-[10px] text-gray-500 font-barlow mt-1 block">Dinheiro inicial para troco no bar durante a locação</span>
                              </div>
                           </div>
                        </div>
                     )}

                     <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                        <button
                           onClick={() => setStepAbertura('evento')}
                           className={`font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded transition-all flex items-center gap-2 border ${isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200" : "bg-white/10 text-white hover:bg-white/20 border-transparent"}`}
                        >
                           <ArrowLeft size={16} /> Voltar
                        </button>
                        <button
                           onClick={() => {
                              if (tipoTurno === 'evento') {
                                 const parsed = parseFloat(valorInicial || '0');
                                 if (isNaN(parsed) || parsed < 0) {
                                    alert("Por favor, digite um valor monetário válido para o troco inicial.");
                                    return;
                                 }
                              } else {
                                 const tot = parseFloat(locacaoValorTotal || '0');
                                 if (isNaN(tot) || tot <= 0) {
                                    alert("Por favor, informe o valor total acordado para a locação.");
                                    return;
                                 }
                              }
                              setStepAbertura('estoque');
                           }}
                           className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded transition-colors flex items-center gap-2 cursor-pointer shadow-md"
                        >
                           Continuar <ArrowRight size={16} />
                        </button>
                     </div>
                  </div>
               )}

               {/* PASSO 4 - ESTOQUE (EVENTO NORMAL) OU PARTICIPANTES (LOCAÇÃO) */}
               {stepAbertura === 'estoque' && (
                  <div className="animate-fadeIn">
                           <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a] uppercase mb-4 flex items-center gap-2">
                              <span>📦</span> Verificação de Estoque Mínimo
                           </h3>
                           <p className="font-barlow text-gray-400 text-sm mb-4">
                              Antes de abrir o caixa, verifique os produtos críticos ou abaixo do estoque mínimo e atualize seu estoque rapidamente se necessário!
                           </p>

                           {/* Alerta de Produtos Críticos */}
                           {(() => {
                              const criticos = produtosDB.filter(p => (p.estoqueAtual || 0) <= (p.estoqueMinimo || 0));
                              if (criticos.length > 0) {
                                 return (
                                    <div className="bg-red-500/10 border border-red-500/30 p-4 rounded text-red-500 text-sm font-oswald flex items-start gap-3 mb-6 animate-pulse">
                                       <Warning size={20} className="shrink-0 mt-0.5" />
                                       <div>
                                          <p className="font-bold uppercase tracking-wide">ATENÇÃO: {criticos.length} PRODUTOS ABAIXO DO ESTOQUE MÍNIMO!</p>
                                          <p className="font-barlow text-gray-300 text-xs mt-1">Sugerimos reabastecer as geladeiras ou atualizar as quantidades abaixo para evitar furos de consumo durante o evento.</p>
                                       </div>
                                    </div>
                                 );
                              }
                              return (
                                 <div className="bg-green-500/10 border border-green-500/30 p-4 rounded text-green-500 text-sm font-oswald flex items-start gap-3 mb-6">
                                    <CheckCircle size={20} className="shrink-0 mt-0.5" />
                                    <div>
                                       <p className="font-bold uppercase tracking-wide">ESTOQUE PARCIALMENTE SEGURO!</p>
                                       <p className="font-barlow text-gray-300 text-xs mt-1">Nenhum produto está abaixo do limite mínimo recomendado no momento.</p>
                                    </div>
                                 </div>
                              );
                           })()}

                           {/* Barra de Busca e Filtro de Estoque */}
                           <div className="flex gap-3 mb-4">
                              <div className="relative flex-1">
                                 <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                                    <MagnifyingGlass size={16} />
                                 </span>
                                 <input 
                                    type="text"
                                    value={searchStockTerm}
                                    onChange={e => setSearchStockTerm(e.target.value)}
                                    placeholder="Pesquisar produto no estoque..."
                                    className={`w-full pl-9 pr-3 py-2 rounded text-xs outline-none border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900 placeholder-slate-400" : "bg-black/40 border-white/10 text-white"}`}
                                 />
                              </div>
                              <button
                                 type="button"
                                 onClick={() => setFilterLowStockOnly(!filterLowStockOnly)}
                                 className={`px-3 py-2 rounded text-xs font-oswald uppercase tracking-wider transition-colors border ${filterLowStockOnly ? 'bg-[#d10a0a]/20 border-[#d10a0a] text-[#d10a0a]' : 'bg-black/20 border-white/10 text-gray-400 hover:border-white/30'}`}
                              >
                                 {filterLowStockOnly ? '⚠️ Abaixo do Mínimo' : '📦 Todos os Produtos'}
                              </button>
                           </div>

                           <div className={`max-h-[250px] overflow-y-auto pr-2 custom-scrollbar border rounded ${isLight ? "bg-white border-slate-200" : "border-white/5 bg-black/30"}`}>

                              <table className="w-full text-left border-collapse">
                                 <thead>
                                    <tr className={`border-b text-[10px] uppercase font-oswald tracking-wider ${isLight ? "bg-slate-100 text-slate-700 border-slate-200" : "border-white/10 bg-black/50 text-gray-400"}`}>

                                       <th className="p-3">Nome</th>
                                       <th className="p-3 text-center">Mín</th>
                                       <th className="p-3 text-center">Atual</th>
                                       <th className="p-3 text-right">Ação Rápida</th>
                                    </tr>
                                 </thead>
                                 <tbody>
                                    {(() => {
                                       const listFiltered = produtosDB.filter(p => {
                                          const matchesSearch = p.nome?.toLowerCase().includes(searchStockTerm.toLowerCase());
                                          const isLow = (p.estoqueAtual || 0) <= (p.estoqueMinimo || 0);
                                          if (filterLowStockOnly) {
                                             return matchesSearch && (isLow || (p.estoqueAtual || 0) === 0);
                                          }
                                          return matchesSearch;
                                       });
                                       
                                       if (listFiltered.length === 0) {
                                          return (
                                             <tr>
                                                <td colSpan={4} className="p-6 text-center text-xs font-barlow text-gray-500">Nenhum produto para gerenciar nesta visualização.</td>
                                             </tr>
                                          );
                                       }

                                       return listFiltered.map(p => {
                                          const isCrit = (p.estoqueAtual || 0) <= (p.estoqueMinimo || 0);
                                          return (
                                             <tr key={p.id} className={`border-b text-xs transition-colors ${isLight ? "border-slate-100 hover:bg-slate-50 text-slate-800" : "border-white/5 hover:bg-white/[0.02] text-white"}`}>

                                                <td className="p-3">
                                                   <p className={`font-oswald font-medium ${isLight ? "text-slate-900" : "text-white"}`}>{p.nome}</p>
                                                   <p className="text-[10px] text-gray-500 font-barlow capitalize">{p.categoria || 'Geral'}</p>
                                                </td>
                                                <td className="p-3 text-center font-mono text-gray-400">
                                                   {p.estoqueMinimo || 0}
                                                </td>
                                                <td className="p-3 text-center font-mono font-bold">
                                                   <span className={`${isCrit ? 'text-red-500 bg-red-500/5 px-2 py-0.5 rounded border border-red-500/20' : 'text-green-500'}`}>
                                                      {p.estoqueAtual || 0}
                                                   </span>
                                                </td>
                                                <td className="p-3 text-right">
                                                   <div className="flex items-center justify-end gap-2">
                                                      <input 
                                                         type="number" 
                                                         disabled={savingEstoqueId === p.id}
                                                         defaultValue={p.estoqueAtual || 0}
                                                         id={`est-${p.id}`}
                                                         className={`w-20 rounded px-3 py-1.5 text-center font-mono text-sm border focus:border-[#d10a0a] ${isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black border-white/10 text-white"}`}
                                                      />
                                                      <button
                                                         type="button"
                                                         title="Salvar quantidade estoque"
                                                         disabled={savingEstoqueId === p.id}
                                                         onClick={() => {
                                                            const inp = document.getElementById(`est-${p.id}`) as HTMLInputElement;
                                                            if (inp) {
                                                               const valNum = parseInt(inp.value || '0');
                                                               handleUpdateEstoque(p.id, valNum);
                                                            }
                                                         }}
                                                         className="hidden p-1 px-2 border border-white/10 rounded hover:border-[#d10a0a] bg-[#0a0a0a] text-gray-400 hover:text-[#d10a0a] transition-colors items-center justify-center gap-1 shrink-0"
                                                      >
                                                         {savingEstoqueId === p.id ? (
                                                            <span className="text-[9px] font-barlow">...</span>
                                                         ) : (
                                                            <>
                                                               <FloppyDisk size={12} />
                                                               <span className="text-[10px] font-oswald uppercase tracking-wider">Salvar</span>
                                                            </>
                                                         )}
                                                      </button>
                                                   </div>
                                                </td>
                                             </tr>
                                          );
                                       });
                                    })()}
                                 </tbody>
                              </table>
                           </div>

                           <div className="flex justify-between gap-3 mt-8 border-t border-white/10 pt-4">
                              <button
                                 onClick={() => setStepAbertura('valor_inicial')}
                                 className={`font-oswald font-bold uppercase tracking-widest text-sm px-6 py-3 rounded transition-all flex items-center gap-2 border ${isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200" : "bg-white/10 text-white hover:bg-white/20 border-transparent"}`}
                              >
                                 <ArrowLeft size={16} /> Voltar
                              </button>
                              <button 
                                onClick={handleConfirmaAbertura}
                                className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-base uppercase px-8 py-3 rounded transition-colors flex items-center gap-3 shadow-md cursor-pointer"
                              >
                                <Wallet size={18} /> Abrir Caixa com Sucesso
                              </button>
                           </div>
                  </div>
               )}

           </div>

           {/* Painel Histórico de Fechamentos */}
           <div className="w-full max-w-7xl mx-auto flex flex-col gap-4 mt-6">
             <div className="flex justify-between items-center">
               <h3 className="font-oswald text-xl uppercase tracking-widest text-white flex items-center gap-2">
                 <Article size={24} className="text-[#d10a0a]" /> Histórico de Fechamentos
               </h3>
               <span className="text-xs font-barlow text-gray-400">
                 {recentCaixas.length} fechamentos recentes
               </span>
             </div>
             <div className={`border rounded overflow-x-auto shadow-sm transition-colors ${isLight ? "bg-white border-2 border-[#d10a0a]/40 text-slate-800" : "bg-[#111] border-white/10 text-white"}`}>
               <table className="w-full text-left border-collapse min-w-[800px]">
                 <thead>
                   <tr className={`border-b font-oswald text-xs uppercase tracking-widest ${isLight ? "border-slate-200 text-slate-500 bg-slate-50" : "border-white/10 text-gray-400 bg-black"}`}>
                     <th className="py-3.5 px-4 whitespace-nowrap">Data Fechamento</th>
                     <th className="py-3.5 px-4 whitespace-nowrap">Abertura</th>
                     <th className="py-3.5 px-4 whitespace-nowrap">Evento / Modalidade</th>
                     <th className="py-3.5 px-4 whitespace-nowrap text-right">Faturamento</th>
                     <th className="py-3.5 px-4 whitespace-nowrap">Responsável</th>
                     <th className="py-3.5 px-4 whitespace-nowrap text-center">Ação</th>
                   </tr>
                 </thead>
                 <tbody className="font-barlow text-sm text-gray-300">
                   {recentCaixas.length > 0 ? (
                     recentCaixas.map((f: any) => (
                       <tr
                         key={f.id}
                         className="border-b border-white/5 hover:bg-white/5 transition-colors"
                       >
                         <td className="py-3.5 px-4 whitespace-nowrap">
                           <span className="text-white font-medium">
                             {f.dataFechamento ? new Date(f.dataFechamento).toLocaleDateString("pt-BR") : "-"}
                           </span>{" "}
                           <span className="text-gray-400 text-xs">
                             {f.dataFechamento ? new Date(f.dataFechamento).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}
                           </span>
                         </td>
                         <td className="py-3.5 px-4 whitespace-nowrap">
                           <span className="text-gray-300">
                             {f.dataAbertura ? new Date(f.dataAbertura).toLocaleDateString("pt-BR") : "-"}
                           </span>{" "}
                           <span className="text-gray-500 text-xs">
                             {f.dataAbertura ? new Date(f.dataAbertura).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}
                           </span>
                         </td>
                         <td className="py-3.5 px-4 whitespace-nowrap font-medium text-white">
                           {(typeof f.evento === 'object' ? (f.evento?.title || f.evento?.nome || f.evento?.titulo) : f.evento) || (f.isLocacao ? `Locação: ${f.locacaoDetalhes?.tipoNome || 'Privada'}` : "Sem Evento")}
                         </td>
                         <td className="py-3.5 px-4 whitespace-nowrap text-right text-green-400 font-oswald font-bold text-base">
                           R$ {Number(f.faturamentoTotal !== undefined ? f.faturamentoTotal : (f.faturamentoLiquido !== undefined ? f.faturamentoLiquido : ((f.totalDinheiroSistema || 0) + (f.totalMaquininhaSistema || 0))) || 0).toFixed(2).replace(".", ",")}
                         </td>
                         <td className="py-3.5 px-4 whitespace-nowrap text-gray-300">
                           {f.funcionarioFechamento || f.funcionarioAbertura || f.operadorResponsavel || "Sistema"}
                         </td>
                         <td className="py-3.5 px-4 whitespace-nowrap text-center">
                           <button
                             onClick={() => generateFechamentoPDF(f)}
                             className="bg-white/5 hover:bg-[#d10a0a] hover:text-white border border-white/10 px-3 py-1.5 rounded text-red-400 font-oswald tracking-widest text-xs uppercase transition-all inline-flex items-center gap-1.5 cursor-pointer"
                           >
                             <Article size={14} /> Baixar PDF
                           </button>
                         </td>
                       </tr>
                     ))
                   ) : (
                     <tr>
                       <td colSpan={6} className="py-10 text-center text-gray-500">
                         Nenhum fechamento registrado.
                       </td>
                     </tr>
                   )}
                 </tbody>
               </table>
             </div>
           </div>
         </div>
       ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           {bloqueado && (
             <div className="col-span-full bg-indigo-500/10 border border-indigo-500/50 text-indigo-500 p-6 rounded flex items-center gap-4">
                <Warning size={40} />
                <div>
                   <h4 className="font-oswald md:font-alfa font-bold text-xl uppercase tracking-wider mb-1">Atenção: Caixa Aberto há mais de 24h!</h4>
                   <p className="font-barlow text-base text-indigo-200">Existe um caixa aberto há mais de 24 horas. Para continuar, feche o caixa atual e abra um novo caixa.</p>
                </div>
             </div>
           )}

           <div className={`border rounded p-6 shadow-sm transition-colors ${isLight ? "bg-white border-2 border-[#d10a0a]/40 text-slate-800" : "bg-black border-white/10 text-white"}`}>
             <h3 className={`font-oswald text-xl uppercase tracking-widest mb-6 border-b pb-2 flex items-center justify-between ${isLight ? "text-slate-900 border-slate-200" : "text-white border-white/10"}`}>
                Informações do Caixa Aberto
                <span className={`text-xs ml-4 font-bold ${alertaEvento === 'passou' ? (isLight ? 'text-rose-700' : 'text-red-500') : alertaEvento === '1hora' ? (isLight ? 'text-amber-700' : 'text-indigo-500') : (isLight ? 'text-emerald-800' : 'text-green-500')}`}>{tempoFaltante}</span>
             </h3>
             <div className={`space-y-4 font-barlow text-lg ${isLight ? "text-slate-700" : "text-gray-300"}`}>
                <div className="flex flex-col border-b border-white/5 pb-2">
                  <span className={`font-oswald text-xs uppercase tracking-widest ${isLight ? "text-slate-700 font-bold" : "text-gray-500"}`}>Responsável</span>
                  <strong className={`text-xl uppercase font-oswald ${isLight ? "text-slate-900" : "text-white"}`}>{funcionarioAbertura}</strong>
                </div>
                <div className="flex flex-col border-b border-white/5 pb-2">
                  <span className={`font-oswald text-xs uppercase tracking-widest ${isLight ? "text-slate-700 font-bold" : "text-gray-500"}`}>Evento Vinculado</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className={`text-xl uppercase font-oswald ${isLight ? "text-slate-900" : "text-white"}`}>{eventoCaixa?.title}</strong>
                    {eventoCaixa?.edicaoTag && (
                      <span className={`font-oswald uppercase text-xs px-2 py-0.5 rounded font-black tracking-wider shadow-sm ${isLight ? "bg-purple-800 text-white font-bold shadow-sm" : "bg-purple-600 text-white"}`}>
                        {eventoCaixa.edicaoTag}
                      </span>
                    )}
                  </div>
                  {eventoCaixa && (
                     <div className="flex flex-col gap-1 mt-2">
                        {eventoCaixa.priceAdvance && <span className={`text-sm font-barlow ${isLight ? "text-slate-700 font-medium" : "text-gray-400"}`}>Antecipado: <strong className={isLight ? "text-slate-900 font-bold" : "text-white"}>R$ {Number(eventoCaixa.priceAdvance).toFixed(2).replace('.',',')}</strong></span>}
                        {eventoCaixa.priceDoor && <span className={`text-sm font-barlow ${isLight ? "text-slate-700 font-medium" : "text-gray-400"}`}>Portaria: <strong className={isLight ? "text-slate-900 font-bold" : "text-white"}>R$ {Number(eventoCaixa.priceDoor).toFixed(2).replace('.',',')}</strong></span>}
                        {eventoCaixa.promo && <span className={`text-sm font-barlow px-2 py-1 rounded inline-block w-fit mt-1 font-bold ${isLight ? "bg-emerald-700 text-white font-bold shadow-sm" : "text-green-500 bg-green-500/10"}`}>{eventoCaixa.promo}</span>}
                     </div>
                  )}
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className={`font-oswald text-sm uppercase tracking-widest ${isLight ? "text-slate-700 font-bold" : "text-gray-500"}`}>Data Abertura</span>
                  <strong className={`text-sm ${isLight ? "text-slate-900" : "text-white"}`}>{horaAbertura?.toLocaleString('pt-BR')}</strong>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className={`font-oswald text-sm uppercase tracking-widest ${isLight ? "text-slate-700 font-bold" : "text-gray-500"}`}>Tempo Aberto</span>
                  <strong className={`text-sm ${isLight ? "text-slate-900" : "text-white"}`}>{tempoDecorrido}</strong>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-2">
                  <span className={`font-oswald text-sm uppercase tracking-widest ${isLight ? "text-slate-700 font-bold" : "text-gray-500"}`}>Valor Inicial</span>
                  <strong className={`text-sm font-bold ${isLight ? "text-emerald-800" : "text-green-500"}`}>R$ {valorInicialCaixa?.toFixed(2).replace('.', ',')}</strong>
                </div>
             </div>
           </div>

           <div className={`border rounded p-6 shadow-sm transition-colors ${isLight ? "bg-white border-2 border-[#d10a0a]/40 text-slate-800" : "bg-black border-white/10 text-white"}`}>
              <h3 className={`font-oswald text-xl uppercase tracking-widest mb-6 border-b pb-2 ${isLight ? "text-slate-900 border-slate-200" : "text-white border-white/10"}`}>Resumo em Tempo Real</h3>
              
              {(() => {
                 let dinheiro = 0;
                 let pix = 0;
                 let cartao = 0;
                 let recebido = 0;

                 comandasPagas.forEach(c => {
                    const v = Number(c.totalPago || 0);
                    recebido += v;
                    const fp = (c.formaPagamento || '').toLowerCase();
                    if (fp.includes('dinheiro')) dinheiro += v;
                    else if (fp.includes('pix')) pix += v;
                    else if (fp.includes('débito') || fp.includes('debito') || fp.includes('crédito') || fp.includes('credito')) cartao += v;
                 });

                 const valorAtualEmCaixa = (valorInicialCaixa || 0) + dinheiro;

                 return (
                  <div className={`space-y-4 font-barlow text-lg ${isLight ? "text-slate-700 font-medium" : "text-gray-300"}`}>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span>Troco Inicial:</span>
                      <strong className={isLight ? "text-slate-900" : "text-white"}>R$ {valorInicialCaixa?.toFixed(2).replace('.', ',')}</strong>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span>Total Dinheiro:</span>
                      <strong className={isLight ? "text-slate-900" : "text-white"}>R$ {dinheiro.toFixed(2).replace('.', ',')}</strong>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span>Total Pix:</span>
                      <strong className={isLight ? "text-slate-900" : "text-white"}>R$ {pix.toFixed(2).replace('.', ',')}</strong>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span>Total Cartões:</span>
                      <strong className={isLight ? "text-slate-900" : "text-white"}>R$ {cartao.toFixed(2).replace('.', ',')}</strong>
                    </div>
                    <div className={`flex justify-between border-b border-white/5 pb-2 font-bold ${isLight ? "text-emerald-800" : "text-green-400"}`}>
                      <span>Valor Atual na Gaveta:</span>
                      <strong className={isLight ? "text-emerald-800" : "text-green-400"}>R$ {valorAtualEmCaixa.toFixed(2).replace('.', ',')}</strong>
                    </div>
                    <div className="flex justify-between pt-2">
                      <span className={`font-bold font-oswald uppercase ${isLight ? "text-[#b83200]" : "text-[#d10a0a]"}`}>Total Recebido (Pagas):</span>
                      <strong className={`font-oswald md:font-alfa font-bold text-2xl ${isLight ? "text-[#b83200]" : "text-[#d10a0a]"}`}>R$ {recebido.toFixed(2).replace('.', ',')}</strong>
                    </div>
                  </div>
                 );
              })()}
           </div>
        </div>
      )}

      {showRelatorio && (
        <div className={`mt-8 rounded p-6 shadow-md mb-20 animate-fade-in border ${isLight ? "bg-white border-2 border-[#d10a0a]/40 text-slate-800 shadow-sm" : "bg-black border-white/10 text-white"}`}>

           <h3 className={`font-oswald md:font-alfa font-bold text-2xl uppercase tracking-widest mb-6 border-b pb-4 ${isLight ? "text-slate-900 border-slate-200" : "text-white border-white/10"}`}>

             Relatório de Fechamento da Noite
           </h3>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                 <h4 className="font-oswald text-lg text-[#d10a0a] uppercase tracking-widest mb-4">Por Pessoa/Armário</h4>
                 <div className={`p-4 rounded border max-h-[300px] overflow-y-auto ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#111] border-white/5"}`}>

                    {comandasPagas.map(c => (
                       <div key={c.id} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                          <span className={`font-barlow text-sm ${isLight ? "text-slate-900" : "text-white"}`}>
{c.clienteNome} <span className="text-gray-500 text-xs">(Armário {c.armarioNumero})</span></span>
                          <span className="font-oswald md:font-alfa font-bold text-green-500 text-sm">R$ {Number(c.totalPago || 0).toFixed(2).replace('.', ',')}</span>
                       </div>
                    ))}
                    {comandasPagas.length === 0 && <p className="text-gray-500 text-sm">Nenhuma comanda paga neste turno.</p>}
                 </div>
                 <div className={`flex justify-between mt-4 font-oswald md:font-alfa font-bold text-xl p-4 rounded ${isLight ? "bg-slate-100 text-slate-900" : "bg-white/5 text-white"}`}>

                   <span>Somatória</span>
                   <span className="text-green-500">R$ {comandasPagas.reduce((acc, c) => acc + Number(c.totalPago || 0), 0).toFixed(2).replace('.', ',')}</span>
                 </div>
              </div>

              <div>
                 <h4 className="font-oswald text-lg text-[#d10a0a] uppercase tracking-widest mb-4">Por Categoria / Serviços</h4>
                 <div className={`p-4 rounded border max-h-[300px] overflow-y-auto ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#111] border-white/5"}`}>

                    {(() => {
                       const ingressos: Record<string, {qtd: number, total: number}> = {};
                       const cats: Record<string, {qtd: number, total: number}> = {};
                       
                       comandasPagas.forEach(c => {
                          if (c.ingresso?.tipo && c.ingresso?.tipo !== 'site') {
                             const lbl = `Entrada ${c.ingresso.tipo}`;
                             if (!ingressos[lbl]) ingressos[lbl] = {qtd: 0, total: 0};
                             ingressos[lbl].qtd += 1;
                             ingressos[lbl].total += Number(c.ingresso.valor || 0);
                          }
                          (c.itens || []).forEach((item: any) => {
                             const cat = item.categoria || 'Geral';
                             if (!cats[cat]) cats[cat] = {qtd: 0, total: 0};
                             cats[cat].qtd += Number(item.qtd || 1);
                             cats[cat].total += Number(item.preco || 0) * Number(item.qtd || 1);
                          });
                       });

                       return (
                          <>
                            {Object.entries(ingressos).length > 0 && (
                               <>
                                 <div className="font-oswald text-gray-500 text-xs mb-2">Entradas Vendidas</div>
                                 {Object.entries(ingressos).map(([k, v]) => (
                                    <div key={k} className="flex justify-between items-center py-1">
                                       <span className={`font-barlow text-sm ${isLight ? "text-slate-900" : "text-white"}`}>
{k} <span className="text-gray-500 text-xs">x{v.qtd}</span></span>
                                       <span className="font-oswald md:font-alfa font-bold text-green-500 text-sm">R$ {v.total.toFixed(2).replace('.', ',')}</span>
                                    </div>
                                 ))}
                                 <div className="h-px bg-white/10 my-4" />
                               </>
                            )}
                            <div className="font-oswald text-gray-500 text-xs mb-2">Consumo</div>
                            {Object.entries(cats).map(([k, v]) => (
                               <div key={k} className="flex justify-between items-center py-1">
                                  <span className="font-barlow text-white text-sm capitalize">{k} <span className="text-gray-500 text-xs">x{v.qtd}</span></span>
                                  <span className="font-oswald md:font-alfa font-bold text-green-500 text-sm">R$ {v.total.toFixed(2).replace('.', ',')}</span>
                               </div>
                            ))}
                          </>
                       );
                    })()}
                 </div>
                 <div className="flex flex-col gap-4 mt-4 bg-white/5 p-4 rounded">
                   <div className="flex justify-between font-oswald md:font-alfa font-bold text-xl text-white">
                     <span className="text-sm pt-1">Confirmar e Finalizar Turno</span>
                     <button onClick={async () => {
                       try {
                          const coms: any[] = [];
                          let totalEntradas = 0;
                          let totalConsumo = 0;
                          let totalDescontos = 0;
                          let recebidoAntecipado = 0;
                          const fps: any = {};
                          const prods: any = {};

                          comandasPagas.forEach(c => {
                             let vEntrada = Number(c.ingresso?.valor || 0);
                             let tEntrada = c.ingresso?.tipo || "Balcão";
                             let isSite = false;
                             if (c.ingresso?.tipo === 'site') {
                                isSite = true;
                                vEntrada = Number(c.ingresso?.valor || 0); // Keep for showing in comanda
                                recebidoAntecipado += vEntrada;
                             } else if (vEntrada > 0) {
                                totalEntradas += vEntrada;
                             }

                             let vConsumo = 0;
                             (c.itens || []).forEach((item: any) => {
                                const iV = Number(item.preco || 0) * Number(item.qtd || 1);
                                vConsumo += iV;
                                totalConsumo += iV;

                                const cat = item.categoria || "Sem Categoria";
                                if (!prods[cat]) prods[cat] = [];
                                
                                const dbItem = produtosDB.find(p => p.nome === item.nome) || {};
                                const custoUnit = Number(dbItem.precoCusto || item.precoCusto || 0);

                                const existing = prods[cat].find((p:any) => p.produto === item.nome);
                                if (existing) {
                                   existing.quantidade += Number(item.qtd || 1);
                                   existing.valorVendido += iV;
                                   existing.custoTotal += custoUnit * Number(item.qtd || 1);
                                   existing.lucroEstimado = existing.valorVendido - existing.custoTotal;
                                } else {
                                   const custoTot = custoUnit * Number(item.qtd || 1);
                                   prods[cat].push({
                                      produto: item.nome,
                                      quantidade: Number(item.qtd || 1),
                                      valorVendido: iV,
                                      custoTotal: custoTot,
                                      lucroEstimado: iV - custoTot
                                   });
                                }
                             });

                             const desc = Number(c.desconto || 0);
                             totalDescontos += desc;

                             const timeIn = new Date(c.horaEntrada).getTime();
                             const timeOut = new Date(c.horaSaida).getTime();
                             const durMins = (timeOut - timeIn) / 60000;
                             const perm = `${Math.floor(durMins/60)}h ${Math.floor(durMins%60)}m`;

                             const isDivPg = c.formaPagamento === 'Dividido';
                             const cFps: any = {};
                             if (isDivPg && c.divisaoPagamento) {
                                c.divisaoPagamento.forEach((dp: any) => {
                                   const dV = Number(dp.valor || 0);
                                   cFps[dp.forma] = dV;
                                   if (!fps[dp.forma]) fps[dp.forma] = { qtd: 0, total: 0 };
                                   fps[dp.forma].qtd += 1;
                                   fps[dp.forma].total += dV;
                                });
                             } else {
                                const fName = isSite ? "Antecipado pelo site" : (c.formaPagamento || "Não informado");
                                const vFinal = Math.max(0, (vEntrada + vConsumo) - desc);
                                cFps[fName] = vFinal;
                                if (!fps[fName]) fps[fName] = { qtd: 0, total: 0 };
                                fps[fName].qtd += 1;
                                fps[fName].total += vFinal;
                             }

                             coms.push({
                                horaEntrada: c.horaEntrada,
                                horaSaida: c.horaSaida,
                                permanencia: perm,
                                clienteNome: c.clienteNome,
                                armario: c.armarioNumero,
                                tipoEntrada: tEntrada,
                                valorEntrada: vEntrada,
                                valorConsumo: vConsumo,
                                valorTotal: (vEntrada + vConsumo),
                                formasPagamento: cFps
                             });
                          });

                          let estLucro = 0;
                          Object.values(prods).forEach((catArr: any) => {
                             catArr.forEach((p: any) => {
                                estLucro += p.lucroEstimado;
                             });
                          });

                          const totalBruto = totalEntradas + totalConsumo + recebidoAntecipado;
                          const totalLiquido = totalBruto - totalDescontos;

                          const relatorio = {
                             dataAbertura: horaAbertura ? new Date(horaAbertura).toISOString() : null,
                             dataFechamento: new Date().toISOString(),
                             funcionarioAbertura: funcionarioAbertura || 'Desconhecido',
                             funcionarioFechamento: 'Operador Atual', // could come from auth if we had it
                             evento: eventoCaixa ? eventoCaixa.title : 'Sem evento',
                             valorInicial: Number(valorInicialCaixa) || 0,
                             
                             totalEntradas,
                             totalConsumoBar: totalConsumo,
                             faturamentoBruto: totalBruto,
                             totalDescontos,
                             faturamentoLiquido: totalLiquido,
                             recebidoAntecipado,
                             
                             ticketMedio: comandasPagas.length > 0 ? (totalLiquido / comandasPagas.length) : 0,
                             qtComandas: comandasPagas.length,
                             lucroEstimadoProdutos: estLucro,

                             formasPagamento: fps,
                             comandas: coms,
                             resumoProdutos: prods
                          };
                          
                          await addDoc(collection(db, 'caixas_fechados'), relatorio);
                          
                          // After saving, generate exports locally for immediate access!
                          generateFechamentoPDF(relatorio, true);
                          generateFechamentoExcel(relatorio, true);

                       } catch(e) {
                          console.error('Erro ao salvar caixa', e);
                          alert('Erro ao processar fechamento do caixa.');
                       }
                        if (!window.confirm("⚠️ CONFIRMAÇÃO DE ENCERRAMENTO:\n\nDeseja realmente ENCERRAR O CAIXA GLOBALMENTE no sistema?\n\nIsso fechará o caixa para todos os computadores e operadores em tempo real.")) {
                           return;
                        }
                        try {
                           const { doc, setDoc, getDocs, collection, query, where, updateDoc } = await import('firebase/firestore');
                           const dataFechamentoIso = new Date().toISOString();

                           // 1. Fechar todas as comandas pendentes como Crédito
                           try {
                              const snapP = await getDocs(query(collection(db, "comandas"), where("status", "in", ["aberta", "reservado", "reserva"])));
                              for (const cDoc of snapP.docs) {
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
                                    observacaoFechamento: "Fechada automaticamente no encerramento do caixa como Crédito"
                                 });
                              }
                           } catch (eComs) {
                              console.error('Erro ao fechar comandas pendentes no encerramento:', eComs);
                           }

                           // 2. Liberar armários do turno
                           try {
                              const snapA = await getDocs(collection(db, "pdv_armarios"));
                              const todayISO = new Date().toISOString().split('T')[0];
                              for (const aDoc of snapA.docs) {
                                 const aData = aDoc.data();
                                 if (aData.status !== 'livre') {
                                    if (aData.status === 'reservado' && aData.eventDate && aData.eventDate > todayISO) {
                                       continue;
                                    }
                                    await updateDoc(aDoc.ref, {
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
                                 }
                              }
                           } catch (eArms) {
                              console.error('Erro ao liberar armários no encerramento:', eArms);
                           }

                           await setDoc(doc(db, 'admin_config', 'pdv_caixa_atual'), {
                              aberto: false,
                              dataFechamento: dataFechamentoIso,
                              funcionarioFechamento: funcionarioAbertura || 'Operador Atual'
                           }, { merge: true });
                        } catch (errClose) {
                           console.error('Erro ao atualizar pdv_caixa_atual no fechamento:', errClose);
                        }
                        setShowRelatorio(false); 
                        onFecharCaixa(); 
                     }} className="bg-[#d10a0a] hover:bg-[#b00808] text-white transition-colors text-sm px-6 py-2 rounded uppercase font-bold cursor-pointer shadow-md">Encerrar e Confirmar Fechamento</button>
                   </div>
                 </div>
              </div>
           </div>
        </div>
      )}



    </div>
  );
}
