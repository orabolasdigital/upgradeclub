import React, { useState, useEffect } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../lib/firebase";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from "recharts";

export function AdminCRMDashboard() {
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [loading, setLoading] = useState(true);

  const [contacts, setContacts] = useState<any[]>([]);

  useEffect(() => {
    const defaultDataFim = new Date().toISOString().split("T")[0];
    const d30 = new Date();
    d30.setDate(d30.getDate() - 30);
    const defaultDataInicio = d30.toISOString().split("T")[0];

    setDataInicio(defaultDataInicio);
    setDataFim(defaultDataFim);

    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "crm_contatos"));
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any));
      
      // Alinhamento dinâmico em memória para garantir exibição 100% correta dos canais no dashboard
      items.forEach(c => {
        const canais: string[] = [];
        const sfLower = String(c.sourceFile || '').toLowerCase();
        const assuntoLower = String(c.assuntoWhatsApp || '').toLowerCase();
        const tagsUpper = (c.tags || []).map((t: string) => String(t).toUpperCase());

        // BKP Sistema (Subject containing 'bkp') -> PDV and BKP tags, PDV channel
        const isBkpSistema = assuntoLower.includes('bkp sistema') || assuntoLower.includes('bkpsistema') || sfLower.includes('bkp') || tagsUpper.includes('BACKUP') || tagsUpper.includes('BKP');
        
        // balcão cadastro (Subject contains 'balcao' or 'balcão') -> PDV and FRQ tags, PDV channel
        const isBalcaoCadastro = assuntoLower.includes('balcao') || assuntoLower.includes('balcão') || sfLower.includes('pdv') || tagsUpper.includes('BALCÃO') || tagsUpper.includes('BALCAO') || tagsUpper.includes('PDV');

        // site voucher (Subject contains 'voucher' or file suggests voucher) -> Voucher channel, NEW tag
        const isSiteVoucher = assuntoLower.includes('site voucher') || assuntoLower.includes('site_voucher') || sfLower.includes('voucher') || sfLower.includes('contacts_new') || sfLower.includes('contacts_tsv') || tagsUpper.includes('VOUCHER') || tagsUpper.includes('NEW') || !!c.codigoVoucher;

        // site ingresso (Subject contains 'ingresso' or file/attributes match) -> Ingressos channel, SITE tag
        const isSiteIngresso = assuntoLower.includes('site ingresso') || assuntoLower.includes('site_ingresso') || sfLower.includes('ingresso') || tagsUpper.includes('SITE') || tagsUpper.includes('INGRESSOS') || tagsUpper.includes('INGRESSO') || !!c.eventoNome;

        // whatsapp (Explicitly from whatsapp files or subject is exactly whatsapp) -> WhatsApp channel, ZAP tag
        const isExplicitWhatsapp = assuntoLower === 'whatsapp' || sfLower.includes('whatsapp') || (!isBkpSistema && !isBalcaoCadastro && !isSiteVoucher && !isSiteIngresso && tagsUpper.includes('WHATSAPP'));

        const addCanal = (ch: string) => {
          if (!canais.includes(ch)) {
            canais.push(ch);
          }
        };

        if (isBkpSistema) {
          addCanal('Balcão (pdv)');
        } else if (isBalcaoCadastro) {
          addCanal('Balcão (pdv)');
        }

        if (isSiteVoucher) {
          addCanal('Voucher');
        }

        if (isSiteIngresso) {
          addCanal('Ingresso');
        }

        // Support channels
        let hasLojaSource = sfLower.includes('loja') || tagsUpper.includes('LOJA');
        let hasLocacaoSource = sfLower.includes('locac') || sfLower.includes('locaç') || tagsUpper.includes('LOC') || tagsUpper.includes('LOCAÇÃO');
        let hasBarbeariaSource = sfLower.includes('barbe') || tagsUpper.includes('BARBEARIA');
        let hasMassagemSource = sfLower.includes('massa') || tagsUpper.includes('MASSAGEM');

        if (Array.isArray(c.canais)) {
          c.canais.forEach((ch: string) => {
            if (['Loja', 'Locação', 'Barbearia', 'Massagem'].includes(ch)) {
              if (ch === 'Loja') hasLojaSource = true;
              if (ch === 'Locação') hasLocacaoSource = true;
              if (ch === 'Barbearia') hasBarbeariaSource = true;
              if (ch === 'Massagem') hasMassagemSource = true;
            }
          });
        }

        if (hasLojaSource) addCanal('Loja');
        if (hasLocacaoSource) addCanal('Locação');
        if (hasBarbeariaSource) addCanal('Barbearia');
        if (hasMassagemSource) addCanal('Massagem');

        // WhatsApp rules (hierarchical fallback: only assigned if explicit or if the contact has phone but NO other transactional channel)
        const hasTransactional = canais.some(ch => ['Balcão (pdv)', 'Voucher', 'Ingresso', 'Loja', 'Locação', 'Barbearia', 'Massagem'].includes(ch));
        if (isExplicitWhatsapp || (!hasTransactional && !!c.whatsapp)) {
          addCanal('WhatsApp');
        }

        if (canais.length === 0) {
          addCanal('Todos');
        }
        
        c.canais = canais;
      });

      setContacts(items);
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  };

  const isBetweenDates = (dateStr: string, start: string, end: string) => {
    if (!dateStr || !start || !end) return false;
    const d = new Date(dateStr).getTime();
    const s = new Date(start).getTime();
    const e = new Date(end).setHours(23, 59, 59, 999);
    return d >= s && d <= e;
  };

  const filteredContacts = contacts.filter((c) => {
    const date = c.createdAt?.toDate ? c.createdAt.toDate().toISOString() : c.createdAt;
    if (!date) return true; 
    return isBetweenDates(date, dataInicio, dataFim);
  });

  // Canais
  const canaisMap: Record<string, number> = {};
  filteredContacts.forEach((c) => {
    if (c.canais && Array.isArray(c.canais)) {
      c.canais.forEach((canal: string) => {
        canaisMap[canal] = (canaisMap[canal] || 0) + 1;
      });
    } else {
        canaisMap['Desconhecido'] = (canaisMap['Desconhecido'] || 0) + 1;
    }
  });

  const canaisChart = Object.entries(canaisMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Use only orange, white shades
  const COLORS = ["#d10a0a", "#ff7a33", "#ff9e66", "#ffc299", "#ffffff", "#cccccc", "#999999"];

  const pdvContacts = filteredContacts.filter(c => c.canais?.includes('Balcão (pdv)'));
  const byDate: Record<string, number> = {};
  pdvContacts.forEach(c => {
     const dStr = c.createdAt?.toDate ? c.createdAt.toDate().toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR');
     byDate[dStr] = (byDate[dStr] || 0) + 1;
  });
  const pdvChartData = Object.entries(byDate).map(([d,v]) => ({ date: d, novos: v })).slice(0, 10);

  if (loading) {
    return <div className="text-[#d10a0a] font-oswald font-bold py-10 text-center uppercase tracking-widest text-lg">Carregando analytics...</div>;
  }

  return (
    <div className="flex flex-col gap-6 font-barlow text-gray-300">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-[#111] p-4 rounded border border-white/10 gap-4">
        <h2 className="font-oswald text-[#d10a0a] uppercase tracking-widest text-xl">Monitoramento e Analytics</h2>
        <div className="flex gap-4">
          <input
            type="date"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            className="bg-black border border-white/20 p-2 rounded text-white text-sm"
          />
          <input
            type="date"
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
            className="bg-black border border-white/20 p-2 rounded text-white text-sm"
          />
        </div>
      </div>

      {/* OVERVIEW METRICS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
         <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-[#9ca3af] text-xs">Total de Contatos Filtrados</h4>
            <div className="text-4xl font-alfa text-white mt-4">{filteredContacts.length}</div>
            <p className="text-xs text-[#9ca3af] mt-2">No período selecionado</p>
         </div>
         <div className="bg-[#111] border border-white/10 rounded p-6">
            <h4 className="font-oswald uppercase tracking-widest text-[#9ca3af] text-xs">Total Cadastros Balcão</h4>
            <div className="text-4xl font-alfa text-white mt-4">{pdvContacts.length}</div>
            <p className="text-xs text-[#9ca3af] mt-2">No período selecionado</p>
         </div>
         <div className="bg-[#111] border border-white/10 rounded p-6 opacity-50">
            <h4 className="font-oswald uppercase tracking-widest text-[#9ca3af] text-xs">Acessos Únicos Acumulados</h4>
            <div className="text-4xl font-alfa text-white mt-4">0</div>
            <p className="text-xs text-[#9ca3af] mt-2">Aguardando integração GA4</p>
         </div>
         <div className="bg-[#111] border border-white/10 rounded p-6 opacity-50">
            <h4 className="font-oswald uppercase tracking-widest text-[#9ca3af] text-xs">Conversão Média (E-Commerce)</h4>
            <div className="text-4xl font-alfa text-[#d10a0a] mt-4">0%</div>
            <p className="text-xs text-[#9ca3af] mt-2">Aguardando integração GA4</p>
         </div>
      </div>

      {/* GRAPHS ROW 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Entradas por Canal */}
        <div className="bg-[#111] p-6 rounded border border-white/10 flex flex-col gap-4 relative">
          <h3 className="font-oswald text-white uppercase tracking-widest text-sm border-b border-white/10 pb-2">Distribuição por Canais</h3>
          <div className="h-[250px] mt-2 flex">
            {canaisChart.length > 0 ? (
              <>
                 <ResponsiveContainer width="50%" height="100%">
                   <PieChart>
                     <Pie
                       data={canaisChart}
                       cx="50%"
                       cy="50%"
                       innerRadius={60}
                       outerRadius={80}
                       paddingAngle={2}
                       dataKey="value"
                       stroke="none"
                     >
                       {canaisChart.map((entry, index) => (
                         <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                       ))}
                     </Pie>
                     <Tooltip contentStyle={{ backgroundColor: "#000", border: "1px solid #333", color: '#fff' }} itemStyle={{color: '#fff'}} />
                   </PieChart>
                 </ResponsiveContainer>
                 <div className="w-[50%] flex flex-col justify-center gap-2 pl-4 overflow-y-auto custom-scrollbar">
                    {canaisChart.map((c, i) => (
                       <div key={i} className="flex justify-between items-center text-xs font-barlow border-b border-white/5 pb-1">
                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full" style={{backgroundColor: COLORS[i % COLORS.length]}}></div>
                             <span className="text-gray-300 uppercase">{c.name}</span>
                          </div>
                          <span className="text-white font-bold">{c.value}</span>
                       </div>
                    ))}
                 </div>
              </>
            ) : (
              <div className="text-[#9ca3af] flex items-center justify-center w-full h-full">Sem cadastros identificados.</div>
            )}
          </div>
        </div>

        {/* Evolução Diária PDV (Cadastros Manuais) */}
        <div className="bg-[#111] p-6 rounded border border-white/10 flex flex-col gap-4">
          <h3 className="font-oswald text-white uppercase tracking-widest text-sm border-b border-white/10 pb-2">Cadastros Manuais (PDV) - Histórico</h3>
          <div className="h-[250px] mt-2">
             {pdvChartData.length > 0 ? (
                 <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={pdvChartData}>
                       <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                       <XAxis dataKey="date" stroke="#666" tick={{fontSize: 10}} tickLine={false} />
                       <YAxis stroke="#666" tick={{fontSize: 10}} tickLine={false} axisLine={false} />
                       <Tooltip contentStyle={{ backgroundColor: "#000", border: "1px solid #333", color: '#fff' }} />
                       <Line type="stepAfter" dataKey="novos" stroke="#d10a0a" strokeWidth={2} dot={{r: 4, fill: '#000', stroke: '#d10a0a'}} />
                    </LineChart>
                 </ResponsiveContainer>
             ) : (
                <div className="text-[#9ca3af] h-full flex items-center justify-center">Nenhum cadastro PDV no intervalo.</div>
             )}
          </div>
        </div>

      </div>

      {/* DETAILED DATA ROW 2 (BarCharts) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Acessos as Páginas */}
        <div className="bg-[#111] p-6 rounded border border-white/10 flex flex-col gap-4 opacity-50">
          <h3 className="font-oswald text-white uppercase tracking-widest text-sm border-b border-white/10 pb-2">Visitas por Página</h3>
          <div className="h-[300px] flex items-center justify-center">
            <span className="text-[#666] font-oswald text-sm tracking-widest">AGUARDANDO INTEGRAÇÃO GA4</span>
          </div>
        </div>

        {/* Eventos Mais Buscados */}
        <div className="bg-[#111] p-6 rounded border border-white/10 flex flex-col gap-4 opacity-50">
          <h3 className="font-oswald text-white uppercase tracking-widest text-sm border-b border-white/10 pb-2">Termos e Eventos Mais Buscados</h3>
          <div className="h-[300px] flex items-center justify-center">
            <span className="text-[#666] font-oswald text-sm tracking-widest">AGUARDANDO INTEGRAÇÃO GA4</span>
          </div>
        </div>

      </div>

      {/* DETAILS DATA TEXTUAL / TABULAR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Whatsapp Insights */}
         <div className="bg-[#111] border border-white/10 rounded p-6 opacity-50">
            <h3 className="font-oswald text-white uppercase tracking-widest text-sm border-b border-white/10 pb-2 mb-4">Insights Redes / WhatsApp</h3>
            <div className="text-[#666] text-center font-oswald text-xs mt-10">AGUARDANDO INTEGRAÇÃO</div>
         </div>

         {/* Vouchers Info */}
         <div className="bg-[#111] border border-white/10 rounded p-6">
            <h3 className="font-oswald text-white uppercase tracking-widest text-sm border-b border-white/10 pb-2 mb-4">Status de Vouchers (CRM)</h3>
            <ul className="text-sm font-barlow text-[#9ca3af] space-y-3">
               <li className="flex justify-between items-center">
                  <span>Gerados no Período</span>
                  <span className="text-white font-bold">{filteredContacts.filter(c => c.codigoVoucher).length}</span>
               </li>
            </ul>
         </div>

         {/* Loja / Ingressos Info */}
         <div className="bg-[#111] border border-white/10 rounded p-6 opacity-50">
            <h3 className="font-oswald text-white uppercase tracking-widest text-sm border-b border-white/10 pb-2 mb-4">Loja & Ingressos (Web)</h3>
            <div className="text-[#666] text-center font-oswald text-xs mt-10">AGUARDANDO INTEGRAÇÃO</div>
         </div>
      </div>

    </div>
  );
}
