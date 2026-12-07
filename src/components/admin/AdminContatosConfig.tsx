import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, updateDoc, doc, addDoc, serverTimestamp, deleteDoc, writeBatch } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Tabs } from '../ui/Tabs';
import { Table, Thead, Tbody, Tr, Th, Td } from '../ui/Table';
import { Badge } from '../ui/Badge';
import { CRMContact, addOrUpdateCRMContact, findContactDuplicate, checkStrictContactDuplicate } from '../../utils/crm';
import { validateName, validateSobrenome, formatName, formatPhone } from '../../utils/formValidation';
import { validatePhone, validateEmail, validateCPF } from '../../lib/validations';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { AdminHeader } from './ui/AdminHeader';
import { AdminAuditoriaPane } from './AdminAuditoriaPane';

const BAD_TAGS_BLOCKLIST = ['NOVA', 'VOUCHER CLIENTE NOVO', 'MEMBRO SITE', 'CLIENTE NOVO', 'BACKUP', 'DASHBOARD'];
const ALLOWED_TAG_KEYS = [
  'MEMBRO', 'ZAP', 'NOVO', 'NEW', 'SITE', 'BALCÃO', 'LOC', 'LOJA', 'CLIENTE',
  'FRQ', 'FIST', 'LEATHER', 'PISS', 'SCAT', 'BDSM', 'BEAR',
  'CPF', 'PASSAPORTE', 'ATIVO', 'INATIVO', 'DESCADASTRADO', 'BLOCK'
];

const PREDEFINED_TAGS: Record<string, string> = {
  'MEMBRO': 'Aplicada automaticamente para toda pessoa que se cadastrar pelo site ou manualmente pelo PDV. Habilita a pessoa a participar da pontuação de compras online para futuramente trocar pontos por VIP.',
  'ZAP': 'Aplicada quando a pessoa entra na base pelo botão/formulário de WhatsApp do site.',
  'NOVO': 'Aplicada quando a pessoa informa no formulário de WhatsApp que é nova.',
  'NEW': 'Aplicada quando a pessoa se cadastra pelo formulário da página Voucher.',
  'SITE': 'Aplicada quando a pessoa compra ingresso pelo site.',
  'BALCÃO': 'Aplicada quando a pessoa é cadastrada manualmente ou atendida pelo PDV/balcão.',
  'LOC': 'Aplicada quando a pessoa preenche o formulário da página Locação.',
  'LOJA': 'Aplicada quando a pessoa compra ou se cadastra pela loja de produtos.',
  'CLIENTE': 'Aplicada quando a pessoa informa no formulário de WhatsApp que já é cliente ou quando já possui histórico confirmado de compra/visita.',
  'FRQ': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV em eventos HOT MAN, STANK GEAR ou HARD PLAY.',
  'FIST': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV em eventos FULL FISTERS ou FISTING NIGHT.',
  'LEATHER': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV no evento ALL LEATHER.',
  'PISS': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV em eventos PISS PARTY ou PIG RUSH.',
  'SCAT': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV no evento SCAT RAW.',
  'BDSM': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV em eventos BLIND CONTROL ou THE HUNTERS.',
  'BEAR': 'Aplicada quando a pessoa compra ingresso, se cadastra ou é registrada no PDV no evento TRUCK BEERS.',
  'CPF': 'Aplicada quando o cadastro possui CPF como documento principal.',
  'PASSAPORTE': 'Aplicada quando o cadastro possui passaporte como documento principal.',
  'ATIVO': 'Aplicada para contatos válidos e aptos a receber comunicações e participar dos fluxos normais do CRM.',
  'INATIVO': 'Aplicada para contatos sem atividade recente ou marcados manualmente como inativos.',
  'DESCADASTRADO': 'Aplicada quando a pessoa solicita descadastro ou opta por não receber e-mails de marketing.',
  'BLOCK': 'Aplicada quando o contato é bloqueado manualmente ou impedido de participar de ações/comunicações.'
};

export function AdminContatosConfig({ onBack }: { onBack: () => void }) {
  const [contacts, setContacts] = useState<CRMContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('TODOS');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContact, setSelectedContact] = useState<CRMContact | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [editingCell, setEditingCell] = useState<{ id: string, field: string } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  
  // New States
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [exportSelectedTabs, setExportSelectedTabs] = useState<string[]>([]);
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [tagOptions, setTagOptions] = useState<string[]>([
    'MEMBRO', 'ZAP', 'NOVO', 'NEW', 'SITE', 'BALCÃO', 'LOC', 'LOJA', 'CLIENTE', 
    'FRQ', 'FIST', 'LEATHER', 'PISS', 'SCAT', 'BDSM', 'BEAR', 
    'CPF', 'PASSAPORTE', 'ATIVO', 'INATIVO', 'DESCADASTRADO', 'BLOCK'
  ]);
  const [newTagInput, setNewTagInput] = useState('');
  const [editingTagName, setEditingTagName] = useState<string | null>(null);
  const [editTagInput, setEditTagInput] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filterTag, setFilterTag] = useState<string>('');
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);
  const [isConsolidating, setIsConsolidating] = useState(false);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const adminUser = typeof window !== 'undefined' ? sessionStorage.getItem("adminUsername") : null;
  const TABS = ['TODOS', 'WHATSAPP', 'VOUCHER', 'ANTECIPADO', 'BALCÃO', 'LOCAÇÃO', 'MASSAGEM', 'BARBEARIA', 'LOJA'];
  if (adminUser === "orabolasdigital" || adminUser === "suporte") {
    TABS.push('AUDITORIA');
  }
  
  const TAB_COLORS: Record<string, string> = {
    'TODOS': '#9ca3af', // neutro
    'WHATSAPP': '#22c55e', // verde
    'VOUCHER': '#a855f7', // roxo
    'ANTECIPADO': '#3b82f6', // azul
    'BALCÃO': '#3b4cff', // laranja
    'LOJA': '#eab308', // amarelo/dourado
    'LOCAÇÃO': '#e11d48', // rosa / vinho
    'BARBEARIA': '#d10a0a',
    'MASSAGEM': '#ffffff'
  };

  useEffect(() => {
    fetchTags();
    fetchContacts();

    // Auto-seed for testing (runs once)
    const seed = async () => {
      if (localStorage.getItem('crm_seeded')) return;
      try {
         await addDoc(collection(db, 'crm_contatos'), {
           nome: 'Carlos', sobrenome: 'Silva', whatsapp: '11999998888', email: 'carlos@teste.com', documento: '123.456.789-00',
           tags: ['Cliente', 'VIP'], canais: ['WhatsApp'], valorTotalGasto: 1500.0, historico: [{ date: new Date().toISOString(), description: 'Primeiro contato, dúvida sobre entrada.' }], status: 'Ativo', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
         });
         await addDoc(collection(db, 'crm_contatos'), {
           nome: 'Mariana', sobrenome: 'Souza', whatsapp: '21988887777', email: 'mariana@teste.com', documento: '222.333.444-55',
           tags: ['Nova'], canais: ['Ingressos'], valorTotalGasto: 150.0, eventoNome: 'VRAU 2025', eventoData: '24/10/2025', historico: [{ date: new Date().toISOString(), description: 'Comprou ingresso Lote 1' }], status: 'Ativo', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
         });
         await addDoc(collection(db, 'crm_contatos'), {
           nome: 'Roberto', sobrenome: 'Almeida', whatsapp: '31977776666', email: 'roberto@teste.com', documento: '333.444.555-66',
           tags: ['LEATHER', 'Cliente'], canais: ['Loja'], valorTotalGasto: 400.0, produtoComprado: 'Bota Couro', historico: [{ date: new Date().toISOString(), description: 'Compra na loja oficial' }], status: 'Ativo', createdAt: serverTimestamp(), updatedAt: serverTimestamp()
         });
         localStorage.setItem('crm_seeded', 'true');
         fetchContacts();
      } catch (err) { console.error(err); }
    };
    seed();
  }, []);

  const fetchTags = async () => {
    try {
      const { getDoc } = await import('firebase/firestore');
      const d = await getDoc(doc(db, 'crm_config', 'settings'));
      let dbTags: string[] = [];
      if (d.exists() && d.data().tags) {
        dbTags = d.data().tags;
      }
      const filteredDbTags = dbTags.map(t => t.toUpperCase().trim()).filter(t => ALLOWED_TAG_KEYS.includes(t) && !BAD_TAGS_BLOCKLIST.includes(t));
      setTagOptions(Array.from(new Set([...Object.keys(PREDEFINED_TAGS), ...filteredDbTags])));
    } catch(e) { console.error(e); }
  };

  const handleAddTag = async () => {
    if (!newTagInput.trim()) return;
    const cleanAdd = newTagInput.trim().toUpperCase();
    if (!ALLOWED_TAG_KEYS.includes(cleanAdd)) {
      alert(`A tag ${cleanAdd} não está na lista de tags homologadas pelo sistema.`);
      return;
    }
    const newTags = Array.from(new Set([...tagOptions, cleanAdd]));
    try {
      const { setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);
      setNewTagInput('');
      showNotice('A nova tag foi adicionada!');
    } catch(e) {
      alert('Erro ao salvar tag.');
    }
  };

  const handleDeleteTag = async (tagToDelete: string) => {
    if (!window.confirm(`Deseja remover a tag "${tagToDelete}" globalmente?`)) return;
    const newTags = tagOptions.filter(t => t !== tagToDelete);
    try {
      const { setDoc } = await import('firebase/firestore');
      await setDoc(doc(db, 'crm_config', 'settings'), { tags: newTags }, { merge: true });
      setTagOptions(newTags);
      showNotice('A tag foi removida.');
    } catch(e) {
      alert('Erro ao remover tag.');
    }
  };

  const handleConsolidarCRM = async () => {
    if (!window.confirm("Deseja iniciar a consolidação e padronização completa do banco de dados CRM?\nIsso irá:\n- Mesclar contatos duplicados por WhatsApp, CPF ou Email\n- Padronizar tags e canais (NEW, SITE, ZAP, BALCÃO, etc.)\n- Formatar e atualizar todos os Cupons de Vouchers de acordo com as regras\n- Atualizar históricos e somar gastos do checkout dos ingressos\n- Este processo é feito no servidor de forma extremamente rápida!")) return;
    
    setIsConsolidating(true);
    try {
      const response = await fetch('/api/admin/consolidate-crm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (data.success) {
        showNotice(`Consolidação concluída!\nLidos: ${data.totalLidos}\nMesclados: ${data.totalMesclados}\nAtualizados: ${data.totalAtualizados}\nContatos Únicos: ${data.uniquesCount}`);
        fetchContacts();
      } else {
        alert("Erro na consolidação: " + (data.error || "Erro desconhecido"));
      }
    } catch (err: any) {
      console.error(err);
      alert("Erro ao conectar com o serviço de consolidação: " + err.message);
    } finally {
      setIsConsolidating(false);
    }
  };

  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  const [showSheetsModal, setShowSheetsModal] = useState(false);
  const [sheetsJsonInput, setSheetsJsonInput] = useState('');
  const [sheetsEmailInput, setSheetsEmailInput] = useState('');
  const [sheetsPrivateKeyInput, setSheetsPrivateKeyInput] = useState('');
  const [sheetsConfigStatus, setSheetsConfigStatus] = useState<{ hasConfig: boolean, clientEmail: string } | null>(null);

  const fetchSheetsConfigStatus = async () => {
    try {
      const res = await fetch('/api/admin/get-sheets-config');
      const data = await res.json();
      setSheetsConfigStatus(data);
    } catch (e) {}
  };

  useEffect(() => {
    fetchSheetsConfigStatus();
  }, []);

  const handleSaveSheetsCredentials = async () => {
    if (!sheetsJsonInput.trim() && (!sheetsEmailInput.trim() || !sheetsPrivateKeyInput.trim())) {
      alert("Por favor, cole o conteúdo do arquivo JSON da Conta de Serviço do Google ou informe o Client Email e a Private Key.");
      return;
    }
    try {
      const res = await fetch('/api/admin/save-sheets-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonContent: sheetsJsonInput,
          clientEmail: sheetsEmailInput,
          privateKey: sheetsPrivateKeyInput
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotice("Credenciais do Google Sheets salvas com sucesso!");
        setShowSheetsModal(false);
        fetchSheetsConfigStatus();
        handleSyncAllToSheets();
      } else {
        alert("Erro ao salvar credenciais: " + (data.error || "Erro desconhecido"));
      }
    } catch (err: any) {
      alert("Erro ao conectar: " + err.message);
    }
  };

  const handleSyncAllToSheets = async () => {
    if (sheetsConfigStatus && !sheetsConfigStatus.hasConfig) {
      setShowSheetsModal(true);
      return;
    }

    if (!window.confirm("Deseja sincronizar a planilha inteira do Google Sheets com o Banco de Dados?\n\nEste processo irá:\n- Consolidar e remover qualquer duplicidade do Banco de Dados\n- Atualizar todas as 5 abas da planilha (WHATSAPP, VOUCHERS, INGRESSOS, DATA CAIXA)\n- Unificar todos os contatos na Aba Master GMAIL sem duplicatas\n\nConfirmar sincronização completa?")) return;

    setIsSyncingSheets(true);
    try {
      const response = await fetch('/api/admin/sync-all-to-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      if (data.success) {
        showNotice(`Sincronização com Google Sheets Concluída com Sucesso!\n\nTotal no Banco: ${data.totalContatos}\nSincronizados com Sucesso: ${data.totalSincronizados}\nErros: ${data.totalErros}`);
        fetchContacts();
      } else {
        if (data.error && data.error.includes("Credenciais")) {
          setShowSheetsModal(true);
        } else {
          alert("Erro na sincronização: " + (data.error || "Erro desconhecido"));
        }
      }
    } catch (err: any) {
      console.error(err);
      alert("Erro ao conectar com o serviço de sincronização: " + err.message);
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const fetchContacts = async () => {
    setLoading(true);
    try {
      const qs = await getDocs(collection(db, 'crm_contatos'));
      const items: CRMContact[] = [];
      qs.forEach(d => {
        items.push({ id: d.id, ...d.data() } as CRMContact);
      });

      // Alinhamento dinâmico em memória para garantir exibição 100% correta nas abas de acordo com a origem
      items.forEach(c => {
        const originalCanais: string[] = Array.isArray(c.canais) ? [...c.canais] : [];
        const inferredCanais: string[] = [];
        
        const sfLower = String(c.sourceFile || '').toLowerCase();
        const assuntoLower = String(c.assuntoWhatsApp || '').toLowerCase();
        const tagsUpper = (c.tags || []).map(t => String(t).toUpperCase());

        // BKP Sistema (Subject containing 'bkp') -> PDV and BKP tags, PDV channel
        const isBkpSistema = assuntoLower.includes('bkp sistema') || assuntoLower.includes('bkpsistema') || sfLower.includes('bkp') || tagsUpper.includes('BACKUP') || tagsUpper.includes('BKP');
        
        // balcão cadastro (Subject contains 'balcao' or 'balcão') -> PDV and FRQ tags, PDV channel
        const isBalcaoCadastro = assuntoLower.includes('balcao') || assuntoLower.includes('balcão') || sfLower.includes('pdv') || tagsUpper.includes('BALCÃO') || tagsUpper.includes('BALCAO') || tagsUpper.includes('PDV');

        // site voucher (Subject contains 'voucher' or file suggests voucher) -> Voucher channel, NEW tag
        const isSiteVoucher = assuntoLower.includes('site voucher') || assuntoLower.includes('site_voucher') || sfLower.includes('voucher') || sfLower.includes('contacts_new') || sfLower.includes('contacts_tsv') || tagsUpper.includes('VOUCHER') || tagsUpper.includes('NEW') || !!c.codigoVoucher;

        // site ingresso (Subject contains 'ingresso' or file/attributes match) -> Ingressos channel, SITE tag
        const isSiteIngresso = assuntoLower.includes('site ingresso') || assuntoLower.includes('site_ingresso') || sfLower.includes('ingresso') || tagsUpper.includes('SITE') || tagsUpper.includes('ANTECIPADO') || tagsUpper.includes('INGRESSO') || !!c.eventoNome;

        // whatsapp (Explicitly from whatsapp files or subject is exactly whatsapp) -> WhatsApp channel, ZAP tag
        const isExplicitWhatsapp = assuntoLower === 'whatsapp' || sfLower.includes('whatsapp') || (!isBkpSistema && !isBalcaoCadastro && !isSiteVoucher && !isSiteIngresso && tagsUpper.includes('WHATSAPP'));

        const addInferredCanal = (ch: string) => {
          if (!inferredCanais.includes(ch)) {
            inferredCanais.push(ch);
          }
        };

        if (isBkpSistema) {
          addInferredCanal('PDV');
        } else if (isBalcaoCadastro) {
          addInferredCanal('PDV');
        }

        if (isSiteVoucher) {
          addInferredCanal('Voucher');
        }

        if (isSiteIngresso) {
          addInferredCanal('Ingressos');
        }

        // Support channels
        let hasLojaSource = sfLower.includes('loja') || tagsUpper.includes('LOJA');
        let hasLocacaoSource = sfLower.includes('locac') || sfLower.includes('locaç') || tagsUpper.includes('LOC') || tagsUpper.includes('LOCAÇÃO');
        let hasBarbeariaSource = sfLower.includes('barbe') || tagsUpper.includes('BARBEARIA');
        let hasMassagemSource = sfLower.includes('massa') || tagsUpper.includes('MASSAGEM');

        if (originalCanais.some(ch => ['Loja', 'Locação', 'Barbearia', 'Massagem'].includes(ch))) {
            const hasOrigLoja = originalCanais.includes('Loja');
            const hasOrigLocacao = originalCanais.includes('Locação');
            const hasOrigBarbearia = originalCanais.includes('Barbearia');
            const hasOrigMassagem = originalCanais.includes('Massagem');
            if (hasOrigLoja) hasLojaSource = true;
            if (hasOrigLocacao) hasLocacaoSource = true;
            if (hasOrigBarbearia) hasBarbeariaSource = true;
            if (hasOrigMassagem) hasMassagemSource = true;
        }

        if (hasLojaSource) addInferredCanal('Loja');
        if (hasLocacaoSource) addInferredCanal('Locação');
        if (hasBarbeariaSource) addInferredCanal('Barbearia');
        if (hasMassagemSource) addInferredCanal('Massagem');

        // WhatsApp rules
        const hasTransactional = originalCanais.some(ch => ['PDV', 'Voucher', 'Ingressos', 'Loja', 'Locação', 'Barbearia', 'Massagem'].includes(ch)) || 
                                 inferredCanais.some(ch => ['PDV', 'Voucher', 'Ingressos', 'Loja', 'Locação', 'Barbearia', 'Massagem'].includes(ch));
        
        if (isExplicitWhatsapp || (!hasTransactional && !!c.whatsapp)) {
          addInferredCanal('WhatsApp');
        }

        // Aplicar a lógica: Usar canais persistidos; inferência apenas como fallback (adicionar apenas se não estiver presente)
        let finalCanais = [...originalCanais];
        
        // Se a lista final de canais estiver vazia, ou só tiver "TODOS", ou necessitar ser preenchida:
        // A instrução diz "A inferência deve complementar, não substituir."
        inferredCanais.forEach(ch => {
           if (!finalCanais.includes(ch)) {
               finalCanais.push(ch);
           }
        });

        if (finalCanais.length === 0) {
          finalCanais.push('TODOS');
        }
        
        c.canais = finalCanais;
      });

      // Sort by newest date desc
      items.sort((a, b) => {
        const da = getContactDate(a.updatedAt || a.createdAt || a.dataCadastro)?.getTime() || 0;
        const db = getContactDate(b.updatedAt || b.createdAt || b.dataCadastro)?.getTime() || 0;
        return db - da;
      });

      // Varredura de vouchers expirados em tempo real no carregamento do Painel
      const nowTime = new Date();
      items.forEach(async (c) => {
        let currentTags = c.tags || [];
        const hasNew = currentTags.some(t => t.toUpperCase() === 'NEW');
        const hasSite = currentTags.some(t => t.toUpperCase() === 'SITE');

        if (hasNew && !hasSite && c.validadeVoucher && c.id) {
          const parts = c.validadeVoucher.split('/');
          if (parts.length === 3) {
            const day = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const year = parseInt(parts[2], 10);
            const validDate = new Date(year, month, day, 23, 59, 59);

            if (validDate.getTime() < nowTime.getTime()) {
              // Filtrar 'NEW' e adicionar 'SITE'
              const updatedTags = Array.from(new Set([
                ...currentTags.filter(t => t.toUpperCase() !== 'NEW'),
                'SITE'
              ]));
              
              // Atualizar na memória para exibição em tempo real imediata
              c.tags = updatedTags;

              // Atualizar no Firestore de forma assíncrona
              try {
                await updateDoc(doc(db, 'crm_contatos', c.id), {
                  tags: updatedTags,
                  updatedAt: serverTimestamp()
                });
                console.log(`[REAL-TIME EXPIRE] Contato ${c.nome} teve voucher expirado. Tag NEW removida e tag SITE adicionada.`);
              } catch (errUpdate) {
                console.error("[REAL-TIME EXPIRE] Erro ao atualizar contato no Firestore:", errUpdate);
              }
            }
          }
        }
      });

      setContacts(items);
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getContactDate = (ts: any): Date | null => {
    if (!ts) return null;
    if (typeof ts.toDate === 'function') return ts.toDate();
    if (ts.seconds) return new Date(ts.seconds * 1000);
    if (ts instanceof Date) return ts;
    if (typeof ts === 'string' || typeof ts === 'number') {
      if (typeof ts === 'string' && ts.includes('/')) {
        const parts = ts.trim().split(' ')[0].split('/');
        if (parts.length === 3) {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const y = parseInt(parts[2], 10);
          const parsed = new Date(y, m, d);
          if (!isNaN(parsed.getTime())) return parsed;
        }
      }
      const d = new Date(ts);
      return isNaN(d.getTime()) ? null : d;
    }
    return null;
  };

  const getSingleStatus = (c: CRMContact): 'ATIVO' | 'INATIVO' => {
    const cStatus = String(c.status || '').toUpperCase().trim();
    const tagsUpper = (c.tags || []).map((t: string) => String(t).toUpperCase().trim());

    if (cStatus === 'INATIVO' || tagsUpper.includes('INATIVO')) {
      if (cStatus === 'ATIVO' || (c.valorTotalGasto && c.valorTotalGasto > 0)) {
        return 'ATIVO';
      }
      return 'INATIVO';
    }

    return 'ATIVO';
  };

  const getContactAssunto = (c: CRMContact): string => {
    if (c.assuntoWhatsApp && c.assuntoWhatsApp.trim() && c.assuntoWhatsApp !== '-') return c.assuntoWhatsApp.trim();
    if ((c as any).assunto && String((c as any).assunto).trim() && String((c as any).assunto).trim() !== '-') {
      return String((c as any).assunto).trim();
    }

    if (Array.isArray(c.historico)) {
      for (const h of c.historico) {
        const hAny = h as any;
        const desc = typeof h === 'string' ? h : (hAny?.description || hAny?.detalhes || hAny?.observacao || '');
        if (desc && desc.includes('Assunto:')) {
          const match = desc.match(/Assunto:\s*([^.\n\r]+)/i);
          if (match && match[1] && match[1].trim()) {
            return match[1].trim();
          }
        }
      }
    }

    const tagsUpper = (c.tags || []).map(t => String(t).toUpperCase());
    if (tagsUpper.includes('PARCERIA')) return 'Fazer Parceria';
    if (tagsUpper.includes('DUVIDAS') || tagsUpper.includes('DÚVIDAS')) return 'Dúvidas Gerais';
    if (tagsUpper.includes('EVENTOS')) return 'Sobre os Eventos';

    return '-';
  };

  const getIngressoValidadeInfo = (c: CRMContact) => {
    let eventoDateObj: Date | null = null;
    if (c.eventoData) {
      if (c.eventoData.includes('/')) {
        const parts = c.eventoData.trim().split('/');
        if (parts.length === 3) {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const y = parseInt(parts[2], 10);
          eventoDateObj = new Date(y, m, d);
        }
      } else {
        const d = new Date(c.eventoData);
        if (!isNaN(d.getTime())) eventoDateObj = d;
      }
    }

    let validadeDateObj: Date | null = null;
    if (c.validadeIngresso) {
      if (c.validadeIngresso.includes('/')) {
        const parts = c.validadeIngresso.trim().split('/');
        if (parts.length === 3) {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const y = parseInt(parts[2], 10);
          validadeDateObj = new Date(y, m, d, 23, 59, 59);
        }
      }
    }

    if (!validadeDateObj && eventoDateObj) {
      validadeDateObj = new Date(eventoDateObj.getTime() + 7 * 24 * 60 * 60 * 1000);
      validadeDateObj.setHours(23, 59, 59, 999);
    }

    const validadeFormatted = validadeDateObj 
      ? validadeDateObj.toLocaleDateString('pt-BR') 
      : (c.validadeIngresso || '-');

    const isUsado = c.ingressoStatus === 'Utilizado' || c.ingressoStatus === 'Usado' || (c as any).usado === true;

    // Rule: events after 17/08/2026 are Ativo, events up to 16/08/2026 are Expirado (or Utilizado if used)
    let isExpired = false;
    if (!isUsado) {
      if (eventoDateObj) {
        const cutoff16Aug = new Date(2026, 7, 16, 23, 59, 59); // 16/08/2026
        if (eventoDateObj <= cutoff16Aug) {
          isExpired = true;
        }
      } else if (validadeDateObj) {
        const cutoff16Aug = new Date(2026, 7, 16, 23, 59, 59);
        if (validadeDateObj <= cutoff16Aug) {
          isExpired = true;
        } else {
          isExpired = validadeDateObj < new Date();
        }
      }
    }

    let statusBadge;
    if (isUsado) {
      statusBadge = <span className="text-gray-400 font-bold">Utilizado</span>;
    } else if (isExpired) {
      statusBadge = <span className="text-gray-400 font-bold">Expirado</span>;
    } else {
      statusBadge = <span className="text-emerald-400 font-bold">Ativo</span>;
    }

    return { validadeFormatted, statusBadge };
  };

  const getBalcaoStatusInfo = (c: CRMContact) => {
    const isUsado = c.ingressoStatus === 'Utilizado' || c.ingressoStatus === 'Usado' || (c as any).usado === true;
    
    let validadeDateObj: Date | null = null;
    if (c.validadeIngresso) {
      const parts = c.validadeIngresso.trim().split('/');
      if (parts.length === 3) {
        const d = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const y = parseInt(parts[2], 10);
        validadeDateObj = new Date(y, m, d, 23, 59, 59);
      }
    } else if (c.eventoData) {
      const parts = c.eventoData.trim().split('/');
      if (parts.length === 3) {
        const d = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const y = parseInt(parts[2], 10);
        const evDate = new Date(y, m, d);
        validadeDateObj = new Date(evDate.getTime() + 7 * 24 * 60 * 60 * 1000);
        validadeDateObj.setHours(23, 59, 59, 999);
      }
    }

    const isExpired = !isUsado && validadeDateObj ? validadeDateObj < new Date() : false;

    const extraBadges: React.ReactElement[] = [];

    const tagsUpper = (c.tags || []).map(t => String(t).toUpperCase());
    const hasVipAccumulated = tagsUpper.includes('VIP') || c.historico?.some((h: any) => String(h?.description || '').toLowerCase().includes('vip'));
    if (hasVipAccumulated) {
      extraBadges.push(<Badge key="vip" variant="primary" size="sm" className="bg-[#d10a0a]/20 text-[#d10a0a] border-[#d10a0a]/50">VIP ACUMULADO</Badge>);
    }

    const hasVoucherConsumacao = tagsUpper.includes('CONSUMAÇÃO') || tagsUpper.includes('CONSUMACAO') || !!c.codigoVoucher;
    if (hasVoucherConsumacao) {
      extraBadges.push(<Badge key="cons" variant="outline" size="sm" className="border-cyan-500/50 text-cyan-400 bg-cyan-500/10">VOUCHER CONSUMAÇÃO</Badge>);
    }

    let mainBadge;
    if (isUsado) {
      mainBadge = <span className="text-gray-400 font-bold">Utilizado</span>;
    } else if (isExpired) {
      mainBadge = <span className="text-gray-400 font-bold">Expirado</span>;
    } else {
      mainBadge = <span className="text-emerald-400 font-bold">Ativo</span>;
    }

    return (
      <div className="flex flex-col gap-1 items-start">
        <div>{mainBadge}</div>
        {extraBadges.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-0.5">
            {extraBadges}
          </div>
        )}
      </div>
    );
  };

  const isVoucherActive = (dateStr: string | undefined): boolean => {
    if (!dateStr) return false;
    const parts = dateStr.trim().split('/');
    if (parts.length !== 3) return false;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    const validityDate = new Date(year, month, day, 23, 59, 59);
    return validityDate >= new Date();
  };

  const getEventTag = (eventName: string | undefined): string | null => {
    if (!eventName) return null;
    const upper = eventName.toUpperCase();
    if (upper.includes('HOT MAN') || upper.includes('STANK GEAR') || upper.includes('HARD PLAY')) return 'FRQ';
    if (upper.includes('FULL FISTERS') || upper.includes('FISTING NIGHT') || upper.includes('FIST')) return 'FIST';
    if (upper.includes('ALL LEATHER') || upper.includes('LEATHER')) return 'LEATHER';
    if (upper.includes('PISS PARTY') || upper.includes('PIG RUSH') || upper.includes('PISS')) return 'PISS';
    if (upper.includes('SCAT RAW') || upper.includes('SCAT')) return 'SCAT';
    if (upper.includes('BLIND CONTROL') || upper.includes('THE HUNTERS') || upper.includes('BDSM')) return 'BDSM';
    if (upper.includes('TRUCK BEERS') || upper.includes('BEAR')) return 'BEAR';
    return null;
  };

  const matchTabLogic = (c: CRMContact, tab: string) => {
    if (tab === 'TODOS') return true;
    const canais = c.canais || [];
    const norm = canais.map(ch => ch.toLowerCase());
    if (tab === 'WHATSAPP') return norm.includes('whatsapp');
    if (tab === 'VOUCHER') return norm.includes('voucher') || norm.includes('vouchers');
    if (tab === 'ANTECIPADO') return norm.includes('ingresso') || norm.includes('ingressos');
    if (tab === 'BALCÃO') {
      const isBalcao = norm.includes('bilheteria') || norm.includes('balcão (pdv)') || norm.includes('pdv') || norm.includes('balcão pdv') || norm.includes('balcao pdv');
      const hasAntecipado = norm.includes('ingresso') || norm.includes('ingressos');
      const otherChannels = norm.filter(c => !c.includes('balcão') && !c.includes('pdv') && !c.includes('bilheteria'));
      return isBalcao && !hasAntecipado && otherChannels.length === 0;
    }
    if (tab === 'LOCAÇÃO') {
      const hasLocChannel = norm.includes('locação') || norm.includes('locacao');
      const subject = String(c.assuntoWhatsApp || '').toLowerCase();
      const hasLocSubject = subject.includes('locação') || subject.includes('locacao') || subject.includes('gravação de conteúdo') || subject.includes('gravacao de conteudo');
      return hasLocChannel || hasLocSubject;
    }
    if (tab === 'MASSAGEM') return norm.includes('massagem');
    if (tab === 'BARBEARIA') return norm.includes('barbearia');
    if (tab === 'LOJA') return norm.includes('loja');
    return false;
  };

  const filteredContacts = contacts.filter(c => {
    let matchTab = matchTabLogic(c, activeTab);
    
    let matchSearch = true;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      matchSearch = !!((c.nome?.toLowerCase().includes(term)) || 
                       (c.sobrenome?.toLowerCase().includes(term)) ||
                       (c.whatsapp?.toLowerCase().includes(term)) ||
                       (c.email?.toLowerCase().includes(term)) ||
                       (c.documento?.toLowerCase().includes(term)));
    }

    let matchFilterTag = true;
    if (filterTag) {
      matchFilterTag = c.tags?.includes(filterTag) || false;
    }

    let matchDate = true;
    if (startDate || endDate) {
      const contactDate = getContactDate(c.createdAt) || getContactDate(c.updatedAt);
      if (contactDate) {
        const cDate = new Date(contactDate.getFullYear(), contactDate.getMonth(), contactDate.getDate());
        
        if (startDate) {
          const sD = new Date(startDate);
          const startComp = new Date(sD.getUTCFullYear(), sD.getUTCMonth(), sD.getUTCDate());
          if (cDate < startComp) matchDate = false;
        }
        if (endDate) {
          const eD = new Date(endDate);
          const endComp = new Date(eD.getUTCFullYear(), eD.getUTCMonth(), eD.getUTCDate());
          if (cDate > endComp) matchDate = false;
        }
      } else {
        matchDate = false;
      }
    }

    return matchTab && matchSearch && matchFilterTag && matchDate;
  });

  if (sortConfig) {
    filteredContacts.sort((a, b) => {
       const key = sortConfig.key as keyof CRMContact;
       let aVal: any = a[key];
       let bVal: any = b[key];

       if (key === 'createdAt' || key === 'updatedAt' || key === 'dataCadastro') {
           aVal = getContactDate(a.updatedAt || a.createdAt || a.dataCadastro)?.getTime() || 0;
           bVal = getContactDate(b.updatedAt || b.createdAt || b.dataCadastro)?.getTime() || 0;
       } else if (key === 'valorTotalGasto' || key === 'valorTotalConsumo') {
           aVal = aVal || 0;
           bVal = bVal || 0;
       } else if (key === 'validadeVoucher' || key === 'eventoData') {
           const parseBrDate = (val: string) => {
               if (!val) return 0;
               const [d, m, y] = val.split('/');
               if (d && m && y) return new Date(`${y}-${m}-${d}T00:00:00`).getTime();
               return new Date(val).getTime() || 0;
           };
           aVal = parseBrDate(aVal);
           bVal = parseBrDate(bVal);
       } else if (typeof aVal === 'string' && typeof bVal === 'string') {
           aVal = aVal.toLowerCase();
           bVal = bVal.toLowerCase();
       } else if (Array.isArray(aVal) && Array.isArray(bVal)) {
           aVal = aVal.join(',').toLowerCase();
           bVal = bVal.join(',').toLowerCase();
       }

       if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
       if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
       return 0;
    });
  }

  const handleEditStart = (c: CRMContact, field: string, value: string) => {
    setEditingCell({ id: c.id!, field });
    setEditValue(value || '');
  };

  const showNotice = (msg: string) => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const handleEditSave = async (c: CRMContact) => {
    if (!editingCell) return;
    const field = editingCell.field;
    let valToSave = editValue;

    if (field === 'nome') {
      const v = validateName(editValue, 'Nome');
      if (!v.isValid) {
        alert(`⚠️ ${v.message}`);
        return;
      }
      valToSave = v.formatted;
    } else if (field === 'sobrenome') {
      if (editValue.trim()) {
        const v = validateSobrenome(editValue);
        if (!v.isValid) {
          alert(`⚠️ ${v.message}`);
          return;
        }
        valToSave = v.formatted;
      }
    } else if (field === 'email') {
      if (editValue.trim()) {
        const v = validateEmail(editValue);
        if (!v.isValid) {
          alert(`⚠️ ${v.message}`);
          return;
        }
        valToSave = v.formatted;
        const dup = await checkStrictContactDuplicate({ email: v.formatted }, c.id);
        if (dup.hasDuplicate) {
          alert(`⚠️ Não é possível salvar: ${dup.reason}`);
          return;
        }
      }
    } else if (field === 'whatsapp') {
      if (editValue.trim()) {
        const v = validatePhone(editValue);
        if (!v.isValid) {
          alert(`⚠️ ${v.message}`);
          return;
        }
        valToSave = v.formatted;
        const dup = await checkStrictContactDuplicate({ whatsapp: v.formatted }, c.id);
        if (dup.hasDuplicate) {
          alert(`⚠️ Não é possível salvar: ${dup.reason}`);
          return;
        }
      }
    } else if (field === 'documento') {
      if (editValue.trim()) {
        const cleanDigits = editValue.replace(/\D/g, '');
        if (cleanDigits.length === 11) {
          const v = validateCPF(editValue);
          if (!v.isValid) {
            alert(`⚠️ ${v.message}`);
            return;
          }
          valToSave = v.formatted;
        }
        const dup = await checkStrictContactDuplicate({ documento: editValue }, c.id);
        if (dup.hasDuplicate) {
          alert(`⚠️ Não é possível salvar: ${dup.reason}`);
          return;
        }
      }
    }

    try {
      await updateDoc(doc(db, 'crm_contatos', c.id!), { [field]: valToSave, updatedAt: serverTimestamp() });
      setContacts(contacts.map(acc => acc.id === c.id ? { ...acc, [field]: valToSave } : acc));
      if (selectedContact?.id === c.id) {
        setSelectedContact({ ...selectedContact, [field]: valToSave });
      }
      showNotice('Alteração salva com sucesso!');
    } catch(e) {
       alert("Erro ao editar");
    }
    setEditingCell(null);
  };

  const toggleTag = async (cId: string, tag: string) => {
    const contact = contacts.find(c => c.id === cId);
    if (!contact) return;
    
    let newTags = [...(contact.tags || [])];
    if (newTags.includes(tag)) {
      newTags = newTags.filter(t => t !== tag);
    } else {
      newTags.push(tag);
    }
    
    try {
      await updateDoc(doc(db, 'crm_contatos', cId), { tags: newTags });
      setContacts(contacts.map(acc => acc.id === cId ? { ...acc, tags: newTags } : acc));
      if (selectedContact?.id === cId) {
        setSelectedContact({ ...selectedContact, tags: newTags });
      }
      showNotice('Tags atualizadas!');
    } catch(e) {
      alert("Erro ao editar tags");
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Excluir este contato permanentemente?')) {
      await deleteDoc(doc(db, 'crm_contatos', id));
      setContacts(contacts.filter(c => c.id !== id));
      if (selectedContact?.id === id) setSelectedContact(null);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    
    // Normalize helper locally
    const normalize = (str: string | undefined) => {
      if (!str) return '';
      return String(str).toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
    };

    const sanitizePhone = (str: string | undefined) => {
      if (!str) return '';
      return String(str).replace(/\D/g, '');
    };

    // Robust priority-based and case/whitespace-insensitive row-value fetcher
    const getRowValue = (row: any, possibleKeys: string[]): string => {
      if (!row) return '';
      for (const item of possibleKeys) {
        const normItem = normalize(item);
        for (const actualKey of Object.keys(row)) {
          if (normalize(actualKey) === normItem) {
            const val = row[actualKey];
            return val !== null && val !== undefined ? String(val).trim() : '';
          }
        }
      }
      return '';
    };

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        let rows: any[] = [];
        const fileName = file.name.toLowerCase();
        
        if (fileName.endsWith('.csv') || fileName.endsWith('.tsv') || fileName.endsWith('.txt')) {
           let text = evt.target?.result as string;
           
           // PapaParse automatically detects commas, semicolons (;), tabs (\t) and pipes (|) perfectly.
           rows = Papa.parse(text, { 
             header: true, 
             skipEmptyLines: true,
             transformHeader: (header) => header.trim()
           }).data;
        } else if (fileName.endsWith('.xlsx')) {
           const bstr = evt.target?.result;
           const wb = XLSX.read(bstr, { type: 'binary' });
           const wsname = wb.SheetNames[0];
           const ws = wb.Sheets[wsname];
           rows = XLSX.utils.sheet_to_json(ws);
        }

        let created = 0, updated = 0, ignored = 0;
        
        // Fetch fresh copy just to be sure
        const qs = await getDocs(collection(db, 'crm_contatos'));
        const existingDocs = qs.docs.map(d => ({ id: d.id, ...(d.data() as CRMContact) }));
        
        // Build in-memory map of newly added to prevent duplicates within the same file
        const newInMem: CRMContact[] = [];

        let batch = writeBatch(db);
        let batchCount = 0;
        let totalProcessed = 0;

        const cleanDocument = (obj: any): any => {
          const cleaned: any = {};
          for (const [key, val] of Object.entries(obj)) {
            if (val !== undefined && val !== null) {
              if (Array.isArray(val)) {
                cleaned[key] = val.map(item => typeof item === 'object' && item !== null ? cleanDocument(item) : item);
              } else if (typeof val === 'object' && !(val instanceof Date)) {
                cleaned[key] = cleanDocument(val);
              } else {
                cleaned[key] = val;
              }
            }
          }
          return cleaned;
        };

        for (const row of rows) {
          const rawWpp = getRowValue(row, [
            'whatsapp', 'whatsapp_number', 'celular', 'telefone celular', 
            'telefone_celular', 'telefone', 'phone', 'fone', 'cellphone', 'mobile'
          ]);
          const wppSanitized = rawWpp ? formatPhone(rawWpp) : '';

          const contactData: Partial<CRMContact> = {
             nome: getRowValue(row, ['nome', 'name', 'primeiro nome', 'first name', 'nome completo', 'customer name', 'nome_completo']),
             sobrenome: getRowValue(row, ['sobrenome', 'lastname', 'sobre nome', 'last name', 'sobrenomes']),
             whatsapp: wppSanitized || undefined,
             email: getRowValue(row, ['email', 'e-mail', 'mail', 'endereço de e-mail', 'endereco_email']) || undefined,
             documento: sanitizePhone(getRowValue(row, ['documento', 'cpf', 'cnpj', 'document', 'cpfcnpj', 'passaporte', 'rg'])) || undefined,
             assuntoWhatsApp: getRowValue(row, ['assunto', 'assunto whatsapp', 'assuntowhatsapp', 'subject', 'observacoes', 'observação', 'observacao', 'obs']) || undefined,
             classificacao: getRowValue(row, ['classificacao', 'classificação', 'classification', 'nivel', 'tipo']) || undefined,
             codigoVoucher: getRowValue(row, ['codigo', 'código', 'codigo voucher', 'codigo_voucher', 'voucher', 'cupom', 'code', 'codigo do voucher']) || undefined,
             validadeVoucher: getRowValue(row, ['validade', 'validade voucher', 'vencimento', 'validade do voucher']) || undefined,
             eventoNome: getRowValue(row, ['evento', 'nome do evento', 'event', 'ingresso']) || undefined,
             eventoData: getRowValue(row, ['data', 'date', 'data do evento', 'data_evento', 'registro', 'data de cadastro']) || undefined,
             instagram: getRowValue(row, ['instagram', 'insta', 'ig', '@']) || undefined,
             comoNosConheceu: getRowValue(row, ['como', 'como nos conheceu', 'conheceu', 'origem do cliente', 'how did you find us', 'onde conheceu']) || undefined,
             tags: getRowValue(row, ['tags', 'tag']) ? getRowValue(row, ['tags', 'tag']).split(',').map(s=>s.trim()).filter(Boolean) : [],
             canais: []
          };
          
          if (!contactData.nome && !contactData.whatsapp && !contactData.email) continue;
          
          let originCanal = activeTab !== 'TODOS' ? activeTab : 'Planilha';
          const lowerFileName = fileName.toLowerCase();
          if (lowerFileName.includes('whatsapp')) originCanal = 'WHATSAPP';
          else if (lowerFileName.includes('voucher')) originCanal = 'VOUCHERS';
          else if (lowerFileName.includes('ingresso')) originCanal = 'ANTECIPADO';
          else if (lowerFileName.includes('pdv')) originCanal = 'BALCÃO PDV';
          else if (lowerFileName.includes('loja')) originCanal = 'LOJA';
          else if (lowerFileName.includes('locac')) originCanal = 'LOCAÇÃO';
          const explicitCanal = getRowValue(row, ['canal', 'canal original', 'channel', 'origem']);
          if (explicitCanal) originCanal = explicitCanal;
          contactData.canais!.push(originCanal);

          // Infer implicit tags just like our CLI script
          const implicit: string[] = ['ATIVO', originCanal.toUpperCase()];
          const originUpper = originCanal.toUpperCase();
          if (originUpper === 'WHATSAPP') implicit.push('ZAP');
          if (originUpper === 'VOUCHER') implicit.push('NEW');
          if (originUpper === 'ANTECIPADO') implicit.push('SITE');
          if (originUpper === 'PDV') implicit.push('BALCÃO');
          
          // Match against existing and newInMem
          const findMatch = (c: Partial<CRMContact>) => {
             const check = (list: CRMContact[]) => {
               const w1 = normalize(c.whatsapp);
               const e1 = normalize(c.email);
               const d1 = normalize(c.documento);
               const n1 = normalize(c.nome);
               
               for(const item of list) {
                  if (w1 && normalize(item.whatsapp) === w1) return item;
                  if (e1 && normalize(item.email) === e1) return item;
                  if (d1 && normalize(item.documento) === d1) return item;
                  if (n1 && w1 && normalize(item.nome) === n1 && normalize(item.whatsapp) === w1) return item;
               }
               return null;
             };
             return check(existingDocs) || check(newInMem);
          };

          const existing = findMatch(contactData);
          
          if (existing) {
             let changed = false;
             let updates: any = {};
             
             const allNewTags = Array.from(new Set([...(existing.tags || []), ...contactData.tags!, ...implicit]));
             const allNewCanais = Array.from(new Set([...(existing.canais || []), ...contactData.canais!]));
             
             if (allNewTags.length !== (existing.tags?.length || 0)) { changed = true; updates.tags = allNewTags; }
             if (allNewCanais.length !== (existing.canais?.length || 0)) { changed = true; updates.canais = allNewCanais; }
             
             if (contactData.nome && !existing.nome) { changed = true; updates.nome = contactData.nome; }
             if (contactData.sobrenome && !existing.sobrenome) { changed = true; updates.sobrenome = contactData.sobrenome; }
             if (contactData.email && !existing.email) { changed = true; updates.email = contactData.email; }
             if (contactData.whatsapp && !existing.whatsapp) { changed = true; updates.whatsapp = contactData.whatsapp; }
             if (contactData.documento && !existing.documento) { changed = true; updates.documento = contactData.documento; }
             if (contactData.assuntoWhatsApp && !existing.assuntoWhatsApp) { changed = true; updates.assuntoWhatsApp = contactData.assuntoWhatsApp; }
             if (contactData.classificacao && !existing.classificacao) { changed = true; updates.classificacao = contactData.classificacao; }
             if (contactData.codigoVoucher && !existing.codigoVoucher) { changed = true; updates.codigoVoucher = contactData.codigoVoucher; }
              if (contactData.validadeVoucher && !existing.validadeVoucher) { changed = true; updates.validadeVoucher = contactData.validadeVoucher; }
              if (contactData.eventoNome && !existing.eventoNome) { changed = true; updates.eventoNome = contactData.eventoNome; }
              if (contactData.eventoData && !existing.eventoData) { changed = true; updates.eventoData = contactData.eventoData; }

             if (changed) {
                updates.updatedAt = serverTimestamp();
                if (existing.id) {
                    batch.update(doc(db, 'crm_contatos', existing.id), cleanDocument(updates));
                    batchCount++;
                } else {
                    // Update in memory if it was pending
                    Object.assign(existing, updates);
                }
                updated++;
             } else {
                ignored++;
             }
          } else {
             const newTags = Array.from(new Set([...contactData.tags!, ...implicit]));
             const newRef = doc(collection(db, 'crm_contatos'));
             const newDoc = {
                ...contactData,
                tags: newTags,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                valorTotalGasto: 0,
                historico: [{ date: new Date().toISOString(), description: 'Importado via painel', canal: originCanal }],
                status: 'Ativo'
             };
             batch.set(newRef, cleanDocument(newDoc));
             batchCount++;
             newInMem.push({ id: newRef.id, ...(newDoc as any) });
             created++;
          }

          totalProcessed++;
          if (batchCount >= 300) {
              await batch.commit();
              batch = writeBatch(db);
              batchCount = 0;
          }
        }
        
        if (batchCount > 0) {
            await batch.commit();
        }
        
        alert(`Importação (${fileName}) concluída!\nLidos: ${totalProcessed}\nCriados: ${created}\nAtualizados: ${updated}\nIgnorados: ${ignored}`);
        fetchContacts();
      } catch(err: any) {
        console.error(err);
        alert("Erro na importação: " + (err?.message || err));
      } finally {
        setIsImporting(false);
      }
    };

    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.csv') || lowerName.endsWith('.tsv') || lowerName.endsWith('.txt')) {
       reader.readAsText(file);
    } else {
       reader.readAsBinaryString(file);
    }
  };

  const handleNovoContato = async () => {
    try {
       const novoData = {
         createdAt: serverTimestamp(),
         updatedAt: serverTimestamp(),
         nome: 'Novo',
         sobrenome: 'Contato',
         whatsapp: '',
         email: '',
         documento: '',
         tags: ['Nova'],
         canais: ['Manual'],
         valorTotalGasto: 0,
         historico: [{ date: new Date().toISOString(), description: 'Contato criado manualmente', canal: 'Sistema' }],
         status: 'Ativo'
       };
       const docRef = await addDoc(collection(db, 'crm_contatos'), novoData);
       const newContact = { id: docRef.id, ...novoData } as CRMContact;
       setContacts([newContact, ...contacts]);
       setSelectedContact(newContact);
       showNotice('Contato criado! Preencha os dados no painel.');
    } catch(e) {
       console.error("Erro ao criar novo contato", e);
       alert("Erro ao criar contato.");
    }
  };

  const handleSaveEditTag = async (oldTag: string) => {
    if (!editTagInput.trim() || editTagInput.trim() === oldTag) {
      setEditingTagName(null);
      return;
    }
    const newTagValue = editTagInput.trim().toUpperCase();
    
    // 1. Update Global Options
    const newTags = tagOptions.map(t => t === oldTag ? newTagValue : t);
    try {
      const { setDoc, getDoc } = await import('firebase/firestore');
      
      // Retrieve existing aliases if any
      const settingsSnap = await getDoc(doc(db, 'crm_config', 'settings'));
      const existingAliases = settingsSnap.exists() ? (settingsSnap.data().tagAliases || {}) : {};
      
      // Keep track of alias mapping (old => new)
      const updatedAliases = { ...existingAliases, [oldTag]: newTagValue };
      for (const [k, v] of Object.entries(updatedAliases)) {
        if (v === oldTag) {
          updatedAliases[k] = newTagValue;
        }
      }

      await setDoc(doc(db, 'crm_config', 'settings'), { 
        tags: newTags,
        tagAliases: updatedAliases
      }, { merge: true }); // Note: we merge true
      
      setTagOptions(newTags);
      
      // 2. Update existing contacts that have this tag
      for (const contact of contacts) {
        if (contact.tags && contact.tags.includes(oldTag)) {
          const updatedTags = contact.tags.map(t => t === oldTag ? newTagValue : t);
          await updateDoc(doc(db, 'crm_contatos', contact.id!), { tags: updatedTags });
        }
      }
      
      setContacts(prev => prev.map(c => {
         if (c.tags && c.tags.includes(oldTag)) {
            return { ...c, tags: c.tags.map(t => t === oldTag ? newTagValue : t) };
         }
         return c;
      }));

      setEditingTagName(null);
      showNotice('A tag foi atualizada globalmente.');
    } catch(e) {
      alert('Erro ao atualizar tag.');
    }
  };

  const exportData = () => {
     let dataToExport = contacts;
     if (exportSelectedTabs.length > 0 && !exportSelectedTabs.includes('TODOS')) {
        dataToExport = contacts.filter(c => {
           const normalizedCanais = (c.canais || []).map((ch: string) => ch.toUpperCase());
           return exportSelectedTabs.some(tab => normalizedCanais.includes(tab));
        });
     }
     
     const rows = dataToExport.map(c => ({
        ID: c.id,
        "Data Cadastro": c.createdAt?.toDate ? c.createdAt.toDate().toLocaleString() : '',
        "Última Atualização": c.updatedAt?.toDate ? c.updatedAt.toDate().toLocaleString() : '',
        Nome: c.nome,
        Sobrenome: c.sobrenome,
        WhatsApp: c.whatsapp,
        Email: c.email,
        Documento: c.documento,
        Tags: (c.tags || []).join(', '),
        Canais: (c.canais || []).join(', '),
        "Valor Total": c.valorTotalGasto || 0,
        Status: c.status
     }));

     const ws = XLSX.utils.json_to_sheet(rows);
     const wb = XLSX.utils.book_new();
     XLSX.utils.book_append_sheet(wb, ws, "Contatos");
     XLSX.writeFile(wb, `Cadastros_CRM_${new Date().getTime()}.xlsx`);
  };

  const formatDate = (ts: any) => {
    const d = getContactDate(ts);
    return d ? d.toLocaleDateString('pt-BR') : '-';
  };

  return (
    <div className="flex flex-col h-full relative">
      
      {/* TOAST MESSAGE */}
      {saveMessage && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 bg-emerald-500 text-black font-oswald tracking-widest uppercase px-6 py-3 rounded shadow-[0_0_20px_rgba(16,185,129,0.4)] z-[60] animate-in slide-in-from-top-4 fade-in flex items-center gap-2">
          <i className="ph ph-check-circle text-xl"></i>
          {saveMessage}
        </div>
      )}

      {/* HEADER */}
      <AdminHeader title="Cadastros" onBack={onBack} />
         
        <div className="flex flex-col gap-4 mb-6 shrink-0 bg-white/5 p-4 rounded border border-white/10">
           {/* ROW 1: SEARCH BAR & ACTIONS */}
           <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* SEARCH BAR */}
              <div className="w-full lg:w-80">
                 <Input 
                    type="text" 
                    placeholder="Buscar por Nome, WhatsApp..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    inputClassName="focus:border-[#d10a0a]"
                 />
              </div>

              {/* ACTION BUTTONS (1. Adicionar, 2. Importar, 3. Exportar, 4. Filtrar Tag, 5. Consolidar Base) */}
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                 <Button onClick={handleNovoContato} variant="outline" icon={<i className="ph ph-plus-circle text-xl text-[#d10a0a]"></i>}>
                    Adicionar
                 </Button>

                 <input type="file" accept=".csv, .xlsx" className="hidden" ref={fileInputRef} onChange={handleImport} />
                 
                 <Button onClick={() => fileInputRef.current?.click()} variant="outline" icon={<i className="ph ph-upload-simple text-xl text-[#d10a0a]"></i>}>
                    {isImporting ? 'Importando...' : 'Importar'}
                 </Button>

                 {/* EXPORT DROPDOWN */}
                 <div className="relative">
                    <Button
                      variant="outline"
                      icon={<i className="ph ph-download-simple text-xl text-[#d10a0a]"></i>}
                      onClick={() => { setShowExportDropdown(!showExportDropdown); setShowTagDropdown(false); }} 
                    >
                      Exportar
                    </Button>

                    {showExportDropdown && (
                      <div className="absolute top-full right-0 mt-2 w-[280px] bg-[#111] border border-white/10 rounded shadow-xl z-50 p-4">
                        <div className="flex justify-between items-center mb-4">
                             <span className="font-oswald text-white uppercase tracking-widest text-sm">Abas para Exportar</span>
                             <button onClick={() => setShowExportDropdown(false)} className="text-gray-400 hover:text-white"><i className="ph ph-x"></i></button>
                        </div>
                        
                        <div className="flex flex-col gap-2 mb-4">
                          <label className="flex items-center gap-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                            <input 
                              type="checkbox" 
                              className="accent-[#d10a0a]"
                              checked={exportSelectedTabs.length === TABS.length}
                              onChange={(e) => {
                                if (e.target.checked) setExportSelectedTabs([...TABS]);
                                else setExportSelectedTabs([]);
                              }}
                            />
                            <span className="font-barlow text-sm">Selecionar Todas</span>
                          </label>
                          <div className="h-px bg-white/10 my-1 w-full"></div>
                          {TABS.map(tab => {
                             let label = tab;
                             if (tab === 'VOUCHERS') label = 'VOUCHER';
                             if (tab === 'ANTECIPADO') label = 'INGRESSO';
                             if (tab === 'LOJA') label = 'Loja';
                             return (
                             <label key={tab} className="flex items-center gap-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                               <input 
                                 type="checkbox"
                                 className="accent-[#d10a0a]"
                                 checked={exportSelectedTabs.includes(tab)}
                                 onChange={(e) => {
                                   if (e.target.checked) setExportSelectedTabs([...exportSelectedTabs, tab]);
                                   else setExportSelectedTabs(exportSelectedTabs.filter(t => t !== tab));
                                 }}
                               />
                               <span className="font-barlow text-sm">{label}</span>
                             </label>
                             );
                          })}
                        </div>

                        <button 
                          disabled={exportSelectedTabs.length === 0}
                          onClick={() => { exportData(); setShowExportDropdown(false); setExportSelectedTabs([]); }} 
                          className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white p-2 font-oswald uppercase tracking-widest text-sm rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Exportar Selecionadas
                        </button>
                      </div>
                    )}
                 </div>

                 {/* TAGS FILTER DROPDOWN */}
                 <div className="relative">
                    <Button
                      variant={filterTag ? "primary" : "outline"}
                      icon={<i className="ph ph-funnel text-xl text-[#d10a0a]"></i>}
                      onClick={() => { setShowTagDropdown(!showTagDropdown); setShowExportDropdown(false); }} 
                    >
                      {filterTag || 'Filtrar Tag'}
                    </Button>
                    
                    {showTagDropdown && (
                       <div className="absolute top-full right-0 mt-2 w-[250px] bg-[#111] border border-white/10 rounded shadow-xl z-50 p-4">
                          <div className="flex justify-between items-center mb-4">
                             <span className="font-oswald text-white uppercase tracking-widest text-sm">Filtrar por Tag</span>
                             <button onClick={() => setShowTagDropdown(false)} className="text-gray-400 hover:text-white"><i className="ph ph-x"></i></button>
                          </div>

                          <div className="space-y-1 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                             <button 
                                onClick={() => { setFilterTag(''); setShowTagDropdown(false); }}
                                className={`w-full text-left px-3 py-2 text-sm font-oswald tracking-widest uppercase rounded transition-colors ${!filterTag ? 'bg-[#d10a0a]/20 text-[#d10a0a]' : 'text-gray-300 hover:bg-white/5'}`}
                             >
                                Todas as Tags
                             </button>
                             {tagOptions.map(tag => (
                                <button 
                                   key={tag}
                                   onClick={() => { setFilterTag(tag); setShowTagDropdown(false); }}
                                   className={`w-full text-left px-3 py-2 text-sm font-oswald tracking-widest uppercase rounded transition-colors ${filterTag === tag ? 'bg-[#d10a0a]/20 text-[#d10a0a]' : 'text-gray-300 hover:bg-white/5'}`}
                                >
                                   {tag}
                                </button>
                             ))}
                          </div>
                       </div>
                    )}
                  </div>

                  <Button 
                    onClick={handleSyncAllToSheets} 
                    variant="primary" 
                    disabled={isSyncingSheets} 
                    icon={<i className={`ph ${isSyncingSheets ? 'ph-spinner animate-spin' : 'ph-file-spreadsheet'} text-xl`}></i>}
                  >
                    {isSyncingSheets ? 'Sincronizando...' : 'Sincronizar Planilha Google'}
                  </Button>
               </div>

           </div>

           {/* ROW 2: SINGLE-LINE DATE PERIOD & TOTALS COUNTER */}
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4 border-t border-white/10">
              {/* DATE PERIOD SELECTOR */}
              <div className="flex flex-wrap items-center gap-2">
                <i className="ph ph-calendar text-[#d10a0a] text-xl"></i>
                <span className="font-oswald text-xs uppercase text-gray-400 tracking-wider">Período:</span>
                <Input 
                   type="date" 
                   fullWidth={false}
                   value={startDate}
                   onChange={(e) => setStartDate(e.target.value)}
                   inputClassName="min-w-[130px] !py-1.5 focus:border-[#d10a0a]"
                   style={{ colorScheme: 'dark' }}
                />
                <span className="text-gray-400 text-sm">até</span>
                <Input 
                   type="date" 
                   fullWidth={false}
                   value={endDate}
                   onChange={(e) => setEndDate(e.target.value)}
                   inputClassName="min-w-[130px] !py-1.5 focus:border-[#d10a0a]"
                   style={{ colorScheme: 'dark' }}
                />
                
                {(startDate || endDate) && (
                  <button 
                    onClick={() => { setStartDate(''); setEndDate(''); }} 
                    className="text-xs font-oswald text-[#d10a0a] hover:text-white transition-colors underline uppercase tracking-wider ml-1"
                  >
                    Limpar
                  </button>
                )}
              </div>

              {/* TOTAL COUNTER */}
              <div className="flex items-center gap-3">
                <div className="px-4 py-1.5 bg-[#d10a0a]/10 border border-[#d10a0a]/30 rounded">
                  <p className="font-oswald text-[10px] uppercase text-gray-400 tracking-widest">Exibindo nesta aba</p>
                  <p className="font-oswald text-xl text-[#d10a0a] font-bold tracking-tight mt-0.5">
                    {filteredContacts.length} {filteredContacts.length === 1 ? 'contato' : 'contatos'}
                  </p>
                </div>
              </div>
           </div>
        </div>

      {/* TABS */}
      <div className="mb-6 shrink-0 custom-scrollbar pb-2">
         <Tabs 
            activeTab={activeTab} 
            onChange={setActiveTab as any} 
            tabs={TABS.map(tab => {
              let label = tab;
              if (tab === 'VOUCHER') label = 'VOUCHER';
              if (tab === 'ANTECIPADO') label = 'ANTECIPADO';
              if (tab === 'BALCÃO') label = 'BALCÃO';
              if (tab === 'LOJA') label = 'LOJA';
              return { id: tab, label: label };
            })}
         />
      </div>

      {/* MAIN CONTENT AREA */}
      {activeTab === 'AUDITORIA' && (
         <AdminAuditoriaPane contacts={contacts} refreshContacts={fetchContacts} />
      )}

      {activeTab !== 'AUDITORIA' && (
      <div className="flex-1 flex flex-col min-h-0">
         {/* FILTERS, CRM BUTTONS, SEARCH & DATE PERIOD */}
         
      {/* BATCH EDIT TOOLBAR */}
      {selectedIds.length > 0 && (
         <div className="flex items-center justify-between bg-[#d10a0a]/20 border border-[#d10a0a]/30 p-4 rounded mb-6 animate-in slide-in-from-top-2 fade-in">
            <div className="flex items-center gap-4">
               <span className="font-oswald uppercase tracking-widest text-[#d10a0a] font-bold">
                  {selectedIds.length} selecionados
               </span>
               <div className="h-4 w-px bg-[#d10a0a]/30"></div>
               <button onClick={() => {
                  const newTag = prompt("Qual tag deseja adicionar aos contatos selecionados?\n\nOpções: " + tagOptions.join(", "));
                  if (newTag && tagOptions.includes(newTag)) {
                     selectedIds.forEach(id => toggleTag(id, newTag));
                     setSelectedIds([]);
                  } else if (newTag) {
                     alert("Tag não encontrada nas opções globais.");
                  }
               }} className="text-sm font-oswald uppercase tracking-widest text-white hover:text-[#d10a0a] transition-colors">
                 <i className="ph ph-tag mr-1"></i> Add Tag
               </button>
               <button onClick={async () => {
                  const tagToRemove = prompt("Qual tag deseja REMOVER dos contatos selecionados?\n\nOpções: " + tagOptions.join(", "));
                  if (tagToRemove && tagOptions.includes(tagToRemove)) {
                     for (const id of selectedIds) {
                         const c = contacts.find(x => x.id === id);
                         if (c && c.tags && c.tags.includes(tagToRemove)) {
                             const newTags = c.tags.filter(t => t !== tagToRemove);
                             await updateDoc(doc(db, 'crm_contatos', id), { tags: newTags });
                         }
                     }
                     fetchContacts();
                     setSelectedIds([]);
                     showNotice('Tag removida dos contatos selecionados.');
                  } else if (tagToRemove) {
                     alert("Tag não encontrada.");
                  }
               }} className="text-sm font-oswald uppercase tracking-widest text-white hover:text-[#d10a0a] transition-colors">
                 <i className="ph ph-minus-circle mr-1"></i> Remover Tag
               </button>
               <button onClick={async () => {
                  const newStatus = prompt("Qual o novo status?\n(Ex: Ativo, Inativo, Descadastrado, Block)");
                  if (newStatus) {
                     for (const id of selectedIds) {
                         await updateDoc(doc(db, 'crm_contatos', id), { status: newStatus });
                     }
                     fetchContacts();
                     setSelectedIds([]);
                     showNotice('Status atualizado.');
                  }
               }} className="text-sm font-oswald uppercase tracking-widest text-white hover:text-[#d10a0a] transition-colors">
                 <i className="ph ph-activity mr-1"></i> Mudar Status
               </button>
               <button onClick={async () => {
                  if (window.confirm(`Excluir os ${selectedIds.length} contatos selecionados?`)) {
                     for (const id of selectedIds) {
                        try { await deleteDoc(doc(db, 'crm_contatos', id)); } catch(e){}
                     }
                     setContacts(contacts.filter(c => !selectedIds.includes(c.id!)));
                     setSelectedIds([]);
                     showNotice('Contatos excluídos com sucesso.');
                  }
               }} className="text-sm font-oswald uppercase tracking-widest text-white hover:text-red-500 transition-colors">
                 <i className="ph ph-trash mr-1"></i> Excluir
               </button>
            </div>
            <button onClick={() => setSelectedIds([])} className="text-gray-400 hover:text-white">
               <i className="ph ph-x text-lg"></i>
            </button>
         </div>
      )}

      {/* TABLE */}
      <div className="flex-1 flex flex-col min-h-0 bg-black rounded pb-32">
        <Table className="max-h-[70vh] overflow-y-auto whitespace-nowrap relative">
           <Thead className="sticky top-0 z-20 shadow-md">
              <Tr className="text-xs uppercase tracking-widest text-gray-400">
                 <Th className="w-[40px] min-w-[40px] sticky left-0 top-0 bg-[#111] z-30 border-r border-white/5">
                   <input type="checkbox" className="accent-[#d10a0a]" checked={selectedIds.length === filteredContacts.length && filteredContacts.length > 0} onChange={(e) => setSelectedIds(e.target.checked ? filteredContacts.map(c => c.id!) : [])} />
                 </Th>
                 <Th className="w-[110px] min-w-[110px] cursor-pointer select-none hover:text-white sticky left-[40px] top-0 bg-[#111] z-30 border-r border-white/5" onClick={() => requestSort('createdAt')}>Cadastro <span className={sortConfig?.key === 'createdAt' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'createdAt' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                 <Th className="w-[150px] min-w-[150px] cursor-pointer select-none hover:text-white sticky left-[150px] top-0 bg-[#111] z-30 border-r-2 border-[#d10a0a]/30 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.5)]" onClick={() => requestSort('nome')}>Nome <span className={sortConfig?.key === 'nome' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'nome' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                 <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('sobrenome')}>Sobrenome <span className={sortConfig?.key === 'sobrenome' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'sobrenome' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                 <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('whatsapp')}>WhatsApp <span className={sortConfig?.key === 'whatsapp' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'whatsapp' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                 
                 {activeTab === 'WHATSAPP' ? (
                   <>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('assuntoWhatsApp')}>Assunto <span className={sortConfig?.key === 'assuntoWhatsApp' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'assuntoWhatsApp' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('status')}>Status <span className={sortConfig?.key === 'status' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'status' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tags')}>Tags <span className={sortConfig?.key === 'tags' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'tags' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                   </>
                 ) : activeTab === 'VOUCHER' ? (
                   <>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('email')}>E-mail <span className={sortConfig?.key === 'email' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'email' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('documento')}>CPF <span className={sortConfig?.key === 'documento' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'documento' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('codigoVoucher')}>Voucher <span className={sortConfig?.key === 'codigoVoucher' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'codigoVoucher' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('validadeVoucher')}>Validade <span className={sortConfig?.key === 'validadeVoucher' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'validadeVoucher' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('voucherStatus')}>Status <span className={sortConfig?.key === 'voucherStatus' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'voucherStatus' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tags')}>Tags <span className={sortConfig?.key === 'tags' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'tags' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                   </>
                 ) : activeTab === 'ANTECIPADO' ? (
                   <>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('email')}>E-mail <span className={sortConfig?.key === 'email' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'email' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('documento')}>CPF <span className={sortConfig?.key === 'documento' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'documento' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('codigoVoucher')}>Voucher <span className={sortConfig?.key === 'codigoVoucher' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'codigoVoucher' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('eventoNome')}>Evento <span className={sortConfig?.key === 'eventoNome' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'eventoNome' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('eventoData')}>Data <span className={sortConfig?.key === 'eventoData' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'eventoData' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('validadeIngresso')}>Validade <span className={sortConfig?.key === 'validadeIngresso' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'validadeIngresso' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('ingressoStatus')}>Status <span className={sortConfig?.key === 'ingressoStatus' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'ingressoStatus' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tags')}>Tags <span className={sortConfig?.key === 'tags' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'tags' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                   </>
                 ) : activeTab === 'BALCÃO' ? (
                   <>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('email')}>E-mail <span className={sortConfig?.key === 'email' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'email' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('documento')}>CPF <span className={sortConfig?.key === 'documento' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'documento' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tags')}>Benefício <span className={sortConfig?.key === 'tags' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'tags' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('eventoNome')}>Evento <span className={sortConfig?.key === 'eventoNome' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'eventoNome' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('eventoData')}>Data <span className={sortConfig?.key === 'eventoData' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'eventoData' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tags')}>Tags <span className={sortConfig?.key === 'tags' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'tags' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                   </>
                 ) : (
                   <>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('email')}>E-mail <span className={sortConfig?.key === 'email' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'email' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('documento')}>CPF <span className={sortConfig?.key === 'documento' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'documento' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('classificacao')}>Classificação <span className={sortConfig?.key === 'classificacao' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'classificacao' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('status')}>Status <span className={sortConfig?.key === 'status' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'status' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>

                     {activeTab === 'TODOS' && <>
                        <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('canais')}>Canal <span className={sortConfig?.key === 'canais' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'canais' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                        <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('valorTotalGasto')}>Entrada <span className={sortConfig?.key === 'valorTotalGasto' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'valorTotalGasto' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                        <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('valorTotalConsumo')}>Consumo <span className={sortConfig?.key === 'valorTotalConsumo' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'valorTotalConsumo' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                     </>}
                     {(activeTab === 'LOCAÇÃO' || activeTab === 'MASSAGEM' || activeTab === 'BARBEARIA') && <>
                        <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('eventoData')}>Data <span className={sortConfig?.key === 'eventoData' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'eventoData' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                        <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('eventoHora')}>Horário <span className={sortConfig?.key === 'eventoHora' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'eventoHora' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                        <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tipoIngresso')}>Tipo <span className={sortConfig?.key === 'tipoIngresso' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'tipoIngresso' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                        <Th className="sticky top-0 bg-[#111] z-10 text-center">Concluído</Th>
                     </>}
                     {activeTab === 'LOJA' && <>
                        <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('eventoData')}>Compra <span className={sortConfig?.key === 'eventoData' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'eventoData' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                        <Th className="cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('eventoNome')}>Retirada <span className={sortConfig?.key === 'eventoNome' ? "text-[#d10a0a] ml-1 font-bold" : "text-white/40 ml-1"}>{sortConfig?.key === 'eventoNome' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                        <Th className="sticky top-0 bg-[#111] z-10 text-center">Concluído</Th>
                     </>}
                     <Th className="text-right sticky top-0 bg-[#111] z-10">Ações</Th>
                   </>
                 )}
              </Tr>
           </Thead>
           <Tbody>
              {loading ? (
                <Tr><Td colSpan={10} className="text-center p-8 uppercase font-oswald text-[#d10a0a] animate-pulse">Carregando contatos...</Td></Tr>
              ) : filteredContacts.length === 0 ? (
                <Tr><Td colSpan={10} className="text-center p-8 text-gray-500 font-oswald uppercase">Nenhum cadastro encontrado.</Td></Tr>
              ) : (
                filteredContacts.map(c => (
                  <Tr key={c.id} className={`transition-colors text-sm font-barlow text-gray-300 group ${selectedIds.includes(c.id!) ? 'bg-[#d10a0a]/10' : ''}`}>
                    <Td className={`w-[40px] min-w-[40px] sticky left-0 z-20 ${selectedIds.includes(c.id!) ? 'bg-[#2a1306]' : 'bg-[#050505] group-hover:bg-[#1a1a1a]'} border-r border-white/5`} onClick={(e) => e.stopPropagation()}>
                       <input type="checkbox" className="accent-[#d10a0a]" checked={selectedIds.includes(c.id!)} onChange={(e) => {
                          if (e.target.checked) setSelectedIds([...selectedIds, c.id!]);
                          else setSelectedIds(selectedIds.filter(id => id !== c.id!));
                       }} />
                    </Td>
                    <Td className={`w-[110px] min-w-[110px] sticky left-[40px] z-20 ${selectedIds.includes(c.id!) ? 'bg-[#2a1306]' : 'bg-[#050505] group-hover:bg-[#1a1a1a]'} border-r border-white/5`} onClick={() => setSelectedContact(c)}>
                       <span className="cursor-pointer">{formatDate(c.updatedAt || c.createdAt || c.dataCadastro)}</span>
                    </Td>
                    
                    {/* Nome (Editable) */}
                    <Td className={`w-[150px] min-w-[150px] sticky left-[150px] z-20 ${selectedIds.includes(c.id!) ? 'bg-[#2a1306]' : 'bg-[#050505] group-hover:bg-[#1a1a1a]'} border-r-2 border-[#d10a0a]/30 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.5)]`} onDoubleClick={() => handleEditStart(c, 'nome', c.nome)}>
                       {editingCell?.id === c.id && editingCell?.field === 'nome' ? (
                          <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} onKeyDown={(e) => e.key === 'Enter' && handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                       ) : ( <span className="text-white font-bold cursor-pointer hover:underline" onClick={() => setSelectedContact(c)}>{c.nome || '-'}</span> )}
                    </Td>
                    
                    {/* Sobrenome (Editable) */}
                    <Td onDoubleClick={() => handleEditStart(c, 'sobrenome', c.sobrenome || '')}>
                       {editingCell?.id === c.id && editingCell?.field === 'sobrenome' ? (
                          <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} onKeyDown={(e) => e.key === 'Enter' && handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                       ) : ( c.sobrenome || '-' )}
                    </Td>

                    {/* WhatsApp */}
                    <Td onDoubleClick={() => handleEditStart(c, 'whatsapp', c.whatsapp || '')}>
                       {editingCell?.id === c.id && editingCell?.field === 'whatsapp' ? (
                          <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                       ) : ( c.whatsapp || '-' )}
                    </Td>

                    {activeTab === 'WHATSAPP' ? (
                      <>
                        {/* Assunto */}
                        <Td className="text-gray-300">
                           {getContactAssunto(c)}
                        </Td>

                        {/* Status (Strictly ONE badge: ATIVO or INATIVO) */}
                        <Td>
                           {(() => {
                              const statusVal = getSingleStatus(c);
                              return (
                                 <Badge 
                                    variant="outline" 
                                    className={
                                       statusVal === 'ATIVO' 
                                          ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10 font-bold' 
                                          : 'border-gray-500/50 text-gray-400 bg-gray-500/10 font-bold'
                                    } 
                                    size="sm"
                                 >
                                    {statusVal}
                                 </Badge>
                              );
                           })()}
                        </Td>

                        {/* Tags */}
                        <Td>
                           <div className="flex gap-1 flex-wrap max-w-[200px]">
                              {(() => {
                                 const rawTags = (c.tags || []).filter((t: string) => typeof t === "string" && !BAD_TAGS_BLOCKLIST.includes(t.toUpperCase()) && t.toUpperCase() !== 'ATIVO' && t.toUpperCase() !== 'INATIVO');
                                 if (rawTags.length === 0) {
                                    rawTags.push('Cadastrado');
                                 }
                                 return rawTags.map((t: string) => (
                                    <Badge key={t} variant={t === 'VIP' ? 'primary' : 'outline'} size="sm">{t}</Badge>
                                 ));
                              })()}
                           </div>
                        </Td>
                      </>
                    ) : activeTab === 'VOUCHER' ? (
                      <>
                        {/* E-mail */}
                        <Td onDoubleClick={() => handleEditStart(c, 'email', c.email || '')}>
                           {editingCell?.id === c.id && editingCell?.field === 'email' ? (
                              <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                           ) : ( c.email || '-' )}
                        </Td>

                        {/* CPF */}
                        <Td onDoubleClick={() => handleEditStart(c, 'documento', c.documento || '')}>
                           {editingCell?.id === c.id && editingCell?.field === 'documento' ? (
                              <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                           ) : ( c.documento || '-' )}
                        </Td>

                        {/* Voucher Code */}
                        <Td>
                          {(() => {
                             if (!c.codigoVoucher) return '-';
                             let isExpired = false;
                             if (c.validadeVoucher) {
                                const [day, month, year] = c.validadeVoucher.split('/');
                                let validadeDate;
                                if (year && month && day) {
                                   validadeDate = new Date(`${year}-${month}-${day}T23:59:59`);
                                } else {
                                   validadeDate = new Date(c.validadeVoucher);
                                }
                                isExpired = !isNaN(validadeDate.getTime()) && validadeDate < new Date();
                             }
                             const isUtilizado = c.voucherStatus === 'Utilizado' || c.voucherStatus === 'Usado';
                             const inactive = isExpired || c.voucherStatus === 'Inativo';
                             
                             const colorClass = (inactive || isUtilizado) ? 'text-gray-500 bg-gray-500/10' : 'text-emerald-400 bg-emerald-400/10';
                             
                             return (
                                <span className={`font-mono px-2 py-1 rounded tracking-wider ${colorClass}`}>{c.codigoVoucher}</span>
                             );
                          })()}
                        </Td>

                        {/* Validade */}
                        <Td className="text-gray-300">
                          {c.validadeVoucher || '-'}
                        </Td>

                        {/* Status do Voucher (Expirado, Utilizado, Ativo) */}
                        <Td className="text-gray-300 font-bold">
                          {(() => {
                             if (c.voucherStatus === 'Utilizado' || c.voucherStatus === 'Usado') return <span className="text-gray-400 font-bold">Utilizado</span>;
                             let isExpired = false;
                             if (c.validadeVoucher) {
                                const [day, month, year] = c.validadeVoucher.split('/');
                                let validadeDate;
                                if (year && month && day) {
                                   validadeDate = new Date(`${year}-${month}-${day}T23:59:59`);
                                } else {
                                   validadeDate = new Date(c.validadeVoucher);
                                }
                                isExpired = !isNaN(validadeDate.getTime()) && validadeDate < new Date();
                             }
                             if (isExpired) return <span className="text-gray-400 font-bold">Expirado</span>;
                             if ((c as any).tentativasSafadinho > 0) return <span className="text-red-500 font-bold">Regra de 90 dias / Bloqueado</span>;
                             return <span className="text-emerald-400 font-bold">Ativo</span>;
                          })()}
                        </Td>

                        {/* Tags */}
                        <Td>
                           <div className="flex gap-1 flex-wrap max-w-[200px]">
                              {(() => {
                                 const rawTags = (c.tags || []).filter((t: string) => typeof t === "string" && !BAD_TAGS_BLOCKLIST.includes(t.toUpperCase()) && t.toUpperCase() !== 'ATIVO' && t.toUpperCase() !== 'INATIVO');
                                 if (rawTags.length === 0) {
                                    rawTags.push('Voucher');
                                 }
                                 return rawTags.map((t: string) => (
                                    <Badge key={t} variant={t === 'VIP' ? 'primary' : 'outline'} size="sm">{t}</Badge>
                                 ));
                              })()}
                           </div>
                        </Td>
                      </>
                    ) : activeTab === 'ANTECIPADO' ? (
                      <>
                        {/* E-mail */}
                        <Td onDoubleClick={() => handleEditStart(c, 'email', c.email || '')}>
                           {editingCell?.id === c.id && editingCell?.field === 'email' ? (
                              <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                           ) : ( c.email || '-' )}
                        </Td>

                        {/* CPF */}
                        <Td onDoubleClick={() => handleEditStart(c, 'documento', c.documento || '')}>
                           {editingCell?.id === c.id && editingCell?.field === 'documento' ? (
                              <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                           ) : ( c.documento || '-' )}
                        </Td>

                        {/* Voucher / Código de Ingresso Antecipado */}
                        <Td>
                          <span className="font-mono px-2 py-1 rounded tracking-wider text-emerald-400 bg-emerald-400/10">
                            {c.codigoIngresso || c.codigoVoucher || (c as any).codigo || '-'}
                          </span>
                        </Td>

                        {/* Evento */}
                        <Td className="text-gray-300 font-medium">
                          {c.eventoNome ? c.eventoNome.replace(/^Antecipado\s*:\s*/i, '').trim() : '-'}
                        </Td>

                        {/* Data */}
                        <Td className="text-gray-300">
                          {c.eventoData || '-'}
                        </Td>

                        {/* Validade e Status do Ingresso */}
                        {(() => {
                          const { validadeFormatted, statusBadge } = getIngressoValidadeInfo(c);
                          return (
                            <>
                              <Td className="text-gray-300">{validadeFormatted}</Td>
                              <Td className="text-gray-300 font-bold">{statusBadge}</Td>
                            </>
                          );
                        })()}

                        {/* Tags */}
                        <Td>
                           <div className="flex gap-1 flex-wrap max-w-[200px]">
                              {(() => {
                                 const rawTags = (c.tags || []).filter((t: string) => typeof t === "string" && !BAD_TAGS_BLOCKLIST.includes(t.toUpperCase()) && t.toUpperCase() !== 'ATIVO' && t.toUpperCase() !== 'INATIVO');
                                 if (rawTags.length === 0) {
                                    rawTags.push('ANTECIPADO');
                                 }
                                 return rawTags.map((t: string) => (
                                    <Badge key={t} variant={t === 'VIP' ? 'primary' : 'outline'} size="sm">{t}</Badge>
                                 ));
                              })()}
                           </div>
                        </Td>
                      </>
                    ) : activeTab === 'BALCÃO' ? (
                      <>
                        {/* E-mail */}
                        <Td onDoubleClick={() => handleEditStart(c, 'email', c.email || '')}>
                           {editingCell?.id === c.id && editingCell?.field === 'email' ? (
                              <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                           ) : ( c.email || '-' )}
                        </Td>

                        {/* CPF */}
                        <Td onDoubleClick={() => handleEditStart(c, 'documento', c.documento || '')}>
                           {editingCell?.id === c.id && editingCell?.field === 'documento' ? (
                              <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                           ) : ( c.documento || '-' )}
                        </Td>

                        {/* Benefício (VIP acumulado, Voucher consumação, Galpão) */}
                        <Td>
                          {(() => {
                             const extraBadges: React.ReactElement[] = [];
                             const tagsUpper = (c.tags || []).map(t => String(t).toUpperCase());
                             const hasVipAccumulated = tagsUpper.includes('VIP') || (c as any).pontos >= 10 || c.historico?.some((h: any) => String(h?.description || '').toLowerCase().includes('vip'));
                             if (hasVipAccumulated) {
                               extraBadges.push(<Badge key="vip" variant="primary" size="sm" className="bg-[#d10a0a]/20 text-[#d10a0a] border-[#d10a0a]/50 font-bold">VIP ACUMULADO</Badge>);
                             }
                             const hasVoucherConsumacao = tagsUpper.includes('CONSUMAÇÃO') || tagsUpper.includes('CONSUMACAO') || !!c.codigoVoucher;
                             if (hasVoucherConsumacao) {
                               extraBadges.push(<Badge key="cons" variant="outline" size="sm" className="border-cyan-500/50 text-cyan-400 bg-cyan-500/10 font-bold">VOUCHER CONSUMAÇÃO</Badge>);
                             }
                             if (tagsUpper.includes('GALPÃO') || tagsUpper.includes('GALPAO')) {
                               extraBadges.push(<Badge key="galp" variant="outline" size="sm" className="border-purple-500/50 text-purple-400 bg-purple-500/10 font-bold">GALPÃO</Badge>);
                             }

                             if (extraBadges.length > 0) {
                               return <div className="flex flex-wrap gap-1">{extraBadges}</div>;
                             }
                             return <span className="text-gray-500 text-xs">-</span>;
                          })()}
                        </Td>

                        {/* Evento */}
                        <Td className="text-gray-300 font-medium">
                          {c.eventoNome ? c.eventoNome.replace(/^Antecipado\s*:\s*/i, '').replace(/^Balcão\s*:\s*/i, '').replace(/^Balcao\s*:\s*/i, '').trim() : '-'}
                        </Td>

                        {/* Data */}
                        <Td className="text-gray-300">
                          {c.eventoData || getContactDate(c.createdAt)?.toLocaleDateString('pt-BR') || '-'}
                        </Td>

                        {/* Tags */}
                        <Td>
                           <div className="flex gap-1 flex-wrap max-w-[200px]">
                              {(() => {
                                 const rawTags = (c.tags || []).filter((t: string) => typeof t === "string" && !BAD_TAGS_BLOCKLIST.includes(t.toUpperCase()) && t.toUpperCase() !== 'ATIVO' && t.toUpperCase() !== 'INATIVO');
                                 if (rawTags.length === 0) {
                                    rawTags.push('BALCÃO');
                                 }
                                 return rawTags.map((t: string) => (
                                    <Badge key={t} variant={t === 'VIP' ? 'primary' : 'outline'} size="sm">{t}</Badge>
                                 ));
                              })()}
                           </div>
                        </Td>
                      </>
                    ) : (
                      <>
                        {/* E-mail */}
                        <Td onDoubleClick={() => handleEditStart(c, 'email', c.email || '')}>
                           {editingCell?.id === c.id && editingCell?.field === 'email' ? (
                              <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                           ) : ( c.email || '-' )}
                        </Td>

                        {/* CPF */}
                        <Td onDoubleClick={() => handleEditStart(c, 'documento', c.documento || '')}>
                           {editingCell?.id === c.id && editingCell?.field === 'documento' ? (
                              <input autoFocus value={editValue} onChange={e=>setEditValue(e.target.value)} onBlur={() => handleEditSave(c)} className="bg-white/10 text-white px-2 py-1 outline-none w-full" />
                           ) : ( c.documento || '-' )}
                        </Td>

                        {/* Classificação */}
                        <Td>
                          <div className="flex gap-1 flex-wrap max-w-[150px]">
                            {(() => {
                               const classifTagsAllowed = ['FRQ', 'FIST', 'BDSM', 'LEATHER', 'BEAR', 'PISS', 'PIG', 'SCAT', 'VIP'];
                               const allTagsUpper = (c.tags || []).map((t: string) => typeof t === "string" ? String(t).toUpperCase() : "-");
                               const classifTags = Array.from(new Set(allTagsUpper.filter((t: string) => classifTagsAllowed.includes(t))));
                               return classifTags.length > 0 ? classifTags.map((t: string) => (
                                 <Badge key={t} variant={t === 'VIP' ? 'primary' : 'outline'} size="sm">{t}</Badge>
                               )) : <span className="text-gray-600">-</span>;
                            })()}
                          </div>
                        </Td>

                        {/* Status */}
                        <Td>
                          <div className="flex gap-1 flex-wrap max-w-[150px]">
                            {(() => {
                               const statusVal = getSingleStatus(c);
                               return (
                                 <Badge 
                                    variant="outline" 
                                    className={
                                       statusVal === 'ATIVO' 
                                          ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10 font-bold' 
                                          : 'border-gray-500/50 text-gray-400 bg-gray-500/10 font-bold'
                                    } 
                                    size="sm"
                                 >
                                    {statusVal}
                                 </Badge>
                               );
                            })()}
                          </div>
                        </Td>

                        {/* SPECIFIC TABS */}


                        {(activeTab === 'LOCAÇÃO' || activeTab === 'MASSAGEM' || activeTab === 'BARBEARIA') && <>
                           <Td className="text-gray-300">{c.dataAgendamento || '-'}</Td>
                           <Td className="text-gray-300">{c.horaAgendamento || '-'}</Td>
                           <Td className="text-gray-300">{c.tipoAgendamento || '-'}</Td>
                           <Td className="text-center">
                              <button onClick={async (e) => {
                                 e.stopPropagation();
                                 try {
                                   const newVal = !c.concluido;
                                   setContacts(prev => prev.map(p => p.id === c.id ? { ...p, concluido: newVal } : p));
                                   const dbModule = await import('firebase/firestore');
                                   await dbModule.updateDoc(dbModule.doc(db, 'crm_contatos', c.id!), { concluido: newVal });
                                 } catch (err) {}
                              }} className={`w-6 h-6 inline-flex items-center justify-center rounded border ${c.concluido ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500 shadow-sm shadow-emerald-500/50' : 'border-white/20 text-transparent hover:bg-white/5'}`}>
                                {c.concluido && <i className="ph ph-check font-bold"></i>}
                              </button>
                           </Td>
                        </>}

                        {activeTab === 'TODOS' && <>
                           <Td>
                              <div className="flex gap-1 flex-wrap max-w-[120px]">
                                {(c.canais || []).map((canal: string) => {
                                   let rTag = '';
                                   if (canal === 'WhatsApp') rTag = 'ZAP';
                                   else if (canal === 'Voucher') rTag = 'NEW';
                                   else if (canal === 'Ingresso') rTag = 'SITE';
                                   else if (canal === 'Balcão (pdv)' || canal === 'Balcão') rTag = 'BALCÃO';
                                   else if (canal === 'Loja') rTag = 'LOJA';
                                   else if (canal === 'Locação') rTag = 'LOC';
                                   else if (canal === 'Massagem') rTag = 'MASS';
                                   else if (canal === 'Barbearia') rTag = 'BARBER';
                                   else rTag = canal.toUpperCase();
                                   return (
                                     <span key={canal} className="px-1.5 py-0.5 text-[9px] font-oswald uppercase tracking-widest rounded border flex items-center gap-1" style={{ color: '#fff', borderColor: `#333` }}>
                                       {rTag}
                                     </span>
                                   );
                                })}
                              </div>
                           </Td>
                           <Td className="text-gray-300 tracking-widest font-oswald text-xs">
                             R$ {(c.valorTotalGasto || 0).toFixed(2).replace('.', ',')}
                           </Td>
                           <Td className="text-gray-300 tracking-widest font-oswald text-xs">
                             R$ {(c.valorTotalConsumo || 0).toFixed(2).replace('.', ',')}
                           </Td>
                        </>}

                        {activeTab === 'LOJA' && <>
                           <Td className="text-emerald-400 font-bold font-oswald tracking-widest text-xs">
                             R$ {(c.valorTotalGasto || 0).toFixed(2).replace('.', ',')}
                           </Td>
                           <Td className="text-gray-300">{c.produtoComprado || '-'} </Td>
                           <Td className="text-center">
                              <button onClick={async (e) => {
                                 e.stopPropagation();
                                 try {
                                   const newVal = !c.concluido;
                                   setContacts(prev => prev.map(p => p.id === c.id ? { ...p, concluido: newVal } : p));
                                   const dbModule = await import('firebase/firestore');
                                   await dbModule.updateDoc(dbModule.doc(db, 'crm_contatos', c.id!), { concluido: newVal });
                                 } catch (err) {}
                              }} className={`w-6 h-6 inline-flex items-center justify-center rounded border ${c.concluido ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500 shadow-sm shadow-emerald-500/50' : 'border-white/20 text-transparent hover:bg-white/5'}`}>
                                {c.concluido && <i className="ph ph-check font-bold"></i>}
                              </button>
                           </Td>
                        </>}

                        <Td className="text-right">
                           <button onClick={() => handleDelete(c.id!)} className="text-gray-500 hover:text-red-500 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                             <i className="ph ph-trash text-lg"></i>
                           </button>
                        </Td>
                      </>
                    )}

                  </Tr>
                ))
              )}
           </Tbody>
        </Table>
      </div>

      {/* POPUP / SIDEBAR */}
      {selectedContact && (
        <>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity" onClick={() => setSelectedContact(null)}></div>
          <div id="contact-print-area" className="fixed top-0 right-0 h-full w-[500px] z-[150] bg-[#0A0A0A] border-l border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] p-6 flex flex-col gap-6">
            <div className="flex justify-between items-center border-b border-white/10 pb-4 shrink-0">
              <h3 className="font-oswald text-2xl text-white uppercase tracking-wider flex items-center gap-2">
                 <i className="ph ph-user-circle text-[#d10a0a]"></i> Perfil Completo
              </h3>
              <div className="flex gap-2 print:hidden items-center">
                <button onClick={() => {
                  const printContent = document.getElementById('contact-print-area');
                  if (printContent) {
                    const originalBody = document.body.innerHTML;
                    document.body.innerHTML = printContent.innerHTML;
                    window.print();
                    document.body.innerHTML = originalBody;
                    window.location.reload();
                  }
                }} className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-gray-300 hover:text-white transition-colors font-oswald text-xs uppercase tracking-wider">
                  IMPRIMIR <i className="ph ph-printer"></i>
                </button>
              </div>
            </div>

            {/* Scrollable body content */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-6">
               {/* Status & Highlights */}
               <div className="flex gap-2 mb-2 items-center shrink-0">
                 <span className="px-2 py-1 text-xs font-oswald uppercase tracking-widest rounded bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 font-bold flex items-center gap-1">
                   <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                   {selectedContact.status || 'ATiVO'}
                 </span>
                 <span className="px-2 py-1 text-xs font-oswald uppercase tracking-widest rounded bg-[#d10a0a]/20 text-[#d10a0a] border border-[#d10a0a]/30">
                   Gasto: R$ {(selectedContact.valorTotalGasto||0).toFixed(2).replace('.', ',')}
                 </span>
               </div>

            <div className="space-y-4">
               {/* Quick Info Grid */}
               <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">Nome</label>
                    <input type="text" value={selectedContact.nome || ''} onChange={(e) => handleEditStart(selectedContact, 'nome', formatName(e.target.value))} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">Sobrenome</label>
                    <input type="text" value={selectedContact.sobrenome || ''} onChange={(e) => handleEditStart(selectedContact, 'sobrenome', formatName(e.target.value))} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-oswald text-gray-400 mb-1 flex justify-between items-center">
                      <span className="font-oswald uppercase tracking-widest text-[11px]">WhatsApp</span>
                      {selectedContact.whatsapp && (
                        <a 
                          href={(() => {
                            const cleanPhone = selectedContact.whatsapp.replace(/\D/g, '');
                            return cleanPhone.startsWith('55') ? `https://wa.me/${cleanPhone}` : `https://wa.me/55${cleanPhone}`;
                          })()}
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded flex items-center gap-1 transition-colors uppercase tracking-widest text-[10px]"
                        >
                          <i className="ph ph-whatsapp-logo text-xs"></i> Chamar no WhatsApp
                        </a>
                      )}
                    </label>
                    <input type="text" value={selectedContact.whatsapp || ''} onChange={(e) => handleEditStart(selectedContact, 'whatsapp', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">E-mail</label>
                    <input type="email" value={selectedContact.email || ''} onChange={(e) => handleEditStart(selectedContact, 'email', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">Instagram (@)</label>
                    <input type="text" value={selectedContact.instagram || ''} onChange={(e) => handleEditStart(selectedContact, 'instagram', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">Como nos conheceu</label>
                    <input type="text" value={selectedContact.comoNosConheceu || ''} onChange={(e) => handleEditStart(selectedContact, 'comoNosConheceu', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">Documento (CPF/Pass)</label>
                    <input type="text" value={selectedContact.documento || ''} onChange={(e) => handleEditStart(selectedContact, 'documento', e.target.value)} onBlur={() => handleEditSave(selectedContact)} className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded" />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Status do Registro</label>
                    <select 
                      value={selectedContact.status || 'Ativo'} 
                      onChange={async (e) => {
                        const newStatus = e.target.value;
                        setSelectedContact(prev => prev ? { ...prev, status: newStatus } : null);
                        const { doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
                        await updateDoc(doc(db, 'crm_contatos', selectedContact.id!), { 
                          status: newStatus,
                          updatedAt: serverTimestamp()
                        });
                        setContacts(prev => prev.map(c => c.id === selectedContact.id ? { ...c, status: newStatus } : c));
                        showNotice(`Status alterado para ${newStatus}.`);
                      }}
                      className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded uppercase text-xs tracking-widest font-bold"
                    >
                      <option value="Ativo">🟢 ATIVO</option>
                      <option value="Inativo">🔴 INATIVO</option>
                      <option value="Pendente">🟡 PENDENTE</option>
                      <option value="Membro">💎 MEMBRO</option>
                    </select>
                  </div>
               </div>

               {/* TAGS */}
               <div className="pt-4 border-t border-white/10">
                  <label className="block text-sm font-oswald text-white uppercase tracking-widest mb-3">Tags & Classificação</label>
                  <div className="flex gap-2 flex-wrap">
                     {tagOptions.map(tag => {
                        const hasTag = (selectedContact.tags || []).includes(tag);
                        return (
                          <button
                            key={tag}
                            onClick={() => toggleTag(selectedContact.id!, tag)}
                            className={`px-3 py-1.5 text-[11px] font-oswald uppercase tracking-widest rounded transition-colors border ${hasTag ? 'bg-[#d10a0a] text-white border-[#d10a0a]' : 'bg-transparent text-gray-500 border-gray-700 hover:border-gray-500 hover:text-white'}`}
                          >
                            {tag}
                          </button>
                        )
                     })}
                  </div>
               </div>

               {/* CANAIS */}
               <div className="pt-4 border-t border-white/10">
                  <label className="block text-sm font-oswald text-white uppercase tracking-widest mb-3">Origens (Canais)</label>
                  <div className="flex gap-2 flex-wrap">
                    {(selectedContact.canais || []).map((c: string) => (
                      <span key={c} className="px-2 py-1 text-xs font-oswald uppercase tracking-widest rounded bg-white/5 border border-white/20 text-gray-300">
                        {c}
                      </span>
                    ))}
                  </div>
               </div>

               {/* HISTÓRICO / LINHA DO TEMPO */}
               <div className="pt-4 border-t border-white/10">
                  <label className="block text-sm font-oswald text-white uppercase tracking-widest mb-4">Linha do Tempo (Atividades)</label>
                  <div className="space-y-4">
                      {(() => {
                        const events: Array<{ date: Date; type: string; title: string; desc: string; icon: string; color: string }> = [];
                        
                        if (selectedContact.createdAt) {
                          events.push({
                            date: getContactDate(selectedContact.createdAt) || new Date(),
                            type: 'cadastro',
                            title: 'Cadastro no CRM',
                            desc: `O contato foi registrado nos canais: ${(selectedContact.canais || []).join(', ') || 'Planilha'}.`,
                            icon: 'ph-user-plus',
                            color: '#d10a0a'
                          });
                        }

                        if (selectedContact.historico && Array.isArray(selectedContact.historico)) {
                          selectedContact.historico.forEach((h: any) => {
                            events.push({
                              date: getContactDate(h.date) || new Date(),
                              type: h.canal || 'evento',
                              title: h.description || 'Interação registrada',
                              desc: h.canal ? `Adquirido através do canal ${h.canal}` : 'Registro de atividade',
                              icon: 'ph-article',
                              color: TAB_COLORS[h.canal] || '#d10a0a'
                            });
                          });
                        }

                        if (selectedContact.tags && Array.isArray(selectedContact.tags)) {
                          selectedContact.tags.forEach((tag: string) => {
                            events.push({
                              date: getContactDate(selectedContact.updatedAt || selectedContact.createdAt) || new Date(),
                              type: 'tag',
                              title: `Tag Atribuída: ${tag}`,
                              desc: `O contato recebeu a classificação global ${tag} no CRM.`,
                              icon: 'ph-tag',
                              color: '#a855f7'
                            });
                          });
                        }

                        events.sort((a, b) => b.date.getTime() - a.date.getTime());

                        return events.map((ev, idx) => (
                          <div key={idx} className="flex gap-4 items-start relative before:absolute before:left-3 before:top-6 before:bottom-[-20px] before:w-px before:bg-white/10 last:before:hidden">
                            <div className="w-6 h-6 rounded-full bg-white/5 border flex items-center justify-center shrink-0 z-10 mt-1" style={{ borderColor: `${ev.color}50` }}>
                              <i className={`ph ${ev.icon} text-[10px]`} style={{ color: ev.color }}></i>
                            </div>
                            <div className="flex-1 bg-[#111] border border-white/5 p-3 rounded hover:border-white/10 transition-colors">
                              <div className="flex justify-between items-start mb-1 gap-2 flex-wrap">
                                <span className="text-xs font-oswald uppercase tracking-widest px-1.5 py-0.5 rounded" style={{ backgroundColor: `${ev.color}15`, color: ev.color }}>
                                  {ev.title}
                                </span>
                                <span className="text-gray-500 text-[10px] font-barlow shrink-0">{formatDate(ev.date)}</span>
                              </div>
                              <p className="text-xs text-gray-400 font-barlow mt-1 leading-relaxed">{ev.desc}</p>
                            </div>
                          </div>
                        ));
                      })()}
                  </div>
               </div>
            </div>

            {/* LOWER ACTIONS (BOTTOM STICKY AREA) */}
            <div className="pt-4 border-t border-white/10 flex justify-end gap-3 shrink-0 print:hidden mt-auto">
                <button onClick={() => setSelectedContact(null)} className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-gray-300 hover:text-white transition-colors font-oswald text-sm uppercase tracking-widest uppercase">
                  FECHAR
                </button>
                <button 
                  onClick={() => {
                    (document.activeElement as HTMLElement)?.blur();
                    setSelectedContact(null);
                  }} 
                  className="flex items-center gap-2 px-6 py-2 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold rounded transition-colors font-oswald text-sm uppercase tracking-widest shadow-[0_0_15px_rgba(209,10,10,0.3)]"
                >
                  SALVAR CADASTRO
                </button>
            </div>
            {/* END LOWER ACTIONS */}

            </div>
          </div>
        </>
      )}
      {/* GOOGLE SHEETS CONFIG MODAL */}
      {showSheetsModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-[#111] border border-[#d10a0a]/30 rounded-xl p-6 max-w-2xl w-full text-white shadow-2xl relative">
            <button 
              onClick={() => setShowSheetsModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white text-xl"
            >
              <i className="ph ph-x"></i>
            </button>

            <div className="flex items-center gap-3 mb-4">
              <i className="ph ph-file-spreadsheet text-3xl text-[#d10a0a]"></i>
              <div>
                <h3 className="font-oswald text-xl text-white uppercase tracking-wider">Configurar Credenciais do Google Sheets</h3>
                <p className="font-barlow text-xs text-gray-400">Conecte sua Conta de Serviço do Google Cloud para sincronizar as 5 abas da planilha em tempo real</p>
              </div>
            </div>

            <div className="space-y-4 mb-6 text-sm font-barlow text-gray-300 bg-white/5 p-4 rounded border border-white/10">
              <p className="font-bold text-[#d10a0a]">📋 Passo a Passo para Ativação:</p>
              <ol className="list-decimal pl-5 space-y-1 text-xs text-gray-300">
                <li>Acesse o <strong className="text-white">Google Cloud Console</strong> e crie/baixe a chave em formato JSON da sua Conta de Serviço.</li>
                <li>Compartilhe a planilha <strong className="text-white">1xQctmc-_Bt-1U9itHajmZ7_gjPi43TKtKqXfBecHN3g</strong> dando permissão de <strong>Editor</strong> para o e-mail da sua Conta de Serviço.</li>
                <li>Cole abaixo o conteúdo completo do arquivo <strong className="text-white">JSON de Chave</strong> baixado do Google:</li>
              </ol>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block font-oswald text-xs uppercase tracking-wider text-gray-300 mb-1">
                  Cole o Conteúdo do Arquivo JSON de Chave do Google Cloud:
                </label>
                <textarea
                  rows={6}
                  value={sheetsJsonInput}
                  onChange={(e) => setSheetsJsonInput(e.target.value)}
                  placeholder='{ "type": "service_account", "project_id": "...", "private_key": "-----BEGIN PRIVATE KEY-----\n...", "client_email": "...@...gserviceaccount.com" }'
                  className="w-full bg-black/60 border border-white/15 rounded p-3 text-xs text-green-400 font-mono focus:border-[#d10a0a] focus:outline-none custom-scrollbar"
                ></textarea>
              </div>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-white/10"></div>
                <span className="flex-shrink mx-4 font-oswald text-xs text-gray-500 uppercase">Ou Preencha os Campos Separadamente</span>
                <div className="flex-grow border-t border-white/10"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-wider text-gray-400 mb-1">Client E-mail (IAM)</label>
                  <Input 
                    type="text" 
                    value={sheetsEmailInput} 
                    onChange={(e) => setSheetsEmailInput(e.target.value)} 
                    placeholder="exemplo@projeto.iam.gserviceaccount.com"
                  />
                </div>
                <div>
                  <label className="block font-oswald text-xs uppercase tracking-wider text-gray-400 mb-1">Private Key (Chave Privada)</label>
                  <Input 
                    type="password" 
                    value={sheetsPrivateKeyInput} 
                    onChange={(e) => setSheetsPrivateKeyInput(e.target.value)} 
                    placeholder="-----BEGIN PRIVATE KEY-----..."
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-white/10">
              <Button onClick={() => setShowSheetsModal(false)} variant="outline">
                Cancelar
              </Button>
              <Button onClick={handleSaveSheetsCredentials} variant="primary" icon={<i className="ph ph-check text-xl"></i>}>
                Salvar Credenciais e Sincronizar Tudo
              </Button>
            </div>
          </div>
        </div>
      )}
      </div>
      )}
    </div>
  );
}

