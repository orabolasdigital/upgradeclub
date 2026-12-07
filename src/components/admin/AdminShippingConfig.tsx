import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '../ui/Button';
import { Tabs } from '../ui/Tabs';
import { AdminHeader } from './ui/AdminHeader';
import { FloppyDisk, Plus, Trash, Copy, Pencil } from '@phosphor-icons/react';

const INITIAL_RATES = [
  { id: '5km', name: 'Até 5 km', ruleType: 'Distância', statusActive: true, pacActive: true, pacValue: 11, pacTime: '2 a 3 dias', sedexActive: true, sedexValue: 13, sedexTime: '1 dia', sedex10Active: true, sedex10Value: 20, sedex10Time: 'até 10h' },
  { id: '10km', name: 'Até 10 km', ruleType: 'Distância', statusActive: true, pacActive: true, pacValue: 11, pacTime: '2 a 3 dias', sedexActive: true, sedexValue: 14, sedexTime: '1 dia', sedex10Active: true, sedex10Value: 22, sedex10Time: 'até 10h' },
  { id: '30km', name: 'Até 30 km', ruleType: 'Distância', statusActive: true, pacActive: true, pacValue: 13, pacTime: '2 a 4 dias', sedexActive: true, sedexValue: 17, sedexTime: '1 a 2 dias', sedex10Active: true, sedex10Value: 25, sedex10Time: 'até 10h' },
  { id: '50km', name: 'Até 50 km', ruleType: 'Distância', statusActive: true, pacActive: true, pacValue: 14, pacTime: '3 a 4 dias', sedexActive: true, sedexValue: 19, sedexTime: '1 a 2 dias', sedex10Active: true, sedex10Value: 26, sedex10Time: 'até 10h' },
  { id: 'SP', name: 'São Paulo, SP', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 16, pacTime: '3 a 5 dias', sedexActive: true, sedexValue: 22, sedexTime: '1 a 2 dias', sedex10Active: true, sedex10Value: 29, sedex10Time: 'até 10h' },
  { id: 'AC', name: 'Acre, AC', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 46, pacTime: '8 a 12 dias', sedexActive: true, sedexValue: 83, sedexTime: '4 a 6 dias', sedex10Active: true, sedex10Value: 113, sedex10Time: 'sob consulta' },
  { id: 'AL', name: 'Alagoas, AL', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 35, pacTime: '7 a 10 dias', sedexActive: true, sedexValue: 56, sedexTime: '3 a 5 dias', sedex10Active: true, sedex10Value: 83, sedex10Time: 'sob consulta' },
  { id: 'AP', name: 'Amapá, AP', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 47, pacTime: '9 a 13 dias', sedexActive: true, sedexValue: 85, sedexTime: '4 a 7 dias', sedex10Active: true, sedex10Value: 113, sedex10Time: 'sob consulta' },
  { id: 'AM', name: 'Amazonas, AM', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 44, pacTime: '8 a 12 dias', sedexActive: true, sedexValue: 80, sedexTime: '4 a 6 dias', sedex10Active: true, sedex10Value: 107, sedex10Time: 'sob consulta' },
  { id: 'BA', name: 'Bahia, BA', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 29, pacTime: '6 a 9 dias', sedexActive: true, sedexValue: 46, sedexTime: '2 a 4 dias', sedex10Active: true, sedex10Value: 68, sedex10Time: 'sob consulta' },
  { id: 'CE', name: 'Ceará, CE', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 35, pacTime: '7 a 10 dias', sedexActive: true, sedexValue: 59, sedexTime: '3 a 5 dias', sedex10Active: true, sedex10Value: 86, sedex10Time: 'sob consulta' },
  { id: 'DF', name: 'Distrito Federal, DF', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 25, pacTime: '5 a 7 dias', sedexActive: true, sedexValue: 38, sedexTime: '2 a 3 dias', sedex10Active: true, sedex10Value: 56, sedex10Time: 'sob consulta' },
  { id: 'ES', name: 'Espírito Santo, ES', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 22, pacTime: '4 a 6 dias', sedexActive: true, sedexValue: 32, sedexTime: '1 a 3 dias', sedex10Active: true, sedex10Value: 47, sedex10Time: 'sob consulta' },
  { id: 'GO', name: 'Goiás, GO', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 26, pacTime: '5 a 7 dias', sedexActive: true, sedexValue: 40, sedexTime: '2 a 3 dias', sedex10Active: true, sedex10Value: 58, sedex10Time: 'sob consulta' },
  { id: 'MA', name: 'Maranhão, MA', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 38, pacTime: '8 a 11 dias', sedexActive: true, sedexValue: 65, sedexTime: '3 a 5 dias', sedex10Active: true, sedex10Value: 92, sedex10Time: 'sob consulta' },
  { id: 'MT', name: 'Mato Grosso, MT', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 31, pacTime: '6 a 9 dias', sedexActive: true, sedexValue: 49, sedexTime: '3 a 4 dias', sedex10Active: true, sedex10Value: 71, sedex10Time: 'sob consulta' },
  { id: 'MS', name: 'Mato Grosso do Sul, MS', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 25, pacTime: '5 a 7 dias', sedexActive: true, sedexValue: 37, sedexTime: '2 a 3 dias', sedex10Active: true, sedex10Value: 53, sedex10Time: 'sob consulta' },
  { id: 'MG', name: 'Minas Gerais, MG', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 19, pacTime: '4 a 6 dias', sedexActive: true, sedexValue: 26, sedexTime: '1 a 2 dias', sedex10Active: true, sedex10Value: 41, sedex10Time: 'sob consulta' },
  { id: 'PA', name: 'Pará, PA', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 41, pacTime: '8 a 12 dias', sedexActive: true, sedexValue: 71, sedexTime: '4 a 6 dias', sedex10Active: true, sedex10Value: 101, sedex10Time: 'sob consulta' },
  { id: 'PE', name: 'Pernambuco, PE', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 35, pacTime: '7 a 10 dias', sedexActive: true, sedexValue: 59, sedexTime: '3 a 5 dias', sedex10Active: true, sedex10Value: 86, sedex10Time: 'sob consulta' },
  { id: 'PI', name: 'Piauí, PI', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 38, pacTime: '8 a 11 dias', sedexActive: true, sedexValue: 64, sedexTime: '3 a 5 dias', sedex10Active: true, sedex10Value: 92, sedex10Time: 'sob consulta' },
  { id: 'RJ', name: 'Rio de Janeiro, RJ', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 19, pacTime: '4 a 5 dias', sedexActive: true, sedexValue: 26, sedexTime: '1 a 2 dias', sedex10Active: true, sedex10Value: 38, sedex10Time: 'sob consulta' },
  { id: 'RN', name: 'Rio Grande do Norte, RN', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 38, pacTime: '8 a 11 dias', sedexActive: true, sedexValue: 64, sedexTime: '3 a 5 dias', sedex10Active: true, sedex10Value: 92, sedex10Time: 'sob consulta' },
  { id: 'RS', name: 'Rio Grande do Sul, RS', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 23, pacTime: '5 a 7 dias', sedexActive: true, sedexValue: 35, sedexTime: '2 a 3 dias', sedex10Active: true, sedex10Value: 53, sedex10Time: 'sob consulta' },
  { id: 'RO', name: 'Rondônia, RO', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 43, pacTime: '8 a 12 dias', sedexActive: true, sedexValue: 77, sedexTime: '4 a 6 dias', sedex10Active: true, sedex10Value: 107, sedex10Time: 'sob consulta' },
  { id: 'RR', name: 'Roraima, RR', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 47, pacTime: '9 a 13 dias', sedexActive: true, sedexValue: 89, sedexTime: '5 a 7 dias', sedex10Active: true, sedex10Value: 119, sedex10Time: 'sob consulta' },
  { id: 'SC', name: 'Santa Catarina, SC', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 22, pacTime: '5 a 7 dias', sedexActive: true, sedexValue: 32, sedexTime: '2 a 3 dias', sedex10Active: true, sedex10Value: 47, sedex10Time: 'sob consulta' },
  { id: 'SE', name: 'Sergipe, SE', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 35, pacTime: '7 a 10 dias', sedexActive: true, sedexValue: 58, sedexTime: '3 a 5 dias', sedex10Active: true, sedex10Value: 83, sedex10Time: 'sob consulta' },
  { id: 'TO', name: 'Tocantins, TO', ruleType: 'Estado', statusActive: true, pacActive: true, pacValue: 34, pacTime: '7 a 10 dias', sedexActive: true, sedexValue: 53, sedexTime: '3 a 5 dias', sedex10Active: true, sedex10Value: 77, sedex10Time: 'sob consulta' },
  { id: 'INTL', name: 'Internacional', ruleType: 'Internacional', statusActive: true, pacActive: false, pacValue: 0, pacTime: '', sedexActive: false, sedexValue: 0, sedexTime: '', sedex10Active: false, sedex10Value: 0, sedex10Time: '', intlActive: true, intlValue: 150, intlTime: 'sob consulta'}
];

export function AdminShippingConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState('Frete');
  const [shipping, setShipping] = useState<any>({
    discount5kmEnabled: true,
    discount5kmValue: 5,
    free10kmEnabled: true,
    showSobConsulta: true,
    globalPacEnabled: true,
    globalSedexEnabled: true,
    globalSedex10Enabled: true,
    globalIntlEnabled: true,
    originZipCode: '',
    originAddress: '',
    rates: INITIAL_RATES
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const docRef = doc(db, 'system_settings', 'store_shipping');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.shipping) {
          // Merge to ensure backwards compatibility with old structure if any
          const mergedRates = data.shipping.rates && data.shipping.rates.length > 0 ? data.shipping.rates : INITIAL_RATES;
          // Ensure new fields exist on merged rates
          const cleanRates = mergedRates.map((r: any): any => ({
             ...r,
             ruleType: r.ruleType || (r.id === 'INTL' ? 'Internacional' : (r.name.includes('km') ? 'Distância' : 'Estado')),
             statusActive: r.statusActive ?? true,
             pacActive: r.pacActive ?? true,
             pacValue: Math.floor(r.pacValue || 0), // Round down
             sedexActive: r.sedexActive ?? true,
             sedexValue: Math.floor(r.sedexValue || 0), // Round down
             sedex10Active: r.sedex10Active ?? true,
             sedex10Value: Math.floor(r.sedex10Value || 0), // Round down
             intlActive: r.intlActive ?? true,
             intlValue: Math.floor(r.intlValue || 150),
             intlTime: r.intlTime || 'sob consulta'
          }));
          
          // Check if INTL exists, if not add it
          if (!cleanRates.some((r: any) => r.ruleType === 'Internacional')) {
              cleanRates.push(INITIAL_RATES.find(r => r.ruleType === 'Internacional'));
          }

          setShipping({
             discount5kmEnabled: data.shipping.discount5kmEnabled ?? true,
             discount5kmValue: data.shipping.discount5kmValue ?? 5,
             free10kmEnabled: data.shipping.free10kmEnabled ?? true,
             showSobConsulta: data.shipping.showSobConsulta ?? true,
             globalPacEnabled: data.shipping.globalPacEnabled ?? true,
             globalSedexEnabled: data.shipping.globalSedexEnabled ?? true,
             globalSedex10Enabled: data.shipping.globalSedex10Enabled ?? true,
             globalIntlEnabled: data.shipping.globalIntlEnabled ?? true,
             originZipCode: data.shipping.originZipCode ?? '',
             originAddress: data.shipping.originAddress ?? '',
             rates: cleanRates
          });
        }
      }
    } catch (error) {
      console.error('Error fetching shipping config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    
    // Ensure rounding down before saving
    const savedShipping = {
        ...shipping,
        rates: shipping.rates.map(r => ({
           ...r,
           pacValue: Math.floor(r.pacValue || 0),
           sedexValue: Math.floor(r.sedexValue || 0),
           sedex10Value: Math.floor(r.sedex10Value || 0),
           intlValue: Math.floor(r.intlValue || 0)
        }))
    };

    try {
      await setDoc(doc(db, 'system_settings', 'store_shipping'), { shipping: JSON.parse(JSON.stringify(savedShipping)) });
      setShipping(savedShipping);
      setMessage('✅ Configurações de Frete salvas!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('❌ Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  const [editingRate, setEditingRate] = useState<any | null>(null);

  const updateRate = (id: string, field: string, value: any) => {
     const newRates = shipping.rates.map(r => r.id === id ? { ...r, [field]: value } : r);
     setShipping({ ...shipping, rates: newRates });
  };

  const removeRate = (e: React.MouseEvent, id: string) => {
     e.stopPropagation();
     setShipping({ ...shipping, rates: shipping.rates.filter(r => r.id !== id) });
  };

  const handleAddRate = () => {
     const id = Math.random().toString(36).substring(7);
     const newRate = { 
         id, name: 'Nova Região', ruleType: 'Estado', statusActive: true, 
         pacActive: true, pacValue: 0, pacTime: '', 
         sedexActive: true, sedexValue: 0, sedexTime: '', 
         sedex10Active: true, sedex10Value: 0, sedex10Time: '',
         intlActive: false, intlValue: 0, intlTime: ''
     };
     setEditingRate(newRate);
  };
  
  const duplicateRate = (e: React.MouseEvent, rate: any) => {
      e.stopPropagation();
      const id = Math.random().toString(36).substring(7);
      setShipping({ 
        ...shipping, 
        rates: [...shipping.rates, { ...rate, id, name: rate.name + ' (Cópia)' }]
      });
  }

  const saveEditedRate = () => {
      if (!editingRate) return;
      const index = shipping.rates.findIndex(r => r.id === editingRate.id);
      let newRates = [...shipping.rates];
      if (index >= 0) {
          newRates[index] = editingRate;
      } else {
          newRates.push(editingRate);
      }
      setShipping({ ...shipping, rates: newRates });
      setEditingRate(null);
  };

  if (loading) return <div className="p-4 text-white">Carregando configurações...</div>;

  return (
    <div>
      <AdminHeader title="Frete" onBack={onBack} onSave={handleSave} saving={saving} />

      {message && (
        <div className={`p-4 mb-6 text-sm font-bold rounded ${message.includes('Erro') ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
          {message}
        </div>
      )}

      {/* Tabs */}
      <div className="shrink-0 custom-scrollbar pb-2 mb-6">
         <Tabs 
            activeTab={activeTab} 
            onChange={(val) => setActiveTab(val)} 
            tabs={[
              { id: 'Frete', label: 'FRETE' },
              { id: 'Configurações', label: 'CONFIGURAÇÕES (DESCONTOS E REGRAS)' }
            ]}
         />
      </div>

      {activeTab === 'Configurações' && (
      <div className="bg-[#050505] p-6 border border-white/10 mb-8 space-y-6">
        <h3 className="font-oswald text-xl text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Regras Base & Arredondamento</h3>
        <p className="text-gray-400 font-barlow text-sm mb-4">Nota: Todos os valores serão salvos sempre arredondados para baixo e sem casas decimais (Ex: R$ 11,34 vira R$ 11,00). O CEP de origem padrão é {shipping.originZipCode || "04018-000"} e o cálculo via CEP/distância tem prioridade.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Origem de Referência */}
          <div className="bg-[#111111] p-4 border border-white/10 rounded col-span-1 md:col-span-2 space-y-4">
            <h4 className="font-oswald text-sm text-white uppercase tracking-widest border-b border-white/5 pb-2">Endereço de Origem (Referência para cálculos)</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-oswald text-gray-400 uppercase mb-2">CEP Origem (Apenas números)</label>
                <input 
                  type="text" 
                  value={shipping.originZipCode || ''} 
                  onChange={e => setShipping({...shipping, originZipCode: e.target.value})} 
                  placeholder="Ex: 04018000" 
                  className="w-full bg-black border border-white/20 p-2.5 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm rounded"
                />
              </div>
              <div>
                <label className="block text-xs font-oswald text-gray-400 uppercase mb-2">Endereço Origem</label>
                <input 
                  type="text" 
                  value={shipping.originAddress || ''} 
                  onChange={e => setShipping({...shipping, originAddress: e.target.value})} 
                  placeholder="Ex: Av. Paulista, 1000 - São Paulo, SP" 
                  className="w-full bg-black border border-white/20 p-2.5 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm rounded"
                />
              </div>
            </div>
          </div>
          <div className="bg-[#111111] p-4 border border-white/10 rounded">
            <label className="block text-sm font-oswald text-white uppercase mb-2">Aplicar desconto local até 5 km?</label>
            <div className="flex items-center gap-4 mt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={shipping.discount5kmEnabled} onChange={() => setShipping({...shipping, discount5kmEnabled: true})} className="accent-[#d10a0a]" />
                <span className="text-gray-300 font-barlow text-sm">Sim</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={!shipping.discount5kmEnabled} onChange={() => setShipping({...shipping, discount5kmEnabled: false})} className="accent-[#d10a0a]" />
                <span className="text-gray-300 font-barlow text-sm">Não</span>
              </label>
            </div>
            {shipping.discount5kmEnabled && (
               <div className="mt-4 flex items-center gap-2">
                 <span className="text-sm font-barlow text-gray-400 uppercase">Desconto:</span>
                 <div className="flex border border-white/20 bg-black rounded items-center px-2">
                    <input type="number" value={shipping.discount5kmValue} onChange={e => setShipping({...shipping, discount5kmValue: Number(e.target.value)})} className="w-16 bg-transparent text-white p-1 outline-none text-right" />
                    <span className="text-gray-500 font-bold ml-1">%</span>
                 </div>
               </div>
            )}
            <p className="text-xs text-gray-500 mt-3 font-barlow">Aplica o desconto (ex: 5%) sobre o valor da modalidade escolhida no checkout para distâncias de até 5km.</p>
          </div>

          <div className="bg-[#111111] p-4 border border-white/10 rounded">
            <label className="block text-sm font-oswald text-white uppercase mb-2">Aplicar frete grátis até 10 km?</label>
            <div className="flex items-center gap-4 mt-2 mb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={shipping.free10kmEnabled} onChange={() => setShipping({...shipping, free10kmEnabled: true})} className="accent-[#d10a0a]" />
                <span className="text-gray-300 font-barlow text-sm">Sim</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={!shipping.free10kmEnabled} onChange={() => setShipping({...shipping, free10kmEnabled: false})} className="accent-[#d10a0a]" />
                <span className="text-gray-300 font-barlow text-sm">Não</span>
              </label>
            </div>
            <p className="text-xs text-gray-500 mt-2 font-barlow">Prioriza e exibe "Frete Grátis, entrega local" caso a distância no checkout fique entre o raio do primeiro desconto e 10km.</p>
          </div>
          
          <div className="bg-[#111111] p-4 border border-white/10 rounded">
            <label className="block text-sm font-oswald text-white uppercase mb-2">Exibir modalidades sob consulta no checkout?</label>
            <div className="flex items-center gap-4 mt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={shipping.showSobConsulta} onChange={() => setShipping({...shipping, showSobConsulta: true})} className="accent-[#d10a0a]" />
                <span className="text-gray-300 font-barlow text-sm">Sim</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={!shipping.showSobConsulta} onChange={() => setShipping({...shipping, showSobConsulta: false})} className="accent-[#d10a0a]" />
                <span className="text-gray-300 font-barlow text-sm">Não (ocultar)</span>
              </label>
            </div>
            <p className="text-xs text-gray-500 mt-3 font-barlow">Se NÃO, modalidades com o prazo configurado estritamente como "sob consulta" serão ocultadas no checkout do cliente.</p>
          </div>

          <div className="bg-[#111111] p-4 border border-white/10 rounded">
            <label className="block text-sm font-oswald text-white uppercase mb-2">Ativar / Desativar Modalidades Globais</label>
            <div className="flex flex-col gap-3 mt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={shipping.globalPacEnabled} onChange={(e) => setShipping({...shipping, globalPacEnabled: e.target.checked})} className="accent-[#d10a0a]" />
                <span className="text-gray-300 font-barlow text-sm">Ativar Encomenda Normal (PAC) Site Todo</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={shipping.globalSedexEnabled} onChange={(e) => setShipping({...shipping, globalSedexEnabled: e.target.checked})} className="accent-[#d10a0a]" />
                <span className="text-gray-300 font-barlow text-sm">Ativar Entrega Expressa (Sedex) Site Todo</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={shipping.globalSedex10Enabled} onChange={(e) => setShipping({...shipping, globalSedex10Enabled: e.target.checked})} className="accent-[#d10a0a]" />
                <span className="text-gray-300 font-barlow text-sm">Ativar Expressa Super Rápida (Sedex 10) Site Todo</span>
              </label>
            </div>
            <p className="text-xs text-gray-500 mt-3 font-barlow">Se desativado aqui, a modalidade não aparecerá na loja indepentemente do que estiver configurado para a região.</p>
          </div>
        </div>
      </div>
      )}

      {activeTab === 'Frete' && (
      <div>
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-4 mt-2 border-b border-white/10 pb-2">
           <h3 className="font-oswald text-xl text-white uppercase tracking-wider">
              Tabela de Modalidades
           </h3>
           <div className="flex flex-wrap gap-2">
              <Button onClick={() => setShipping({...shipping, rates: INITIAL_RATES})} className="flex items-center gap-2 px-3 py-1 bg-transparent hover:bg-white/10 border border-white/20 hover:border-white text-xs text-white">
                 Resetar Padrão
              </Button>
              <Button onClick={handleAddRate} className="flex items-center gap-2 px-4 py-2 !bg-[#d10a0a] hover:!bg-[#b00808] !text-white !font-bold no-neon border-[#d10a0a] text-xs">
                 <Plus size={16} /> Nova Região
              </Button>
           </div>
        </div>
        
        <div className="overflow-x-auto overflow-y-auto max-h-[70vh] border border-white/10 rounded">
           <table className="w-full min-w-[1200px] text-left text-sm text-gray-300 font-barlow relative">
             <thead className="text-xs font-oswald uppercase bg-[#111] text-gray-400 border-b border-white/10 sticky top-0 z-20 shadow-md">
                <tr>
                   <th className="px-3 py-3 w-48 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('name')}>
                       Localização / Ref <span className={sortConfig?.key === 'name' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'name' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                   </th>
                   <th className="px-3 py-3 cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('ruleType')}>
                       Tipo & Status <span className={sortConfig?.key === 'ruleType' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'ruleType' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                   </th>
                   <th className="px-3 py-3 text-center border-l border-white/5 bg-[#1a1a1a] cursor-pointer select-none hover:text-white sticky top-0 z-10" onClick={() => requestSort('pacValue')}>
                       PAC (Ativo | R$ | Prazo) <span className={sortConfig?.key === 'pacValue' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'pacValue' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                   </th>
                   <th className="px-3 py-3 text-center border-l border-white/5 bg-[#1f1f1f] cursor-pointer select-none hover:text-white sticky top-0 z-10" onClick={() => requestSort('sedexValue')}>
                       SEDEX (Ativo | R$ | Prazo) <span className={sortConfig?.key === 'sedexValue' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'sedexValue' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                   </th>
                   <th className="px-3 py-3 text-center border-l border-white/5 bg-[#262626] cursor-pointer select-none hover:text-white sticky top-0 z-10" onClick={() => requestSort('sedex10Value')}>
                       SEDEX 10 (Ativo | R$ | Prazo) <span className={sortConfig?.key === 'sedex10Value' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'sedex10Value' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                   </th>
                   <th className="px-3 py-3 text-center border-l border-white/5 bg-[#111111] sticky top-0 z-10">Ações</th>
                 </tr>
              </thead>
              <tbody>
                 {(() => {
                   let sortedRates = [...shipping.rates];
                   if (sortConfig) {
                       sortedRates.sort((a, b) => {
                           const key = sortConfig.key as keyof typeof a;
                           let aVal = a[key];
                           let bVal = b[key];
                           if (typeof aVal === 'string' && typeof bVal === 'string') {
                               aVal = aVal.toLowerCase();
                               bVal = bVal.toLowerCase();
                           }
                           if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
                           if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
                           return 0;
                       });
                   }
                   return sortedRates.map(rate => (
                   <tr key={rate.id} onClick={() => setEditingRate({...rate})} className="border-b border-white/5 hover:bg-white/5 cursor-pointer">
                      <td className="px-3 py-3 font-bold font-oswald uppercase">{rate.name}</td>
                      <td className="px-3 py-3 flex gap-2 flex-col">
                        <span className="text-white text-xs bg-white/10 px-2 py-1 rounded inline-block w-fit">{rate.ruleType}</span>
                        <span className={`text-xs ${rate.statusActive ? 'text-green-400' : 'text-red-400'}`}>{rate.statusActive ? 'Ativa' : 'Inativa'}</span>
                      </td>
                      
                      {rate.ruleType === 'Internacional' ? (
                          <td colSpan={3} className="px-3 py-3 border-l border-white/5 bg-[#1a1a1a]/50 text-center">
                             <div className="flex items-center justify-center gap-6">
                                <span className={`text-xs uppercase font-oswald ${rate.intlActive ? 'text-green-400' : 'text-gray-500'}`}>{rate.intlActive ? 'Ativo' : 'Inativo'}</span>
                                <span className="text-white">R$ {rate.intlValue}</span>
                                <span className="text-gray-400 text-xs text-center">{rate.intlTime || 'N/A'}</span>
                             </div>
                             <p className="text-xs text-white mt-2 font-oswald uppercase tracking-widest">Modalidade: Envio Internacional</p>
                          </td>
                      ) : (
                         <>
                            <td className="px-3 py-3 border-l border-white/5 bg-[#1a1a1a]/50">
                               <div className="flex flex-col items-center justify-center gap-1">
                                  <span className={`text-xs uppercase font-oswald ${rate.pacActive ? 'text-green-400' : 'text-gray-500'}`}>{rate.pacActive ? 'Ativo' : 'Inativo'}</span>
                                  {rate.pacActive && <span className="text-white">R$ {rate.pacValue}</span>}
                                  {rate.pacActive && <span className="text-gray-400 text-xs text-center">{rate.pacTime || 'N/A'}</span>}
                               </div>
                            </td>
                            <td className="px-3 py-3 border-l border-white/5 bg-[#1f1f1f]/50">
                               <div className="flex flex-col items-center justify-center gap-1">
                                  <span className={`text-xs uppercase font-oswald ${rate.sedexActive ? 'text-green-400' : 'text-gray-500'}`}>{rate.sedexActive ? 'Ativo' : 'Inativo'}</span>
                                  {rate.sedexActive && <span className="text-white">R$ {rate.sedexValue}</span>}
                                  {rate.sedexActive && <span className="text-gray-400 text-xs text-center">{rate.sedexTime || 'N/A'}</span>}
                               </div>
                            </td>
                            <td className="px-3 py-3 border-l border-white/5 bg-[#262626]/50">
                               <div className="flex flex-col items-center justify-center gap-1">
                                  <span className={`text-xs uppercase font-oswald ${rate.sedex10Active ? 'text-green-400' : 'text-gray-500'}`}>{rate.sedex10Active ? 'Ativo' : 'Inativo'}</span>
                                  {rate.sedex10Active && <span className="text-white">R$ {rate.sedex10Value}</span>}
                                  {rate.sedex10Active && <span className="text-gray-400 text-xs text-center">{rate.sedex10Time || 'N/A'}</span>}
                               </div>
                            </td>
                         </>
                      )}
                      
                      <td className="px-3 py-3 border-l border-white/5 bg-[#111111]/50 text-center">
                         <div className="flex items-center justify-center gap-2">
                            <button onClick={() => setEditingRate({...rate})} className="text-gray-400 hover:text-white p-1 rounded transition-colors" title="Editar"><Pencil size={18}/></button>
                             <button onClick={(e) => duplicateRate(e, rate)} className="text-gray-400 hover:text-white p-1 rounded transition-colors" title="Duplicar"><Copy size={18}/></button>
                            <button onClick={(e) => removeRate(e, rate.id)} className="text-red-500 hover:text-red-400 p-1 rounded transition-colors" title="Excluir"><Trash size={18}/></button>
                         </div>
                      </td>
                   </tr>
                   ));
                })()}
             </tbody>
           </table>
           <div className="p-3 bg-[#0a0a0a] border-t border-white/10">
              <button 
                 onClick={handleAddRate} 
                 className="flex items-center justify-center w-full py-2 gap-2 text-white hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] font-oswald uppercase tracking-widest text-xs transition-colors rounded border border-[#d10a0a]/20"
              >
                 <Plus size={16} /> Adicionar Nova Região
              </button>
           </div>
        </div>

      </div>
      )}

      {editingRate && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-[100%] md:w-[600px] h-full bg-[#0A0A0A] border-l border-white/10 shadow-2xl flex flex-col animate-[slideInRight_0.3s_ease-out] overflow-hidden">
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-[#0A0A0A] shrink-0">
               <h2 className="font-oswald text-2xl text-white uppercase">Editar Região</h2>
               <div className="flex gap-2">
                  <button 
                     onClick={() => setEditingRate(null)} 
                     className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded transition-colors font-oswald text-sm uppercase tracking-widest animate-fade-in"
                  >
                     Fechar
                  </button>
                  <button 
                     onClick={saveEditedRate} 
                     className="px-3 py-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold rounded transition-colors font-oswald text-sm uppercase tracking-widest shadow-[0_0_15px_rgba(209,10,10,0.3)] animate-fade-in"
                  >
                     Salvar
                  </button>
               </div>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 custom-scrollbar flex flex-col gap-6 pb-6">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Localização / Ref</label>
                     <input type="text" className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" value={editingRate.name} onChange={(e) => setEditingRate({...editingRate, name: e.target.value})} />
                  </div>
                  <div className="flex flex-col gap-2">
                     <label className="text-sm uppercase tracking-widest text-[#d10a0a] font-oswald">Tipo de Regra</label>
                     <select className="bg-black border border-white/20 p-3 text-white font-barlow outline-none focus:border-[#d10a0a]" value={editingRate.ruleType} onChange={(e) => setEditingRate({...editingRate, ruleType: e.target.value})}>
                        <option value="Distância">Distância</option>
                        <option value="Estado">Estado</option>
                        <option value="Internacional">Internacional</option>
                        <option value="Manual">Manual</option>
                     </select>
                  </div>
               </div>
               
               <label className="flex items-center gap-2 cursor-pointer w-fit">
                  <input type="checkbox" checked={editingRate.statusActive} onChange={(e) => setEditingRate({...editingRate, statusActive: e.target.checked})} className="accent-[#d10a0a]" />
                  <span className="text-white uppercase font-oswald">Região Ativa</span>
               </label>

               {editingRate.ruleType === 'Internacional' ? (
                  <div className="bg-[#111] border border-white/10 p-4 space-y-4 rounded">
                     <h4 className="font-oswald text-[#d10a0a] uppercase">Internacional</h4>
                     <label className="flex items-center gap-2 cursor-pointer w-fit">
                        <input type="checkbox" checked={editingRate.intlActive} onChange={(e) => setEditingRate({...editingRate, intlActive: e.target.checked})} className="accent-[#d10a0a]" />
                        <span className="text-white">Ativar Modalidade</span>
                     </label>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-2">
                           <label className="text-xs uppercase text-gray-500">Valor (R$)</label>
                           <input type="number" step="0.01" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" value={editingRate.intlValue} onChange={(e) => setEditingRate({...editingRate, intlValue: Number(e.target.value)})} />
                        </div>
                        <div className="flex flex-col gap-2">
                           <label className="text-xs uppercase text-gray-500">Prazo</label>
                           <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" placeholder="Ex: 5 a 10 dias" value={editingRate.intlTime} onChange={(e) => setEditingRate({...editingRate, intlTime: e.target.value})} />
                        </div>
                     </div>
                  </div>
               ) : (
                  <div className="space-y-6">
                     <div className="bg-[#111] border border-white/10 p-4 space-y-4 rounded">
                        <h4 className="font-oswald text-[#d10a0a] uppercase">PAC</h4>
                        <label className="flex items-center gap-2 cursor-pointer w-fit">
                           <input type="checkbox" checked={editingRate.pacActive} onChange={(e) => setEditingRate({...editingRate, pacActive: e.target.checked})} className="accent-[#d10a0a]" />
                           <span className="text-white">Ativar PAC</span>
                        </label>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase text-gray-500">Valor (R$)</label>
                              <input type="number" step="0.01" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" disabled={!editingRate.pacActive} value={editingRate.pacValue} onChange={(e) => setEditingRate({...editingRate, pacValue: Number(e.target.value)})} />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase text-gray-500">Prazo</label>
                              <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" disabled={!editingRate.pacActive} placeholder="Ex: Até 5 dias" value={editingRate.pacTime} onChange={(e) => setEditingRate({...editingRate, pacTime: e.target.value})} />
                           </div>
                        </div>
                     </div>

                     <div className="bg-[#111] border border-white/10 p-4 space-y-4 rounded">
                        <h4 className="font-oswald text-[#d10a0a] uppercase">SEDEX</h4>
                        <label className="flex items-center gap-2 cursor-pointer w-fit">
                           <input type="checkbox" checked={editingRate.sedexActive} onChange={(e) => setEditingRate({...editingRate, sedexActive: e.target.checked})} className="accent-[#d10a0a]" />
                           <span className="text-white">Ativar SEDEX</span>
                        </label>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase text-gray-500">Valor (R$)</label>
                              <input type="number" step="0.01" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" disabled={!editingRate.sedexActive} value={editingRate.sedexValue} onChange={(e) => setEditingRate({...editingRate, sedexValue: Number(e.target.value)})} />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase text-gray-500">Prazo</label>
                              <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" disabled={!editingRate.sedexActive} placeholder="Ex: 1 dia útil" value={editingRate.sedexTime} onChange={(e) => setEditingRate({...editingRate, sedexTime: e.target.value})} />
                           </div>
                        </div>
                     </div>

                     <div className="bg-[#111] border border-white/10 p-4 space-y-4 rounded">
                        <h4 className="font-oswald text-[#d10a0a] uppercase">SEDEX 10</h4>
                        <label className="flex items-center gap-2 cursor-pointer w-fit">
                           <input type="checkbox" checked={editingRate.sedex10Active} onChange={(e) => setEditingRate({...editingRate, sedex10Active: e.target.checked})} className="accent-[#d10a0a]" />
                           <span className="text-white">Ativar SEDEX 10</span>
                        </label>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase text-gray-500">Valor (R$)</label>
                              <input type="number" step="0.01" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" disabled={!editingRate.sedex10Active} value={editingRate.sedex10Value} onChange={(e) => setEditingRate({...editingRate, sedex10Value: Number(e.target.value)})} />
                           </div>
                           <div className="flex flex-col gap-2">
                              <label className="text-xs uppercase text-gray-500">Prazo</label>
                              <input type="text" className="bg-black border border-white/20 p-2 text-white font-barlow focus:border-[#d10a0a] outline-none" disabled={!editingRate.sedex10Active} placeholder="Ex: Até 10h" value={editingRate.sedex10Time} onChange={(e) => setEditingRate({...editingRate, sedex10Time: e.target.value})} />
                           </div>
                        </div>
                     </div>
                  </div>
               )}
            </div>
            
            <div className="p-6 border-t border-white/10 bg-[#0A0A0A] flex gap-4 sticky bottom-0 z-10">
                <button 
                  type="button" 
                  onClick={() => setEditingRate(null)} 
                  className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm font-bold"
                >
                   Fechar
                </button>
                <button 
                   type="button" 
                   onClick={saveEditedRate} 
                   className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold font-oswald uppercase py-3 rounded transition-colors text-sm shadow-[0_0_15px_rgba(209,10,10,0.3)]"
                >
                   Salvar
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
