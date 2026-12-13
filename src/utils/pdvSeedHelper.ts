import { collection, doc, getDoc, getDocs, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/pdvDb';
import { DEFAULT_MENU_DATA } from '../data/defaultMenu';
import { adminGet, adminList, adminSave } from './adminApi';

export const DEFAULT_ARMARIOS_CONFIG = [
  { nome: 'Fumante', quantidade: 10, icone: 'Wind', cor: '#164e63', valor: 0, regras: '' },
  { nome: 'Armário', quantidade: 70, icone: 'LockKey', cor: '#1c1a8f', valor: 0, regras: '' },
  { nome: 'Grande', quantidade: 10, icone: 'Backpack', cor: '#881337', valor: 0, regras: '' },
  { nome: 'Extra', quantidade: 10, icone: 'Package', cor: '#3b0764', valor: 0, regras: '' },
];

export function resolveBarProductImage(name: string, _category?: string): string {
  const n = String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (!n) return '';

  // Cervejas
  if (n.includes('budweiser') && n.includes('zero')) return '/products/cervejas_40_budweiser_zero.png';
  if (n.includes('budweiser') && n.includes('long')) return '/products/cervejas_39_budweiser_long_neck.png';
  if (n.includes('budweiser')) return '/products/cervejas_38_budweiser.png';
  if (n.includes('heineken') && n.includes('zero')) return '/products/cervejas_44_heineken_zero.png';
  if (n.includes('heineken') && n.includes('long')) return '/products/cervejas_42_heineken_long_neck.png';
  if (n.includes('heineken')) return '/products/cervejas_41_heineken.png';
  if (n.includes('stella') && n.includes('gold')) return '/products/cervejas_49_stella_artois_gold.png';
  if (n.includes('stella')) return '/products/cervejas_47_stella_artois.png';
  if (n.includes('skol') && n.includes('puro')) return '/products/cervejas_1007_skol_puro_malte.png';
  if (n.includes('skol')) return '/products/cervejas_1060_skol.png';
  if (n.includes('original')) return '/products/cervejas_45_original.png';
  if (n.includes('brahma') && n.includes('puro')) return '/products/cervejas_1061_brahma_puro_malte.png';
  if (n.includes('brahma')) return '/products/cervejas_1064_brahma.png';
  if (n.includes('eisenbahn') && n.includes('long')) return '/products/cervejas_1063_eisenbahn_long_neck.png';
  if (n.includes('eisenbahn')) return '/products/cervejas_1062_eisenbahn.png';
  if (n.includes('corona')) return '/products/cervejas_20_corona.png';
  if (n.includes('bohemia')) return '/products/cervejas_1069_bohemia.png';
  if (n.includes('itaipava')) return '/products/cervejas_1065_itaipava.png';
  if (n.includes('caracu')) return '/products/cervejas_1067_caracu.png';

  // Refrigerantes
  if (n.includes('coca') && n.includes('zero')) return '/products/refrigerantes_25_coca_cola_zero.png';
  if (n.includes('coca')) return '/products/refrigerantes_24_coca_cola.png';
  if (n.includes('fanta') && n.includes('uva')) return '/products/refrigerantes_27_fanta_uva.png';
  if (n.includes('fanta')) return '/products/refrigerantes_26_fanta_laranja.png';
  if (n.includes('guarana') && n.includes('zero')) return '/products/refrigerantes_1037_guarana_zero.png';
  if (n.includes('guarana')) return '/products/refrigerantes_28_guarana.png';
  if (n.includes('h2oh')) return '/products/refrigerantes_30_h2oh_limao.png';
  if (n.includes('tonica') && n.includes('zero')) return '/products/refrigerantes_36_agua_tonica_zero.png';
  if (n.includes('tonica')) return '/products/refrigerantes_35_agua_tonica.png';
  if (n.includes('schweppes')) return '/products/refrigerantes_31_schweppes.png';
  if (n.includes('sprite')) return '/products/refrigerantes_1040_sprite.png';
  if (n.includes('soda') && n.includes('italiana')) return '/products/coqueteis_1047_soda_italiana.png';
  if (n.includes('soda') && n.includes('zero')) return '/products/refrigerantes_1070_soda_zero.png';
  if (n.includes('soda')) return '/products/soda.png';

  // Drinks & Doses
  if (n.includes('smirnoff ice')) return '/products/drinks_71_smirnoff_ice.png';
  if (n.includes('catuaba')) return '/products/drinks_1012_catuaba.png';
  if (n.includes('lambe')) return '/products/drinks_1013_lambe_lambe.png';
  if (n.includes('xeque mate')) return '/products/drinks_74_xeque_mate.png';
  if (n.includes('ousadia')) return '/products/drinks_69_ousadia.png';
  if (n.includes('vinho')) return '/products/drinks_73_vinho.png';
  if (n.includes('campari')) return '/products/doses_1016_campari.png';
  if (n.includes('beefeater')) return '/products/doses_1021_gin_beefeater.png';
  if (n.includes('tanqueray')) return '/products/doses_1022_gin_tanqueray.png';
  if (n.includes('eternity')) return '/products/doses_1020_gin_eternity.png';
  if (n.includes('vitoria regia')) return '/products/gin_vitoria_regia.png';
  if (n.includes('gin')) return '/products/doses_1078_gin_nacional.png';
  if (n.includes('absolut')) return '/products/doses_82_vodka_absolut.png';
  if (n.includes('askov')) return '/products/doses_83_vodka_askov.png';
  if (n.includes('smirnoff')) return '/products/doses_84_vodka_smirnoff.png';
  if (n.includes('black label')) return '/products/doses_85_whisky_black_label.png';
  if (n.includes('red label')) return '/products/doses_86_whisky_red_label.png';
  if (n.includes('tequila') || n.includes('jose cuervo')) return '/products/doses_80_tequila_jose_cuervo.png';
  if (n.includes('bacardi') || n.includes('rum')) return '/products/doses_1044_rum_bacardi.png';
  if (n.includes('amarula')) return '/products/doses_1043_licor_amarula.png';
  if (n.includes('licor') && n.includes('menta')) return '/products/licor_menta.png';
  if (n.includes('velho barreiro')) return '/products/doses_1041_cachaca_velho_barreiro.png';
  if (n.includes('sao francisco')) return '/products/doses_79_cachaca_sao_francisco.png';
  if (n.includes('51') || n.includes('cachaca')) return '/products/doses_1042_cachaca_51.png';
  if (n.includes('saque')) return '/products/doses_1072_saque.png';
  if (n.includes('conhaque')) return '/products/doses_1077_conhaque.png';
  if (n.includes('st remy') || n.includes('st. remy')) return '/products/doses_1079_st_remy.png';
  if (n.includes('st raphael') || n.includes('st. raphael')) return '/products/doses_78_st_raphael.png';

  // Coquetéis
  if (n.includes('caipiroska')) return '/products/coqueteis_1049_caipiros_ka_vodka.png';
  if (n.includes('caipirinha')) return '/products/coqueteis_61_caipirinha_pinga.png';
  if (n.includes('aperol')) return '/products/coqueteis_1050_aperol_spritz.png';
  if (n.includes('margarita')) return '/products/coqueteis_1083_margarita.png';
  if (n.includes('cuba libre')) return '/products/coqueteis_70_cuba_libre.png';

  // Energéticos
  if (n.includes('red bull') && n.includes('zero')) return '/products/energeticos_16_red_bull_zero.png';
  if (n.includes('red bull')) return '/products/energeticos_15_red_bull.png';
  if (n.includes('monster')) return '/products/energeticos_20_monster_energy.png';
  if (n.includes('gatorade')) return '/products/energeticos_13_gatorade.png';
  if (n.includes('guaraviton')) return '/products/energeticos_14_guaraviton.png';
  if (n.includes('fusion')) return '/products/energeticos_12_fusion.png';
  if (n.includes('vibe')) return '/products/energeticos_1084_energetico_vibe.png';

  // Sucos e Águas
  if (n.includes('agua de coco') || n.includes('coco')) return '/products/sucos_e_aguas_22_agua_de_coco.png';
  if (n.includes('agua com gas')) return '/products/sucos_e_aguas_1024_agua_com_gas.png';
  if (n.includes('agua sem gas') || n.includes('agua')) return '/products/sucos_e_aguas_23_agua_sem_gas.png';
  if (n.includes('laranja')) return '/products/sucos_e_aguas_17_suco_de_laranja.png';
  if (n.includes('maracuja')) return '/products/sucos_e_aguas_18_suco_de_maracuja.png';
  if (n.includes('uva')) return '/products/sucos_e_aguas_19_suco_de_uva.png';

  // Serviços
  if (n.includes('cafe')) return '/products/servicos_11_cafe_expresso.png';
  if (n.includes('chinelo')) return '/products/servicos_88_chinelo.png';
  if (n.includes('snack')) return '/products/servicos_91_snacks.png';
  if (n.includes('toalha')) return '/products/servicos_92_toalha_banho.png';

  // Toys
  if (n.includes('chicote') || n.includes('flogger')) return '/products/toys_1051_chicotes_floggers.png';
  if (n.includes('dildo') && n.includes('grande')) return '/products/toys_1053_dildos_g.png';
  if (n.includes('dildo') || n.includes('plug')) return '/products/toys_1052_dildos_m.png';
  if (n.includes('quepe') || n.includes('kepe')) return '/products/toys_1054_kepes_mask.png';
  if (n.includes('colete')) return '/products/toys_1055_coletes_couro.png';
  if (n.includes('harness') || n.includes('jock')) return '/products/toys_1056_harness_jocks.png';
  if (n.includes('bota')) return '/products/toys_1057_botas.png';
  if (n.includes('calca')) return '/products/toys_1058_calcas_couro.png';
  if (n.includes('jaqueta')) return '/products/toys_1059_jaquetas_couro.png';
  if (n.includes('luva')) return '/products/toys_1087_luvas_couro.png';

  return '';
}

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
        imagem: resolveBarProductImage(item.name, categoria),
        hideFromPDV: false,
        showOnSite: true,
      });
    }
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
      imagem: resolveBarProductImage(toy.nome, 'Toys'),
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
 * exatamente os 100 armários padrão (10 Fumante, 70 Armário, 10 Grande, 10 Extra)
 * usando Firebase Admin SDK (`adminGet`/`adminList`/`adminSave`) com fallback seguro,
 * sem apagar armários existentes e JAMAIS tocando em `admin_config/pdv_caixa_atual`.
 */
export async function ensurePdvArmariosSeeded(): Promise<{ configsArm: any[]; armariosList: any[] }> {
  if (armariosSeedPromise) return armariosSeedPromise;

  armariosSeedPromise = (async () => {
    try {
      // 1. Caminho rápido e atômico via Firebase Admin SDK (1 única chamada, grava todos os 100 armários em batch)
      try {
        const res = await fetch('/api/admin/pdv-seed-armarios', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.success && Array.isArray(data.armariosList) && data.armariosList.length > 0) {
            armariosSeedDoneInSession = true;
            return {
              configsArm: Array.isArray(data.configsArm) && data.configsArm.length > 0 ? data.configsArm : DEFAULT_ARMARIOS_CONFIG,
              armariosList: data.armariosList,
            };
          }
        }
      } catch (apiErr) {
        console.warn('[PDV Seed] Fallback após tentativa /api/admin/pdv-seed-armarios:', apiErr);
      }

      // 2. Fallback via adminGet / adminList + seed local garantido
      const [pdvDataRaw, armListRaw] = await Promise.all([
        adminGet('system_settings', 'pdv').catch(() => null),
        adminList('pdv_armarios').catch(() => []),
      ]);

      const pdvData = pdvDataRaw || {};
      let configsArm: any[] = Array.isArray(pdvData.armarios) ? pdvData.armarios : [];
      let shouldSaveConfig = false;

      const totalConfigured = configsArm.reduce((acc, c) => acc + Number(c?.quantidade || 0), 0);
      if (configsArm.length === 0 || configsArm[0]?.nome === 'Armário Fumante' || totalConfigured !== 100) {
        configsArm = DEFAULT_ARMARIOS_CONFIG;
        shouldSaveConfig = true;
      }

      const existingMap = new Map<string, any>();
      (armListRaw || []).forEach((d: any) => {
        if (d && d.id && d.id !== '_init') {
          existingMap.set(d.id, d);
        }
      });

      const writes: Array<{ col: string; id: string; payload: any }> = [];
      const needsLockerSeed = !armariosSeedDoneInSession && (existingMap.size < 100 || !pdvData.armariosSeededV2);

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
        if (!pdvData.armariosSeededV2) {
          writes.push({
            col: 'system_settings',
            id: 'pdv',
            payload: { armarios: configsArm, armariosSeededV1: true, armariosSeededV2: true },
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
