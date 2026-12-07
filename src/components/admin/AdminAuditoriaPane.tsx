import React, { useState, useMemo } from 'react';
import { db } from '../../lib/firebase';
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { 
  CRMContact, 
  standardizeNameAndSurname, 
  standardizeWhatsApp, 
  standardizeEmail, 
  isBasicEmailValid 
} from '../../utils/crm';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

interface AdminAuditoriaPaneProps {
  contacts: CRMContact[];
  refreshContacts: () => Promise<void>;
}

type BaseType = 'WHATSAPP' | 'VOUCHER' | 'INGRESSOS' | 'PDV' | 'GMAIL';

export function AdminAuditoriaPane({ contacts, refreshContacts }: AdminAuditoriaPaneProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const [whatsappFile, setWhatsappFile] = useState<File | null>(null);
  const [voucherFile, setVoucherFile] = useState<File | null>(null);
  const [ingressosFile, setIngressosFile] = useState<File | null>(null);
  const [pdvFile, setPdvFile] = useState<File | null>(null);
  const [gmailFile, setGmailFile] = useState<File | null>(null);

  const [parsedData, setParsedData] = useState<any[]>([]);
  const [report, setReport] = useState<any>(null);

  const [localPreview, setLocalPreview] = useState<{type: BaseType, data: any[]} | null>(null);

  const isCpfValido = (cpf: string) => {
    const c = cpf.replace(/\D/g, '');
    if (c.length !== 11) return false;
    if (/^(\d)\1+$/.test(c)) return false;
    return true;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: BaseType) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'WHATSAPP') setWhatsappFile(file);
    if (type === 'VOUCHER') setVoucherFile(file);
    if (type === 'INGRESSOS') setIngressosFile(file);
    if (type === 'PDV') setPdvFile(file);
    if (type === 'GMAIL') setGmailFile(file);

    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const bstr = evt.target?.result;
          const wb = XLSX.read(bstr, { type: 'binary' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const data = XLSX.utils.sheet_to_json(ws);
          setParsedData(prev => [...prev.filter(p => p.type !== type), { type, data }]);
          setLocalPreview({ type, data: data.slice(0, 10) });
        } catch (err) {
          console.error(err);
          alert('Erro ao ler arquivo Excel: ' + err);
        }
      };
      reader.readAsBinaryString(file);
    } else {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const data = results.data as any[];
          setParsedData(prev => [...prev.filter(p => p.type !== type), { type, data }]);
          setLocalPreview({ type, data: data.slice(0, 10) });
        }
      });
    }
  };

  const cleanAndFormatName = (rawNome: string | undefined, rawSobrenome: string | undefined): { nome: string; sobrenome: string } => {
    const normWord = (w: string) => {
      if (!w) return '';
      const connectors = new Set(['de', 'da', 'do', 'das', 'dos', 'des']);
      if (connectors.has(w.toLowerCase().trim())) return w.toLowerCase().trim();
      return w.trim().charAt(0).toUpperCase() + w.trim().slice(1).toLowerCase();
    };

    const cleanString = (str: string) => {
      return (str || '').replace(/\s+/g, ' ').trim();
    };

    const nStr = cleanString(rawNome || '');
    const sStr = cleanString(rawSobrenome || '');

    if (!nStr) {
      if (!sStr) return { nome: '', sobrenome: '' };
      const sParts = sStr.split(' ');
      const firstWord = normWord(sParts[0]);
      const remainingWords = sParts.slice(1).map(normWord).join(' ');
      return { nome: firstWord, sobrenome: remainingWords };
    }

    const nParts = nStr.split(' ');
    const firstWord = normWord(nParts[0]);
    const extraFromName = nParts.slice(1).map(normWord).join(' ');
    const surnameWords = sStr.split(' ').map(normWord).filter(Boolean).join(' ');

    const mergedSurname = [extraFromName, surnameWords].filter(Boolean).join(' ');

    return { nome: firstWord, sobrenome: mergedSurname };
  };

  const exportToGmail = async () => {
    if (!contacts || contacts.length === 0) return;
    const header = [
      "Name Prefix",
      "First Name",
      "Middle Name",
      "Last Name",
      "Phone 1 - Value",
      "E-mail 1 - Value",
      "Event 1 - Label",
      "Event 1 - Value",
      "Labels",
      "Group Membership",
      "Notes"
    ];

    const rows = [header];
    
    contacts.forEach(c => {
      const getHistoryText = () => {
        if (!c.historico || c.historico.length === 0) return '';
        return c.historico.map((h: any) => h.description).join('; ');
      };
      
      const getJsDate = (ts: any) => {
        if (!ts) return new Date();
        if (ts.toDate && typeof ts.toDate === 'function') return ts.toDate();
        if (ts.seconds) return new Date(ts.seconds * 1000);
        return new Date(ts);
      };

      const cDate = getJsDate(c.dataCadastro || c.createdAt);
      
      rows.push([
        "RGB",
        c.nome || "",
        c.sobrenome || "",
        c.classificacao || (c.tags?.includes('VIP') ? 'VIP' : (c.tags?.includes('NEW') ? 'Novo' : '')),
        c.whatsapp || "",
        c.email || "",
        "Cadastro",
        c.dataCadastro || cDate.toLocaleDateString('pt-BR'),
        c.status || "Ativo",
        Array.isArray(c.canais) ? c.canais.join(', ') : "",
        getHistoryText()
      ]);
    });

    const csvContent = rows.map(e => e.map(item => `"${String(item).replace(/"/g, '""')}"`).join(",")).join("\n");
    
    try {
      setIsProcessing(true);
      setStatusMessage('Enviando exportação para o Gmail configurado...');
      const response = await fetch('/api/admin/gmail/export-csv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ csvContent })
      });
      const data = await response.json();
      if (data.success) {
        setStatusMessage('Exportação enviada com sucesso para o e-mail configurado na aba automações!');
      } else {
        setStatusMessage(`Erro ao enviar exportação: ${data.error || 'Erro desconhecido'}`);
      }
    } catch (e: any) {
      console.error(e);
      setStatusMessage('Falha de rede ao tentar exportar: ' + e.message);
    } finally {
      setTimeout(() => setIsProcessing(false), 5000);
    }
  };

  const executeMappingAndMerge = () => {
    setIsProcessing(true);
    setStatusMessage('Iniciando mesclagem e higienização global baseada no PDV...');

    setTimeout(() => {
      const repStats = {
        whatsappLido: 0,
        voucherLido: 0,
        ingressosLido: 0,
        pdvLido: 0,
        gmailLido: 0,
        criados: 0,
        atualizados: 0,
        mesclados: 0,
        duplicidadesEvitadas: 0,
        tagsAplicadas: 0,
        canaisCorrigidos: 0,
        emailsInvalidos: 0,
        cpfsInvalidos: 0,
        whatsappInvalidos: 0
      };

      const normalizeStr = (str: string | undefined) => {
        if (!str) return '';
        return str.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
      };

      const parseDateSafe = (dateStr: string): Date => {
        if (!dateStr) return new Date(0);
        const dm = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (dm) {
          return new Date(parseInt(dm[3]), parseInt(dm[2]) - 1, parseInt(dm[1]));
        }
        const parsed = new Date(dateStr);
        if (isNaN(parsed.getTime())) return new Date(0);
        return parsed;
      };

      const findValue = (row: any, keys: string[]) => {
        for (const key of Object.keys(row)) {
          const k = key.toLowerCase().trim();
          if (keys.some(match => k === match || k.replace(/\s+/g, '').includes(match.replace(/\s+/g, '')))) {
            return row[key];
          }
        }
        return '';
      };

      const parsedLists: any[] = [];
      const orderedTypes: BaseType[] = ['PDV', 'WHATSAPP', 'VOUCHER', 'INGRESSOS', 'GMAIL'];

      for (const t of orderedTypes) {
        const fileObj = parsedData.find(p => p.type === t);
        if (!fileObj) continue;

        for (const row of fileObj.data) {
          if (t === 'WHATSAPP') repStats.whatsappLido++;
          if (t === 'VOUCHER') repStats.voucherLido++;
          if (t === 'INGRESSOS') repStats.ingressosLido++;
          if (t === 'PDV') repStats.pdvLido++;
          if (t === 'GMAIL') repStats.gmailLido++;

          let rawNome = '';
          let rawSobrenome = '';

          if (t === 'GMAIL') {
            rawNome = String(findValue(row, ['first name']) || '').trim();
            rawSobrenome = String(findValue(row, ['middle name']) || '').trim();
          } else {
            rawNome = String(findValue(row, ['nome', 'first', 'first name', 'nome completo', 'customer name', 'nome_completo']) || '').trim();
            rawSobrenome = String(findValue(row, ['sobrenome', 'last', 'last name', 'sobrenomes']) || '').trim();
          }
          
          if (!rawNome && !rawSobrenome) continue;

          const { nome, sobrenome } = cleanAndFormatName(rawNome, rawSobrenome);

          const rawWpp = String(findValue(row, ['whatsapp', 'telefone', 'celular', 'phone', 'cel', 'phone_number', 'telefone_celular', 'phone 1 - value']) || '').trim();
          let wpp = rawWpp.replace(/\D/g, '');
          if (wpp && (wpp.length === 10 || wpp.length === 11)) {
            if (!wpp.startsWith('55')) {
              wpp = '55' + wpp;
            }
          } else if (rawWpp && !wpp) {
            wpp = rawWpp;
          }

          if (rawWpp && !standardizeWhatsApp(rawWpp)) {
            repStats.whatsappInvalidos++;
          }

          const rawEmail = String(findValue(row, ['email', 'e-mail', 'mail', 'e-mail 1 - value']) || '').trim();
          const email = rawEmail.toLowerCase();
          if (email && !isBasicEmailValid(email)) {
             repStats.emailsInvalidos++;
          }

          let rawCpf = String(findValue(row, ['cpf', 'documento', 'doc', 'id']) || '').trim();
          let cpf = rawCpf.replace(/\D/g, '');
          if (cpf) {
            if (!isCpfValido(cpf)) {
               repStats.cpfsInvalidos++;
            }
            if (cpf.length === 11) {
              cpf = `${cpf.substring(0,3)}.${cpf.substring(3,6)}.${cpf.substring(6,9)}-${cpf.substring(9,11)}`;
            }
          }

          const rawData = String(findValue(row, ['cadastro', 'data_cadastro', 'created', 'data', 'date', 'data de cadastro', 'data_do_evento', 'data do evento', 'data do voucher', 'event 1 - value']) || '').trim();

          let assunto = '';
          let classificacao = '';
          let codigoVoucher = '';
          let validadeVoucher = '';
          let eventoNome = '';
          let eventoValor = 0;
          let observacoes = '';

          if (t === 'WHATSAPP') {
            assunto = String(findValue(row, ['assunto', 'subject', 'assunto whatsapp']) || '').trim();
            classificacao = String(findValue(row, ['classificação', 'classificacao', 'status', 'tipo']) || '').trim();
          } else if (t === 'VOUCHER') {
            codigoVoucher = String(findValue(row, ['voucher', 'código', 'codigo voucher', 'codigo_voucher', 'cupom', 'code', 'codigo do voucher']) || '').trim();
            validadeVoucher = String(findValue(row, ['validade', 'validade voucher', 'vencimento', 'validade do voucher']) || '').trim();
          } else if (t === 'INGRESSOS') {
            eventoNome = String(findValue(row, ['evento', 'festa', 'ticket', 'ingresso', 'nome do evento']) || '').trim();
            let vStr = String(findValue(row, ['valor', 'preço', 'price', 'total', 'ingresso_valor']) || '').trim();
            if (vStr) {
              vStr = vStr.replace('R$', '').trim().replace(/\./g, '').replace(',', '.');
              eventoValor = parseFloat(vStr) || 0;
            }
          } else if (t === 'PDV') {
             observacoes = String(findValue(row, ['observações', 'observacao', 'obs', 'notas', 'observacoes', 'nota']) || '').trim();
             let cStr = String(findValue(row, ['consumo', 'valor_total_consumo', 'valor total consumo', 'spend', 'gasto_consumo', 'gasto']) || '').trim();
             if (cStr) {
               cStr = cStr.replace('R$', '').trim().replace(/\./g, '').replace(',', '.');
               eventoValor = parseFloat(cStr) || 0;
             }
          } else if (t === 'GMAIL') {
             classificacao = String(findValue(row, ['last name']) || '').trim();
             observacoes = String(findValue(row, ['group membership']) || '').trim();
          }

          parsedLists.push({
            sourceType: t,
            nome,
            sobrenome,
            whatsapp: wpp,
            email,
            documento: cpf,
            dataCadastro: rawData,
            assunto,
            classificacao,
            codigoVoucher,
            validadeVoucher,
            eventoNome,
            eventoValor,
            observacoes
          });
        }
      }

      parsedLists.sort((a, b) => parseDateSafe(a.dataCadastro).getTime() - parseDateSafe(b.dataCadastro).getTime());

      const consolidated: any[] = [];

      const getRowImportDescription = (row: any) => {
        if (row.sourceType === 'PDV') return `Importado via Planilha PDV. Obs: ${row.observacoes || 'Sem obs'}`;
        if (row.sourceType === 'WHATSAPP') return `Importado via Planilha WhatsApp. Assunto: ${row.assunto || 'Sem assunto'}`;
        if (row.sourceType === 'VOUCHER') return `Importado via Planilha Voucher. Código: ${row.codigoVoucher}. Validade: ${row.validadeVoucher}`;
        if (row.sourceType === 'INGRESSOS') return `Compra Ingresso: ${row.eventoNome} (R$ ${row.eventoValor})`;
        if (row.sourceType === 'GMAIL') return `Importado via Planilha Gmail.`;
        return 'Importado via planilha';
      };

      for (const row of parsedLists) {
        let matchedAndMerged = false;

        const nameMatchIndex = consolidated.findIndex(c => 
          normalizeStr(c.nome) === normalizeStr(row.nome) && 
          normalizeStr(c.sobrenome) === normalizeStr(row.sobrenome)
        );

        if (nameMatchIndex !== -1) {
          const nameMatch = consolidated[nameMatchIndex];

          const w1 = normalizeStr(nameMatch.whatsapp);
          const w2 = normalizeStr(row.whatsapp);
          const e1 = normalizeStr(nameMatch.email);
          const e2 = normalizeStr(row.email);

          if (w1 === w2 && e1 === e2) {
             repStats.duplicidadesEvitadas++;
             repStats.mesclados++;

             if (row.whatsapp) nameMatch.whatsapp = row.whatsapp;
             if (row.email) nameMatch.email = row.email;
             if (row.documento) nameMatch.documento = row.documento;
             if (row.dataCadastro) nameMatch.dataCadastro = row.dataCadastro;

             if (!nameMatch.canais.includes(row.sourceType)) nameMatch.canais.push(row.sourceType);

             if (row.sourceType === 'INGRESSOS') {
                nameMatch.valorTotalGasto = (nameMatch.valorTotalGasto || 0) + row.eventoValor;
             } else if (row.sourceType === 'PDV') {
                nameMatch.valorTotalConsumo = (nameMatch.valorTotalConsumo || 0) + row.eventoValor;
             }

             if (row.assunto) nameMatch.assuntoWhatsApp = row.assunto;
             if (row.classificacao) nameMatch.classificacao = row.classificacao;
             if (row.codigoVoucher) nameMatch.codigoVoucher = row.codigoVoucher;
             if (row.validadeVoucher) nameMatch.validadeVoucher = row.validadeVoucher;
             if (row.observacoes) nameMatch.observacoes = row.observacoes;
             
             if (row.eventoNome) {
               nameMatch.eventoNome = row.eventoNome;
               nameMatch.eventoData = row.dataCadastro;
             }

             nameMatch.historico.push({
               date: row.dataCadastro || new Date().toISOString(),
               description: getRowImportDescription(row),
               canal: row.sourceType
             });

             matchedAndMerged = true;
          }
          else if (w1 === w2 && e1 !== e2) {
             nameMatch.whatsapp = '';
          }
          else if (w1 !== w2 && e1 === e2) {
             nameMatch.email = '';
          }
        }

        if (!matchedAndMerged) {
          const histItem = {
            date: row.dataCadastro || new Date().toISOString(),
            description: getRowImportDescription(row),
            canal: row.sourceType
          };

          const newContact: any = {
            id: `new_${Math.random().toString(36).substr(2, 12)}`,
            isNew: true,
            nome: row.nome,
            sobrenome: row.sobrenome,
            whatsapp: row.whatsapp,
            email: row.email,
            documento: row.documento,
            canais: [row.sourceType],
            tags: [],
            status: 'Ativo',
            historico: [histItem],
            valorTotalGasto: row.sourceType === 'INGRESSOS' ? row.eventoValor : 0,
            valorTotalConsumo: row.sourceType === 'PDV' ? row.eventoValor : 0,
            dataCadastro: row.dataCadastro || new Date().toISOString()
          };

          if (row.assunto) newContact.assuntoWhatsApp = row.assunto;
          if (row.classificacao) newContact.classificacao = row.classificacao;
          if (row.codigoVoucher) newContact.codigoVoucher = row.codigoVoucher;
          if (row.validadeVoucher) newContact.validadeVoucher = row.validadeVoucher;
          if (row.observacoes) newContact.observacoes = row.observacoes;
          if (row.eventoNome) {
            newContact.eventoNome = row.eventoNome;
            newContact.eventoData = row.dataCadastro;
          }

          consolidated.push(newContact);
          repStats.criados++;
        }
      }

      const finalContactsArr = consolidated.map(c => {
        const addTag = (tg: string) => { if (tg && !c.tags.includes(tg)) { c.tags.push(tg); repStats.tagsAplicadas++; } };
        const removeTag = (tg: string) => { c.tags = c.tags.filter((t: string) => t !== tg); };

        const searchInStr = (str: string) => {
          if (!str) return;
          const s = str.toLowerCase();
          if (s.includes('hot men') || s.includes('stank gear') || s.includes('outros') || s.includes('red room') || s.includes('red night') || s.includes('novatos')) addTag('FRQ');
          if (s.includes('full fisters') || s.includes('fisting night')) addTag('FIST');
          if (s.includes('blind control') || s.includes('blind bottom') || s.includes('hard play') || s.includes('play hard')) addTag('BDSM');
          if (s.includes('the hunters') || s.includes('all leather') || s.includes('leather')) addTag('LEATHER');
          if (s.includes('truck & beers') || s.includes('truck and beers') || s.includes('bear') || s.includes('beers')) addTag('BEAR');
          if (s.includes('piss party') || s.includes('piss')) addTag('PISS');
          if (s.includes('pig rush') || s.includes('pig play') || s.includes('pig')) addTag('PIG');
          if (s.includes('scat raw') || s.includes('scat')) addTag('SCAT');
          if (s.includes('vip')) addTag('VIP');
        };

        if (c.classificacao) searchInStr(c.classificacao);
        if (c.assuntoWhatsApp) searchInStr(c.assuntoWhatsApp);
        if (c.observacoes) searchInStr(c.observacoes);
        if (c.eventoNome) searchInStr(c.eventoNome);
        
        c.historico.forEach((h: any) => {
          if (h.description) searchInStr(h.description);
        });

        if (c.canais.includes('WHATSAPP')) {
           addTag('ZAP');
           const sSub = String(c.assuntoWhatsApp || '').toLowerCase();
           if (sSub.includes('gravar conteudo') || sSub.includes('gravar conteúdo') || sSub.includes('locação do clube') || sSub.includes('locacao do clube')) {
             addTag('LOC');
             if (!c.canais.includes('LOCAÇÃO')) c.canais.push('LOCAÇÃO');
           }
           const sClass = String(c.classificacao || '').toLowerCase();
           if (sClass.includes('sou novo') || sClass.includes('novo')) {
             addTag('NEW');
           } else {
             addTag('MEMBRO');
           }
        }

        if (c.canais.includes('INGRESSOS')) {
           addTag('SITE');
        }

        if (c.canais.includes('VOUCHER')) {
           addTag('NEW');
           if (!c.codigoVoucher) {
              const dt = parseDateSafe(c.dataCadastro);
              const yy = dt.getFullYear().toString().substring(2);
              const mm = String(dt.getMonth() + 1).padStart(2, '0');
              const dd = String(dt.getDate()).padStart(2, '0');
              const blockStr = c.documento ? c.documento.replace(/\D/g, '').substring(0, 3) : '999';
              c.codigoVoucher = `RG${yy}${mm}${dd}-${blockStr}V`;
           }
           c.voucherStatus = 'Ativo';
           if (c.validadeVoucher) {
             const parts = c.validadeVoucher.split('/');
             if (parts.length === 3) {
               const vd = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
               if (vd.getTime() < Date.now()) {
                 c.voucherStatus = 'Inativo';
               }
             }
           }
        }

        if (c.observacoes) {
          const obs = c.observacoes.toLowerCase();
          if (obs.includes('balcão cadastro') || obs.includes('balcao cadastro')) addTag('BALCÃO');
          if (obs.includes('bkp sistema')) addTag('BKP');
          if (obs.includes('site cadastro')) addTag('MEMBROS');
          if (obs.includes('site ingresso')) addTag('SITE');
          if (obs.includes('site voucher')) addTag('NEW');
          if (obs.includes('site whatsapp') || obs.includes('site whatsapp')) addTag('ZAP');
          if (obs.includes('wnatsapp') || obs.includes('whatsapp') || obs.includes('zap')) addTag('ZAP');
        }

        const hasBlock = c.tags.includes('BLOCK') || (c.status && c.status.toUpperCase() === 'BLOCK');
        const hasOptout = c.tags.includes('OPTOUT') || c.tags.includes('DESCADASTRADO') || (c.status && c.status.toUpperCase() === 'OPTOUT');
        const hasBkp = c.tags.includes('BKP') || (c.observacoes && c.observacoes.toLowerCase().includes('bkp'));

        const regDate = parseDateSafe(c.dataCadastro);
        const dayDiff = Math.ceil(Math.abs(Date.now() - regDate.getTime()) / (1000 * 60 * 60 * 24));

        if (hasBlock) {
          c.status = 'BLOCK';
          addTag('BLOCK');
        } else if (hasOptout) {
          c.status = 'OPTOUT';
          addTag('OPTOUT');
        } else if (hasBkp) {
          c.status = 'BKP';
          addTag('BKP');
        } else {
          if (dayDiff <= 120) {
            c.status = 'ATIVO';
            addTag('ATIVO');
            removeTag('INATIVO');
          } else {
            c.status = 'INATIVO';
            addTag('INATIVO');
            removeTag('ATIVO');
          }
        }

        const isVoucherUsed = c.voucherStatus === 'Utilizado' || c.tags.includes('UTILIZADO');
        if (isVoucherUsed) {
          removeTag('NEW');
          addTag('MEMBROS');
        } else if (c.tags.includes('NEW')) {
          addTag('NEW');
          removeTag('MEMBROS');
        }

        Object.keys(c).forEach(k => {
          if (c[k] === undefined) c[k] = '';
          if (typeof c[k] === 'number' && isNaN(c[k])) c[k] = 0;
        });

        return c;
      });

      setReport({ stats: repStats, finalContacts: finalContactsArr });
      setStep(3);
      setIsProcessing(false);
    }, 600);
  };

  const handleSaveToDatabase = async () => {
    if (!report || !report.finalContacts) return;
    const confirm = window.confirm('Deseja EFETIVAR A IMPORTAÇÃO e HIGIENIZAÇÃO do banco de dados Firebase?\n\nIsso atualizará os contatos existentes, mesclará seus dados e históricos, e adicionará novos contatos se não houver duplicatas, SEM apagar nenhum registro antigo.\n\nEsta ação é irreversível.');
    if (!confirm) return;

    setIsProcessing(true);
    setStatusMessage('Iniciando processamento e mesclagem...');

    try {
      const normalizeStr = (str: string | undefined) => {
        if (!str) return '';
        return str.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\W/g, "");
      };

      const findMatchingDbContact = (imported: any) => {
        const impEmail = normalizeStr(imported.email);
        const impWpp = normalizeStr(imported.whatsapp);
        const impCpf = normalizeStr(imported.documento);
        const impNome = normalizeStr(imported.nome);

        for (const dbContact of contacts) {
          const dbEmail = normalizeStr(dbContact.email);
          const dbWpp = normalizeStr(dbContact.whatsapp);
          const dbCpf = normalizeStr(dbContact.documento);
          const dbNome = normalizeStr(dbContact.nome);

          if (impEmail && dbEmail && impEmail === dbEmail) return dbContact;
          if (impWpp && dbWpp && impWpp === dbWpp) return dbContact;
          if (impCpf && dbCpf && impCpf === dbCpf) return dbContact;
          if (impNome && dbWpp && impNome === dbNome && impWpp === dbWpp) return dbContact;
        }
        return null;
      };

      setStatusMessage('Mesclando e atualizando contatos...');
      let batch = writeBatch(db);
      let count = 0;
      let totalGravados = 0;

      for (const imported of report.finalContacts) {
        const dbContact = findMatchingDbContact(imported);

        let targetId = imported.isNew ? imported.id.replace('new_', '') : imported.id;
        let saveData: any = {};

        if (dbContact && dbContact.id) {
          targetId = dbContact.id;
          saveData = { ...dbContact };
          
          if (imported.nome) saveData.nome = imported.nome;
          if (imported.sobrenome) saveData.sobrenome = imported.sobrenome;
          if (imported.email) saveData.email = imported.email;
          if (imported.whatsapp) saveData.whatsapp = imported.whatsapp;
          if (imported.documento) saveData.documento = imported.documento;
          if (imported.status) saveData.status = imported.status;
          if (imported.classificacao) saveData.classificacao = imported.classificacao;
          if (imported.assuntoWhatsApp) saveData.assuntoWhatsApp = imported.assuntoWhatsApp;
          if (imported.codigoVoucher) saveData.codigoVoucher = imported.codigoVoucher;
          if (imported.validadeVoucher) saveData.validadeVoucher = imported.validadeVoucher;
          if (imported.observacoes) saveData.observacoes = imported.observacoes;

          const currentTags = Array.isArray(dbContact.tags) ? dbContact.tags : [];
          const importedTags = Array.isArray(imported.tags) ? imported.tags : [];
          saveData.tags = Array.from(new Set([...currentTags, ...importedTags]));

          const currentHist = Array.isArray(dbContact.historico) ? dbContact.historico : [];
          const importedHist = Array.isArray(imported.historico) ? imported.historico : [];
          const mergedHist = [...currentHist];
          for (const item of importedHist) {
            const isDup = currentHist.some(h => h.description === item.description);
            if (!isDup) {
              mergedHist.push(item);
            }
          }
          saveData.historico = mergedHist;

          saveData.valorTotalGasto = (dbContact.valorTotalGasto || 0) + (imported.eventoValor || imported.valorTotalGasto || 0);
          saveData.valorTotalConsumo = (dbContact.valorTotalConsumo || 0) + (imported.valorTotalConsumo || 0);
          saveData.sourceType = dbContact.sourceType || 'ImportacaoMassa';
        } else {
          saveData = { ...imported };
          delete saveData.isNew;
          if (!saveData.sourceType) saveData.sourceType = 'ImportacaoMassa';
        }

        const ref = doc(db, 'crm_contatos', targetId);
        delete saveData.id;
        saveData.updatedAt = serverTimestamp();

        batch.set(ref, saveData);
        count++;
        totalGravados++;

        if (count >= 400) {
          await batch.commit();
          batch = writeBatch(db);
          count = 0;
        }
      }

      if (count > 0) {
        await batch.commit();
      }

      setReport((prev: any) => ({ ...prev, totalGravados }));
      setStatusMessage('Gravação e Mesclagem Finalizadas com Sucesso!');
      setStep(4);
      await refreshContacts();
    } catch(err: any) {
      console.error(err);
      alert('Erro ao gravar: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6 rounded-lg bg-[#0e0c1a] border border-white/5 text-white animate-in flex-1">
      <div className="bg-[#d10a0a]/10 border-l-4 border-[#d10a0a] p-4 rounded-r flex items-start gap-4">
        <span className="text-3xl select-none" role="img" aria-label="Informação">✨</span>
        <div>
          <h3 className="font-sans font-bold text-[#d10a0a] text-lg uppercase tracking-wider">Higienização e Consolidação Universal</h3>
          <p className="font-barlow text-sm text-gray-200 mt-1 max-w-4xl">
            Este painel consolida os contatos das 4 fontes de planilhas de forma inteligente. O sistema irá <strong className="text-white">atualizar cadastros existentes, mesclar históricos de canais e preservar todas as informações reais</strong>, inserindo novos contatos apenas quando não houver correspondência prévia. Nenhum registro antigo será excluído automaticamente.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-4">
          <h2 className="font-sans font-extrabold text-2xl tracking-tight text-white flex items-center gap-2">
            Auditoria & Importador Universal
          </h2>
          <button 
            onClick={exportToGmail}
            className="bg-[#2a75d3] hover:bg-[#1a5baf] text-white px-4 py-2 rounded text-xs font-oswald uppercase tracking-wider shadow-md transition-colors"
          >
            Exportar GMAIL
          </button>
        </div>
        <div className="flex space-x-2">
          {[1, 2, 3, 4].map(s => (
            <div key={s} className={`w-8 h-8 rounded-full flex items-center justify-center font-bold font-mono text-xs ${step === s ? 'bg-[#d10a0a] text-white shadow-[0_0_10px_rgba(209, 10, 10,0.5)]' : step > s ? 'bg-green-500 text-white' : 'bg-[#1b1736] text-gray-400'}`}>
              {s}
            </div>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className="bg-[#d10a0a]/10 border border-[#d10a0a]/30 px-4 py-3 rounded text-sm text-gray-200 font-barlow flex items-center gap-2">
           {isProcessing ? <span className="animate-spin">🔄</span> : <span>✨</span>}
           {statusMessage}
        </div>
      )}

      {step < 3 && (
        <div className="space-y-6">
          <p className="font-barlow text-gray-400 text-sm max-w-3xl">
            Bem vindo ao módulo de importação e higienização. Envie simultaneamente as 5 bases de exportação para que o sistema realize o cruzamento semântico, mescle os dados duplicados sem perda de histórico e prepare o banco consolidado do Upgrade Club.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
            {(['WHATSAPP', 'VOUCHER', 'INGRESSOS', 'PDV', 'GMAIL'] as BaseType[]).map(type => {
               const pData = parsedData.find(p => p.type === type);
               return (
                 <div key={type} className="bg-[#141226] border border-white/5 p-4 rounded-lg flex flex-col justify-between">
                    <div>
                      <h3 className="font-oswald uppercase text-[#d10a0a] font-bold tracking-widest mb-2">{type}</h3>
                      <input 
                        type="file" 
                        accept=".csv,.txt,.tsv,.xlsx,.xls" 
                        onChange={(e) => handleFileUpload(e, type)}
                        className="text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-[#1b1736] file:text-gray-300 hover:file:bg-white/10 file:cursor-pointer w-full"
                      />
                    </div>
                    {pData && (
                      <div className="mt-4 pt-4 border-t border-white/5 font-mono text-xs">
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                          {pData.data.length} Linhas
                        </span>
                        <button 
                          onClick={() => setLocalPreview(pData)}
                          className="ml-2 text-gray-400 hover:text-white underline"
                        >
                          Top 10 Prev
                        </button>
                      </div>
                    )}
                 </div>
               )
            })}
          </div>

          {localPreview && (
            <div className="bg-[#1b1736]/30 border border-white/5 p-4 rounded-lg overflow-x-auto">
               <h4 className="font-sans font-bold text-sm text-[#d10a0a] mb-2 uppercase">Prévia de Leitura: {localPreview.type}</h4>
               <table className="w-full text-left text-xs font-mono">
                 <thead>
                   <tr className="text-gray-500 border-b border-white/10 uppercase">
                     {Object.keys(localPreview.data[0] || {}).map((k, i) => <th key={i} className="pb-2 pr-4">{k}</th>)}
                   </tr>
                 </thead>
                 <tbody>
                   {localPreview.data.slice(0, 5).map((row, i) => (
                     <tr key={i} className="border-b border-white/5 text-gray-300 hover:bg-white/5">
                       {Object.values(row).map((val: any, j) => <td key={j} className="py-2 pr-4 min-w-[100px] truncate max-w-[200px]">{String(val)}</td>)}
                     </tr>
                   ))}
                 </tbody>
               </table>
            </div>
          )}

          <div className="flex justify-end pt-4">
             <button
                disabled={parsedData.length === 0 || isProcessing}
                onClick={executeMappingAndMerge}
                className="bg-[#d10a0a] hover:bg-[#b00808] text-white px-8 py-3 rounded font-oswald uppercase tracking-widest font-bold disabled:opacity-50 transition-colors"
             >
                Processar Contatos e Visualizar Relatório
             </button>
          </div>
        </div>
      )}

      {step >= 3 && report && (
        <div className="flex flex-col flex-1 h-full min-h-[500px]">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
             <div className="bg-[#141226] p-3 rounded border border-white/5 text-center">
                <div className="text-xs text-gray-500 uppercase font-barlow tracking-widest leading-tight">ZAP Lido</div>
                <div className="text-xl font-bold text-white">{report.stats.whatsappLido}</div>
             </div>
             <div className="bg-[#141226] p-3 rounded border border-white/5 text-center">
                <div className="text-xs text-gray-500 uppercase font-barlow tracking-widest leading-tight">Voucher Lido</div>
                <div className="text-xl font-bold text-white">{report.stats.voucherLido}</div>
             </div>
             <div className="bg-[#141226] p-3 rounded border border-white/5 text-center">
                <div className="text-xs text-gray-500 uppercase font-barlow tracking-widest leading-tight">Ingressos Lido</div>
                <div className="text-xl font-bold text-white">{report.stats.ingressosLido}</div>
             </div>
             <div className="bg-[#141226] p-3 rounded border border-white/5 text-center">
                <div className="text-xs text-gray-500 uppercase font-barlow tracking-widest leading-tight">PDV Lido</div>
                <div className="text-xl font-bold text-white">{report.stats.pdvLido}</div>
             </div>
             <div className="bg-[#141226] p-3 rounded border border-white/5 text-center">
                <div className="text-xs text-gray-500 uppercase font-barlow tracking-widest leading-tight">Gmail Lido</div>
                <div className="text-xl font-bold text-white">{report.stats.gmailLido}</div>
             </div>
             
             <div className="bg-emerald-500/10 p-3 rounded border border-emerald-500/30 text-center">
                <div className="text-xs text-emerald-500 uppercase font-barlow tracking-widest leading-tight">Mesclados</div>
                <div className="text-xl font-bold text-emerald-400">{report.stats.mesclados + report.stats.atualizados}</div>
             </div>
             <div className="bg-[#d10a0a]/10 p-3 rounded border border-[#d10a0a]/30 text-center">
                <div className="text-xs text-[#d10a0a] uppercase font-barlow tracking-widest leading-tight">Criados</div>
                <div className="text-xl font-bold text-[#d10a0a]">{report.stats.criados}</div>
             </div>
          </div>

          <div className="bg-[#1b1736]/30 border border-[#594aa1]/30 p-4 rounded text-sm text-gray-300 font-barlow space-y-2 mb-6">
            <h4 className="font-oswald text-[#d10a0a] uppercase tracking-widest font-bold">Relatório da Higienização Global</h4>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              <li><strong className="text-emerald-400">Duplicidades Evitadas:</strong> {report.stats.duplicidadesEvitadas} contatos interconectados.</li>
              <li><strong className="text-emerald-400">Total Tags Aplicadas:</strong> {report.stats.tagsAplicadas}</li>
              <li><strong className="text-amber-400">CPFs Inválidos Mantidos (Sinalizados):</strong> {report.stats.cpfsInvalidos}</li>
              <li><strong className="text-amber-400">E-mails Inválidos Mantidos:</strong> {report.stats.emailsInvalidos}</li>
              <li><strong className="text-emerald-400">Consolidado Total a ser Gravado:</strong> {report.finalContacts.length}</li>
            </ul>
          </div>

          {step === 3 && (
            <div className="flex justify-end gap-4 mt-auto border-t border-white/10 pt-4">
              <button
                onClick={() => setStep(1)}
                className="bg-transparent border border-white/20 text-gray-300 px-6 py-3 rounded font-oswald uppercase tracking-widest font-bold hover:bg-white/5 transition-colors"
                disabled={isProcessing}
              >
                Voltar e Reconfigurar
              </button>
              <button
                onClick={handleSaveToDatabase}
                className="bg-[#22c55e] hover:bg-green-600 text-white px-8 py-3 rounded font-oswald uppercase tracking-widest font-bold flex items-center gap-2 shadow-[0_0_15px_rgba(34,197,94,0.4)] disabled:opacity-50 transition-colors"
                disabled={isProcessing}
              >
                💾 Confirmar Gravação Total ({report.finalContacts.length})
              </button>
            </div>
          )}

          {step === 4 && (
             <div className="bg-green-500/10 border border-green-500/30 p-8 rounded-lg text-center mt-8">
                <div className="text-5xl mb-4">✔️</div>
                <h3 className="text-2xl font-oswald uppercase font-bold text-green-400 mb-2">Higienização e Gravação Concluídas!</h3>
                <p className="text-gray-300 font-barlow text-sm">
                  {report.totalGravados} contatos foram inseridos/atualizados com sucesso no CRM Contatos (`crm_contatos`). Todas as abas refletirão automaticamente a higienização dos canais e histórico.
                </p>
             </div>
          )}
        </div>
      )}
    </div>
  );
}
