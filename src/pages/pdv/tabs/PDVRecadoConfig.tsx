import React, { useEffect, useState } from 'react';
import {
  FloppyDisk,
  CheckCircle,
  WarningCircle,
  Clock,
  Sparkle,
  Power,
  Eye,
  CalendarBlank,
} from '@phosphor-icons/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../lib/pdvDb';
import { adminGet, adminSave } from '../../../utils/adminApi';
import { MaintenanceNoticeBox } from '../../../components/home/MaintenanceNoticeBox';

interface RecadoData {
  enabled: boolean;
  mode: 'period' | 'always';
  theme: 'amber' | 'red' | 'blue';
  badgeDate: string;
  badgeStatus: string;
  title: string;
  highlightWord: string;
  subtitle: string;
  message: string;
  agendaButtonText: string;
  agendaUrl: string;
  showAgendaButton: boolean;
  whatsappButtonText: string;
  whatsappNumber: string;
  whatsappUrl: string;
  showWhatsappButton: boolean;
  footerLine1: string;
  footerLine2: string;
  startAt: string;
  endAt: string;
  activatedAt: string;
  durationHours: number;
}

function toDateTimeLocalValue(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatBRDateTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildPeriod(hours: number) {
  const now = new Date();
  const end = new Date(now.getTime() + hours * 60 * 60 * 1000);
  return {
    startAt: now.toISOString(),
    endAt: end.toISOString(),
    activatedAt: now.toISOString(),
    durationHours: hours,
  };
}

const DEFAULT_RECADO: RecadoData = {
  enabled: false,
  mode: 'period',
  theme: 'amber',
  badgeDate: 'COMUNICADO',
  badgeStatus: 'AVISO IMPORTANTE',
  title: 'CLUBE EM',
  highlightWord: 'COMUNICADO',
  subtitle: 'PROGRAMAÇÃO ALTERADA TEMPORARIAMENTE',
  message:
    'Estamos com um aviso importante sobre o funcionamento do clube. Retornaremos em breve com a programação normal e avisaremos nos nossos canais oficiais.',
  agendaButtonText: 'VER PRÓXIMA AGENDA →',
  agendaUrl: '/agenda',
  showAgendaButton: true,
  whatsappButtonText: 'CANAL / WHATSAPP OFICIAL',
  whatsappNumber: '5511963517102',
  whatsappUrl: '',
  showWhatsappButton: true,
  footerLine1: 'PROGRAMAÇÃO NORMAL RETORNA EM BREVE',
  footerLine2: 'ACOMPANHE A RETOMADA NOS GRUPOS OFICIAIS DE WHATSAPP',
  ...buildPeriod(24),
};

interface RecadoPreset {
  id: string;
  label: string;
  subtitle: string;
  defaultHours: number;
  data: Partial<RecadoData>;
}

const RECADO_PRESETS: RecadoPreset[] = [
  {
    id: 'manutencao',
    label: 'Manutenção do Espaço',
    subtitle: '24 horas • Tema Âmbar',
    defaultHours: 24,
    data: {
      theme: 'amber',
      badgeDate: 'COMUNICADO • MANUTENÇÃO',
      badgeStatus: 'CLUBE FECHADO HOJE',
      title: 'ESPAÇO EM',
      highlightWord: 'MANUTENÇÃO',
      subtitle: 'SEM EVENTOS HOJE — VOLTAMOS EM BREVE',
      message:
        'Estamos realizando melhorias e manutenção técnica em nossa estrutura para oferecer uma experiência ainda melhor. Retornaremos com a programação normal no próximo dia de funcionamento.',
      agendaButtonText: 'VER PRÓXIMA AGENDA →',
      agendaUrl: '/agenda',
      showAgendaButton: true,
      whatsappButtonText: 'CANAL / WHATSAPP OFICIAL',
      showWhatsappButton: true,
      footerLine1: 'MANUTENÇÃO PROGRAMADA DO ESPAÇO',
      footerLine2: 'ACOMPANHE A RETOMADA NOS CANAIS OFICIAIS',
    },
  },
  {
    id: 'recesso',
    label: 'Recesso de Fim de Ano',
    subtitle: '10 dias • Estilo do Print',
    defaultHours: 24 * 10,
    data: {
      theme: 'amber',
      badgeDate: 'COMUNICADO • 23/12 A 02/01',
      badgeStatus: 'CLUBE EM RECESSO',
      title: 'CLUBE EM',
      highlightWord: 'RECESSO',
      subtitle: '23/12 A 02/01 — SEM EVENTOS',
      message:
        'Do dia 23 de dezembro até o dia 02 de janeiro não teremos programação em função do recesso de fim de ano. Retornaremos em breve e notificaremos a todos através dos nossos canais oficiais e grupos de WhatsApp sobre a retomada do clube.',
      agendaButtonText: 'VER PRÓXIMA AGENDA →',
      agendaUrl: '/agenda',
      showAgendaButton: true,
      whatsappButtonText: 'CANAL / WHATSAPP OFICIAL',
      showWhatsappButton: true,
      footerLine1: 'SEM PROGRAMAÇÃO DE 23/12 A 02/01',
      footerLine2: 'ACOMPANHE A RETOMADA NOS GRUPOS OFICIAIS DE WHATSAPP',
    },
  },
  {
    id: 'ferias',
    label: 'Férias Coletivas',
    subtitle: '15 dias • Tema Azul',
    defaultHours: 24 * 15,
    data: {
      theme: 'blue',
      badgeDate: 'COMUNICADO • FÉRIAS',
      badgeStatus: 'PAUSA PROGRAMADA',
      title: 'ESTAMOS DE',
      highlightWord: 'FÉRIAS',
      subtitle: 'PAUSA TEMPORÁRIA — VOLTAMOS EM BREVE',
      message:
        'Nossa equipe está em período de férias coletivas para recarregar as energias e preparar novidades especiais para você. Fique de olho na nossa agenda para a data de reabertura.',
      agendaButtonText: 'VER PRÓXIMA AGENDA →',
      agendaUrl: '/agenda',
      showAgendaButton: true,
      whatsappButtonText: 'CANAL / WHATSAPP OFICIAL',
      showWhatsappButton: true,
      footerLine1: 'PERÍODO DE FÉRIAS COLETIVAS',
      footerLine2: 'EM BREVE DE VOLTA COM A PROGRAMAÇÃO NORMAL',
    },
  },
  {
    id: 'fechamento_temporario',
    label: 'Fechamento Temporário',
    subtitle: '24 horas • Tema Vermelho',
    defaultHours: 24,
    data: {
      theme: 'red',
      badgeDate: 'COMUNICADO URGENTE',
      badgeStatus: 'FECHAMENTO TEMPORÁRIO',
      title: 'FECHAMENTO',
      highlightWord: 'TEMPORÁRIO',
      subtitle: 'SEM PROGRAMAÇÃO NO MOMENTO',
      message:
        'Por motivos imprevistos, o clube permanecerá fechado temporariamente. Assim que a situação for normalizada, informaremos imediatamente nos nossos canais oficiais e grupos de WhatsApp.',
      agendaButtonText: 'VER PRÓXIMA AGENDA →',
      agendaUrl: '/agenda',
      showAgendaButton: true,
      whatsappButtonText: 'CANAL / WHATSAPP OFICIAL',
      showWhatsappButton: true,
      footerLine1: 'FECHAMENTO TEMPORÁRIO',
      footerLine2: 'ACOMPANHE AS ATUALIZAÇÕES NO WHATSAPP OFICIAL',
    },
  },
];

const QUICK_DURATIONS = [
  { label: '4 horas', hours: 4 },
  { label: '12 horas', hours: 12 },
  { label: '1 dia', hours: 24 },
  { label: '3 dias', hours: 24 * 3 },
  { label: '1 semana', hours: 24 * 7 },
  { label: '1 mês', hours: 24 * 30 },
];

export function PDVRecadoConfig({ theme = 'light' }: { theme?: string }) {
  const isLight = theme === 'light';
  const [form, setForm] = useState<RecadoData>(DEFAULT_RECADO);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        let data: any = null;
        try {
          const res = await adminGet('settings', 'home_config');
          if (res?.data) data = res.data;
        } catch {
          // fallback abaixo
        }
        if (!data) {
          const snap = await getDoc(doc(db, 'settings', 'home_config'));
          if (snap.exists()) data = snap.data();
        }
        if (mounted && data?.maintenanceNotice) {
          const m = data.maintenanceNotice;
          setForm((prev) => ({
            ...prev,
            ...m,
            mode: m.mode === 'always' ? 'always' : 'period',
            theme: m.theme === 'red' || m.theme === 'blue' ? m.theme : 'amber',
            showAgendaButton: m.showAgendaButton !== false,
            showWhatsappButton: m.showWhatsappButton !== false,
            startAt: m.startAt || m.activatedAt || prev.startAt,
            endAt:
              m.endAt ||
              (m.activatedAt && m.durationHours
                ? new Date(new Date(m.activatedAt).getTime() + Number(m.durationHours) * 3600000).toISOString()
                : prev.endAt),
            durationHours: Number(m.durationHours) || 24,
          }));
        }
      } catch (err) {
        console.error('Erro ao carregar recado:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const applyPreset = (preset: RecadoPreset) => {
    const period = buildPeriod(preset.defaultHours);
    setForm((prev) => ({
      ...prev,
      ...preset.data,
      ...period,
      mode: 'period',
    }));
    setFeedback({
      type: 'ok',
      text: `Modelo "${preset.label}" carregado! Revise os textos/prazo e clique em Salvar Recado.`,
    });
  };

  const applyQuickDuration = (hours: number) => {
    const period = buildPeriod(hours);
    setForm((prev) => ({
      ...prev,
      ...period,
      mode: 'period',
    }));
  };

  const handleSave = async (overrideEnabled?: boolean) => {
    setSaving(true);
    setFeedback(null);
    try {
      const nextEnabled = overrideEnabled !== undefined ? overrideEnabled : form.enabled;
      const nowIso = new Date().toISOString();
      const startMs = form.startAt ? new Date(form.startAt).getTime() : Date.now();
      const endMs = form.endAt ? new Date(form.endAt).getTime() : startMs + (form.durationHours || 24) * 3600000;
      const computedHours = Math.max(1, Math.round((endMs - startMs) / 3600000));

      const payload: RecadoData = {
        ...form,
        enabled: nextEnabled,
        mode: 'period',
        startAt: isNaN(startMs) ? nowIso : new Date(startMs).toISOString(),
        endAt: isNaN(endMs) ? new Date(Date.now() + 24 * 3600000).toISOString() : new Date(endMs).toISOString(),
        activatedAt: nowIso,
        durationHours: computedHours,
      };

      const res = await adminSave('settings', 'home_config', {
        maintenanceNotice: payload,
        updatedAt: nowIso,
      });

      if (!res?.success) {
        throw new Error(res?.error || 'Não foi possível salvar o recado.');
      }

      setForm(payload);
      setFeedback({
        type: 'ok',
        text: nextEnabled
          ? `Recado ATIVADO na Home até ${formatBRDateTime(payload.endAt)}! Após esse prazo, volta ao Evento do Dia.`
          : 'Recado DESATIVADO! A Home voltou a exibir o Evento do Dia normalmente.',
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Erro ao salvar recado.' });
    } finally {
      setSaving(false);
    }
  };

  const nowMs = Date.now();
  const startMs = form.startAt ? new Date(form.startAt).getTime() : 0;
  const endMs = form.endAt ? new Date(form.endAt).getTime() : 0;
  const isLiveNow = form.enabled && (!startMs || nowMs >= startMs) && (!endMs || nowMs <= endMs);
  const isScheduled = form.enabled && startMs > nowMs;
  const isExpired = form.enabled && endMs > 0 && nowMs > endMs;

  const cardClass = isLight
    ? 'bg-white border border-slate-200 text-slate-900 shadow-sm'
    : 'bg-[#0a0c12] border border-white/10 text-white';
  const subCardClass = isLight
    ? 'bg-slate-50 border border-slate-200 text-slate-800'
    : 'bg-white/5 border border-white/10 text-white';
  const labelClass = `block text-[11px] font-oswald uppercase tracking-wider mb-1 ${
    isLight ? 'text-slate-600' : 'text-gray-400'
  }`;
  const inputClass = `w-full px-3 py-2.5 text-sm rounded outline-none border transition-colors ${
    isLight
      ? 'bg-white border-slate-300 text-slate-900 focus:border-[#3b4cff]'
      : 'bg-[#111522] border-white/15 text-white focus:border-[#3b4cff]'
  }`;

  if (loading) {
    return (
      <div className="p-8 text-center font-oswald uppercase tracking-widest text-sm opacity-70">
        Carregando configurações do Recado...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 font-barlow">
      {/* Cabeçalho + Switch Principal */}
      <div className={`p-5 rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${cardClass}`}>
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-1">
            <h3 className="font-oswald md:font-alfa font-bold text-2xl uppercase tracking-wider text-[#3b4cff]">
              Recado / Comunicado na Home
            </h3>
            {isLiveNow && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-oswald uppercase tracking-wider bg-amber-500/20 text-amber-500 border border-amber-500/40 font-bold">
                Ativo na Home agora
              </span>
            )}
            {isScheduled && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-oswald uppercase tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/40 font-bold">
                Agendado
              </span>
            )}
            {isExpired && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-oswald uppercase tracking-wider bg-slate-500/20 text-slate-400 border border-slate-500/40 font-bold">
                Prazo encerrado (Home exibindo Evento do Dia)
              </span>
            )}
            {!form.enabled && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-oswald uppercase tracking-wider bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-bold">
                Desativado (Evento do Dia ativo)
              </span>
            )}
          </div>
          <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-gray-400'}`}>
            Quando ativado, substitui a seção <strong>Evento do Dia</strong> na página inicial por um banner de aviso. Ao terminar o prazo, o site volta automaticamente para o Evento do Dia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(!form.enabled)}
            className={`px-4 py-2.5 rounded font-oswald uppercase tracking-wider text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              form.enabled
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            <Power size={16} weight="bold" />
            {form.enabled ? 'Desativar Recado' : 'Ativar Recado Agora'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="px-5 py-2.5 rounded bg-[#3b4cff] hover:bg-blue-600 text-white font-oswald uppercase tracking-wider text-xs font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            <FloppyDisk size={16} weight="bold" />
            {saving ? 'Salvando...' : 'Salvar Recado'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm flex items-center gap-2 font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-500'
              : 'bg-red-500/10 border-red-500/40 text-red-400'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle size={18} weight="fill" /> : <WarningCircle size={18} weight="fill" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 1. Modelos Pré-Prontos */}
      <div className={`p-5 rounded-lg ${cardClass}`}>
        <div className="flex items-center gap-2 mb-3">
          <Sparkle size={18} className="text-amber-500" weight="fill" />
          <h4 className="font-oswald uppercase tracking-wider text-sm font-bold">
            Modelos Pré-Prontos (clique para preencher)
          </h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {RECADO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`p-3.5 rounded-lg text-left transition-all cursor-pointer border hover:border-[#3b4cff] ${subCardClass}`}
            >
              <div className="font-oswald uppercase text-sm font-bold tracking-wide mb-0.5">
                {preset.label}
              </div>
              <div className={`text-xs ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
                {preset.subtitle}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Período de Exibição */}
      <div className={`p-5 rounded-lg ${cardClass}`}>
        <div className="flex items-center gap-2 mb-3">
          <Clock size={18} className="text-[#3b4cff]" weight="bold" />
          <h4 className="font-oswald uppercase tracking-wider text-sm font-bold">
            Prazo de Exibição (retorno automático para o Evento do Dia)
          </h4>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {QUICK_DURATIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => applyQuickDuration(opt.hours)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-oswald uppercase tracking-wider font-bold border transition-all cursor-pointer ${
                form.durationHours === opt.hours
                  ? 'bg-[#3b4cff] text-white border-[#3b4cff]'
                  : isLight
                    ? 'bg-slate-100 text-slate-700 border-slate-300 hover:border-[#3b4cff]'
                    : 'bg-white/5 text-gray-300 border-white/15 hover:border-[#3b4cff]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>
              <CalendarBlank size={13} className="inline mr-1" />
              Data e Hora de Início
            </label>
            <input
              type="datetime-local"
              value={toDateTimeLocalValue(form.startAt)}
              onChange={(e) => {
                const val = e.target.value ? new Date(e.target.value).toISOString() : '';
                setForm((prev) => ({ ...prev, startAt: val }));
              }}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>
              <CalendarBlank size={13} className="inline mr-1" />
              Data e Hora de Término (volta ao Evento do Dia)
            </label>
            <input
              type="datetime-local"
              value={toDateTimeLocalValue(form.endAt)}
              onChange={(e) => {
                const val = e.target.value ? new Date(e.target.value).toISOString() : '';
                setForm((prev) => ({ ...prev, endAt: val, durationHours: 0 }));
              }}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* 3. Conteúdo Completo do Banner */}
      <div className={`p-5 rounded-lg space-y-5 ${cardClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h4 className="font-oswald uppercase tracking-wider text-sm font-bold">
            Textos, Tags, Datas e Botões do Banner
          </h4>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-oswald uppercase ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
              Cor do Aviso:
            </span>
            {(
              [
                { id: 'amber', label: 'Âmbar (Padrão)', cls: 'bg-amber-500 text-black' },
                { id: 'red', label: 'Vermelho (Urgente)', cls: 'bg-red-600 text-white' },
                { id: 'blue', label: 'Azul (Clube)', cls: 'bg-[#3b4cff] text-white' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, theme: t.id }))}
                className={`px-3 py-1 rounded text-[11px] font-oswald uppercase font-bold tracking-wider transition-all cursor-pointer ${
                  form.theme === t.id
                    ? `${t.cls} ring-2 ring-offset-1 ring-white/60`
                    : isLight
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-white/10 text-gray-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Tag 1 (Faixa destaque — ex: COMUNICADO • 23/12 A 02/01)</label>
            <input
              type="text"
              value={form.badgeDate}
              onChange={(e) => setForm((prev) => ({ ...prev, badgeDate: e.target.value }))}
              placeholder="COMUNICADO • 23/12 A 02/01"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Tag 2 (Status — ex: CLUBE EM RECESSO)</label>
            <input
              type="text"
              value={form.badgeStatus}
              onChange={(e) => setForm((prev) => ({ ...prev, badgeStatus: e.target.value }))}
              placeholder="CLUBE EM RECESSO"
              className={inputClass}
            />
          </div>
        </div>

        {/* Títulos e Datas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Título Principal (Branco)</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="CLUBE EM"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Palavra em Destaque (Colorida)</label>
            <input
              type="text"
              value={form.highlightWord}
              onChange={(e) => setForm((prev) => ({ ...prev, highlightWord: e.target.value }))}
              placeholder="RECESSO"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Subtítulo / Datas em Destaque</label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
              placeholder="23/12 A 02/01 — SEM EVENTOS"
              className={inputClass}
            />
          </div>
        </div>

        {/* Texto secundário */}
        <div>
          <label className={labelClass}>Texto Secundário / Descrição Completa</label>
          <textarea
            rows={3}
            value={form.message}
            onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
            placeholder="Explique o motivo do comunicado e quando o clube retorna..."
            className={inputClass}
          />
        </div>

        {/* Botões */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`p-4 rounded-lg space-y-3 ${subCardClass}`}>
            <label className="flex items-center gap-2 font-oswald uppercase text-xs font-bold tracking-wider cursor-pointer">
              <input
                type="checkbox"
                checked={form.showAgendaButton}
                onChange={(e) => setForm((prev) => ({ ...prev, showAgendaButton: e.target.checked }))}
              />
              Exibir Botão Principal (Esquerda)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Texto do Botão 1</label>
                <input
                  type="text"
                  value={form.agendaButtonText}
                  onChange={(e) => setForm((prev) => ({ ...prev, agendaButtonText: e.target.value }))}
                  placeholder="VER PRÓXIMA AGENDA →"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Link do Botão 1</label>
                <input
                  type="text"
                  value={form.agendaUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, agendaUrl: e.target.value }))}
                  placeholder="/agenda"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className={`p-4 rounded-lg space-y-3 ${subCardClass}`}>
            <label className="flex items-center gap-2 font-oswald uppercase text-xs font-bold tracking-wider cursor-pointer">
              <input
                type="checkbox"
                checked={form.showWhatsappButton}
                onChange={(e) => setForm((prev) => ({ ...prev, showWhatsappButton: e.target.checked }))}
              />
              Exibir Botão WhatsApp / Canal (Direita)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Texto do Botão 2</label>
                <input
                  type="text"
                  value={form.whatsappButtonText}
                  onChange={(e) => setForm((prev) => ({ ...prev, whatsappButtonText: e.target.value }))}
                  placeholder="CANAL / WHATSAPP OFICIAL"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Número WhatsApp ou Link de Grupo</label>
                <input
                  type="text"
                  value={form.whatsappUrl || form.whatsappNumber}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^https?:\/\//i.test(val.trim())) {
                      setForm((prev) => ({ ...prev, whatsappUrl: val }));
                    } else {
                      setForm((prev) => ({ ...prev, whatsappUrl: '', whatsappNumber: val }));
                    }
                  }}
                  placeholder="5511963517102 ou https://chat.whatsapp.com/..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Rodapé */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Rodapé — Linha 1</label>
            <input
              type="text"
              value={form.footerLine1}
              onChange={(e) => setForm((prev) => ({ ...prev, footerLine1: e.target.value }))}
              placeholder="SEM PROGRAMAÇÃO DE 23/12 A 02/01"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Rodapé — Linha 2</label>
            <input
              type="text"
              value={form.footerLine2}
              onChange={(e) => setForm((prev) => ({ ...prev, footerLine2: e.target.value }))}
              placeholder="ACOMPANHE A RETOMADA NOS GRUPOS OFICIAIS DE WHATSAPP"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* 4. Pré-visualização ao vivo */}
      <div className={`p-5 rounded-lg ${cardClass}`}>
        <div className="flex items-center gap-2 mb-4">
          <Eye size={18} className="text-[#3b4cff]" weight="bold" />
          <h4 className="font-oswald uppercase tracking-wider text-sm font-bold">
            Pré-visualização na Página Inicial (Evento do Dia)
          </h4>
        </div>
        <div
          className={`w-full rounded-[14px] overflow-hidden relative flex flex-col items-center text-center p-8 sm:p-12 justify-center ${
            form.theme === 'red'
              ? 'bg-gradient-to-b from-[#140404] via-[#090202] to-[#02040a] border-2 border-red-600/80'
              : form.theme === 'blue'
                ? 'bg-gradient-to-b from-[#06091a] via-[#030610] to-[#000000] border-2 border-[#3b4cff]/80'
                : 'bg-gradient-to-b from-[#120d05] via-[#0a0804] to-[#040404] border-2 border-amber-500/80'
          }`}
        >
          <MaintenanceNoticeBox
            theme={form.theme}
            badgeDate={form.badgeDate}
            badgeStatus={form.badgeStatus}
            title={form.title}
            highlightWord={form.highlightWord}
            subtitle={form.subtitle}
            message={form.message}
            agendaButtonText={form.agendaButtonText}
            agendaUrl={form.agendaUrl}
            showAgendaButton={form.showAgendaButton}
            whatsappButtonText={form.whatsappButtonText}
            whatsappNumber={form.whatsappNumber}
            whatsappUrl={form.whatsappUrl}
            showWhatsappButton={form.showWhatsappButton}
            footerLine1={form.footerLine1}
            footerLine2={form.footerLine2}
          />
        </div>
      </div>
    </div>
  );
}
