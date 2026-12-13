import React, { useState, useEffect } from 'react';
import { X, MagnifyingGlass, User, WhatsappLogo, EnvelopeSimple, IdentificationCard, Ticket, Storefront, Globe, Star, Tag, Cake, Crown, Percent, Target, ArrowsLeftRight, CheckCircle, Warning, UserCheck } from '@phosphor-icons/react';
import { collection, query, where, getDocs, getDoc, setDoc, doc, updateDoc, addDoc, arrayUnion, writeBatch } from 'firebase/firestore';
import { db } from '../../../lib/pdvDb';
import { ValidatedInput } from '../../../components/ValidatedInput';
import { validateName, validateSobrenome, validatePhone, formatPhone, validateEmail, validateCPF, formatName, formatCPF } from '../../../lib/validations';
import { arePhonesEquivalent, areCpfsEquivalent, areEmailsEquivalent, areNamesEquivalent, isAndersonProprietario, isStaffOrBlockedAdminContact, isVipVitalicio } from '../../../utils/crm';
import { getActiveReplayVip, isReplayUsableToday, getSaoPauloDayOfWeek, getSaoPauloHour, isReplayQualifyingDay } from '../../../utils/promocoes';

const checkIsVoucherExpired = (validityStr: string | undefined): boolean => {
  if (!validityStr || validityStr.trim() === '') return false;
  const valStr = String(validityStr).trim();
  let dateObj: Date | null = null;
  
  if (valStr.includes('/')) {
    const parts = valStr.split('/');
    if (parts.length === 3) {
      const d = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const y = parseInt(parts[2], 10);
      dateObj = new Date(y, m, d, 23, 59, 59);
    }
  } else if (valStr.includes('-')) {
    const parts = valStr.split('-');
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        dateObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), 23, 59, 59);
      } else {
        dateObj = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10), 23, 59, 59);
      }
    }
  }
  
  if (dateObj && !isNaN(dateObj.getTime())) {
    return dateObj.getTime() < Date.now();
  }
  return true; // Consider invalid/empty as expired/inactive
};

const cleanClientName = (name: string | undefined | null): string => {
  if (!name) return '';
  return name.replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDC00-\uDFFF])/g, '').trim();
};

const formatarDataCompra = (val: any): string => {
  if (!val) return 'Data não informada';
  try {
    let d: Date;
    if (val?.toDate && typeof val.toDate === 'function') {
      d = val.toDate();
    } else if (typeof val === 'string' && val.includes('/')) {
      return val;
    } else {
      d = new Date(val);
    }
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(val);
  }
};

export function PDVCrmSearchModal({ armario, onClose, onSuccess, eventoCaixa }: any) {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [view, setView] = useState<'search' | 'new' | 'ingresso' | 'confirm_client'>('search');
  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [clientVisitsCount, setClientVisitsCount] = useState<number | null>(null);
  const [clientVisits90Days, setClientVisits90Days] = useState<number>(0);
  const [hasStarVisits, setHasStarVisits] = useState<boolean>(false);
  const [isNewlyCreatedClient, setIsNewlyCreatedClient] = useState<boolean>(false);

  // New Client Form
  const [nome, setNome] = useState('');
  const [sobrenome, setSobrenome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [docType, setDocType] = useState('cpf');
  const [cpf, setCpf] = useState('');

  // Voucher Validation Form
  const [inputCodigoVoucher, setInputCodigoVoucher] = useState('');
  const [voucherValidado, setVoucherValidado] = useState(false);
  const [voucherError, setVoucherError] = useState('');

  // Ingresso Form
  const [tipoIngresso, setTipoIngresso] = useState('balcao'); // balcao, site, vip, promo
  const [openLocacaoCount, setOpenLocacaoCount] = useState<number>(0);

  useEffect(() => {
    if (eventoCaixa?.isLocacao) {
      setTipoIngresso('locacao');
      const fetchLocacaoComandas = async () => {
        try {
          const snap = await getDocs(query(collection(db, 'comandas'), where('status', '==', 'aberta')));
          setOpenLocacaoCount(snap.size);
        } catch (e) {
          console.error("Erro ao contar comandas abertas para locação:", e);
        }
      };
      fetchLocacaoComandas();
    }
  }, [eventoCaixa]);
  const [subTipoVip, setSubTipoVip] = useState('convidado');
  const [subTipoPromo, setSubTipoPromo] = useState('DESAFIO');
  const [codigoSite, setCodigoSite] = useState('');
  const [dataNasc, setDataNasc] = useState('');
  const [dbPromos, setDbPromos] = useState<any[]>([]);

  useEffect(() => {
    const fetchDbPromos = async () => {
      try {
        const snap = await getDocs(collection(db, 'promocoes'));
        if (!snap.empty) {
          setDbPromos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      } catch (e) {
        console.error("Erro ao buscar promoções do banco:", e);
      }
    };
    fetchDbPromos();
  }, []);
  
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);
  const [formErrors, setFormErrors] = useState<any>({});
  const [transferringField, setTransferringField] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [conflictModalMatch, setConflictModalMatch] = useState<{
    client: any;
    field: 'email' | 'whatsapp' | 'cpf' | 'nome';
    fieldLabel: string;
    conflictingValue?: string;
  } | null>(null);
  const [duplicateClientMatch, setDuplicateClientMatch] = useState<{
    client: any;
    field: 'email' | 'whatsapp' | 'cpf' | 'nome';
    fieldLabel: string;
    conflictingValue?: string;
  } | null>(null);

  const findExistingClient = async (
    emailVal: string, 
    phoneVal: string, 
    cpfVal: string, 
    nomeVal?: string,
    sobrenomeVal?: string,
    excludeId?: string
  ) => {
    const cleanE = emailVal ? emailVal.toLowerCase().trim() : '';
    const cleanP = phoneVal ? phoneVal.replace(/\D/g, '') : '';
    const cleanC = cpfVal ? cpfVal.replace(/\D/g, '') : '';
    
    // Regra do usuário: "É importante também que nome e sobrenome não tenha essa trava. Eu posso ter pessoas com nomes iguais e sobrenome diferente. Caso bata exatamente nome e sobrenome igual, aí ele também vai ser exibido para mim essa informação que já existe uma pessoa com aquele nome e sobrenome."
    const cleanFirst = (nomeVal || '').trim().toLowerCase();
    const cleanLast = (sobrenomeVal || '').trim().toLowerCase();
    const hasFullBoth = cleanFirst.length >= 2 && cleanLast.length >= 2;
    const cleanFullName = hasFullBoth ? `${cleanFirst} ${cleanLast}` : '';

    if (!cleanE && !cleanP && !cleanC && !cleanFullName) return null;

    try {
      // 1. Check in crm_contatos
      const snapCrm = await getDocs(collection(db, 'crm_contatos'));
      for (const d of snapCrm.docs) {
        if (excludeId && d.id === excludeId) continue;
        const data = d.data();
        const cEmail = (data.email || '').toLowerCase().trim();
        const cPhone = (data.whatsapp || data.telefone || '').replace(/\D/g, '');
        const cCpf = (data.documento || data.cpf || '').replace(/\D/g, '');
        const cFirst = (data.nome || '').trim().toLowerCase();
        const cLast = (data.sobrenome || '').trim().toLowerCase();
        const cFullName = `${cFirst} ${cLast}`.trim();

        // 1º: Validação dos 3 campos de autenticação principais
        if (cleanP && cPhone && arePhonesEquivalent(cleanP, cPhone)) {
          return {
            client: { id: d.id, name: `${data.nome || ''} ${data.sobrenome || ''}`.trim() || cleanP, ...data, source: 'crm_contatos' },
            field: 'whatsapp' as const,
            fieldLabel: 'WhatsApp',
            conflictingValue: phoneVal
          };
        }
        if (cleanE && cEmail && areEmailsEquivalent(cleanE, cEmail)) {
          return {
            client: { id: d.id, name: `${data.nome || ''} ${data.sobrenome || ''}`.trim() || cleanE, ...data, source: 'crm_contatos' },
            field: 'email' as const,
            fieldLabel: 'E-mail',
            conflictingValue: emailVal
          };
        }
        if (cleanC && cCpf && areCpfsEquivalent(cleanC, cCpf)) {
          return {
            client: { id: d.id, name: `${data.nome || ''} ${data.sobrenome || ''}`.trim() || cleanC, ...data, source: 'crm_contatos' },
            field: 'cpf' as const,
            fieldLabel: 'CPF',
            conflictingValue: cpfVal
          };
        }

        // 2º: Apenas acusa se e somente se Nome e Sobrenome baterem EXATAMENTE iguais
        if (hasFullBoth && (cleanFullName === cFullName || (cleanFirst === cFirst && cleanLast === cLast))) {
          return {
            client: { id: d.id, name: `${data.nome || ''} ${data.sobrenome || ''}`.trim(), ...data, source: 'crm_contatos' },
            field: 'nome' as const,
            fieldLabel: 'Nome e Sobrenome',
            conflictingValue: `${nomeVal} ${sobrenomeVal}`
          };
        }
      }

      // 2. Check in leads
      const snapLeads = await getDocs(collection(db, 'leads'));
      for (const d of snapLeads.docs) {
        if (excludeId && d.id === excludeId) continue;
        const data = d.data();
        const lEmail = (data.email || '').toLowerCase().trim();
        const lPhone = (data.whatsapp || data.phone || '').replace(/\D/g, '');
        const lCpf = (data.cpf || data.documento || '').replace(/\D/g, '');
        const lFullName = (data.name || '').trim().toLowerCase();

        if (cleanP && lPhone && arePhonesEquivalent(cleanP, lPhone)) {
          return {
            client: { id: d.id, name: data.name || cleanP, ...data, source: 'leads' },
            field: 'whatsapp' as const,
            fieldLabel: 'WhatsApp',
            conflictingValue: phoneVal
          };
        }
        if (cleanE && lEmail && areEmailsEquivalent(cleanE, lEmail)) {
          return {
            client: { id: d.id, name: data.name || cleanE, ...data, source: 'leads' },
            field: 'email' as const,
            fieldLabel: 'E-mail',
            conflictingValue: emailVal
          };
        }
        if (cleanC && lCpf && areCpfsEquivalent(cleanC, lCpf)) {
          return {
            client: { id: d.id, name: data.name || cleanC, ...data, source: 'leads' },
            field: 'cpf' as const,
            fieldLabel: 'CPF',
            conflictingValue: cpfVal
          };
        }
        if (hasFullBoth && cleanFullName === lFullName) {
          return {
            client: { id: d.id, name: data.name, ...data, source: 'leads' },
            field: 'nome' as const,
            fieldLabel: 'Nome e Sobrenome',
            conflictingValue: `${nomeVal} ${sobrenomeVal}`
          };
        }
      }
    } catch (e) {
      console.error("Erro ao verificar duplicidade de cliente:", e);
    }
    return null;
  };

  useEffect(() => {
    if (view !== 'new' && view !== 'confirm_client') {
      setDuplicateClientMatch(null);
      setConflictModalMatch(null);
    }
  }, [view]);

  const handleTransferAndCreateNewClient = async (match?: any) => {
    const targetMatch = match || conflictModalMatch || duplicateClientMatch;
    if (!targetMatch || !targetMatch.client) return;

    setTransferringField(true);
    try {
      const { client, field, fieldLabel } = targetMatch;
      const otherName = cleanClientName(client.name);
      const targetCol = client.source === 'crm_contatos' ? 'crm_contatos' : 'leads';

      // 1. Limpar no registro principal do outro cliente
      const updateData: any = { updatedAt: new Date().toISOString() };
      if (field === 'whatsapp') {
        updateData.whatsapp = '';
        if (targetCol === 'crm_contatos') updateData.telefone = '';
        if (targetCol === 'leads') updateData.phone = '';
      } else if (field === 'email') {
        updateData.email = '';
      } else if (field === 'cpf') {
        updateData.documento = '';
        updateData.cpf = '';
      }

      await updateDoc(doc(db, targetCol, client.id), updateData);

      // 2. Limpar qualquer registro duplicado/espelho em ambas collections
      const rawPhone = (whatsapp || '').replace(/\D/g, '');
      const rawEmail = (email || '').toLowerCase().trim();
      const rawCpf = (cpf || '').replace(/\D/g, '');

      try {
        if (field === 'whatsapp' && rawPhone) {
          const snapL = await getDocs(collection(db, 'leads'));
          for (const d of snapL.docs) {
            if (d.id === client.id) continue;
            const lPhone = (d.data().whatsapp || d.data().phone || '').replace(/\D/g, '');
            if (lPhone && arePhonesEquivalent(rawPhone, lPhone)) {
              await updateDoc(doc(db, 'leads', d.id), { whatsapp: '', phone: '', updatedAt: new Date().toISOString() });
            }
          }
          const snapC = await getDocs(collection(db, 'crm_contatos'));
          for (const d of snapC.docs) {
            if (d.id === client.id) continue;
            const cPhone = (d.data().whatsapp || d.data().telefone || '').replace(/\D/g, '');
            if (cPhone && arePhonesEquivalent(rawPhone, cPhone)) {
              await updateDoc(doc(db, 'crm_contatos', d.id), { whatsapp: '', telefone: '', updatedAt: new Date().toISOString() });
            }
          }
        } else if (field === 'email' && rawEmail) {
          const snapL = await getDocs(collection(db, 'leads'));
          for (const d of snapL.docs) {
            if (d.id === client.id) continue;
            const lEmail = (d.data().email || '').toLowerCase().trim();
            if (lEmail && areEmailsEquivalent(rawEmail, lEmail)) {
              await updateDoc(doc(db, 'leads', d.id), { email: '', updatedAt: new Date().toISOString() });
            }
          }
          const snapC = await getDocs(collection(db, 'crm_contatos'));
          for (const d of snapC.docs) {
            if (d.id === client.id) continue;
            const cEmail = (d.data().email || '').toLowerCase().trim();
            if (cEmail && areEmailsEquivalent(rawEmail, cEmail)) {
              await updateDoc(doc(db, 'crm_contatos', d.id), { email: '', updatedAt: new Date().toISOString() });
            }
          }
        } else if (field === 'cpf' && rawCpf) {
          const snapL = await getDocs(collection(db, 'leads'));
          for (const d of snapL.docs) {
            if (d.id === client.id) continue;
            const lCpf = (d.data().cpf || d.data().documento || '').replace(/\D/g, '');
            if (lCpf && areCpfsEquivalent(rawCpf, lCpf)) {
              await updateDoc(doc(db, 'leads', d.id), { cpf: '', documento: '', updatedAt: new Date().toISOString() });
            }
          }
          const snapC = await getDocs(collection(db, 'crm_contatos'));
          for (const d of snapC.docs) {
            if (d.id === client.id) continue;
            const cCpf = (d.data().documento || d.data().cpf || '').replace(/\D/g, '');
            if (cCpf && areCpfsEquivalent(rawCpf, cCpf)) {
              await updateDoc(doc(db, 'crm_contatos', d.id), { cpf: '', documento: '', updatedAt: new Date().toISOString() });
            }
          }
        }
      } catch (errMirror) {
        console.error("Erro ao limpar registros espelho de duplicidade:", errMirror);
      }

      setDuplicateClientMatch(null);
      setConflictModalMatch(null);
      setFormErrors({});

      // 3. Cadastrar o novo cliente com o dado desvinculado e avançar automaticamente
      if (view === 'confirm_client' && selectedClient) {
        await executeUpdateConfirmedClient();
      } else {
        await executeCreateClient();
      }
    } catch (err: any) {
      console.error("Erro ao transferir dado e cadastrar cliente:", err);
      alert("Erro ao transferir informação: " + (err.message || 'Tente novamente'));
    } finally {
      setTransferringField(false);
    }
  };

  const handleTransferDuplicateField = async (match?: any) => {
    await handleTransferAndCreateNewClient(match);
  };
  
  const [reservaInfo, setReservaInfo] = useState<{
    eventoNome?: string;
    compraId?: string;
    dataCompra?: string;
    dateStr?: string;
    eventDate?: string;
    adiamentosCount?: number;
    voucherConsumacao?: number;
    codigoConsumacao?: string;
    primeiroCadastro?: boolean;
    voucherConsumacaoUsado?: boolean;
  } | null>(null);
  const [extendingValidity, setExtendingValidity] = useState(false);
  const [cancelingReserva, setCancelingReserva] = useState(false);

  const fetchReservaDetails = async (code: string) => {
    if (!code) return;
    try {
      const qCode = query(collection(db, 'compras'), where('codigoIngresso', '==', code.trim()));
      const snapCode = await getDocs(qCode);
      let docSnap = snapCode.docs[0];

      if (!docSnap) {
        const directDoc = await getDoc(doc(db, 'compras', code.trim()));
        if (directDoc.exists()) {
          docSnap = directDoc;
        }
      }

      if (docSnap) {
        const cData = docSnap.data();
        const evName = cData.ingresso?.eventoNome || cData.eventoNome || cData.eventoId || cData.items?.title || (armario ? armario.eventoNome : '') || 'Reserva Antecipada';
        const vConsuma = Number(cData.voucherConsumacao || cData.creditoVoucher || (cData.primeiroCadastro ? 30 : 0) || 0);
        const codConsuma = cData.codigoConsumacao || (vConsuma > 0 ? `CONSUMA30-${code.trim()}` : '');
        setReservaInfo({
          eventoNome: evName,
          compraId: docSnap.id,
          dataCompra: cData.dataCompra || cData.createdAt || cData.timestamp || cData.date || cData.dateStr || '',
          dateStr: cData.dateStr || cData.date || cData.eventDate,
          eventDate: cData.eventDate || cData.dateStr,
          adiamentosCount: Number(cData.adiamentosCount || 0),
          voucherConsumacao: vConsuma,
          codigoConsumacao: codConsuma,
          primeiroCadastro: !!cData.primeiroCadastro,
          voucherConsumacaoUsado: !!cData.voucherConsumacaoUsado
        });
      } else if (armario && (armario.eventoNome || armario.eventoId)) {
        setReservaInfo({
          eventoNome: armario.eventoNome || armario.eventoId || 'Reserva Antecipada',
          dataCompra: armario.dataReserva || armario.createdAt || armario.dataCompra || armario.dateStr || '',
          adiamentosCount: 0
        });
      }
    } catch (err) {
      console.error("Erro ao buscar detalhes da reserva:", err);
    }
  };

  const handleExtenderValidade = async () => {
    if (!armario || armario.status !== 'reservado') return;
    const code = armario.codigoSite || armario.codigoVoucher || codigoSite;
    if (!code) {
      alert("Código de reserva não encontrado.");
      return;
    }

    if (!window.confirm("Deseja aplicar +7 dias de validade para esta reserva de armário? O ciclo de validade do ingresso será estendido por mais 7 dias.")) {
      return;
    }

    setExtendingValidity(true);
    try {
      const qCode = query(collection(db, 'compras'), where('codigoIngresso', '==', code.trim()));
      const snapCode = await getDocs(qCode);
      let compraRefDoc = snapCode.docs[0];

      if (!compraRefDoc) {
        const directDoc = await getDoc(doc(db, 'compras', code.trim()));
        if (directDoc.exists()) {
          compraRefDoc = directDoc;
        }
      }

      const todayStr = new Date().toISOString().split('T')[0];
      const todayBR = todayStr.split('-').reverse().join('/');

      if (compraRefDoc) {
        const currentData = compraRefDoc.data();
        const currentCount = Number(currentData.adiamentosCount || 0);
        const newCount = Math.max(0, currentCount - 7);

        await updateDoc(doc(db, 'compras', compraRefDoc.id), {
          adiamentosCount: newCount,
          expirado: false,
          usado: false,
          validadeEstendidaEm: new Date().toISOString(),
          observacao: `Validade renovada por +7 dias via Balcão PDV (${new Date().toLocaleDateString('pt-BR')})`
        });

        const armId = String(armario.numero || armario.id).padStart(3, '0');
        await updateDoc(doc(db, 'pdv_armarios', armId), {
          eventDate: todayBR
        });

        await addDoc(collection(db, 'pdv_logs'), {
          tipoAcao: 'renovacao_reserva',
          usuario: sessionStorage.getItem('adminUsername') || 'Balcão PDV',
          status: 'ativo',
          timestamp: new Date().toISOString(),
          detalhes: {
            armarioNumero: armario.numero,
            clienteNome: selectedClient?.name || armario.clienteNome,
            codigoSite: code,
            acao: '+7 dias de validade aplicados',
            novoAdiamentosCount: newCount
          }
        });

        setReservaInfo((prev: any) => ({
          ...prev,
          adiamentosCount: newCount
        }));

        alert("✅ Validade da reserva estendida com sucesso! Mais 7 dias adicionados ao ciclo.");
      } else {
        const armId = String(armario.numero || armario.id).padStart(3, '0');
        await updateDoc(doc(db, 'pdv_armarios', armId), {
          eventDate: todayBR
        });
        alert("✅ Validade da reserva estendida com sucesso em +7 dias!");
      }
    } catch (err: any) {
      console.error("Erro ao estender validade:", err);
      alert("Erro ao estender validade: " + err.message);
    } finally {
      setExtendingValidity(false);
    }
  };

  const handleDarBaixaReserva = async () => {
    if (!armario || armario.status !== 'reservado') return;
    const code = armario.codigoSite || armario.codigoVoucher || codigoSite;
    if (!window.confirm(`Deseja dar baixa neste ingresso antigo e liberar o Armário ${armario.numero}?`)) {
      return;
    }

    setCancelingReserva(true);
    try {
      const batch = writeBatch(db);
      const armId = String(armario.numero || armario.id).padStart(3, '0');
      batch.update(doc(db, 'pdv_armarios', armId), {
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

      if (code) {
        const qCode = query(collection(db, 'compras'), where('codigoIngresso', '==', code.trim()));
        const snapCode = await getDocs(qCode);
        snapCode.forEach(d => {
          batch.update(d.ref, {
            usado: true,
            dataBaixa: new Date().toISOString(),
            motivoBaixa: 'Baixa manual/antiga efetuada pelo balcão PDV'
          });
        });
      }

      await batch.commit();
      alert(`✅ Armário ${armario.numero} liberado e baixa concluída com sucesso!`);
      onClose();
    } catch (err: any) {
      console.error("Erro ao dar baixa na reserva:", err);
      alert("Erro ao dar baixa na reserva: " + err.message);
    } finally {
      setCancelingReserva(false);
    }
  };

  useEffect(() => {
    if (armario && armario.status === 'reservado') {
      const emailRes = armario.clienteEmail || '';
      const whatsappRes = armario.clienteWhatsapp || '';
      const clientName = cleanClientName(armario.clienteNome) || 'Cliente Reservado';

      const isMelhorClienteVip = !!(
        armario.isTop30Vip ||
        armario.subTipoVip === 'melhor_cliente' ||
        armario.subTipoIngresso === 'melhor_cliente' ||
        (armario.codigoSite && String(armario.codigoSite).startsWith('VIPENTRADA-')) ||
        (armario.eventoNome && String(armario.eventoNome).includes('Entrada VIP Cortesia'))
      );

      setSelectedClient({
        id: armario.clienteId || 'reservado_temp',
        name: clientName,
        whatsapp: whatsappRes,
        email: emailRes,
        cpf: armario.clienteCpf || '',
        isTop30Vip: isMelhorClienteVip,
        subTipoVip: isMelhorClienteVip ? 'melhor_cliente' : undefined
      });

      if (isMelhorClienteVip) {
        setTipoIngresso('vip');
        setSubTipoVip('melhor_cliente');
      } else {
        setTipoIngresso('site');
      }
      const code = armario.codigoSite || armario.codigoVoucher || '';
      setCodigoSite(code);
      
      const hasPhoneRes = !!(whatsappRes && whatsappRes.replace(/\D/g, '').length >= 10);
      const hasCpfRes = !!(armario.clienteCpf && (armario.clienteCpf.replace(/\D/g, '').length >= 11 || armario.clienteCpf.trim().length >= 4));

      if (hasPhoneRes || hasCpfRes) {
        setView('ingresso');
      } else {
        setView('confirm_client');
      }

      if (code) {
        fetchReservaDetails(code);
      } else if (armario.eventoNome) {
        setReservaInfo({ eventoNome: armario.eventoNome });
      }
    }
  }, [armario]);

  useEffect(() => {
    const fetchFullClientAndCheckVoucher = async () => {
      if (!selectedClient?.id || selectedClient.id === 'reservado_temp') return;
      
      let currentClientData = { ...selectedClient };
      let hasUpdates = false;
      
      if (!selectedClient.source || selectedClient.source === 'PDV' || !selectedClient.hasOwnProperty('codigoVoucher')) {
        try {
          const qs = await getDocs(query(collection(db, 'crm_contatos')));
          const matchedDoc = qs.docs.find(d => d.id === selectedClient.id);
          if (matchedDoc) {
            const data = matchedDoc.data();
            currentClientData = {
              ...currentClientData,
              codigoVoucher: data.codigoVoucher || '',
              validadeVoucher: data.validadeVoucher || data.validade || '',
              voucherStatus: data.voucherStatus || '',
              source: 'crm_contatos'
            };
            hasUpdates = true;
          }
        } catch (e) {
          console.error("Erro ao buscar detalhes adicionais do CRM no PDV:", e);
        }
      }

      if (currentClientData.codigoVoucher && currentClientData.voucherStatus !== 'Utilizado') {
        const isExpired = checkIsVoucherExpired(currentClientData.validadeVoucher);
        const expectedStatus = isExpired ? 'Inativo' : 'Ativo';
        
        if (currentClientData.voucherStatus !== expectedStatus) {
          currentClientData.voucherStatus = expectedStatus;
          hasUpdates = true;
          try {
            await updateDoc(doc(db, 'crm_contatos', currentClientData.id), {
              voucherStatus: expectedStatus
            });
            console.log(`[PDV Autocomplete] Auto-update voucherStatus of ${currentClientData.id} to ${expectedStatus}`);
          } catch (firestoreErr) {
            console.error("Erro ao gravar novo status do voucher no Firestore:", firestoreErr);
          }
        }
      }

      if (hasUpdates) {
        setSelectedClient(currentClientData);
      }

      // Contagem de visitas anteriores do cliente (total e últimos 90 dias)
      try {
        const pastComandasMap = new Map<string, any>();
        const addToMap = (snap: any) => {
          snap.forEach((d: any) => {
            if (!pastComandasMap.has(d.id)) {
              pastComandasMap.set(d.id, { id: d.id, ...d.data() });
            }
          });
        };

        const queriesList: any[] = [];
        if (currentClientData.id && currentClientData.id !== 'reservado_temp') {
          queriesList.push(getDocs(query(collection(db, 'comandas'), where('clienteId', '==', currentClientData.id))).then(addToMap).catch(() => {}));
        }
        const cleanE = (currentClientData.email || '').toLowerCase().trim();
        if (cleanE) {
          queriesList.push(getDocs(query(collection(db, 'comandas'), where('clienteEmail', '==', cleanE))).then(addToMap).catch(() => {}));
        }
        const cleanC = (currentClientData.cpf || currentClientData.documento || '').replace(/\D/g, '');
        if (cleanC && cleanC.length >= 11) {
          queriesList.push(getDocs(query(collection(db, 'comandas'), where('clienteCpf', '==', cleanC))).then(addToMap).catch(() => {}));
        }
        await Promise.all(queriesList);

        const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
        const nowMs = Date.now();
        let visitsLast90Days = 0;

        pastComandasMap.forEach((c) => {
          const dStr = c.horaEntrada || c.createdAt || c.data || c.horaSaida;
          if (dStr) {
            const t = new Date(dStr).getTime();
            if (!isNaN(t) && (nowMs - t) <= ninetyDaysMs) {
              visitsLast90Days++;
            }
          }
        });

        let histVisits = 0;
        (currentClientData.historico || []).forEach((h: any) => {
          const desc = (h.description || '').toLowerCase();
          if (desc.includes('importado via planilha pdv') || desc.includes('visita')) {
            histVisits++;
            if (h.date) {
              const t = new Date(h.date).getTime();
              if (!isNaN(t) && (nowMs - t) <= ninetyDaysMs) {
                visitsLast90Days++;
              }
            }
          }
        });

        const totalVisits = pastComandasMap.size + histVisits;
        setClientVisitsCount(totalVisits);
        setClientVisits90Days(visitsLast90Days);
        setHasStarVisits(visitsLast90Days >= 15);
      } catch (errVisits) {
        console.warn("[PDV] Erro ao calcular visitas do cliente:", errVisits);
      }
    };

    fetchFullClientAndCheckVoucher();
  }, [selectedClient?.id]);

  const getValorIngresso = () => {
    if (isVipVitalicio(selectedClient) || isVipVitalicio({ nome, sobrenome, email, whatsapp, cpf })) {
       return 0;
    }
    if (eventoCaixa?.isLocacao || tipoIngresso === 'locacao') {
       const capBase = Number(eventoCaixa?.capacidadeBase || eventoCaixa?.locacaoData?.capacidadeBase || 6);
       const valExtra = Number(eventoCaixa?.valorPessoaExtra || eventoCaixa?.locacaoData?.valorPessoaExtra || 150);
       if (openLocacaoCount < capBase) {
          return 0;
       }
       return valExtra;
    }
    let dateStr = new Date().toISOString().split('T')[0];
    if (eventoCaixa && eventoCaixa.date) {
       dateStr = eventoCaixa.date;
    }
    const [y, m, d] = dateStr.split('-');
    const evDate = new Date(Number(y), Number(m)-1, Number(d));
    const dayOfWeek = evDate.getDay();
    // 0=Dom, 3=Qua, 4=Qui, 5=Sex, 6=Sab
    
    const isSpecialDay = (dayOfWeek === 0 || dayOfWeek === 3 || dayOfWeek === 4);
    const isScatRaw = eventoCaixa?.title?.toLowerCase().includes('scat raw');

    const defaultDoor = isSpecialDay ? 60 : 70;
    const defaultAdvance = isSpecialDay ? 50 : 60;
    
    const configuredDoor = eventoCaixa?.priceDoor ? Number(eventoCaixa.priceDoor.toString().replace(',','.')) : null;
    const configuredAdvance = eventoCaixa?.priceAdvance ? Number(eventoCaixa.priceAdvance.toString().replace(',','.')) : null;

    if (tipoIngresso === 'balcao') {
       if (isScatRaw) return 100;
       return configuredDoor !== null ? configuredDoor : defaultDoor;
    }
    
    if (tipoIngresso === 'site') {
       if (isScatRaw) return 90;
       return configuredAdvance !== null ? configuredAdvance : defaultAdvance;
    }
    
    if (tipoIngresso === 'promo') {
       const cleanSub = (subTipoPromo || '').toUpperCase();
       const matchedPromo = (dbPromos || []).find((p: any) => (p.nome || '').toUpperCase() === cleanSub);
       if (matchedPromo && matchedPromo.valor !== undefined && matchedPromo.valor >= 0) {
          return Number(matchedPromo.valor);
       }
       if (cleanSub === 'REPLAY') return 0;
       if (cleanSub === 'NOVATOS') return 45;
       if (cleanSub === 'FIRST TIME' || cleanSub === '1ª HORA' || cleanSub === '1A_HORA') return 35;
       if (cleanSub === 'UPGRADE BOY' || cleanSub === 'DESAFIO DA NOITE' || cleanSub === 'DESAFIO' || cleanSub === 'INTERATIVO') return 0;
       if (cleanSub === 'VIP NIVER' || cleanSub === 'SEMANADA' || cleanSub === 'JUNTE E GANHE' || cleanSub === 'TOP MEMBRO') return 0;
       if (subTipoPromo === 'fidelidade') return 35;
       return configuredDoor !== null ? configuredDoor : defaultDoor;
    }
    
    return 0; // VIP
  };

  useEffect(() => {
    if (view !== 'search') return;
    const t = searchTerm.trim().toLowerCase();
    if (!t) {
       setSearchResults([]);
       setIsSearching(false);
       return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      const normalizePhone = (str: string | undefined): string => {
        if (!str) return '';
        return str.replace(/\D/g, '');
      };
  
      const normalizeEmail = (str: string | undefined): string => {
        if (!str) return '';
        return str.toLowerCase().trim();
      };
      
      try {
         const [qsLeads, qsCrm] = await Promise.all([
            getDocs(collection(db, 'leads')),
            getDocs(collection(db, 'crm_contatos'))
         ]);
  
         const leadsList = qsLeads.docs.map(d => {
            const data = d.data();
            return {
               id: d.id,
               name: data.name || '',
               whatsapp: data.whatsapp || '',
               email: data.email || '',
               cpf: data.cpf || data.documento || '',
               documento: data.documento || data.cpf || '',
               tags: data.tags || [],
               source: 'leads'
            };
         });
  
         const crmList = qsCrm.docs.map(d => {
            const data = d.data();
            const fullName = `${data.nome || ''} ${data.sobrenome || ''}`.trim() || 'Sem Nome';
            return {
               id: d.id,
               name: fullName,
               whatsapp: data.whatsapp || '',
               email: data.email || '',
               cpf: data.documento || data.cpf || '',
               documento: data.documento || data.cpf || '',
               tags: data.tags || [],
                codigoVoucher: data.codigoVoucher || '',
                validadeVoucher: data.validadeVoucher || data.validade || '',
                voucherStatus: data.voucherStatus || '',
                source: 'crm_contatos'
            };
         });
  
         const combined = [...leadsList, ...crmList];
  
         const filtered = combined.filter((item) => {
            return (item.name.toLowerCase().includes(t)) ||
                   (item.whatsapp && item.whatsapp.includes(t)) ||
                   (item.email && item.email.toLowerCase().includes(t)) ||
                   (item.cpf && item.cpf.includes(t)) ||
                   (item.documento && item.documento.includes(t));
         });
  
         const uniqueResults: any[] = [];
         for (const item of filtered) {
            const itemPhone = normalizePhone(item.whatsapp);
            const itemEmail = normalizeEmail(item.email);
            const itemCpf = normalizePhone(item.cpf);
  
            let isDup = false;
            for (const existing of uniqueResults) {
               const extPhone = normalizePhone(existing.whatsapp);
               const extEmail = normalizeEmail(existing.email);
               const extCpf = normalizePhone(existing.cpf);
  
               const matchPhone = itemPhone && extPhone && itemPhone === extPhone;
               const matchEmail = itemEmail && extEmail && itemEmail === extEmail;
               const matchCpf = itemCpf && extCpf && itemCpf === extCpf;
  
               if (matchPhone || matchEmail || matchCpf) {
                  isDup = true;
                  if (item.source === 'crm_contatos' && existing.source === 'leads') {
                     existing.id = item.id;
                     existing.name = item.name;
                     existing.whatsapp = item.whatsapp || existing.whatsapp;
                     existing.email = item.email || existing.email;
                     existing.cpf = item.cpf || existing.cpf;
                     existing.documento = item.documento || existing.documento;
                     existing.tags = Array.from(new Set([...(existing.tags || []), ...(item.tags || [])]));
                     (existing as any).codigoVoucher = (item as any).codigoVoucher || '';
                     (existing as any).validadeVoucher = (item as any).validadeVoucher || (item as any).validade || '';
                     (existing as any).voucherStatus = (item as any).voucherStatus || '';
                     existing.source = 'crm_contatos';
                  }
                  break;
               }
            }
  
            if (!isDup) {
               uniqueResults.push(item);
            }
         }
  
         setSearchResults(uniqueResults);
      } catch(err) {
         console.error("Erro na busca de clientes no PDV:", err);
      }
      setIsSearching(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm, view]);

  const handleSelectClient = async (cli: any) => {
    if (isStaffOrBlockedAdminContact(cli.name, cli.email, cli.whatsapp || cli.telefone || cli.phone, cli.cpf || cli.documento)) {
      alert("AÇÃO BLOQUEADA: Este contato pertence à lista de bloqueio do sistema (proprietário, barman ou dados administrativos da equipe). Não é permitido cadastrar cliente ou abrir comanda para contatos administrativos.");
      return;
    }

    // REGRA ESTRITA: Validar se o cliente já possui alguma comanda em aberto
    try {
      const openComandasQuery = query(
        collection(db, 'comandas'),
        where('status', '==', 'aberta')
      );
      const openComandasSnap = await getDocs(openComandasQuery);
      const targetName = (cli.name || `${cli.nome || ''} ${cli.sobrenome || ''}`).trim();
      const targetCpf = (cli.cpf || cli.documento || '').replace(/\D/g, '');
      const targetPhone = (cli.whatsapp || cli.telefone || cli.phone || '').replace(/\D/g, '');
      const targetEmail = (cli.email || '').trim().toLowerCase();

      for (const d of openComandasSnap.docs) {
        const c = d.data();
        const armNum = c.armarioNumero;
        const cNome = c.clienteNome || 'Cliente';

        if (cli.id && c.clienteId && c.clienteId === cli.id) {
          alert(`ERRO: O cliente "${cNome}" já possui a comanda aberta nº ${c.numeroComanda || d.id} no armário ${armNum}. Não é permitido abrir uma segunda comanda para o mesmo cliente enquanto a anterior estiver em aberto!`);
          return;
        }
        if (targetName && c.clienteNome && areNamesEquivalent(targetName, c.clienteNome)) {
          alert(`ERRO: Já existe uma comanda aberta (Ativa) no armário ${armNum} para o cliente "${cNome}". Não é permitido abrir uma segunda comanda com o mesmo nome enquanto a anterior estiver em aberto!`);
          return;
        }
        if (targetCpf && (c.clienteCpf || c.clienteDocumento) && areCpfsEquivalent(targetCpf, c.clienteCpf || c.clienteDocumento)) {
          alert(`ERRO: Já existe uma comanda aberta no armário ${armNum} para "${cNome}" com este mesmo CPF!`);
          return;
        }
        if (targetPhone && c.clienteWhatsapp && arePhonesEquivalent(targetPhone, c.clienteWhatsapp)) {
          alert(`ERRO: Já existe uma comanda aberta no armário ${armNum} para "${cNome}" com este mesmo WhatsApp!`);
          return;
        }
        if (targetEmail && c.clienteEmail && areEmailsEquivalent(targetEmail, c.clienteEmail)) {
          alert(`ERRO: Já existe uma comanda aberta no armário ${armNum} para "${cNome}" com este mesmo E-mail!`);
          return;
        }
      }
    } catch (errCheckOpen) {
      console.error("Erro ao validar comanda aberta ao selecionar cliente:", errCheckOpen);
    }

    const parts = (cli.name || '').split(' ');
    setNome(formatName(parts[0] || ''));
    setSobrenome(formatName(parts.slice(1).join(' ') || ''));
    setWhatsapp(formatPhone(cli.whatsapp || cli.telefone || cli.phone || ''));
    setEmail(cli.email || '');
    const docNum = (cli.cpf || cli.documento || '').trim();
    const isDocCpf = docType === 'cpf' || docNum.replace(/\D/g, '').length === 11;
    if (isDocCpf && docType !== 'cpf') setDocType('cpf');
    setCpf(isDocCpf ? formatCPF(docNum) : docNum);
    setSelectedClient(cli);
    setIsNewlyCreatedClient(false);
    setFormErrors({});

    const cleanW = (cli.whatsapp || cli.telefone || cli.phone || '').replace(/\D/g, '');
    const cleanC = (cli.cpf || cli.documento || '').replace(/\D/g, '');
    const hasValidPhone = cleanW.length >= 10;
    const hasValidCpf = cleanC.length >= 11 || (docType === 'passaporte' && cleanC.length >= 4);

    if (isVipVitalicio(cli)) {
      setTipoIngresso('vip');
      setSubTipoVip('vitalicio');
    } else if (cli.isTop30 || cli.top30Ranking || cli.vipHalloween31Out || cli.ingressoVip31Out) {
      setTipoIngresso('vip');
      setSubTipoVip('convidado');
    }

    // Regra estrita: Se o contato não possuir WhatsApp nem CPF cadastrado, obrigatório abrir confirm_client
    if (hasValidPhone || hasValidCpf) {
      setView('ingresso');
    } else {
      setView('confirm_client');
    }
  };

  const handleCreateClient = async (e: any) => {
    e.preventDefault();

    if (isStaffOrBlockedAdminContact(`${nome} ${sobrenome}`.trim(), email, whatsapp, cpf)) {
      alert("AÇÃO BLOQUEADA: Este contato pertence à lista de bloqueio do sistema (proprietário, barman ou dados administrativos da equipe). Não é permitido cadastrar cliente ou abrir comanda para contatos administrativos.");
      return;
    }
    
    const errors: any = {};
    const nameValidation = validateName(nome, 'Nome');
    if (!nameValidation.isValid) errors.nome = nameValidation.message;
    
    let surnameValidation = { isValid: true, message: '', formatted: sobrenome };
    if (!sobrenome || !sobrenome.trim()) {
      errors.sobrenome = "Sobrenome é obrigatório";
    } else {
      surnameValidation = validateSobrenome(sobrenome, nome);
      if (!surnameValidation.isValid) errors.sobrenome = surnameValidation.message;
    }

    const hasPhone = !!whatsapp.replace(/\D/g, '').trim();
    const hasEmail = !!email.trim();
    const hasCpf = !!cpf.trim();

    if (!hasPhone && !hasEmail && !hasCpf) {
      errors.whatsapp = "Preencha WhatsApp, E-mail ou CPF";
      errors.email = "Preencha WhatsApp, E-mail ou CPF";
      errors.cpf = "Preencha WhatsApp, E-mail ou CPF";
      errors.general = "É expressamente obrigatório cadastrar o cliente com pelo menos um dado válido: WhatsApp, E-mail ou CPF/Documento!";
    }

    let phoneValidation = { isValid: true, message: '', formatted: '' };
    if (hasPhone) {
      phoneValidation = validatePhone(whatsapp);
      if (!phoneValidation.isValid) errors.whatsapp = phoneValidation.message;
    }

    let emailValidation = { isValid: true, message: '', formatted: '' };
    if (hasEmail) {
      emailValidation = validateEmail(email);
      if (!emailValidation.isValid) errors.email = emailValidation.message;
    }

    let cpfValidation = { isValid: true, message: '', formatted: '' };
    if (hasCpf) {
      if (docType === 'cpf') {
        cpfValidation = validateCPF(cpf);
        if (!cpfValidation.isValid) errors.cpf = cpfValidation.message;
      } else {
        if (cpf.trim().length < 5) {
          errors.cpf = "Documento/Passaporte inválido (mínimo 5 caracteres).";
        }
      }
    }

    // At least ONE must be valid
    const hasAtLeastOneValid = (hasPhone && phoneValidation.isValid) ||
                               (hasEmail && emailValidation.isValid) ||
                               (hasCpf && (docType === 'cpf' ? cpfValidation.isValid : cpf.trim().length >= 5));

    if (!hasAtLeastOneValid && !errors.general) {
      errors.general = "É obrigatório fornecer pelo menos um dado válido: WhatsApp válido, E-mail válido ou Documento/CPF válido. Não é permitido cadastrar apenas o nome!";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const cleanEmail = emailValidation.formatted ? emailValidation.formatted.toLowerCase().trim() : email.toLowerCase().trim();
    const cleanPhoneDigits = phoneValidation.formatted ? phoneValidation.formatted.replace(/\D/g, '') : whatsapp.replace(/\D/g, '');
    const cleanCpfDigits = cpf.replace(/\D/g, '');

    setIsCheckingDuplicates(true);
    try {
      // Check strict duplicate in database
      const existingMatch = await findExistingClient(cleanEmail, cleanPhoneDigits, cleanCpfDigits, nome, sobrenome);
      if (existingMatch) {
        setDuplicateClientMatch(existingMatch);
        setConflictModalMatch(existingMatch);
        return;
      }

      await executeCreateClient();
    } finally {
      setIsCheckingDuplicates(false);
    }
  };

  const executeCreateClient = async () => {
    const formattedNome = formatName(nome.trim());
    const formattedSobrenome = formatName(sobrenome.trim());
    const fullName = `${formattedNome} ${formattedSobrenome}`.trim();
    const formattedPhone = whatsapp.trim() ? formatPhone(whatsapp.trim()) : '';
    const formattedEmail = email.trim().toLowerCase();
    const formattedCpf = docType === 'cpf' ? (formatCPF(cpf.trim()) || cpf.trim()) : cpf.trim();

    const newLeadRef = doc(collection(db, 'leads'));
    const cliData = {
       name: fullName,
       whatsapp: formattedPhone,
       email: formattedEmail,
       cpf: formattedCpf,
       documento: formattedCpf,
       docType,
       tags: ['BALCAO'],
       createdAt: new Date().toISOString(),
       source: 'PDV'
    };
    await setDoc(newLeadRef, cliData);

    try {
      const { addOrUpdateCRMContact } = await import('../../../utils/crm');
      await addOrUpdateCRMContact(
        {
          nome: formattedNome,
          sobrenome: formattedSobrenome,
          whatsapp: formattedPhone,
          email: formattedEmail,
          documento: formattedCpf,
          tags: ['BALCAO']
        },
        'PDV',
        'Cadastro rápido efetuado no caixa do PDV.'
      );
    } catch (err) {
      console.error("Erro ao sincronizar cadastro PDV com CRM:", err);
    }
    
    setSelectedClient({ id: newLeadRef.id, ...cliData });
    setIsNewlyCreatedClient(true);
    setClientVisitsCount(0);
    setClientVisits90Days(0);
    setHasStarVisits(false);
    setFormErrors({});
    setDuplicateClientMatch(null);
    setConflictModalMatch(null);
    if (isVipVitalicio({ nome: formattedNome, sobrenome: formattedSobrenome, email: formattedEmail, whatsapp: formattedPhone, cpf: formattedCpf })) {
      setTipoIngresso('vip');
      setSubTipoVip('vitalicio');
    }
    setView('ingresso');
  };

  const handleConfirmClient = async (e: any) => {
    e.preventDefault();

    if (isStaffOrBlockedAdminContact(`${nome} ${sobrenome}`.trim(), email, whatsapp, cpf)) {
      alert("AÇÃO BLOQUEADA: Este contato pertence à lista de bloqueio do sistema (proprietário, barman ou dados administrativos da equipe). Não é permitido cadastrar cliente ou abrir comanda para contatos administrativos.");
      return;
    }
    
    const trimmedNome = nome.trim();
    if (!trimmedNome) {
      setFormErrors({ nome: "O nome do cliente é obrigatório." });
      return;
    }

    const hasPhone = !!whatsapp.replace(/\D/g, '').trim();
    const hasEmail = !!email.trim();
    const hasCpf = !!cpf.trim();

    if (!hasPhone && !hasCpf) {
      setFormErrors({
        general: "É expressamente obrigatório informar o WhatsApp ou o CPF do cliente para poder avançar e abrir a comanda."
      });
      return;
    }

    // Regra: Sempre validar o e-mail contra a lista de provedores válidos e e-mails bloqueados/inválidos
    if (hasEmail) {
      const emailValidation = validateEmail(email);
      if (!emailValidation.isValid) {
        setFormErrors({ email: emailValidation.message });
        return;
      }
    }

    // Regra: Quando o cliente já tiver cadastro (com CPF, e-mail ou WhatsApp),
    // NÃO realizar validação estrita que impeça avançar (ex: números históricos com repetição de 999).
    const isExistingCustomer = !!(selectedClient?.id && (selectedClient?.whatsapp || selectedClient?.email || selectedClient?.cpf || selectedClient?.documento));

    let formattedPhone = hasPhone ? formatPhone(whatsapp.trim()) : '';
    let formattedEmail = hasEmail ? email.trim().toLowerCase() : '';
    let formattedCpf = hasCpf ? (docType === 'cpf' ? formatCPF(cpf.trim()) : cpf.trim()) : '';
    const formattedNome = formatName(trimmedNome);
    const formattedSobrenome = formatName(sobrenome.trim());
    const fullName = `${formattedNome} ${formattedSobrenome}`.trim();

    if (!isExistingCustomer) {
      const errors: any = {};
      const nameValidation = validateName(nome, 'Nome');
      if (!nameValidation.isValid) errors.nome = nameValidation.message;
      
      let surnameValidation = { isValid: true, message: '', formatted: sobrenome };
      if (sobrenome.trim()) {
        surnameValidation = validateSobrenome(sobrenome);
        if (!surnameValidation.isValid) errors.sobrenome = surnameValidation.message;
      }

      let phoneValidation = { isValid: true, message: '', formatted: '' };
      if (hasPhone) {
        phoneValidation = validatePhone(whatsapp);
        if (!phoneValidation.isValid) errors.whatsapp = phoneValidation.message;
        else formattedPhone = phoneValidation.formatted;
      }

      let emailValidation = { isValid: true, message: '', formatted: '' };
      if (hasEmail) {
        emailValidation = validateEmail(email);
        if (!emailValidation.isValid) errors.email = emailValidation.message;
        else formattedEmail = emailValidation.formatted;
      }

      let cpfValidation = { isValid: true, message: '', formatted: '' };
      if (hasCpf) {
        if (docType === 'cpf') {
          cpfValidation = validateCPF(cpf);
          if (!cpfValidation.isValid) errors.cpf = cpfValidation.message;
          else formattedCpf = cpfValidation.formatted;
        } else {
          if (cpf.trim().length < 5) {
            errors.cpf = "Documento/Passaporte inválido (mínimo 5 caracteres).";
          }
        }
      }

      const hasAtLeastOneValid = (hasPhone && phoneValidation.isValid) ||
                                 (hasEmail && emailValidation.isValid) ||
                                 (hasCpf && (docType === 'cpf' ? cpfValidation.isValid : cpf.trim().length >= 5));

      if (!hasAtLeastOneValid && !errors.general) {
        errors.general = "É obrigatório fornecer pelo menos um dado válido: WhatsApp válido, E-mail válido ou Documento/CPF válido. Não é permitido cadastrar apenas o nome!";
      }

      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }
    }

    const cleanEmail = formattedEmail;
    const cleanPhoneDigits = formattedPhone.replace(/\D/g, '');
    const cleanCpfDigits = formattedCpf.replace(/\D/g, '');

    setIsCheckingDuplicates(true);
    try {
      // Verificar se não está colidindo com o contato de OUTRO cliente diferente
      const existingMatch = await findExistingClient(cleanEmail, cleanPhoneDigits, cleanCpfDigits, nome, sobrenome, selectedClient?.id);
      if (existingMatch) {
        setDuplicateClientMatch(existingMatch);
        setConflictModalMatch(existingMatch);
        return;
      }

      await executeUpdateConfirmedClient();
    } finally {
      setIsCheckingDuplicates(false);
    }
  };

  const executeUpdateConfirmedClient = async () => {
    const trimmedNome = nome.trim();
    const formattedNome = formatName(trimmedNome);
    const formattedSobrenome = formatName(sobrenome.trim());
    const fullName = `${formattedNome} ${formattedSobrenome}`.trim();
    const formattedPhone = whatsapp.trim() ? formatPhone(whatsapp.trim()) : '';
    const formattedEmail = email.trim().toLowerCase();
    const formattedCpf = cpf.trim() ? (docType === 'cpf' ? formatCPF(cpf.trim()) : cpf.trim()) : '';

    try {
      if (selectedClient.source === 'crm_contatos') {
        await updateDoc(doc(db, 'crm_contatos', selectedClient.id), {
          nome: formattedNome,
          sobrenome: formattedSobrenome,
          name: fullName,
          whatsapp: formattedPhone,
          telefone: formattedPhone,
          phone: formattedPhone,
          email: formattedEmail,
          cpf: formattedCpf,
          documento: formattedCpf,
          updatedAt: new Date().toISOString()
        });
      } else {
        await updateDoc(doc(db, 'leads', selectedClient.id), {
          name: fullName,
          whatsapp: formattedPhone,
          telefone: formattedPhone,
          email: formattedEmail,
          cpf: formattedCpf,
          documento: formattedCpf,
          updatedAt: new Date().toISOString()
        });
      }
      setSelectedClient({
        ...selectedClient,
        name: fullName,
        nome: formattedNome,
        sobrenome: formattedSobrenome,
        whatsapp: formattedPhone,
        telefone: formattedPhone,
        phone: formattedPhone,
        email: formattedEmail,
        cpf: formattedCpf,
        documento: formattedCpf
      });
      setFormErrors({});
      setDuplicateClientMatch(null);
      setConflictModalMatch(null);
      if (isVipVitalicio({ nome: formattedNome, sobrenome: formattedSobrenome, email: formattedEmail, whatsapp: formattedPhone, cpf: formattedCpf, ...selectedClient })) {
        setTipoIngresso('vip');
        setSubTipoVip('vitalicio');
      }
      setView('ingresso');
    } catch (err) {
      console.error("Erro ao atualizar dados:", err);
      alert("Erro ao atualizar dados.");
    }
  };

  const handleConfirmarEntrada = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    
    try {
      if (tipoIngresso === 'site') {
        if (!codigoSite.trim()) {
          alert('Informe o código da compra pelo site.');
          return;
        }
        
        try {
          const qCode = query(collection(db, 'compras'), where('codigoIngresso', '==', codigoSite.trim()));
          const snapCode = await getDocs(qCode);
          
          let compraDoc = snapCode.docs.find(d => {
            const st = (d.data().statusPagamento || d.data().status || '').toLowerCase();
            return ['aprovado', 'approved', 'confirmed'].includes(st);
          }) || snapCode.docs[0];

          if (!compraDoc) {
             const directDoc = await getDoc(doc(db, 'compras', codigoSite.trim()));
             if (directDoc.exists()) {
                compraDoc = directDoc;
             }
          }
          
          if (!compraDoc) {
             if (armario && armario.status === 'reservado') {
                console.warn("Código não encontrado em compras, mas armário está reservado.");
             } else {
                alert("Código de ingresso não encontrado.");
                return;
             }
          } else {
             const compra = compraDoc.data();
             const st = (compra.statusPagamento || compra.status || '').toLowerCase();
             if (!['aprovado', 'approved', 'confirmed'].includes(st)) {
                if (!window.confirm("⚠️ O pagamento deste código consta como pendente ou não aprovado. Deseja autorizar a entrada do cliente mesmo assim?")) {
                   return;
                }
             }

             if (compra.usado) {
                const confirmRevalidate = window.confirm("⚠️ Este ingresso consta como já utilizado ou baixado anteriormente no sistema. Deseja revalidar e autorizar a entrada do cliente no armário agora?");
                if (!confirmRevalidate) {
                   return;
                }
             }

             // Mark as used
             await updateDoc(doc(db, 'compras', compraDoc.id), {
                usado: true,
                dataUso: new Date().toISOString(),
                motivoBaixa: 'Check-in efetuado no balcão PDV'
             });
          }
        } catch (err: any) {
          console.error("Erro ao validar código da compra:", err);
          if (!window.confirm("Ocorreu uma instabilidade na consulta da compra online. Deseja autorizar a entrada e abrir a comanda com os dados do cliente?")) {
             return;
          }
        }
      }
      
      if (tipoIngresso === 'vip') {
        if (voucherValidado && selectedClient?.vouchers) {
            try {
               const updatedVouchers = selectedClient.vouchers.map((v: any) => {
                  if (v.code.toUpperCase().trim() === inputCodigoVoucher.toUpperCase().trim()) {
                      return { ...v, status: 'Utilizado', dataUso: new Date().toISOString() };
                  }
                  return v;
               });
               
               if (selectedClient.source === 'crm_contatos') {
                   const contactRef = doc(db, 'crm_contatos', selectedClient.id);
                   const historicoEntry = {
                       date: new Date().toISOString(),
                       description: `Voucher VIP ${inputCodigoVoucher.toUpperCase().trim()} validado e utilizado na portaria.`,
                       canal: "PDV"
                   };
                   await updateDoc(contactRef, {
                       vouchers: updatedVouchers,
                       historico: arrayUnion(historicoEntry)
                   });
               }
            } catch (e) {
               console.error('Erro ao atualizar status do voucher VIP: ', e);
            }
        }

        const isVitalicioCheck = isVipVitalicio(selectedClient) || isVipVitalicio({ nome, sobrenome, email, whatsapp, cpf });
        if (!isVitalicioCheck) {
          try {
            const ag = new Date();
            const startOfMonth = new Date(ag.getFullYear(), ag.getMonth(), 1).getTime();
            const qCom = query(collection(db, 'comandas'), where('clienteId', '==', selectedClient?.id || 'temp'));
            const cSnap = await getDocs(qCom);
            
            const vipsThisMonth = cSnap.docs.filter(d => {
               const data = d.data();
               const isVip = data.ingresso?.tipo === 'vip';
               if (!isVip) return false;
               
               const he = new Date(data.horaEntrada).getTime();
               return he >= startOfMonth;
            }).length;
            
            if (vipsThisMonth >= 6) {
               alert(`ATENÇÃO: Este cliente já utilizou ${vipsThisMonth} VIPs neste mês! O limite é de 6 VIPs mensais. A entrada VIP foi bloqueada.`);
               return;
            }
          } catch (e) {
            console.error('Erro ao verificar limite de VIPs: ', e);
          }
        }

        if (subTipoVip === 'aniversariante') {
            if (!dataNasc) {
               alert('Informe a data de nascimento.');
               return;
            }
            const aniverStr = dataNasc + 'T12:00:00'; // arbitrary time to avoid timezone shifts
            const n = new Date(aniverStr);
            const hoje = new Date();
            
            // Compare ignoring year
            n.setFullYear(hoje.getFullYear());
            
            const diffTime = Math.abs(hoje.getTime() - n.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            
            if (diffDays > 3) {
               alert('Aniversário fora do período permitido para VIP Aniversariante.');
               return;
            }
        }
        if (subTipoVip === 'all_leather') {
            const evTitle = eventoCaixa?.title?.toLowerCase() || '';
            if (!evTitle.includes('hunters') && !evTitle.includes('letter') && !evTitle.includes('leather')) {
               alert('VIP All Leather disponível apenas em eventos The Hunters ou All Leather.');
               return;
            }
        }
     }
     
     if (tipoIngresso === 'promo') {
         const cleanSub = (subTipoPromo || '').toUpperCase();
         const dayOfWeek = getSaoPauloDayOfWeek();
         const curHour = getSaoPauloHour();

         if (cleanSub === 'REPLAY') {
            const activeReplay = getActiveReplayVip(selectedClient);
            if (!activeReplay) {
              alert('Este cliente não possui VIP Replay ativo no cadastro (válido apenas após compra de Sexta, Sábado ou Domingo para a próxima Segunda-feira).');
              return;
            }
            if (!isReplayUsableToday(activeReplay)) {
              alert(`O VIP Replay deste cliente é válido exclusivamente na Segunda-feira (${activeReplay.validade}).`);
              return;
            }
         } else if (cleanSub === 'FIRST TIME' || cleanSub === '1ª HORA' || cleanSub === '1A_HORA' || cleanSub === 'FIDELIDADE') {
            const isSun = dayOfWeek === 0 || eventoCaixa?.date?.includes('Domingo');
            const isMon = dayOfWeek === 1 || eventoCaixa?.date?.includes('Segunda');

            if (!isSun && !isMon) {
              alert('Promoção First Time (R$ 35) disponível apenas aos Domingos e Segundas-feiras, das 16h às 18h.');
              return;
            }
            if (curHour < 16 || curHour >= 18) {
              alert('Promoção First Time (R$ 35) válida apenas das 16h às 18h (2 horas de duração).');
              return;
            }
         } else if (cleanSub === 'NOVATOS') {
            const isFriOrSat = dayOfWeek === 5 || dayOfWeek === 6 || eventoCaixa?.date?.includes('Sexta') || eventoCaixa?.date?.includes('Sábado');
            if (!isFriOrSat) {
               alert('Promoção Novatos (R$ 45) disponível apenas às Sextas-feiras e Sábados.');
               return;
            }
            if (selectedClient && !isNewlyCreatedClient) {
               alert('A promoção Novatos (R$ 45) é exclusiva para quem NÃO possui cadastro prévio nem pelo site e nem no balcão PDV (primeiro cadastro).');
               return;
            }
         }
     }

     const clientName = formatName(cleanClientName(nome.trim() || selectedClient?.name || armario?.clienteNome || ''));
     const clientPhone = formatPhone(whatsapp.trim() || selectedClient?.whatsapp || armario?.clienteWhatsapp || '');
     const clientEmail = (email.trim() || selectedClient?.email || armario?.clienteEmail || '').trim();
     const rawDoc = (cpf.trim() || selectedClient?.cpf || selectedClient?.documento || armario?.clienteCpf || '').trim();
     const clientCpf = (docType === 'cpf' || rawDoc.replace(/\D/g, '').length === 11) ? formatCPF(rawDoc) : rawDoc;
     const targetClienteId = selectedClient?.id || armario?.clienteId || 'reservado_temp';

     if (!clientName) {
       alert("Erro de validação: O nome do cliente é obrigatório para abrir a comanda.");
       setView('confirm_client');
       return;
     }

     const hasValidPhoneEntry = !!(clientPhone && clientPhone.replace(/\D/g, '').length >= 10);
     const hasValidCpfEntry = !!(clientCpf && (clientCpf.replace(/\D/g, '').length >= 11 || (docType === 'passaporte' && clientCpf.trim().length >= 4)));

     if (!hasValidPhoneEntry && !hasValidCpfEntry) {
       alert("Erro de validação: Este contato não possui WhatsApp nem CPF cadastrado. Informe obrigatoriamente o WhatsApp ou o CPF para poder avançar e abrir a comanda!");
       setView('confirm_client');
       return;
     }

     await openLockerForClient(targetClienteId, cleanClientName(clientName), clientPhone, clientEmail, clientCpf);
    } catch (err: any) {
      console.error("Erro ao confirmar entrada:", err);
      alert(`Erro ao abrir comanda: ${err?.message || err || 'Falha na operação'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openLockerForClient = async (clienteId: string, clienteNome: string, clienteWhatsapp: string = '', clienteEmail: string = '', clienteCpf: string = '') => {
    if (isStaffOrBlockedAdminContact(clienteNome, clienteEmail, clienteWhatsapp, clienteCpf)) {
      alert("AÇÃO BLOQUEADA: Este contato pertence à lista de bloqueio do sistema (proprietário, barman ou dados administrativos da equipe). Não é permitido cadastrar cliente ou abrir comanda para contatos administrativos.");
      return;
    }

    const isLocacao = !!(eventoCaixa?.isLocacao || tipoIngresso === 'locacao');
    const isVitalicio = isVipVitalicio(selectedClient) || isVipVitalicio({ nome: clienteNome, email: clienteEmail, whatsapp: clienteWhatsapp, cpf: clienteCpf });
    const valorEntrada = isVitalicio ? 0 : getValorIngresso();
    const finalTipoIngresso = isVitalicio ? 'vip' : (isLocacao ? 'Locação' : tipoIngresso);
    const finalSubTipoVip = isVitalicio 
      ? 'PARCEIRO' 
      : (tipoIngresso === 'vip' 
          ? (subTipoVip === 'vitalicio' 
              ? 'VIP VITALÍCIO' 
              : ((subTipoVip === 'melhor_cliente' || subTipoVip === 'membro_ouro') ? 'Entrada VIP - Membro Ouro' : subTipoVip)) 
          : (tipoIngresso === 'promo' ? subTipoPromo : null));
    
    let targetArmarioId = armario.id;
    let targetArmarioNumero = armario.numero;

    if (tipoIngresso === 'site' && armario.status !== 'reservado') {
       // Buscar armário automático elegível livre
       try {
          const armSnap = await getDocs(collection(db, 'pdv_armarios'));
          const listArmarios = armSnap.docs.map(d => ({ id: d.id, ...d.data() as any }));
          
          const elegiveis = listArmarios.filter(p => {
             if (p.status !== 'livre') return false;
             
             const catLower = (p.categoria || '').toLowerCase();
             const nomeLower = (p.nome || '').toLowerCase();
             
             // Categoria ARMÁRIO (com ou sem acênto)
             const isCatOk = catLower === 'armário' || catLower === 'armario';
             if (!isCatOk) return false;
             
             // Numeração 11 até 70
             const num = parseInt(p.numero || p.nome || '', 10);
             const isNumberOk = !isNaN(num) && num >= 11 && num <= 70;
             if (!isNumberOk) return false;
             
             // Nunca utilizar: Armário Fumante, Armário Grande, Armário Extra
             const forbiddenWords = ['fumante', 'grande', 'extra'];
             const isNameOk = !forbiddenWords.some(w => nomeLower.includes(w) || catLower.includes(w));
             if (!isNameOk) return false;
             
             return true;
          });

          if (elegiveis.length === 0) {
             alert('ATENÇÃO: Não há armários livres disponíveis na categoria ARMÁRIO (do número 11 ao 70) para associar a esta entrada online do site.');
             return;
          }

          // Seleciona o primeiro livre desta regra
          const escolhido = elegiveis[0];
          targetArmarioId = escolhido.id;
          targetArmarioNumero = escolhido.numero;

       } catch (err) {
          console.error("Erro ao selecionar armário automático para site:", err);
          alert("Erro operacional ao selecionar armário automático elegível.");
          return;
       }
    }

    // Verificar se o armário de destino já está ocupado no banco de dados (evitar duplicatas/concorrência)
    try {
       const armDocRef = doc(db, 'pdv_armarios', targetArmarioId);
       const armDocSnap = await getDoc(armDocRef);
       if (armDocSnap.exists()) {
          const armData = armDocSnap.data();
          if (armData.status === 'ocupado' || armData.comandaAtualId) {
             alert(`ERRO CRÍTICO: O armário ${targetArmarioNumero} já está ocupado por ${armData.clienteNome || 'outro cliente'}. Não é permitido abrir múltiplas comandas para o mesmo armário!`);
             return;
          }
       }
    } catch (err) {
       console.error("Erro ao validar status atual do armário:", err);
       alert("Erro ao validar o status do armário no banco de dados. Tente novamente.");
       return;
    }

    // Verificar se já existe uma comanda aberta com esse número de armário
    try {
       const existingComandasQuery = query(
          collection(db, 'comandas'),
          where('status', '==', 'aberta'),
          where('armarioNumero', '==', targetArmarioNumero)
       );
       const existingComandasSnap = await getDocs(existingComandasQuery);
       if (!existingComandasSnap.empty) {
          alert(`ERRO CRÍTICO: Já existe uma comanda aberta (Ativa) para o armário ${targetArmarioNumero}. Encerre a comanda atual antes de abrir uma nova.`);
          return;
       }
    } catch (err) {
       console.error("Erro ao validar comanda ativa:", err);
       alert("Erro ao validar comandas existentes. Tente novamente.");
       return;
    }

    // 3. VALIDAÇÃO ABSOLUTA DE NÃO DUPLICIDADE DE FICHAS/COMANDAS ABERTAS NO CLUBE
    // "a partir do momento que faz a abertura de uma ficha com o nome, o número de WhatsApp ou e-mail ou CPF, não é possível abrir outro com esses mesmos dados repetidos"
    try {
       const openComandasQuery = query(
          collection(db, 'comandas'),
          where('status', '==', 'aberta')
       );
       const openComandasSnap = await getDocs(openComandasQuery);

       const cleanTargetCpf = clienteCpf ? clienteCpf.replace(/\D/g, '') : '';
       const cleanTargetPhone = clienteWhatsapp ? clienteWhatsapp.replace(/\D/g, '') : '';
       const cleanTargetEmail = clienteEmail ? clienteEmail.trim().toLowerCase() : '';

       for (const docSnap of openComandasSnap.docs) {
          const c = docSnap.data();
          const armNum = c.armarioNumero;
          const cNome = c.clienteNome || 'Cliente';

          // Mesma comanda no mesmo armário
          if (c.armarioNumero === targetArmarioNumero) {
             alert(`ERRO CRÍTICO: Já existe uma comanda aberta (Ativa) para o armário ${targetArmarioNumero}. Encerre a comanda atual antes de abrir uma nova.`);
             return;
          }

          // Mesmo ingresso do site
          if (tipoIngresso === 'site' && codigoSite && c.ingresso?.codigoSite && c.ingresso.codigoSite.trim() === codigoSite.trim()) {
             alert(`ERRO CRÍTICO: Este ingresso (${codigoSite}) já possui uma comanda aberta (Ativa) no armário ${armNum} para o cliente "${cNome}". Não é permitido abrir comanda duplicada!`);
             return;
          }

          // Mesmo clienteId (se não for genérico/temporário)
          if (clienteId && clienteId !== 'reservado_temp' && c.clienteId && c.clienteId === clienteId) {
             alert(`ERRO CRÍTICO: O cliente "${cNome}" já possui a comanda aberta nº ${c.numeroComanda || docSnap.id} no armário ${armNum}. Não é permitido abrir uma segunda comanda para o mesmo cliente enquanto a ficha anterior estiver em aberto!`);
             return;
          }

          // Mesmo CPF / Documento
          const cCpf = (c.clienteCpf || c.clienteDocumento || '').replace(/\D/g, '');
          if (cleanTargetCpf && cCpf && areCpfsEquivalent(cleanTargetCpf, cCpf)) {
             alert(`ERRO CRÍTICO: Já existe uma ficha/comanda aberta (Ativa) no armário ${armNum} para "${cNome}" com este mesmo CPF (${clienteCpf}). Não é permitido abrir ficha duplicada enquanto a anterior estiver aberta!`);
             return;
          }

          // Mesmo WhatsApp
          const cPhone = (c.clienteWhatsapp || '').replace(/\D/g, '');
          if (cleanTargetPhone && cPhone && arePhonesEquivalent(cleanTargetPhone, cPhone)) {
             alert(`ERRO CRÍTICO: Já existe uma ficha/comanda aberta (Ativa) no armário ${armNum} para "${cNome}" com este mesmo WhatsApp (${clienteWhatsapp}). Não é permitido abrir ficha duplicada enquanto a anterior estiver aberta!`);
             return;
          }

          // Mesmo E-mail
          const cEmail = (c.clienteEmail || '').trim().toLowerCase();
          if (cleanTargetEmail && cEmail && areEmailsEquivalent(cleanTargetEmail, cEmail)) {
             alert(`ERRO CRÍTICO: Já existe uma ficha/comanda aberta (Ativa) no armário ${armNum} para "${cNome}" com este mesmo E-mail (${clienteEmail}). Não é permitido abrir ficha duplicada enquanto a anterior estiver aberta!`);
             return;
          }
       }
    } catch (errOpen) {
       console.error("Erro ao validar duplicidade em comandas abertas:", errOpen);
    }

    // 4. VALIDAÇÃO DAS COMANDAS: Verificar se cliente e armário existem
    if (!clienteId || clienteId.length < 5) {
       alert("ERRO CRÍTICO: Cliente inexistente ou inválido!");
       return;
    }
    if (!targetArmarioId) {
       alert("ERRO CRÍTICO: Armário inexistente ou inválido!");
       return;
    }

    // Exigência estrita: O cliente deve possuir Nome e pelo menos WhatsApp ou CPF válido!
    const hasPhoneVal = !!(clienteWhatsapp && clienteWhatsapp.replace(/\D/g, '').length >= 10);
    const hasCpfVal = !!(clienteCpf && (clienteCpf.replace(/\D/g, '').length >= 11 || clienteCpf.trim().length >= 4));
    if (!hasPhoneVal && !hasCpfVal) {
       alert("ERRO CRÍTICO: É expressamente obrigatório que o cliente possua WhatsApp ou CPF/Documento cadastrado. Não é permitido abrir comanda sem um desses dados!");
       return;
    }

    let initialItens: any[] = [];
    let creditoPromocional = 0;
    if (tipoIngresso === 'promo') {
      const selectedPromoObj = dbPromos.find((p: any) => p.nome.toUpperCase() === (subTipoPromo || '').toUpperCase());
      if (selectedPromoObj) {
        if (selectedPromoObj.creditoConcedido > 0) {
          creditoPromocional = selectedPromoObj.creditoConcedido;
        }
        if (Array.isArray(selectedPromoObj.itensAutomaticos) && selectedPromoObj.itensAutomaticos.length > 0) {
          initialItens = selectedPromoObj.itensAutomaticos.map((itemNome: string, idx: number) => ({
             id: `auto_${idx}_${Date.now()}`,
             produtoId: `auto_${itemNome.toLowerCase()}`,
             nome: `${itemNome} (Incluso Promo)`,
             preco: 0,
             categoria: 'serviço',
             qtd: 1
          }));
        }
      } else if (subTipoPromo?.toUpperCase() === 'DESAFIO' || subTipoPromo?.toUpperCase() === 'DESAFIO DA NOITE' || subTipoPromo?.toUpperCase() === 'INTERATIVO') {
        creditoPromocional = 120;
        initialItens = [
           { id: `auto_toalha_${Date.now()}`, produtoId: 'auto_toalha', nome: 'Toalha (Incluso Promo)', preco: 0, categoria: 'serviço', qtd: 1 },
           { id: `auto_chinelo_${Date.now()}`, produtoId: 'auto_chinelo', nome: 'Chinelo (Incluso Promo)', preco: 0, categoria: 'serviço', qtd: 1 },
           { id: `auto_kit_bebida_${Date.now()}`, produtoId: 'auto_kit_bebida', nome: 'Kit Consumação (Água + Cerveja/Refri)', preco: 0, categoria: 'bebida', qtd: 1 }
        ];
      }
    }

    const capBase = Number(eventoCaixa?.capacidadeBase || eventoCaixa?.locacaoData?.capacidadeBase || 6);
    const isParticipanteExtra = isLocacao && (openLocacaoCount >= capBase);

    const isAniversarianteVal = (tipoIngresso === 'promo' && subTipoPromo?.toLowerCase().includes('aniversar')) || (tipoIngresso === 'vip' && subTipoVip === 'aniversariante');
    const isVipVal = tipoIngresso === 'vip' || tipoIngresso.includes('cortesia') || subTipoVip?.toLowerCase().includes('cortesia');
    const isAntecipadoVal = tipoIngresso === 'site' || !!codigoSite;
    const isPromoVal = tipoIngresso === 'promo';

    // REGRA DE TAG:
    // - TAG CLIENTE: quando o cliente já possui cadastro prévio no banco de dados (!isNewlyCreatedClient)
    // - TAG NOVO: apenas se foi cadastrado agora no balcão pela primeira vez (isNewlyCreatedClient === true)
    const isNovoClienteVal = !!isNewlyCreatedClient;

    // Estrelinha na tag quando o cliente tiver mais de 15 visitas em 90 dias
    const hasStarVisitsVal = (clientVisits90Days >= 15);

    // Promoção Voucher Consuma desativada para este projeto (sem crédito automático de R$ 30)
    const isPrimeiroCadastroBalcao = !isPromoVal && tipoIngresso !== 'site' && !codigoSite && !!isNewlyCreatedClient;
    const isPrimeiroCadastroSite = !isPromoVal && (tipoIngresso === 'site' || !!codigoSite) && !!reservaInfo?.primeiroCadastro && !reservaInfo?.voucherConsumacaoUsado;

    const finalCreditoVoucher = 0;
    const finalCodigoVoucherAplicado: string | null = null;

    const batch = writeBatch(db);
    const comandaRef = doc(collection(db, 'comandas'));
    batch.set(comandaRef, {
       clienteId,
       clienteNome,
       clienteWhatsapp,
       clienteEmail,
       clienteCpf: clienteCpf || '',
       armarioId: targetArmarioId,
       armarioNumero: targetArmarioNumero,
       ingresso: {
          tipo: finalTipoIngresso,
          subTipo: isLocacao ? (isParticipanteExtra ? 'Participante Extra (+ R$ 150)' : `Cota Inclusa (${openLocacaoCount + 1}/${capBase})`) : finalSubTipoVip,
          valor: isVitalicio ? 0 : valorEntrada,
          codigoSite: (tipoIngresso === 'site' && !isVitalicio) ? codigoSite : null
       },
       status: 'aberta',
       horaEntrada: new Date().toISOString(),
       itens: initialItens,
       creditoPromocional,
       creditoVoucher: finalCreditoVoucher,
       voucherConsumacao: finalCreditoVoucher,
       codigoVoucherAplicado: finalCodigoVoucherAplicado,
       isLocacao: isLocacao,
       isParticipanteExtra: isParticipanteExtra,
       locacaoNome: isLocacao ? (eventoCaixa?.title || 'Locação') : '',
       contratantePrincipal: isLocacao ? `${eventoCaixa?.locacaoData?.contratanteNome || ''} ${eventoCaixa?.locacaoData?.contratanteSobrenome || ''}`.trim() : '',
       isNovoCliente: isNovoClienteVal,
       primeiroCadastro: isPrimeiroCadastroBalcao || isPrimeiroCadastroSite,
       temEstrelaVisitas: hasStarVisitsVal,
       visitas90Dias: clientVisits90Days,
       totalVisitas: clientVisitsCount || 0,
       isAniversariante: isAniversarianteVal,
       isVipCortesia: isVitalicio || isVipVal,
       isVipVitalicio: isVitalicio,
       isAntecipado: !isVitalicio && isAntecipadoVal,
       isPromo: !isVitalicio && isPromoVal
    });

    batch.update(doc(db, 'pdv_armarios', targetArmarioId), {
       status: 'ocupado',
       clienteNome,
       clienteWhatsapp,
       clienteEmail,
       clienteCpf: clienteCpf || '',
       comandaAtualId: comandaRef.id,
       horaEntrada: new Date().toISOString(),
       tipoIngresso: finalTipoIngresso,
       subTipoIngresso: isLocacao ? (isParticipanteExtra ? 'Participante Extra' : 'Cota Inclusa') : finalSubTipoVip,
       codigoSite: (tipoIngresso === 'site' && !isVitalicio) ? codigoSite : null,
       creditoVoucher: finalCreditoVoucher,
       voucherConsumacao: finalCreditoVoucher,
       codigoConsumacao: finalCodigoVoucherAplicado,
       isNovoCliente: isNovoClienteVal,
       primeiroCadastro: isPrimeiroCadastroBalcao || isPrimeiroCadastroSite,
       temEstrelaVisitas: hasStarVisitsVal,
       visitas90Dias: clientVisits90Days,
       totalVisitas: clientVisitsCount || 0,
       isAniversariante: isAniversarianteVal,
       isVipCortesia: isVitalicio || isVipVal,
       isVipVitalicio: isVitalicio,
       isAntecipado: !isVitalicio && isAntecipadoVal,
       isPromo: !isVitalicio && isPromoVal
    });

    // Se o armario selecionado automaticamente for diferente do armario clicado originally,
    // garantimos devolver o original como disponivel
    if (targetArmarioId !== armario.id) {
       batch.update(doc(db, 'pdv_armarios', armario.id), {
          status: 'livre',
          clienteNome: null,
          comandaAtualId: null,
          horaEntrada: null,
          tipoIngresso: null,
          subTipoIngresso: null,
          codigoSite: null,
          isNovoCliente: false,
          isAniversariante: false,
          isVipCortesia: false,
          isAntecipado: false,
          isPromo: false
       });
    }

    // Se o ingresso do site possuía outro armário previamente reservado (ex: alocado no checkout ou por antecipação),
    // liberamos o outro armário para não ficar duplicado como reservado no sistema
    if (tipoIngresso === 'site' && codigoSite) {
       try {
          const otherReservedQuery = query(
             collection(db, 'pdv_armarios'),
             where('codigoSite', '==', codigoSite.trim())
          );
          const otherReservedSnap = await getDocs(otherReservedQuery);
          otherReservedSnap.forEach(d => {
             if (d.id !== targetArmarioId) {
                batch.update(d.ref, {
                   status: 'livre',
                   clienteNome: '',
                   clienteEmail: '',
                   clienteWhatsapp: '',
                   clienteCpf: '',
                   codigoSite: '',
                   eventDate: null,
                   reservadoEm: null,
                   comandaAtualId: ''
                });
             }
          });
       } catch (eOtherArm) {
          console.error("Erro ao desocupar armário reservado anterior:", eOtherArm);
       }

       try {
          const qComp = query(collection(db, 'compras'), where('codigoIngresso', '==', codigoSite.trim()));
          const snapComp = await getDocs(qComp);
          snapComp.forEach(cd => {
             const compUpdates: any = { 
                armarioAlocado: targetArmarioNumero,
                comandaId: comandaRef.id,
                usado: true,
                status: 'usado',
                validadoNoPDV: true,
                dataUso: new Date().toISOString()
              };
              if (isPrimeiroCadastroSite) {
                compUpdates.voucherConsumacaoUsado = true;
                compUpdates.dataUsoVoucherConsumacao = new Date().toISOString();
              }
             batch.update(cd.ref, compUpdates);
          });
       } catch (eCompUp) {
          console.error("Erro ao sincronizar armarioAlocado na compra:", eCompUp);
       }
    }

    if (voucherValidado && clienteId && clienteId.length > 5) { // Ensure it's a real document ID
       const currentTags: string[] = selectedClient.tags || [];
       const updatedTags = Array.from(new Set([
          ...currentTags.filter((t: string) => t !== 'NEW'),
          'MEMBROS'
       ]));
       const colName = selectedClient?.source === 'crm_contatos' ? 'crm_contatos' : 'leads';
       batch.update(doc(db, colName, clienteId), {
          voucherStatus: 'Utilizado',
          tags: updatedTags,
          status: 'ATIVO'
       });
    }

    // Se o cliente utilizou o VIP da Promoção REPLAY na segunda-feira, dar baixa imediata no cadastro
    if (tipoIngresso === 'promo' && (subTipoPromo || '').toUpperCase() === 'REPLAY' && clienteId && clienteId.length > 5 && selectedClient?.source === 'crm_contatos') {
       const activeReplayUsed = getActiveReplayVip(selectedClient);
       if (activeReplayUsed) {
          const usedAtISO = new Date().toISOString();
          const updatedReplayVouchers = (selectedClient.vouchers || []).map((v: any) => {
             if (v?.promoId === 'promo_replay' && v?.validMondayYMD === activeReplayUsed.validMondayYMD) {
                return { ...v, status: 'Utilizado', usedAt: usedAtISO };
             }
             return v;
          });
          batch.update(doc(db, 'crm_contatos', clienteId), {
             replayVip: { ...activeReplayUsed, status: 'Utilizado', usedAt: usedAtISO },
             vouchers: updatedReplayVouchers,
             historico: arrayUnion({
                date: usedAtISO,
                description: `VIP Replay (${activeReplayUsed.code}) utilizado na entrada de Segunda-feira.`,
                canal: 'PDV'
             })
          });
       }
    }

    try {
       await batch.commit();
       console.log("Comanda aberta e armários atualizados de forma atômica!");
    } catch (eBatch: any) {
       console.error("Erro ao commitar batch de abertura de comanda:", eBatch);
       alert("Erro ao salvar dados de abertura de comanda.");
       return;
    }

    try {
      const { addOrUpdateCRMContact } = await import('../../../utils/crm');
      const passTags = ['BALCÃO'];
      if (tipoIngresso === 'vip') passTags.push('VIP');

      let n = clienteNome;
      let s = '';
      const np = n.split(' ');
      if (np.length > 1) {
          n = np[0];
          s = np.slice(1).join(' ');
      }

      await addOrUpdateCRMContact(
        {
          nome: n,
          sobrenome: s,
          whatsapp: clienteWhatsapp,
          email: clienteEmail,
          eventoNome: eventoCaixa?.title || '',
          tags: passTags
        },
        'PDV',
        `Abertura de armário no PDV (${eventoCaixa?.title || 'Caixa'}). Ingresso: ${tipoIngresso}`,
        valorEntrada
      );

      // Disparar automação de e-mail de entrada no PDV (pdv_cadastro)
      const emailToUse = clienteEmail || selectedClient?.email;
      if (emailToUse) {
        fetch('/api/admin/automations/trigger-flow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            flowId: 'pdv_cadastro',
            recipient: String(emailToUse).toLowerCase(),
            data: {
              nome: clienteNome,
              evento: eventoCaixa?.title || 'Upgrade Club',
              comandaId: comandaRef.id
            },
            idempotencyKey: `pdv_cadastro_${comandaRef.id}`
          })
        }).catch(e => console.error("Erro ao disparar fluxo pdv_cadastro:", e));
      }

      // Promoção REPLAY automática no balcão: cliente cadastrado comprando ingresso pago (balcão ou site) em Sex/Sáb/Dom ganha VIP para a próxima Segunda-feira + e-mail automático
      const isPaidReplayQualifying =
        !isLocacao &&
        !isVitalicio &&
        (tipoIngresso === 'balcao' || tipoIngresso === 'site' || (tipoIngresso === 'promo' && ['NOVATOS', 'FIRST TIME'].includes((subTipoPromo || '').toUpperCase())));

      const eventDateForReplay = eventoCaixa?.date || new Date();
      if (isPaidReplayQualifying && isReplayQualifyingDay(eventDateForReplay)) {
        fetch('/api/pdv/grant-replay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contactId: selectedClient?.source === 'crm_contatos' ? selectedClient.id : undefined,
            email: emailToUse || '',
            phone: clienteWhatsapp,
            document: clienteCpf,
            name: clienteNome,
            eventDate: typeof eventDateForReplay === 'string' ? eventDateForReplay : new Date().toISOString(),
            eventTitle: eventoCaixa?.title || 'Balcão PDV',
            canal: tipoIngresso === 'site' ? 'site' : 'balcao'
          })
        }).catch(errReplay => console.error("Erro ao processar Promoção Replay no PDV:", errReplay));
      }

      // Sincronizar com Google Planilhas via backend (Ingressos - Origem: Balcão)
      await fetch('/api/sheets/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'Ingressos',
          data: {
            nome: n,
            sobrenome: s,
            whatsapp: clienteWhatsapp,
            email: clienteEmail,
            cpf: cpf,
            evento: eventoCaixa?.title || 'Caixa',
            dataEvento: eventoCaixa?.date || '',
            valor: valorEntrada,
            origem: 'Balcão'
          }
        })
      }).catch(err => console.error("Erro ao sincronizar check-in do PDV para Google Sheets:", err));
    } catch(err) {
      console.error("Erro ao registrar no CRM a abertura de armário:", err);
    } finally {
      setIsSubmitting(false);
    }

    onSuccess({ clienteId, clienteNome, clienteWhatsapp, clienteEmail, comandaId: comandaRef.id, armarioNumero: targetArmarioNumero, tipoIngresso: isLocacao ? 'Locação' : tipoIngresso, isNovoCliente: isNovoClienteVal });
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-[999999] flex items-center justify-center p-4">
       <div className="bg-[#111]/90 border border-white/10 p-8 rounded-lg max-w-2xl w-full shadow-2xl relative global-responsive-modal">
          <button onClick={onClose} className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors">
            <X size={24} />
          </button>
          
          <div className="flex items-center gap-3 mb-6">
             <div className="w-12 h-12 rounded-full bg-[#d10a0a]/20 text-[#d10a0a] flex items-center justify-center">
               <Target size={24} />
             </div>
             <div>
                <h3 className="font-oswald md:font-alfa font-bold text-2xl text-white uppercase tracking-wider">Abertura: Armário {armario.numero}</h3>
                <p className="font-barlow text-gray-400">Identificação do cliente obrigatória.</p>
             </div>
          </div>

          {view === 'search' && (
            <div>
               <div className="flex flex-col md:flex-row gap-2 mb-6">
                  <div className="relative flex-1">
                     <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"><MagnifyingGlass size={20} /></span>
                     <input 
                       type="text" 
                       value={searchTerm}
                       onChange={e => setSearchTerm(e.target.value)}
                       placeholder="Buscar por Nome, CPF, WhatsApp ou E-mail..." 
                       className="w-full bg-black border border-white/20 p-4 pl-12 text-white font-barlow focus:border-[#d10a0a] outline-none rounded"
                     />
                  </div>
                  <button type="button" onClick={() => setView('new')} className="bg-[#d10a0a] text-white border border-[#d10a0a] flex items-center justify-center px-4 py-4 rounded hover:bg-[#b00808] transition-colors shadow-lg cursor-pointer" title="Cadastrar Novo Cliente">
                     <User size={24} />
                     <span className="ml-1 font-oswald md:font-alfa font-bold font-bold text-xl uppercase leading-none">+</span>
                  </button>
               </div>

               <div className="border border-white/5 rounded min-h-[250px] max-h-[300px] overflow-y-auto mb-4 bg-black p-2">
                  {isSearching && <p className="text-gray-500 p-4 text-center font-barlow">Buscando...</p>}
                  {!isSearching && searchResults.length === 0 && searchTerm && (
                     <div className="text-center p-8">
                        <p className="text-gray-500 font-barlow mb-4">Nenhum cliente encontrado com esse termo.</p>
                     </div>
                  )}
                  {!isSearching && searchResults.length > 0 && (
                     <div className="flex flex-col gap-2">
                        {searchResults.map(res => (
                           <button onClick={() => handleSelectClient(res)} key={res.id} className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white/5 p-4 rounded hover:bg-white/10 hover:border-[#d10a0a] border border-transparent transition-all text-left gap-2">
                              <div>
                                <h4 className="font-oswald md:font-alfa font-bold text-lg text-white">{formatName(cleanClientName(res.name))}</h4>
                                <div className="flex gap-4 font-barlow text-sm text-gray-400 mt-1">
                                   {res.whatsapp && <span className="flex items-center gap-1"><WhatsappLogo /> {formatPhone(res.whatsapp)}</span>}
                                   {res.email && <span className="flex items-center gap-1"><EnvelopeSimple /> {res.email}</span>}
                                </div>
                              </div>
                              <div className="text-[#d10a0a] font-oswald uppercase text-sm tracking-widest">Avançar</div>
                           </button>
                        ))}
                     </div>
                  )}
               </div>
            </div>
          )}

          {view === 'new' && (
            <form onSubmit={handleCreateClient} className="space-y-4">
                {duplicateClientMatch && (
                   <div className={`p-4 rounded-lg flex flex-col gap-3 shadow-xl animate-fadeIn border-2 ${
                     duplicateClientMatch.field === 'nome' 
                       ? 'bg-amber-500/15 border-amber-500/60' 
                       : 'bg-red-500/15 border-red-500/60'
                   }`}>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                         <div>
                            <div className="flex items-center gap-2 mb-1">
                               <span className={`font-oswald text-xs uppercase font-bold px-2 py-0.5 rounded tracking-wider ${
                                 duplicateClientMatch.field === 'nome' 
                                   ? 'bg-amber-500 text-black' 
                                   : 'bg-red-500 text-white'
                               }`}>
                                  {duplicateClientMatch.field === 'nome' ? 'HOMÔNIMO DETECTADO' : 'DUPLICIDADE BLOQUEADA'}
                               </span>
                            </div>
                            <p className="font-barlow text-gray-200 text-sm">
                               {duplicateClientMatch.field === 'nome' ? (
                                 <>Já existe um cliente cadastrado com este Nome e Sobrenome: <strong className="text-amber-400">{cleanClientName(duplicateClientMatch.client.name)}</strong>.</>
                               ) : (
                                 <>O <strong>{duplicateClientMatch.fieldLabel}</strong> ({duplicateClientMatch.conflictingValue}) já pertence a <strong className="text-red-400">{cleanClientName(duplicateClientMatch.client.name)}</strong>. WhatsApp, E-mail e CPF são únicos e não podem ser duplicados.</>
                               )}
                            </p>
                         </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-2 border-t border-white/10 w-full">
                         <button
                            type="button"
                            onClick={() => {
                               const cli = duplicateClientMatch.client;
                               setDuplicateClientMatch(null);
                               setConflictModalMatch(null);
                               handleSelectClient(cli);
                            }}
                            className="w-full bg-white/10 hover:bg-white/20 active:bg-white/5 text-gray-200 font-oswald font-bold uppercase text-xs tracking-wider py-2.5 px-3 rounded transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
                         >
                            <span>Usar cadastro existente ({cleanClientName(duplicateClientMatch.client.name)})</span>
                         </button>

                         {duplicateClientMatch.field === 'nome' && (
                           <button
                              type="button"
                              onClick={async () => {
                                 setDuplicateClientMatch(null);
                                 setConflictModalMatch(null);
                                 await executeCreateClient();
                              }}
                              className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase text-xs tracking-wider py-2.5 px-3 rounded transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer text-center"
                           >
                              <span>Confirmar que é outra pessoa (Homônimo) e cadastrar</span>
                           </button>
                         )}
                      </div>
                   </div>
                )}

                {successNotice && (
                   <div className="bg-emerald-500/20 border-2 border-emerald-500/60 p-3.5 rounded-lg text-emerald-300 font-barlow text-sm font-semibold flex items-center gap-2.5 animate-fadeIn shadow-lg">
                      <CheckCircle size={20} weight="bold" className="text-emerald-400 shrink-0" />
                      <span>{successNotice}</span>
                   </div>
                )}

                {formErrors.general && (
                   <div className="bg-red-500/20 border border-red-500 p-3.5 rounded-lg text-red-400 font-barlow text-sm font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse">
                      <div className="flex items-center gap-2">
                         <span>⚠️ {formErrors.general}</span>
                      </div>
                      {duplicateClientMatch && (
                        <button
                          type="button"
                          disabled={transferringField}
                          onClick={() => handleTransferDuplicateField(duplicateClientMatch)}
                          className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase text-xs tracking-wider px-3 py-1.5 rounded transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <ArrowsLeftRight size={14} weight="bold" />
                          <span>Transferir para este cadastro</span>
                        </button>
                      )}
                   </div>
                )}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <ValidatedInput
                    label="Nome *"
                    value={nome}
                    onChange={e=>setNome(formatName(e.target.value))}
                    required
                    error={formErrors.nome}
                    onClearError={() => setFormErrors({ ...formErrors, nome: '', general: '' })}
                 />
                 <ValidatedInput
                    label="Sobrenome *"
                    value={sobrenome}
                    onChange={e=>setSobrenome(formatName(e.target.value))}
                    required
                    error={formErrors.sobrenome}
                    onClearError={() => setFormErrors({ ...formErrors, sobrenome: '', general: '' })}
                 />
               </div>
               <p className="font-oswald text-[11px] uppercase tracking-wider text-gray-400 mt-2 mb-1">
                  Preencha pelo menos um dado de contato/documento (WhatsApp, E-mail ou CPF) *:
               </p>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <ValidatedInput
                    label="WhatsApp"
                    value={whatsapp}
                    onChange={e=>{ const clean = e.target.value.replace(/\D/g, ''); setWhatsapp(clean ? formatPhone(e.target.value) : ''); }}
                    placeholder="(11) 98029-5452"
                    error={formErrors.whatsapp}
                    onClearError={() => setFormErrors({ ...formErrors, whatsapp: '', general: '' })}
                 />
                 <ValidatedInput
                    label="E-mail"
                    type="email"
                    value={email}
                    onChange={e=>setEmail(e.target.value)}
                    placeholder="cliente@email.com"
                    error={formErrors.email}
                    onClearError={() => setFormErrors({ ...formErrors, email: '', general: '' })}
                 />
               </div>
               <div>
                  <div className="flex gap-2 mb-1 items-end">
                     <select value={docType} onChange={e=>setDocType(e.target.value)} className="bg-black text-gray-400 text-xs font-oswald uppercase tracking-widest outline-none py-0.5">
                       <option value="cpf">CPF</option>
                       <option value="passaporte">Passaporte</option>
                     </select>
                  </div>
                  <ValidatedInput
                     value={cpf}
                     onChange={e=>setCpf(docType === 'cpf' ? formatCPF(e.target.value) : e.target.value)}
                     placeholder={docType === 'cpf' ? '000.000.000-00' : 'Número do passaporte'}
                     error={formErrors.cpf}
                     onClearError={() => setFormErrors({ ...formErrors, cpf: '', general: '' })}
                  />
               </div>
               
               <div className="flex gap-4 pt-4 border-t border-white/10 mt-6">
                  <button type="button" onClick={() => { setFormErrors({}); setView('search'); }} className="flex-1 bg-white/5 text-white font-oswald uppercase tracking-widest py-3 rounded hover:bg-white/10 transition-colors">Voltar</button>
                  <button 
                    type="submit" 
                    disabled={isCheckingDuplicates || !nome.trim() || (!whatsapp.replace(/\D/g, '').length && !cpf.replace(/\D/g, '').length)}
                    className={`flex-1 font-oswald font-bold text-lg uppercase py-3 rounded transition-all flex items-center justify-center gap-2 ${
                      nome.trim() && (whatsapp.replace(/\D/g, '').length >= 10 || cpf.replace(/\D/g, '').length >= 11 || (docType === 'passaporte' && cpf.trim().length >= 4))
                        ? 'bg-[#d10a0a] text-white hover:bg-[#b00808] cursor-pointer shadow-[0_0_15px_rgba(209,10,10,0.4)]'
                        : 'bg-white/10 text-gray-500 cursor-not-allowed opacity-50'
                    }`}
                  >
                    {isCheckingDuplicates ? 'Verificando cadastro...' : 'Avançar'}
                  </button>
               </div>
               <p className="text-[11px] text-gray-400 font-barlow italic text-center mt-2">
                  * É obrigatório informar o Nome e pelo menos WhatsApp ou CPF/Documento para abrir comanda.
               </p>
            </form>
          )}

          {view === 'confirm_client' && (
            <form onSubmit={handleConfirmClient} className="space-y-4">
                {(!whatsapp.replace(/\D/g, '').length && !cpf.replace(/\D/g, '').length && !email.trim().length) ? (
                   <div className="bg-amber-500/20 border-2 border-amber-500/60 p-4 rounded-lg flex items-center gap-3 text-amber-300 font-barlow text-sm font-semibold shadow-xl animate-fadeIn">
                      <span className="text-2xl">⚠️</span>
                      <div>
                         <p className="font-oswald uppercase tracking-wider text-amber-400 font-bold text-base">Cadastro Incompleto (Sem E-mail, WhatsApp ou CPF)</p>
                         <p className="text-gray-200 text-xs mt-0.5">
                            Este contato não possui <strong>E-mail válido</strong>, <strong>WhatsApp</strong> nem <strong>CPF</strong> cadastrado. É <strong>obrigatório</strong> informar pelo menos um desses 3 dados para prosseguir e abrir a comanda.
                         </p>
                      </div>
                   </div>
                ) : (!whatsapp.replace(/\D/g, '').length && !cpf.replace(/\D/g, '').length) ? (
                   <div className="bg-amber-500/20 border-2 border-amber-500/60 p-4 rounded-lg flex items-center gap-3 text-amber-300 font-barlow text-sm font-semibold shadow-xl animate-fadeIn">
                      <span className="text-2xl">⚠️</span>
                      <div>
                         <p className="font-oswald uppercase tracking-wider text-amber-400 font-bold text-base">Contato Sem WhatsApp e Sem CPF</p>
                         <p className="text-gray-200 text-xs mt-0.5">
                            Este contato não possui <strong>WhatsApp</strong> nem <strong>CPF</strong> cadastrado. É <strong>obrigatório</strong> informar pelo menos um desses dados para prosseguir e abrir a comanda.
                         </p>
                      </div>
                   </div>
                ) : null}
                {duplicateClientMatch && (
                   <div className="bg-amber-500/15 border-2 border-amber-500/60 p-4 rounded-lg flex flex-col gap-3 shadow-xl animate-fadeIn">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                         <div>
                            <div className="flex items-center gap-2 mb-1">
                               <span className="bg-amber-500 text-black font-oswald text-xs uppercase font-bold px-2 py-0.5 rounded tracking-wider">
                                  CLIENTE JÁ CADASTRADO
                               </span>
                            </div>
                            <p className="font-barlow text-gray-200 text-sm">
                               Já existe cadastro com este <strong>{duplicateClientMatch.fieldLabel}</strong> em nome de <strong className="text-amber-400">{cleanClientName(duplicateClientMatch.client.name)}</strong>.
                            </p>
                         </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-2 border-t border-amber-500/20 w-full">
                         <button
                            type="button"
                            onClick={() => {
                               const cli = duplicateClientMatch.client;
                               setDuplicateClientMatch(null);
                               handleSelectClient(cli);
                            }}
                            className="w-full bg-white/10 hover:bg-white/20 active:bg-white/5 text-gray-200 font-oswald font-bold uppercase text-xs tracking-wider py-2.5 px-3 rounded transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
                         >
                            <span>Usar este cadastro</span>
                         </button>

                         <button
                            type="button"
                            disabled={transferringField}
                            onClick={() => handleTransferDuplicateField(duplicateClientMatch)}
                            className="w-full bg-[#d10a0a] hover:bg-[#b00808] active:scale-[0.99] text-white font-oswald font-bold uppercase text-xs tracking-wider py-2.5 px-3 rounded transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-center"
                         >
                            <ArrowsLeftRight size={16} weight="bold" />
                            <span>
                               {transferringField 
                                 ? "Transferindo..." 
                                 : "Transferir para este cadastro"
                               }
                            </span>
                         </button>
                      </div>
                   </div>
                )}

                {successNotice && (
                   <div className="bg-emerald-500/20 border-2 border-emerald-500/60 p-3.5 rounded-lg text-emerald-300 font-barlow text-sm font-semibold flex items-center gap-2.5 animate-fadeIn shadow-lg">
                      <CheckCircle size={20} weight="bold" className="text-emerald-400 shrink-0" />
                      <span>{successNotice}</span>
                   </div>
                )}

                {formErrors.general && (
                   <div className="bg-red-500/20 border border-red-500 p-3.5 rounded-lg text-red-400 font-barlow text-sm font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse">
                      <div className="flex items-center gap-2">
                         <span>⚠️ {formErrors.general}</span>
                      </div>
                      {duplicateClientMatch && (
                        <button
                          type="button"
                          disabled={transferringField}
                          onClick={() => handleTransferDuplicateField(duplicateClientMatch)}
                          className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase text-xs tracking-wider px-3 py-1.5 rounded transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <ArrowsLeftRight size={14} weight="bold" />
                          <span>Transferir para este cadastro</span>
                        </button>
                      )}
                   </div>
                )}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <ValidatedInput
                    label="Nome *"
                    value={nome}
                    onChange={e=>setNome(formatName(e.target.value))}
                    required
                    error={formErrors.nome}
                    onClearError={() => setFormErrors({ ...formErrors, nome: '', general: '' })}
                 />
                 <ValidatedInput
                    label="Sobrenome *"
                    value={sobrenome}
                    onChange={e=>setSobrenome(formatName(e.target.value))}
                    required
                    error={formErrors.sobrenome}
                    onClearError={() => setFormErrors({ ...formErrors, sobrenome: '', general: '' })}
                 />
               </div>
               <p className="font-oswald text-[11px] uppercase tracking-wider text-gray-400 mt-2 mb-1">
                  Preencha pelo menos um dado de contato/documento (WhatsApp, E-mail ou CPF) *:
               </p>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <ValidatedInput
                    label="WhatsApp"
                    value={whatsapp}
                    onChange={e=>{ const clean = e.target.value.replace(/\D/g, ''); setWhatsapp(clean ? formatPhone(e.target.value) : ''); }}
                    placeholder="(11) 98029-5452"
                    error={formErrors.whatsapp}
                    onClearError={() => setFormErrors({ ...formErrors, whatsapp: '', general: '' })}
                 />
                 <ValidatedInput
                    label="E-mail"
                    type="email"
                    value={email}
                    onChange={e=>setEmail(e.target.value)}
                    placeholder="cliente@email.com"
                    error={formErrors.email}
                    onClearError={() => setFormErrors({ ...formErrors, email: '', general: '' })}
                 />
               </div>
               <div>
                  <div className="flex gap-2 mb-1 items-end">
                     <select value={docType} onChange={e=>setDocType(e.target.value)} className="bg-black text-gray-400 text-xs font-oswald uppercase tracking-widest outline-none py-0.5">
                       <option value="cpf">CPF</option>
                       <option value="passaporte">Passaporte</option>
                     </select>
                  </div>
                  <ValidatedInput
                     value={cpf}
                     onChange={e=>setCpf(docType === 'cpf' ? formatCPF(e.target.value) : e.target.value)}
                     placeholder={docType === 'cpf' ? '000.000.000-00' : 'Número do passaporte'}
                     error={formErrors.cpf}
                     onClearError={() => setFormErrors({ ...formErrors, cpf: '', general: '' })}
                  />
               </div>
               
               <div className="flex gap-4 pt-4 border-t border-white/10 mt-6">
                  <button type="button" onClick={() => { setFormErrors({}); setView('search'); }} className="flex-1 bg-white/5 text-white font-oswald uppercase tracking-widest py-3 rounded hover:bg-white/10 transition-colors">Voltar</button>
                  <button 
                    type="submit" 
                    disabled={isCheckingDuplicates || !nome.trim() || (!whatsapp.replace(/\D/g, '').length && !cpf.replace(/\D/g, '').length)}
                    className={`flex-1 font-oswald font-bold text-lg uppercase py-3 rounded transition-all flex items-center justify-center gap-2 ${
                      nome.trim() && (whatsapp.replace(/\D/g, '').length >= 10 || cpf.replace(/\D/g, '').length >= 11 || (docType === 'passaporte' && cpf.trim().length >= 4))
                        ? 'bg-[#d10a0a] text-white hover:bg-[#b00808] cursor-pointer shadow-[0_0_15px_rgba(209,10,10,0.4)]'
                        : 'bg-white/10 text-gray-500 cursor-not-allowed opacity-50'
                    }`}
                  >
                    {isCheckingDuplicates ? 'Verificando cadastro...' : 'Confirmar & Avançar'}
                  </button>
               </div>
               <p className="text-[11px] text-gray-400 font-barlow italic text-center mt-2">
                  * É obrigatório confirmar o Nome e pelo menos WhatsApp ou CPF para abrir a comanda.
               </p>
            </form>
          )}

          {view === 'ingresso' && (
             <div className="space-y-6">
                <div className="bg-white/5 p-4 rounded border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                   <div>
                      <h4 className="font-barlow text-gray-400 text-sm">Cliente Vinculado:</h4>
                      <p className="font-oswald md:font-alfa font-bold text-white text-xl">{cleanClientName(selectedClient?.name)}</p>
                   </div>
                   {isNewlyCreatedClient ? (
                       <span className="self-start sm:self-center px-3 py-1.5 rounded-full text-xs font-oswald uppercase tracking-wider text-blue-300 bg-blue-500/20 border border-blue-500/40 inline-flex items-center gap-1.5 shadow-sm font-bold">
                          TAG NOVO (1º CADASTRO BALCÃO)
                       </span>
                    ) : (
                       <span className={`self-start sm:self-center px-3 py-1.5 rounded-full text-xs font-oswald uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm font-bold ${
                          hasStarVisits
                             ? "text-amber-300 bg-amber-500/20 border border-amber-500/40"
                             : "text-slate-200 bg-slate-700/60 border border-slate-500/40"
                       }`}>
                          {hasStarVisits && <Star size={14} weight="fill" className="text-amber-400 shrink-0" />}
                          {hasStarVisits
                             ? `⭐ TAG CLIENTE (${clientVisitsCount} visitas • Frequente)`
                             : `TAG CLIENTE ${clientVisitsCount && clientVisitsCount > 0 ? `(${clientVisitsCount + 1}ª visita)` : `(JÁ CADASTRADO)`}`
                          }
                       </span>
                    )}
                </div>

                 {/* BLOCO DA RESERVA: TAG COM NOME DO EVENTO E DATA DA COMPRA */}
                  {armario && armario.status === 'reservado' && (
                     <div className="flex flex-col gap-2 my-4">
                        <div className="bg-gradient-to-r from-purple-950/60 to-purple-900/40 border border-purple-500/40 p-4 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
                           <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                 {(() => {
                                    const isMelhorClienteVip = !!(
                                       armario?.isTop30Vip ||
                                       armario?.subTipoVip === 'melhor_cliente' ||
                                       armario?.subTipoIngresso === 'melhor_cliente' ||
                                       (armario?.codigoSite && String(armario?.codigoSite).startsWith('VIPENTRADA-')) ||
                                       (armario?.eventoNome && String(armario?.eventoNome).includes('Entrada VIP Cortesia')) ||
                                       selectedClient?.isTop30 ||
                                       selectedClient?.top30Ranking
                                    );

                                    if (isMelhorClienteVip) {
                                       const dataFmt = armario?.eventDate 
                                          ? (armario.eventDate.includes('-') ? armario.eventDate.split('-').slice(1).reverse().join('/') : armario.eventDate) 
                                          : '31/10';
                                       const festaFmt = armario?.eventoNome 
                                          ? armario.eventoNome.replace(/^(Antecipado:\s*|Ingresso:\s*)/i, '').replace(/\(Entrada VIP Cortesia\)/i, '').trim()
                                          : 'Festa de Sábado (Pig Rush)';
                                       return (
                                          <>
                                             <span className="bg-purple-600 text-amber-300 border border-amber-400/50 font-oswald text-[11px] uppercase font-bold px-2.5 py-0.5 rounded tracking-wider shadow-sm flex items-center gap-1">
                                                ★ Entrada VIP
                                             </span>
                                             <span className="bg-purple-900/80 text-purple-200 font-oswald text-xs uppercase px-2.5 py-0.5 rounded border border-purple-400/40 font-bold tracking-wider">
                                                {dataFmt} • {festaFmt || 'Festa de Sábado (Pig Rush)'}
                                             </span>
                                          </>
                                       );
                                    }

                                    const rawNome = reservaInfo?.eventoNome || armario?.eventoNome || 'Hot Men';
                                    const semEvento = rawNome.replace(/^evento\s*:\s*/i, '').trim();
                                    const formatado = semEvento.toLowerCase().startsWith('antecipado') 
                                       ? semEvento 
                                       : `ANTECIPADO: ${semEvento}`;
                                    return (
                                       <>
                                          <span className="bg-purple-600 text-white font-oswald text-[10px] uppercase font-bold px-2.5 py-0.5 rounded tracking-wider shadow-sm">
                                             RESERVA DO SITE
                                          </span>
                                          <span className="bg-purple-900/80 text-purple-200 font-oswald text-xs uppercase px-2.5 py-0.5 rounded border border-purple-400/40 font-bold tracking-wider">
                                             {formatado}
                                          </span>
                                       </>
                                    );
                                 })()}
                              </div>
                              {(() => {
                                 const isMelhorClienteVip = !!(
                                    armario?.isTop30Vip ||
                                    armario?.subTipoVip === 'melhor_cliente' ||
                                    armario?.subTipoIngresso === 'melhor_cliente' ||
                                    (armario?.codigoSite && String(armario?.codigoSite).startsWith('VIPENTRADA-')) ||
                                    (armario?.eventoNome && String(armario?.eventoNome).includes('Entrada VIP Cortesia')) ||
                                    selectedClient?.isTop30 ||
                                    selectedClient?.top30Ranking
                                 );

                                 if (isMelhorClienteVip) {
                                    return (
                                       <p className="font-barlow text-amber-300 text-xs mt-1 font-semibold flex items-center gap-1.5">
                                          <span>⭐</span>
                                          <span>Cliente que mais consumiu nos últimos 90 dias</span>
                                       </p>
                                    );
                                 }

                                 return (
                                    <p className="font-barlow text-gray-300 text-xs mt-1">
                                       Ingresso comprado: <strong className="text-white">{formatarDataCompra(reservaInfo?.dataCompra || armario?.dataReserva || armario?.createdAt)}</strong>
                                    </p>
                                 );
                              })()}
                           </div>
                        </div>

                     </div>
                  )}

                 {/* Vouchers VIP (Promoções) */}
                 {selectedClient?.vouchers && selectedClient.vouchers.filter((v:any) => ['ativo', 'disponivel', 'disponível', 'valido', 'válido'].includes(String(v.status || '').toLowerCase().trim())).length > 0 && (
                    <div className="bg-purple-500/10 border border-purple-500/30 p-4 rounded-lg flex flex-col gap-2 my-4">
                       <h4 className="font-oswald uppercase tracking-widest text-purple-400 font-bold text-xs flex items-center gap-2">
                          <i className="ph-fill ph-ticket"></i> Vouchers VIP Disponíveis
                       </h4>
                       <div className="space-y-3 mt-2">
                          {selectedClient.vouchers.filter((v:any) => ['ativo', 'disponivel', 'disponível', 'valido', 'válido'].includes(String(v.status || '').toLowerCase().trim())).map((voucher: any, index: number) => (
                             <div key={index} className="bg-black/50 border border-white/10 p-3 rounded text-sm">
                                <div className="flex justify-between items-start mb-2">
                                   <div>
                                      <strong className="font-oswald text-purple-300 uppercase tracking-widest block">{voucher.promoNome || 'Voucher VIP'}</strong>
                                      <span className="font-barlow text-gray-400 text-xs">Para: {voucher.eventTitle || voucher.diasValidos?.join(', ') || 'Semanal'}</span>
                                   </div>
                                   <span className="font-mono text-purple-400 font-bold bg-purple-950/80 px-2 py-0.5 rounded border border-purple-500/30">{voucher.code}</span>
                                </div>
                                
                                {!voucherValidado ? (
                                   <div className="mt-2 pt-2 border-t border-dashed border-white/10 flex flex-wrap gap-2">
                                      <input
                                         type="text"
                                         placeholder="Código do voucher"
                                         value={inputCodigoVoucher}
                                         onChange={e => { setInputCodigoVoucher(e.target.value); setVoucherError(''); }}
                                         className="bg-black border border-white/20 p-2 text-white font-mono uppercase text-xs rounded flex-1 focus:border-purple-500 outline-none min-w-[140px]"
                                      />
                                      <button
                                         type="button"
                                         onClick={() => {
                                            const cleanCode = voucher.code.toUpperCase().trim();
                                            setInputCodigoVoucher(cleanCode);
                                            setVoucherValidado(true);
                                            setVoucherError('');
                                            setTipoIngresso('vip');
                                            setSubTipoVip('convidado');
                                         }}
                                         className="bg-purple-600 hover:bg-purple-500 text-white px-3 py-2 font-oswald uppercase tracking-widest text-[10px] rounded transition-colors font-bold shadow-md"
                                      >
                                         ⚡ Aplicar VIP Direto
                                      </button>
                                      <button
                                         type="button"
                                         onClick={() => {
                                            const cleanInput = inputCodigoVoucher.toUpperCase().trim();
                                            if (cleanInput === voucher.code.toUpperCase().trim()) {
                                               setVoucherValidado(true);
                                               setVoucherError('');
                                               setTipoIngresso('vip');
                                               setSubTipoVip('convidado');
                                            } else {
                                               setVoucherError('Código incorreto!');
                                            }
                                         }}
                                         className="bg-white/10 hover:bg-white/20 text-white px-3 py-2 font-oswald uppercase tracking-widest text-[10px] rounded transition-colors font-bold"
                                      >
                                         Validar
                                      </button>
                                   </div>
                                ) : (
                                   <div className="mt-2 bg-green-500/10 border border-green-500 p-2 text-green-500 rounded text-xs font-oswald uppercase font-bold text-center">
                                      ✅ VOUCHER VIP VALIDADO! ENTRADA LIBERADA.
                                   </div>
                                )}
                                {voucherError && <p className="text-xs text-red-500 font-barlow mt-2">{voucherError}</p>}
                             </div>
                          ))}
                       </div>
                    </div>
                 )}

                 {/* Benefício VIP Vitalício */}
                  {(isVipVitalicio(selectedClient) || isVipVitalicio({ nome, sobrenome, email, whatsapp, cpf })) && (
                     <div className="bg-gradient-to-r from-amber-950/80 via-[#2a1a08] to-amber-900/40 border-2 border-amber-500/80 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 my-4 shadow-[0_0_25px_rgba(245,158,11,0.3)]">
                        <div className="flex items-center gap-3">
                           <div className="w-12 h-12 rounded-full bg-amber-500/20 border-2 border-amber-500/80 flex items-center justify-center text-amber-400 shrink-0 text-2xl shadow-inner">
                              👑
                           </div>
                           <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                 <span className="font-oswald uppercase tracking-wider text-amber-300 font-black text-sm">
                                    PARCEIRO
                                 </span>
                                 <span className="bg-amber-500 text-black text-[10px] font-oswald font-black px-2 py-0.5 rounded uppercase tracking-wider shadow">
                                    ISENÇÃO TOTAL
                                 </span>
                              </div>
                              <p className="font-barlow text-gray-200 text-xs mt-1">
                                 Entrada 100% gratuita (R$ 0,00) em todas as comandas e eventos.
                              </p>
                           </div>
                        </div>
                        <div className="px-4 py-2 rounded-lg bg-amber-500 text-black font-oswald uppercase text-xs font-black tracking-wider shadow-lg shrink-0">
                           ✓ ENTRADA R$ 0,00
                        </div>
                     </div>
                  )}

                 {/* Benefício REPLAY VIP Automático (Vinculado ao Cadastro) */}
                 {(() => {
                    const activeReplay = getActiveReplayVip(selectedClient);
                    if (!activeReplay) return null;
                    const usableToday = isReplayUsableToday(activeReplay);
                    const isReplaySelected = tipoIngresso === 'promo' && (subTipoPromo || '').toUpperCase() === 'REPLAY';

                    return (
                       <div className={`border-2 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 my-4 ${
                          usableToday
                             ? 'bg-gradient-to-r from-[#1c0912] via-[#110710] to-emerald-950/40 border-[#d10a0a] shadow-[0_0_25px_rgba(209, 10, 10,0.3)]'
                             : 'bg-gradient-to-r from-[#1a0a00] to-black border-[#d10a0a]/50'
                       }`}>
                          <div className="flex items-center gap-3">
                             <div className="w-12 h-12 rounded-full bg-[#d10a0a]/20 border-2 border-[#d10a0a] flex items-center justify-center text-[#d10a0a] shrink-0 text-2xl">
                                🔥
                             </div>
                             <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                   <span className="font-oswald uppercase tracking-wider text-[#d10a0a] font-black text-sm">
                                      PROMOÇÃO REPLAY • VIP SEGUNDA-FEIRA
                                   </span>
                                   <span className={`text-[10px] font-oswald font-black px-2 py-0.5 rounded uppercase tracking-wider ${
                                      usableToday ? 'bg-emerald-500 text-white' : 'bg-[#d10a0a]/20 text-[#d10a0a] border border-[#d10a0a]/40'
                                   }`}>
                                      {usableToday ? 'DISPONÍVEL HOJE' : `VÁLIDO SEGUNDA ${activeReplay.validade}`}
                                   </span>
                                </div>
                                <p className="font-barlow text-gray-200 text-xs mt-1">
                                   Código <strong className="font-mono text-white">{activeReplay.code}</strong> • Automático no cadastro ({activeReplay.origemEvento || 'Fim de semana'}). Não cumulativo.
                                </p>
                             </div>
                          </div>
                          {usableToday ? (
                             <button
                                type="button"
                                onClick={() => {
                                   setTipoIngresso('promo');
                                   setSubTipoPromo('REPLAY');
                                   setVoucherValidado(false);
                                   setInputCodigoVoucher('');
                                }}
                                className={`px-4 py-2.5 rounded-lg font-oswald uppercase text-xs font-black tracking-wider transition-all shrink-0 cursor-pointer ${
                                   isReplaySelected
                                      ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)] ring-2 ring-emerald-400'
                                      : 'bg-[#d10a0a] hover:bg-[#b00808] text-white shadow-md active:scale-95'
                                }`}
                             >
                                {isReplaySelected ? '✓ VIP REPLAY ATIVADO (R$ 0,00)' : 'UTILIZAR VIP REPLAY (R$ 0,00)'}
                             </button>
                          ) : (
                             <div className="px-3 py-1.5 rounded bg-white/5 border border-white/10 text-gray-300 font-oswald uppercase text-[10px] tracking-wider shrink-0">
                                Agendado p/ {activeReplay.validade}
                             </div>
                          )}
                       </div>
                    );
                 })()}

                 {/* Benefício VIP - Top 30 Clientes Faturamento (Halloween 31/Outubro) */}
                 {(selectedClient?.isTop30 || selectedClient?.top30Ranking || selectedClient?.vipHalloween31Out || selectedClient?.ingressoVip31Out) && (
                    <div className="bg-gradient-to-r from-purple-950/80 via-[#1a0a2a] to-amber-950/40 border-2 border-amber-500/60 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 my-4 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                       <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-full bg-amber-500/20 border border-amber-500/60 flex items-center justify-center text-amber-400 shrink-0 text-2xl shadow-inner">
                             👑
                          </div>
                          <div>
                             <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-oswald uppercase tracking-wider text-amber-300 font-black text-sm">
                                   INGRESSO VIP DISPONÍVEL {selectedClient?.top30Ranking ? '(' + '#' + selectedClient.top30Ranking + ' TOP CLIENTE)' : '(TOP 30)'}
                                </span>
                                <span className="bg-amber-500 text-black text-[10px] font-oswald font-black px-1.5 py-0.5 rounded uppercase tracking-wider shadow">
                                   HALLOWEEN 31/OUT
                                </span>
                             </div>
                             <p className="font-barlow text-gray-300 text-xs mt-1">
                                {selectedClient?.vipHalloween31Out?.descricao || 'Cliente VIP selecionado entre os maiores faturamentos. Entrada gratuita liberada.'}
                             </p>
                          </div>
                       </div>
                       <button
                          type="button"
                          onClick={() => {
                             setTipoIngresso('vip');
                             setSubTipoVip('convidado');
                          }}
                          className={`px-4 py-2.5 rounded-lg font-oswald uppercase text-xs font-black tracking-wider transition-all shrink-0 cursor-pointer ${
                             tipoIngresso === 'vip'
                                ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)] ring-2 ring-emerald-400'
                                : 'bg-[#d10a0a] hover:bg-[#b00808] text-white shadow-md active:scale-95'
                          }`}
                       >
                          {tipoIngresso === 'vip' ? '✓ VIP ATIVADO (R$ 0,00)' : 'UTILIZAR INGRESSO VIP'}
                       </button>
                    </div>
                 )}

                 {eventoCaixa?.isLocacao ? (
                     <div className="bg-[#d10a0a]/10 border border-[#d10a0a]/40 p-5 rounded-lg space-y-3">
                       <div className="flex items-center justify-between">
                         <div className="flex items-center gap-2.5">
                           <span className="p-2 bg-[#d10a0a] text-white rounded text-base">🏠</span>
                           <div>
                             <span className="font-oswald uppercase tracking-wider text-sm text-white font-bold block">
                               {eventoCaixa.title || 'Locação de Espaço'}
                             </span>
                             <span className="font-barlow text-xs text-gray-300">
                               Contratante: <strong className="text-white">{eventoCaixa.locacaoData?.contratanteNome} {eventoCaixa.locacaoData?.contratanteSobrenome || ''}</strong>
                             </span>
                           </div>
                         </div>
                         <span className={`text-xs font-oswald uppercase px-3 py-1 rounded font-bold ${
                           openLocacaoCount < Number(eventoCaixa.capacidadeBase || eventoCaixa.locacaoData?.capacidadeBase || 6)
                             ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                             : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                         }`}>
                           {openLocacaoCount < Number(eventoCaixa.capacidadeBase || eventoCaixa.locacaoData?.capacidadeBase || 6)
                             ? `Cota Inclusa (${openLocacaoCount + 1}/${Number(eventoCaixa.capacidadeBase || eventoCaixa.locacaoData?.capacidadeBase || 6)})`
                             : 'Participante Extra (+1)'}
                         </span>
                       </div>

                       <div className="bg-black/60 p-3 rounded border border-white/10 flex items-center justify-between">
                         <div>
                           <span className="text-[11px] font-barlow text-gray-300 block">
                             {openLocacaoCount < Number(eventoCaixa.capacidadeBase || eventoCaixa.locacaoData?.capacidadeBase || 6)
                               ? `Participante dentro da cota de até ${Number(eventoCaixa.capacidadeBase || eventoCaixa.locacaoData?.capacidadeBase || 6)} pessoas. Entrada inclusa no pacote (R$ 0,00)!`
                               : `Cota base atingida. Convidado extra será cobrado com valor de entrada adicional.`}
                           </span>
                         </div>
                         <div className="text-right shrink-0">
                           <span className="text-[10px] uppercase font-oswald text-gray-400 block">Valor Entrada</span>
                           <span className={`font-oswald text-xl font-bold ${getValorIngresso() === 0 ? 'text-green-400' : 'text-amber-400'}`}>
                             R$ {getValorIngresso().toFixed(2).replace('.', ',')}
                           </span>
                         </div>
                       </div>
                     </div>
                  ) : (
                     <>
                        <div>
                    <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Tipo de Entrada</label>
                   <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                     <button
                       type="button"
                       onClick={() => setTipoIngresso('balcao')}
                       className={`p-4 rounded border-2 flex flex-col items-center justify-center gap-2 transition-colors ${tipoIngresso === 'balcao' ? 'bg-[#d10a0a]/20 border-[#d10a0a] text-[#d10a0a]' : 'bg-black border-white/10 text-gray-400 hover:border-white/30 hover:text-white'}`}
                     >
                       <Storefront size={32} weight={tipoIngresso === 'balcao' ? 'fill' : 'regular'} />
                       <span className="font-oswald font-bold text-sm uppercase">Balcão</span>
                     </button>
                     <button
                       type="button"
                       onClick={() => setTipoIngresso('site')}
                       className={`p-4 rounded border-2 flex flex-col items-center justify-center gap-2 transition-colors ${tipoIngresso === 'site' ? 'bg-blue-500/20 border-blue-500 text-blue-400' : 'bg-black border-white/10 text-gray-400 hover:border-white/30 hover:text-white'}`}
                     >
                       <Globe size={32} weight={tipoIngresso === 'site' ? 'fill' : 'regular'} />
                       <span className="font-oswald font-bold text-sm uppercase">Site</span>
                     </button>
                     <button
                       type="button"
                       onClick={() => { setTipoIngresso('vip'); setSubTipoVip('convidado'); }}
                       className={`p-4 rounded border-2 flex flex-col items-center justify-center gap-2 transition-colors ${tipoIngresso === 'vip' ? 'bg-purple-500/20 border-purple-500 text-purple-400' : 'bg-black border-white/10 text-gray-400 hover:border-white/30 hover:text-white'}`}
                     >
                       <Star size={32} weight={tipoIngresso === 'vip' ? 'fill' : 'regular'} />
                       <span className="font-oswald font-bold text-sm uppercase">VIP</span>
                     </button>
                     <button
                       type="button"
                       onClick={() => {
                         const activeRep = getActiveReplayVip(selectedClient);
                         setTipoIngresso('promo');
                         setSubTipoPromo(isReplayUsableToday(activeRep) ? 'REPLAY' : 'NOVATOS');
                         setVoucherValidado(false);
                         setInputCodigoVoucher('');
                       }}
                       className={`p-4 rounded border-2 flex flex-col items-center justify-center gap-2 transition-colors ${tipoIngresso === 'promo' ? 'bg-green-500/20 border-green-500 text-green-400' : 'bg-black border-white/10 text-gray-400 hover:border-white/30 hover:text-white'}`}
                     >
                       <Tag size={32} weight={tipoIngresso === 'promo' ? 'fill' : 'regular'} />
                       <span className="font-oswald font-bold text-sm uppercase">Promo</span>
                     </button>
                   </div>
                </div>

                {tipoIngresso === 'vip' && (
                   <div>
                     <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2 mt-4">Categoria VIP</label>
                     <div className="grid grid-cols-3 gap-3">
                       {['convidado', 'aniversariante', ...(eventoCaixa?.title?.toLowerCase().includes('leather') || eventoCaixa?.title?.toLowerCase().includes('hunters') || eventoCaixa?.title?.toLowerCase().includes('letter') ? ['all_leather'] : [])].map(v => (
                         <button
                           key={v}
                           type="button"
                           onClick={() => setSubTipoVip(v)}
                           className={`p-3 rounded border flex flex-col items-center justify-center gap-1 transition-colors ${subTipoVip === v ? 'bg-purple-500/20 border-purple-500 text-purple-400' : 'bg-black border-white/10 text-gray-400 hover:border-white/30 hover:text-white'}`}
                         >
                           {v === 'aniversariante' ? <Cake size={24} /> : <Crown size={24} />}
                           <span className="font-oswald uppercase whitespace-nowrap text-xs">{v.replace('_', ' ')}</span>
                         </button>
                       ))}
                     </div>
                   </div>
                )}

                {tipoIngresso === 'promo' && (
                   <div>
                     <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2 mt-4">Categoria Promo</label>
                     <div className="mb-3 p-2.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs flex items-center gap-2">
                       <span className="text-base shrink-0">⚠️</span>
                       <div>
                         <strong className="font-oswald uppercase tracking-wider block text-amber-400">Regra de Ingresso Promocional:</strong>
                         <span className="font-barlow text-[11px] text-amber-200/90 leading-tight block">
                           Promoções de entrada reduzida (Novatos R$ 45 ou First Time R$ 35) não são cumulativas com outros benefícios promocionais.
                         </span>
                       </div>
                     </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                       {(() => {
                         const dayIndex = getSaoPauloDayOfWeek();
                         const currentHour = getSaoPauloHour();
                         const eventTitle = (eventoCaixa?.title || '').toUpperCase();
                         const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
                         const todayName = dayNames[dayIndex];
                         const activeReplayClient = getActiveReplayVip(selectedClient);
                         const replayReadyToday = isReplayUsableToday(activeReplayClient);

                         const promoCandidates = [
                            {
                              id: 'promo_replay',
                              nome: 'REPLAY',
                              valor: 0,
                              desc: activeReplayClient
                                ? `VIP Segunda (${activeReplayClient.validade}), automático no cadastro`
                                : 'VIP automático na Segunda p/ quem comprou Sex, Sáb ou Dom (não cumulativo)',
                              isAvailable: replayReadyToday
                            },
                            {
                              id: 'promo_novatos',
                              nome: 'NOVATOS',
                              valor: 45,
                              desc: 'R$ 45,00 Sexta e Sábado, exclusivo 1º cadastro (sem cadastro prévio site/balcão)',
                              isAvailable: (todayName === 'Sexta' || todayName === 'Sábado') && (!selectedClient || !!isNewlyCreatedClient)
                            },
                            {
                              id: 'promo_first_time',
                              nome: 'FIRST TIME',
                              valor: 35,
                              desc: 'R$ 35,00 Domingos e Segundas, das 16h às 18h (cadastro direto no balcão)',
                              isAvailable: (todayName === 'Domingo' || todayName === 'Segunda') && (currentHour >= 16 && currentHour < 18)
                            },
                            {
                              id: 'promo_upgrade_boy',
                              nome: 'UPGRADE BOY',
                              valor: 0,
                              desc: 'Interativo da noite com cadastro via WhatsApp (com cachê)',
                              isAvailable: true
                            },
                            {
                              id: 'promo_vip_niver',
                              nome: 'VIP NIVER',
                              valor: 0,
                              desc: 'Entrada Cortesia de Aniversário (± 3 dias)',
                              isAvailable: true
                            },
                            {
                              id: 'promo_junte_ganhe',
                              nome: 'JUNTE E GANHE',
                              valor: 0,
                              desc: 'Resgate de 100 pontos = 1 VIP para qualquer sábado',
                              isAvailable: todayName === 'Sábado'
                            },
                            {
                              id: 'promo_top_membro',
                              nome: 'TOP MEMBRO',
                              valor: 0,
                              desc: 'Top 10 consumidores dos últimos 90 dias (último sábado do mês)',
                              isAvailable: todayName === 'Sábado'
                            }];

                          dbPromos.forEach((p: any) => {
                            const pNameUpper = (p.nome || '').toUpperCase().trim();
                            const deprecatedNames = ['LEATHERS', 'ALL LEATHER', 'CLUB FIST', 'SEMANADA', 'DESAFIO DA NOITE', 'VOUCHER CONSUMA'];
                            if (deprecatedNames.includes(pNameUpper)) return;

                            let avail = p.status === 'Ativa';
                            if (Array.isArray(p.diasDisponiveis) && p.diasDisponiveis.length > 0) {
                              avail = avail && p.diasDisponiveis.includes(todayName);
                            }
                            if (Array.isArray(p.eventosDisponiveis) && p.eventosDisponiveis.length > 0) {
                              avail = avail && p.eventosDisponiveis.some((ev: string) => eventTitle.includes(ev.toUpperCase()));
                            }
                            if (p.horarioInicio && p.horarioFim) {
                              const startH = parseInt(String(p.horarioInicio).split(':')[0], 10);
                              const endH = parseInt(String(p.horarioFim).split(':')[0], 10);
                              if (!Number.isNaN(startH) && !Number.isNaN(endH)) {
                                avail = avail && currentHour >= startH && currentHour < endH;
                              }
                            }

                            const existing = promoCandidates.find(c => c.nome.toUpperCase() === pNameUpper);
                            if (existing) {
                              if (p.status === 'Inativa') {
                                existing.isAvailable = false;
                              } else if (p.horarioInicio && p.horarioFim) {
                                const startH = parseInt(String(p.horarioInicio).split(':')[0], 10);
                                const endH = parseInt(String(p.horarioFim).split(':')[0], 10);
                                if (!Number.isNaN(startH) && !Number.isNaN(endH)) {
                                  existing.isAvailable = existing.isAvailable && currentHour >= startH && currentHour < endH;
                                }
                              }
                              if (Array.isArray(p.diasDisponiveis) && p.diasDisponiveis.length > 0 && !p.diasDisponiveis.includes(todayName)) {
                                existing.isAvailable = false;
                              }
                              if (p.valor !== undefined && Number(p.valor) > 0) existing.valor = Number(p.valor);
                              if (p.descricao || p.observacoes) existing.desc = p.descricao || p.observacoes;
                            } else if (p.status === 'Ativa') {
                              promoCandidates.push({
                                id: p.id || p.nome.toLowerCase(),
                                nome: p.nome,
                                valor: Number(p.valor || 0),
                                desc: p.descricao || p.observacoes || '',
                                isAvailable: avail
                              });
                            }
                          });

                         return promoCandidates.map(p => {
                           const isSelected = subTipoPromo?.toUpperCase() === p.nome.toUpperCase();
                           return (
                             <button
                               key={p.id}
                               type="button"
                               disabled={!p.isAvailable}
                               onClick={() => {
                                 setSubTipoPromo(p.nome);
                               }}
                               className={`p-3 rounded border text-left flex flex-col justify-between transition-all ${
                                 isSelected
                                   ? 'bg-green-500/20 border-green-500 text-green-400 shadow-[0_0_12px_rgba(34,197,94,0.3)]'
                                   : p.isAvailable
                                     ? 'bg-black border-white/10 text-gray-300 hover:border-white/30 hover:text-white'
                                     : 'bg-white/5 border-white/5 text-gray-600 cursor-not-allowed opacity-60'
                               }`}
                             >
                               <div className="flex justify-between items-center w-full mb-1">
                                 <span className="font-oswald font-bold uppercase text-sm tracking-wider flex items-center gap-1.5">
                                   <Percent size={18} className={p.isAvailable ? 'text-green-400' : 'text-gray-600'} />
                                   {p.nome}
                                 </span>
                                 <span className="font-oswald text-xs font-bold">
                                   R$ {p.valor.toFixed(2)}
                                 </span>
                               </div>
                               <p className="text-[11px] font-barlow text-gray-400 line-clamp-1">{p.desc}</p>
                               {!p.isAvailable && (
                                 <span className="mt-2 text-[10px] font-oswald uppercase tracking-widest text-red-400/80 bg-red-500/10 px-2 py-0.5 rounded w-fit">
                                   Indisponível hoje
                                 </span>
                               )}
                             </button>
                           );
                         });
                       })()}
                     </div>
                   </div>
                )}

                {tipoIngresso === 'site' && (
                  <div>
                    <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Código do Voucher</label>
                    <input 
                      type="text" 
                      value={codigoSite}
                      onChange={e => setCodigoSite(e.target.value)}
                      placeholder="Ex: #7492A"
                      className="w-full bg-black border border-white/20 p-3 text-white font-barlow focus:border-[#d10a0a] outline-none rounded"
                    />
                  </div>
                )}

                {tipoIngresso === 'vip' && subTipoVip === 'aniversariante' && (
                  <div>
                    <label className="block font-oswald uppercase tracking-widest text-xs text-gray-400 mb-2">Data de Nascimento (Validar +/- 3 dias)</label>
                    <input 
                      type="date" 
                      value={dataNasc}
                      onChange={e => setDataNasc(e.target.value)}
                      className="w-full bg-black border border-white/20 p-3 text-white font-barlow focus:border-[#d10a0a] outline-none rounded"
                    />
                  </div>
                )}
                     </>
                  )}
                 
                 <div className="bg-[#d10a0a]/10 border border-[#d10a0a]/30 p-4 rounded text-center">
                   <p className="font-oswald uppercase tracking-widest text-sm text-[#d10a0a] mb-1">Valor da Entrada a ser Adicionado:</p>
                   <p className="font-oswald md:font-alfa font-bold text-4xl text-[#d10a0a]">R$ {getValorIngresso().toFixed(2).replace('.', ',')}</p>
                </div>

                <div className="flex gap-4 pt-4 border-t border-white/10 mt-6">
                  <button type="button" onClick={() => setView('search')} className="flex-1 bg-white/5 text-white font-oswald uppercase tracking-widest py-3 rounded hover:bg-white/10 transition-colors">Trocar Cliente</button>
                  <button onClick={handleConfirmarEntrada} className="flex-1 bg-[#d10a0a] text-white font-oswald font-bold text-lg uppercase py-3 rounded hover:bg-[#b00808] transition-colors flex items-center justify-center gap-2 cursor-pointer">
                    <Ticket size={24} weight="fill" /> Confirmar e Abrir
                  </button>
               </div>
             </div>
          )}

       </div>

      {/* MODAL DE CONFLITO / DADO DUPLICADO */}
      {conflictModalMatch && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-fadeIn">
          <div className={`bg-[#141414] border-2 rounded-2xl w-full max-w-lg p-6 flex flex-col gap-4 text-white ${
            conflictModalMatch.field === 'nome'
              ? 'border-amber-500/70 shadow-[0_0_35px_rgba(245,158,11,0.25)]'
              : 'border-red-500/70 shadow-[0_0_35px_rgba(239,68,68,0.25)]'
          }`}>
            <div className="flex items-start gap-3.5 pb-3 border-b border-white/10">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                conflictModalMatch.field === 'nome'
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                  : 'bg-red-500/20 border-red-500/50 text-red-400'
              }`}>
                <Warning size={28} weight="bold" />
              </div>
              <div className="flex-1">
                <span className={`text-[11px] font-oswald uppercase tracking-widest px-2 py-0.5 rounded font-bold border ${
                  conflictModalMatch.field === 'nome'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : 'bg-red-500/20 text-red-400 border-red-500/30'
                }`}>
                  {conflictModalMatch.field === 'nome' ? 'HOMÔNIMO DETECTADO' : 'DUPLICIDADE BLOQUEADA'}
                </span>
                <h3 className="font-oswald font-bold text-xl uppercase tracking-wider text-white mt-1">
                  {conflictModalMatch.field === 'nome' 
                    ? 'Já existe cliente com este nome e sobrenome'
                    : `${conflictModalMatch.fieldLabel} já cadastrado no sistema`}
                </h3>
              </div>
            </div>

            <div className="bg-black/60 border border-white/10 rounded-xl p-4 flex flex-col gap-2 font-barlow text-sm">
              <div className="text-gray-300">
                {conflictModalMatch.field === 'nome' ? (
                  <p>
                    Já existe um cadastro no sistema com o mesmo nome e sobrenome exato: <strong className="text-amber-400">{cleanClientName(conflictModalMatch.client.name)}</strong>.
                  </p>
                ) : (
                  <p>
                    O <strong>{conflictModalMatch.fieldLabel}</strong> <strong className="text-red-400">{conflictModalMatch.conflictingValue}</strong> já está cadastrado para outro cliente:
                  </p>
                )}
              </div>
              <div className="bg-white/5 rounded-lg p-3 border border-white/10 flex flex-col gap-1 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Cliente cadastrado:</span>
                  <strong className="text-white font-oswald text-sm uppercase">{cleanClientName(conflictModalMatch.client.name)}</strong>
                </div>
                {(conflictModalMatch.client.whatsapp || conflictModalMatch.client.telefone || conflictModalMatch.client.phone) && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">WhatsApp:</span>
                    <span className="text-gray-200">{formatPhone(conflictModalMatch.client.whatsapp || conflictModalMatch.client.telefone || conflictModalMatch.client.phone)}</span>
                  </div>
                )}
                {conflictModalMatch.client.email && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">E-mail:</span>
                    <span className="text-gray-200">{conflictModalMatch.client.email}</span>
                  </div>
                )}
                {(conflictModalMatch.client.cpf || conflictModalMatch.client.documento) && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">CPF:</span>
                    <span className="text-gray-200">{formatCPF(conflictModalMatch.client.cpf || conflictModalMatch.client.documento)}</span>
                  </div>
                )}
              </div>
              <p className="text-gray-400 text-xs italic mt-1">
                {conflictModalMatch.field === 'nome'
                  ? 'Se for a mesma pessoa, utilize o cadastro existente. Se for uma pessoa diferente (com WhatsApp, E-mail e CPF próprios), confirme abaixo para prosseguir com o novo cadastro.'
                  : 'WhatsApp, E-mail e CPF são dados cadastrais únicos e NÃO podem ser duplicados entre pessoas distintas.'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const targetClient = conflictModalMatch.client;
                  setConflictModalMatch(null);
                  setDuplicateClientMatch(null);
                  handleSelectClient(targetClient);
                }}
                className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase text-sm tracking-wider py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <UserCheck size={18} weight="bold" />
                <span>Abrir comanda de {cleanClientName(conflictModalMatch.client.name)}</span>
              </button>

              {conflictModalMatch.field === 'nome' && (
                <button
                  type="button"
                  onClick={async () => {
                    // Mesmos nomes podem existir (homônimos). Apenas cria o novo cliente.
                    setConflictModalMatch(null);
                    setDuplicateClientMatch(null);
                    await executeCreateClient();
                  }}
                  className="w-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-oswald font-bold uppercase text-sm tracking-wider py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Confirmar que é outra pessoa (Homônimo) e cadastrar</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setConflictModalMatch(null)}
                className="w-full bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white font-oswald uppercase text-xs tracking-wider py-2.5 rounded-xl transition-colors text-center"
              >
                Voltar e corrigir {conflictModalMatch.field === 'nome' ? 'dados' : conflictModalMatch.fieldLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}