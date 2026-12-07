import React, { useState, useEffect } from 'react';
import { doc, onSnapshot, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { Receipt, CheckCircle, Ticket, MonitorPlay, Users, Lockers, Bank, Money, CurrencyDollar, CreditCard } from '@phosphor-icons/react';
import { BRAND_LOGOS } from '../../../data/assets';

export function PDVEspelhamento({ activeComandaId, caixaAberto, checkoutState, eventoCaixa, funcionarioCaixa, theme = "light" }: { activeComandaId: string | null, caixaAberto: boolean, checkoutState?: any, eventoCaixa?: any, funcionarioCaixa?: string | null, theme?: string }) {
  const isLight = theme === "light";
  const [comanda, setComanda] = useState<any>(null);
  const [comandasAbertas, setComandasAbertas] = useState<any[]>([]);
  const [armarios, setArmarios] = useState<any[]>([]);

  const [currentTime, setCurrentTime] = useState(new Date());

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Armarios & Pulsing Logic
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'pdv_armarios'), async (snap) => {
      let loadedArmarios: any[] = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      loadedArmarios.sort((a, b) => Number(a.id) - Number(b.id));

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
      try {
        const eventsSnap = await getDocs(collection(db, 'events'));
        eventsSnap.docs.forEach(doc => {
          const evData = doc.data();
          if (evData.title && evData.date) {
            eventDateMap[evData.title.toUpperCase().trim()] = evData.date;
          }
        });
      } catch (errEv) {
        console.error("Erro ao carregar eventos no espelhamento:", errEv);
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
        const fallbackDate = c.dataCompra || c.createdAt;
        if (fallbackDate) {
          return fallbackDate.substring(0, 10);
        }
        return null;
      };

      const isDateWithin7Days = (evDateStr: string | null) => {
        if (!evDateStr) return false;
        let evD;
        if (evDateStr.includes('/')) {
          const [d, m, y] = evDateStr.split('/');
          evD = new Date(Number(y), Number(m)-1, Number(d));
        } else {
          const [y, m, d] = evDateStr.split('-');
          evD = new Date(Number(y), Number(m)-1, Number(d));
        }
        const actD = new Date(activeDate + 'T00:00:00'); 
        const diffTime = actD.getTime() - evD.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        return diffDays >= 0 && diffDays <= 7;
      };

      // 2. FETCH DETAILED VOUCHERS FOR ALL CURRENTLY RESERVED LOCKERS TO VERIFY DATES
      const reservedVouchers = loadedArmarios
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
              if (d.voucherCode) {
                voucherDocMap[d.voucherCode] = d;
              }
            });
          }
        } catch (err) {
          console.error("Error fetching voucher documents for normalization:", err);
        }
      }

      // 3. MAP AND FILTER RESERVATIONS THAT DO NOT BELONG TO TODAY
      const normalized = loadedArmarios.map((arm: any) => {
        if (arm.status === 'reservado') {
          if (arm.codigoSite) {
            const docData = voucherDocMap[arm.codigoSite];
            if (docData) {
              const evDate = getEventDateOfDoc(docData);
              if (evDate) {
                const isValid = isDateWithin7Days(evDate);

                if (!isValid) {
                  console.log(`[NORMALIZATION-ESPELHAMENTO] Freeing future locker #${arm.id} for ${arm.clienteNome} (Event Date: ${evDate}, Today: ${activeDate})`);
                  return {
                    ...arm,
                    status: 'livre',
                    clienteNome: '',
                    clienteEmail: '',
                    clienteWhatsapp: '',
                    clienteCpf: '',
                    codigoSite: '',
                    eventDate: null,
                    reservadoEm: null
                  };
                }
              }
            }
          }
        }
        return arm;
      });

      setArmarios(normalized);
    });
    return () => unsub();
  }, [eventoCaixa]);

  const [fakeReservados, setFakeReservados] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (armarios.length === 0) return;
    const freeArmarios = armarios.filter(a => a.status === 'livre');
    const ocupadosCount = armarios.length - freeArmarios.length;
    
    let numFake = Math.ceil(ocupadosCount * 0.3);
    if (numFake < 4 && freeArmarios.length >= 4) numFake = 4;
    if (numFake > freeArmarios.length) numFake = freeArmarios.length;

    const fixedSelection = [...freeArmarios].sort((a,b) => {
        const hashA = a.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const hashB = b.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        return hashA - hashB;
    });

    const selected = fixedSelection.slice(0, numFake);
    const newReservados: Record<string, boolean> = {};
    selected.forEach(a => {
        newReservados[a.id] = true;
    });
    setFakeReservados(newReservados);
  }, [armarios]);

  useEffect(() => {
    if (!activeComandaId) {
      setComanda(null);
      const fetchComandas = async () => {
         const q = query(collection(db, 'comandas'), where('status', 'in', ['aberta', 'reservado']));
         const snap = await getDocs(q);
         const list = snap.docs.map(d => ({id: d.id, ...d.data()}));
         setComandasAbertas(list);
      };
      fetchComandas();
      return;
    }

    const unsub = onSnapshot(doc(db, 'comandas', activeComandaId), (docSnap) => {
      if (docSnap.exists()) {
        setComanda({ id: docSnap.id, ...docSnap.data() });
      } else {
        setComanda(null);
      }
    });

    return () => unsub();
  }, [activeComandaId]);

  if (!caixaAberto) {
    return (
      <div className="flex flex-col items-center justify-center p-10 mt-10 border border-white/10 rounded-xl bg-black">
        <Receipt size={64} className="text-gray-600 mb-4 opacity-50" />
        <h3 className="font-oswald text-2xl uppercase tracking-widest text-gray-500">Caixa Fechado</h3>
      </div>
    );
  }

  const isEspelho = window.location.pathname === '/pdv/espelho';
  const dataHoraEvento = eventoCaixa?.dataHoraInicio || eventoCaixa?.dataHoraString || '00/00/0000 00:00';
  const subTotalItens = comanda?.itens?.reduce((acc: number, cur: any, idx: number) => {
     const isChecked = checkoutState?.checkedItems ? checkoutState.checkedItems[idx] : true;
     return isChecked ? acc + (cur.preco * cur.qtd) : acc;
  }, 0) || 0;
  // Let valEntrada be full if checked? We might not have a checkbox for valEntrada in checkedItems. The cashier checks valEntrada separately, or it's implicitly checked. Wait, PDVFechamento does not have a checkbox for ingress, it just sums it?
  const valEntrada = comanda?.ingresso?.tipo === 'site' ? 0 : Number(comanda?.ingresso?.valor || 0);
  const descontos = checkoutState?.desconto !== undefined ? Number(checkoutState.desconto || 0) : Number(comanda?.desconto || 0);
  const totalGeral = subTotalItens + valEntrada - descontos;
  const isPaga = comanda?.status === 'paga' || checkoutState?.pago === true;
  const paymentMethod = checkoutState?.metodoPagamento || comanda?.formaPagamento || comanda?.tipoPagamento;

  const tempoPermanencia = () => {
    if (!comanda?.horaEntrada) return '00:00:00';
    try {
      const start = new Date(comanda.horaEntrada).getTime();
      const now = currentTime.getTime();
      const diff = now - start;
      if (diff < 0) return '00:00:00';
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } catch {
      return '00:00:00';
    }
  };

  useEffect(() => {
    if (isPaga && activeComandaId) {
      const timer = setTimeout(() => {
        localStorage.removeItem('activeEspelhoId');
        window.dispatchEvent(new StorageEvent('storage', { key: 'activeEspelhoId', newValue: null }));
        // Also clear checkout state to immediately reset
        localStorage.removeItem('checkoutStateMirror');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [isPaga, activeComandaId]);

  return (
    <div className={`flex h-full w-full p-4 gap-6 custom-scrollbar overflow-hidden relative ${!isEspelho && isLight ? "bg-[#f0f2f5] text-slate-800" : "bg-[#050505] text-white"}`}>
      {!isEspelho && (
         <button
           onClick={() => window.open('/pdv/espelho', '_blank')}
           className="absolute top-4 right-4 z-50 flex items-center gap-2 bg-[#d10a0a] hover:bg-[#b00808] text-white px-4 py-2 rounded transition-colors border-2 border-[#d10a0a]/50 font-oswald uppercase tracking-widest text-sm font-bold shadow-md cursor-pointer"
         >
           <MonitorPlay size={20} />
           Abrir Visor Externo
         </button>
      )}

      {(!activeComandaId || !comanda) ? (
        <div className={`flex w-full h-full items-center justify-center rounded-xl border ${!isEspelho && isLight ? "bg-white border-2 border-[#d10a0a]/40 shadow-sm" : "bg-black border-white/10"}`}>
           <img
             src={!isEspelho && isLight ? BRAND_LOGOS.horizontalDark : BRAND_LOGOS.squareWhite}
             alt="Upgrade Club"
             className={`w-[300px] object-contain ${!isEspelho && isLight ? "opacity-25" : "opacity-20"}`}
           />
        </div>
      ) : checkoutState?.checkoutStep && !isPaga ? (
        <div className={`w-full flex h-full max-w-6xl mx-auto gap-1 rounded-2xl overflow-hidden shadow-2xl border ${!isEspelho && isLight ? "bg-white border-2 border-[#d10a0a]/40 shadow-sm" : "border-white/10"}`}>

           {/* LEFT SIDE: SUMMARY */}
           <div className={`w-[45%] flex flex-col relative h-full shrink-0 border-r ${!isEspelho && isLight ? "bg-white text-slate-900 border-slate-200" : "bg-black text-white border-[#d10a0a]/50"}`}>

              <div className="bg-gradient-to-r from-[#d10a0a] to-[#ff2a00] p-6 text-center shadow-lg relative shrink-0 text-left flex flex-col items-start gap-1">
                 <h1 className="font-alfa text-3xl text-white uppercase tracking-wider mb-2 leading-none w-full text-center">FECHAMENTO</h1>
              </div>
              <div className="p-6 flex flex-col h-full">
                 <div className="grid grid-cols-3 gap-4 mb-6 border-b border-white/10 pb-6 text-sm shrink-0">
                    <div>
                       <p className="text-gray-500 uppercase tracking-widest font-oswald text-[10px] mb-1">CLIENTE</p>
                       <p className={`font-barlow font-bold uppercase truncate ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>{comanda.clienteNome || 'CLIENTE'}</p>
                    </div>
                    <div>
                       <p className="text-gray-500 uppercase tracking-widest font-oswald text-[10px] mb-1">ARMÁRIO</p>
                       <p className="text-[#d10a0a] font-oswald text-lg">{comanda.armarioNumero || comanda.id.substring(0, 4)}</p>
                    </div>
                    <div>
                       <p className="text-gray-500 uppercase tracking-widest font-oswald text-[10px] mb-1">PERMANÊNCIA</p>
                       <p className={`font-barlow font-bold ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>{tempoPermanencia()}</p>
                    </div>
                 </div>

                 <p className="text-gray-500 uppercase tracking-widest font-oswald text-[10px] mb-2 pl-2 shrink-0">ITENS CONSUMIDOS</p>
                 <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2 mb-6">
                    {valEntrada > 0 && (
                       <div className={`flex justify-between items-center p-3 rounded text-sm border ${!isEspelho && isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-white/5 border-white/5 text-white"}`}>

                          <div className="flex items-center gap-3">
                             <div className="w-4 h-4 rounded-sm border bg-[#d10a0a] border-[#d10a0a] text-white flex items-center justify-center"><CheckCircle weight="bold" size={10} /></div>
                             <span className={`font-bold ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>1 <span className="text-[#d10a0a] font-normal ml-2 uppercase">INGRESSO {comanda?.ingresso?.tipo || 'BALCÃO'}</span></span>
                          </div>
                          <div className="text-right flex gap-6 w-32 justify-end font-oswald">
                             <span className="text-gray-400">{valEntrada.toFixed(2).replace('.', ',')}</span>
                             <span className={`w-14 ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>{valEntrada.toFixed(2).replace('.', ',')}</span>
                          </div>
                       </div>
                    )}
                    {comanda.itens?.map((item: any, idx: number) => {
                       const isChecked = checkoutState?.checkedItems ? checkoutState.checkedItems[idx] : true;
                       if (!isChecked) return null;
                       return (
                         <div key={idx} className={`flex justify-between items-center p-3 rounded text-sm border ${!isEspelho && isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-white/5 border-white/5 text-white"}`}>

                            <div className="flex items-center gap-3">
                               <div className="w-4 h-4 rounded-sm border bg-[#d10a0a] border-[#d10a0a] text-white flex items-center justify-center"><CheckCircle weight="bold" size={10} /></div>
                               <span className={`font-bold ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>{item.qtd} <span className={`font-normal ml-2 ${!isEspelho && isLight ? "text-slate-600" : "text-gray-300"}`}>{item.nome}{item.embalagem || item.especificacao ? ` ${item.embalagem || item.especificacao}` : ''}</span></span>
                            </div>
                            <div className="text-right flex gap-6 w-32 justify-end font-oswald">
                               <span className="text-gray-400">{Number(item.preco || 0).toFixed(2).replace('.', ',')}</span>
                               <span className={`w-14 ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>{(item.preco * item.qtd).toFixed(2).replace('.', ',')}</span>
                            </div>
                         </div>
                       );
                    })}
                 </div>
              </div>
              <div className={`p-6 border-t shrink-0 z-10 w-full relative ${!isEspelho && isLight ? "bg-slate-50 border-slate-200 shadow-sm" : "bg-[#050505] border-white/10 shadow-[0_-15px_30px_rgba(0,0,0,0.5)]"}`}>

                 <div className="flex justify-between items-end">
                    <p className={`font-alfa text-3xl ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>Total:</p>
                    <p className="font-alfa text-4xl text-green-500">R$ {totalGeral.toFixed(2).replace('.', ',')}</p>
                 </div>
              </div>
           </div>
           {/* RIGHT SIDE: DYNAMIC DEPENDING ON CHECKOUT STEP */}
           <div className={`flex-1 p-10 flex flex-col justify-center gap-8 relative h-full shrink-0 ${!isEspelho && isLight ? "bg-slate-50 text-slate-900" : "bg-[#0A0A0A] text-white"}`}>

             {checkoutState?.checkoutStep === 'initial' && (
                <div className="flex flex-col items-center justify-center text-center animate-fade-in">
                   <MonitorPlay size={64} className="text-[#d10a0a]/30 mb-6" />
                   <h3 className="font-oswald md:font-alfa font-bold text-4xl text-white uppercase tracking-wider mb-2">
                     A Pagar: R$ {totalGeral.toFixed(2).replace(".", ",")}
                   </h3>
                   <p className="font-barlow text-gray-400 mb-8 max-w-sm">
                     Verifique os itens ao lado. Aguardando finalização no caixa...
                   </p>
                </div>
             )}

             {checkoutState?.checkoutStep === 'payment_method' && (
                <div className="flex flex-col items-center justify-center w-full animate-fade-in">
                   <h3 className="font-oswald text-2xl uppercase tracking-widest text-white mb-8 text-center px-4">
                      SELECIONE A FORMA DE PAGAMENTO
                   </h3>
                   <div className="grid grid-cols-2 gap-4 w-full max-w-md mx-auto">
                     {['Dinheiro', 'Pix', 'Débito', 'Crédito'].map((pg) => {
                        let IconComponent = Bank;
                        let activeColor = "border-[#d10a0a] text-white bg-[#d10a0a]/20";
                        const pgLow = pg.toLowerCase();
                        if (pgLow.includes("dinheiro")) { IconComponent = Money; activeColor="border-green-500 text-green-500 bg-green-500/10"; }
                        if (pgLow.includes("pix")) { IconComponent = CurrencyDollar; activeColor="border-[#00B4D8] text-[#00B4D8] bg-[#00B4D8]/10"; }
                        if (pgLow.includes("débito") || pgLow.includes("debito")) { IconComponent = CreditCard; activeColor="border-indigo-400 text-indigo-400 bg-indigo-400/10"; }
                        if (pgLow.includes("crédito") || pgLow.includes("credito")) { IconComponent = CreditCard; activeColor="border-purple-400 text-purple-400 bg-purple-400/10"; }
                        
                        const isSelected = paymentMethod === pg;
                        
                        return (
                          <div 
                             key={pg}
                             className={`border rounded-xl p-8 flex flex-col items-center justify-center gap-4 transition-all duration-300 ${isSelected ? activeColor + ' scale-[1.05] shadow-[0_0_20px_rgba(255,255,255,0.1)]' : (!isEspelho && isLight ? 'border-slate-200 text-slate-600 bg-white shadow-sm' : 'border-white/10 text-gray-500 bg-black')}`}
                          >
                             <IconComponent size={32} />
                             <span className="font-oswald font-bold uppercase tracking-widest text-xl">{pg}</span>
                          </div>
                        );
                     })}
                   </div>
                </div>
             )}

             {checkoutState?.checkoutStep === 'discount' && (
                <div className="flex flex-col items-center justify-center text-center animate-fade-in">
                   <Receipt size={64} className="text-[#d10a0a]/30 mb-6" />
                   <h3 className="font-oswald text-2xl uppercase tracking-widest text-white mb-2">
                     Aplicando Desconto...
                   </h3>
                   <p className="font-barlow text-gray-400 mb-8 max-w-sm">
                     Aguarde o caixa processar a operação.
                   </p>
                </div>
             )}

             {checkoutState?.checkoutStep === 'ready' && (
                <div className="flex flex-col items-center justify-center text-center animate-fade-in">
                   <CurrencyDollar size={64} className="text-green-500/50 mb-6 animate-pulse" />
                   <h3 className="font-oswald md:font-alfa font-bold text-4xl text-white uppercase tracking-wider mb-2">
                     Processando...
                   </h3>
                   <p className="font-barlow text-gray-400 mb-8 max-w-sm">
                     Quase lá! Finalizando o pagamento.
                   </p>
                </div>
             )}
           </div>
        </div>
      ) : (
        <div className="w-full flex justify-center h-full">
           <div className={`rounded-2xl w-full max-w-4xl h-full flex flex-col overflow-hidden shadow-2xl relative mx-auto border ${!isEspelho && isLight ? "bg-white border-slate-200" : "bg-black border-[#d10a0a]/30 shadow-[0_0_30px_rgba(209, 10, 10,0.1)]"}`}>

               <div className="bg-gradient-to-r from-[#d10a0a] to-[#ff2a00] p-6 text-center shadow-lg relative shrink-0">
                 <h1 className="font-alfa text-4xl text-white uppercase tracking-wider mb-2">Armário #{comanda.armarioNumero || comanda.id.substring(0, 4)}</h1>
                 <p className="font-barlow text-white/90 mt-1 mb-2 text-xl font-bold uppercase">{comanda.clienteNome || 'Cliente'}</p>
                 <div className="bg-black/30 inline-flex items-center gap-2 px-4 py-1.5 rounded-full font-oswald text-sm tracking-widest text-white border border-white/20">
                    <span>Tempo de Permanência:</span>
                    <span className="font-alfa">{tempoPermanencia()}</span>
                 </div>
               </div>

               <div className={`flex-1 p-6 md:p-10 font-barlow flex flex-col overflow-hidden ${!isEspelho && isLight ? "bg-slate-50 text-slate-800" : "bg-[#050505] text-white"}`}>

                 <div className="flex justify-between items-center border-b border-white/10 pb-6 mb-6 shrink-0">
                    <div>
                       <p className="text-gray-500 uppercase tracking-widest text-[10px] font-oswald mb-1">Status da Comanda</p>
                       <div className={`px-4 py-1 rounded inline-block text-sm font-bold uppercase tracking-widest ${isPaga ? 'bg-green-500/20 text-green-400' : comanda.status === 'aberta' ? 'bg-blue-500/20 text-blue-400' : 'bg-[#d10a0a]/20 text-[#d10a0a]'}`}>
                          {isPaga ? 'PAGA' : comanda.status}
                       </div>
                    </div>
                    <div className="text-right flex flex-col items-end">
                       <p className="text-gray-500 uppercase tracking-widest text-xs font-oswald mb-1 leading-tight">Total Consumido</p>
                       <p className={`font-alfa text-3xl ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>R$ {totalGeral.toFixed(2).replace('.', ',')}</p>
                    </div>
                 </div>

                 <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4 relative">
                    {valEntrada > 0 && (
                       <div className={`flex justify-between items-center p-4 rounded-xl border ${!isEspelho && isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/5 border-white/5"}`}>

                          <div className="flex items-center gap-4">
                             <div className="bg-[#d10a0a]/20 p-3 rounded-xl border border-[#d10a0a]/30"><Ticket className="text-[#d10a0a]" size={24}/></div>
                             <div>
                                <p className="text-gray-400 text-sm">Entrada / Ticket</p>
                                <p className={`font-bold text-lg ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>{comanda.ingresso?.nome || 'Entrada Padrão'}</p>
                             </div>
                          </div>
                          <p className={`font-oswald text-xl w-32 text-right ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>R$ {valEntrada.toFixed(2).replace('.', ',')}</p>
                       </div>
                    )}

                    {(!comanda.itens || comanda.itens.length === 0) && valEntrada === 0 && (
                       <div className="text-center py-10 text-gray-500">
                          Nenhum item adicionado ainda.
                       </div>
                    )}

                    {comanda.itens?.map((item: any, idx: number) => {
                       const isChecked = checkoutState?.checkedItems ? checkoutState.checkedItems[idx] : true;
                       if (checkoutState?.pago && !isChecked) return null; // Don't show unchecked items if paid
                       return (
                         <div key={idx} className={`flex justify-between items-center p-4 rounded-xl transition-all border ${!isEspelho && isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/5 border-white/5"} ${!isChecked ? 'opacity-40 grayscale' : ''}`}>
                            <div className="flex items-center gap-4">
                               {checkoutState?.checkedItems && (
                                  <div className={`w-5 h-5 rounded-sm border flex items-center justify-center ${isChecked ? 'bg-[#d10a0a] border-[#d10a0a] text-white' : 'border-white/20'}`}>
                                    {isChecked && <CheckCircle weight="bold" size={14} />}
                                  </div>
                               )}
                               <div>
                                  <p className={`font-bold text-lg ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>{item.qtd}x <span className={`font-normal ml-2 ${!isEspelho && isLight ? "text-slate-600" : "text-gray-300"}`}>{item.nome}{item.embalagem || item.especificacao ? ` ${item.embalagem || item.especificacao}` : ''}</span></p>
                                  <p className="text-gray-500 text-sm pt-1">R$ {Number(item.preco || 0).toFixed(2).replace('.', ',')} / un</p>
                               </div>
                            </div>
                            <p className={`font-oswald text-xl w-32 text-right ${!isEspelho && isLight ? "text-slate-900" : "text-white"}`}>R$ {(item.preco * item.qtd).toFixed(2).replace('.', ',')}</p>
                         </div>
                       );
                    })}
                 </div>

                 <div className="mt-6 border-t border-white/10 pt-6 space-y-3 shrink-0">
                    <div className="flex justify-between items-center text-gray-400 text-lg">
                       <p>Subtotal Produtos</p>
                       <p>R$ {subTotalItens.toFixed(2).replace('.', ',')}</p>
                    </div>
                    {descontos > 0 && (
                      <div className="flex justify-between items-center text-green-400 text-lg font-bold">
                         <p>Descontos</p>
                         <p>- R$ {descontos.toFixed(2).replace('.', ',')}</p>
                      </div>
                    )}
                 </div>
                 
                 {isPaga && (
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 p-6 shadow-[-10px_0_50px_rgba(0,0,0,0.8)] rounded-2xl">
                       <div className="bg-green-500/20 border border-green-500/50 p-8 rounded-full shadow-[0_0_50px_rgba(34,197,94,0.3)] mb-6">
                          <CheckCircle size={80} className="text-green-500" />
                       </div>
                       <h2 className="font-alfa text-5xl text-white uppercase tracking-widest mb-4">Pagamento Finalizado</h2>
                       <p className="font-oswald text-3xl text-green-400 tracking-widest mb-2">Recebido: R$ {totalGeral.toFixed(2).replace('.', ',')}</p>
                       <p className="font-oswald text-lg text-gray-400 tracking-widest">Obrigado pela preferência!</p>
                       
                       {paymentMethod && (
                          <div className="mt-8 flex flex-col items-center">
                             <span className="text-xs font-oswald uppercase tracking-widest text-gray-500 mb-2">Forma de Pagamento</span>
                             <p className="font-barlow text-white text-xl px-8 py-3 bg-white/10 rounded-full border border-white/20 uppercase font-bold tracking-widest">
                                {paymentMethod}
                             </p>
                          </div>
                       )}
                    </div>
                 )}
               </div>
            </div>
        </div>
      )}
    </div>
  );
}
