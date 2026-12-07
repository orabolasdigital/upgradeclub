import React, { useState, useEffect, useMemo } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Fire, Clock, Sparkle } from '@phosphor-icons/react';
import {
  OFFICIAL_RADAR_SCHEDULE,
  getInterativosWindowForDay,
} from '../data/officialSchedule';

interface ChartHourData {
  time: string;
  lotacao: number;
  vibe?: string;
  isInterativos?: boolean;
}

interface DayEventInfo {
  nome: string;
  horario: string;
  pico: string;
  interativos: string;
  descricao: string;
  aberto: boolean;
}

// Ordem oficial começando pela SEXTA-FEIRA
const DIAS_TABS = ['sexta', 'sábado', 'domingo', 'segunda', 'terça', 'quarta', 'quinta'];

const DIA_TO_JS_INDEX: Record<string, number> = {
  domingo: 0,
  segunda: 1,
  terça: 2,
  quarta: 3,
  quinta: 4,
  sexta: 5,
  sábado: 6,
};

const EVENTOS_INFO: Record<string, DayEventInfo> = {
  sábado: {
    nome: 'SÁBADOS TEMÁTICOS (Macholoko, Mega Milk, Testosterona, A Meia Luz)',
    horario: '21:00 às 05:00 (Entrada até 04:00)',
    pico: 'Auge entre 00h30 e 02h00 (Horário dos Interativos)',
    interativos: '3 Interativos das 00h30 às 02h',
    descricao: 'Ingressos: R$50 site | R$60 balcão • Novatos R$45 (1º cadastro). Armário com chave e banho inclusos.',
    aberto: true,
  },
  domingo: {
    nome: 'DOMINGOS TEMÁTICOS (XXL, Exagero, Elite Boys, Dot/Adões)',
    horario: '16:00 às 23:00 (Entrada até 22:00)',
    pico: 'Auge entre 20h30 e 22h00 (Horário dos Interativos)',
    interativos: '3 Interativos das 20h30 às 22h',
    descricao: 'Ingressos: R$40 site | R$50 balcão • First Time R$35 (16h às 18h). Armário com chave e banho inclusos.',
    aberto: true,
  },
  segunda: {
    nome: 'REPLAY (Toda Segunda-Feira)',
    horario: '16:00 às 23:00 (Entrada até 22:00)',
    pico: 'Auge entre 20h30 e 22h00 (Horário dos Interativos)',
    interativos: '2 Interativos das 20h30 às 22h',
    descricao: 'Entrada VIP para quem veio na sexta, sábado ou domingo passado • First Time R$35 (16h às 18h).',
    aberto: true,
  },
  terça: {
    nome: 'CLUBE FECHADO',
    horario: 'Fechado',
    pico: 'Sem funcionamento',
    interativos: '',
    descricao: 'Higienização completa, manutenção preventiva e descanso da equipe.',
    aberto: false,
  },
  quarta: {
    nome: 'CLUBE FECHADO',
    horario: 'Fechado',
    pico: 'Sem funcionamento',
    interativos: '',
    descricao: 'Manutenção preventiva e preparação da programação do final de semana.',
    aberto: false,
  },
  quinta: {
    nome: 'CLUBE FECHADO',
    horario: 'Fechado',
    pico: 'Sem funcionamento',
    interativos: '',
    descricao: 'Preparação dos espaços e insumos para reabertura na sexta-feira às 21h.',
    aberto: false,
  },
  sexta: {
    nome: 'SEXTAS TEMÁTICAS (Mano Black, Depósito, Guloso, No Sigilo)',
    horario: '21:00 às 05:00 (Entrada até 04:00)',
    pico: 'Auge entre 00h30 e 02h00 (Horário dos Interativos)',
    interativos: '3 Interativos das 00h30 às 02h',
    descricao: 'Ingressos: R$50 site | R$60 balcão • Novatos R$45 (1º cadastro). Armário com chave e banho inclusos.',
    aberto: true,
  },
};

export function ClubFrequencyChart() {
  const diaHoje = useMemo(() => {
    try {
      const weekday = new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        timeZone: 'America/Sao_Paulo',
      })
        .format(new Date())
        .toLowerCase()
        .replace('-feira', '')
        .trim();
      return DIAS_TABS.includes(weekday) ? weekday : 'sábado';
    } catch {
      return 'sábado';
    }
  }, []);

  const [activeDia, setActiveDia] = useState<string>(diaHoje);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [customWeeklySchedule, setCustomWeeklySchedule] = useState<any>(null);

  useEffect(() => {
    try {
      const unsub = onSnapshot(
        doc(db, 'settings', 'home_config'),
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            if (data?.radarWeeklySchedule) {
              setCustomWeeklySchedule(data.radarWeeklySchedule);
            }
          }
        },
        (err) => {
          console.warn('Erro ao sincronizar radar com home_config:', err);
        }
      );
      return () => unsub();
    } catch (e) {
      console.warn('Falha na inscrição do radar:', e);
    }
  }, []);

  const diaIndex = DIA_TO_JS_INDEX[activeDia] ?? 6;
  const interativosWin = getInterativosWindowForDay(diaIndex);

  const chartData = useMemo<ChartHourData[]>(() => {
    const scheduleFromConfig = customWeeklySchedule
      ? customWeeklySchedule[diaIndex.toString()] || customWeeklySchedule[diaIndex]
      : null;

    const source =
      Array.isArray(scheduleFromConfig) && scheduleFromConfig.length > 0
        ? scheduleFromConfig
        : OFFICIAL_RADAR_SCHEDULE[diaIndex] || [];

    const isNightWeekend = diaIndex === 5 || diaIndex === 6;

    return source.map((item: any) => {
      let lot = 0;
      if (item.lotacao !== undefined && item.lotacao !== null) {
        lot = Number(item.lotacao);
      } else if (item.pct !== undefined) {
        lot = Math.round((Number(item.pct) / 100) * 60);
      }
      let val = item.val;
      if (val === undefined && item.start_time) {
        const parts = String(item.start_time).split(':');
        val = parseInt(parts[0], 10) + parseInt(parts[1] || '0', 10) / 60;
      }
      const sortVal = val !== undefined ? (val < 6 ? val + 24 : val) : -1;
      const autoInterativos =
        sortVal >= 0 &&
        (isNightWeekend ? sortVal >= 24.5 && sortVal < 26.0 : sortVal >= 20.5 && sortVal < 22.0);

      return {
        time: item.time || item.start_time || '',
        lotacao: lot,
        vibe: item.vibe || 'Movimento ativo',
        isInterativos: item.isInterativos !== undefined ? Boolean(item.isInterativos) : autoInterativos,
      };
    });
  }, [diaIndex, customWeeklySchedule]);

  const eventInfo = EVENTOS_INFO[activeDia] || EVENTOS_INFO['sábado'];
  const yTicks = [60, 50, 40, 30, 20, 10];
  const maxY = 62;

  return (
    <div className="w-full my-8 flex flex-col items-center">
      {/* Abas começando pelo SÁBADO */}
      <div
        id="tabs"
        className="w-full max-w-[1000px] flex justify-between items-center gap-1.5 sm:gap-2 my-4 px-1 box-border select-none overflow-x-auto"
      >
        {DIAS_TABS.map((dia) => {
          const isActive = dia === activeDia;
          const isOpenDay = EVENTOS_INFO[dia]?.aberto;
          return (
            <button
              key={dia}
              type="button"
              data-dia={dia}
              onClick={() => {
                setActiveDia(dia);
                setHoveredIdx(null);
              }}
              className={`flex-1 py-2 sm:py-2.5 px-2 text-center cursor-pointer font-oswald text-xs sm:text-sm uppercase font-bold rounded-[8px] transition-all duration-200 select-none whitespace-nowrap border ${
                isActive
                  ? 'bg-[#3b4cff] text-white border-[#3b4cff]'
                  : isOpenDay
                  ? 'bg-black text-white border-white/15 hover:border-[#3b4cff]/60 hover:bg-[#051545]/40'
                  : 'bg-black text-gray-500 border-white/10 hover:border-white/25'
              }`}
            >
              {dia.charAt(0).toUpperCase() + dia.slice(1)}
            </button>
          );
        })}
      </div>

      {/* Container do Gráfico */}
      <div
        id="chartContainer"
        className="w-full max-w-[1000px] min-h-[380px] sm:min-h-[440px] p-4 sm:p-6 bg-[#02040a] rounded-[14px] border border-white/15 relative flex flex-col justify-between"
      >
        {/* Cabeçalho do Dia */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-oswald uppercase text-xs tracking-widest text-[#3b4cff] font-bold">
                {activeDia === diaHoje ? '📍 HOJE NO CLUBE • ' : ''}
                {activeDia.toUpperCase()}
              </span>
              {eventInfo.interativos && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[5px] bg-[#d10a0a]/20 border border-[#d10a0a]/60 text-[#ff4d4d] font-oswald text-[11px] uppercase font-bold tracking-wider">
                  <Sparkle size={12} weight="fill" />
                  {eventInfo.interativos}
                </span>
              )}
            </div>
            <h4 className="font-oswald font-bold uppercase text-base sm:text-lg text-white tracking-wide mt-1">
              {eventInfo.nome}
            </h4>
          </div>

          <div className="flex items-center gap-2 text-xs font-oswald uppercase text-gray-300 bg-white/5 border border-white/10 px-3 py-1.5 rounded-[8px] self-start sm:self-auto">
            <Clock size={16} className="text-[#3b4cff]" weight="bold" />
            <span>{eventInfo.horario}</span>
          </div>
        </div>

        {/* Gráfico Visual de Barras */}
        <div className="relative w-full h-[260px] sm:h-[300px] flex items-stretch mt-2 mb-2">
          <div className="w-8 sm:w-10 flex flex-col justify-between text-right pr-2 text-[10px] sm:text-xs font-mono text-gray-400 select-none pb-7">
            {yTicks.map((val) => (
              <span key={val} className="leading-none">
                {val}
              </span>
            ))}
            <span className="leading-none">0</span>
          </div>

          <div className="relative flex-1 flex flex-col justify-between pb-7">
            <div className="absolute inset-0 bottom-7 pointer-events-none flex flex-col justify-between">
              {yTicks.map((val) => (
                <div key={val} className="w-full border-b border-white/10 border-dashed" />
              ))}
              <div className="w-full border-b border-white/20" />
            </div>

            {eventInfo.aberto ? (
              <div className="relative z-10 w-full h-full flex items-end justify-between gap-1.5 sm:gap-3 px-1 sm:px-3">
                {chartData.map((bar, idx) => {
                  const isHovered = hoveredIdx === idx;
                  const heightPct = Math.min(
                    100,
                    Math.max(bar.lotacao > 0 ? 8 : 0, (bar.lotacao / maxY) * 100)
                  );
                  const isFirstInterativos =
                    bar.isInterativos && (idx === 0 || !chartData[idx - 1]?.isInterativos);

                  return (
                    <div
                      key={`${bar.time}-${idx}`}
                      className="relative flex-1 h-full flex flex-col items-center justify-end group cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => setHoveredIdx(isHovered ? null : idx)}
                    >
                      {/* Tooltip */}
                      <div
                        className={`absolute bottom-full mb-2 z-30 transition-all duration-150 pointer-events-none whitespace-nowrap ${
                          isHovered
                            ? 'opacity-100 translate-y-0 scale-100'
                            : 'opacity-0 translate-y-1 scale-95'
                        }`}
                      >
                        <div
                          className={`px-3 py-1.5 rounded-[8px] bg-black/95 border text-center ${
                            bar.isInterativos ? 'border-[#ff4d4d]' : 'border-[#3b4cff]'
                          }`}
                        >
                          <span
                            className={`block font-oswald text-xs sm:text-sm uppercase font-bold ${
                              bar.isInterativos ? 'text-[#ff4d4d]' : 'text-[#3b4cff]'
                            }`}
                          >
                            {bar.isInterativos ? '⭐ INTERATIVOS • ' : ''}
                            {bar.time} • {bar.lotacao}% de Lotação
                          </span>
                          {bar.vibe && (
                            <span className="block font-barlow text-[11px] sm:text-xs text-gray-200 mt-0.5">
                              {bar.vibe}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Micro-tag acima da janela dos interativos */}
                      {isFirstInterativos && (
                        <span className="mb-1 px-1.5 py-0.5 rounded bg-[#d10a0a] border border-[#ff4d4d]/70 text-white font-oswald text-[9px] font-bold uppercase tracking-wider whitespace-nowrap">
                          ★ INTERATIVOS
                        </span>
                      )}

                      {/* Barra */}
                      <div
                        className="w-full max-w-[36px] sm:max-w-[46px] rounded-t-[6px] transition-all duration-200 relative"
                        style={{
                          height: `${heightPct}%`,
                          minHeight: bar.lotacao > 0 ? '6px' : '0px',
                          background: bar.isInterativos
                            ? 'linear-gradient(to top, #5c0606 0%, #d10a0a 65%, #ff3b3b 100%)'
                            : 'linear-gradient(to top, #1c1a8f 0%, #d10a0a 85%, #e61919 100%)',
                          border: bar.isInterativos ? '1.5px solid #ff4d4d' : 'none',
                          borderBottom: 'none',
                          opacity: isHovered ? 1 : bar.isInterativos ? 0.95 : 0.72,
                        }}
                      />

                      {/* Rótulo de Horário */}
                      <span
                        className={`absolute -bottom-6 font-oswald text-[10px] sm:text-xs uppercase tracking-wider transition-colors ${
                          bar.isInterativos
                            ? 'text-[#ff4d4d] font-bold'
                            : isHovered
                            ? 'text-white font-bold'
                            : 'text-gray-300'
                        }`}
                      >
                        {bar.time}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="relative z-10 w-full h-full flex flex-col items-center justify-center text-center p-6 bg-black/60 rounded-[10px] border border-white/10">
                <span className="text-3xl mb-2">🔒</span>
                <span className="font-oswald text-base sm:text-lg text-white uppercase font-bold tracking-wider">
                  Clube Fechado ({activeDia.toUpperCase()})
                </span>
                <span className="font-barlow text-xs sm:text-sm text-gray-400 max-w-md mt-1">
                  {eventInfo.descricao}
                </span>
                <div className="mt-3 px-3 py-1 rounded bg-[#3b4cff]/20 border border-[#3b4cff]/50 text-white font-oswald text-xs uppercase font-bold tracking-widest">
                  Aberto Sexta e Sábado (21h às 05h) • Domingo e Segunda (16h às 23h)
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Legenda e Rodapé */}
        <div className="mt-7 pt-3.5 border-t border-white/10 flex flex-col gap-3 text-xs font-barlow text-gray-400">
          {eventInfo.aberto && (
            <div className="flex flex-wrap items-center gap-4 font-oswald uppercase tracking-wider text-[11px]">
              <span className="inline-flex items-center gap-2 text-gray-300">
                <span
                  className="w-3 h-3 rounded-sm inline-block"
                  style={{ background: 'linear-gradient(135deg, #1c1a8f 0%, #d10a0a 100%)' }}
                />
                Movimentação Geral
              </span>
              <span className="inline-flex items-center gap-2 text-[#ff4d4d] font-bold">
                <span
                  className="w-3 h-3 rounded-sm inline-block border border-[#ff4d4d]"
                  style={{ background: 'linear-gradient(135deg, #8f0808 0%, #d10a0a 100%)' }}
                />
                ★ Horário dos Interativos ({interativosWin.label})
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Fire size={18} className="text-[#d10a0a]" weight="fill" />
              <span className="text-gray-300">
                <strong className="text-white">Horário de Pico:</strong> {eventInfo.pico}
              </span>
            </div>
            <div className="text-gray-400">{eventInfo.descricao}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
