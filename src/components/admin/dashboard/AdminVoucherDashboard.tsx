import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../../lib/firebase';
import { collection, query, getDocs, where } from 'firebase/firestore';

type Period = 'Hoje' | 'Ontem' | 'Esta semana' | 'Últimos 7 dias' | 'Este mês' | 'Últimos 30 dias' | 'Últimos 90 dias' | 'Últimos 12 meses' | 'Personalizado';

export function AdminVoucherDashboard() {
  const [period, setPeriod] = useState<Period>('Este mês');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  
  const [loading, setLoading] = useState(true);
  
  // Counts
  const [metrics, setMetrics] = useState({
    gerarVoucher: 0,
    resgateVip: 0,
    ingressos: 0,
    locacao: 0,
    massagem: 0,
    barbearia: 0,
    loja: 0,
    acessorios: 0,
    whatsapp: 0
  });

  useEffect(() => {
    fetchMetrics();
  }, [period, customStart, customEnd]);

  const getDateRange = () => {
    const now = new Date();
    let start = new Date();
    let end = new Date();
    end.setHours(23, 59, 59, 999);
    start.setHours(0, 0, 0, 0);

    switch (period) {
      case 'Hoje':
        break;
      case 'Ontem':
        start.setDate(start.getDate() - 1);
        end.setDate(end.getDate() - 1);
        break;
      case 'Esta semana':
        const day = start.getDay();
        const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is sunday
        start.setDate(diff);
        break;
      case 'Últimos 7 dias':
        start.setDate(start.getDate() - 6);
        break;
      case 'Este mês':
        start.setDate(1);
        break;
      case 'Últimos 30 dias':
        start.setDate(start.getDate() - 29);
        break;
      case 'Últimos 90 dias':
        start.setDate(start.getDate() - 89);
        break;
      case 'Últimos 12 meses':
        start.setMonth(start.getMonth() - 11);
        start.setDate(1);
        break;
      case 'Personalizado':
        if (customStart) {
            const [y, m, d] = customStart.split('-');
            start = new Date(parseInt(y), parseInt(m)-1, parseInt(d));
            start.setHours(0, 0, 0, 0);
        }
        if (customEnd) {
            const [y, m, d] = customEnd.split('-');
            end = new Date(parseInt(y), parseInt(m)-1, parseInt(d));
            end.setHours(23, 59, 59, 999);
        }
        break;
    }
    return { start, end };
  };

  const fetchMetrics = async () => {
    if (period === 'Personalizado' && (!customStart || !customEnd)) return;
    
    setLoading(true);
    try {
      const { start, end } = getDateRange();
      const startIso = start.toISOString();
      const endIso = end.toISOString();

      let gerarVoucher = 0;
      let resgateVip = 0;
      let ingressos = 0;
      let locacao = 0;
      let massagem = 0;
      let barbearia = 0;
      let loja = 0;
      let acessorios = 0;
      let whatsapp = 0;

      // crm_contatos (Voucher, VIP, WhatsApp)
      const crmSnap = await getDocs(collection(db, 'crm_contatos'));
      crmSnap.docs.forEach(doc => {
        const data = doc.data();
        
        // Count WhatsApp by originCanal
        if (data.canais && data.canais.includes('WhatsApp')) {
           // check if it falls within the period by checking historico
           if (data.historico && Array.isArray(data.historico)) {
              data.historico.forEach((h: any) => {
                 if (h.canal === 'WhatsApp' && h.date >= startIso && h.date <= endIso) {
                    whatsapp++;
                 }
              });
           }
        }
        
        // Count Voucher (Gerar Voucher)
        if (data.canais && data.canais.includes('Voucher')) {
           if (data.historico && Array.isArray(data.historico)) {
              data.historico.forEach((h: any) => {
                 if (h.canal === 'Voucher' && h.date >= startIso && h.date <= endIso) {
                    gerarVoucher++;
                 }
              });
           }
        }
        
        // Count Resgate VIP
        if (data.historico && Array.isArray(data.historico)) {
           data.historico.forEach((h: any) => {
              if (h.description && h.description.includes('Resgatou o Voucher VIP') && h.date >= startIso && h.date <= endIso) {
                 resgateVip++;
              }
           });
        }
      });

      // leads (Locação, Massagem, Barbearia)
      const leadsSnap = await getDocs(collection(db, 'leads'));
      leadsSnap.docs.forEach(doc => {
        const data = doc.data();
        const dateStr = data.createdAt;
        if (dateStr && dateStr >= startIso && dateStr <= endIso) {
           if (data.origin && data.origin.includes('Locação')) locacao++;
           if (data.origin && data.origin.includes('Massagem')) massagem++;
           if (data.origin && data.origin.includes('Barbearia')) barbearia++;
        }
      });
      
      // orders (Ingressos)
      const ordersSnap = await getDocs(collection(db, 'orders'));
      ordersSnap.docs.forEach(doc => {
         const data = doc.data();
         const dateStr = data.createdAt;
         if (dateStr && dateStr >= startIso && dateStr <= endIso) {
             ingressos++;
         }
      });

      // orders_store (Loja)
      const storeSnap = await getDocs(collection(db, 'orders_store'));
      storeSnap.docs.forEach(doc => {
         const data = doc.data();
         const dateStr = data.createdAt;
         if (dateStr && dateStr >= startIso && dateStr <= endIso) {
             loja++;
         }
      });

      setMetrics({
        gerarVoucher,
        resgateVip,
        ingressos,
        locacao,
        massagem,
        barbearia,
        loja,
        acessorios, // Remains 0 as it's not saved in DB currently
        whatsapp
      });

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4">
      {/* Filters */}
      <div className="bg-[#0A0A0A] border border-white/10 p-4 flex flex-col md:flex-row gap-4 items-center">
        <div>
          <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Período</label>
          <select 
            value={period} 
            onChange={e => setPeriod(e.target.value as Period)}
            className="bg-[#111] border border-white/20 text-white p-2 rounded text-sm outline-none focus:border-[#d10a0a]"
          >
            <option value="Hoje">Hoje</option>
            <option value="Ontem">Ontem</option>
            <option value="Esta semana">Esta semana</option>
            <option value="Últimos 7 dias">Últimos 7 dias</option>
            <option value="Este mês">Este mês</option>
            <option value="Últimos 30 dias">Últimos 30 dias</option>
            <option value="Últimos 90 dias">Últimos 90 dias</option>
            <option value="Últimos 12 meses">Últimos 12 meses</option>
            <option value="Personalizado">Personalizado</option>
          </select>
        </div>
        
        {period === 'Personalizado' && (
           <div className="flex gap-2">
             <div>
               <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Início</label>
               <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="bg-[#111] border border-white/20 text-white p-2 rounded text-sm outline-none focus:border-[#d10a0a]" />
             </div>
             <div>
               <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Fim</label>
               <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="bg-[#111] border border-white/20 text-white p-2 rounded text-sm outline-none focus:border-[#d10a0a]" />
             </div>
           </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-10">
          <i className="ph ph-spinner animate-spin text-4xl text-[#d10a0a]"></i>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard title="Gerar Voucher" value={metrics.gerarVoucher} icon="ticket" color="text-[#d10a0a]" />
          <StatCard title="Resgate VIP Fidelidade" value={metrics.resgateVip} icon="star" color="text-yellow-500" />
          <StatCard title="Compra de Ingressos" value={metrics.ingressos} icon="confetti" color="text-green-500" />
          <StatCard title="Reserva de Locação" value={metrics.locacao} icon="house" color="text-blue-500" />
          <StatCard title="Reserva de Massagem" value={metrics.massagem} icon="hands-praying" color="text-purple-500" />
          <StatCard title="Reserva de Barbearia" value={metrics.barbearia} icon="scissors" color="text-emerald-500" />
          <StatCard title="Compras na Loja" value={metrics.loja} icon="shopping-cart" color="text-pink-500" />
          <StatCard title="Consultar Acessórios" value={metrics.acessorios} icon="handbag" color="text-indigo-500" />
          <StatCard title="Botão de WhatsApp" value={metrics.whatsapp} icon="whatsapp-logo" color="text-green-400" />
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: number, icon: string, color: string }) {
  return (
    <div className="bg-[#0A0A0A] border border-white/10 p-6 flex items-center gap-4 hover:border-white/20 transition-colors">
      <div className={`w-12 h-12 rounded bg-white/5 flex items-center justify-center ${color} shrink-0`}>
        <i className={`ph ph-${icon} text-2xl`}></i>
      </div>
      <div>
        <h4 className="text-gray-500 text-xs uppercase font-oswald tracking-widest leading-tight">{title}</h4>
        <p className="text-2xl font-oswald md:font-alfa font-bold text-white mt-1">{value}</p>
      </div>
    </div>
  );
}
