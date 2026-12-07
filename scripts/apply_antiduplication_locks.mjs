import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();

// ==========================================
// 1. PATCH server.ts
// ==========================================
const serverPath = path.join(rootDir, 'server.ts');
let serverCode = fs.readFileSync(serverPath, 'utf8');

const oldServerFuncRegex = /async function reserveLockerForApprovedTicket\([\s\S]*?console\.error\("\[LOCKER RESERVATION\] Erro ao reservar armário:", err\);\r?\n\s*\}\r?\n\}/;

const newServerFunc = `const activeLockerReservations = new Set<string>();

async function reserveLockerForApprovedTicket(
  db: any,
  customerDetails: { firstName: string; lastName: string; email: string; phone: string; document: string },
  voucherCode: string,
  eventDate?: string
) {
  if (!voucherCode) return;
  const cleanCode = voucherCode.trim();
  if (activeLockerReservations.has(cleanCode)) {
    console.log(\`[LOCKER RESERVATION] Mutex ativo: já existe alocação concorrente em andamento para \${cleanCode}. Evitando duplicação.\`);
    return;
  }
  activeLockerReservations.add(cleanCode);

  try {
    const fullName = \`\${customerDetails.firstName} \${customerDetails.lastName}\`.toUpperCase();
    console.log(\`[LOCKER RESERVATION] Buscando armário livre para reservar para: \${fullName}, voucher: \${cleanCode}...\`);
    
    // 0. Verificar se a compra já possui armário alocado
    const compSnap = await db.collection("compras").where("codigoIngresso", "==", cleanCode).limit(1).get();
    let finalEventDate = eventDate;
    if (!compSnap.empty) {
      const cData = compSnap.docs[0].data();
      if (!finalEventDate) finalEventDate = cData.eventDate || null;
      if (cData.armarioAlocado) {
        console.log(\`[LOCKER RESERVATION] Compra \${cleanCode} já tem armário alocado (#\${cData.armarioAlocado}).\`);
        return;
      }
    }

    if (finalEventDate) {
      const spTime = new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
      const [day, month, year] = spTime.split('/');
      const todayISO = \`\${year}-\${month}-\${day}\`;
      const todayBR = spTime;

      const isToday = finalEventDate === todayISO || finalEventDate === todayBR || finalEventDate.split('-').reverse().join('/') === todayBR;

      if (!isToday) {
        console.log(\`[LOCKER RESERVATION] O evento deste ingresso (\${finalEventDate}) não é hoje (Hoje é \${todayISO} / \${todayBR}). O armário físico em pdv_armarios NÃO será reservado hoje. Regra Geral Aplicada!\`);
        return;
      }
    }

    const cleanCpf = (customerDetails.document || '').replace(/\\D/g, '');
    const cleanEmail = (customerDetails.email || '').toLowerCase().trim();

    // 1. Verificar se já existe armário para este voucher e limpar qualquer duplicado
    const existingRes = await db.collection("pdv_armarios").where("codigoSite", "==", cleanCode).get();
    if (!existingRes.empty) {
      const lockerDoc = existingRes.docs[0];
      const lockerNum = lockerDoc.data().numero || lockerDoc.id;
      console.log(\`[LOCKER RESERVATION] Armário #\${lockerNum} já reservado anteriormente para este voucher: \${cleanCode}\`);

      // Se houver mais de um por erro anterior, libera os extras imediatamente
      if (existingRes.docs.length > 1) {
        for (let i = 1; i < existingRes.docs.length; i++) {
          const extraDoc = existingRes.docs[i];
          console.log(\`[LOCKER RESERVATION] Liberando armário extra duplicado #\${extraDoc.id}\`);
          await extraDoc.ref.update({
            status: "livre",
            clienteNome: "",
            clienteEmail: "",
            clienteWhatsapp: "",
            clienteCpf: "",
            codigoSite: "",
            eventDate: null,
            reservadoEm: null,
            isAntecipado: false
          });
        }
      }

      await syncLockerToOrderAndCompra(db, cleanCode, lockerNum);
      return;
    }

    // 2. Verificar se já existe armário para este CPF (se informado)
    if (cleanCpf && cleanCpf.length === 11) {
      const existingCpf = await db.collection("pdv_armarios").where("clienteCpf", "==", customerDetails.document).get();
      if (!existingCpf.empty) {
        const lockerDoc = existingCpf.docs[0];
        const lockerNum = lockerDoc.data().numero || lockerDoc.id;
        console.log(\`[LOCKER RESERVATION] Armário #\${lockerNum} já reservado anteriormente para este CPF: \${customerDetails.document}\`);
        await syncLockerToOrderAndCompra(db, cleanCode, lockerNum);
        return;
      }
    }

    // 3. Verificar se já existe armário para este email
    if (cleanEmail) {
      const existingEmail = await db.collection("pdv_armarios").where("clienteEmail", "==", customerDetails.email).get();
      if (!existingEmail.empty) {
        const lockerDoc = existingEmail.docs[0];
        const lockerNum = lockerDoc.data().numero || lockerDoc.id;
        console.log(\`[LOCKER RESERVATION] Armário #\${lockerNum} já reservado anteriormente para este e-mail: \${customerDetails.email}\`);
        await syncLockerToOrderAndCompra(db, cleanCode, lockerNum);
        return;
      }
    }

    let lockerQuery = await db.collection("pdv_armarios").where("status", "==", "livre").get();
    let candidates = lockerQuery.docs.filter((d: any) => {
      const data = d.data();
      const num = parseInt(data.numero || d.id);
      return num >= 30 && num <= 70 && (!data.categoria || data.categoria === "Armário");
    });

    if (candidates.length > 0) {
      const lockerDoc = candidates[0];
      const lockerNum = lockerDoc.data().numero || lockerDoc.id;
      await lockerDoc.ref.update({
        status: "reservado",
        clienteNome: fullName,
        clienteEmail: customerDetails.email,
        clienteWhatsapp: customerDetails.phone,
        clienteCpf: customerDetails.document,
        codigoSite: cleanCode,
        eventDate: finalEventDate || null,
        reservadoEm: new Date().toISOString(),
        isAntecipado: true
      });
      await syncLockerToOrderAndCompra(db, cleanCode, lockerNum);
      console.log(\`[LOCKER RESERVATION] Armário #\${lockerNum} (30-70) reservado com sucesso para \${fullName}\`);
    } else {
      console.log("[LOCKER RESERVATION] Nenhum armário livre na faixa 30-70 foi localizado para reservar.");
    }
  } catch (err: any) {
    console.error("[LOCKER RESERVATION] Erro ao reservar armário:", err);
  } finally {
    setTimeout(() => {
      activeLockerReservations.delete(cleanCode);
    }, 5000);
  }
}`;

serverCode = serverCode.replace(oldServerFuncRegex, newServerFunc);
fs.writeFileSync(serverPath, serverCode, 'utf8');
console.log('server.ts atualizado com sucesso!');

// ==========================================
// 2. PATCH src/pages/pdv/tabs/PDVEntrada.tsx
// ==========================================
const entradaPath = path.join(rootDir, 'src', 'pages', 'pdv', 'tabs', 'PDVEntrada.tsx');
let entradaCode = fs.readFileSync(entradaPath, 'utf8');

const deduplicationBlock = `    // 1.5 DEDUPLICAR AUTOMATICAMENTE RESERVAS DUPLICADAS (ANTI-DUPLICAÇÃO ESTRITA)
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
        console.warn(\`[ANTI-DUPLICAÇÃO] Detectado voucher duplicado \${code} em \${lockerList.length} armários!\`);
        // Manter o primeiro e liberar os outros
        const keepLocker = lockerList[0];
        for (let i = 1; i < lockerList.length; i++) {
          const dupLocker = lockerList[i];
          console.warn(\`[ANTI-DUPLICAÇÃO] Liberando armário duplicado #\${dupLocker.numero} (mantendo #\${keepLocker.numero})\`);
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

    // 2. AUTO-ALLOCATE LOCKERS FOR TODAY'S COMPRAS (APPROVED OR PENDING)`;

entradaCode = entradaCode.replace(
  /\/\/ 2\. AUTO-ALLOCATE LOCKERS FOR TODAY'S COMPRAS \(APPROVED OR PENDING\)/,
  deduplicationBlock
);

fs.writeFileSync(entradaPath, entradaCode, 'utf8');
console.log('src/pages/pdv/tabs/PDVEntrada.tsx atualizado com sucesso!');
