import React, { useState } from 'react';
import { X, FilePdf, Calendar, DownloadSimple, CheckSquare, Square } from '@phosphor-icons/react';
import { generateDREPDF, DREExportOptions } from '../../../lib/dreExportPdf';

interface DREExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: any;
  currentPeriodName?: string;
  currentStart?: Date;
  currentEnd?: Date;
}

const MESES = [
  { num: 1, nome: 'Janeiro' },
  { num: 2, nome: 'Fevereiro' },
  { num: 3, nome: 'Março' },
  { num: 4, nome: 'Abril' },
  { num: 5, nome: 'Maio' },
  { num: 6, nome: 'Junho' },
  { num: 7, nome: 'Julho' },
  { num: 8, nome: 'Agosto' },
  { num: 9, nome: 'Setembro' },
  { num: 10, nome: 'Outubro' },
  { num: 11, nome: 'Novembro' },
  { num: 12, nome: 'Dezembro' }
];

const ANOS = [2026, 2025, 2024, 2023, 2022];

export function DREExportModal({
  isOpen,
  onClose,
  data,
  currentPeriodName = 'Este Mês',
  currentStart,
  currentEnd
}: DREExportModalProps) {
  const [mode, setMode] = useState<'atual' | 'mes' | 'intervalo' | 'ano'>('atual');
  const [selectedAno, setSelectedAno] = useState<number>(2026);
  const [selectedMes, setSelectedMes] = useState<number>(new Date().getMonth() + 1);
  const [mesInicio, setMesInicio] = useState<number>(1);
  const [mesFim, setMesFim] = useState<number>(new Date().getMonth() + 1);
  const [incluirDetalhamento, setIncluirDetalhamento] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleDownload = async () => {
    setGenerating(true);
    try {
      let start: Date;
      let end: Date;
      let periodoDescricao: string;

      if (mode === 'atual') {
        start = currentStart || data.start || new Date(2026, new Date().getMonth(), 1);
        end = currentEnd || data.end || new Date(2026, new Date().getMonth() + 1, 0, 23, 59, 59);
        periodoDescricao = currentPeriodName;
      } else if (mode === 'mes') {
        start = new Date(selectedAno, selectedMes - 1, 1, 0, 0, 0);
        end = new Date(selectedAno, selectedMes, 0, 23, 59, 59, 999);
        const mNome = MESES.find(m => m.num === selectedMes)?.nome || `Mês ${selectedMes}`;
        periodoDescricao = `${mNome} de ${selectedAno}`;
      } else if (mode === 'intervalo') {
        const mIni = Math.min(mesInicio, mesFim);
        const mF = Math.max(mesInicio, mesFim);
        start = new Date(selectedAno, mIni - 1, 1, 0, 0, 0);
        end = new Date(selectedAno, mF, 0, 23, 59, 59, 999);
        const mNomeIni = MESES.find(m => m.num === mIni)?.nome || `Mês ${mIni}`;
        const mNomeF = MESES.find(m => m.num === mF)?.nome || `Mês ${mF}`;
        periodoDescricao = `${mNomeIni} a ${mNomeF} de ${selectedAno}`;
      } else {
        // Ano Completo
        start = new Date(selectedAno, 0, 1, 0, 0, 0);
        end = new Date(selectedAno, 11, 31, 23, 59, 59, 999);
        periodoDescricao = `Ano Completo de ${selectedAno}`;
      }

      const options: DREExportOptions = {
        periodoDescricao,
        start,
        end,
        ano: selectedAno,
        mesInicio: mode === 'mes' ? selectedMes : mesInicio,
        mesFim: mode === 'mes' ? selectedMes : mesFim,
        incluirDetalhamentoCustos: incluirDetalhamento,
        isMultiMes: mode === 'intervalo' || mode === 'ano'
      };

      await generateDREPDF(data, options);
      onClose();
    } catch (err) {
      console.error('Erro ao gerar PDF do DRE:', err);
      alert('Erro ao gerar o relatório em PDF. Tente novamente.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-[#111] border border-white/20 rounded-2xl w-full max-w-lg shadow-2xl p-6 text-white font-barlow relative">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#d10a0a]/20 border border-[#d10a0a]/40 flex items-center justify-center text-[#d10a0a]">
              <FilePdf size={24} weight="fill" />
            </div>
            <div>
              <h3 className="font-oswald uppercase text-lg tracking-wider text-white font-bold">
                Exportar DRE Detalhado em PDF
              </h3>
              <p className="text-xs text-gray-400">
                Demonstração de Resultado do Exercício com custos fixos ativos
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Seleção do Tipo de Período */}
        <div className="space-y-4">
          <div>
            <label className="font-oswald uppercase text-xs tracking-widest text-[#d10a0a] block mb-2 font-bold">
              Selecione o Período para o DRE:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('atual')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  mode === 'atual'
                    ? 'border-[#d10a0a] bg-[#d10a0a]/15 text-white shadow-md'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                <div className="font-oswald uppercase text-xs font-bold text-white">
                  Período Atual da Tela
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5 truncate">
                  {currentPeriodName}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('mes')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  mode === 'mes'
                    ? 'border-[#d10a0a] bg-[#d10a0a]/15 text-white shadow-md'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                <div className="font-oswald uppercase text-xs font-bold text-white">
                  Mês Específico
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  Escolher 1 mês avulso
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('intervalo')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  mode === 'intervalo'
                    ? 'border-[#d10a0a] bg-[#d10a0a]/15 text-white shadow-md'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                <div className="font-oswald uppercase text-xs font-bold text-white">
                  Intervalo de Meses
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  Vários meses do ano
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('ano')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  mode === 'ano'
                    ? 'border-[#d10a0a] bg-[#d10a0a]/15 text-white shadow-md'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                <div className="font-oswald uppercase text-xs font-bold text-white">
                  Ano Completo
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  Consolidado de 12 meses
                </div>
              </button>
            </div>
          </div>

          {/* Configurações de Mês / Ano */}
          {mode === 'mes' && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 grid grid-cols-2 gap-3 animate-in fade-in">
              <div>
                <label className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 block mb-1">
                  Mês
                </label>
                <select
                  value={selectedMes}
                  onChange={(e) => setSelectedMes(Number(e.target.value))}
                  className="w-full bg-black border border-white/20 p-2.5 rounded text-white text-xs outline-none focus:border-[#d10a0a]"
                >
                  {MESES.map((m) => (
                    <option key={m.num} value={m.num}>
                      {m.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 block mb-1">
                  Ano
                </label>
                <select
                  value={selectedAno}
                  onChange={(e) => setSelectedAno(Number(e.target.value))}
                  className="w-full bg-black border border-white/20 p-2.5 rounded text-white text-xs outline-none focus:border-[#d10a0a]"
                >
                  {ANOS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {mode === 'intervalo' && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3 animate-in fade-in">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 block mb-1">
                    Do Mês
                  </label>
                  <select
                    value={mesInicio}
                    onChange={(e) => setMesInicio(Number(e.target.value))}
                    className="w-full bg-black border border-white/20 p-2.5 rounded text-white text-xs outline-none focus:border-[#d10a0a]"
                  >
                    {MESES.map((m) => (
                      <option key={m.num} value={m.num}>
                        {m.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 block mb-1">
                    Até o Mês
                  </label>
                  <select
                    value={mesFim}
                    onChange={(e) => setMesFim(Number(e.target.value))}
                    className="w-full bg-black border border-white/20 p-2.5 rounded text-white text-xs outline-none focus:border-[#d10a0a]"
                  >
                    {MESES.map((m) => (
                      <option key={m.num} value={m.num}>
                        {m.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 block mb-1">
                  Ano de Referência
                </label>
                <select
                  value={selectedAno}
                  onChange={(e) => setSelectedAno(Number(e.target.value))}
                  className="w-full bg-black border border-white/20 p-2.5 rounded text-white text-xs outline-none focus:border-[#d10a0a]"
                >
                  {ANOS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {mode === 'ano' && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 animate-in fade-in">
              <label className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 block mb-1">
                Selecione o Ano Completo
              </label>
              <select
                value={selectedAno}
                onChange={(e) => setSelectedAno(Number(e.target.value))}
                className="w-full bg-black border border-white/20 p-2.5 rounded text-white text-xs outline-none focus:border-[#d10a0a]"
              >
                {ANOS.map((a) => (
                  <option key={a} value={a}>
                    Exercício {a} (12 Meses)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Opção Detalhamento */}
          <div
            onClick={() => setIncluirDetalhamento(!incluirDetalhamento)}
            className="flex items-center gap-2.5 p-3 rounded-lg bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors"
          >
            {incluirDetalhamento ? (
              <CheckSquare size={20} weight="fill" className="text-[#d10a0a]" />
            ) : (
              <Square size={20} className="text-gray-500" />
            )}
            <span className="text-xs text-gray-300 select-none">
              Incluir tabela com o detalhamento nominal de cada Custo Fixo ativo (Estrutura, Insumos, Estratégicos, Operacionais)
            </span>
          </div>
        </div>

        {/* Footer com Botões */}
        <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border border-white/20 text-gray-300 hover:text-white hover:bg-white/10 font-oswald uppercase text-xs tracking-wider transition-colors"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={generating}
            className="px-5 py-2.5 rounded-lg bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold uppercase text-xs tracking-wider flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(209,10,10,0.4)] disabled:opacity-50 cursor-pointer"
          >
            {generating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Gerando PDF...</span>
              </>
            ) : (
              <>
                <DownloadSimple size={16} weight="bold" />
                <span>Baixar PDF Detalhado</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
