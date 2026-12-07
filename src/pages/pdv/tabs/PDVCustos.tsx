import React, { useState, useEffect, useRef } from "react";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { Trash, Plus, Warning } from "@phosphor-icons/react";
import {
  CUSTOS_SEED_DATA,
  ensurePdvCustosSeeded,
} from "../../../utils/pdvSeedHelper";

const CATEGORIAS = ["ESTRUTURA", "INSUMOS", "ESTRATÉGICOS", "OPERACIONAIS"];
const FREQUENCIAS = ["Mensal", "Semanal", "Diário", "Fixo/Prazo"];

export function PDVCustos({ theme = "light" }: any) {
  const isLight = theme === "light";
  const [custos, setCustos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const seedAttemptedRef = useRef(false);

  useEffect(() => {
    if (!seedAttemptedRef.current) {
      seedAttemptedRef.current = true;
      ensurePdvCustosSeeded().catch((err) => {
        console.warn("[PDVCustos] Aviso ao garantir custos padrão:", err);
      });
    }

    const unsubscribe = onSnapshot(
      collection(db, "custos"),
      (snap) => {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCustos(data);
        setLoading(false);
      },
      (error) => {
        console.error(error);
        setCustos((prev) => (prev.length > 0 ? prev : CUSTOS_SEED_DATA));
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, []);

  const handleAdd = async (categoria: string) => {
    await addDoc(collection(db, "custos"), {
      categoria,
      nome: "",
      valor: 0,
      frequencia: "Mensal",
      duracaoMeses: 1,
      vencimento: "",
      observacao: "",
    });
  };

  const handleUpdate = async (id: string, field: string, value: any) => {
    await updateDoc(doc(db, "custos", id), {
      [field]: value,
    });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Tem certeza que deseja remover este custo?")) {
      await deleteDoc(doc(db, "custos", id));
    }
  };

  const totalGeralMensal = custos
    .filter((c) => c.ativo !== false)
    .reduce((acc, curr) => {
      const v = Number(curr.valor || 0);
      if (curr.frequencia === "Semanal") return acc + v * 4.33;
      if (curr.frequencia === "Diário") return acc + v * 30.4;
      return acc + v;
    }, 0);

  const totalPorCategoria = CATEGORIAS.reduce((map, cat) => {
    map[cat] = custos
      .filter((c) => c.categoria === cat && c.ativo !== false)
      .reduce((acc, curr) => acc + Number(curr.valor || 0), 0);
    return map;
  }, {} as Record<string, number>);

  if (loading && custos.length === 0)
    return (
      <div className={`p-4 font-barlow ${isLight ? "text-slate-600" : "text-gray-400"}`}>Carregando custos...</div>
    );

  return (
    <div className="flex flex-col gap-8 font-barlow pb-10">
      <div className={`border p-6 rounded-lg shadow-sm transition-colors ${isLight ? "bg-white border-2 border-[#d10a0a]/40 text-slate-800 shadow-sm" : "bg-black border-white/10 text-white"}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-white/10">
          <div>
            <h2 className={`font-oswald text-2xl uppercase tracking-widest mb-1 ${isLight ? "text-slate-900" : "text-white"}`}>
              Gestão de Custos Fixos
            </h2>
            <p className={`text-sm ${isLight ? "text-slate-500" : "text-gray-400"}`}>
              Centros de custo mensais ativos e contabilizados automaticamente no DRE e no cálculo do Lucro Líquido da aba Relatórios.
            </p>
          </div>
          <div className="text-right flex flex-col items-start md:items-end">
            <span className="text-xs uppercase font-oswald text-gray-400 tracking-wider">Total de Custos Mensais</span>
            <span className="text-3xl font-alfa text-[#d10a0a]">
              R$ {totalGeralMensal.toFixed(2).replace(".", ",")}
            </span>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Ativos e integrados ao DRE e Relatórios
            </div>
          </div>
        </div>

        {/* Resumo por Categoria */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
          {CATEGORIAS.map((cat) => (
            <div key={cat} className={`p-3 rounded border ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#111] border-white/10"}`}>
              <span className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 block mb-1">
                {cat}
              </span>
              <span className={`font-bold text-base ${isLight ? "text-slate-900" : "text-white"}`}>
                R$ {(totalPorCategoria[cat] || 0).toFixed(2).replace(".", ",")}
              </span>
            </div>
          ))}
        </div>
      </div>

      {CATEGORIAS.map((cat) => {
        const catCustos = custos.filter((c) => c.categoria === cat);
        const catTotal = catCustos.reduce(
          (acc, curr) => acc + (curr.ativo !== false ? Number(curr.valor || 0) : 0),
          0,
        );

        return (
          <div
            key={cat}
            className={`border rounded-lg overflow-hidden transition-colors shadow-sm ${isLight ? "bg-white border-2 border-[#d10a0a]/40 shadow-sm" : "bg-[#111] border-white/10"}`}
          >
            <div className={`border-b p-4 flex justify-between items-center ${isLight ? "bg-slate-50 border-slate-200" : "bg-black border-white/10"}`}>
              <h3 className="font-oswald text-[#d10a0a] text-lg uppercase tracking-widest">
                CUSTOS {cat}
              </h3>
              <div className={`font-bold text-lg ${isLight ? "text-slate-900" : "text-white"}`}>
                Total: R$ {catTotal.toFixed(2).replace(".", ",")}
              </div>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className={`w-full text-left whitespace-nowrap text-sm min-w-[850px] ${isLight ? "text-slate-800" : "text-gray-300"}`}>
                <thead className={`uppercase tracking-widest text-xs font-oswald border-b ${isLight ? "bg-slate-100 text-slate-600 border-slate-200" : "bg-black/50 text-gray-500 border-white/10"}`}>
                  <tr>
                    <th className="p-3">Nome / Descrição</th>
                    <th className="p-3">Valor (R$)</th>
                    <th className="p-3">Frequência</th>
                    <th className="p-3">Duração (Meses)</th>
                    <th className="p-3">Vencimento (Dia/Data)</th>
                    <th className="p-3">Observação / Favorecido</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {catCustos.map((c) => {
                    const today = new Date();
                    let isVencido = false;
                    if (c.vencimento) {
                      const match = c.vencimento.match(
                        /^(\d{4})-(\d{2})-(\d{2})$/,
                      );
                      const matchDM = c.vencimento.match(
                        /^(\d{1,2})\/(\d{1,2})$/,
                      );
                      if (match) {
                        const vDate = new Date(c.vencimento);
                        if (vDate < today) isVencido = true;
                      } else if (matchDM) {
                        const dia = parseInt(matchDM[1], 10);
                        const mes = parseInt(matchDM[2], 10) - 1;
                        const vDate = new Date(today.getFullYear(), mes, dia);
                        if (vDate < today) isVencido = true;
                      } else {
                        // Dia do mês (ex: 05, 10, 15)
                        const dia = parseInt(c.vencimento, 10);
                        if (!isNaN(dia) && today.getDate() > dia) {
                          isVencido = true;
                        }
                      }
                    }

                    const isItemAtivo = c.ativo !== false;

                    return (
                      <tr
                        key={c.id}
                        className={`border-b transition-colors ${
                          !isItemAtivo
                            ? "opacity-50 bg-black/40"
                            : isLight
                              ? "border-slate-100 hover:bg-slate-50 text-slate-800"
                              : "border-white/5 hover:bg-white/5 text-gray-300"
                        }`}
                      >
                        <td className="p-2">
                          <input
                            type="text"
                            value={c.nome}
                            onChange={(e) =>
                              handleUpdate(c.id, "nome", e.target.value)
                            }
                            placeholder="Ex: Aluguel"
                            className={`p-2 rounded w-full outline-none transition-colors border ${isLight ? "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-black border-white/10 text-white focus:border-[#d10a0a]"}`}
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            value={c.valor || ""}
                            onChange={(e) =>
                              handleUpdate(
                                c.id,
                                "valor",
                                Number(e.target.value),
                              )
                            }
                            placeholder="0.00"
                            className={`p-2 rounded w-24 outline-none transition-colors border ${isLight ? "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-black border-white/10 text-white focus:border-[#d10a0a]"}`}
                          />
                        </td>
                        <td className="p-2">
                          <select
                            value={c.frequencia}
                            onChange={(e) =>
                              handleUpdate(c.id, "frequencia", e.target.value)
                            }
                            className={`p-2 rounded outline-none transition-colors border ${isLight ? "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-black border-white/10 text-white focus:border-[#d10a0a]"}`}
                          >
                            {FREQUENCIAS.map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            disabled={c.frequencia !== "Fixo/Prazo" && c.frequencia !== "Mensal"}
                            value={c.duracaoMeses || ""}
                            onChange={(e) =>
                              handleUpdate(
                                c.id,
                                "duracaoMeses",
                                Number(e.target.value),
                              )
                            }
                            placeholder="N/A"
                            className={`p-2 rounded w-20 outline-none transition-colors border disabled:opacity-50 ${isLight ? "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-black border-white/10 text-white focus:border-[#d10a0a]"}`}
                          />
                        </td>
                        <td className="p-2 relative">
                          <input
                            type="text"
                            value={c.vencimento}
                            onChange={(e) =>
                              handleUpdate(c.id, "vencimento", e.target.value)
                            }
                            placeholder="Ex: 05, ou 2026-07-15"
                            className={`p-2 rounded w-full outline-none transition-colors border ${isLight ? "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-black border-white/10 text-white focus:border-[#d10a0a]"}`}
                          />
                          {isVencido && (
                            <span
                              title="Vencido!"
                              className="absolute right-4 top-1/2 -translate-y-1/2"
                            >
                              <Warning size={16} className="text-red-500" />
                            </span>
                          )}
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={c.observacao}
                            onChange={(e) =>
                              handleUpdate(c.id, "observacao", e.target.value)
                            }
                            placeholder="Detalhes..."
                            className={`p-2 rounded w-full outline-none transition-colors border ${isLight ? "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-[#d10a0a]" : "bg-black border-white/10 text-white focus:border-[#d10a0a]"}`}
                          />
                        </td>
                        <td className="p-2 text-center">
                          <button
                            onClick={() => handleUpdate(c.id, "ativo", !isItemAtivo)}
                            title={isItemAtivo ? "Clique para inativar" : "Clique para ativar"}
                            className={`px-2.5 py-1 rounded text-xs font-oswald uppercase tracking-wider flex items-center gap-1.5 mx-auto transition-colors ${
                              isItemAtivo
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
                                : "bg-gray-500/15 text-gray-400 border border-gray-500/30 hover:bg-gray-500/25"
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full ${isItemAtivo ? "bg-emerald-400 animate-pulse" : "bg-gray-500"}`}></span>
                            {isItemAtivo ? "ATIVO" : "INATIVO"}
                          </button>
                        </td>
                        <td className="p-2 text-center">
                          <button
                            onClick={() => handleDelete(c.id)}
                            className="text-red-500 hover:text-red-400 p-2 transition-colors"
                          >
                            <Trash size={20} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className={`p-4 border-t ${isLight ? "border-slate-200" : "border-white/10"}`}>
              <button
                onClick={() => handleAdd(cat)}
                className={`flex items-center gap-2 text-[#d10a0a] font-oswald uppercase tracking-widest text-sm transition-colors ${isLight ? "hover:text-slate-900" : "hover:text-white"}`}
              >
                <Plus size={16} /> Adicionar Custo
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
