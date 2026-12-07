import { collection, doc, getDoc, getDocs, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_MENU_DATA } from '../data/defaultMenu';
import { DEFAULT_DRINKS_DATA, DEFAULT_COMBOS_DATA } from '../data/defaultCombos';
import { adminSave } from './adminApi';

export const DEFAULT_ARMARIOS_CONFIG = [
  { nome: 'Fumante', quantidade: 10, icone: 'Wind', cor: '#164e63', valor: 0, regras: '' },
  { nome: 'Armário', quantidade: 60, icone: 'LockKey', cor: '#1c1a8f', valor: 0, regras: '' },
  { nome: 'Grande', quantidade: 20, icone: 'Backpack', cor: '#881337', valor: 0, regras: '' },
  { nome: 'Extra', quantidade: 10, icone: 'Package', cor: '#3b0764', valor: 0, regras: '' },
];

export const DEFAULT_PDV_CATEGORIES = [
  'Cervejas',
  'Refrigerantes',
  'Drinks',
  'Coquetéis',
  'Sucos e Águas',
  'Energéticos',
  'Autorais',
  'Combos',
  'Serviços',
  'Doses',
  'Toys',
  'Loja',
];

export const DEFAULT_PDV_TRIBUTACAO: Record<string, any> = {
  Cervejas: { ncm: '22030000', cest: '0', cfop: '5405', csosn: '500', cstPis: '0', cstCofins: '0', cor: '#ca8a04', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  Refrigerantes: { ncm: '22021000', cest: '0', cfop: '5405', csosn: '500', cstPis: '0', cstCofins: '0', cor: '#16a34a', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  Doses: { ncm: '22089000', cest: '0', cfop: '5405', csosn: '500', cstPis: '0', cstCofins: '0', cor: '#b91c1c', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  Drinks: { ncm: '22089000', cest: '0', cfop: '5405', csosn: '500', cstPis: '0', cstCofins: '0', cor: '#db2777', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  'Sucos e Águas': { ncm: '22011000', cest: '0', cfop: '5405', csosn: '500', cstPis: '0', cstCofins: '0', cor: '#3b82f6', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  Energéticos: { ncm: '22029900', cest: '0', cfop: '5405', csosn: '500', cstPis: '0', cstCofins: '0', cor: '#2563eb', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  Serviços: { ncm: '00000000', cest: '0', cfop: '5933', csosn: '400', cstPis: '0', cstCofins: '0', cor: '#9333ea', tipo: 'servico', aliquota: 6.0, exibirNaComanda: 'true' },
  Coquetéis: { ncm: '22089000', cest: '0', cfop: '5405', csosn: '500', cstPis: '0', cstCofins: '0', cor: '#d97706', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  Combos: { ncm: '22089000', cest: '0', cfop: '5405', csosn: '500', cstPis: '0', cstCofins: '0', cor: '#4f46e5', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  Autorais: { ncm: '22089000', cest: '0', cfop: '5405', csosn: '500', cstPis: '0', cstCofins: '0', cor: '#7c3aed', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  Toys: { ncm: '00000000', cest: '0', cfop: '5102', csosn: '102', cstPis: '0', cstCofins: '0', cor: '#e11d48', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
  Loja: { ncm: '61091000', cest: '0', cfop: '5102', csosn: '102', cstPis: '0', cstCofins: '0', cor: '#d10a0a', tipo: 'produto', aliquota: 4.0, exibirNaComanda: 'true' },
};

export const CUSTOS_SEED_DATA = [
  // ESTRUTURA
  { id: 'custo_seed_01_aluguel', categoria: 'ESTRUTURA', nome: 'ALUGUEL', valor: 3000.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  { id: 'custo_seed_02_iptu', categoria: 'ESTRUTURA', nome: 'IPTU', valor: 500.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  { id: 'custo_seed_03_energia', categoria: 'ESTRUTURA', nome: 'ENERGIA', valor: 1300.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  { id: 'custo_seed_04_agua', categoria: 'ESTRUTURA', nome: 'ÁGUA', valor: 500.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  { id: 'custo_seed_05_internet', categoria: 'ESTRUTURA', nome: 'INTERNET', valor: 300.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  { id: 'custo_seed_06_sistema', categoria: 'ESTRUTURA', nome: 'SISTEMA', valor: 83.25, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  { id: 'custo_seed_07_tx_mp', categoria: 'ESTRUTURA', nome: 'TX MP', valor: 2178.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  // INSUMOS
  { id: 'custo_seed_08_bebidas', categoria: 'INSUMOS', nome: 'BEBIDAS', valor: 12000.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  { id: 'custo_seed_09_manutencao', categoria: 'INSUMOS', nome: 'MANUTENÇÃO', valor: 3000.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  { id: 'custo_seed_10_ecommerce', categoria: 'INSUMOS', nome: 'ECOMMERCE', valor: 1500.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: '', ativo: true },
  // ESTRATÉGICOS
  { id: 'custo_seed_11_prolabore', categoria: 'ESTRATÉGICOS', nome: 'PROLABORE', valor: 5120.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: 'Anderson', ativo: true },
  { id: 'custo_seed_12_produtor', categoria: 'ESTRATÉGICOS', nome: 'PRODUTOR', valor: 640.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: 'Cristiano', ativo: true },
  { id: 'custo_seed_13_marketing', categoria: 'ESTRATÉGICOS', nome: 'MARKETING', valor: 1230.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: 'Cristiano (15% Venda Online)', ativo: true },
  { id: 'custo_seed_14_midia', categoria: 'ESTRATÉGICOS', nome: 'MÍDIA', valor: 500.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: 'Meta Ads', ativo: true },
  // OPERACIONAIS
  { id: 'custo_seed_15_gerente', categoria: 'OPERACIONAIS', nome: 'GERENTE', valor: 2400.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: 'Anderson', ativo: true },
  { id: 'custo_seed_16_barman', categoria: 'OPERACIONAIS', nome: 'BARMAN', valor: 2000.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: 'Colaço / Marcelo', ativo: true },
  { id: 'custo_seed_17_limpeza', categoria: 'OPERACIONAIS', nome: 'LIMPEZA', valor: 1600.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: 'Anderson', ativo: true },
  { id: 'custo_seed_18_interativo', categoria: 'OPERACIONAIS', nome: 'INTERATIVO', valor: 960.0, frequencia: 'Mensal', duracaoMeses: 12, vencimento: '10', observacao: 'Freela', ativo: true },
];

const TOYS_SEED_ITEMS = [
  { nome: 'Chicotes, Floggers e Cordas', venda: 20.0, descricao: 'Chicotes e floggers de couro legítimo para práticas sensoriais e jogos de dominação.' },
  { nome: 'Dildos Médios e Plugs', venda: 30.0, descricao: 'Dildos de silicone premium totalmente higienizados e plugs ergonômicos de alta qualidade.' },
  { nome: 'Dildos Grandes (Vários Calibres)', venda: 40.0, descricao: 'Brinquedos de maior porte com texturas intensas e formatos de alta performance.' },
  { nome: 'Quepes, Luvas e Vendas', venda: 20.0, descricao: 'Quepes militares, luvas de verniz de alto cano e vendas opacas para privação sensorial.' },
  { nome: 'Coletes de Couro', venda: 30.0, descricao: 'Coletes de couro estruturados para montagem de looks fetichistas.' },
  { nome: 'Harness ou Jockstrap', venda: 30.0, descricao: 'Harness elásticos peitorais ajustáveis e jockstraps de caimento exclusivo para fetiche.' },
  { nome: 'Botas de Couro e Militar', venda: 30.0, descricao: 'Botas pesadas de couro no melhor estilo combat militar, com sola de alta durabilidade.' },
  { nome: 'Calças de Couro', venda: 40.0, descricao: 'Calças slim-fit pretas em material couro-fetiche com caimento sob medida.' },
  { nome: 'Jaquetas de Couro', venda: 40.0, descricao: 'Jaquetas pretas encorpadas com metais cromados e zíperes esportivos pesados.' },
];

function slugifyId(val: string): string {
  return String(val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function parsePriceValue(raw: string | number | undefined): number {
  if (typeof raw === 'number') return raw;
  const numeric = Number(String(raw || '0').replace(/[^0-9.,]/g, '').replace(',', '.'));
  return Number.isFinite(numeric) ? numeric : 0;
}

function inferEmbalagem(nome: string, categoria: string): string {
  const n = (nome || '').toLowerCase();
  const c = (categoria || '').toLowerCase();
  if (c === 'doses') return 'Dose 50ml';
  if (c === 'combos') return 'Combo';
  if (c === 'autorais' || c === 'coquetéis') return 'Copo 280ml';
  if (c === 'serviços' || c === 'toys') return 'Unidade';
  if (n.includes('long neck')) return 'Long Neck';
  if (n.includes('350ml') || n.includes('355ml')) return 'Lata 350ml';
  if (n.includes('280ml')) return 'Copo 280ml';
  if (n.includes('200ml')) return 'Caixinha 200ml';
  if (n.includes('500ml')) return 'Garrafa 500ml';
  if (c === 'refrigerantes') return 'Lata 350ml';
  return 'Unidade';
}

export interface ConsolidatedBarCatalogItem {
  id: string;
  codigo: string;
  nome: string;
  categoria: string;
  grupo: string;
  embalagem: string;
  especificacao: string;
  descricao: string;
  tipo_produto: string;
  custo: number;
  venda: number;
  estoqueAtual: number;
  estoqueMinimo: number;
  estoqueMaximo: number;
  tributacao: string;
  ativo: boolean;
  status: string;
  imagem: string;
  hideFromPDV: boolean;
  showOnSite: boolean;
}

export function buildConsolidatedBarCatalog(): ConsolidatedBarCatalogItem[] {
  const items: ConsolidatedBarCatalogItem[] = [];
  let seq = 101;

  for (const catObj of DEFAULT_MENU_DATA) {
    const rawCat = catObj.title;
    const categoria =
      rawCat === 'Drinques'
        ? 'Drinks'
        : rawCat === 'Águas'
          ? 'Sucos e Águas'
          : rawCat;

    for (const item of catObj.items) {
      const venda = parsePriceValue(item.price);
      const emb = inferEmbalagem(item.name, categoria);
      const isServico = categoria === 'Serviços';
      items.push({
        id: `bar_${slugifyId(categoria)}_${slugifyId(item.name)}`,
        codigo: String(seq++).padStart(4, '0'),
        nome: item.name,
        categoria,
        grupo: '/cardápio, PDV',
        embalagem: emb,
        especificacao: emb,
        descricao: (item as any).desc || '',
        tipo_produto: 'Consumível',
        custo: isServico ? 0 : Number((venda * 0.4).toFixed(2)),
        venda,
        estoqueAtual: 24,
        estoqueMinimo: 6,
        estoqueMaximo: 60,
        tributacao: categoria,
        ativo: true,
        status: 'ativo',
        imagem: '',
        hideFromPDV: false,
        showOnSite: true,
      });
    }
  }

  for (const drink of DEFAULT_DRINKS_DATA) {
    const venda = parsePriceValue(drink.preco);
    items.push({
      id: `bar_autorais_${slugifyId(drink.id || drink.nome)}`,
      codigo: String(seq++).padStart(4, '0'),
      nome: drink.nome,
      categoria: 'Autorais',
      grupo: '/combos, PDV',
      embalagem: 'Copo 280ml',
      especificacao: 'Copo 280ml',
      descricao: drink.desc || '',
      tipo_produto: 'Consumível',
      custo: Number((venda * 0.35).toFixed(2)),
      venda,
      estoqueAtual: 20,
      estoqueMinimo: 4,
      estoqueMaximo: 40,
      tributacao: 'Autorais',
      ativo: true,
      status: 'ativo',
      imagem: drink.img || '',
      hideFromPDV: false,
      showOnSite: true,
    });
  }

  for (const combo of DEFAULT_COMBOS_DATA) {
    const venda = parsePriceValue(combo.preco);
    items.push({
      id: `bar_combos_${slugifyId(combo.id || combo.nome)}`,
      codigo: String(seq++).padStart(4, '0'),
      nome: combo.nome,
      categoria: 'Combos',
      grupo: '/combos, PDV',
      embalagem: 'Combo',
      especificacao: combo.itens || 'Combo',
      descricao: combo.desc || '',
      tipo_produto: 'Consumível',
      custo: Number((venda * 0.4).toFixed(2)),
      venda,
      estoqueAtual: 15,
      estoqueMinimo: 3,
      estoqueMaximo: 30,
      tributacao: 'Combos',
      ativo: true,
      status: 'ativo',
      imagem: combo.img || '',
      hideFromPDV: false,
      showOnSite: true,
    });
  }

  for (const toy of TOYS_SEED_ITEMS) {
    items.push({
      id: `bar_toys_${slugifyId(toy.nome)}`,
      codigo: String(seq++).padStart(4, '0'),
      nome: toy.nome,
      categoria: 'Toys',
      grupo: '/toys, PDV',
      embalagem: 'Unidade',
      especificacao: 'Unidade',
      descricao: toy.descricao,
      tipo_produto: 'Retornável',
      custo: 0,
      venda: toy.venda,
      estoqueAtual: 5,
      estoqueMinimo: 0,
      estoqueMaximo: 0,
      tributacao: 'Toys',
      ativo: true,
      status: 'ativo',
      imagem: '',
      hideFromPDV: false,
      showOnSite: true,
    });
  }

  return items;
}

export const DEFAULT_BAR_CONSOLIDATED_CATALOG = buildConsolidatedBarCatalog();

async function commitDocsSafely(
  writes: Array<{ col: string; id: string; payload: any }>
): Promise<boolean> {
  if (writes.length === 0) return true;

  try {
    for (let i = 0; i < writes.length; i += 400) {
      const batch = writeBatch(db);
      const slice = writes.slice(i, i + 400);
      for (const w of slice) {
        batch.set(doc(db, w.col, w.id), w.payload, { merge: true });
      }
      await batch.commit();
    }
    return true;
  } catch {
    try {
      for (let i = 0; i < writes.length; i += 10) {
        const slice = writes.slice(i, i + 10);
        await Promise.all(
          slice.map(async (w) => {
            const res = await adminSave(w.col, w.id, w.payload);
            if (!res.success) {
              throw new Error(res.error || 'Falha ao persistir documento');
            }
          })
        );
      }
      return true;
    } catch (err) {
      console.warn('[PDV Seed] Não foi possível persistir todos os registros padrão:', err);
      return false;
    }
  }
}

let armariosSeedPromise: Promise<{ configsArm: any[]; armariosList: any[] }> | null = null;
let barMenuSeedPromise: Promise<void> | null = null;
let custosSeedPromise: Promise<any[]> | null = null;

let armariosSeedDoneInSession = false;
let barMenuSeedDoneInSession = false;
let custosSeedDoneInSession = false;

/**
 * Garante que a coleção `pdv_armarios` e `system_settings/pdv.armarios` tenham
 * exatamente os 100 armários padrão (10 Fumante, 60 Armário, 20 Grande, 10 Extra)
 * sem apagar armários existentes e JAMAIS tocando em `admin_config/pdv_caixa_atual`.
 */
export async function ensurePdvArmariosSeeded(): Promise<{ configsArm: any[]; armariosList: any[] }> {
  if (armariosSeedPromise) return armariosSeedPromise;

  armariosSeedPromise = (async () => {
    try {
      const [confSnap, armSnap] = await Promise.all([
        getDoc(doc(db, 'system_settings', 'pdv')),
        getDocs(collection(db, 'pdv_armarios')),
      ]);

      const pdvData = confSnap.exists() ? confSnap.data() : {};
      let configsArm: any[] = Array.isArray(pdvData.armarios) ? pdvData.armarios : [];
      let shouldSaveConfig = false;

      if (configsArm.length === 0 || configsArm[0]?.nome === 'Armário Fumante') {
        configsArm = DEFAULT_ARMARIOS_CONFIG;
        shouldSaveConfig = true;
      }

      const existingMap = new Map<string, any>();
      armSnap.docs.forEach((d) => {
        existingMap.set(d.id, { id: d.id, ...d.data() });
      });

      const writes: Array<{ col: string; id: string; payload: any }> = [];
      const needsLockerSeed = !armariosSeedDoneInSession && (existingMap.size === 0 || !pdvData.armariosSeededV1);

      if (shouldSaveConfig) {
        writes.push({ col: 'system_settings', id: 'pdv', payload: { armarios: configsArm } });
      }

      if (needsLockerSeed || existingMap.size < 100) {
        let count = 1;
        for (const conf of configsArm) {
          const qtd = Number(conf.quantidade || 0);
          for (let i = 0; i < qtd; i++) {
            const numStr = String(count).padStart(3, '0');
            if (!existingMap.has(numStr)) {
              const lockerPayload = {
                numero: numStr,
                categoria: conf.nome,
                icone: conf.icone || '',
                cor: conf.cor || '#1c1a8f',
                status: 'livre',
                clienteNome: '',
                comandaAtualId: '',
              };
              writes.push({ col: 'pdv_armarios', id: numStr, payload: lockerPayload });
              existingMap.set(numStr, { id: numStr, ...lockerPayload });
            }
            count++;
          }
        }
        if (!pdvData.armariosSeededV1) {
          writes.push({
            col: 'system_settings',
            id: 'pdv',
            payload: { armarios: configsArm, armariosSeededV1: true },
          });
        }
      }

      if (writes.length > 0) {
        await commitDocsSafely(writes);
      }
      armariosSeedDoneInSession = true;

      const armariosList = Array.from(existingMap.values()).sort(
        (a, b) => parseInt(a.numero || a.id, 10) - parseInt(b.numero || b.id, 10)
      );
      return { configsArm, armariosList };
    } finally {
      armariosSeedPromise = null;
    }
  })();

  return armariosSeedPromise;
}

/**
 * Garante que todos os itens de cerveja, bar, drinks, doses, energéticos,
 * refrigerantes, serviços, autorais, combos e toys estejam gravados nas
 * coleções `pdv_produtos`, `bar_items` (bar) e `toys_items` (toys), além das
 * categorias e tributação em `system_settings/pdv`.
 */
export async function ensurePdvBarMenuSeeded(): Promise<void> {
  if (barMenuSeedDoneInSession) return;
  if (barMenuSeedPromise) return barMenuSeedPromise;

  barMenuSeedPromise = (async () => {
    try {
      const [pdvProdsSnap, barItemsSnap, pdvCfgSnap] = await Promise.all([
        getDocs(collection(db, 'pdv_produtos')),
        getDocs(collection(db, 'bar_items')).catch(() => null),
        getDoc(doc(db, 'system_settings', 'pdv')),
      ]);

      const cfgData = pdvCfgSnap.exists() ? pdvCfgSnap.data() : {};
      const existingPdvIds = new Set<string>();
      const existingPdvNames = new Set<string>();
      let hasAnyBarItemInPdv = false;

      pdvProdsSnap.docs.forEach((d) => {
        const data = d.data();
        existingPdvIds.add(d.id);
        const nm = String(data?.nome || data?.name || '').trim().toLowerCase();
        if (nm) existingPdvNames.add(nm);
        const cat = String(data?.categoria || data?.category || '').toLowerCase();
        const grp = String(data?.grupo || '').toLowerCase();
        if (
          cat === 'cervejas' ||
          cat === 'cerveja' ||
          cat === 'drinks' ||
          cat === 'refrigerantes' ||
          grp.includes('/cardápio') ||
          grp.includes('/combos')
        ) {
          hasAnyBarItemInPdv = true;
        }
      });

      const existingBarIds = new Set<string>();
      const existingBarNames = new Set<string>();
      if (barItemsSnap) {
        barItemsSnap.docs.forEach((d) => {
          existingBarIds.add(d.id);
          const nm = String(d.data()?.nome || d.data()?.name || '').trim().toLowerCase();
          if (nm) existingBarNames.add(nm);
        });
      }

      if (cfgData.barMenuSeededV1 && hasAnyBarItemInPdv) {
        barMenuSeedDoneInSession = true;
        return;
      }

      const now = Date.now();
      const writes: Array<{ col: string; id: string; payload: any }> = [];

      for (const item of DEFAULT_BAR_CONSOLIDATED_CATALOG) {
        const lowerName = item.nome.trim().toLowerCase();
        const isToy = item.categoria === 'Toys';
        const { id, ...fields } = item;
        const payload = {
          ...fields,
          sourceCollection: isToy ? 'toys_items' : 'pdv_produtos',
          createdAt: now,
          updatedAt: now,
        };

        if (!existingPdvIds.has(id) && !existingPdvNames.has(lowerName)) {
          writes.push({ col: 'pdv_produtos', id, payload });
        }

        if (!isToy) {
          if (!existingBarIds.has(id) && !existingBarNames.has(lowerName)) {
            writes.push({
              col: 'bar_items',
              id,
              payload: {
                ...payload,
                sourceCollection: 'bar_items',
              },
            });
          }
        } else if (!existingPdvIds.has(id) && !existingPdvNames.has(lowerName)) {
          writes.push({
            col: 'toys_items',
            id,
            payload: {
              ...payload,
              sourceCollection: 'toys_items',
            },
          });
        }
      }

      const existingCats: string[] = Array.isArray(cfgData.categorias) ? cfgData.categorias : [];
      const mergedCats = Array.from(new Set([...existingCats, ...DEFAULT_PDV_CATEGORIES]));

      const existingTrib: Record<string, any> = cfgData.tributacao || {};
      const mergedTrib: Record<string, any> = { ...existingTrib };

      for (const [cat, defTrib] of Object.entries(DEFAULT_PDV_TRIBUTACAO)) {
        if (!mergedTrib[cat]) {
          mergedTrib[cat] = defTrib;
        } else if (mergedTrib[cat].cor && /#ff4d00|#ea580c|#f97316|#ff9b0d/i.test(String(mergedTrib[cat].cor))) {
          mergedTrib[cat] = { ...mergedTrib[cat], cor: defTrib.cor };
        }
      }

      writes.push({
        col: 'system_settings',
        id: 'pdv',
        payload: {
          categorias: mergedCats,
          tributacao: mergedTrib,
          barMenuSeededV1: true,
        },
      });

      if (writes.length > 0) {
        await commitDocsSafely(writes);
      }
      barMenuSeedDoneInSession = true;
    } finally {
      barMenuSeedPromise = null;
    }
  })();

  return barMenuSeedPromise;
}

/**
 * Garante que os 18 custos fixos mensais padrão do RG existam na coleção `custos`
 * com IDs determinísticos (evitando duplicação em listeners).
 */
export async function ensurePdvCustosSeeded(): Promise<any[]> {
  if (custosSeedDoneInSession) {
    const snap = await getDocs(collection(db, 'custos')).catch(() => null);
    return snap ? snap.docs.map((d) => ({ id: d.id, ...d.data() })) : CUSTOS_SEED_DATA.map((item) => ({ ...item }));
  }
  if (custosSeedPromise) return custosSeedPromise;

  custosSeedPromise = (async () => {
    try {
      const [snap, pdvCfgSnap] = await Promise.all([
        getDocs(collection(db, 'custos')),
        getDoc(doc(db, 'system_settings', 'pdv')),
      ]);

      const cfgData = pdvCfgSnap.exists() ? pdvCfgSnap.data() : {};
      if (!snap.empty) {
        custosSeedDoneInSession = true;
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }

      if (cfgData.custosSeededV1 && snap.empty) {
        // Caso o banco tenha sido zerado sem custos, regrava os 18 custos padrão RG
      }

      const writes = [
        ...CUSTOS_SEED_DATA.map(({ id, ...fields }) => ({
          col: 'custos',
          id,
          payload: fields,
        })),
        {
          col: 'system_settings',
          id: 'pdv',
          payload: { custosSeededV1: true },
        },
      ];
      await commitDocsSafely(writes);
      custosSeedDoneInSession = true;
      return CUSTOS_SEED_DATA.map((item) => ({ ...item }));
    } finally {
      custosSeedPromise = null;
    }
  })();

  return custosSeedPromise;
}
