import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { PDVEspelhamento } from './tabs/PDVEspelhamento';
import { MonitorPlay } from '@phosphor-icons/react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';

function ClockTime() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <>{time.toLocaleTimeString('pt-BR')}</>;
}

export function PDVEspelhoPage() {
  const [activeComandaId, setActiveComandaId] = useState<string | null>(() => {
    return localStorage.getItem('activeEspelhoId') || null;
  });
  const [funcionarioCaixa, setFuncionarioCaixa] = useState<string | null>(() => {
    return localStorage.getItem('pdv_funcionarioCaixa') || null;
  });
  
  // To listen to the active checkout state and its temporary discount/payment selections
  const [checkoutState, setCheckoutState] = useState<any>(() => {
    const stored = localStorage.getItem('checkoutStateMirror');
    return stored ? JSON.parse(stored) : null;
  });

  const [eventoCaixa, setEventoCaixa] = useState<any>(null);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'system_settings', 'pdv'), (docSnap) => {
      if (docSnap.exists()) {
        const pdvData = docSnap.data();
        if (pdvData.eventoAtivo) {
          setEventoCaixa(pdvData.eventoAtivo);
        } else {
          setEventoCaixa(null);
        }
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'activeEspelhoId') {
        setActiveComandaId(e.newValue);
      }
      if (e.key === 'pdv_funcionarioCaixa') {
        setFuncionarioCaixa(e.newValue);
      }
      if (e.key === 'checkoutStateMirror') {
         if (e.newValue) {
            setCheckoutState(JSON.parse(e.newValue));
         } else {
            setCheckoutState(null);
         }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-[#050505] text-white painel-controle">
      <Helmet>
        <title>Espelho da Comanda | Orabolas Digital</title>
      </Helmet>
      
      {/* Header top bar so it looks like a system window */}
      <div className="w-full bg-black border-b border-white/10 px-6 py-4 flex justify-between items-center z-10">
        <div className="flex items-center gap-3 text-white">
          <MonitorPlay size={28} className="text-[#d10a0a]" />
          <h1 className="font-oswald uppercase tracking-widest text-lg font-bold">PAINEL</h1>
        </div>
        {eventoCaixa && (
           <div className="flex items-center gap-8 text-sm font-oswald uppercase tracking-widest text-gray-400">
              <div className="flex flex-col text-right">
                 <span className="text-[#d10a0a] font-bold">{eventoCaixa.nome}</span>
                 <span className="text-xs">{eventoCaixa.dataHoraInicio || eventoCaixa.dataHoraString}</span>
              </div>
              <div className="h-8 w-px border-l border-white/10"></div>
              <div className="flex items-center gap-2 text-white font-alfa text-xl">
                 <ClockTime />
              </div>
           </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <PDVEspelhamento 
           activeComandaId={activeComandaId} 
           caixaAberto={true} 
           checkoutState={checkoutState}
           eventoCaixa={eventoCaixa}
           funcionarioCaixa={funcionarioCaixa}
        />
      </div>
    </div>
  );
}
