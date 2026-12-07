import React, { useState, useEffect } from 'react';
import { AutomationsDashboard } from './automations/AutomationsDashboard';
import { AutomationsSettings } from './automations/AutomationsSettings';
import { AutomationsFlowEditor } from './automations/AutomationsFlowEditor';
import { Tabs } from '../ui/Tabs';
import { AdminHeader } from './ui/AdminHeader';
import { db } from '../../lib/firebase';
import { collection, getDocs, doc, setDoc, getDoc } from 'firebase/firestore';

const TABS = [
  'Dashboard', 'Notificações', 'Eventos', 'Agendamentos', 'Loja', 'Balcão', 
  'Membros', 'Modelos', 'Configurações'
];

export type FlowItem = { 
  id: string; 
  name: string; 
  trigger: string; 
  time: string; 
  recipient: string; 
  icon: string; 
  active: boolean;
};

export const FLOWS_MOCK: Record<string, FlowItem[]> = {
  'Notificações': [
    { id: 'n_ingresso', name: '[Upgrade Club] NOVO INGRESSO COMPRADO!', trigger: 'Pagamento de ingresso antecipado confirmado/aprovado', time: 'Imediato', recipient: 'Clube Oficial', icon: 'ticket', active: true },
    { id: 'n_agendamento', name: '[Upgrade Club] NOVO AGENDAMENTO!', trigger: 'Formulário enviado (Locação, Massagem, Barbearia)', time: 'Imediato', recipient: 'Clube Oficial', icon: 'calendar-plus', active: true },
    { id: 'n_whatsapp', name: '[Upgrade Club] NOVO WHATSAPP!', trigger: 'Formulário do pop-up de WhatsApp preenchido', time: 'Imediato', recipient: 'Clube Oficial', icon: 'whatsapp-logo', active: true },
  ],
  'Eventos': [
    { id: 'ev_interesse', name: '[Upgrade Club] INTERESSE EVENTO', trigger: 'Iniciou processo de compra com e-mail, sem aprovação', time: '1 hora', recipient: 'E-mail do Cliente', icon: 'cursor-click', active: true },
    { id: 'ev_aprovada', name: '[Upgrade Club] INGRESSO COMPRADO', trigger: 'Pagamento aprovado', time: 'Imediato', recipient: 'E-mail do Cliente', icon: 'check-circle', active: true },
    { id: 'ev_abertura', name: '[Upgrade Club] ABERTURA EVENTO', trigger: 'Possui ingresso/cadastro relacionado ao evento', time: '1 hora antes', recipient: 'E-mail do Cliente', icon: 'door-open', active: true },
    { id: 'ev_mudanca', name: '[Upgrade Club] MUDANÇA EVENTO', trigger: 'Alteração relevante (data, horário, local, cancelamento)', time: 'Imediato', recipient: 'Pessoas impactadas', icon: 'warning', active: true },
    { id: 'ev_avaliacao', name: '[Upgrade Club] AVALIAÇÃO EVENTO', trigger: 'Cliente relacionado ao evento ocorrido', time: '10 horas após o fim', recipient: 'E-mail do Cliente', icon: 'star', active: true },
    { id: 'ev_sabado', name: '[Upgrade Club] DIVULGAÇÃO EVENTO DE SÁBADO', trigger: 'Todo sábado às 17:00 (America/Sao_Paulo)', time: 'Sábado 17:00', recipient: 'Lote Rotativo de 400 Contatos (Sem repetição)', icon: 'calendar-star', active: true },
  ],
  'Agendamentos': [
    { id: 'age_solicita', name: '[Upgrade Club] SOLICITAÇÃO AGENDAMENTO', trigger: 'Envio do formulário (Locação, Massagem, Barbearia)', time: 'Imediato', recipient: 'E-mail do Cliente', icon: 'envelope', active: true },
    { id: 'age_confirma', name: '[Upgrade Club] CONFIRMAÇÃO AGENDAMENTO', trigger: 'Agendamento confirmado / Lembrete', time: 'Imediato + 1h antes', recipient: 'E-mail do Cliente', icon: 'calendar-check', active: true },
    { id: 'age_avaliacao', name: '[Upgrade Club] AVALIAÇÃO AGENDAMENTO', trigger: 'Atendimento realizado', time: '10 horas após o fim', recipient: 'E-mail do Cliente', icon: 'star', active: true },
  ],
  'Loja': [
    { id: 'loj_abandono', name: '[Upgrade Club] INTERESSE PRODUTO', trigger: 'Iniciou compra com e-mail, sem aprovação', time: '1 hora', recipient: 'E-mail do Cliente', icon: 'shopping-cart', active: true },
    { id: 'loj_aprovada', name: '[Upgrade Club] PRODUTO COMPRADO', trigger: 'Pagamento confirmado', time: 'Imediato', recipient: 'E-mail do Cliente', icon: 'shopping-bag', active: true },
    { id: 'loj_avaliacao', name: '[Upgrade Club] AVALIAÇÃO PRODUTO', trigger: 'Compra concluída (após entrega/retirada)', time: '10 horas após entrega', recipient: 'E-mail do Cliente', icon: 'star', active: true },
  ],
  'Balcão': [
    { id: 'pdv_cadastro', name: '[Upgrade Club] CADASTRO NOVO', trigger: 'Primeiro cadastro real pelo PDV', time: 'Imediato', recipient: 'E-mail do Cliente', icon: 'user-plus', active: true },
    { id: 'pdv_fechamento', name: '[Upgrade Club] FECHAMENTO CLIENTE', trigger: 'Comanda finalizada e paga', time: 'Imediato', recipient: 'E-mail do Cliente', icon: 'receipt', active: true },
    { id: 'pdv_fatura', name: '[Upgrade Club] FECHAMENTO EVENTO', trigger: 'Fechamento oficial do caixa/evento', time: 'Imediato', recipient: 'Clube Oficial + CC: Anderson', icon: 'chart-bar', active: true },
    { id: 'pdv_estoque', name: '[Upgrade Club] FECHAMENTO ESTOQUE', trigger: 'Fechamento/conferência de estoque', time: 'Imediato', recipient: 'Clube Oficial', icon: 'warning-octagon', active: true },
  ],
  'Membros': [
    { id: 'promo_replay', name: '[Upgrade Club] PROMOÇÃO REPLAY (VIP SEGUNDA)', trigger: 'Compra de ingresso (site ou balcão) para Sexta, Sábado ou Domingo', time: 'Imediato', recipient: 'E-mail do Membro', icon: 'arrows-clockwise', active: true },
    { id: 'mem_inscricao', name: '[Upgrade Club] INSCRIÇÃO', trigger: 'Primeiro cadastro em qualquer formulário ou PDV', time: 'Imediato', recipient: 'E-mail do Membro', icon: 'users', active: true },
    { id: 'vou_cadastro', name: '[Upgrade Club] VOUCHER CADASTRADO', trigger: 'Voucher 1ª vez / R$30 criado com sucesso', time: 'Imediato', recipient: 'E-mail do Cliente', icon: 'ticket', active: true },
    { id: 'vou_vence', name: '[Upgrade Club] VOUCHER VENCIMENTO', trigger: 'Voucher ativo no último dia de validade', time: 'No último dia', recipient: 'E-mail do Cliente', icon: 'clock', active: true },
    { id: 'mem_bonus', name: '[Upgrade Club] PONTUAÇÃO STATUS', trigger: 'Atualização relevante de pontuação / fidelidade', time: 'Imediato', recipient: 'E-mail do Membro', icon: 'medal', active: true },
    { id: 'not_resgate_vip', name: '[Upgrade Club] PONTUAÇÃO RESGATE', trigger: 'Conquista de benefício/VIP resgatável', time: 'Imediato', recipient: 'E-mail do Membro', icon: 'star', active: true },
    { id: 'not_news', name: '[Upgrade Club] PROGRAMAÇÃO SEMANAL', trigger: 'Toda terça-feira às 09:00 (America/Sao_Paulo)', time: 'Terça 09:00', recipient: 'Top 300 Membros Ativos', icon: 'newspaper', active: true },
  ]
};

export function AdminEmailFlowsConfig({ onBack }: { onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<string>('Dashboard');
  const [editingFlow, setEditingFlow] = useState<{id: string, name: string} | null>(null);

  if (editingFlow) {
    return <AutomationsFlowEditor flowId={editingFlow.id} flowName={editingFlow.name} onBack={() => setEditingFlow(null)} />;
  }

  return (
    <div>
      <AdminHeader title="Automações de E-mail" onBack={onBack} />

      {/* Tabs */}
      <div className="shrink-0 custom-scrollbar pb-2 mb-6">
         <Tabs 
            activeTab={activeTab} 
            onChange={(val) => setActiveTab(val)} 
            tabs={TABS.map(t => ({ id: t, label: t.toUpperCase() }))}
         />
      </div>

      {/* Content Rendering */}
      <div>
         {activeTab === 'Dashboard' && <AutomationsDashboard />}
         
         {activeTab === 'Configurações' && <AutomationsSettings />}
         
         {(activeTab === 'Notificações' || activeTab === 'Eventos' || activeTab === 'Agendamentos' || activeTab === 'Loja' || activeTab === 'Balcão' || activeTab === 'Membros') && (
            <FlowCategoryList category={activeTab} flows={FLOWS_MOCK[activeTab] || []} onEdit={(id, name) => setEditingFlow({id, name})} />
         )}

         {activeTab === 'Modelos' && (
            <div className="space-y-6">
               <div className="bg-[#0A0A0A] border border-white/10 p-6 flex items-center justify-between">
                  <div>
                    <h3 className="font-oswald uppercase text-white tracking-widest text-xl mb-1">Biblioteca de Modelos Oficiais</h3>
                    <p className="text-gray-400 font-barlow text-sm">Estrutura visual dos 24 fluxos oficiais do Upgrade Club. Edite o visual e conteúdo de cada template.</p>
                  </div>
                  <div className="w-12 h-12 rounded bg-white/5 flex items-center justify-center text-[#d10a0a]">
                     <i className="ph ph-paint-brush-broad text-2xl"></i>
                  </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(FLOWS_MOCK).flatMap(([category, flows]) => 
                     flows.map(f => (
                        <div key={`model_${f.id}`} className="bg-black/50 border border-white/10 p-5 hover:border-[#d10a0a] group transition-colors">
                           <div className="flex items-center gap-3 mb-4">
                              <i className={`ph ph-${f.icon} text-2xl text-gray-400 group-hover:text-[#d10a0a] transition-colors`}></i>
                              <div>
                                 <h4 className="font-oswald text-white uppercase tracking-widest text-sm">{f.name}</h4>
                                 <p className="font-barlow text-[10px] text-gray-500 uppercase">{category}</p>
                              </div>
                           </div>
                           <div className="h-24 bg-[#111] border border-white/5 rounded relative overflow-hidden mb-4 opacity-50 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2">
                              <div className="w-8 h-2 bg-white/20 mb-2"></div>
                              <div className="w-16 h-2 bg-[#d10a0a]/50 mb-1"></div>
                              <div className="w-20 h-1 bg-white/10 mb-1"></div>
                              <div className="w-20 h-1 bg-white/10 mb-2"></div>
                              <div className="w-12 h-3 bg-[#d10a0a] mt-1"></div>
                           </div>
                           <button onClick={() => setEditingFlow({id: f.id, name: `${category} > ${f.name} (Modelo)`})} className="w-full py-2 bg-white/5 hover:bg-[#d10a0a] hover:text-white transition-colors font-oswald uppercase tracking-widest text-xs border border-white/10 hover:border-[#d10a0a] flex items-center justify-center gap-2">
                              <i className="ph ph-paint-brush"></i> Editar Visual Padrão
                           </button>
                        </div>
                     ))
                  )}
               </div>
            </div>
         )}
      </div>

    </div>
  );
}

function FlowCategoryList({ category, flows = [], hideTitle = false, onEdit }: { category: string, flows: FlowItem[], hideTitle?: boolean, onEdit: (id: string, name: string) => void }) {
  const [metrics, setMetrics] = useState<Record<string, { count: number, lastSent: string, lastError?: string, active: boolean }>>({});

  useEffect(() => {
    const loadMetrics = async () => {
      try {
        const snap = await getDocs(collection(db, 'automation_logs'));
        const counts: Record<string, { count: number, lastSent: string, lastError?: string, active: boolean }> = {};
        
        // Defaults
        flows.forEach(f => {
          counts[f.id] = { count: 0, lastSent: 'Nunca disparado', active: true };
        });

        // Check settings in email_flows
        for (const f of flows) {
          try {
            const flowDoc = await getDoc(doc(db, 'email_flows', f.id));
            if (flowDoc.exists()) {
              const d = flowDoc.data();
              if (d.active !== undefined) counts[f.id].active = d.active;
            }
          } catch (e) {}
        }

        snap.docs.forEach(d => {
          const data = d.data();
          const fId = data.flowId || data.automationId;
          if (counts[fId]) {
            counts[fId].count++;
            const t = data.timestamp || data.createdAt || data.dataHora;
            if (t && (counts[fId].lastSent === 'Nunca disparado' || new Date(t) > new Date(counts[fId].lastSent))) {
              counts[fId].lastSent = new Date(t).toLocaleString('pt-BR');
            }
            if (data.status === 'failed' || data.error || data.erro) {
              counts[fId].lastError = data.error || data.erro || 'Falha no disparo';
            }
          }
        });

        setMetrics(counts);
      } catch (err) {
        console.error("Erro ao carregar métricas das automações:", err);
      }
    };
    loadMetrics();
  }, [category, flows]);

  const toggleFlowActive = async (flowId: string, currentActive: boolean) => {
    const newActive = !currentActive;
    setMetrics(prev => ({
      ...prev,
      [flowId]: { ...prev[flowId], active: newActive }
    }));
    try {
      await setDoc(doc(db, 'email_flows', flowId), { active: newActive, updatedAt: new Date().toISOString() }, { merge: true });
    } catch (e) {
      console.error("Erro ao alternar status do fluxo:", e);
    }
  };

  if (!flows.length) return null;

  return (
    <div>
       {!hideTitle && (
         <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-2">
            <h3 className="font-oswald text-[#d10a0a] uppercase tracking-widest text-xl">{category}</h3>
            <span className="font-barlow text-xs text-gray-400 font-semibold">{flows.length} automações configuradas</span>
         </div>
       )}
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {flows.map(f => {
             const m = metrics[f.id] || { count: 0, lastSent: 'Carregando...', active: true };
             const isActive = m.active !== undefined ? m.active : true;

             return (
               <div key={f.id} className={`bg-[#0A0A0A] border ${isActive ? 'border-white/10 hover:border-[#d10a0a]' : 'border-white/5 opacity-70'} p-5 group transition-all flex flex-col justify-between rounded-lg shadow-md`}>
                  <div>
                     <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center text-white group-hover:text-[#d10a0a] transition-colors">
                          <i className={`ph ph-${f.icon} text-xl`}></i>
                        </div>
                        <div className="flex items-center gap-2">
                           <span className={`text-[10px] font-oswald uppercase tracking-widest font-bold ${isActive ? 'text-green-400' : 'text-gray-500'}`}>
                              {isActive ? 'Ativo' : 'Inativo'}
                           </span>
                           <div 
                              onClick={() => toggleFlowActive(f.id, isActive)}
                              className={`w-8 h-4 rounded-full relative cursor-pointer transition-colors ${isActive ? 'bg-green-500/30' : 'bg-gray-700'}`}
                           >
                              <div className={`w-4 h-4 rounded-full absolute transition-all ${isActive ? 'bg-green-500 right-0' : 'bg-gray-400 left-0'}`}></div>
                           </div>
                        </div>
                     </div>

                     <h4 className="font-oswald text-white uppercase tracking-wider text-base font-bold mb-2">{f.name}</h4>
                     
                     <div className="space-y-1.5 font-barlow text-xs text-gray-400 mb-4 bg-black/40 p-3 rounded border border-white/5">
                        <div><strong className="text-gray-300 font-oswald uppercase text-[10px] tracking-wider block">Gatilho:</strong> {f.trigger}</div>
                        <div><strong className="text-gray-300 font-oswald uppercase text-[10px] tracking-wider block">Tempo:</strong> {f.time}</div>
                        <div><strong className="text-gray-300 font-oswald uppercase text-[10px] tracking-wider block">Destinatário:</strong> <span className="text-[#d10a0a]">{f.recipient}</span></div>
                     </div>

                     <div className="grid grid-cols-2 gap-2 text-[11px] font-barlow text-gray-400 border-t border-white/5 pt-2 mb-4">
                        <div>
                           <span className="text-[9px] uppercase tracking-widest text-gray-500 block font-oswald">Disparos:</span>
                           <strong className="text-white text-xs">{m.count}</strong>
                        </div>
                        <div>
                           <span className="text-[9px] uppercase tracking-widest text-gray-500 block font-oswald">Último Disparo:</span>
                           <strong className="text-white text-[10px] truncate block">{m.lastSent}</strong>
                        </div>
                     </div>

                     {m.lastError && (
                        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-[10px] p-2 rounded mb-3 font-barlow">
                           ⚠️ {m.lastError}
                        </div>
                     )}
                  </div>

                  <div className="mt-auto pt-3 border-t border-white/5 flex justify-between items-center">
                     <button onClick={() => onEdit(f.id, `${category} > ${f.name}`)} className="text-xs font-oswald uppercase tracking-widest text-gray-300 hover:text-[#d10a0a] transition-colors flex items-center gap-1">
                        <i className="ph ph-sliders"></i> Visualizar & Configurar
                     </button>
                     <button onClick={() => onEdit(f.id, `${category} > ${f.name} (Visual)`)} className="text-xs font-oswald uppercase tracking-widest text-gray-300 hover:text-[#d10a0a] transition-colors flex items-center gap-1">
                        <i className="ph ph-paint-brush"></i> Template
                     </button>
                  </div>
               </div>
             );
          })}
       </div>
    </div>
  );
}