import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, Timestamp } from 'firebase/firestore';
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
  if (dateStr.includes('/')) {
    const parts = dateStr.split('/');
    if (parts.length >= 3) {
      let yearStr = parts[2].split(' ')[0];
      if (yearStr.length === 4) {
          const d = new Date(parseInt(yearStr), parseInt(parts[1]) - 1, parseInt(parts[0]), 12, 0, 0);
          if (!isNaN(d.getTime())) return Timestamp.fromDate(d);
      }
    }
  }
  return Timestamp.now();
}

async function dryRun() {
    console.log("Iniciando DRY RUN do processamento das planilhas...");
    
    let globais = new Map<string, any>(); 
    let emailLookup = new Map<string, string>(); 
    let cpfLookup = new Map<string, string>();

    // Metricas
    let lidosWhatsapp = 0, lidosVouchers = 0, lidosIngressos = 0, lidosPdv = 0;
    let descartadosWhatsapp = 0, descartadosVouchers = 0, descartadosIngressos = 0, descartadosPdv = 0;
    
    // 1. WhatsApp
    if (fs.existsSync('whatsapp.csv')) {
        const lines = fs.readFileSync('whatsapp.csv', 'utf8').split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (!line.trim() || line.startsWith('CADASTRO')) continue;
            lidosWhatsapp++;
            
            const cols = line.split('\t'); // Tab-separated as we concat text from TSV earlier
            const colsCsv = line.split(',');
            const finalCols = cols.length > colsCsv.length ? cols : colsCsv;
            
            if (finalCols.length < 5) continue;
            
            const wpp = sanitizeNumber(finalCols[3]);
            if (!wpp) continue;
            
            if (globais.has(wpp)) descartadosWhatsapp++;

            globais.set(wpp, {
                createdAt: parseDate(finalCols[0]),
                nome: finalCols[1],
                sobrenome: finalCols[2],
                whatsapp: wpp,
                email: finalCols[4] || '',
                assuntoWhatsApp: finalCols[5] || '',
                classificacao: finalCols[6] || '',
                tags: ['ZAP'],
                canais: ['WhatsApp'],
                historico: [],
                valorTotalGasto: 0,
                status: 'Ativo',
                sourceFile: 'whatsapp'
            });
            if (finalCols[4]) emailLookup.set(finalCols[4], wpp);
        }
    }

    // 2. Vouchers
    if (fs.existsSync('vouchers.csv')) {
        const lines = fs.readFileSync('vouchers.csv', 'utf8').split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (!line.trim() || line.startsWith('CADASTRO')) continue;
            lidosVouchers++;
            
            const cols = line.split('\t');
            const colsCsv = line.split(',');
            const finalCols = cols.length > colsCsv.length ? cols : colsCsv;

            if (finalCols.length < 6) continue;
            
            let wpp = sanitizeNumber(finalCols[3]);
            let cpfInput = sanitizeNumber(finalCols[5]);
            let targetWpp = wpp;

            if (!targetWpp && cpfInput && cpfLookup.has(cpfInput)) targetWpp = cpfLookup.get(cpfInput)!;
            if (!targetWpp && finalCols[4] && emailLookup.has(finalCols[4])) targetWpp = emailLookup.get(finalCols[4])!;
            if (!targetWpp) targetWpp = wpp || cpfInput || `sem_wpp_v_${i}`;

            let doc = globais.get(targetWpp);
            if (doc && doc.sourceFile && doc.sourceFile.includes('vouchers')) {
                descartadosVouchers++;
            }

            if (!doc) {
                doc = {
                    createdAt: parseDate(finalCols[0]),
                    nome: finalCols[1],
                    sobrenome: finalCols[2],
                    whatsapp: wpp,
                    email: finalCols[4] || '',
                    documento: cpfInput || '',
                    tags: [], canais: [], historico: [], valorTotalGasto: 0, status: 'Ativo',
                    sourceFile: 'vouchers'
                };
            } else {
                 if (!doc.documento) doc.documento = cpfInput;
                 if (!doc.sourceFile.includes('vouchers')) doc.sourceFile += ',vouchers';
            }
            
            if (!doc.tags.includes('NEW')) doc.tags.push('NEW');
            if (!doc.canais.includes('Voucher')) doc.canais.push('Voucher');
            
            doc.codigoVoucher = finalCols[6] || `RG30-${wpp.slice(-6)}`;
            doc.validadeVoucher = finalCols[7] || '';
            doc.voucherStatus = 'Ativo';
            
            globais.set(targetWpp, doc);
            if (cpfInput) cpfLookup.set(cpfInput, targetWpp);
            if (finalCols[4]) emailLookup.set(finalCols[4], targetWpp);
        }
    }

    // 3. Ingressos
    if (fs.existsSync('ingressos.csv')) {
        const lines = fs.readFileSync('ingressos.csv', 'utf8').split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
             const line = lines[i];
             if (!line.trim() || line.startsWith('CADASTRO')) continue;
             lidosIngressos++;

             const cols = line.split('\t');
             const colsCsv = line.split(',');
             const finalCols = cols.length > colsCsv.length ? cols : colsCsv;
             
             if (finalCols.length < 7) continue;

             const wpp = sanitizeNumber(finalCols[3]);
             const emailInput = finalCols[4];
             
             let targetWpp = wpp;
             if (!targetWpp && emailInput && emailLookup.has(emailInput)) targetWpp = emailLookup.get(emailInput)!;
             if (!targetWpp && emailInput) targetWpp = emailInput; 
             if (!targetWpp) targetWpp = `sem_wpp_ing_${i}`;

             let doc = globais.get(targetWpp);
             if (!doc) {
                 doc = {
                    createdAt: parseDate(finalCols[0]),
                    nome: finalCols[1], sobrenome: finalCols[2], whatsapp: wpp, email: emailInput || '',
                    tags: [], canais: [], historico: [], valorTotalGasto: 0, status: 'Ativo',
                    sourceFile: 'ingressos'
                };
             } else {
                 if (!doc.sourceFile.includes('ingressos')) doc.sourceFile += ',ingressos';
             }
             
             const evtNome = finalCols[5] || '';
             const evtValStr = finalCols[6] ? finalCols[6].replace(/[^0-9,-]+/g,"").replace(',','.') : '0';
             let evtVal = parseFloat(evtValStr);
             if (isNaN(evtVal)) evtVal = 0;
             const dataEvento = finalCols[7] ? finalCols[7] : '';
             
             doc.historico.push({
                 date: new Date().toISOString(),
                 description: `Participou do evento: ${evtNome}${dataEvento ? " em " + dataEvento : ""}`,
                 valor: evtVal,
                 canal: "Ingressos"
             });
             doc.valorTotalGasto = (doc.valorTotalGasto || 0) + evtVal;
             if (!doc.canais.includes('Ingressos')) doc.canais.push('Ingressos');
             const eventTag = evtNome.split(' ')[0]; 
             if (eventTag && !doc.tags.includes(eventTag)) doc.tags.push(eventTag);

             if (finalCols[8]) {
                 doc.classificacao = finalCols[8].trim();
                 if (!doc.tags.includes(doc.classificacao)) doc.tags.push(doc.classificacao);
             }

             globais.set(targetWpp, doc);
             if (emailInput) emailLookup.set(emailInput, targetWpp);
        }
    }

    // 4. PDV
    if (fs.existsSync('pdv.csv')) {
        const lines = fs.readFileSync('pdv.csv', 'utf8').split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (!line.trim() || line.startsWith('1920,NOME')) continue;
            lidosPdv++;

            const cols = line.split(',');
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

            let skip = false;
            let targetWpp = rawWpp;
            if (!targetWpp && rawEmail && emailLookup.has(rawEmail)) targetWpp = emailLookup.get(rawEmail)!;
            
            const existing = targetWpp ? globais.get(targetWpp) : null;
            if (existing && existing.sourceFile) {
                // Já esta cadastrado em wpp, voucher ou ingressos?
                skip = true;
            }

            let forcedTags: string[] = [];
            let forcedCanais: string[] = ['PDV'];
            let obsLower = obs.toLowerCase();
            
            if (obsLower.includes('balcão cadastro') || obsLower.includes('balcao cadastro')) forcedTags.push('PDV');
            else if (obsLower.includes('bkp sistema')) forcedTags.push('BKP');
            else if (obsLower.includes('whatsapp')) {
                if (existing && existing.canais.includes('WhatsApp')) skip = true;
                forcedTags.push('ZAP');
            } else if (obsLower.includes('site voucher') || obsLower.includes('voucher')) {
                if (existing && existing.canais.includes('Voucher')) skip = true;
                forcedTags.push('Voucher');
            } else if (obsLower.includes('site ingresso') || obsLower.includes('ingresso')) {
                if (existing && existing.canais.includes('Ingressos')) skip = true;
                forcedTags.push('Ingresso');
            } else if (obsLower.includes('site cadastro') || obsLower.includes('cadastro')) {
                forcedTags.push('MEMBRO');
            }
            if (obsLower.includes('membro')) forcedTags.push('MEMBRO');

            if (skip) {
                descartadosPdv++;
            } else {
                if (targetWpp) {
                    let doc = globais.get(targetWpp);
                    if (!doc) {
                        doc = {
                            createdAt: parseDate(rawDataCad),
                            nome: nome, sobrenome: sobrenome, whatsapp: rawWpp, email: rawEmail || '',
                            tags: forcedTags, canais: forcedCanais,
                            historico: [{ date: new Date().toISOString(), description: "Cadastrado via PDV", canal: "PDV" }],
                            valorTotalGasto: 0, status: 'Ativo', sourceFile: 'pdv'
                        };
                        globais.set(targetWpp, doc);
                    } else {
                        doc.tags = Array.from(new Set([...doc.tags, ...forcedTags]));
                        if (!doc.canais.includes('PDV')) doc.canais.push('PDV');
                    }
                } else {
                    descartadosPdv++;
                }
            }
        }
    }

    // Calcular estatísticas:
    let qtdZap = 0, qtdNew = 0, qtdVoucher = 0, qtdIngresso = 0, qtdPdv = 0, qtdBkp = 0, qtdMembro = 0;
    let nHistoIngresso = 0, nVoucherAtivo = 0, nSoPdv = 0;

    const contatosMesclados = Array.from(globais.values());
    for (const c of contatosMesclados) {
        if (c.tags.includes('ZAP')) qtdZap++;
        if (c.tags.includes('NEW')) qtdNew++;
        if (c.tags.includes('Voucher') || c.canais.includes('Voucher')) qtdVoucher++;
        if (c.tags.includes('Ingresso') || c.canais.includes('Ingressos')) qtdIngresso++;
        if (c.tags.includes('PDV')) qtdPdv++;
        if (c.tags.includes('BKP')) qtdBkp++;
        if (c.tags.includes('MEMBRO')) qtdMembro++;

        if (c.voucherStatus === 'Ativo') nVoucherAtivo++;
        if (c.historico && c.historico.some((h:any) => h.canal === 'Ingressos')) nHistoIngresso++;
        if (c.sourceFile === 'pdv') nSoPdv++;
    }

    console.log("=== RELATÓRIO PRÉVIO ===");
    console.log(`Lidos WhatsApp: ${lidosWhatsapp}`);
    console.log(`Lidos Vouchers: ${lidosVouchers}`);
    console.log(`Lidos Ingressos: ${lidosIngressos}`);
    console.log(`Lidos PDV: ${lidosPdv}`);
    console.log("------------------------");
    console.log(`Registros unificados em memória: ${globais.size}`);
    console.log(`Descartados WhatsApp: ${descartadosWhatsapp}`);
    console.log(`Descartados Vouchers: ${descartadosVouchers}`);
    console.log(`Descartados PDV: ${descartadosPdv}`);
    console.log("------------------------");
    console.log(`Qtd. de contatos para gravação/atualização (total): ${globais.size}`);
    console.log(`Tags - ZAP: ${qtdZap}, NEW: ${qtdNew}, Voucher: ${qtdVoucher}, Ingresso: ${qtdIngresso}, PDV: ${qtdPdv}, BKP: ${qtdBkp}, Membros: ${qtdMembro}`);
    console.log(`Nº de Voucher Ativo: ${nVoucherAtivo}`);
    console.log(`Nº c/ Historico de Ingressos: ${nHistoIngresso}`);
    console.log(`Registros unicamente vindos do PDV: ${nSoPdv}`);
    console.log("------------------------");

    // Simulando leitura do banco pra saber inserções x atualizações
    const existingSnap = await getDocs(collection(db, 'crm_contatos'));
    const existingDocs = existingSnap.docs.map(d => ({id: d.id, ...d.data()}));

    let salvos = 0;
    let atualizados = 0;

    for (let c of contatosMesclados) {
        let match: any = null;
        if (c.whatsapp) match = existingDocs.find((d:any) => d.whatsapp === c.whatsapp);
        if (!match && c.documento) match = existingDocs.find((d:any) => d.documento === c.documento);
        if (!match && c.email) match = existingDocs.find((d:any) => d.email === c.email);
        
        if (match) atualizados++;
        else salvos++;
    }

    console.log(`Destes ${globais.size} registros:`);
    console.log(`Serão INSERIDOS: ${salvos}`);
    console.log(`Serão ATUALIZADOS: ${atualizados}`);
    
    // Gerar plano
    const loteSize = 250;
    const lotes = Math.ceil(globais.size / loteSize);
    console.log("\n=== PLANO DE EXECUÇÃO ===");
    console.log(`Lotes: ${lotes}`);
    console.log(`Registros por lote: ${loteSize}`);
    console.log(`Tempo estimado (em chunks assíncronos): ${lotes * 5} segundos`);
    console.log(`Estratégia: Usar writeBatch do Firestore a cada 250 registros, registrando log a cada lote finalizado. Em caso de timeout/falha, podemos reiniciar usando um index como ponto de partida (armazenado num state/log local).`);

    process.exit(0);
}
dryRun().catch(console.error);
