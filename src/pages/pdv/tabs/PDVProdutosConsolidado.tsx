import { processProductImageAutoTransparent } from '../../../utils/imageTransparency';
import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { Plus, Trash, MagnifyingGlass, Warning, FloppyDisk, DownloadSimple, UploadSimple, LockKeyOpen, CheckCircle, Pencil, Copy } from '@phosphor-icons/react';
import { collection, query, getDocs, getDoc, doc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { getMetricasEstoqueSazonal, MESES_NOMES } from '../../../data/historicoProdutosBar';
import { ImageInput } from '../../../components/admin/ImageInput';
import { belongsToStoreGroup, seedStoreExampleProductsIfNeeded } from '../../../data/officialStoreCatalog';
import { ensurePdvBarMenuSeeded } from '../../../utils/pdvSeedHelper';
// Fracionamento Inteligente de Estoque:
// - Lata, Caixinha, Pet, Long Neck, Garrafa, Unidade: 1:1, sem fracionamento.
// - Copo: Fracionamento por 4 (1 garrafa = 4 copos).
// - Dose: Fracionamento por 8 (1 garrafa = 8 doses).
const getFracionamentoInfo = (embalagem: string = "") => {
  const embLower = (embalagem || "").toLowerCase().trim();
  if (embLower.includes("dose")) {
    return { isFracionado: true, tipo: "dose", fator: 8, labelUnidade: "Doses", labelSingular: "Dose" };
  }
  if (embLower.includes("copo")) {
    return { isFracionado: true, tipo: "copo", fator: 4, labelUnidade: "Copos", labelSingular: "Copo" };
  }
  return { isFracionado: false, tipo: "unidade", fator: 1, labelUnidade: "Unidades", labelSingular: "Unidade" };
};


const GRUPOS_MAP: Record<string, string> = {
  'cervejas': '/cardápio',
  'refrigerantes': '/cardápio',
  'coquetéis': '/cardápio',
  'doses': '/cardápio',
  'drinks': '/cardápio',
  'sucos e águas': '/cardápio',
  'sucos e aguas': '/cardápio',
  'sucos': '/cardápio',
  'águas': '/cardápio',
  'energéticos': '/cardápio',
  'serviços': '/cardápio',
  'combos': '/combos',
  'autorais': '/combos',
  'toys': '/toys',
  'Toys': '/toys',
  'dress': '/toys',
  'brinquedos': '/toys',
  'dominacao': '/toys',
  'dominação': '/toys',
  'vestuario': '/toys',
  'vestuário': '/toys',
  'camisetas': '/loja',
  'bonés': '/loja',
  'brindes': '/loja',
  'loja': '/loja'
};

const CARDAPIO_DEFAULT_CATALOG = [
  {
    name: "Original 350ml",
    venda: 15.00,
    imagem: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60",
    description: "Cerveja Heineken Long Neck ultra gelada.",
    categoria: "Cerveja"
  },
  {
    name: "Heineken Long Neck",
    venda: 20.00,
    imagem: "https://images.unsplash.com/photo-1608270586620-248524c67de9?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60",
    description: "Cerveja Heineken Long Neck 330ml.",
    categoria: "Cerveja"
  },
  {
    name: "Agua Min. s/Gás 500ml",
    venda: 6.00,
    imagem: "https://images.unsplash.com/photo-1551028719-00167b16eac5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60",
    description: "Água mineral de 500ml sem gás.",
    categoria: "Água e Refrigerante"
  },
  {
    name: "Catuaba 280ml",
    venda: 10.00,
    imagem: "https://images.unsplash.com/photo-1590073844006-33379778ae09?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60",
    description: "Catuaba selvagem de 280ml.",
    categoria: "Drinks"
  }
];

const TOYS_DEFAULT_CATALOG = [
  { 
    name: 'Chicotes, Floggers e Cordas', 
    venda: 20.00, 
    imagem: 'https://images.unsplash.com/photo-1590073844006-33379778ae09?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Chicotes e floggers de couro legítimo para práticas sensoriais e jogos de dominação.',
    categoria: 'dominacao',
  },
  { 
    name: 'Dildos Médios e Plugs', 
    venda: 30.00, 
    imagem: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Dildos de silicone premium totalmente higienizados e plugs ergonômicos de alta qualidade.',
    categoria: 'brinquedos',
  },
  { 
    name: 'Dildos Grandes (Vários Calibres)', 
    venda: 40.00, 
    imagem: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Brinquedos de maior porte com texturas intensas e formatos de alta performance.',
    categoria: 'brinquedos',
  },
  { 
    name: 'Quepes, Luvas e Vendas', 
    venda: 20.00, 
    imagem: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Quepes militares, luvas de verniz de alto cano e vendas opacas para privação sensorial.',
    categoria: 'vestuario',
  },
  { 
    name: 'Coletes de Couro', 
    venda: 30.00, 
    imagem: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Coletes de couro estruturados para montagem de looks fetichistas.',
    categoria: 'vestuario',
  },
  { 
    name: 'Harness ou Jockstrap', 
    venda: 30.00, 
    imagem: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Harness elásticos peitorais ajustáveis e jockstraps de caimento exclusivo para fetiche.',
    categoria: 'vestuario',
  },
  { 
    name: 'Botas de Couro e Militar', 
    venda: 30.00, 
    imagem: 'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Botas pesadas de couro no melhor estilo combat militar, com sola de alta durabilidade.',
    categoria: 'vestuario',
  },
  { 
    name: 'Calças de Couro', 
    venda: 40.00, 
    imagem: 'https://images.unsplash.com/photo-1542272604-787c3835535d?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Calças slim-fit pretas em material couro-fetiche com caimento sob medida.',
    categoria: 'vestuario',
  },
  { 
    name: 'Jaquetas de Couro', 
    venda: 40.00, 
    imagem: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60',
    description: 'Jaquetas pretas encorpadas com metais cromados e zíperes esportivos pesados.',
    categoria: 'vestuario',
  }
];

const LOJA_DEFAULT_CATALOG = [
  {
    name: 'Camiseta Masculina Upgrade Essential',
    venda: 89.90,
    imagem: '/images/loja/camiseta-essential.jpg',
    description: 'Camiseta masculina preta em algodão penteado premium, corte ajustado confortável e acabamento reforçado para curtir a noite no clube.',
    categoria: 'Camisetas',
    sizes: ['P', 'M', 'G', 'GG'],
    colors: ['Preto']
  },
  {
    name: 'Camiseta Masculina Upgrade Oversized',
    venda: 109.90,
    imagem: '/images/loja/camiseta-oversized.jpg',
    description: 'Modelagem streetwear oversized em malha encorpada de toque macio, caimento solto nos ombros e visual marcante para eventos e festas.',
    categoria: 'Camisetas',
    sizes: ['P', 'M', 'G', 'GG'],
    colors: ['Preto']
  },
  {
    name: 'Camiseta Masculina Upgrade Club Mesh',
    venda: 119.90,
    imagem: '/images/loja/camiseta-mesh.jpg',
    description: 'Camiseta masculina fitted com recortes estratégicos em tela respirável, valorizando o shape com estilo fetichista e conforto térmico.',
    categoria: 'Camisetas',
    sizes: ['P', 'M', 'G', 'GG'],
    colors: ['Preto']
  }
];

const CATEGORIAS_PADRAO = Object.keys(GRUPOS_MAP);

export const PDVProdutosConsolidado = forwardRef(({ 
  readOnlyAddDelete = false, 
  fixedGroup = null,
  hideHeader = false,
  onBack,
  groupScope,
  title,
  hideActionsInternal = false,
  externalBusca,
  externalFilterTag,
  externalStatusFilter,
  onStateChange,
  useSidePanelEdit = false
}: { 
  readOnlyAddDelete?: boolean, 
  fixedGroup?: string | null,
  hideHeader?: boolean,
  onBack?: () => void,
  groupScope?: string,
  title?: string,
  hideActionsInternal?: boolean,
  externalBusca?: string,
  externalFilterTag?: string,
  externalStatusFilter?: 'todos' | 'ativos' | 'inativos',
  onStateChange?: (state: { saving: boolean, isSaved: boolean, categoriasMenu: string[], totalCount?: number, activeCount?: number, inactiveCount?: number }) => void,
  useSidePanelEdit?: boolean
}, ref) => {
  const resolvedGroup = fixedGroup || (groupScope === "bar" ? "/cardápio" : groupScope === "loja" ? "/loja" : groupScope);
  const resolvedTitle = title || (resolvedGroup ? (resolvedGroup === "/cardápio" ? "Produtos Bar" : resolvedGroup === "/loja" ? "Produtos Loja" : resolvedGroup.replace('/', '')) : "Produtos");

  const [produtos, setProdutos] = useState<any[]>([]);
  const [processingBgId, setProcessingBgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [saving, setSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [configComboId, setConfigComboId] = useState<string | null>(null);
  const [openGroupDropdownId, setOpenGroupDropdownId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'todos' | 'ativos' | 'inativos'>('todos');
  const [buscaCombo, setBuscaCombo] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [tributacaoSettings, setTributacaoSettings] = useState<any>({});
  const [categoriasMenu, setCategoriasMenu] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingItem, setEditingItem] = useState<any | null>(null);

  const toggleProductStatus = async (e: React.MouseEvent, p: any) => {
    e.stopPropagation();
    const currentAtivo = p.ativo !== false && !p.oculto && p.status !== 'inativo';
    const novoAtivo = !currentAtivo;

    setProdutos(prev => prev.map(item => {
      if (item.id === p.id) {
        return {
          ...item,
          ativo: novoAtivo,
          oculto: !novoAtivo,
          status: novoAtivo ? 'ativo' : 'inativo',
          hideFromPDV: !novoAtivo,
          hideFromSite: !novoAtivo,
          showOnSite: novoAtivo
        };
      }
      return item;
    }));

    if (editingItem && editingItem.id === p.id) {
      setEditingItem((prev: any) => ({
        ...prev,
        ativo: novoAtivo,
        oculto: !novoAtivo,
        status: novoAtivo ? 'ativo' : 'inativo',
        hideFromPDV: !novoAtivo,
        hideFromSite: !novoAtivo,
        showOnSite: novoAtivo
      }));
    }

    try {
      const statusPayload = {
        ativo: novoAtivo,
        oculto: !novoAtivo,
        status: novoAtivo ? 'ativo' : 'inativo',
        hideFromPDV: !novoAtivo,
        hideFromSite: !novoAtivo,
        showOnSite: novoAtivo,
        updatedAt: Date.now()
      };
      await updateDoc(doc(db, 'pdv_produtos', p.id), statusPayload);
      if (resolvedGroup === '/loja' || belongsToStoreGroup(p) || p.id.startsWith('loja_')) {
        await setDoc(doc(db, 'loja', p.id), statusPayload, { merge: true }).catch(() => {});
      }
    } catch (err) {
      console.error('Erro ao atualizar status no Firestore:', err);
    }
  };

  const duplicateProduct = (e: React.MouseEvent, p: any) => {
    e.stopPropagation();
    const nums = produtos.map(prod => parseInt(prod.codigo || '0', 10)).filter(n => !isNaN(n));
    const nextNum = nums.length > 0 ? Math.max(...nums) + 1 : 1;
    const codigoHex = nextNum.toString().padStart(4, '0');
    
    const newProduct = {
      ...p,
      id: `prod_${Date.now()}`,
      codigo: codigoHex,
      nome: p.nome ? `${p.nome} (Cópia)` : '(Cópia)'
    };
    
    setProdutos(prev => [...prev, newProduct]);
    setIsSaved(false);
  };

  useImperativeHandle(ref, () => ({
    saveAll,
    handleAddField,
    exportCSV,
    triggerFileInput: () => fileInputRef.current?.click()
  }));

  useEffect(() => {
    if (onStateChange) {
      const totalCount = produtos.length;
      const activeCount = produtos.filter(p => p.ativo !== false && !p.oculto && p.status !== 'inativo').length;
      const inactiveCount = totalCount - activeCount;
      onStateChange({ saving, isSaved, categoriasMenu, totalCount, activeCount, inactiveCount });
    }
  }, [saving, isSaved, categoriasMenu, produtos, onStateChange]);

  useEffect(() => {
    fetchProdutos();
  }, []);

  const fetchProdutos = async () => {
    setLoading(true);
    try {
      if (resolvedGroup === '/loja') {
        await seedStoreExampleProductsIfNeeded();
      } else {
        await ensurePdvBarMenuSeeded();
      }

      const [dbConfig, taxSnap, snap, lojaSnap] = await Promise.all([
        getDoc(doc(db, 'system_settings', 'pdv')),
        getDocs(collection(db, 'tax_categories')),
        getDocs(collection(db, 'pdv_produtos')),
        getDocs(collection(db, 'loja')).catch(() => null)
      ]);

      if (dbConfig.exists()) {
        setCategoriasMenu(dbConfig.data().categorias || CATEGORIAS_PADRAO);
      } else {
        setCategoriasMenu(CATEGORIAS_PADRAO);
      }

      const taxesMap: any = {};
      taxSnap.forEach(d => {
        const t = d.data();
        if (t.name) {
           taxesMap[t.name] = t;
        }
      });
      setTributacaoSettings(taxesMap);

      const menuCats = dbConfig.exists() ? (dbConfig.data().categorias || CATEGORIAS_PADRAO) : CATEGORIAS_PADRAO;
      const normalizeProduct = (rawItem: any) => {
         const p = { ...rawItem } as any;
         let currentCat = p.categoria || '';
         if (currentCat) {
            const matched = menuCats.find((c: string) => 
                c.toLowerCase() === currentCat.toLowerCase() || 
                c.toLowerCase().replace(/s$/, '') === currentCat.toLowerCase().replace(/s$/, '') ||
                c.toLowerCase() === currentCat.toLowerCase().replace(/s$/, '') ||
                c.toLowerCase().replace(/s$/, '') === currentCat.toLowerCase()
            );
            if (matched) p.categoria = matched;
         }
         
         if (p.showOnSite === undefined) {
            p.showOnSite = p.hideFromSite !== undefined ? !p.hideFromSite : true;
         }
         return p;
      };

      const mergedById = new Map<string, any>();
      snap.docs.forEach(d => {
        const raw = d.data() as any;
        if (!raw || raw.deletedPlaceholder) return;
        mergedById.set(d.id, normalizeProduct({ id: d.id, ...raw }));
      });

      if (lojaSnap) {
        lojaSnap.docs.forEach(d => {
          if (d.id === '_schema_init' || d.id === '_init') return;
          const raw = d.data() as any;
          if (!raw || raw.deletedPlaceholder || !raw.nome) return;
          const normalizedLoja = normalizeProduct({
            id: d.id,
            ...raw,
            grupo: raw.grupo || '/loja',
            hideFromPDV: raw.hideFromPDV ?? true,
            showOnSite: raw.showOnSite ?? true
          });
          const existingPdv = mergedById.get(d.id);
          if (!existingPdv || Number(normalizedLoja.updatedAt || 0) > Number(existingPdv.updatedAt || 0)) {
            mergedById.set(d.id, normalizedLoja);
          }
        });
      }

      setProdutos(Array.from(mergedById.values()));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleAddField = () => {
    const nums = produtos.map(p => parseInt(p.codigo || '0', 10)).filter(n => !isNaN(n));
    const nextNum = nums.length > 0 ? Math.max(...nums) + 1 : 1;
    const codigoHex = nextNum.toString().padStart(4, '0');

    const isLojaGroup = resolvedGroup === '/loja';
    let defaultCat = '';
    if (resolvedGroup === '/toys') {
      defaultCat = 'toys';
    } else if (isLojaGroup) {
      defaultCat = 'Loja';
    } else {
      defaultCat = categoriasMenu.length > 0 ? categoriasMenu[0] : '';
    }

    const isToyProduct = defaultCat.toLowerCase() === 'toys' || (resolvedGroup || '').includes('/toys');
    const newRow = {
      id: `prod_${Date.now()}`,
      codigo: codigoHex,
      nome: '',
      embalagem: isLojaGroup ? 'Unidade' : '',
      especificacao: isLojaGroup ? 'Unidade' : '',
      variacoes: '',
      descricao: '',
      categoria: defaultCat,
      grupo: isLojaGroup ? '/loja' : (resolvedGroup ? `${resolvedGroup}, PDV` : '/cardápio, PDV'),
      tipo_produto: isToyProduct ? 'Retornável' : 'Consumível',
      custo: 0,
      venda: 0,
      estoqueAtual: isToyProduct ? 5 : 10,
      tributacao: defaultCat,
      ativo: true,
      status: 'ativo',
      estoqueMinimo: 0,
      estoqueMaximo: 0,
      imagem: '',
      image: '',
      images: [],
      hideFromPDV: isLojaGroup ? true : false,
      showOnSite: true,
      _isNew: true
    };
    
    setProdutos([newRow, ...produtos]);
    setIsSaved(false);
    if (useSidePanelEdit) {
      setEditingItem(newRow);
    }
  };

  const handleLoadDefaultCatalog = (group: string) => {
    alert('Catálogos padrão inativos. Adicione os produtos manualmente. Caso contrário importe via CSV.');
  };

  const handleChangeRow = (id: string, field: string, value: any) => {
    const updated = produtos.map(p => {
      if (p.id === id) {
        const up = { ...p, [field]: value };
        if (field === 'categoria') {
           const lowCat = (value as string).toLowerCase();
           let novoGrupo = '';
           if (GRUPOS_MAP[lowCat]) {
              novoGrupo = GRUPOS_MAP[lowCat];
           } else if (lowCat === 'cerveja' || lowCat === 'refrigerante' || lowCat === 'água' || lowCat === 'energético' || lowCat === 'destilados' || lowCat === 'doses' || lowCat === 'drinks' || lowCat === 'água e energéticos' || lowCat === 'coquetéis' || lowCat === 'serviços') {
              novoGrupo = '/cardápio';
           } else if (lowCat === 'combos' || lowCat === 'autorais') {
              novoGrupo = '/combos';
           }
           if (novoGrupo) {
              if (novoGrupo === '/loja' || resolvedGroup === '/loja') {
                 up.grupo = novoGrupo;
                 if (novoGrupo === '/loja') up.hideFromPDV = true;
              } else {
                 up.grupo = `${novoGrupo}, PDV`;
              }
           }
           // Auto-open modal
           if (lowCat === 'combos') {
               setTimeout(() => setConfigComboId(id), 100);
           }
        }
        return up;
      }
      return p;
    });
    setProdutos(updated);
  };

  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingProductId(id);
  };

  const confirmHandleDelete = async () => {
    if (!deletingProductId) return;
    try {
      await Promise.all([
        deleteDoc(doc(db, 'pdv_produtos', deletingProductId)).catch(() => {}),
        deleteDoc(doc(db, 'loja', deletingProductId)).catch(() => {})
      ]);
      if (resolvedGroup === '/loja') {
        await setDoc(doc(db, 'system_settings', 'store-config'), { examplesSeeded: true }, { merge: true }).catch(() => {});
      }
      setProdutos(produtos.filter(p => p.id !== deletingProductId));
    } catch (e) {
      console.error(e);
      setProdutos(produtos.filter(p => p.id !== deletingProductId));
    } finally {
      setDeletingProductId(null);
    }
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      // Extract clean typed categories from list
      const cleanCats = Array.from(new Set(produtos.map(p => (p.categoria || '').trim()).filter(Boolean))) as string[];
      
      // Merge with existing categoriasMenu (case-insensitive search to prevent duplicates)
      const mergedCats = [...categoriasMenu];
      cleanCats.forEach(c => {
         const exists = mergedCats.some(mc => mc.toLowerCase() === c.toLowerCase());
         if (!exists) {
            mergedCats.push(c);
         }
      });

      // Update system_settings/pdv document categories
      await setDoc(doc(db, 'system_settings', 'pdv'), {
         categorias: mergedCats
      }, { merge: true });

      const now = Date.now();
      for (const p of produtos) {
        let dataToSave = { ...p, updatedAt: now };
        const idToSave = dataToSave.id;
        delete dataToSave.id;
        delete dataToSave._isNew;
        
        // Clean undefined values
        dataToSave = JSON.parse(JSON.stringify(dataToSave));
        
        await setDoc(doc(db, 'pdv_produtos', idToSave), dataToSave, { merge: true });
        if (resolvedGroup === '/loja' || belongsToStoreGroup(p) || idToSave.startsWith('loja_')) {
          await setDoc(doc(db, 'loja', idToSave), dataToSave, { merge: true });
        }
      }
      if (resolvedGroup === '/loja') {
        await setDoc(doc(db, 'system_settings', 'store-config'), { active: true, examplesSeeded: true, updatedAt: now }, { merge: true });
      }
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
      await fetchProdutos();
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar tabela.');
    }
    setSaving(false);
  };

  const exportCSV = () => {
    const headers = ["codigo", "nome", "embalagem", "descricao", "imagem", "categoria", "grupo", "tipo_produto", "custo", "venda", "estoqueAtual", "estoqueMinimo", "estoqueMaximo", "tributacao", "hideFromPDV", "showOnSite"];
    const csvContent = [
      headers.join(';'),
      ...produtos.map(p => 
        headers.map(h => {
          const val = p[h] !== undefined && p[h] !== null ? String(p[h]) : '';
          return `"${val.replace(/"/g, '""')}"`;
        }).join(';')
      )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `produtos_pdv_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const importCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;
      
      const lines = text.split('\n').filter(l => l.trim() !== '');
      if (lines.length <= 1) return; // Only headers or empty

      const separator = lines[0].includes(';') ? ';' : ',';
      const headers = lines[0].split(separator).map(h => h.replace(/"/g, '').trim());
      
      const newItems = lines.slice(1).map((line, idx) => {
         let values: string[] = [];
         let inQuotes = false;
         let current = '';
         for(let i = 0; i < line.length; i++) {
           const char = line[i];
           if (char === '"' && (i === 0 || line[i-1] !== '\\')) {
             inQuotes = !inQuotes;
           } else if (char === separator && !inQuotes) {
             values.push(current);
             current = '';
           } else {
             current += char;
           }
         }
         values.push(current);
         values = values.map(v => v.replace(/^"|"$/g, '').trim().replace(/""/g, '"'));
         
         const obj: any = {};
         headers.forEach((h, i) => {
            const val = values[i];
            if (['custo', 'venda', 'estoqueAtual', 'estoqueMinimo', 'estoqueMaximo'].includes(h)) {
               obj[h] = val ? parseFloat(val.replace(',', '.')) : 0;
            } else if (h === 'hideFromPDV') {
               obj[h] = val === 'true';
            } else if (h === 'showOnSite') {
               obj[h] = val !== 'false';
            } else {
               obj[h] = val || '';
            }
         });

         const isToyFromCSV = (obj.categoria || '').toLowerCase() === 'toys' || (obj.grupo || '').includes('/toys');
         return {
            id: `prod_${Date.now()}_${idx}`,
            codigo: obj.codigo || '',
            nome: obj.nome || '',
            descricao: obj.descricao || '',
            imagem: obj.imagem || obj.image || '',
            image: obj.imagem || obj.image || '',
            images: (obj.imagem || obj.image) ? [obj.imagem || obj.image] : '',
            categoria: obj.categoria || '',
            grupo: obj.grupo || '',
            tipo_produto: obj.tipo_produto || (isToyFromCSV ? 'Retornável' : 'Consumível'),
            custo: obj.custo || 0,
            venda: obj.venda || 0,
            estoqueAtual: obj.estoqueAtual !== undefined ? obj.estoqueAtual : (isToyFromCSV ? 5 : 0),
            estoqueMinimo: isToyFromCSV ? 0 : (obj.estoqueMinimo || 0),
            estoqueMaximo: isToyFromCSV ? 0 : (obj.estoqueMaximo || 0),
            tributacao: obj.tributacao || '',
            hideFromPDV: !!obj.hideFromPDV,
            showOnSite: obj.showOnSite !== undefined ? !!obj.showOnSite : true,
            _isNew: true
         };
      });

      setProdutos([...newItems, ...produtos]);
      alert("CSV importado na tabela. Revise os dados e clique em 'Salvar Alterações'.");
    };
    reader.readAsText(file);
    if (e.target) e.target.value = ''; // Reset input
  };

  const calculateLucro = (venda: number, custo: number) => {
    if (!venda || !custo) return 0;
    return (((venda - custo) / custo) * 100).toFixed(2);
  };

  const finalBusca = externalBusca !== undefined ? externalBusca : busca;
  const finalFilterTag = externalFilterTag !== undefined ? externalFilterTag : '';

  const finalStatusFilter = externalStatusFilter || statusFilter || 'todos';
  const searchWords = finalBusca.toLowerCase().split(' ').filter(v => v);
  let filteredProd = produtos.filter(p => {
    const isAct = p.ativo !== false && !p.oculto && p.status !== 'inativo';
    if (finalStatusFilter === 'ativos' && !isAct) return false;
    if (finalStatusFilter === 'inativos' && isAct) return false;
    if (resolvedGroup) {
      const assignedGroups = (p.grupo || '').split(',').map((g: string) => g.trim().toLowerCase());
      if (!assignedGroups.includes(resolvedGroup.toLowerCase())) {
        return false;
      }
    }
    if (finalFilterTag && (p.categoria || '').trim().toLowerCase() !== finalFilterTag.trim().toLowerCase()) {
      return false;
    }
    if (searchWords.length === 0) return true;
    const txts = [
       p.codigo, 
       p.nome, 
       p.descricao, 
       p.categoria, 
       p.grupo,
       p.tributacao
    ].join(' ').toLowerCase();
    return searchWords.every(w => txts.includes(w));
  });

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  if (sortConfig) {
    filteredProd.sort((a, b) => {
      const { key, direction } = sortConfig;
      let aVal = a[key] ?? '';
      let bVal = b[key] ?? '';
      
      if (['custo', 'venda', 'estoqueAtual', 'estoqueMinimo', 'estoqueMaximo'].includes(key)) {
          aVal = Number(aVal) || 0;
          bVal = Number(bVal) || 0;
      } else if (key === 'codigo') {
          aVal = parseInt(String(aVal).replace(/\D/g, ''), 10) || 0;
          bVal = parseInt(String(bVal).replace(/\D/g, ''), 10) || 0;
      } else if (key === 'lucro') {
          aVal = Number(calculateLucro(a.venda || 0, a.custo || 0));
          bVal = Number(calculateLucro(b.venda || 0, b.custo || 0));
      } else if (typeof aVal === 'string') {
          aVal = aVal.toLowerCase();
          bVal = String(bVal).toLowerCase();
      }

      if (aVal < bVal) return direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return direction === 'asc' ? 1 : -1;
      return 0;
    });
  }

  return (
    <div className="bg-black border border-white/10 p-6 rounded text-white font-barlow flex flex-col gap-4 relative w-full overflow-hidden">
       <div className="flex justify-between items-center flex-wrap gap-4 mb-4">
          {!hideHeader && (
          <div>
            <div className="flex items-center gap-4 mb-2">
               {resolvedGroup && <button onClick={onBack || (() => window.location.reload())} className="btn-admin-secondary font-barlow tracking-widest text-sm uppercase font-bold"><i className="ph ph-arrow-left text-xl"></i> RETORNAR</button>}
               <h2 className="font-oswald text-3xl text-white uppercase tracking-wide">{resolvedTitle}</h2>
            </div>
            <p className="text-gray-400 text-sm">{resolvedGroup ? `Gerencie o catálogo de ${resolvedTitle}` : 'Banco consolidado e mestre para todo o ecossistema.'}</p>
          </div>
          )}
       </div>

        {/* BOTOES DE AÇÃO PADRÃO CADASTRO */}
        {!hideActionsInternal && (
        <div className="flex flex-wrap gap-4 items-center justify-between mt-2 pt-2 border-t border-white/5 w-full">
          <div className="flex flex-wrap gap-2">
             {!readOnlyAddDelete && (
               <>
                 <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 bg-[#111] text-gray-400 border border-white/10 hover:text-white hover:border-white px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer">
                    <UploadSimple /> Importar CSV
                 </button>
                 <input type="file" accept=".csv" ref={fileInputRef} onChange={importCSV} className="hidden" />
               </>
             )}
             <button onClick={exportCSV} className="flex items-center gap-2 bg-[#111] text-gray-400 border border-white/10 hover:text-white hover:border-white px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer">
                <DownloadSimple /> Exportar CSV
             </button>
             {!readOnlyAddDelete && (
               <button title="Adicionar Nova Linha" onClick={handleAddField} className="flex items-center gap-2 bg-black text-red-400 hover:bg-[#d10a0a] hover:text-white border border-[#d10a0a] px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer">
                  <Plus /> Novo Item
               </button>
             )}
          </div>
          <div>
             <button 
               onClick={saveAll} 
               disabled={saving} 
               className={`flex items-center gap-2 px-8 py-2.5 font-oswald font-bold tracking-widest uppercase text-xs transition-colors shadow-lg cursor-pointer ${isSaved ? 'text-black bg-green-500' : 'text-white bg-[#d10a0a] hover:bg-[#b00808]'} disabled:opacity-50`}
             >
                {isSaved ? <CheckCircle className="text-sm" /> : saving ? <i className="ph ph-spinner animate-spin text-sm"></i> : <FloppyDisk className="text-sm" />} 
                {saving ? 'Salvando...' : isSaved ? 'Salvo!' : 'Salvar Alterações'}
             </button>
          </div>
        </div>
        )}

        {!hideActionsInternal && (
        <div className="relative mb-2">
           <input 
             type="text" 
             placeholder="Pesquisar por código, nome, categoria, tributação..." 
             value={busca} 
             onChange={(e) => setBusca(e.target.value)}
             className="w-full bg-[#111] border border-white/10 p-3 pl-10 rounded outline-none text-white focus:border-[#d10a0a] font-barlow text-sm"
           />
           <MagnifyingGlass size={20} className="absolute left-3 top-3.5 text-gray-400" />
        </div>
        )}

       {selectedIds.length > 0 && (
          <div className="bg-[#d10a0a]/10 border border-[#d10a0a]/30 rounded p-4 mb-4 flex items-center justify-between">
             <div className="text-[#d10a0a] font-barlow font-bold">
                {selectedIds.length} produto(s) selecionado(s)
             </div>
             <div className="flex gap-2">
                <button 
                  onClick={() => {
                     const cat = window.prompt("Digite a nova categoria para todos os itens selecionados (ex: drinks, porções):");
                     if (cat !== null) {
                        const updated = produtos.map(p => selectedIds.includes(p.id) ? { ...p, categoria: cat } : p);
                        setProdutos(updated);
                     }
                  }}
                  className="bg-black border border-[#d10a0a]/50 text-red-400 px-3 py-1 font-oswald uppercase text-xs rounded hover:bg-[#d10a0a] hover:text-white transition-colors"
                >
                   Alterar Categoria
                </button>
                <button 
                  onClick={() => {
                     const opt = window.prompt("Digite o grupo de exibição exato ou deixe vazio. Exemplos: /loja, /toys, /cardápio, /combos. Para adicionar PDV coloque PDV.");
                     if (opt !== null) {
                        const updated = produtos.map(p => selectedIds.includes(p.id) ? { ...p, grupo: opt } : p);
                        setProdutos(updated);
                     }
                  }}
                  className="bg-black border border-[#d10a0a]/50 text-red-400 px-3 py-1 font-oswald uppercase text-xs rounded hover:bg-[#d10a0a] hover:text-white transition-colors"
                >
                   Alterar Exibição
                </button>
                <button 
                  onClick={() => {
                     const ncm = window.prompt("Digite a nova tributação para os itens selecionados (ex: NCM, Isento):");
                     if (ncm !== null) {
                        const updated = produtos.map(p => selectedIds.includes(p.id) ? { ...p, tributacao: ncm } : p);
                        setProdutos(updated);
                     }
                  }}
                  className="bg-black border border-[#d10a0a]/50 text-red-400 px-3 py-1 font-oswald uppercase text-xs rounded hover:bg-[#d10a0a] hover:text-white transition-colors"
                >
                   Alterar Tributação
                </button>
                <button 
                  onClick={() => {
                     if (window.confirm(`Tem certeza que deseja apagar ${selectedIds.length} itens?`)) {
                        selectedIds.forEach(id => {
                            if (!id.startsWith('prod_')) {
                               deleteDoc(doc(db, 'pdv_produtos', id)).catch(() => {});
                               deleteDoc(doc(db, 'loja', id)).catch(() => {});
                            }
                        });
                        if (resolvedGroup === '/loja') {
                           setDoc(doc(db, 'system_settings', 'store-config'), { examplesSeeded: true }, { merge: true }).catch(() => {});
                        }
                        setProdutos(produtos.filter(p => !selectedIds.includes(p.id)));
                        setSelectedIds([]);
                     }
                  }}
                  className="bg-black border border-red-500/50 text-red-500 px-3 py-1 font-oswald uppercase text-xs rounded hover:bg-red-500 hover:text-black transition-colors"
                >
                   Deletar
                </button>
             </div>
          </div>
       )}



       {loading ? (
          <div className="p-10 text-center animate-pulse">Carregando dados...</div>
       ) : (
          <div className="overflow-x-auto overflow-y-auto max-h-[70vh] border border-white/10 rounded pb-4">
             <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-[#111] uppercase font-oswald text-xs tracking-wider text-[#d10a0a] border-b border-white/10 sticky top-0 z-10 shadow-md">
                   <tr>
                      <th className="p-2 w-8 text-center sticky top-0 bg-[#111] z-10">
                         <input 
                            type="checkbox" 
                            className="w-4 h-4 accent-[#d10a0a] cursor-pointer"
                            checked={filteredProd.length > 0 && selectedIds.length === filteredProd.length}
                            onChange={(e) => {
                               if (e.target.checked) {
                                  setSelectedIds(filteredProd.map(p => p.id));
                               } else {
                                  setSelectedIds([]);
                               }
                            }}
                         />
                      </th>
                      <th className="p-2 w-14 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('codigo')}>
                         Código <span className={sortConfig?.key === 'codigo' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'codigo' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-28 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('categoria')}>
                         Categoria <span className={sortConfig?.key === 'categoria' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'categoria' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 min-w-[140px] max-w-[200px] cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('nome')}>
                         Produto <span className={sortConfig?.key === 'nome' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'nome' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-28 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('embalagem')}>
                         Embalagem <span className={sortConfig?.key === 'embalagem' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'embalagem' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-16 text-center sticky top-0 bg-[#111] z-10">
                         Imagem (URL)
                      </th>
                      <th className="p-2 min-w-[130px] max-w-[180px] cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('descricao')}>
                         Descrição <span className={sortConfig?.key === 'descricao' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'descricao' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-24 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('grupo')}>
                         Exibição <span className={sortConfig?.key === 'grupo' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'grupo' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-20 cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tipo_produto')}>
                         Tipo <span className={sortConfig?.key === 'tipo_produto' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'tipo_produto' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-20 text-right cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('custo')}>
                         Custo (R$) <span className={sortConfig?.key === 'custo' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'custo' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-20 text-right cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('venda')}>
                         Venda (R$) <span className={sortConfig?.key === 'venda' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'venda' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-16 text-center cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('lucro')}>
                         % Lucro <span className={sortConfig?.key === 'lucro' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'lucro' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-14 text-center cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('estoqueAtual')}>
                         E. Atual <span className={sortConfig?.key === 'estoqueAtual' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'estoqueAtual' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-14 text-center cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('estoqueMinimo')}>
                         E. Min <span className={sortConfig?.key === 'estoqueMinimo' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'estoqueMinimo' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-14 text-center cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('estoqueMaximo')}>
                         E. Max <span className={sortConfig?.key === 'estoqueMaximo' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'estoqueMaximo' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-28 text-center cursor-pointer select-none hover:text-white transition-colors sticky top-0 bg-[#111] z-10" onClick={() => requestSort('tributacao')}>
                         Tributação <span className={sortConfig?.key === 'tributacao' ? "text-[#d10a0a] ml-0.5" : "text-[#d10a0a]/30 ml-0.5"}>{sortConfig?.key === 'tributacao' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </th>
                      <th className="p-2 w-36 sticky top-0 bg-[#111] z-10 text-right pr-3">
                         Ações
                      </th>
                   </tr>
                </thead>
                <tbody className="bg-black divide-y divide-white/5">
                   {filteredProd.map(p => {
                      const lucro = calculateLucro(p.venda || 0, p.custo || 0);
                      const isLowStock = p.tipo_produto !== 'Retornável' && (p.estoqueAtual ?? 0) <= (p.estoqueMinimo ?? 0);
                      const isActive = p.ativo !== false && !p.oculto && p.status !== 'inativo';
                      const imgUrl = p.imagem || p.image || p.imagemPDV || '';

                      if (useSidePanelEdit) {
                         return (
                         <tr 
                            key={p.id} 
                            onClick={() => setEditingItem(p)} 
                            className="hover:bg-white/5 transition-colors cursor-pointer border-b border-white/5 text-xs"
                         >
                            {/* 1. Checkbox */}
                            <td className="p-2 text-center" onClick={e => e.stopPropagation()}>
                               <input 
                                  type="checkbox" 
                                  checked={selectedIds.includes(p.id)}
                                  onChange={(e) => {
                                     if (e.target.checked) {
                                        setSelectedIds(prev => [...prev, p.id]);
                                     } else {
                                        setSelectedIds(prev => prev.filter(id => id !== p.id));
                                     }
                                  }}
                                  className="w-4 h-4 accent-[#d10a0a] cursor-pointer"
                               />
                            </td>

                            {/* 2. Código */}
                            <td className="p-2 text-gray-400 font-mono">{p.codigo || 'N/A'}</td>

                            {/* 3. Categoria */}
                            <td className="p-2 uppercase font-bold text-gray-300 font-oswald truncate max-w-[110px]" title={p.categoria}>
                               {p.categoria || 'N/A'}
                            </td>

                            {/* 4. Produto */}
                            <td className="p-2 font-semibold text-white max-w-[200px] truncate" title={p.nome}>
                               {p.nome || <span className="italic text-gray-600">Sem nome</span>}
                            </td>

                             {/* 4.1 Embalagem */}
                             <td className="p-2 font-barlow text-gray-300">
                                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white/5 border border-white/10 uppercase tracking-wide inline-block">
                                   {p.embalagem || p.especificacao || '-'}
                                </span>
                             </td>

                            {/* 5. Imagem (URL) */}
                            <td className="p-2 text-center">
                               <div className="flex items-center justify-center">
                                 {imgUrl ? (
                                   <img 
                                     src={imgUrl} 
                                     alt={p.nome || ''} 
                                     className="w-8 h-8 object-cover rounded border border-white/10 bg-zinc-900" 
                                     referrerPolicy="no-referrer"
                                     onError={(e) => { (e.target as any).style.display = 'none'; }} 
                                   />
                                 ) : (
                                   <span className="text-[10px] text-gray-500 italic">Sem foto</span>
                                 )}
                               </div>
                            </td>

                            {/* 6. Descrição */}
                            <td className="p-2 text-gray-400 max-w-[180px] truncate" title={p.descricao}>
                               {p.descricao || <span className="italic text-gray-600">Sem descrição</span>}
                            </td>

                            {/* 7. Exibição */}
                            <td className="p-2 text-gray-400 font-barlow max-w-[110px] truncate" title={p.grupo}>
                               {p.grupo || 'N/A'}
                            </td>

                            {/* 8. Tipo */}
                            <td className="p-2 font-barlow">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${p.tipo_produto === 'Retornável' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-green-500/10 text-green-400 border border-green-500/20'}`}>
                                {p.tipo_produto || 'Consumível'}
                              </span>
                            </td>

                            {/* 9. Custo */}
                            <td className="p-2 text-right text-gray-300 font-mono">
                               R$ {Number(p.custo || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>

                            {/* 10. Venda */}
                            <td className="p-2 text-right text-[#d10a0a] font-mono font-bold">
                               R$ {Number(p.venda || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>

                            {/* 11. % Lucro */}
                            <td className="p-2 text-center">
                               {Number(lucro) > 0 ? (
                                  <span className="text-green-500 font-bold font-mono text-xs bg-green-500/10 px-1.5 py-0.5 rounded">{lucro}%</span>
                               ) : Number(lucro) < 0 ? (
                                  <span className="text-red-500 font-mono text-xs bg-red-500/10 px-1.5 py-0.5 rounded">{lucro}%</span>
                               ) : (
                                  <span className="text-gray-500 font-mono text-xs">0%</span>
                               )}
                            </td>

                            {/* 12. Estoque Atual */}
                            <td className={`p-2 text-center font-mono ${isLowStock ? 'text-red-400 font-bold bg-red-400/5' : 'text-gray-300'}`}>
                               {p.estoqueAtual ?? 0}
                            </td>

                            {/* 13. Estoque Mínimo */}
                            <td className="p-2 text-center font-mono text-gray-400">
                               {p.tipo_produto !== 'Retornável' ? (p.estoqueMinimo ?? 0) : '-'}
                            </td>

                            {/* 14. Estoque Máximo */}
                            <td className="p-2 text-center font-mono text-gray-400">
                               {p.tipo_produto !== 'Retornável' ? (p.estoqueMaximo ?? 0) : '-'}
                            </td>

                            {/* 15. Tributação */}
                            <td className="p-2 text-center">
                               <span className="text-zinc-300 font-barlow text-xs px-2 py-0.5 rounded bg-white/5 border border-white/10 uppercase tracking-wide truncate max-w-[120px] inline-block" title={p.tributacao || p.categoria || 'Geral'}>
                                  {p.tributacao || p.categoria || 'Geral'}
                               </span>
                            </td>

                            {/* 16. Ações */}
                            <td className="p-2 text-right" onClick={e => e.stopPropagation()}>
                               <div className="flex items-center justify-end gap-1.5 pr-2 text-nowrap flex-nowrap">
                                  {/* Toggle Ativar / Inativar */}
                                  <button 
                                     type="button" 
                                     onClick={(e) => toggleProductStatus(e, p)} 
                                     title={isActive ? "Produto Ativo (clique para inativar)" : "Produto Inativo (clique para ativar)"} 
                                     className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-oswald uppercase tracking-wider transition-all cursor-pointer ${
                                        isActive 
                                           ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 shadow-[0_0_8px_rgba(16,185,129,0.2)]' 
                                           : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
                                     }`}
                                  >
                                     <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'}`} />
                                     {isActive ? 'Ativo' : 'Inativo'}
                                  </button>
                                  
                                  <button type="button" onClick={() => setEditingItem(p)} className="text-blue-400 hover:text-white p-1 rounded hover:bg-white/5 transition-colors cursor-pointer" title="Editar"><Pencil size={16} /></button>
                                  <button type="button" onClick={(e) => duplicateProduct(e, p)} className="text-gray-400 hover:text-white p-1 rounded hover:bg-white/5 transition-colors cursor-pointer" title="Duplicar"><Copy size={16} /></button>
                                  <button type="button" onClick={() => handleDelete(p.id)} className="text-rose-400 hover:text-rose-300 p-1 rounded hover:bg-white/5 transition-colors cursor-pointer" title="Excluir"><Trash size={16} /></button>
                               </div>
                            </td>
                         </tr>
                         );
                      }

                      {/* Modo Inline (quando !useSidePanelEdit) */}
                      return (
                      <tr key={p.id} className="hover:bg-white/5 transition-colors text-xs">
                         {/* 1. Checkbox */}
                         <td className="p-2 text-center">
                            <input 
                               type="checkbox" 
                               checked={selectedIds.includes(p.id)}
                               onChange={(e) => {
                                  if (e.target.checked) {
                                     setSelectedIds(prev => [...prev, p.id]);
                                  } else {
                                     setSelectedIds(prev => prev.filter(id => id !== p.id));
                                  }
                               }}
                               className="w-4 h-4 accent-[#d10a0a] cursor-pointer"
                            />
                         </td>

                         {/* 2. Código */}
                         <td className="p-2">
                            <input type="text" value={p.codigo || ''} readOnly className="w-14 bg-transparent border-none outline-none text-gray-500 font-mono text-xs" />
                         </td>

                         {/* 3. Categoria */}
                         <td className="p-2">
                            <div className="flex items-center gap-1">
                               <input 
                                 type="text" 
                                 value={p.categoria || ''} 
                                 onChange={e => handleChangeRow(p.id, 'categoria', e.target.value)} 
                                 list={`cats_${p.id}`}
                                 className="w-24 bg-transparent text-gray-300 border-b border-white/10 p-1 outline-none focus:border-[#d10a0a] uppercase font-bold text-xs" 
                                 placeholder="Categoria..."
                              />
                              <datalist id={`cats_${p.id}`}>
                                  {categoriasMenu.map(c => <option key={c} value={c} />)}
                              </datalist>
                               {p.categoria?.toLowerCase() === 'combos' && (
                                   <button onClick={() => setConfigComboId(p.id)} className="bg-[#d10a0a]/20 text-red-400 hover:bg-[#d10a0a] hover:text-white border border-[#d10a0a]/50 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold transition-colors">
                                       Config
                                   </button>
                               )}
                            </div>
                         </td>

                         {/* 4. Produto */}
                         <td className="p-2">
                            <input type="text" value={p.nome || ''} onChange={e => handleChangeRow(p.id, 'nome', e.target.value)} className="w-full min-w-[130px] bg-transparent border-b border-white/10 p-1 outline-none focus:border-[#d10a0a] text-xs font-semibold text-white" placeholder="Nome..." />
                         </td>

                         {/* 4.1 Embalagem */}
                         <td className="p-2">
                            <input type="text" value={p.embalagem || p.especificacao || ''} onChange={e => { handleChangeRow(p.id, 'embalagem', e.target.value); handleChangeRow(p.id, 'especificacao', e.target.value); }} className="w-24 bg-transparent border-b border-white/10 p-1 outline-none focus:border-[#d10a0a] text-xs font-semibold text-gray-200" placeholder="Embalagem..." />
                         </td>

                         {/* 5. Imagem (URL) */}
                         <td className="p-2">
                            <div className="flex items-center gap-1.5 relative">
                              {imgUrl && (
                                <img 
                                  src={imgUrl} 
                                  alt="" 
                                  className="w-7 h-7 object-contain rounded border border-white/20 bg-zinc-900/60 shrink-0 p-0.5" 
                                  onError={(e) => { (e.target as any).style.display = 'none'; }} 
                                />
                              )}
                              <input 
                                type="text" 
                                value={imgUrl} 
                                onChange={e => {
                                  const val = e.target.value;
                                  handleChangeRow(p.id, 'imagem', val);
                                  handleChangeRow(p.id, 'image', val);
                                  handleChangeRow(p.id, 'imagemPDV', val);
                                  handleChangeRow(p.id, 'images', val ? [val] : []);
                                }} 
                                onBlur={async (e) => {
                                  const val = e.target.value.trim();
                                  if (val && !val.startsWith('/products/')) {
                                    setProcessingBgId(p.id);
                                    try {
                                      const res = await processProductImageAutoTransparent(val, p.nome || p.name);
                                      if (res.success && res.url) {
                                        handleChangeRow(p.id, 'imagem', res.url);
                                        handleChangeRow(p.id, 'image', res.url);
                                        handleChangeRow(p.id, 'imagemPDV', res.url);
                                        handleChangeRow(p.id, 'images', [res.url]);
                                      }
                                    } finally {
                                      setProcessingBgId(null);
                                    }
                                  }
                                }}
                                className="w-full min-w-[90px] bg-transparent border-b border-white/10 p-1 outline-none focus:border-[#d10a0a] text-xs" 
                                placeholder="URL Imagem..." 
                              />
                              <label htmlFor={`file-img-${p.id}`} className="cursor-pointer text-[11px] p-1 text-gray-400 hover:text-[#d10a0a] shrink-0" title="Upload de imagem (fundo removido automaticamente)">
                                {processingBgId === p.id ? '⏳' : '✨'}
                              </label>
                              <input 
                                type="file" 
                                id={`file-img-${p.id}`} 
                                accept="image/*" 
                                className="hidden" 
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    setProcessingBgId(p.id);
                                    try {
                                      const res = await processProductImageAutoTransparent(file, p.nome || p.name);
                                      if (res.success && res.url) {
                                        handleChangeRow(p.id, 'imagem', res.url);
                                        handleChangeRow(p.id, 'image', res.url);
                                        handleChangeRow(p.id, 'imagemPDV', res.url);
                                        handleChangeRow(p.id, 'images', [res.url]);
                                      }
                                    } finally {
                                      setProcessingBgId(null);
                                    }
                                  }
                                }}
                              />
                            </div>
                         </td>

                         {/* 6. Descrição */}
                         <td className="p-2">
                            <input type="text" value={p.descricao || ''} onChange={e => handleChangeRow(p.id, 'descricao', e.target.value)} className="w-full min-w-[120px] bg-transparent border-b border-white/10 p-1 outline-none focus:border-[#d10a0a] text-xs text-gray-400" placeholder="Descrição..." />
                         </td>

                         {/* 7. Exibição */}
                         <td className="p-2 relative">
                            <div 
                                className="w-28 bg-[#111] border border-white/10 p-1 text-xs rounded cursor-pointer truncate hover:border-[#d10a0a] transition-colors"
                                onClick={() => setOpenGroupDropdownId(openGroupDropdownId === p.id ? null : p.id)}
                            >
                                {p.grupo || 'Selecione...'}
                            </div>
                            {openGroupDropdownId === p.id && (
                                <div className="absolute top-8 left-2 z-50 w-44 bg-[#111] border border-white/20 rounded shadow-xl p-2 flex flex-col gap-1.5 text-xs">
                                    {['/cardápio', '/combos', '/toys', '/loja'].map(opt => {
                                        const currentGroups = (p.grupo || '').split(',').map((g: string) => g.trim()).filter((g: string) => g && g !== 'PDV');
                                        const isChecked = currentGroups.includes(opt);
                                        return (
                                            <label key={opt} className="flex items-center gap-2 cursor-pointer hover:bg-white/5 p-1 rounded">
                                                <input 
                                                    type="checkbox" 
                                                    checked={isChecked}
                                                    onChange={(e) => {
                                                        let newGroups = [...currentGroups];
                                                        if (e.target.checked) {
                                                            newGroups.push(opt);
                                                        } else {
                                                            newGroups = newGroups.filter(g => g !== opt);
                                                        }
                                                        handleChangeRow(p.id, 'grupo', newGroups.join(', '));
                                                    }}
                                                    className="accent-[#d10a0a]"
                                                />
                                                {opt}
                                            </label>
                                        );
                                    })}
                                    <hr className="border-white/10 my-1" />
                                    <label className="flex items-center gap-2 cursor-pointer hover:bg-white/5 p-1 rounded">
                                        <input 
                                            type="checkbox" 
                                            checked={!p.hideFromPDV}
                                            onChange={(e) => {
                                                handleChangeRow(p.id, 'hideFromPDV', !e.target.checked);
                                                if (!e.target.checked) {
                                                    const cur = (p.grupo || '').split(',').map((g: string) => g.trim()).filter((g: string) => g !== 'PDV');
                                                    handleChangeRow(p.id, 'grupo', cur.join(', '));
                                                }
                                            }}
                                            className="accent-[#d10a0a]"
                                        />
                                        <span className="text-[#d10a0a] font-barlow font-bold">PDV</span>
                                    </label>
                                    <button 
                                        onClick={() => setOpenGroupDropdownId(null)}
                                        className="mt-1 text-[10px] bg-[#d10a0a]/10 text-[#d10a0a] py-0.5 rounded hover:bg-[#d10a0a]/20"
                                    >
                                        Fechar
                                    </button>
                                </div>
                            )}
                         </td>

                         {/* 8. Tipo */}
                         <td className="p-2">
                            <select
                              value={p.tipo_produto || 'Consumível'}
                              onChange={e => handleChangeRow(p.id, 'tipo_produto', e.target.value)}
                              className="bg-transparent border-b border-white/10 p-1 outline-none text-gray-300 focus:border-[#d10a0a] text-xs font-bold uppercase"
                            >
                              <option value="Consumível" className="bg-[#111] text-white">Consumível</option>
                              <option value="Retornável" className="bg-[#111] text-white">Retornável</option>
                            </select>
                         </td>

                         {/* 9. Custo */}
                         <td className="p-2">
                            <input type="number" step="0.01" value={p.custo || 0} onChange={e => handleChangeRow(p.id, 'custo', Number(e.target.value))} className="w-18 bg-transparent border-b border-white/10 p-1 outline-none text-right focus:border-[#d10a0a] font-mono text-xs" />
                         </td>

                         {/* 10. Venda */}
                         <td className="p-2">
                            <input type="number" step="0.01" value={p.venda || 0} onChange={e => handleChangeRow(p.id, 'venda', Number(e.target.value))} className="w-18 bg-transparent border-b border-white/10 p-1 outline-none text-right focus:border-[#d10a0a] text-[#d10a0a] font-bold font-mono text-xs" />
                         </td>

                         {/* 11. % Lucro */}
                         <td className="p-2 text-center">
                            {Number(lucro) > 0 ? (
                               <span className="text-green-500 font-bold font-mono text-xs">{lucro}%</span>
                            ) : Number(lucro) < 0 ? (
                               <span className="text-red-500 font-mono text-xs">{lucro}%</span>
                            ) : (
                               <span className="text-gray-500 font-mono text-xs">0%</span>
                            )}
                         </td>

                         {/* 12. Estoque Atual */}
                         <td className="p-2 relative text-center">
                            {isLowStock && <span title="Estoque Mínimo Alcançado"><Warning size={12} className="text-red-500 absolute left-1 top-2.5" /></span>}
                            <input type="number" value={p.estoqueAtual ?? 0} onChange={e => handleChangeRow(p.id, 'estoqueAtual', Number(e.target.value))} className={`w-14 bg-transparent border-b border-white/10 p-1 outline-none focus:border-[#d10a0a] text-center font-mono text-xs ${isLowStock ? 'text-red-500 font-bold' : ''}`} />
                         </td>

                         {/* 13. Estoque Mínimo */}
                         <td className="p-2 text-center">
                            {p.tipo_produto !== 'Retornável' ? (
                               <input type="number" value={p.estoqueMinimo ?? 0} onChange={e => handleChangeRow(p.id, 'estoqueMinimo', Number(e.target.value))} className="w-14 bg-transparent border-b border-white/10 p-1 outline-none focus:border-[#d10a0a] text-center font-mono text-xs" />
                            ) : (
                               <span className="text-gray-600 text-xs font-bold">-</span>
                            )}
                         </td>

                         {/* 14. Estoque Máximo */}
                         <td className="p-2 text-center">
                            {p.tipo_produto !== 'Retornável' ? (
                               <input type="number" value={p.estoqueMaximo ?? 0} onChange={e => handleChangeRow(p.id, 'estoqueMaximo', Number(e.target.value))} className="w-14 bg-transparent border-b border-white/10 p-1 outline-none focus:border-[#d10a0a] text-center font-mono text-xs" />
                            ) : (
                               <span className="text-gray-600 text-xs font-bold">-</span>
                            )}
                         </td>

                         {/* 15. Tributação */}
                         <td className="p-2 text-center">
                            <input 
                               type="text" 
                               value={p.tributacao || p.categoria || ''} 
                               onChange={e => handleChangeRow(p.id, 'tributacao', e.target.value)} 
                               className="w-24 bg-transparent border-b border-white/10 p-1 outline-none focus:border-[#d10a0a] text-center text-xs text-zinc-300 font-barlow" 
                               placeholder="Categoria..."
                            />
                         </td>

                         {/* 16. Ações */}
                         <td className="p-2 text-right">
                            <div className="flex items-center justify-end gap-1.5 pr-2">
                               <button 
                                  type="button" 
                                  onClick={(e) => toggleProductStatus(e, p)} 
                                  title={isActive ? "Produto Ativo (clique para inativar)" : "Produto Inativo (clique para ativar)"} 
                                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-oswald uppercase tracking-wider transition-all cursor-pointer ${
                                     isActive 
                                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25' 
                                        : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
                                  }`}
                               >
                                  <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
                                  {isActive ? 'Ativo' : 'Inativo'}
                               </button>
                               <button onClick={(e) => duplicateProduct(e, p)} className="text-gray-400 hover:text-white p-1 rounded transition-colors" title="Duplicar"><Copy size={16} /></button>
                               <button onClick={() => handleDelete(p.id)} className="text-red-500 hover:text-red-400 p-1 rounded transition-colors" title="Excluir"><Trash size={16} /></button>
                            </div>
                         </td>
                      </tr>
                      );
                   })}
                </tbody>
             </table>
             {filteredProd.length === 0 && fixedGroup === '/loja' ? (
                <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center gap-4 border border-dashed border-white/10 rounded-lg m-4 bg-white/[0.02] w-full max-w-2xl mx-auto">
                   <div className="w-16 h-16 rounded-full bg-[#d10a0a]/15 flex items-center justify-center text-[#d10a0a]">
                      <i className="ph ph-package text-3xl"></i>
                   </div>
                   <p className="font-oswald text-xl text-white uppercase tracking-wider">Nenhum produto cadastrado na Loja</p>
                   <p className="max-w-md text-sm text-gray-400 font-barlow leading-relaxed">
                     A página pública da Loja está em branco no momento. Cadastre produtos específicos com nome, foto, descrição, preço e estoque para exibi-los em boxes na loja.
                   </p>
                   <button 
                     type="button"
                     onClick={handleAddField} 
                     className="mt-2 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold px-6 py-2.5 transition-all text-sm uppercase tracking-widest rounded cursor-pointer flex items-center gap-2"
                   >
                     <Plus size={16} /> Cadastrar Primeiro Produto
                   </button>
                </div>
              ) : filteredProd.length === 0 && (fixedGroup === '/toys' || fixedGroup === '/cardápio') ? (
                <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center gap-4 border border-dashed border-white/10 rounded-lg m-4 bg-white/[0.02] w-full max-w-2xl mx-auto">
                   <div className="w-16 h-16 rounded-full bg-[#d10a0a]/10 flex items-center justify-center text-[#d10a0a]/60">
                      <i className={`ph ph-${fixedGroup === '/toys' ? 'fire' : 't-shirt'} text-3xl`}></i>
                   </div>
                   <p className="font-oswald text-xl text-white uppercase tracking-wider">Nenhum produto em {fixedGroup}</p>
                   <p className="max-w-md text-sm text-gray-500 font-barlow leading-relaxed">
                     Parece que você ainda não tem itens cadastrados e salvos neste grupo. Carregue o catálogo padrão do sistema para poder editar e publicar itens instantaneamente!
                   </p>
                   <button 
                     onClick={() => handleLoadDefaultCatalog(fixedGroup!)} 
                     className="mt-2 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold px-6 py-2.5 transition-all text-sm uppercase tracking-widest rounded cursor-pointer"
                   >
                     Carregar Catálogo Padrão
                   </button>
                </div>
              ) : filteredProd.length === 0 ? (
                <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center gap-4 border border-dashed border-white/10 rounded-lg m-4 bg-white/[0.02] w-full max-w-2xl mx-auto">
                   <div className="w-16 h-16 rounded-full bg-[#d10a0a]/10 flex items-center justify-center text-[#d10a0a]/60">
                      <i className="ph ph-beer text-3xl"></i>
                   </div>
                   <p className="font-oswald text-xl text-white uppercase tracking-wider">Sem produtos no banco de dados</p>
                   <p className="max-w-md text-sm text-gray-400 font-barlow leading-relaxed">
                     Não há itens cadastrados neste banco central de dados do PDV. Você gostaria de popular o sistema carregando os catálogos padrões agora?
                   </p>
                   <div className="flex flex-col sm:flex-row gap-3 mt-4">
                      <button 
                        onClick={() => handleLoadDefaultCatalog('/cardápio')} 
                        className="bg-[#d10a0a]/20 hover:bg-[#d10a0a] text-red-400 hover:text-white font-oswald font-bold px-4 py-2 text-xs uppercase tracking-wider rounded cursor-pointer border border-[#d10a0a] transition-all"
                      >
                        Carregar Bebidas/Cardápio
                      </button>
                      <button 
                        onClick={() => handleLoadDefaultCatalog('/toys')} 
                        className="bg-[#d10a0a]/20 hover:bg-[#d10a0a] text-red-400 hover:text-white font-oswald font-bold px-4 py-2 text-xs uppercase tracking-wider rounded cursor-pointer border border-[#d10a0a] transition-all"
                      >
                        Carregar Brinquedos (Toys)
                      </button>
                      <button 
                        onClick={() => handleLoadDefaultCatalog('/loja')} 
                        className="bg-[#d10a0a]/20 hover:bg-[#d10a0a] text-red-400 hover:text-white font-oswald font-bold px-4 py-2 text-xs uppercase tracking-wider rounded cursor-pointer border border-[#d10a0a] transition-all"
                      >
                        Carregar Vestuário (Loja)
                      </button>
                   </div>
                </div>
             ) : null}
          </div>
       )}

       {configComboId && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
           <div className="bg-[#111] border border-white/10 rounded-lg p-6 max-w-2xl w-full flex flex-col gap-4">
               <h3 className="font-oswald md:font-alfa font-bold text-xl text-[#d10a0a]">Configurar Combo</h3>
               <p className="text-sm text-gray-400">Adicione os produtos que fazem parte deste combo. O valor do combo pode ser definido aqui.</p>
               
               {(() => {
                   const comboProd = produtos.find(p => p.id === configComboId);
                   if (!comboProd) return null;
                   const comboItems = Array.isArray(comboProd.comboItems) ? comboProd.comboItems : [];
                   const searchComboWords = buscaCombo.toLowerCase().split(' ').filter(v => v);
                   const searchedProds = produtos.filter(p => p.id !== configComboId && searchComboWords.every(w => p.nome?.toLowerCase().includes(w) || p.codigo?.toLowerCase().includes(w))).slice(0, 5);

                   const handleAddToCombo = (prodToAdd: any) => {
                      const existing = comboItems.find((c: any) => c.produtoId === prodToAdd.id);
                      let newItems = [];
                      if (existing) {
                          newItems = comboItems.map((c: any) => c.produtoId === prodToAdd.id ? { ...c, quantidade: c.quantidade + 1 } : c);
                      } else {
                          newItems = [...comboItems, { produtoId: prodToAdd.id, nome: prodToAdd.nome, quantidade: 1, precoOriginal: prodToAdd.venda || 0 }];
                      }
                      handleChangeRow(configComboId, 'comboItems', newItems);
                   };

                   const handleRemoveFromCombo = (prodId: string) => {
                      handleChangeRow(configComboId, 'comboItems', comboItems.filter((c: any) => c.produtoId !== prodId));
                   };

                   const handleUpdateQtd = (prodId: string, qtd: number) => {
                      if (qtd <= 0) return handleRemoveFromCombo(prodId);
                      handleChangeRow(configComboId, 'comboItems', comboItems.map((c: any) => c.produtoId === prodId ? { ...c, quantidade: qtd } : c));
                   };

                   const originalTotal = comboItems.reduce((acc: number, item: any) => acc + (item.precoOriginal * item.quantidade), 0);

                   return (
                       <div className="flex flex-col gap-4">
                           <div className="relative">
                               <input 
                                  type="text" 
                                  placeholder="Buscar produto para adicionar..." 
                                  value={buscaCombo} 
                                  onChange={(e) => setBuscaCombo(e.target.value)}
                                  className="w-full bg-black border border-white/20 p-2 pl-10 rounded outline-none text-white focus:border-[#d10a0a]"
                               />
                               <MagnifyingGlass size={18} className="absolute left-3 top-3 text-gray-400" />
                               
                               {buscaCombo && (
                                   <div className="absolute top-12 left-0 right-0 bg-black border border-white/10 rounded max-h-48 overflow-y-auto z-10 shadow-xl">
                                      {searchedProds.map(sp => (
                                          <div key={sp.id} className="p-2 border-b border-white/5 flex flex-wrap justify-between items-center hover:bg-white/5">
                                              <span>{sp.nome} <span className="text-gray-500 text-xs">- R$ {sp.venda?.toFixed(2)}</span></span>
                                              <button onClick={() => { handleAddToCombo(sp); setBuscaCombo(''); }} className="bg-white/10 px-2 py-1 rounded text-xs hover:bg-white/20">Adicionar</button>
                                          </div>
                                      ))}
                                      {searchedProds.length === 0 && <div className="p-2 text-xs text-gray-500">Nenhum produto encontrado.</div>}
                                   </div>
                               )}
                           </div>

                           <div className="bg-black p-4 rounded border border-white/5 flex flex-col gap-2 min-h-[150px]">
                               {comboItems.length === 0 && <div className="text-gray-500 text-sm text-center my-auto">Nenhum item adicionado a este combo.</div>}
                               {comboItems.map((ci: any) => (
                                   <div key={ci.produtoId} className="flex justify-between items-center bg-white/5 p-2 rounded">
                                       <span className="text-sm">{ci.nome} <span className="text-xs text-gray-400">({ci.quantidade}x R$ {ci.precoOriginal.toFixed(2)})</span></span>
                                       <div className="flex gap-2 items-center">
                                           <div className="flex items-center gap-2 bg-black rounded border border-white/10 overflow-hidden">
                                               <button onClick={() => handleUpdateQtd(ci.produtoId, ci.quantidade - 1)} className="px-2 py-1 hover:bg-white/10">-</button>
                                               <span className="text-xs w-4 text-center">{ci.quantidade}</span>
                                               <button onClick={() => handleUpdateQtd(ci.produtoId, ci.quantidade + 1)} className="px-2 py-1 hover:bg-white/10">+</button>
                                           </div>
                                           <button onClick={() => handleRemoveFromCombo(ci.produtoId)} className="text-red-500 hover:text-red-400 p-1"><Trash size={16} /></button>
                                       </div>
                                   </div>
                               ))}
                           </div>

                           <div className="flex flex-col gap-2 p-4 bg-white/5 border border-white/10 rounded">
                               <div className="flex justify-between items-center text-sm text-gray-400">
                                   <span>Valor Total Original:</span>
                                   <span>R$ {originalTotal.toFixed(2)}</span>
                               </div>
                               <div className="flex justify-between items-center text-lg">
                                   <span>Valor Final do Combo:</span>
                                   <div className="flex items-center gap-2">
                                       <span className="text-[#d10a0a]">R$</span>
                                       <input 
                                           type="number" 
                                           step="0.01" 
                                           value={comboProd.venda || 0} 
                                           onChange={(e) => handleChangeRow(configComboId, 'venda', Number(e.target.value))}
                                           className="w-24 bg-black border border-white/20 p-1 rounded text-right outline-none focus:border-[#d10a0a] text-[#d10a0a] font-bold"
                                       />
                                   </div>
                               </div>
                           </div>
                           
                           <div className="flex justify-end pt-2">
                               <button onClick={() => setConfigComboId(null)} className="bg-[#d10a0a] text-white font-bold px-4 py-2 rounded hover:bg-[#b00808] transition-colors cursor-pointer">Concluído</button>
                           </div>
                       </div>
                   );
               })()}
           </div>
        </div>
       )}

       {/* BOTOES DE AÇÃO PADRÃO CADASTRO */}
       <div className="hidden">
            {!readOnlyAddDelete && (
              <>
                <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 bg-black text-gray-400 border border-gray-600 hover:text-white hover:border-white px-4 py-2 font-oswald uppercase md:text-sm text-xs transition-colors tracking-widest">
                   <UploadSimple /> Importar CSV
                </button>
                <input type="file" accept=".csv" ref={fileInputRef} onChange={importCSV} className="hidden" />
              </>
            )}
            <button onClick={exportCSV} className="flex items-center gap-2 bg-black text-gray-400 border border-gray-600 hover:text-white hover:border-white px-4 py-2 font-oswald uppercase md:text-sm text-xs transition-colors tracking-widest">
               <DownloadSimple /> Exportar CSV
            </button>
            {!readOnlyAddDelete && (
              <button title="Adicionar Nova Linha" onClick={handleAddField} className="flex items-center gap-2 bg-black text-red-400 hover:bg-[#d10a0a] hover:text-white border border-[#d10a0a] px-4 py-2 font-oswald uppercase md:text-sm text-xs transition-colors tracking-widest">
                 <Plus /> Nova Linha
              </button>
            )}
            <button 
              onClick={saveAll} 
              disabled={saving} 
              className={`flex items-center gap-2 px-8 py-3 font-oswald font-bold tracking-widest uppercase md:text-sm text-xs transition-colors shadow-lg ${isSaved ? 'text-black bg-green-500' : 'text-white bg-[#d10a0a] hover:bg-[#b00808]'} disabled:opacity-50`}
            >
               {isSaved ? <CheckCircle className="text-xl" /> : saving ? <i className="ph ph-spinner animate-spin text-xl"></i> : <FloppyDisk className="text-xl" />} 
               {saving ? 'Salvando...' : isSaved ? 'Salvo!' : 'Salvar Alterações'}
            </button>
       </div>

       {/* SIDE EDIT PANEL */}
       {editingItem && (() => {
          const lucro = calculateLucro(editingItem.venda || 0, editingItem.custo || 0);
          return (
          <>
            <div 
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity animate-fade-in" 
              onClick={() => setEditingItem(null)}
            ></div>
            <div className="fixed top-0 right-0 h-full w-[500px] z-[150] bg-[#0A0A0A] border-l border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] p-6 flex flex-col gap-6">
              <div className="flex justify-between items-center border-b border-white/10 pb-4 shrink-0">
                <h3 className="font-oswald text-2xl text-white uppercase tracking-wider flex items-center gap-2">
                   <Pencil className="text-[#d10a0a]" /> Editar Produto
                </h3>
                <div className="flex gap-2 shrink-0">
                  <button 
                    onClick={() => setEditingItem(null)} 
                    className="flex items-center gap-2 px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-gray-300 hover:text-white transition-colors font-oswald text-sm uppercase tracking-widest"
                  >
                    FECHAR
                  </button>
                  <button 
                    onClick={async () => {
                      await saveAll();
                      setEditingItem(null);
                    }} 
                    className="flex items-center gap-2 px-3 py-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold rounded transition-colors font-oswald text-sm uppercase tracking-widest shadow-[0_0_15px_rgba(209,10,10,0.3)] cursor-pointer"
                  >
                    SALVAR
                  </button>
                </div>
              </div>

              {/* Form Grid */}
              <div className="space-y-4 flex-1 overflow-y-auto pr-1">
                {/* STATUS TOGGLE NO SIDE PANEL */}
                <div className="flex items-center justify-between p-3 rounded bg-white/5 border border-white/10">
                  <div>
                    <span className="block text-xs font-oswald text-white uppercase tracking-wider">Status do Produto</span>
                    <span className="text-[11px] text-gray-400 font-barlow">
                      {editingItem.ativo !== false && !editingItem.oculto && editingItem.status !== 'inativo' ? 'Produto ATIVO nas operações' : 'Produto INATIVO / Oculto'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => toggleProductStatus(e, editingItem)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-oswald uppercase tracking-wider transition-all cursor-pointer ${
                      editingItem.ativo !== false && !editingItem.oculto && editingItem.status !== 'inativo'
                        ? 'bg-emerald-500 text-black font-bold shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                        : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${editingItem.ativo !== false && !editingItem.oculto && editingItem.status !== 'inativo' ? 'bg-black' : 'bg-zinc-500'}`} />
                    {editingItem.ativo !== false && !editingItem.oculto && editingItem.status !== 'inativo' ? 'Ativo' : 'Inativo'}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-500 uppercase mb-1">Código</label>
                  <input 
                    type="text" 
                    value={editingItem.codigo || ''} 
                    readOnly 
                    className="w-full bg-[#111] border border-white/10 px-3 py-2 text-gray-500 font-mono rounded select-all outline-none" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Nome do Produto</label>
                  <input 
                    type="text" 
                    value={editingItem.nome || ''} 
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingItem((prev: any) => ({ ...prev, nome: val }));
                      handleChangeRow(editingItem.id, 'nome', val);
                      setIsSaved(false);
                    }} 
                    className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded" 
                  />
                </div>

                {resolvedGroup === '/loja' ? (
                  <>
                    <div>
                      <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">
                        Especificação / Medida (Opcional)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Unidade, 100ml, Kit com 3..."
                        value={editingItem.embalagem || editingItem.especificacao || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditingItem((prev: any) => ({ ...prev, embalagem: val, especificacao: val }));
                          handleChangeRow(editingItem.id, 'embalagem', val);
                          handleChangeRow(editingItem.id, 'especificacao', val);
                          setIsSaved(false);
                        }}
                        className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#3b4cff] outline-none rounded text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">
                        Opções / Variações (Opcional, separadas por vírgula)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: P, M, G ou Preto, Branco"
                        value={editingItem.variacoes || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditingItem((prev: any) => ({ ...prev, variacoes: val }));
                          handleChangeRow(editingItem.id, 'variacoes', val);
                          setIsSaved(false);
                        }}
                        className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded text-xs"
                      />
                    </div>
                  </>
                ) : (
                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">
                    Embalagem (Especificação) *
                  </label>
                  <select 
                    value={editingItem.embalagem || editingItem.especificacao || ''} 
                    onChange={(e) => {
                      const val = e.target.value;
                      const inf = getFracionamentoInfo(val);
                      const curStock = Number(editingItem.estoqueAtual) || 0;
                      let extra: any = {};
                      if (inf.isFracionado) {
                        const curG = Number(editingItem.estoqueGarrafas) || (curStock > 0 ? Number((curStock / inf.fator).toFixed(1)) : 1);
                        extra.estoqueGarrafas = curG;
                        extra.estoqueAtual = Math.round(curG * inf.fator);
                        extra.fatorFracionamento = inf.fator;
                        extra.tipoFracionamento = inf.tipo;
                      } else {
                        extra.estoqueGarrafas = curStock;
                        extra.fatorFracionamento = 1;
                        extra.tipoFracionamento = 'unidade';
                      }
                      setEditingItem((prev: any) => ({ ...prev, embalagem: val, especificacao: val, ...extra }));
                      handleChangeRow(editingItem.id, 'embalagem', val);
                      handleChangeRow(editingItem.id, 'especificacao', val);
                      handleChangeRow(editingItem.id, 'estoqueGarrafas', extra.estoqueGarrafas);
                      handleChangeRow(editingItem.id, 'estoqueAtual', extra.estoqueAtual !== undefined ? extra.estoqueAtual : curStock);
                      handleChangeRow(editingItem.id, 'fatorFracionamento', extra.fatorFracionamento);
                      handleChangeRow(editingItem.id, 'tipoFracionamento', extra.tipoFracionamento);
                      setIsSaved(false);
                    }} 
                    className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded text-xs cursor-pointer font-bold"
                  >
                    <option value="" disabled>Selecione a Embalagem...</option>
                    {[
                      'Lata 350ml',
                      'Lata 355ml',
                      'Lata 362ml',
                      'Long Neck 330ml',
                      'Long Neck 275ml',
                      'Pet 500ml',
                      'Pet 275ml',
                      'Copo 300ml',
                      'Dose 50ml',
                      'Caixinha 200ml',
                      'Garrafa',
                      'Combo',
                      'Unidade'
                    ].map(opt => (
                      <option key={opt} value={opt} className="bg-black text-white">{opt}</option>
                    ))}
                    {(editingItem.embalagem || editingItem.especificacao) && ![
                      'Lata 350ml',
                      'Lata 355ml',
                      'Lata 362ml',
                      'Long Neck 330ml',
                      'Long Neck 275ml',
                      'Pet 500ml',
                      'Pet 275ml',
                      'Copo 300ml',
                      'Dose 50ml',
                      'Caixinha 200ml',
                      'Garrafa',
                      'Combo',
                      'Unidade'
                    ].includes(editingItem.embalagem || editingItem.especificacao) && (
                      <option value={editingItem.embalagem || editingItem.especificacao} className="bg-black text-white">
                        {editingItem.embalagem || editingItem.especificacao}
                      </option>
                    )}
                  </select>
                </div>
                )}

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Descrição</label>
                  <textarea 
                    rows={2}
                    value={editingItem.descricao || ''} 
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingItem((prev: any) => ({ ...prev, descricao: val }));
                      handleChangeRow(editingItem.id, 'descricao', val);
                      setIsSaved(false);
                    }} 
                    className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded resize-none" 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Preço de Custo (R$)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={editingItem.custo ?? 0} 
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditingItem((prev: any) => ({ ...prev, custo: val }));
                        handleChangeRow(editingItem.id, 'custo', val);
                        setIsSaved(false);
                      }} 
                      className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-mono focus:border-[#d10a0a] outline-none rounded" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Preço de Venda (R$)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={editingItem.venda ?? 0} 
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEditingItem((prev: any) => ({ ...prev, venda: val }));
                        handleChangeRow(editingItem.id, 'venda', val);
                        setIsSaved(false);
                      }} 
                      className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-mono focus:border-[#d10a0a] outline-none rounded" 
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Margem de Lucro</label>
                  <div className="w-full bg-zinc-900 border border-white/5 px-3 py-2 rounded text-sm text-gray-300 font-mono flex items-center justify-between">
                    <span>Lucro Estimado</span>
                    {Number(lucro) > 0 ? (
                      <span className="text-green-500 font-bold bg-green-500/10 px-2 py-0.5 rounded">{lucro}%</span>
                    ) : Number(lucro) < 0 ? (
                      <span className="text-red-500 font-bold bg-red-400/5 px-2 py-0.5 rounded">{lucro}%</span>
                    ) : (
                      <span className="text-gray-500 font-bold">0%</span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Categoria</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={editingItem.categoria || ''} 
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditingItem((prev: any) => ({ ...prev, categoria: val }));
                        handleChangeRow(editingItem.id, 'categoria', val);
                        setIsSaved(false);
                      }} 
                      list={`panel_cats_${editingItem.id}`}
                      className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white rounded uppercase font-bold text-xs tracking-wider outline-none focus:border-[#d10a0a]" 
                    />
                    <datalist id={`panel_cats_${editingItem.id}`}>
                      {categoriasMenu.map(c => <option key={c} value={c} />)}
                    </datalist>
                    {editingItem.categoria?.toLowerCase() === 'combos' && (
                        <button 
                          onClick={() => {
                            setConfigComboId(editingItem.id);
                            setEditingItem(null);
                          }} 
                          className="bg-[#d10a0a]/20 text-red-400 hover:bg-[#d10a0a] hover:text-white border border-[#d10a0a]/50 px-3 py-2 rounded text-xs uppercase font-bold transition-colors"
                        >
                            Configurar
                        </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Tipo de Produto</label>
                  <select 
                    value={editingItem.tipo_produto || 'Consumível'} 
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingItem((prev: any) => ({ ...prev, tipo_produto: val }));
                      handleChangeRow(editingItem.id, 'tipo_produto', val);
                      setIsSaved(false);
                    }}
                    className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white rounded outline-none text-xs font-bold uppercase focus:border-[#d10a0a]"
                  >
                    <option value="Consumível">Consumível</option>
                    <option value="Retornável">Retornável</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Grupo de Exibição</label>
                  <div className="bg-[#111] border border-white/10 p-3 rounded flex flex-col gap-2">
                    {['/cardápio', '/combos', '/toys', '/loja'].map(opt => {
                        const currentGroups = (editingItem.grupo || '').split(',').map((g: string) => g.trim()).filter((g: string) => g && g !== 'PDV');
                        const isChecked = currentGroups.includes(opt);
                        return (
                            <label key={opt} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-white/5 p-1 rounded text-white font-barlow">
                                <input 
                                    type="checkbox" 
                                    checked={isChecked}
                                    onChange={(e) => {
                                        let newGroups = [...currentGroups];
                                        if (e.target.checked) {
                                            newGroups.push(opt);
                                        } else {
                                            newGroups = newGroups.filter(g => g !== opt);
                                        }
                                        const finalStr = newGroups.join(', ');
                                        setEditingItem((prev: any) => ({ ...prev, grupo: finalStr }));
                                        handleChangeRow(editingItem.id, 'grupo', finalStr);
                                        setIsSaved(false);
                                    }}
                                    className="accent-[#d10a0a]"
                                />
                                {opt}
                            </label>
                        );
                    })}
                    <hr className="border-white/10 my-1" />
                    <label className="flex items-center gap-2 text-sm cursor-pointer hover:bg-white/5 p-1 rounded">
                        <input 
                            type="checkbox" 
                            checked={!editingItem.hideFromPDV}
                            onChange={(e) => {
                                const newVal = !e.target.checked;
                                setEditingItem((prev: any) => ({ ...prev, hideFromPDV: newVal }));
                                handleChangeRow(editingItem.id, 'hideFromPDV', newVal);
                                // If they uncheck, also remove PDV from string if it existed
                                if (!e.target.checked) {
                                    const cur = (editingItem.grupo || '').split(',').map((g: string) => g.trim()).filter((g: string) => g !== 'PDV');
                                    handleChangeRow(editingItem.id, 'grupo', cur.join(', '));
                                }
                                setIsSaved(false);
                            }}
                            className="accent-[#d10a0a]"
                        />
                        <span className="text-[#d10a0a] font-barlow font-bold">PDV</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-3">
                  <ImageInput
                    value={editingItem.imagem || editingItem.image || editingItem.imagemPDV || ''}
                    onChange={(val: string) => {
                      setEditingItem((prev: any) => ({ ...prev, imagem: val, image: val, imagemPDV: val, images: val ? [val] : [] }));
                      handleChangeRow(editingItem.id, 'imagem', val);
                      handleChangeRow(editingItem.id, 'image', val);
                      handleChangeRow(editingItem.id, 'imagemPDV', val);
                      handleChangeRow(editingItem.id, 'images', val ? [val] : []);
                      setIsSaved(false);
                    }}
                    folder={resolvedGroup === '/loja' ? 'Loja' : 'Produtos'}
                    label="Foto do Produto"
                  />
                  <div>
                    <label className="block text-[10px] font-oswald text-gray-500 uppercase mb-1">Ou cole a URL da Imagem diretamente</label>
                    <input 
                      type="text" 
                      value={editingItem.imagem || editingItem.image || editingItem.imagemPDV || ''} 
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditingItem((prev: any) => ({ ...prev, imagem: val, image: val, imagemPDV: val, images: val ? [val] : [] }));
                        handleChangeRow(editingItem.id, 'imagem', val);
                        handleChangeRow(editingItem.id, 'image', val);
                        handleChangeRow(editingItem.id, 'imagemPDV', val);
                        handleChangeRow(editingItem.id, 'images', val ? [val] : []);
                        setIsSaved(false);
                      }} 
                      className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded text-xs" 
                      placeholder="https://..." 
                    />
                  </div>
                </div>

                {(() => {
                  const inf = getFracionamentoInfo(editingItem.embalagem || editingItem.especificacao);
                  if (inf.isFracionado) {
                    const garrafasVal = editingItem.estoqueGarrafas !== undefined 
                      ? editingItem.estoqueGarrafas 
                      : (editingItem.estoqueAtual ? Number((editingItem.estoqueAtual / inf.fator).toFixed(1)) : 0);
                    return (
                      <div className="bg-[#d10a0a]/5 border border-[#d10a0a]/25 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-oswald text-xs uppercase tracking-wider font-bold text-[#d10a0a] flex items-center gap-1.5">
                            <span>⚡</span> Fracionamento Inteligente: 1 Garrafa = {inf.fator} {inf.labelUnidade}
                          </span>
                          <span className="text-[10px] font-barlow px-2 py-0.5 rounded font-bold uppercase bg-black/60 text-gray-300 border border-white/10">
                            Bebida Principal
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] font-oswald text-gray-400 uppercase mb-1 whitespace-nowrap truncate" title="Garrafas (Bebida Principal) *">
                              Garrafas (Principal) *
                            </label>
                            <input 
                              type="number" 
                              step="0.5" 
                              min="0" 
                              value={garrafasVal} 
                              onChange={(e) => {
                                const g = Number(e.target.value) || 0;
                                const totalFrac = Math.round(g * inf.fator);
                                setEditingItem((prev: any) => ({ ...prev, estoqueGarrafas: g, estoqueAtual: totalFrac, fatorFracionamento: inf.fator, tipoFracionamento: inf.tipo }));
                                handleChangeRow(editingItem.id, 'estoqueGarrafas', g);
                                handleChangeRow(editingItem.id, 'estoqueAtual', totalFrac);
                                handleChangeRow(editingItem.id, 'fatorFracionamento', inf.fator);
                                handleChangeRow(editingItem.id, 'tipoFracionamento', inf.tipo);
                                setIsSaved(false);
                              }} 
                              className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-mono focus:border-[#d10a0a] outline-none rounded" 
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-oswald text-gray-400 uppercase mb-1 whitespace-nowrap truncate" title={`Rendimento Fixo (${inf.labelUnidade})`}>
                              Rendimento ({inf.labelUnidade}) [Fixo]
                            </label>
                            <input 
                              type="number" 
                              readOnly
                              tabIndex={-1}
                              value={Math.round((Number(garrafasVal) || 0) * inf.fator)} 
                              className="w-full bg-[#111]/70 border border-white/10 px-3 py-2 text-[#d10a0a] font-bold font-mono outline-none rounded cursor-not-allowed select-none opacity-80" 
                            />
                          </div>
                        </div>
                        <p className="text-[10px] text-gray-400 mt-2 font-barlow">
                          💡 O rendimento em {inf.labelUnidade.toLowerCase()} é um campo fixo calculado automaticamente pela multiplicação da garrafa principal (1 garrafa = {inf.fator} {inf.labelUnidade.toLowerCase()}).
                        </p>
                      </div>
                    );
                  }
                  return null;
                })()}

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-oswald text-gray-400 uppercase mb-1">Estoque Atual</label>
                    <input 
                      type="number" 
                      value={editingItem.estoqueAtual ?? 0} 
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const inf = getFracionamentoInfo(editingItem.embalagem || editingItem.especificacao);
                        const g = inf.isFracionado ? (val > 0 ? Number((val / inf.fator).toFixed(1)) : 0) : val;
                        setEditingItem((prev: any) => ({ ...prev, estoqueAtual: val, ...(inf.isFracionado ? { estoqueGarrafas: g } : {}) }));
                        handleChangeRow(editingItem.id, 'estoqueAtual', val);
                        if (inf.isFracionado) handleChangeRow(editingItem.id, 'estoqueGarrafas', g);
                        setIsSaved(false);
                      }} 
                      className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-mono focus:border-[#d10a0a] outline-none rounded" 
                    />
                  </div>
                  {editingItem.tipo_produto !== 'Retornável' ? (
                    <>
                      <div>
                        <label className="block text-[10px] font-oswald text-gray-400 uppercase mb-1">Estoque Mínimo (Semana)</label>
                        <input 
                          type="number" 
                          value={editingItem.estoqueMinimo ?? 0} 
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setEditingItem((prev: any) => ({ ...prev, estoqueMinimo: val }));
                            handleChangeRow(editingItem.id, 'estoqueMinimo', val);
                            setIsSaved(false);
                          }} 
                          className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-mono focus:border-[#d10a0a] outline-none rounded" 
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-oswald text-gray-400 uppercase mb-1">Estoque Máximo (Mês)</label>
                        <input 
                          type="number" 
                          value={editingItem.estoqueMaximo ?? 0} 
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setEditingItem((prev: any) => ({ ...prev, estoqueMaximo: val }));
                            handleChangeRow(editingItem.id, 'estoqueMaximo', val);
                            setIsSaved(false);
                          }} 
                          className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-mono focus:border-[#d10a0a] outline-none rounded" 
                        />
                      </div>

                      {/* Card de Inteligência Sazonal 5 Anos */}
                      {(() => {
                        const mesAtual = new Date().getMonth() + 1;
                        const saz = getMetricasEstoqueSazonal(editingItem.nome, mesAtual, editingItem.estoqueMinimo, editingItem.estoqueMaximo);
                        if (!saz || saz.totalHistorico5Anos === 0) return null;
                        return (
                          <div className="col-span-2 bg-[#d10a0a]/10 border border-[#d10a0a]/30 rounded-lg p-3 text-xs mt-1">
                            <div className="flex justify-between items-center mb-1.5">
                              <span className="font-oswald text-[#d10a0a] uppercase font-bold flex items-center gap-1">
                                ⚡ Meta Sazonal ({saz.mesNome}) - 5 Anos
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingItem((prev: any) => ({
                                    ...prev,
                                    estoqueMinimo: saz.estoqueMinimoSemanal,
                                    estoqueMaximo: saz.estoqueMaximoMensal
                                  }));
                                  handleChangeRow(editingItem.id, 'estoqueMinimo', saz.estoqueMinimoSemanal);
                                  handleChangeRow(editingItem.id, 'estoqueMaximo', saz.estoqueMaximoMensal);
                                  setIsSaved(false);
                                }}
                                className="bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald text-[10px] font-bold px-2 py-0.5 rounded uppercase transition-colors cursor-pointer"
                              >
                                Aplicar Sugestão
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-[11px] font-barlow text-gray-300">
                              <div>Mín. Semanal: <strong className="text-white font-mono">{saz.estoqueMinimoSemanal} un.</strong></div>
                              <div>Máx. Mensal: <strong className="text-white font-mono">{saz.estoqueMaximoMensal} un.</strong></div>
                            </div>
                            <p className="text-[10px] text-gray-400 mt-1">
                              Acumulado 5 anos em {saz.mesNome}: <strong className="text-gray-300">{saz.totalHistorico5Anos} un.</strong> (média {saz.mediaMensal}/mês).
                            </p>
                          </div>
                        );
                      })()}
                    </>
                  ) : (
                    <div className="col-span-2 bg-[#111] border border-white/5 rounded px-3 py-2 flex items-center justify-center text-[10px] text-gray-500 font-oswald uppercase text-center font-bold text-gray-400">
                      Estoque Mín/Máx Não Aplicável
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-oswald text-gray-400 uppercase mb-1">Tributação (NCM Customizado)</label>
                  <input 
                    type="text" 
                    placeholder="NCM..." 
                    value={editingItem.tributacao || ''} 
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingItem((prev: any) => ({ ...prev, tributacao: val }));
                      handleChangeRow(editingItem.id, 'tributacao', val);
                      setIsSaved(false);
                    }} 
                    className="w-full bg-[#111] border border-white/10 px-3 py-2 text-white font-barlow focus:border-[#d10a0a] outline-none rounded" 
                  />
                </div>
              </div>

              {/* Save / Close Actions */}
              <div className="flex gap-4 border-t border-white/10 pt-4 mt-auto">
                <button 
                  onClick={() => setEditingItem(null)} 
                  className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm font-bold"
                >
                  Fechar
                </button>
                <button 
                  onClick={async () => {
                    await saveAll();
                    setEditingItem(null);
                  }} 
                  className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold font-oswald uppercase py-3 rounded transition-colors text-sm shadow-[0_0_15px_rgba(209,10,10,0.3)] cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </div>
          </>
          );
       })()}

       {/* MODAL DE EXCLUSÃO DE PRODUTO PDV */}
       {deletingProductId !== null && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
           <div className="bg-[#111] border border-white/10 rounded-xl p-6 w-full max-w-sm flex flex-col items-center text-center shadow-2xl">
              <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4 text-red-500">
                <Trash size={32} />
              </div>
              <h3 className="font-oswald text-2xl text-white uppercase tracking-wide mb-2">Excluir Produto?</h3>
              <p className="font-barlow text-gray-400 mb-6">Você tem certeza que quer apagar este produto? Essa ação removerá o produto do PDV.</p>
              <div className="flex gap-4 w-full">
                <button onClick={() => setDeletingProductId(null)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-oswald uppercase py-3 rounded transition-colors text-sm">Cancelar</button>
                <button onClick={confirmHandleDelete} className="flex-1 bg-red-500 hover:bg-red-400 text-white font-oswald uppercase py-3 rounded transition-colors text-sm">Sim, Apagar</button>
              </div>
           </div>
         </div>
       )}

    </div>
  );
});
