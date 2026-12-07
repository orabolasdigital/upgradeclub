import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

export interface StoreExampleProduct {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  categoria: string;
  grupo: string;
  embalagem: string;
  especificacao: string;
  variacoes: string;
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
  image: string;
  images: string[];
  hideFromPDV: boolean;
  showOnSite: boolean;
  isExampleSeed?: boolean;
}

export const STORE_EXAMPLE_PRODUCTS: StoreExampleProduct[] = [
  {
    id: 'loja_camiseta_essential',
    codigo: '9001',
    nome: 'Camiseta Masculina Upgrade Essential',
    descricao:
      'Camiseta masculina preta em algodão penteado premium, corte ajustado confortável e acabamento reforçado para curtir a noite no clube.',
    categoria: 'Camisetas',
    grupo: '/loja',
    embalagem: 'Algodão Premium Preto',
    especificacao: 'Algodão Premium Preto',
    variacoes: 'P, M, G, GG',
    tipo_produto: 'Vestuário',
    custo: 42,
    venda: 89.9,
    estoqueAtual: 24,
    estoqueMinimo: 4,
    estoqueMaximo: 40,
    tributacao: 'Isento',
    ativo: true,
    status: 'ativo',
    imagem: '/images/loja/camiseta-essential.jpg',
    image: '/images/loja/camiseta-essential.jpg',
    images: ['/images/loja/camiseta-essential.jpg'],
    hideFromPDV: true,
    showOnSite: true,
  },
  {
    id: 'loja_camiseta_oversized',
    codigo: '9002',
    nome: 'Camiseta Masculina Upgrade Oversized',
    descricao:
      'Modelagem streetwear oversized em malha encorpada de toque macio, caimento solto nos ombros e visual marcante para eventos e festas.',
    categoria: 'Camisetas',
    grupo: '/loja',
    embalagem: 'Malha Encorpada Oversized',
    especificacao: 'Malha Encorpada Oversized',
    variacoes: 'P, M, G, GG',
    tipo_produto: 'Vestuário',
    custo: 48,
    venda: 109.9,
    estoqueAtual: 18,
    estoqueMinimo: 4,
    estoqueMaximo: 35,
    tributacao: 'Isento',
    ativo: true,
    status: 'ativo',
    imagem: '/images/loja/camiseta-oversized.jpg',
    image: '/images/loja/camiseta-oversized.jpg',
    images: ['/images/loja/camiseta-oversized.jpg'],
    hideFromPDV: true,
    showOnSite: true,
  },
  {
    id: 'loja_camiseta_mesh',
    codigo: '9003',
    nome: 'Camiseta Masculina Upgrade Club Mesh',
    descricao:
      'Camiseta masculina fitted com recortes estratégicos em tela respirável, valorizando o shape com estilo fetichista e conforto térmico.',
    categoria: 'Camisetas',
    grupo: '/loja',
    embalagem: 'Fitted com Recortes Mesh',
    especificacao: 'Fitted com Recortes Mesh',
    variacoes: 'P, M, G, GG',
    tipo_produto: 'Vestuário',
    custo: 55,
    venda: 119.9,
    estoqueAtual: 15,
    estoqueMinimo: 3,
    estoqueMaximo: 30,
    tributacao: 'Isento',
    ativo: true,
    status: 'ativo',
    imagem: '/images/loja/camiseta-mesh.jpg',
    image: '/images/loja/camiseta-mesh.jpg',
    images: ['/images/loja/camiseta-mesh.jpg'],
    hideFromPDV: true,
    showOnSite: true,
  },
];

export function belongsToStoreGroup(p: any): boolean {
  if (!p || !p.nome || p.deletedPlaceholder) return false;
  const groups = String(p.grupo || '')
    .split(',')
    .map((g) => g.trim().toLowerCase());
  const catLower = String(p.categoria || '').trim().toLowerCase();
  return groups.includes('/loja') || catLower === 'loja';
}

export function isStoreProductRecord(p: any): boolean {
  if (!belongsToStoreGroup(p)) return false;
  if (p.ativo === false || p.oculto === true || p.status === 'inativo' || p.showOnSite === false) {
    return false;
  }
  return true;
}

async function isCurrentUserAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (user.email === 'ocristianogarcia@gmail.com') return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function seedStoreExampleProductsIfNeeded(): Promise<boolean> {
  try {
    const adminOk = await isCurrentUserAdmin();
    if (!adminOk) return false;

    const [cfgSnap, pdvSnap, lojaSnap] = await Promise.all([
      getDoc(doc(db, 'system_settings', 'store-config')),
      getDocs(collection(db, 'pdv_produtos')),
      getDocs(collection(db, 'loja')),
    ]);

    const cfgData = cfgSnap.exists() ? cfgSnap.data() : {};
    if (cfgData?.examplesSeeded === true) {
      return false;
    }

    const hasPdvStoreItems = pdvSnap.docs.some((d) => belongsToStoreGroup({ id: d.id, ...d.data() }));
    const hasLojaDocs = lojaSnap.docs.some(
      (d) =>
        d.id !== '_schema_init' &&
        d.id !== '_init' &&
        !d.data()?.deletedPlaceholder &&
        Boolean(d.data()?.nome)
    );

    if (hasPdvStoreItems || hasLojaDocs) {
      await setDoc(doc(db, 'system_settings', 'store-config'), { examplesSeeded: true }, { merge: true });
      return false;
    }

    const now = Date.now();
    for (const prod of STORE_EXAMPLE_PRODUCTS) {
      const { id, ...fields } = prod;
      const payload = {
        ...fields,
        createdAt: now,
        updatedAt: now,
      };
      await Promise.all([
        setDoc(doc(db, 'pdv_produtos', id), payload, { merge: true }),
        setDoc(doc(db, 'loja', id), payload, { merge: true }),
      ]);
    }

    await setDoc(
      doc(db, 'system_settings', 'store-config'),
      { active: true, examplesSeeded: true, updatedAt: now },
      { merge: true }
    );

    return true;
  } catch (err) {
    console.warn('Não foi possível gravar os produtos de exemplo da loja automaticamente:', err);
    return false;
  }
}
