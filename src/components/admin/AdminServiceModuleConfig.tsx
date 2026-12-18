import React, { useEffect, useState } from "react";
import { adminGet, adminSave } from "../../utils/adminApi";

interface ServiceItem {
  id: string;
  nome: string;
  duracao: string;
  valor: string;
  descricao: string;
}

interface ServiceModuleConfigData {
  ativo: boolean;
  titulo: string;
  subtitulo: string;
  profissionalNome: string;
  profissionalInstagram: string;
  profissionalFotoUrl: string;
  bannerBgUrl: string;
  diasHorarios: string;
  valorInicial: string;
  whatsapp: string;
  observacoes: string;
  servicos: ServiceItem[];
}

interface AdminServiceModuleConfigProps {
  moduleType: "barbearia" | "massagem";
  onBack: () => void;
}

const DEFAULTS: Record<"barbearia" | "massagem", ServiceModuleConfigData> = {
  barbearia: {
    ativo: true,
    titulo: "Barbearia Upgrade",
    subtitulo: "Corte, barba e cuidados masculinos dentro do clube.",
    profissionalNome: "",
    profissionalInstagram: "",
    profissionalFotoUrl: "",
    bannerBgUrl: "",
    diasHorarios: "Sexta e Sábado • 21h às 02h",
    valorInicial: "R$ 60,00",
    whatsapp: "5511980295452",
    observacoes: "Atendimento por ordem de chegada ou agendamento via WhatsApp.",
    servicos: [
      { id: "barb_1", nome: "Corte Masculino", duracao: "30 min", valor: "R$ 60,00", descricao: "Corte social, degradê ou máquina." },
      { id: "barb_2", nome: "Barba Completa", duracao: "25 min", valor: "R$ 45,00", descricao: "Modelagem com toalha quente e finalização." },
      { id: "barb_3", nome: "Combo Corte + Barba", duracao: "50 min", valor: "R$ 95,00", descricao: "Serviço completo com acabamento." },
    ],
  },
  massagem: {
    ativo: true,
    titulo: "Massagem & Relaxamento",
    subtitulo: "Sessões relaxantes e sensoriais em sala privativa.",
    profissionalNome: "",
    profissionalInstagram: "",
    profissionalFotoUrl: "",
    bannerBgUrl: "",
    diasHorarios: "Sexta a Segunda • Horário de funcionamento",
    valorInicial: "R$ 100,00",
    whatsapp: "5511980295452",
    observacoes: "Agendamento direto na recepção ou pelo WhatsApp.",
    servicos: [
      { id: "mass_1", nome: "Massagem Relaxante", duracao: "40 min", valor: "R$ 100,00", descricao: "Alívio de tensões musculares com óleo aromático." },
      { id: "mass_2", nome: "Massagem Sensorial", duracao: "60 min", valor: "R$ 150,00", descricao: "Experiência completa em ambiente reservado." },
    ],
  },
};

export function AdminServiceModuleConfig({ moduleType, onBack }: AdminServiceModuleConfigProps) {
  const docId = moduleType === "barbearia" ? "barbearia" : "massagem";
  const label = moduleType === "barbearia" ? "BARBEARIA" : "MASSAGEM";
  const iconClass = moduleType === "barbearia" ? "ph-scissors" : "ph-hand-heart";

  const [formData, setFormData] = useState<ServiceModuleConfigData>(DEFAULTS[moduleType]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const saved = await adminGet("admin_config", docId);
        if (active && saved) {
          setFormData({
            ...DEFAULTS[moduleType],
            ...saved,
            servicos: Array.isArray(saved.servicos) ? saved.servicos : DEFAULTS[moduleType].servicos,
          });
        }
      } catch (e) {
        console.error(`Erro ao carregar configuração de ${docId}:`, e);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [docId, moduleType]);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await adminSave("admin_config", docId, {
        ...formData,
        updatedAt: new Date().toISOString(),
      });
      if (!res.success) {
        setFeedback({ type: "err", text: res.error || "Não foi possível salvar." });
      } else {
        setFeedback({ type: "ok", text: `Configurações de ${label} salvas com sucesso!` });
      }
    } catch (e: any) {
      setFeedback({ type: "err", text: e?.message || "Erro ao salvar." });
    } finally {
      setSaving(false);
    }
  };

  const addService = () => {
    setFormData((prev) => ({
      ...prev,
      servicos: [
        ...prev.servicos,
        { id: `srv_${Date.now()}`, nome: "", duracao: "30 min", valor: "R$ 0,00", descricao: "" },
      ],
    }));
  };

  const updateService = (idx: number, field: keyof ServiceItem, value: string) => {
    setFormData((prev) => {
      const next = [...prev.servicos];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, servicos: next };
    });
  };

  const removeService = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      servicos: prev.servicos.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-lg border border-[#3b4cff]/30 bg-[#090c14] text-gray-200 hover:border-[#3b4cff] text-xs uppercase tracking-wider font-bold cursor-pointer"
          >
            ← Voltar
          </button>
          <div>
            <h2 className="text-2xl text-[#3b4cff] uppercase flex items-center gap-2">
              <i className={`ph ${iconClass}`}></i> {label}
            </h2>
            <p className="text-xs text-gray-400">
              Configure profissional, serviços, valores, horários e agendamento do módulo {label.toLowerCase()}.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="px-6 py-2.5 rounded-lg bg-[#1c1a8f] hover:bg-[#3b4cff] text-white font-bold text-xs uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-50"
        >
          {saving ? "Salvando..." : "Salvar Configurações"}
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg border text-sm ${
            feedback.type === "ok"
              ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-300"
              : "bg-red-950/50 border-red-500/40 text-red-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-gray-400">Carregando configurações de {label}...</div>
      ) : (
        <div className="space-y-6">
          {/* Status e Apresentação */}
          <div className="p-6 rounded-xl border border-[#3b4cff]/25 bg-[#090c14] space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base text-white uppercase">Apresentação & Status</h3>
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs uppercase text-gray-300">
                <input
                  type="checkbox"
                  checked={formData.ativo}
                  onChange={(e) => setFormData({ ...formData, ativo: e.target.checked })}
                  className="w-4 h-4 accent-[#3b4cff]"
                />
                <span>{formData.ativo ? "Módulo Ativo no Site" : "Módulo Oculto"}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 uppercase mb-1">Título da Seção</label>
                <input
                  type="text"
                  value={formData.titulo}
                  onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 uppercase mb-1">Valor Inicial (Exibição)</label>
                <input
                  type="text"
                  value={formData.valorInicial}
                  onChange={(e) => setFormData({ ...formData, valorInicial: e.target.value })}
                  placeholder="Ex: R$ 80,00"
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-gray-400 uppercase mb-1">Descrição / Subtítulo</label>
                <textarea
                  rows={2}
                  value={formData.subtitulo}
                  onChange={(e) => setFormData({ ...formData, subtitulo: e.target.value })}
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
            </div>
          </div>

          {/* Profissional & Atendimento */}
          <div className="p-6 rounded-xl border border-[#3b4cff]/25 bg-[#090c14] space-y-4">
            <h3 className="text-base text-white uppercase border-b border-white/10 pb-3">
              Profissional, Mídia & Agendamento
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 uppercase mb-1">Nome do Profissional</label>
                <input
                  type="text"
                  value={formData.profissionalNome}
                  onChange={(e) => setFormData({ ...formData, profissionalNome: e.target.value })}
                  placeholder="Nome artístico ou profissional"
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 uppercase mb-1">@Instagram do Profissional</label>
                <input
                  type="text"
                  value={formData.profissionalInstagram}
                  onChange={(e) => setFormData({ ...formData, profissionalInstagram: e.target.value })}
                  placeholder="@perfil"
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 uppercase mb-1">Link da Foto do Profissional (URL)</label>
                <input
                  type="url"
                  value={formData.profissionalFotoUrl}
                  onChange={(e) => setFormData({ ...formData, profissionalFotoUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 uppercase mb-1">Link da Imagem de Fundo (URL)</label>
                <input
                  type="url"
                  value={formData.bannerBgUrl}
                  onChange={(e) => setFormData({ ...formData, bannerBgUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 uppercase mb-1">Dias e Horários</label>
                <input
                  type="text"
                  value={formData.diasHorarios}
                  onChange={(e) => setFormData({ ...formData, diasHorarios: e.target.value })}
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 uppercase mb-1">WhatsApp para Agendamento</label>
                <input
                  type="text"
                  value={formData.whatsapp}
                  onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                  placeholder="5511999999999"
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs text-gray-400 uppercase mb-1">Observações / Regras</label>
                <textarea
                  rows={2}
                  value={formData.observacoes}
                  onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                  className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
                />
              </div>
            </div>
          </div>

          {/* Tabela de Serviços */}
          <div className="p-6 rounded-xl border border-[#3b4cff]/25 bg-[#090c14] space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base text-white uppercase">Serviços e Valores ({formData.servicos.length})</h3>
              <button
                type="button"
                onClick={addService}
                className="px-3.5 py-1.5 rounded-lg bg-[#1c1a8f] hover:bg-[#3b4cff] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                + Adicionar Serviço
              </button>
            </div>

            <div className="space-y-3">
              {formData.servicos.map((srv, idx) => (
                <div key={srv.id} className="p-4 rounded-lg bg-black/50 border border-white/10 grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                  <div className="md:col-span-4">
                    <label className="block text-[10px] text-gray-400 uppercase mb-1">Serviço</label>
                    <input
                      type="text"
                      value={srv.nome}
                      onChange={(e) => updateService(idx, "nome", e.target.value)}
                      className="w-full bg-black border border-white/15 rounded p-2 text-white text-sm outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] text-gray-400 uppercase mb-1">Duração</label>
                    <input
                      type="text"
                      value={srv.duracao}
                      onChange={(e) => updateService(idx, "duracao", e.target.value)}
                      className="w-full bg-black border border-white/15 rounded p-2 text-white text-sm outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] text-gray-400 uppercase mb-1">Valor</label>
                    <input
                      type="text"
                      value={srv.valor}
                      onChange={(e) => updateService(idx, "valor", e.target.value)}
                      className="w-full bg-black border border-white/15 rounded p-2 text-white text-sm outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[10px] text-gray-400 uppercase mb-1">Descrição</label>
                    <input
                      type="text"
                      value={srv.descricao}
                      onChange={(e) => updateService(idx, "descricao", e.target.value)}
                      className="w-full bg-black border border-white/15 rounded p-2 text-white text-sm outline-none focus:border-[#3b4cff]"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end pt-5">
                    <button
                      type="button"
                      onClick={() => removeService(idx)}
                      className="px-2.5 py-2 rounded border border-red-500/40 text-red-400 hover:bg-red-950/50 text-xs cursor-pointer"
                      title="Remover serviço"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
              {formData.servicos.length === 0 && (
                <p className="text-center text-gray-500 text-sm py-4">Nenhum serviço cadastrado ainda.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
