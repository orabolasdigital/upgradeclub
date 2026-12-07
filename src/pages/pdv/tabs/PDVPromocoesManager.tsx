import React, { useState, useEffect } from 'react';
import { Plus, Trash, FloppyDisk, Pencil, Copy, Eye, EyeSlash, ArrowsClockwise } from '@phosphor-icons/react';
import { db } from '../../../lib/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { getOfficialPromotions } from '../../../utils/promocoes';

const ALL_WEEK_DAYS = ['Segunda', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const DEPRECATED_IDS = new Set([
  'promo_club_fist',
  'promo_all_leather',
  'promo_semanada',
  'promo_desafio_noite',
  'promo_voucher_consuma',
]);
const DEPRECATED_NAMES = new Set([
  'CLUB FIST',
  'ALL LEATHER',
  'SEMANADA',
  'DESAFIO DA NOITE',
  'VOUCHER CONSUMA',
]);

function buildDefaultPDVPromos() {
  return getOfficialPromotions().map((p) => ({
    id: p.id,
    order: p.order,
    nome: p.nomePDV,
    descricao: p.descricaoPDV,
    destaque: !!p.destaque,
    status: p.status,
    tipo: p.tipo,
    valor: p.valor,
    creditoConcedido: p.creditoConcedido,
    diasDisponiveis: p.diasDisponiveis,
    eventosDisponiveis: p.eventosDisponiveis,
    horarioInicio: p.horarioInicio,
    horarioFim: p.horarioFim,
    itensAutomaticos: p.itensAutomaticos,
    tipoDesconto: p.tipoDesconto,
    observacoes: p.observacoes,
    regras: p.regras || {},
    beneficio: p.beneficio || {},
    updatedAt: new Date().toISOString(),
  }));
}

export function PDVPromocoesManager() {
  const [promocoes, setPromocoes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingOfficial, setSyncingOfficial] = useState(false);
  const [editingPromo, setEditingPromo] = useState<any>(null);

  useEffect(() => {
    fetchPromos();
  }, []);

  const fetchPromos = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'promocoes'));
      const defaultPromos = buildDefaultPDVPromos();

      if (snap.empty) {
        for (const p of defaultPromos) {
          await setDoc(doc(db, 'promocoes', p.id), p);
        }
        setPromocoes(defaultPromos);
      } else {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const orderMap = new Map<string, number>(defaultPromos.map((p) => [p.id, p.order]));

        const filtered = data
          .filter(
            (p: any) =>
              !DEPRECATED_IDS.has(p.id) &&
              !DEPRECATED_NAMES.has(String(p.nome || '').toUpperCase().trim())
          )
          .sort((a: any, b: any) => {
            const oa = a.order ?? orderMap.get(a.id) ?? 99;
            const ob = b.order ?? orderMap.get(b.id) ?? 99;
            return oa - ob;
          });

        setPromocoes(filtered);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleSyncOfficialPromos = async () => {
    if (
      !window.confirm(
        'Deseja sincronizar as 7 promoções oficiais vigentes (Replay em destaque, Novatos R$ 45, First Time R$ 35, Upgrade Boy, VIP Niver, Junte e Ganhe e Top Membro) no banco de dados?'
      )
    ) {
      return;
    }
    setSyncingOfficial(true);
    try {
      const official = buildDefaultPDVPromos();
      for (const p of official) {
        await setDoc(doc(db, 'promocoes', p.id), p, { merge: true });
      }
      for (const oldId of DEPRECATED_IDS) {
        await deleteDoc(doc(db, 'promocoes', oldId)).catch(() => {});
      }
      await fetchPromos();
      alert('Promoções oficiais sincronizadas com sucesso!');
    } catch (err) {
      console.error(err);
      alert('Erro ao sincronizar promoções oficiais.');
    } finally {
      setSyncingOfficial(false);
    }
  };

  const handleCreateNew = () => {
    setEditingPromo({
      nome: 'NOVA PROMOÇÃO',
      descricao: '',
      order: 99,
      status: 'Ativa',
      tipo: 'Balcao',
      valor: 0,
      creditoConcedido: 0,
      diasDisponiveis: ['Segunda', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
      eventosDisponiveis: [],
      horarioInicio: '',
      horarioFim: '',
      itensAutomaticos: [],
      tipoDesconto: 'ValorFixo',
      observacoes: '',
      regras: {},
      beneficio: {},
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPromo) return;
    try {
      const id = editingPromo.id || `promo_${Date.now()}`;
      await setDoc(
        doc(db, 'promocoes', id),
        {
          ...editingPromo,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      alert('Promoção salva!');
      setEditingPromo(null);
      fetchPromos();
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar.');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Deseja realmente excluir esta promoção?')) {
      await deleteDoc(doc(db, 'promocoes', id));
      fetchPromos();
    }
  };

  const handleDuplicate = async (promo: any) => {
    const newPromo = { ...promo };
    delete newPromo.id;
    newPromo.nome = `${promo.nome} (Cópia)`;
    newPromo.status = 'Inativa';
    try {
      const id = `promo_${Date.now()}`;
      await setDoc(
        doc(db, 'promocoes', id),
        {
          ...newPromo,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      fetchPromos();
    } catch (err) {
      console.error(err);
      alert('Erro ao duplicar.');
    }
  };

  const toggleStatus = async (promo: any) => {
    const newStatus = promo.status === 'Ativa' ? 'Inativa' : 'Ativa';
    await setDoc(doc(db, 'promocoes', promo.id), { status: newStatus }, { merge: true });
    fetchPromos();
  };

  if (loading) return <div className="p-8 text-center text-gray-400">Carregando promoções...</div>;

  return (
    <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow">
      {!editingPromo ? (
        <>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a]">
                Promoções Ativas do Balcão PDV
              </h3>
              <p className="text-gray-400 text-sm">
                Gerencie todas as promoções vigentes, regras de dias/horários e benefícios integrados com o site e a Área de Membros.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleSyncOfficialPromos}
                disabled={syncingOfficial}
                className="bg-white/10 text-white border border-white/20 font-oswald font-bold px-4 py-2 uppercase rounded hover:border-[#d10a0a] hover:text-[#d10a0a] transition-colors flex items-center gap-2 text-xs tracking-wider"
              >
                <ArrowsClockwise size={16} className={syncingOfficial ? 'animate-spin' : ''} />
                {syncingOfficial ? 'Sincronizando...' : 'Sincronizar Oficiais'}
              </button>
              <button
                onClick={handleCreateNew}
                className="bg-[#d10a0a] text-white font-oswald font-bold px-4 py-2 uppercase rounded hover:bg-[#b00808] transition-colors flex items-center gap-2 text-xs tracking-wider"
              >
                <Plus /> Nova Promoção
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {promocoes.map((p) => {
              const isReplay = p.id === 'promo_replay' || String(p.nome || '').toUpperCase() === 'REPLAY';
              return (
                <div
                  key={p.id}
                  className={`rounded p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between ${
                    isReplay
                      ? 'bg-[#d10a0a]/10 border-2 border-[#d10a0a]'
                      : 'bg-white/5 border border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center flex-wrap gap-2.5 mb-1">
                      {isReplay && (
                        <span className="text-[10px] font-oswald font-black px-2 py-0.5 rounded uppercase tracking-widest bg-[#d10a0a] text-white">
                          DESTAQUE
                        </span>
                      )}
                      <h4 className={`font-oswald text-lg font-bold uppercase tracking-widest ${isReplay ? 'text-[#d10a0a]' : 'text-white'}`}>
                        {p.nome}
                      </h4>
                      <span
                        className={`text-[10px] font-oswald px-2 py-0.5 rounded uppercase tracking-widest ${
                          p.status === 'Ativa'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}
                      >
                        {p.status}
                      </span>
                      {p.valor !== undefined && (
                        <span className="text-xs font-oswald text-[#d10a0a] font-bold">
                          R$ {Number(p.valor || 0).toFixed(2)}
                        </span>
                      )}
                      {p.creditoConcedido > 0 && (
                        <span className="text-[10px] font-oswald bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded uppercase tracking-widest font-bold">
                          Crédito R$ {p.creditoConcedido}
                        </span>
                      )}
                      {Array.isArray(p.diasDisponiveis) && p.diasDisponiveis.length > 0 && (
                        <span className="text-[10px] font-oswald bg-white/10 text-gray-300 px-2 py-0.5 rounded uppercase tracking-wider">
                          {p.diasDisponiveis.join(', ')}
                          {p.horarioInicio && p.horarioFim ? ` • ${p.horarioInicio} às ${p.horarioFim}` : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-300">{p.descricao || p.observacoes || 'Sem descrição'}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => toggleStatus(p)}
                      title={p.status === 'Ativa' ? 'Desativar' : 'Ativar'}
                      className="p-2 text-gray-400 hover:text-white transition-colors"
                    >
                      {p.status === 'Ativa' ? <EyeSlash size={20} /> : <Eye size={20} />}
                    </button>
                    <button
                      onClick={() => handleDuplicate(p)}
                      title="Duplicar"
                      className="p-2 text-gray-400 hover:text-white transition-colors"
                    >
                      <Copy size={20} />
                    </button>
                    <button
                      onClick={() => setEditingPromo(p)}
                      title="Editar"
                      className="p-2 text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      <Pencil size={20} />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      title="Excluir"
                      className="p-2 text-red-500 hover:text-red-400 transition-colors"
                    >
                      <Trash size={20} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-4">
            <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a]">
              Editar Promoção: {editingPromo.nome}
            </h3>
            <button
              type="button"
              onClick={() => setEditingPromo(null)}
              className="text-gray-400 hover:text-white font-oswald uppercase text-sm"
            >
              Voltar
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Nome da Promoção *</label>
              <input
                type="text"
                value={editingPromo.nome || ''}
                onChange={(e) => setEditingPromo({ ...editingPromo, nome: e.target.value })}
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white font-bold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Valor do Ingresso (R$)</label>
              <input
                type="number"
                step="0.01"
                value={editingPromo.valor || 0}
                onChange={(e) => setEditingPromo({ ...editingPromo, valor: Number(e.target.value) })}
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Crédito Concedido (R$)</label>
              <input
                type="number"
                step="0.01"
                value={editingPromo.creditoConcedido || 0}
                onChange={(e) => setEditingPromo({ ...editingPromo, creditoConcedido: Number(e.target.value) })}
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white"
                placeholder="Ex: 30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Status</label>
              <select
                value={editingPromo.status || 'Ativa'}
                onChange={(e) => setEditingPromo({ ...editingPromo, status: e.target.value })}
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white"
              >
                <option value="Ativa">Ativa</option>
                <option value="Inativa">Inativa</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Horário Inicial (HH:MM)</label>
              <input
                type="time"
                value={editingPromo.horarioInicio || ''}
                onChange={(e) => setEditingPromo({ ...editingPromo, horarioInicio: e.target.value })}
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Horário Final / Limite (HH:MM)</label>
              <input
                type="time"
                value={editingPromo.horarioFim || ''}
                onChange={(e) => setEditingPromo({ ...editingPromo, horarioFim: e.target.value })}
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white"
                placeholder="Ex: 18:00"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Dias Disponíveis</label>
              <div className="flex flex-wrap gap-4 bg-[#111] p-3 border border-white/10 rounded">
                {ALL_WEEK_DAYS.map((dia) => (
                  <label key={dia} className="flex items-center gap-2 text-sm text-gray-300 font-barlow cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Array.isArray(editingPromo.diasDisponiveis) && editingPromo.diasDisponiveis.includes(dia)}
                      onChange={(e) => {
                        const current = Array.isArray(editingPromo.diasDisponiveis) ? editingPromo.diasDisponiveis : [];
                        if (e.target.checked) {
                          setEditingPromo({ ...editingPromo, diasDisponiveis: [...current, dia] });
                        } else {
                          setEditingPromo({
                            ...editingPromo,
                            diasDisponiveis: current.filter((d: string) => d !== dia),
                          });
                        }
                      }}
                    />
                    {dia}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">
                Eventos Específicos Exigidos (Vírgula para múltiplos)
              </label>
              <input
                type="text"
                value={
                  Array.isArray(editingPromo.eventosDisponiveis)
                    ? editingPromo.eventosDisponiveis.join(', ')
                    : editingPromo.eventosDisponiveis || ''
                }
                onChange={(e) =>
                  setEditingPromo({
                    ...editingPromo,
                    eventosDisponiveis: e.target.value
                      .split(',')
                      .map((s: string) => s.trim().toUpperCase())
                      .filter(Boolean),
                  })
                }
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white"
                placeholder="Opcional"
              />
            </div>
            <div>
              <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">
                Itens Automáticos ao Abrir Comanda (Vírgula para múltiplos)
              </label>
              <input
                type="text"
                value={
                  Array.isArray(editingPromo.itensAutomaticos)
                    ? editingPromo.itensAutomaticos.join(', ')
                    : editingPromo.itensAutomaticos || ''
                }
                onChange={(e) =>
                  setEditingPromo({
                    ...editingPromo,
                    itensAutomaticos: e.target.value
                      .split(',')
                      .map((s: string) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white"
                placeholder="Ex: Toalha, Chinelo"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">Descrição</label>
            <textarea
              value={editingPromo.descricao || ''}
              onChange={(e) => setEditingPromo({ ...editingPromo, descricao: e.target.value })}
              className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white font-barlow"
              rows={2}
            />
          </div>

          <div>
            <label className="block text-xs font-oswald uppercase text-gray-400 mb-1">
              Observações / Instruções Operacionais
            </label>
            <textarea
              value={editingPromo.observacoes || ''}
              onChange={(e) => setEditingPromo({ ...editingPromo, observacoes: e.target.value })}
              className="w-full bg-[#111] border border-white/20 p-2.5 text-sm rounded outline-none focus:border-[#d10a0a] text-white font-barlow"
              rows={3}
            />
          </div>

          <div className="flex justify-end pt-6 border-t border-white/10 gap-3">
            <button
              type="button"
              onClick={() => setEditingPromo(null)}
              className="px-6 py-3 bg-white/10 text-white font-oswald uppercase text-sm rounded hover:bg-white/20"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="bg-[#d10a0a] text-white font-oswald font-bold px-8 py-3 uppercase tracking-widest rounded hover:bg-[#b00808] transition-colors flex items-center gap-2"
            >
              <FloppyDisk size={20} /> Salvar Promoção
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
