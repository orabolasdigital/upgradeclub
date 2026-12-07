import React, { useState, useEffect } from 'react';
import { db } from '../../../lib/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';

type Period = 'Hoje' | 'Ontem' | 'Esta semana' | 'Últimos 7 dias' | 'Este mês' | 'Últimos 30 dias' | 'Últimos 90 dias' | 'Últimos 12 meses' | 'Personalizado';

// Tabela de 24 fluxos oficiais do Upgrade Club
const FLOW_MAP: Record<string, { name: string, category: string }> = {
  // Notificações
  'n_ingresso': { name: '[Upgrade Club] NOVO INGRESSO COMPRADO!', category: 'Notificações' },
  'n_agendamento': { name: '[Upgrade Club] NOVO AGENDAMENTO!', category: 'Notificações' },
  'n_whatsapp': { name: '[Upgrade Club] NOVO WHATSAPP!', category: 'Notificações' },
  // Eventos
  'ev_interesse': { name: '[Upgrade Club] INTERESSE EVENTO', category: 'Eventos' },
  'ev_aprovada': { name: '[Upgrade Club] INGRESSO COMPRADO', category: 'Eventos' },
  'ev_abertura': { name: '[Upgrade Club] ABERTURA EVENTO', category: 'Eventos' },
  'ev_mudanca': { name: '[Upgrade Club] MUDANÇA EVENTO', category: 'Eventos' },
  'ev_avaliacao': { name: '[Upgrade Club] AVALIAÇÃO EVENTO', category: 'Eventos' },
  'ev_sabado': { name: '[Upgrade Club] DIVULGAÇÃO EVENTO DE SÁBADO', category: 'Eventos' },
  // Agendamentos
  'age_solicita': { name: '[Upgrade Club] SOLICITAÇÃO AGENDAMENTO', category: 'Agendamentos' },
  'age_confirma': { name: '[Upgrade Club] CONFIRMAÇÃO AGENDAMENTO', category: 'Agendamentos' },
  'age_avaliacao': { name: '[Upgrade Club] AVALIAÇÃO AGENDAMENTO', category: 'Agendamentos' },
  // Loja
  'loj_abandono': { name: '[Upgrade Club] INTERESSE PRODUTO', category: 'Loja' },
  'loj_aprovada': { name: '[Upgrade Club] PRODUTO COMPRADO', category: 'Loja' },
  'loj_avaliacao': { name: '[Upgrade Club] AVALIAÇÃO PRODUTO', category: 'Loja' },
  // Balcão
  'pdv_cadastro': { name: '[Upgrade Club] CADASTRO NOVO', category: 'Balcão' },
  'pdv_fechamento': { name: '[Upgrade Club] FECHAMENTO CLIENTE', category: 'Balcão' },
  'pdv_fatura': { name: '[Upgrade Club] FECHAMENTO EVENTO', category: 'Balcão' },
  'pdv_estoque': { name: '[Upgrade Club] FECHAMENTO ESTOQUE', category: 'Balcão' },
  // Membros
  'mem_inscricao': { name: '[Upgrade Club] INSCRIÇÃO', category: 'Membros' },
  'vou_cadastro': { name: '[Upgrade Club] VOUCHER CADASTRADO', category: 'Membros' },
  'vou_vence': { name: '[Upgrade Club] VOUCHER VENCIMENTO', category: 'Membros' },
  'mem_bonus': { name: '[Upgrade Club] PONTUAÇÃO STATUS', category: 'Membros' },
  'not_resgate_vip': { name: '[Upgrade Club] PONTUAÇÃO RESGATE', category: 'Membros' },
  'not_news': { name: '[Upgrade Club] PROGRAMAÇÃO SEMANAL', category: 'Membros' }
};

export function AutomationsDashboard() {
  const [period, setPeriod] = useState<Period>('Este mês');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ enviados: 0, falhas: 0, taxaSucesso: 0 });
  const [flowsData, setFlowsData] = useState<Record<string, { enviados: number, falhas: number, category: string, name: string }>>({});
  const [redundantFlows, setRedundantFlows] = useState<string[]>([]);
  
  const getDateRange = () => {
    const now = new Date();
    let start = new Date();
    let end = new Date();
    end.setHours(23, 59, 59, 999);
    start.setHours(0, 0, 0, 0);

    switch (period) {
      case 'Hoje': break;
      case 'Ontem':
        start.setDate(start.getDate() - 1);
        end.setDate(end.getDate() - 1);
        break;
      case 'Esta semana':
        const day = start.getDay();
        const diff = start.getDate() - day + (day === 0 ? -6 : 1);
        start.setDate(diff);
        break;
      case 'Últimos 7 dias': start.setDate(start.getDate() - 6); break;
      case 'Este mês': start.setDate(1); break;
      case 'Últimos 30 dias': start.setDate(start.getDate() - 29); break;
      case 'Últimos 90 dias': start.setDate(start.getDate() - 89); break;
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

  useEffect(() => {
    fetchLogs();
  }, [period, customStart, customEnd]);

  const fetchLogs = async () => {
    if (period === 'Personalizado' && (!customStart || !customEnd)) return;
    setLoading(true);
    
    try {
      const { start, end } = getDateRange();
      const startIso = start.toISOString();
      const endIso = end.toISOString();

      const snap = await getDocs(collection(db, 'automation_logs'));
      
      let totEnviados = 0;
      let totFalhas = 0;
      const metrics: Record<string, { enviados: number, falhas: number, category: string, name: string }> = {};

      const detectedRedundancies: string[] = [];
      const mappedNames = new Set<string>();

      // Verificando redundâncias de nomes em FLOW_MAP
      Object.values(FLOW_MAP).forEach(f => {
         if (mappedNames.has(f.name)) {
            if (!detectedRedundancies.includes(f.name)) detectedRedundancies.push(f.name);
         } else {
            mappedNames.add(f.name);
         }
      });

      snap.docs.forEach(doc => {
        const data = doc.data();
        const t = data.timestamp || data.dataHora;
        
        if (t && t >= startIso && t <= endIso) {
           const flowId = data.flowId || 'unknown';
           
           const isSuccess = data.statusSent ? true : (data.status === 'enviado');
           
           if (isSuccess) totEnviados++;
           else totFalhas++;
           
           const mapped = FLOW_MAP[flowId] || { name: flowId, category: 'Outros' };
           // To avoid double counting same-name flows, we aggregate by standard keys
           // using the flowId as key, mapped to the correct name and category
           if (!metrics[flowId]) {
              metrics[flowId] = { enviados: 0, falhas: 0, category: mapped.category, name: mapped.name };
           }
           if (isSuccess) metrics[flowId].enviados++;
           else metrics[flowId].falhas++;
        }
      });
      
      setTotals({
         enviados: totEnviados,
         falhas: totFalhas,
         taxaSucesso: totEnviados + totFalhas > 0 ? (totEnviados / (totEnviados + totFalhas) * 100) : 0
      });
      setFlowsData(metrics);
      setRedundantFlows(detectedRedundancies);
      
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const renderCategory = (categoryName: string) => {
    const flows = Object.values(flowsData).filter(f => f.category === categoryName);
    if (!flows.length) return null;
    
    return (
      <div className="mb-8">
        <h3 className="font-oswald uppercase text-[#d10a0a] tracking-widest mb-4 border-b border-white/10 pb-2">{categoryName}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {flows.map((f, i) => (
             <div key={i} className="bg-[#111] border border-white/10 p-4 hover:border-white/30 transition-colors">
               <p className="text-white text-sm font-oswald uppercase mb-2">{f.name}</p>
               <div className="flex justify-between items-center text-xs">
                 <span className="text-emerald-500">Enviados: {f.enviados}</span>
                 <span className="text-red-500">Falhas: {f.falhas}</span>
               </div>
             </div>
          ))}
        </div>
      </div>
    );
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
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard title="Total Enviados" value={totals.enviados} icon="paper-plane-tilt" color="text-emerald-500" />
            <StatCard title="Total Falhas" value={totals.falhas} icon="warning-circle" color="text-red-500" />
            <StatCard title="Taxa de Sucesso" value={`${totals.taxaSucesso.toFixed(1)}%`} icon="percent" color="text-blue-500" />
          </div>
          
          {redundantFlows.length > 0 && (
             <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 text-yellow-400 text-sm font-barlow rounded">
                <p><strong>Aviso:</strong> Foram identificados fluxos potencialmente redundantes: {redundantFlows.join(', ')}.</p>
             </div>
          )}

          <div className="bg-[#0A0A0A] border border-white/10 p-6 mt-8">
            {renderCategory('Eventos')}
            {renderCategory('Agendamentos')}
            {renderCategory('Loja')}
            {renderCategory('Balcão')}
            {renderCategory('Membros')}
            {renderCategory('Outros')}
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: string | number, icon: string, color: string }) {
  return (
    <div className="bg-[#0A0A0A] border border-white/10 p-4 shrink-0 flex items-center gap-4">
      <div className={`w-12 h-12 rounded bg-white/5 flex items-center justify-center ${color}`}>
        <i className={`ph ph-${icon} text-2xl`}></i>
      </div>
      <div>
        <h4 className="text-gray-500 text-xs uppercase font-oswald tracking-widest">{title}</h4>
        <p className="text-2xl font-oswald md:font-alfa font-bold text-white mt-1">{value}</p>
      </div>
    </div>
  );
}
