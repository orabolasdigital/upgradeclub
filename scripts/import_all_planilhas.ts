import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, setDoc, query, where, limit, updateDoc, doc, Timestamp, writeBatch } from 'firebase/firestore';
import * as fs from 'fs';

// Inicializa Firebase
const firebaseFileContent = fs.readFileSync('./src/lib/firebase.ts', 'utf8');
const apiKeyMatch = firebaseFileContent.match(/apiKey:\s*"([^"]+)"/);
const projectIdMatch = firebaseFileContent.match(/projectId:\s*"([^"]+)"/);
const databaseIdMatch = firebaseFileContent.match(/getFirestore\(app,\s*"([^"]+)"\)/);

const app = initializeApp({
  apiKey: apiKeyMatch ? apiKeyMatch[1] : "",
  projectId: projectIdMatch ? projectIdMatch[1] : "",
});
const databaseId = databaseIdMatch ? databaseIdMatch[1] : undefined;
const db = getFirestore(app, databaseId);

function sanitizeNumber(num: string) {
  if (!num) return '';
  return num.replace(/\D/g, '');
}

function parseDate(dateStr: string) {
  if (!dateStr) return Timestamp.now();
  // Trata formato DD/MM/YYYY
  if (dateStr.includes('/')) {
    const parts = dateStr.split('/');
    if (parts.length >= 3) {
      let yearStr = parts[2].split(' ')[0]; // remove time se tiver
      if (yearStr.length === 4) {
          const d = new Date(parseInt(yearStr), parseInt(parts[1]) - 1, parseInt(parts[0]), 12, 0, 0);
          if (!isNaN(d.getTime())) return Timestamp.fromDate(d);
      }
    }
  }
  return Timestamp.now();
}

async function processaPlanilhas() {
    console.log("Iniciando processamento das planilhas...");
    const whatsappFile = 'whatsapp.csv';
    const vouchersFile = 'vouchers.csv';
    const ingressosFile = 'ingressos.csv';
    const pdvFile = 'pdv.csv';

    let globais = new Map<string, any>(); // wpp_id -> contato_info para deduplicação rápida
    let emailLookup = new Map<string, string>(); // email -> wpp_id
    let cpfLookup = new Map<string, string>(); // cpf -> wpp_id

    // 1. WhatsApp
    if (fs.existsSync(whatsappFile)) {
        console.log("Lendo Whatsapp...");
        const content = fs.readFileSync(whatsappFile, 'utf8');
        const lines = content.split(/\r?\n/);
        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',');
            if (cols.length < 5) continue;
            // CADASTRO,NOME,SOBRENOME,WHATSAPP,EMAIL,ASSUNTO,CLASSIFICAÇÃO
            const wpp = sanitizeNumber(cols[3]);
            if (!wpp) continue;
            
            // "considerar como válido o último cadastro" -> o Map vai sobreescrever se o WhatsApp já existir.
            globais.set(wpp, {
                createdAt: parseDate(cols[0]),
                nome: cols[1],
                sobrenome: cols[2],
                whatsapp: wpp,
                email: cols[4] || '',
                assuntoWhatsApp: cols[5] || '',
                classificacao: cols[6] || '',
                tags: ['ZAP'],
                canais: ['WhatsApp'],
                historico: [],
                valorTotalGasto: 0,
                status: 'Ativo',
                sourceFile: 'whatsapp'
            });
            if (cols[4]) emailLookup.set(cols[4], wpp);
        }
    }

    // 2. Vouchers
    if (fs.existsSync(vouchersFile)) {
        console.log("Lendo Vouchers...");
        const content = fs.readFileSync(vouchersFile, 'utf8');
        const lines = content.split(/\r?\n/);
        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',');
            if (cols.length < 6) continue;
            // CADASTRO,NOME,SOBRENOME,WHATSAPP,EMAIL,CPF,VOUCHER,VALIDADE
            let wpp = sanitizeNumber(cols[3]);
            let cpfInput = sanitizeNumber(cols[5]);
            let targetWpp = wpp;

            // se repetido por WPP ou CPF, atualiza.
            if (!targetWpp && cpfInput && cpfLookup.has(cpfInput)) {
                targetWpp = cpfLookup.get(cpfInput)!;
            }
            if (!targetWpp && cols[4] && emailLookup.has(cols[4])) {
                targetWpp = emailLookup.get(cols[4])!;
            }
            
            if (!targetWpp) {
                // não tinha target wpp, usa id aleatório (ou CPF se existir) só pra agrupar
                targetWpp = wpp || cpfInput || `sem_wpp_${i}`;
            }

            let doc = globais.get(targetWpp);
            if (!doc) {
                doc = {
                    createdAt: parseDate(cols[0]),
                    nome: cols[1],
                    sobrenome: cols[2],
                    whatsapp: wpp,
                    email: cols[4] || '',
                    documento: cpfInput || '',
                    tags: [],
                    canais: [],
                    historico: [],
                    valorTotalGasto: 0,
                    status: 'Ativo',
                    sourceFile: 'vouchers'
                };
            } else {
                 if (!doc.documento) doc.documento = cpfInput;
                 doc.sourceFile += ',vouchers';
                 doc.createdAt = parseDate(cols[0]); // Mantém a data mais recente ou inicial dependendo da lógica
            }
            
            if (!doc.tags.includes('NEW')) doc.tags.push('NEW');
            if (!doc.canais.includes('Voucher')) doc.canais.push('Voucher');
            
            doc.codigoVoucher = cols[6] || `RG30-${wpp.slice(-6)}`;
            doc.validadeVoucher = cols[7] || '';
            doc.voucherStatus = 'Ativo';
            
            globais.set(targetWpp, doc);
            if (cpfInput) cpfLookup.set(cpfInput, targetWpp);
            if (cols[4]) emailLookup.set(cols[4], targetWpp);
        }
    }

    // 3. Ingressos
    if (fs.existsSync(ingressosFile)) {
        console.log("Lendo Ingressos...");
        const content = fs.readFileSync(ingressosFile, 'utf8');
        const lines = content.split(/\r?\n/);
        for (let i = 1; i < lines.length; i++) {
             // CADASTRO,NOME,SOBRENOME,WHATSAPP,EMAIL,EVENTO,VALOR,DATA,CLASSIFICAÇÃO,
             const cols = lines[i].split(',');
             if (cols.length < 7) continue;

             const wpp = sanitizeNumber(cols[3]);
             const emailInput = cols[4];
             
             let targetWpp = wpp;
             if (!targetWpp && emailInput && emailLookup.has(emailInput)) {
                 targetWpp = emailLookup.get(emailInput)!;
             }
             if (!targetWpp && emailInput) targetWpp = emailInput; // Agrupar pelo email se não tiver WPP
             if (!targetWpp) targetWpp = `sem_wpp_ing_${i}`;

             let doc = globais.get(targetWpp);
             if (!doc) {
                 doc = {
                    createdAt: parseDate(cols[0]),
                    nome: cols[1],
                    sobrenome: cols[2],
                    whatsapp: wpp,
                    email: emailInput || '',
                    tags: [],
                    canais: [],
                    historico: [],
                    valorTotalGasto: 0,
                    status: 'Ativo',
                    sourceFile: 'ingressos'
                };
             }
             // Historico
             const evtNome = cols[5] || '';
             const evtValStr = cols[6] ? cols[6].replace(/[^0-9,-]+/g,"").replace(',','.') : '0';
             let evtVal = parseFloat(evtValStr);
             if (isNaN(evtVal)) evtVal = 0;
             
             const dataEvento = cols[7] ? cols[7] : '';
             
             doc.historico.push({
                 date: new Date().toISOString(),
                 description: `Participou do evento: ${evtNome}${dataEvento ? " em " + dataEvento : ""}`,
                 valor: evtVal,
                 canal: "Ingressos"
             });

             doc.valorTotalGasto = (doc.valorTotalGasto || 0) + evtVal;
             
             if (!doc.canais.includes('Ingressos')) doc.canais.push('Ingressos');
             const eventTag = evtNome.split(' ')[0]; // Pega primeira palavra como Tag (ou algo semelhante do evento)
             if (eventTag && !doc.tags.includes(eventTag)) doc.tags.push(eventTag);

             if (cols[8]) {
                 doc.classificacao = cols[8].trim();
                 if (!doc.tags.includes(doc.classificacao)) doc.tags.push(doc.classificacao);
             }

             globais.set(targetWpp, doc);
             if (emailInput) emailLookup.set(emailInput, targetWpp);
        }
    }

    // 4. PDV
    if (fs.existsSync(pdvFile)) {
        console.log("Lendo PDV...");
        const content = fs.readFileSync(pdvFile, 'utf8');
        const lines = content.split(/\r?\n/);
        for (let i = 1; i < lines.length; i++) {
            // data_cadastro como Cadastro, nome, telefone como WPP, email, observações como TAG
            // COLUNAS ORIGINAIS: 1920,NOME,NOME_FANTASIA,TIPO_DOCUMENTO,CNPJ_CPF,IE_RG,PASSAPORTE,CEP,ENDERECO,NUMERO,COMPLEMENTO,BAIRRO,CIDADE,ESTADO,TELEFONE,CELULAR,EMAIL,NACIONALIDADE,DATA_CADASTRO,OBSERVACOES,ATIVO
            const cols = lines[i].split(',');
            if (cols.length < 19) continue;
            
            const rawName = cols[1] || '';
            let nome = rawName;
            let sobrenome = '';
            if (rawName.includes(' ')) {
                nome = rawName.substring(0, rawName.indexOf(' '));
                sobrenome = rawName.substring(rawName.indexOf(' ') + 1);
            }

            const rawWpp = sanitizeNumber(cols[15] || cols[14]);
            const rawEmail = cols[16];
            const rawDataCad = cols[18];
            const obs = cols[19] || '';

            // Regra de exclusão: se existir em wpp, voucher, ingresso
            let skip = false;
            let targetWpp = rawWpp;
            if (!targetWpp && rawEmail && emailLookup.has(rawEmail)) targetWpp = emailLookup.get(rawEmail)!;
            
            const existing = targetWpp ? globais.get(targetWpp) : null;
            if (existing) {
                // Já esta cadastrado em wpp, voucher ou ingressos?
                if (existing.sourceFile) {
                    skip = true;
                }
            }

            // Exceção de tags também causa exclusão
            let forcedTags = [];
            let forcedCanais = ['PDV'];
            let obsLower = obs.toLowerCase();
            if (obsLower.includes('balcão cadastro')) {
                forcedTags.push('PDV');
            } else if (obsLower.includes('bkp sistema')) {
                forcedTags.push('BKP');
            } else if (obsLower.includes('whatsapp')) {
                if (existing && existing.canais.includes('WhatsApp')) skip = true;
                forcedTags.push('ZAP');
            } else if (obsLower.includes('site voucher')) {
                if (existing && existing.canais.includes('Voucher')) skip = true;
                forcedTags.push('Voucher');
            } else if (obsLower.includes('site ingresso')) {
                if (existing && existing.canais.includes('Ingressos')) skip = true;
                forcedTags.push('Ingresso');
            } else if (obsLower.includes('site cadastro')) {
                forcedTags.push('Membros');
            }

            if (!skip && targetWpp) {
                // Insere novo
                let doc = globais.get(targetWpp);
                if (!doc) {
                    doc = {
                        createdAt: parseDate(rawDataCad),
                        nome: nome,
                        sobrenome: sobrenome,
                        whatsapp: rawWpp,
                        email: rawEmail || '',
                        tags: forcedTags,
                        canais: forcedCanais,
                        historico: [{ date: new Date().toISOString(), description: "Cadastrado via PDV" }],
                        valorTotalGasto: 0,
                        status: 'Ativo',
                        sourceFile: 'pdv'
                    };
                    globais.set(targetWpp, doc);
                } else {
                    doc.tags = Array.from(new Set([...doc.tags, ...forcedTags]));
                    if (!doc.canais.includes('PDV')) doc.canais.push('PDV');
                }
            }
        }
    }

    // Now insert to firestore
    console.log(`Temos ${globais.size} contatos mesclados para salvar no banco.`);

    const colRef = collection(db, 'crm_contatos');
    const existingSnap = await getDocs(colRef);
    const existingDocs = existingSnap.docs.map(d => ({id: d.id, ...d.data()}));

    let salvos = 0;
    let atualizados = 0;

    let batch = writeBatch(db);
    let count = 0;
    let contatosArray = Array.from(globais.values());
    
    // START_INDEX: permite retomar caso ocorra timeout no meio do caminho.
    // Basta mudar este índice para o valor de (total registros - salvos/atualizados) reportado no log do cloud run.
    const START_INDEX = 0;
    const LOTE_SIZE = 250;

    console.log(`Iniciando envio para o Firestore [Iniciando pelo index ${START_INDEX}]...`);

    for (let i = START_INDEX; i < contatosArray.length; i++) {
        let contato = contatosArray[i];
        
        const cWpp = contato.whatsapp;
        const cEmail = contato.email;
        const cCpf = contato.documento;

        let match: any = null;
        // Search in existing DB by WPP
        if (cWpp) match = existingDocs.find((d:any) => d.whatsapp === cWpp);
        if (!match && cCpf) match = existingDocs.find((d:any) => d.documento === cCpf);
        if (!match && cEmail) match = existingDocs.find((d:any) => d.email === cEmail);

        if (match) {
            // Update
            const tags = Array.from(new Set([...(match.tags || []), ...(contato.tags || [])]));
            const canais = Array.from(new Set([...(match.canais || []), ...(contato.canais || [])]));
            
            const mergedHist = [...(contato.historico || []), ...(match.historico || [])];
            
            const payload: any = {
                tags, canais, historico: mergedHist,
                valorTotalGasto: (match.valorTotalGasto||0) + (contato.valorTotalGasto||0),
                updatedAt: Timestamp.now()
            };

            if (contato.nome && !match.nome) payload.nome = contato.nome;
            if (contato.sobrenome && !match.sobrenome) payload.sobrenome = contato.sobrenome;
            if (contato.email && !match.email) payload.email = contato.email;
            if (contato.documento && !match.documento) payload.documento = contato.documento;
            if (contato.classificacao && !match.classificacao) payload.classificacao = contato.classificacao;
            if (contato.assuntoWhatsApp && !match.assuntoWhatsApp) payload.assuntoWhatsApp = contato.assuntoWhatsApp;

            if (contato.sourceFile) {
                const s1 = match.sourceFile ? match.sourceFile.split(',') : [];
                const s2 = contato.sourceFile.split(',');
                payload.sourceFile = Array.from(new Set([...s1, ...s2])).join(',');
            }

            if (contato.codigoVoucher && !match.codigoVoucher) {
                payload.codigoVoucher = contato.codigoVoucher;
                payload.validadeVoucher = contato.validadeVoucher;
                payload.voucherStatus = contato.voucherStatus;
            }

            batch.update(doc(db, 'crm_contatos', match.id), payload);
            atualizados++;
        } else {
            // Create
            const newRef = doc(collection(db, 'crm_contatos'));
            contato.updatedAt = Timestamp.now();
            batch.set(newRef, contato);
            salvos++;
        }

        count++;
        if (count >= LOTE_SIZE || i === contatosArray.length - 1) {
            try {
                await batch.commit();
                console.log(`Lote atual finalizado.`);
                console.log(`* Registros processados neste lote: ${count}`);
                console.log(`* Registros criados (total): ${salvos}`);
                console.log(`* Registros atualizados/mesclados (total): ${atualizados}`);
                console.log(`* Erros encontrados: 0`);
            } catch (err) {
                console.error(`Erro ao efetivar o lote:`, err);
            }
            batch = writeBatch(db);
            count = 0;
        }
    }

    console.log(`\n=== RELATÓRIO FINAL DA IMPORTAÇÃO DEFINITIVA ===`);
    console.log(`Quantidade de registros processados nas planilhas: ${globais.size + descartadosWhatsapp + descartadosVouchers + descartadosIngressos + descartadosPdv}`);
    console.log(`Quantidade de registros descartados por serem duplicações exatas: ${descartadosWhatsapp + descartadosVouchers + descartadosIngressos + descartadosPdv}`);
    console.log(`Quantidade de registros criados novos no Firestore: ${salvos}`);
    console.log(`Quantidade de registros atualizados/mesclados com base existente: ${atualizados}`);
    console.log(`Quantidade final gravada/modificada com sucesso: ${salvos + atualizados}`);
}
processaPlanilhas().catch(err => {
    console.log(`* Erros encontrados:`, err);
});
