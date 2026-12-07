import React, { useState, useEffect } from 'react';
import { doc, getDoc, getDocs, collection, query, where, limit } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { WhatsappLogo, Desktop, Storefront, CalendarCheck, Smiley, Scissors, Money, ChartLineUp, EnvelopeSimple, MagnifyingGlass, CursorClick, Target } from '@phosphor-icons/react';

export function PDVAnalyticsDashboard() {
  const [loading, setLoading] = useState(true);
  
  // Metrics
  const [whatsappClicks, setWhatsappClicks] = useState(0);
  const [siteTickets, setSiteTickets] = useState(0);
  const [counterTickets, setCounterTickets] = useState(0);
  const [locacaoLeads, setLocacaoLeads] = useState(0);
  const [massagemLeads, setMassagemLeads] = useState(0);
  const [barbeariaLeads, setBarbeariaLeads] = useState(0);
  
  const [ticketDayOfWeek, setTicketDayOfWeek] = useState<any[]>([]);
  const [ticketMedioPDV, setTicketMedioPDV] = useState(0);
  
  const [faturamentoMensal, setFaturamentoMensal] = useState(0);
  const [metaFaturamento, setMetaFaturamento] = useState(0);
  
  const [emailSentCount, setEmailSentCount] = useState(0);
  const [pageViewsMock, setPageViewsMock] = useState<any[]>([]);
  const [searchKeywordsMock, setSearchKeywordsMock] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

      const crmSnap = await getDocs(query(collection(db, 'crm_contatos'), where('createdAt', '>=', ninetyDaysAgo.toISOString()), limit(1000)));
      const crmDocs = crmSnap.docs.map(d => d.data());
      
      let wpp = 0;
      let siteTick = 0;
      let loc = 0;
      let mass = 0;
      let barb = 0;

      crmDocs.forEach((c: any) => {
        const canais = Array.isArray(c.canais) ? c.canais : [];
        if (canais.includes('WhatsApp') || (c.historico && c.historico.some((h:any) => h.description?.includes('WhatsApp') || h.description?.includes('Widget')))) wpp++;
        if (canais.includes('Ingresso') || canais.includes('Voucher') || c.origin?.includes('Checkout')) siteTick++;
        if (canais.includes('Locação') || c.origin?.includes('Locação') || c.origin?.includes('Reserva')) loc++;
        if (canais.includes('Massagem') || c.origin?.includes('Massagem')) mass++;
        if (canais.includes('Barbearia') || c.origin?.includes('Barbearia')) barb++;
      });

      setWhatsappClicks(wpp);
      setSiteTickets(siteTick);
      setLocacaoLeads(loc);
      setMassagemLeads(mass);
      setBarbeariaLeads(barb);

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const cmdsSnap = await getDocs(query(collection(db, 'comandas'), where('createdAt', '>=', startOfMonth.toISOString()), limit(2000)));
      const cmds = cmdsSnap.docs.map(d => d.data());
      let pdvTick = 0;
      let countPdv = 0;
      let fatMensal = 0;

      const currMonth = new Date().getMonth();
      const currYear = new Date().getFullYear();

      const dayMap: any = { 0: { total: 0, count: 0 }, 1: { total: 0, count: 0 }, 2: { total: 0, count: 0 }, 3: { total: 0, count: 0 }, 4: { total: 0, count: 0 }, 5: { total: 0, count: 0 }, 6: { total: 0, count: 0 } };

      cmds.forEach((c: any) => {
        if (c.status === 'paga' && c.dataPagamento) {
          const dt = new Date(c.dataPagamento);
          const total = c.totalPago || c.total || 0;
          
          pdvTick += total;
          countPdv++;

          dayMap[dt.getDay()].total += total;
          dayMap[dt.getDay()].count++;

          if (dt.getMonth() === currMonth && dt.getFullYear() === currYear) {
            fatMensal += total;
          }
        }
      });

      setCounterTickets(countPdv);
      setTicketMedioPDV(countPdv > 0 ? pdvTick / countPdv : 0);
      setFaturamentoMensal(fatMensal);

      const daysOfWeekNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
      const tkDay = Object.keys(dayMap).map(d => ({
        day: daysOfWeekNames[Number(d)],
        ticket: dayMap[Number(d)].count > 0 ? dayMap[Number(d)].total / dayMap[Number(d)].count : 0
      }));
      setTicketDayOfWeek(tkDay);

      const sysDoc = await getDoc(doc(db, 'system_settings', 'pdv'));
      if (sysDoc.exists() && sysDoc.data().metaValor) {
        setMetaFaturamento(Number(sysDoc.data().metaValor));
      } else {
        setMetaFaturamento(40000);
      }

      setEmailSentCount(0); // Waiting for automation logs
      setPageViewsMock([]); // Waiting for GA4 integration
      setSearchKeywordsMock([]); // Waiting for GA4 integration

    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  if (loading) {
     return <div className="text-[#d10a0a] font-oswald font-bold py-10 text-center uppercase tracking-widest text-lg">Carregando dashboard analítico...</div>;
  }

  const percMeta = metaFaturamento > 0 ? (faturamentoMensal / metaFaturamento) * 100 : 0;
  const percText = percMeta > 100 ? 100 : percMeta;

  return (
    <div className="flex flex-col gap-6 font-barlow text-gray-300 pb-10">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Metricas de Canais */}
        <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-white text-xs flex items-center gap-2 mb-4"><WhatsappLogo size={16} className="text-green-500" /> WhatsApp</h4>
            <div className="text-3xl font-alfa text-white">{whatsappClicks}</div>
            <p className="text-xs text-gray-500 uppercase mt-1 tracking-widest">Leads Captados</p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-white text-xs flex items-center gap-2 mb-4"><Desktop size={16} className="text-[#00bdae]" /> Ingressos Site</h4>
            <div className="text-3xl font-alfa text-white">{siteTickets}</div>
            <p className="text-xs text-gray-500 uppercase mt-1 tracking-widest">Compras Antecipadas</p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-white text-xs flex items-center gap-2 mb-4"><Storefront size={16} className="text-[#d10a0a]" /> Ingressos Balcão</h4>
            <div className="text-3xl font-alfa text-white">{counterTickets}</div>
            <p className="text-xs text-gray-500 uppercase mt-1 tracking-widest">Compras no PDV</p>
        </div>
        
        {/* Metricas de Servicos */}
        <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-white text-xs flex items-center gap-2 mb-4"><CalendarCheck size={16} className="text-[#00bdae]" /> Locação</h4>
            <div className="text-3xl font-alfa text-white">{locacaoLeads}</div>
            <p className="text-xs text-gray-500 uppercase mt-1 tracking-widest">Cadastros Recebidos</p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-white text-xs flex items-center gap-2 mb-4"><Smiley size={16} className="text-[#00bdae]" /> Massagem</h4>
            <div className="text-3xl font-alfa text-white">{massagemLeads}</div>
            <p className="text-xs text-gray-500 uppercase mt-1 tracking-widest">Cadastros Recebidos</p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-white text-xs flex items-center gap-2 mb-4"><Scissors size={16} className="text-[#00bdae]" /> Barbearia</h4>
            <div className="text-3xl font-alfa text-white">{barbeariaLeads}</div>
            <p className="text-xs text-gray-500 uppercase mt-1 tracking-widest">Cadastros Recebidos</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Meta e PDV */}
        <div className="bg-[#111] border border-white/10 rounded p-6 flex flex-col justify-center gap-6">
          <div>
              <h4 className="font-oswald uppercase tracking-widest text-white text-sm mb-4 flex items-center gap-2"><Target size={18} className="text-[#d10a0a]"/> Acompanhamento de Meta Mensal</h4>
              <div className="flex justify-between items-end mb-2">
                 <div className="text-3xl font-alfa text-white">R$ {faturamentoMensal.toFixed(2).replace('.', ',')}</div>
                 <div className="text-sm font-oswald text-gray-500 uppercase tracking-widest">Meta: R$ {metaFaturamento.toFixed(2).replace('.', ',')}</div>
              </div>
              <div className="w-full bg-black h-3 rounded-full overflow-hidden border border-white/10 relative">
                 <div className="h-full bg-[#d10a0a]" style={{ width: `${percText}%` }}></div>
              </div>
              <p className="text-xs text-gray-400 mt-2 font-barlow">{percMeta.toFixed(1)}% da meta atingida no mês vigente.</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mt-2">
             <div className="bg-black/50 p-4 border border-white/5 rounded">
                <h4 className="font-oswald uppercase tracking-widest text-gray-500 text-xs mb-1">Ticket Médio PDV</h4>
                <div className="text-xl font-alfa text-[#00bdae]">R$ {ticketMedioPDV.toFixed(2).replace('.', ',')}</div>
             </div>
             <div className="bg-black/50 p-4 border border-white/5 rounded">
                <h4 className="font-oswald uppercase tracking-widest text-gray-500 text-xs mb-1">E-mails Enviados</h4>
                <div className="text-xl font-alfa text-white flex items-center gap-2">{emailSentCount} <EnvelopeSimple size={18} className="text-gray-500"/></div>
             </div>
          </div>
        </div>

        {/* Grafico Ticket Diario */}
        <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-white text-sm mb-4 flex items-center gap-2"><ChartLineUp size={18} className="text-[#00bdae]"/> Ticket Médio por Dia da Semana</h4>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={ticketDayOfWeek} margin={{top: 10, right: 0, left: -20, bottom: 0}}>
                   <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                   <XAxis dataKey="day" stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                   <YAxis stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} tickFormatter={(val) => `R$ ${val}`} />
                   <Tooltip cursor={{fill: 'rgba(255,255,255,0.02)'}} contentStyle={{ backgroundColor: "#000", border: "1px solid #333", color: '#fff' }} formatter={(val: number) => [`R$ ${val.toFixed(2)}`, 'Ticket Médio']} />
                   <Bar dataKey="ticket" fill="#00bdae" radius={[2, 2, 0, 0]} />
                 </BarChart>
              </ResponsiveContainer>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Analytics Site */}
        <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-white text-sm mb-4 flex items-center gap-2"><CursorClick size={18} className="text-[#d10a0a]"/> Páginas Mais Acessadas</h4>
            {pageViewsMock.length > 0 ? (
              <div className="space-y-3">
                 {pageViewsMock.map((p, i) => (
                    <div key={i} className="flex items-center justify-between border-b border-white/5 pb-2">
                       <span className="font-barlow text-sm text-gray-300">{p.page}</span>
                       <span className="font-alfa text-sm text-white">{p.views}</span>
                    </div>
                 ))}
              </div>
            ) : (
              <div className="text-center py-10 opacity-50 text-gray-500 font-oswald text-xs uppercase tracking-widest">
                Aguardando Integração GA4
              </div>
            )}
        </div>

        <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-white text-sm mb-4 flex items-center gap-2"><MagnifyingGlass size={18} className="text-[#d10a0a]"/> Palavras-chave Mais Buscadas</h4>
            {searchKeywordsMock.length > 0 ? (
              <div className="space-y-3">
                 {searchKeywordsMock.map((s, i) => (
                    <div key={i} className="flex items-center justify-between border-b border-white/5 pb-2">
                       <span className="font-barlow text-sm text-gray-300">"{s.word}"</span>
                       <span className="font-alfa text-sm text-white">{s.searches}</span>
                    </div>
                 ))}
              </div>
            ) : (
              <div className="text-center py-10 opacity-50 text-gray-500 font-oswald text-xs uppercase tracking-widest">
                Aguardando Integração GA4
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
