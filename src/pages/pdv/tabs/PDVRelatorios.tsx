import React, { useState } from "react";
import {
  FilePdf,
  ChartBar,
  Money,
  ChartLineUp,
  Package,
  Receipt,
  CalendarBlank,
  Warning,
  Database,
  ArrowLeft,
} from "@phosphor-icons/react";
import {
  useRelatoriosData,
  DateFilterType,
} from "./relatorios/useRelatoriosData";

// Imports for tabs
import { DashboardTab } from "./relatorios/DashboardTab";
import { FinanceiroTab } from "./relatorios/FinanceiroTab";
import { RankingTab } from "./relatorios/RankingTab";
import { VendasTab } from "./relatorios/VendasTab";
import { FechamentoTab } from "./relatorios/FechamentoTab";
import { FaturamentoTab } from "./relatorios/FaturamentoTab";
import { DivergenciasTab } from "./relatorios/DivergenciasTab";
import { EstoqueTab } from "./relatorios/EstoqueTab";
import { DREExportModal } from "../../../components/admin/relatorios/DREExportModal";

export function PDVRelatorios({ 
  onBack, 
  onNavigateToBar 
}: { 
  onBack?: () => void; 
  onNavigateToBar?: () => void; 
}) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showDreModal, setShowDreModal] = useState(false);

  const {
    loading,
    dateFilter,
    setDateFilter,
    customStart,
    setCustomStart,
    customEnd,
    setCustomEnd,
    getPeriodData,
  } = useRelatoriosData();

  const reportTypes = [
    { id: "dashboard", label: "Dashboard", icon: ChartBar },
    { id: "financeiro", label: "Financeiro", icon: Money },
    { id: "ranking", label: "Ranking", icon: ChartLineUp },
    { id: "vendas", label: "Vendas", icon: Package },
    { id: "fechamento", label: "Fechamento", icon: Receipt },
    { id: "faturamento", label: "Faturamento", icon: CalendarBlank },
    { id: "divergencias", label: "Divergências", icon: Warning },
    { id: "estoque", label: "Estoque", icon: Database },
  ];

  if (loading) {
    return (
      <div className="p-10 text-white font-barlow text-center flex flex-col items-center justify-center gap-4">
        <div className="w-8 h-8 border-4 border-[#d10a0a] border-t-transparent rounded-full animate-spin"></div>
        <span className="font-oswald tracking-widest uppercase text-sm">Carregando centro de inteligência e histórico consolidado...</span>
      </div>
    );
  }

  const data = getPeriodData();

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-20 animate-in slide-in-from-bottom-4">
      {/* Header with Back Button */}
      {onBack && (
        <div className="flex items-center gap-4 border-b border-white/10 pb-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 bg-transparent border border-[#d10a0a] text-[#d10a0a] hover:bg-[#d10a0a] hover:text-white font-oswald uppercase tracking-widest text-sm transition-colors rounded cursor-pointer"
          >
            <ArrowLeft size={20} /> Voltar
          </button>
          <h2 className="font-oswald text-3xl uppercase tracking-widest text-white m-0">
            Relatórios
          </h2>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex gap-2 flex-wrap pb-2" style={{ justifyContent: "center" }}>
        {reportTypes.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded font-oswald uppercase tracking-wider text-sm whitespace-nowrap transition-colors border cursor-pointer ${
                activeTab === t.id
                  ? "bg-[#d10a0a] text-white border-[#d10a0a] font-bold shadow-[0_0_15px_rgba(209,10,10,0.3)]"
                  : "bg-[#111] text-gray-400 border-white/10 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon
                size={20}
                weight={activeTab === t.id ? "fill" : "regular"}
              />{" "}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#111] p-4 rounded border border-white/10 shadow-lg">
        <div className="flex items-center gap-4 flex-wrap">
        <label className="text-xs font-oswald uppercase tracking-widest text-[#d10a0a] font-bold">
          Período Selecionado:
        </label>
        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as DateFilterType)}
          className="bg-black border border-white/20 p-2 rounded text-white font-barlow text-sm outline-none focus:border-[#d10a0a] cursor-pointer"
        >
          <option value="este_mes">Este Mês</option>
          <option value="esta_semana">Esta Semana</option>
          <option value="ultimos_7">Últimos 7 dias</option>
          <option value="ultimos_30">Últimos 30 dias</option>
          <option value="ultimos_90">Últimos 90 dias</option>
          <option value="ultimos_12m">Últimos 12 meses</option>
          <option value="todos">Todo o Histórico Consolidado (2022 a 2026)</option>
          <option value="personalizado">Personalizado</option>
        </select>

        {dateFilter === "personalizado" && (
          <div className="flex items-center gap-2 animate-in fade-in">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="bg-[#111] border border-white/20 p-2 rounded text-white text-sm"
              style={{ colorScheme: "dark" }}
            />
            <span className="text-gray-500 font-barlow">até</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="bg-[#111] border border-white/20 p-2 rounded text-white text-sm"
              style={{ colorScheme: "dark" }}
            />
          </div>
        )}
        </div>

        {activeTab === "dashboard" && (
          <button
            type="button"
            onClick={() => setShowDreModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald uppercase text-xs tracking-wider font-bold transition-all shadow-[0_0_12px_rgba(209,10,10,0.3)] cursor-pointer shrink-0"
          >
            <FilePdf size={18} weight="bold" /> Baixar PDF DRE
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className="mt-2 flex-1">
        {activeTab === "dashboard" && (
          <DashboardTab data={data} setTab={setActiveTab} />
        )}
        {activeTab === "financeiro" && <FinanceiroTab data={data} />}
        {activeTab === "ranking" && <RankingTab data={data} />}
        {activeTab === "vendas" && <VendasTab data={data} />}
        {activeTab === "fechamento" && <FechamentoTab data={data} />}
        {activeTab === "faturamento" && <FaturamentoTab data={data} />}
        {activeTab === "divergencias" && <DivergenciasTab data={data} />}
        {activeTab === "estoque" && (
          <EstoqueTab data={data} onNavigateToBar={onNavigateToBar} />
        )}
      </div>
      <DREExportModal
        isOpen={showDreModal}
        onClose={() => setShowDreModal(false)}
        data={data}
        currentPeriodName={dateFilter === "este_mes" ? "Este Mês" : "Período Selecionado"}
        currentStart={data.start}
        currentEnd={data.end}
      />
    </div>
  );
}
