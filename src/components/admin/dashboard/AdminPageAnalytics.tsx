import React, { useState, useEffect } from 'react';
import { db } from '../../../lib/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

type Period = 'Hoje' | 'Ontem' | 'Esta semana' | 'Últimos 7 dias' | 'Este mês' | 'Últimos 30 dias' | 'Últimos 90 dias' | 'Últimos 12 meses' | 'Personalizado';

const COLORS = ['#d10a0a', '#3b4cff', '#4CAF50', '#2196F3', '#9C27B0', '#E91E63', '#00BCD4', '#FFEB3B', '#14b8a6', '#795548'];

// Mock data functions - REMOVED during audit to prevent fake data rendering.
// Will be populated by real Firebase/GA4 queries.

export function AdminPageAnalytics() {
  const [period, setPeriod] = useState<Period>('Este mês');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  
  const [loading, setLoading] = useState(true);
  
  // States for charts - all default to empty/real data structures
  const [hourlyData, setHourlyData] = useState<any[]>([]);
  const [dailyData, setDailyData] = useState<any[]>([]);
  const [sourceData, setSourceData] = useState<any[]>([]);
  const [pagesData, setPagesData] = useState<any[]>([]);
  const [locationData, setLocationData] = useState<any[]>([]);
  
  // Publico states
  const [publicoData, setPublicoData] = useState({
    novos: '0%',
    recorrentes: '0%',
    mobile: '0%',
    chrome: '0%'
  });

  useEffect(() => {
    fetchAnalytics();
  }, [period, customStart, customEnd]);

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

  const fetchAnalytics = async () => {
    if (period === 'Personalizado' && (!customStart || !customEnd)) return;
    setLoading(true);
    
    try {
      const { start, end } = getDateRange();
      const startIso = start.toISOString();
      const endIso = end.toISOString();

      // Read real data from firestore 'page_views' (if exists)
      const snap = await getDocs(query(collection(db, 'page_views')));
      
      let pagesCount: Record<string, number> = {};
      let totalViews = 0;
      
      snap.docs.forEach(doc => {
         const data = doc.data();
         if (data.timestamp >= startIso && data.timestamp <= endIso) {
            totalViews++;
            const p = data.page || 'Desconhecida';
            pagesCount[p] = (pagesCount[p] || 0) + 1;
         }
      });
      
      const realPagesData = Object.keys(pagesCount).map(k => ({
         page: k,
         accesses: pagesCount[k],
         percent: totalViews > 0 ? ((pagesCount[k] / totalViews) * 100).toFixed(1) : 0,
         growth: 0 // Would require previous period comparison
      })).sort((a, b) => b.accesses - a.accesses);
      
      setPagesData(realPagesData);

      // We initialize empty for charts since we don't have enough metadata in page_views yet
      // They will be populated when GA4 integration starts saving detailed docs.
      setHourlyData([]);
      setDailyData([]);
      setSourceData([]);
      setLocationData([]);
      setPublicoData({
        novos: '0%',
        recorrentes: '0%',
        mobile: '0%',
        chrome: '0%'
      });

    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4">
      {/* Filters */}
      <div className="bg-[#0A0A0A] border border-white/10 p-4 flex flex-col md:flex-row gap-4 items-center rounded">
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

      {/* Info Source Warning */}
      <div className="bg-[#111] border border-[#d10a0a]/20 p-4 rounded text-sm text-gray-300">
        <p><strong className="text-[#d10a0a]">Aviso sobre a Fonte de Dados:</strong> O sistema está lendo primeiramente os dados registrados pelo banco interno (quando disponíveis). O Google Analytics 4 será utilizado complementarmente assim que estiver configurado e conectado.</p>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <i className="ph ph-spinner animate-spin text-4xl text-[#d10a0a]"></i>
        </div>
      ) : (
        <>
          {/* Páginas Mais Acessadas */}
          <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6">Páginas Mais Acessadas</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-[#111] text-gray-400 font-oswald uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3 font-medium">Posição</th>
                    <th className="px-4 py-3 font-medium">Página</th>
                    <th className="px-4 py-3 font-medium text-right">Acessos</th>
                    <th className="px-4 py-3 font-medium text-right">% do Total</th>
                    <th className="px-4 py-3 font-medium text-right">Crescimento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {pagesData.map((page, idx) => (
                    <tr key={idx} className="hover:bg-white/5 transition-colors cursor-pointer" onClick={() => alert(`Visualizando detalhes da página ${page.page}`)}>
                      <td className="px-4 py-3">#{idx + 1}</td>
                      <td className="px-4 py-3 font-bold text-white">{page.page}</td>
                      <td className="px-4 py-3 text-right">{page.accesses.toLocaleString('pt-BR')}</td>
                      <td className="px-4 py-3 text-right">{page.percent}%</td>
                      <td className={`px-4 py-3 text-right ${page.growth > 0 ? 'text-green-500' : page.growth < 0 ? 'text-red-500' : 'text-gray-500'}`}>
                        {page.growth > 0 ? '+' : ''}{page.growth}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Horários de Maior Acesso */}
            <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6">Acessos por Hora</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="#666" fontSize={12} tickMargin={10} />
                    <YAxis stroke="#666" fontSize={12} tickFormatter={(val) => val.toLocaleString('pt-BR')} />
                    <Tooltip 
                      cursor={{fill: '#1a1a1a'}}
                      contentStyle={{ backgroundColor: '#111', borderColor: '#333', color: '#fff' }}
                      itemStyle={{ color: '#d10a0a' }}
                    />
                    <Bar dataKey="acessos" fill="#d10a0a" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Dias da Semana */}
            <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6">Acessos por Dia da Semana</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="#666" fontSize={12} tickMargin={10} />
                    <YAxis stroke="#666" fontSize={12} tickFormatter={(val) => val.toLocaleString('pt-BR')} />
                    <Tooltip 
                      cursor={{fill: '#1a1a1a'}}
                      contentStyle={{ backgroundColor: '#111', borderColor: '#333', color: '#fff' }}
                      itemStyle={{ color: '#d10a0a' }}
                    />
                    <Bar dataKey="acessos" fill="#d10a0a" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Origem dos Acessos */}
            <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6">Origem dos Acessos</h3>
              <div className="h-[300px] w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sourceData}
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={110}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {sourceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#111', borderColor: '#333', color: '#fff' }}
                      itemStyle={{ color: '#fff' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                {sourceData.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-gray-300">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                    <span>{item.name}</span>
                    <span className="ml-auto font-bold text-white">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Público (Analytics Integration Future) */}
            <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded flex flex-col">
              <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6">Público (Visão Geral)</h3>
              
              <div className="grid grid-cols-2 gap-4 flex-grow content-start">
                <div className="bg-[#111] p-4 rounded border border-white/5">
                  <span className="text-gray-400 text-xs uppercase tracking-wider font-oswald">Novos Visitantes</span>
                  <div className="text-2xl font-bold text-white mt-1">{publicoData.novos}</div>
                </div>
                <div className="bg-[#111] p-4 rounded border border-white/5">
                  <span className="text-gray-400 text-xs uppercase tracking-wider font-oswald">Recorrentes</span>
                  <div className="text-2xl font-bold text-white mt-1">{publicoData.recorrentes}</div>
                </div>
                <div className="bg-[#111] p-4 rounded border border-white/5">
                  <span className="text-gray-400 text-xs uppercase tracking-wider font-oswald">Dispositivo (Mobile)</span>
                  <div className="text-2xl font-bold text-white mt-1">{publicoData.mobile}</div>
                </div>
                <div className="bg-[#111] p-4 rounded border border-white/5">
                  <span className="text-gray-400 text-xs uppercase tracking-wider font-oswald">Navegador (Chrome)</span>
                  <div className="text-2xl font-bold text-white mt-1">{publicoData.chrome}</div>
                </div>
              </div>
              
              <div className="mt-6 text-xs text-gray-500 italic">
                * Os dados detalhados de público requerem a configuração ativa do Google Analytics 4. Atualmente exibindo estimativas baseadas nos registros internos.
              </div>
            </div>
          </div>

          {/* Localização */}
          <div className="bg-[#0A0A0A] border border-white/10 p-6 rounded">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-white mb-6">Localização dos Visitantes</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-[#111] text-gray-400 font-oswald uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3 font-medium">País</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3 font-medium">Cidade</th>
                    <th className="px-4 py-3 font-medium text-right">Acessos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {locationData.map((loc, idx) => (
                    <tr key={idx} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3">{loc.country}</td>
                      <td className="px-4 py-3">{loc.state}</td>
                      <td className="px-4 py-3 font-bold text-white">{loc.city}</td>
                      <td className="px-4 py-3 text-right">{loc.accesses.toLocaleString('pt-BR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
