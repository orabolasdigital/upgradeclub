import React, { useEffect } from "react";
import { TabProps } from "./types";
import {
  FilePdf,
  FileCsv,
  CheckCircle,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  generateFechamentoPDF,
  generateFechamentoExcel,
} from "../../../../lib/fechamentoExport";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../../../lib/firebase";

import { parseDateAny } from '../../../../utils/dateUtils';

export function FechamentoTab({ data }: TabProps) {
  const caixas = data.caixas.sort(
    (a, b) =>
      parseDateAny(b.dataFechamento).getTime() -
      parseDateAny(a.dataFechamento).getTime(),
  );

  // One-off fix for yesterday's caixa
  useEffect(() => {
    caixas.forEach((cx) => {
      if (cx.dataFechamento && cx.dataFechamento.includes("2026-06-25")) {
        if (cx.dataAbertura !== "2026-06-25T21:00:00.000Z") {
          updateDoc(doc(db, "caixas_fechados", cx.id), {
            dataAbertura: "2026-06-25T21:00:00.000Z",
          });
          cx.dataAbertura = "2026-06-25T21:00:00.000Z";
        }
      }
    });
  }, [caixas]);

  return (
    <div className="flex flex-col gap-6 font-barlow animate-in fade-in">
      <div className="bg-[#111] border border-white/10 rounded overflow-hidden">
        <div className="max-h-[70vh] overflow-y-auto custom-scrollbar">
          <table className="w-full text-left whitespace-nowrap text-sm text-gray-300">
            <thead className="bg-black text-[#d10a0a] uppercase tracking-widest text-xs font-oswald border-b border-white/10 sticky top-0 z-10">
              <tr>
                <th className="p-4">Data Fechamento</th>
                <th className="p-4">Operador</th>
                <th className="p-4 text-right">Valor Sistema</th>
                <th className="p-4 text-right">Valor Informado</th>
                <th className="p-4 text-right">Diferença</th>
                <th className="p-4">Status</th>
                <th className="p-4">Ações</th>
              </tr>
            </thead>
            <tbody>
              {caixas.map((cx) => {
                const sist =
                  (cx.totalDinheiroSistema || 0) +
                  (cx.totalMaquininhaSistema || 0);
                const inf =
                  (cx.totalDinheiroInformado || 0) +
                  (cx.totalMaquininhaInformado || 0);
                const diff = (cx.diffDinheiro || 0) + (cx.diffMaquininha || 0);
                const isCorrect = !cx.hasDivergence;

                return (
                  <tr
                    key={cx.id}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="p-4">
                      {parseDateAny(cx.dataFechamento).toLocaleString("pt-BR")}
                    </td>
                    <td className="p-4 text-white">
                      {cx.funcionario || cx.usuarioNome || "N/A"}
                    </td>
                    <td className="p-4 text-right">
                      R$ {sist.toFixed(2).replace(".", ",")}
                    </td>
                    <td className="p-4 text-right">
                      R$ {inf.toFixed(2).replace(".", ",")}
                    </td>
                    <td className="p-4 text-right font-bold text-white">
                      R$ {diff.toFixed(2).replace(".", ",")}
                    </td>
                    <td className="p-4">
                      {isCorrect ? (
                        <span className="flex items-center gap-1 text-green-500 bg-green-500/10 px-2 py-1 rounded text-xs uppercase tracking-wider font-bold">
                          <CheckCircle size={14} /> Correto
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-red-500 bg-red-500/10 px-2 py-1 rounded text-xs uppercase tracking-wider font-bold">
                          <WarningCircle size={14} /> Divergente
                        </span>
                      )}
                    </td>
                    <td className="p-4 flex gap-2">
                      <button
                        onClick={() => generateFechamentoPDF(cx)}
                        className="bg-red-600/20 hover:bg-red-600/40 text-red-400 p-1.5 rounded transition-colors"
                        title="Exportar PDF"
                      >
                        <FilePdf size={18} />
                      </button>
                      <button
                        onClick={() => generateFechamentoExcel(cx)}
                        className="bg-green-600/20 hover:bg-green-600/40 text-green-400 p-1.5 rounded transition-colors"
                        title="Exportar Planilha"
                      >
                        <FileCsv size={18} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {caixas.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    Nenhum fechamento no período.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
