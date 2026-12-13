import { processProductImageAutoTransparent } from '../../../utils/imageTransparency';
import React, { useState, useEffect, useMemo } from "react";
import {
  Wine,
  Plus,
  Minus,
  Trash,
  MagnifyingGlass,
  Receipt,
  Clock,
  Check,
  X,
  CaretDown,
  CaretUp,
  MonitorPlay,
  PencilSimple,
  BeerBottle,
  Drop,
  Martini,
  Brandy,
  Lightning,
  Sparkle,
  Package,
  Tag,
  Smiley,
  Storefront,
  SquaresFour,
  ListDashes,
  Cheers,
  Coffee,
  Fire,
  ArrowsClockwise,
  Users,
  UserSwitch,
  UserCheck,
  ArrowUUpLeft,
} from "@phosphor-icons/react";
import { CupSoda } from "lucide-react";
import {
  DEFAULT_BAR_CONSOLIDATED_CATALOG,
  ensurePdvBarMenuSeeded,
  resolveBarProductImage,
} from "../../../utils/pdvSeedHelper";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  writeBatch,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../../../lib/pdvDb";
import { registrarAuditoria } from '../utils/auditoria';

import { ValidatedInput } from '../../../components/ValidatedInput';
import { validateName, validateSobrenome, validatePhone, validateEmail, validateCPF, formatPhone, formatName, formatCPF } from '../../../lib/validations';
import { arePhonesEquivalent, areEmailsEquivalent, areCpfsEquivalent, checkStrictContactDuplicate, isVipVitalicio, isStaffOrBlockedAdminContact } from '../../../utils/crm';

export const isIngressoPromoComanda = (cmd: any) => {
  if (!cmd) return false;
  const subTipo = String(cmd.ingresso?.subTipo || cmd.subTipoIngresso || '').toUpperCase();
  const tipo = String(cmd.ingresso?.tipo || cmd.tipoIngresso || '').toUpperCase();
  return (
    tipo === 'PROMO' ||
    !!cmd.isPromo ||
    subTipo.includes('FIRST') ||
    subTipo.includes('PROMO') ||
    subTipo.includes('NOVATO')
  );
};

// Controle Inteligente de Fracionamento de Estoque por Embalagem:
// - Lata, Caixinha, Pet, Long Neck, Garrafa, Unidade: Venda 1:1, sem fracionamento.
// - Copo: Fracionamento por 4 (1 garrafa = 4 copos).
// - Dose: Fracionamento por 8 (1 garrafa = 8 doses).
export const getFracionamentoInfo = (embalagem: string = "") => {
  const embLower = (embalagem || "").toLowerCase().trim();
  if (embLower.includes("dose")) {
    return { isFracionado: true, tipo: "dose", fator: 8, labelUnidade: "Doses", labelSingular: "Dose" };
  }
  if (embLower.includes("copo")) {
    return { isFracionado: true, tipo: "copo", fator: 4, labelUnidade: "Copos", labelSingular: "Copo" };
  }
  return { isFracionado: false, tipo: "unidade", fator: 1, labelUnidade: "Unidades", labelSingular: "Unidade" };
};

export const EMBALAGENS_PADRAO = [
  "Lata 350ml",
  "Lata 355ml",
  "Lata 362ml",
  "Long Neck 330ml",
  "Long Neck 275ml",
  "Pet 500ml",
  "Pet 275ml",
  "Copo 300ml",
  "Dose 50ml",
  "Caixinha 200ml",
  "Garrafa",
  "Combo",
  "Unidade",
];
export const QUICK_EMBALAGENS = EMBALAGENS_PADRAO;

export const calculateComboStock = (comboItems: any[], allProducts: any[]): number => {
  if (!Array.isArray(comboItems) || comboItems.length === 0) return 0;
  const limits = comboItems.map((ci: any) => {
    const required = Number(ci.quantidade || ci.qtdTotal || 1);
    if (required <= 0) return 0;
    const sub = allProducts.find((p: any) => p.id === ci.produtoId || (ci.nome && (p.name || p.nome)?.toLowerCase() === ci.nome.toLowerCase()));
    if (!sub || sub.estoqueAtual === undefined) return 0;
    return Math.floor(Math.max(0, Number(sub.estoqueAtual)) / required);
  });
  return limits.length > 0 ? Math.min(...limits) : 0;
};


const getCategoryIcon = (catName: string) => {
  const norm = (catName || "").trim().toLowerCase();
  if (norm === "todos") return SquaresFour;
  if (norm.includes("cerveja")) return BeerBottle;
  if (norm.includes("refri")) return CupSoda;
  if (norm.includes("água") || norm.includes("agua")) return Drop;
  if (norm.includes("energ")) return Lightning;
  if (norm.includes("dose") || norm.includes("whisky") || norm.includes("whiskey") || norm.includes("cachaça") || norm.includes("shot")) return Brandy;
  if (norm.includes("drink")) return Wine;
  if (norm.includes("coquet")) return Martini;
  if (norm.includes("autor")) return Sparkle;
  if (norm.includes("combo")) return Cheers;
  if (norm.includes("servi")) return Coffee;
  if (norm.includes("toy")) return Fire;
  if (norm.includes("loja")) return Storefront;
  return Tag;
};

function getProductCustomSortIndex(product: any, categoryContext?: string): number {
  const cat = (categoryContext || product.category || product.categoria || '').toUpperCase().trim();
  const rawName = (product.name || product.nome || '').toUpperCase().trim();
  const embalagem = (product.embalagem || product.especificacao || '').toUpperCase().trim();
  
  // Deteccao robusta de Long Neck vs Lata
  const isLongNeck = rawName.includes('LONG NECK') || 
                     embalagem.includes('LONG NECK') || 
                     embalagem.includes('330') || 
                     embalagem.includes('333') || 
                     embalagem.includes('275') || 
                     rawName.includes('HEINEKEN ZERO');

  // 1. Cervejas
  // Regra: Primeiro todas as latas em ordem alfabetica:
  // Budweiser, Budweiser Zero, Heineken, Original, Skol Puro Malte, Stella Artois, Stella Artois Gold (e Brahma se houver)
  // Depois as Long Necks na ordem solicitada:
  // Budweiser Long Neck, Heineken Long Neck, Heineken Zero Long Neck
  if (cat.includes('CERVEJA')) {
    if (!isLongNeck) {
      // Latas em ordem alfabetica preferencial
      if (rawName.includes('BUDWEISER') && !rawName.includes('ZERO')) return 101;
      if (rawName.includes('BUDWEISER') && rawName.includes('ZERO')) return 102;
      if (rawName.includes('HEINEKEN') && !rawName.includes('ZERO')) return 103;
      if (rawName.includes('ORIGINAL')) return 104;
      if (rawName.includes('SKOL') && (rawName.includes('PURO') || rawName.includes('MALTE'))) return 105;
      if (rawName.includes('SKOL') && !rawName.includes('PURO')) return 105.5;
      if (rawName.includes('STELLA') && !rawName.includes('GOLD')) return 106;
      if (rawName.includes('STELLA') && rawName.includes('GOLD')) return 107;
      if (rawName.includes('BRAHMA') && (rawName.includes('PURO') || rawName.includes('MALTE'))) return 108;
      if (rawName.includes('BRAHMA') && !rawName.includes('PURO')) return 108.5;
      if (rawName.includes('BOHEMIA')) return 109;
      if (rawName.includes('CARACU')) return 110;
      if (rawName.includes('EISENBAHN')) return 111;
      if (rawName.includes('ITAIPAVA')) return 112;
      return 150;
    } else {
      // Long Necks em ordem alfabetica
      if (rawName.includes('BUDWEISER')) return 201;
      if (rawName.includes('CORONA')) return 202;
      if (rawName.includes('EISENBAHN')) return 203;
      if (rawName.includes('HEINEKEN') && !rawName.includes('ZERO')) return 204;
      if (rawName.includes('HEINEKEN') && rawName.includes('ZERO')) return 205;
      if (rawName.includes('STELLA')) return 206;
      return 250;
    }
  }

  // 2. Refrigerantes
  // Regra: H2O / H2OH primeiro (Pet), depois latas em ordem:
  // Agua Tonica, Agua Tonica Zero, Coca-Cola, Coca-Cola Zero, Fanta Laranja, Fanta Uva, Guarana, Guarana Zero, Schweppes, Sprite
  if (cat.includes('REFRIGERANTE')) {
    if (rawName.includes('H2O') || rawName.includes('H2OH')) return 1;
    if ((rawName.includes('ÁGUA TÔNICA') || rawName.includes('AGUA TONICA') || rawName.includes('TONICA')) && !rawName.includes('ZERO')) return 2;
    if ((rawName.includes('ÁGUA TÔNICA') || rawName.includes('AGUA TONICA') || rawName.includes('TONICA')) && rawName.includes('ZERO')) return 3;
    if (rawName.includes('COCA') && !rawName.includes('ZERO')) return 4;
    if (rawName.includes('COCA') && rawName.includes('ZERO')) return 5;
    if (rawName.includes('FANTA') && rawName.includes('LARANJA')) return 6;
    if (rawName.includes('FANTA') && (rawName.includes('UVA') || !rawName.includes('LARANJA'))) return 7;
    if ((rawName.includes('GUARANÁ') || rawName.includes('GUARANA')) && !rawName.includes('ZERO')) return 8;
    if ((rawName.includes('GUARANÁ') || rawName.includes('GUARANA')) && rawName.includes('ZERO')) return 9;
    if (rawName.includes('SCHWEPPES')) return 10;
    if (rawName.includes('SPRITE')) return 11;
    if (rawName.includes('SODA') && !rawName.includes('ZERO')) return 12;
    if (rawName.includes('SODA') && rawName.includes('ZERO')) return 13;
    return 50;
  }

  // 3. Drinks
  // Regra: Smirnoff Ice primeiro (Long Neck), depois: Lambe Lambe, Xeque Mate, Ousadia, Catuaba, Vinho
  if (cat.includes('DRINK')) {
    if (rawName.includes('SMIRNOFF')) return 1;
    if (rawName.includes('LAMBE')) return 2;
    if (rawName.includes('XEQUE')) return 3;
    if (rawName.includes('OUSADIA')) return 4;
    if (rawName.includes('CATUABA')) return 5;
    if (rawName.includes('VINHO')) return 6;
    return 50;
  }

  // 4. Sucos e Aguas
  // Regra: Agua com Gas primeiro, depois Agua sem Gas, Agua de Coco, Suco Laranja, Suco Maracuja, Suco Uva
  if (cat.includes('SUCO') || cat.includes('ÁGUA') || cat.includes('AGUA')) {
    if (rawName.includes('COM GÁS') || rawName.includes('COM GAS')) return 1;
    if (rawName.includes('SEM GÁS') || rawName.includes('SEM GAS')) return 2;
    if (rawName.includes('COCO')) return 3;
    if (rawName.includes('LARANJA')) return 4;
    if (rawName.includes('MARACUJÁ') || rawName.includes('MARACUJA')) return 5;
    if (rawName.includes('UVA')) return 6;
    return 50;
  }

  // 5. Energeticos
  // Regra: Gatorade primeiro, depois Guaraviton, Red Bull, Red Bull Zero, Monster, Fusion
  if (cat.includes('ENERG')) {
    if (rawName.includes('GATORADE')) return 1;
    if (rawName.includes('GUARAVITON')) return 2;
    if (rawName.includes('RED BULL') && !rawName.includes('ZERO')) return 3;
    if (rawName.includes('RED BULL') && rawName.includes('ZERO')) return 4;
    if (rawName.includes('MONSTER')) return 5;
    if (rawName.includes('FUSION')) return 6;
    return 50;
  }

  // 6. Servicos
  // Regra: Snacks primeiro, depois Cafe Expresso, Chinelo, Toalha
  if (cat.includes('SERVI')) {
    if (rawName.includes('SNACK')) return 1;
    if (rawName.includes('CAFÉ') || rawName.includes('CAFE')) return 2;
    if (rawName.includes('CHINELO')) return 3;
    if (rawName.includes('TOALHA')) return 4;
    return 50;
  }

  // 7. Toys
  // Regra: Chicotes, depois bones e mascaras (quepes/luvas/mascaras), dildos M, dildos G, harness e jocks, jaquetas de couro, calca de couro, botas
  if (cat.includes('TOY')) {
    if (rawName.includes('CHICOTE') || rawName.includes('FLOGGER')) return 1;
    if (rawName.includes('QUEPE') || rawName.includes('BONÉ') || rawName.includes('BONE') || rawName.includes('MÁSCARA') || rawName.includes('MASCARA') || rawName.includes('LUVA') || rawName.includes('KEPE') || rawName.includes('MASK')) return 2;
    if ((rawName.includes('DILDO') || rawName.includes('PLUG')) && (rawName.includes(' M') || rawName.endsWith('M') || rawName.includes('MÉDIO') || rawName.includes('MEDIO'))) return 3;
    if ((rawName.includes('DILDO') || rawName.includes('PLUG')) && (rawName.includes(' G') || rawName.endsWith('G') || rawName.includes('GRANDE'))) return 4;
    if (rawName.includes('HARNESS') || rawName.includes('JOCK')) return 5;
    if (rawName.includes('JAQUETA')) return 6;
    if (rawName.includes('COLETE')) return 6.5;
    if (rawName.includes('CALÇA') || rawName.includes('CALCA')) return 7;
    if (rawName.includes('BOTA')) return 8;
    return 50;
  }

  // Demais categorias (Doses, Coqueteis, Autorais, Combos, Loja) ordenam por padrao alfabetico
  return 999;
}

function compareProductsCustom(a: any, b: any, categoryContext?: string): number {
  const isInactiveA = a.ativo === false || a.status === 'inativo' || a.oculto === true || a.hideFromPDV === true;
  const isInactiveB = b.ativo === false || b.status === 'inativo' || b.oculto === true || b.hideFromPDV === true;

  // Regra fundamental: Produtos inativos vao sempre para o final da fila da categoria
  if (isInactiveA !== isInactiveB) {
    return isInactiveA ? 1 : -1;
  }

  // Dentro do mesmo grupo (ativos ou inativos), respeita a ordem de embalagem e ordem alfabetica da categoria
  const catA = categoryContext || a.category || a.categoria;
  const catB = categoryContext || b.category || b.categoria;
  const oA = getProductCustomSortIndex(a, catA);
  const oB = getProductCustomSortIndex(b, catB);
  if (oA !== oB) return oA - oB;
  return (a.name || a.nome || '').localeCompare(b.name || b.nome || '', 'pt-BR', { sensitivity: 'base' });
}


export function PDVConsumo({
  activeComandaId,
  setActiveComandaId,
  setActiveTab,
  eventoCaixa,
  caixaAberto,
  theme = "light",
  isBateVoltaMode,
  setIsBateVoltaMode,
}: any) {
  const [comanda, setComanda] = useState<any>(null);
  const [comandasAbertas, setComandasAbertas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showComandasList, setShowComandasList] = useState(!activeComandaId);

  const [clientPoints, setClientPoints] = useState<number>(0);
  const [pointsLoading, setPointsLoading] = useState<boolean>(false);
  const [clientVoucher, setClientVoucher] = useState<any>(null);

  const [showEditClientModal, setShowEditClientModal] = useState(false);
  const [editClientNome, setEditClientNome] = useState("");
  const [editClientSobrenome, setEditClientSobrenome] = useState("");
  const [editClientWhatsapp, setEditClientWhatsapp] = useState("");
  const [editClientEmail, setEditClientEmail] = useState("");
  const [editClientCpf, setEditClientCpf] = useState("");
  const [editClientErrors, setEditClientErrors] = useState<any>({});

  // Trocar Cliente por Contato Cadastrado (CRM)
  const [showSwitchClientModal, setShowSwitchClientModal] = useState(false);
  const [switchSearchTerm, setSwitchSearchTerm] = useState("");
  const [switchSearchResults, setSwitchSearchResults] = useState<any[]>([]);
  const [switchIsSearching, setSwitchIsSearching] = useState(false);
  const [switchingClient, setSwitchingClient] = useState(false);

  const openSwitchClientModal = () => {
    setSwitchSearchTerm("");
    setSwitchSearchResults([]);
    setShowSwitchClientModal(true);
  };

  const handleIniciarBateVolta = async () => {
    if (!comanda) return;
    try {
      if (setIsBateVoltaMode) setIsBateVoltaMode(true);
      await updateDoc(doc(db, "comandas", comanda.id), {
        isBateVoltaMode: true
      });
    } catch (err) {
      console.error("Erro ao ativar modo Bate e Volta na comanda:", err);
    }
    setActiveTab("fechamento");
  };

  const [showEditProductModal, setShowEditProductModal] = useState<any>(null);
  const [editProductName, setEditProductName] = useState("");
  const [editProductPrice, setEditProductPrice] = useState("");
  const [editProductStock, setEditProductStock] = useState("");
  const [editProductMinStock, setEditProductMinStock] = useState("");
  const [editProductImage, setEditProductImage] = useState("");
  const [editProductEmbalagem, setEditProductEmbalagem] = useState("");
  const [editProductGarrafas, setEditProductGarrafas] = useState("");
  const [editProductAtivo, setEditProductAtivo] = useState(true);
  const [editComboItems, setEditComboItems] = useState<any[]>([]);
  const [editComboSearch, setEditComboSearch] = useState("");

  const openEditProductModal = (product: any, e: React.MouseEvent) => {
     e.stopPropagation();
     setEditProductName(product.name || "");
     setEditProductPrice(String(product.price || 0));
     const emb = product.embalagem || product.especificacao || "";
     setEditProductEmbalagem(emb);
     setEditProductAtivo(product.ativo !== false && product.status !== 'inativo' && !product.oculto && !product.hideFromPDV);
     const stock = product.estoqueAtual !== undefined ? product.estoqueAtual : 0;
     setEditProductStock(String(stock));
     
     const rawCombo = Array.isArray(product.comboItems) ? product.comboItems : [];
     setEditComboItems(rawCombo.map((ci: any) => ({
       produtoId: ci.produtoId,
       nome: ci.nome,
       embalagem: ci.embalagem || "",
       preco: Number(ci.preco || ci.precoOriginal || 0),
       quantidade: Number(ci.quantidade || ci.qtdTotal || 1),
       image: ci.image || ci.imagem || ""
     })));
     setEditComboSearch("");

     const info = getFracionamentoInfo(emb);
     if (info.isFracionado) {
       const g = product.estoqueGarrafas !== undefined 
         ? product.estoqueGarrafas 
         : (stock > 0 ? Number((stock / info.fator).toFixed(1)) : 0);
       setEditProductGarrafas(String(g));
     } else {
       setEditProductGarrafas("");
     }

     setEditProductMinStock(String(product.estoqueMinimo !== undefined ? product.estoqueMinimo : 1));
     setEditProductImage(product.image || product.imagem || "");
     setShowEditProductModal(product);
  };

  const handleEditProductSubmit = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!showEditProductModal) return;
     try {
        setLoading(true);
        const ref = doc(db, showEditProductModal.origin || "pdv_produtos", showEditProductModal.id);
        const updatedPrice = Number(editProductPrice.replace(',', '.')) || 0;
        const updatedStock = Math.max(0, Number(editProductStock) || 0);
        let updatedMinStock = Number(editProductMinStock);
        if (isNaN(updatedMinStock) || updatedMinStock < 0) {
           updatedMinStock = 1;
        }

        // Se o operador está salvando o produto com estoque > 0 e o estoque mínimo ainda estava
        // igual ou maior que o estoque estabelecido (ex: Budweiser com 8 un e min 15),
        // calibra o estoque mínimo para abaixo do atual, garantindo que pare imediatamente de pulsar
        // e refletindo que o estoque foi restabelecido pelo operador.
        if (updatedStock > 0 && updatedMinStock >= updatedStock) {
           updatedMinStock = Math.max(1, Math.min(2, updatedStock - 1));
        }

        const updatedImage = editProductImage.trim();
        const embTrimmed = editProductEmbalagem.trim();
        const isCombo = embTrimmed.toLowerCase().includes("combo") || showEditProductModal.category?.toLowerCase() === "combos";
        const info = getFracionamentoInfo(embTrimmed);
        const updatedGarrafas = info.isFracionado
           ? (Number(editProductGarrafas) || (updatedStock > 0 ? Number((updatedStock / info.fator).toFixed(2)) : 0))
           : updatedStock;

        const docPayload: any = {
           nome: editProductName.trim(),
           venda: updatedPrice,
           image: updatedImage,
           imagem: updatedImage,
           embalagem: embTrimmed,
           especificacao: embTrimmed,
           ativo: editProductAtivo,
           status: editProductAtivo ? "ativo" : "inativo",
           oculto: !editProductAtivo,
           hideFromPDV: !editProductAtivo,
           hideFromSite: !editProductAtivo,
           showOnSite: editProductAtivo,
           estoqueRevisadoEm: new Date().toISOString()
        };

        if (isCombo) {
           const cleanedComboItems = editComboItems.map((ci: any) => ({
             produtoId: ci.produtoId,
             nome: ci.nome,
             embalagem: ci.embalagem || "",
             preco: Number(ci.preco || 0),
             quantidade: Number(ci.quantidade || 1),
             image: ci.image || ""
           }));
           docPayload.isCombo = true;
           docPayload.comboItems = cleanedComboItems;
           const virtStock = calculateComboStock(cleanedComboItems, products);
           docPayload.estoqueAtual = virtStock;
           docPayload.estoque = virtStock;
        } else {
           docPayload.estoqueAtual = updatedStock;
           docPayload.estoqueGarrafas = updatedGarrafas;
           docPayload.fatorFracionamento = info.fator;
           docPayload.tipoFracionamento = info.tipo;
           docPayload.estoqueMinimo = updatedMinStock;
        }

        await updateDoc(ref, docPayload);
        
        // Update local state
        setProducts(products.map(p => {
           if (p.id === showEditProductModal.id) {
              const updatedP: any = {
                 ...p,
                 name: editProductName.trim(),
                 price: updatedPrice,
                 image: updatedImage,
                 imagem: updatedImage,
                 embalagem: embTrimmed,
                 especificacao: embTrimmed,
                 ativo: editProductAtivo,
                 status: editProductAtivo ? "ativo" : "inativo",
                 oculto: !editProductAtivo,
                 hideFromPDV: !editProductAtivo,
                 hideFromSite: !editProductAtivo,
                 showOnSite: editProductAtivo,
                 estoqueRevisadoEm: new Date().toISOString()
              };
              if (isCombo) {
                 updatedP.isCombo = true;
                 updatedP.comboItems = docPayload.comboItems;
                 updatedP.estoqueAtual = docPayload.estoqueAtual;
                 updatedP.estoque = docPayload.estoque;
              } else {
                 updatedP.estoqueAtual = updatedStock;
                 updatedP.estoqueGarrafas = updatedGarrafas;
                 updatedP.fatorFracionamento = info.fator;
                 updatedP.tipoFracionamento = info.tipo;
                 updatedP.estoqueMinimo = updatedMinStock;
              }
              return updatedP;
           }
           return p;
        }));

        // SINCRONIZAÇÃO IMEDIATA: SE O VALOR DO PRODUTO FOI ALTERADO, ATUALIZAR EM TODAS AS COMANDAS ABERTAS
        try {
           const normProdName = editProductName.trim().toLowerCase();
           const prodId = showEditProductModal.id;
           
           // Buscar todas as comandas abertas ou reservadas
           const qComandas = query(
             collection(db, "comandas"),
             where("status", "in", ["aberta", "reservado"])
           );
           const snapComandas = await getDocs(qComandas);
           
           for (const cDoc of snapComandas.docs) {
             const cData = cDoc.data();
             const cItens = cData.itens || [];
             let comandaAlterada = false;
             
             const novosItens = cItens.map((item: any) => {
               const itemMatch = item.produtoId === prodId || 
                                 (item.nome && item.nome.trim().toLowerCase() === normProdName);
               if (itemMatch) {
                 comandaAlterada = true;
                 return {
                   ...item,
                   preco: updatedPrice,
                   nome: editProductName.trim(),
                   embalagem: embTrimmed || item.embalagem
                 };
               }
               // Se o item na comanda for um combo e este produto fizer parte do combo
               if (item.isCombo && Array.isArray(item.comboItems)) {
                 let subAlterado = false;
                 const novosSubItens = item.comboItems.map((ci: any) => {
                   const ciMatch = ci.produtoId === prodId || 
                                   (ci.nome && ci.nome.trim().toLowerCase() === normProdName);
                   if (ciMatch) {
                     subAlterado = true;
                     return {
                       ...ci,
                       preco: updatedPrice,
                       nome: editProductName.trim(),
                       embalagem: embTrimmed || ci.embalagem
                     };
                   }
                   return ci;
                 });
                 if (subAlterado) {
                   comandaAlterada = true;
                   return {
                     ...item,
                     comboItems: novosSubItens
                   };
                 }
               }
               return item;
             });
             
             if (comandaAlterada) {
               await updateDoc(cDoc.ref, { 
                 itens: novosItens,
                 updatedAt: new Date().toISOString()
               });
             }
           }

           // Se a comanda atualmente ativa no balcão contiver o produto, atualizar state local imediatamente
           if (comanda && Array.isArray(comanda.itens)) {
             let activeAlterada = false;
             const novosItensActive = comanda.itens.map((item: any) => {
               const itemMatch = item.produtoId === prodId || 
                                 (item.nome && item.nome.trim().toLowerCase() === normProdName);
               if (itemMatch) {
                 activeAlterada = true;
                 return {
                   ...item,
                   preco: updatedPrice,
                   nome: editProductName.trim(),
                   embalagem: embTrimmed || item.embalagem
                 };
               }
               return item;
             });
             if (activeAlterada) {
               setComanda((prev: any) => prev ? { ...prev, itens: novosItensActive } : prev);
             }
           }
        } catch (syncErr) {
           console.error("Erro ao sincronizar preço nas comandas abertas:", syncErr);
        }
        
        setShowEditProductModal(null);
     } catch (err) {
        console.error("Erro ao atualizar produto:", err);
        alert("Erro ao atualizar o produto.");
     } finally {
        setLoading(false);
     }
  };

  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newProductCategory, setNewProductCategory] = useState("");
  const [newProductName, setNewProductName] = useState("");
  const [newProductEmbalagem, setNewProductEmbalagem] = useState("");
  const [newProductImage, setNewProductImage] = useState("");
  const [isProcessingImgBg, setIsProcessingImgBg] = useState(false);
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductStock, setNewProductStock] = useState("0");
  const [newProductGarrafas, setNewProductGarrafas] = useState("1");
  const [newProductMinStock, setNewProductMinStock] = useState("10");
  const [newProductMaxStock, setNewProductMaxStock] = useState("30");
  const [newComboItems, setNewComboItems] = useState<any[]>([]);
  const [newComboSearch, setNewComboSearch] = useState("");
  const [savingNewProduct, setSavingNewProduct] = useState(false);

  const openAddProductModal = (category: string) => {
    setNewProductCategory(category);
    setNewProductName("");

    // Sugestão de embalagem inteligente por categoria
    let defaultEmb = "Lata 350ml";
    let defaultStock = "10";
    let defaultGarrafas = "1";
    const catLower = (category || "").toLowerCase();
    if (catLower.includes("combo")) {
      defaultEmb = "Combo";
      defaultStock = "0";
      defaultGarrafas = "";
    } else if (catLower.includes("dose")) {
      defaultEmb = "Dose 50ml";
      defaultStock = "8"; // 1 garrafa = 8 doses
      defaultGarrafas = "1";
    } else if (catLower.includes("coquet") || catLower.includes("drink")) {
      defaultEmb = "Copo 300ml";
      defaultStock = "4"; // 1 garrafa = 4 copos
      defaultGarrafas = "1";
    } else if (catLower.includes("servi") || catLower.includes("toy") || catLower.includes("loja")) {
      defaultEmb = "Unidade";
      defaultStock = "10";
      defaultGarrafas = "";
    }

    setNewProductEmbalagem(defaultEmb);
    setNewProductImage("");
    setNewProductPrice("");
    setNewProductStock(defaultStock);
    setNewProductGarrafas(defaultGarrafas);
    setNewProductMinStock("10"); // Padrao solicitado: minimo 10
    setNewProductMaxStock("30"); // Padrao solicitado: maximo 30
    setNewComboItems([]);
    setNewComboSearch("");
    setShowAddProductModal(true);
  };

  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim()) {
      alert("Por favor, informe o nome do produto.");
      return;
    }
    const priceNum = Number(newProductPrice.replace(',', '.')) || 0;
    if (priceNum <= 0) {
      alert("Por favor, informe um valor de venda válido.");
      return;
    }

    try {
      setSavingNewProduct(true);
      
      const nums = products.map(p => parseInt(p.codigo || '0', 10)).filter(n => !isNaN(n) && n > 0);
      const nextCode = nums.length > 0 ? String(Math.max(...nums) + 1) : "1001";
      const prodId = `prod_pdv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      // Heranca automatica de tributacao da categoria
      const matchedKey = Object.keys(tributacaoConfig || {}).find(
        k => k.toLowerCase() === newProductCategory.toLowerCase()
      );
      const catTrib = matchedKey ? tributacaoConfig[matchedKey] : null;

      const trimmedName = newProductName.trim();
      const trimmedEmb = newProductEmbalagem.trim();
      const trimmedImg = newProductImage.trim();
      const isCombo = trimmedEmb.toLowerCase().includes("combo") || newProductCategory.toLowerCase() === "combos";
      const stockNum = Math.max(0, Number(newProductStock) || 0);
      const minStockNum = Number(newProductMinStock) >= 0 ? Number(newProductMinStock) : 10;
      const maxStockNum = Number(newProductMaxStock) > 0 ? Number(newProductMaxStock) : 30;

      const addInfo = getFracionamentoInfo(trimmedEmb);
      const garrafasNum = addInfo.isFracionado
        ? (Number(newProductGarrafas) || (stockNum > 0 ? Number((stockNum / addInfo.fator).toFixed(2)) : 0))
        : stockNum;

      const newDocData: any = {
        id: prodId,
        codigo: nextCode,
        nome: trimmedName,
        name: trimmedName,
        embalagem: trimmedEmb,
        especificacao: trimmedEmb,
        imagem: trimmedImg,
        image: trimmedImg,
        imagemPDV: trimmedImg,
        venda: priceNum,
        price: priceNum,
        preco: priceNum,
        categoria: newProductCategory,
        category: newProductCategory,
        tributacao: newProductCategory,
        ncm: catTrib?.ncm || "",
        cfop: catTrib?.cfop || "5405",
        aliquota: catTrib?.aliquota !== undefined ? Number(catTrib.aliquota) : 4,
        cstIcms: catTrib?.cstIcms || "060",
        csosn: catTrib?.csosn || "0500",
        cest: catTrib?.cest || "",
        cstPis: catTrib?.cstPis || "04",
        cstCofins: catTrib?.cstCofins || "04",
        cstIpi: catTrib?.cstIpi || "99",
        tipo: catTrib?.tipo || "produto",
        grupo: "/cardápio, PDV",
        ativo: true,
        status: "ativo",
        showOnSite: true,
        hideFromSite: false,
        hideFromPDV: false,
        exibirNoCardapio: true,
        criadoEm: new Date().toISOString(),
        atualizadoEm: new Date().toISOString()
      };

      if (isCombo) {
        const cleanedComboItems = newComboItems.map((ci: any) => ({
          produtoId: ci.produtoId,
          nome: ci.nome,
          embalagem: ci.embalagem || "",
          preco: Number(ci.preco || 0),
          quantidade: Number(ci.quantidade || 1),
          image: ci.image || ""
        }));
        newDocData.isCombo = true;
        newDocData.comboItems = cleanedComboItems;
        const virtStock = calculateComboStock(cleanedComboItems, products);
        newDocData.estoque = virtStock;
        newDocData.estoqueAtual = virtStock;
        newDocData.estoqueMinimo = 1;
        newDocData.estoqueMaximo = 30;
      } else {
        newDocData.estoque = stockNum;
        newDocData.estoqueAtual = stockNum;
        newDocData.estoqueGarrafas = garrafasNum;
        newDocData.fatorFracionamento = addInfo.fator;
        newDocData.tipoFracionamento = addInfo.tipo;
        newDocData.estoqueMinimo = minStockNum;
        newDocData.estoqueMaximo = maxStockNum;
      }

      await setDoc(doc(db, "pdv_produtos", prodId), newDocData);

      const newProductFormatted: any = {
        id: prodId,
        codigo: nextCode,
        name: trimmedName,
        nome: trimmedName,
        price: priceNum,
        category: newProductCategory,
        categoria: newProductCategory,
        origin: "pdv_produtos",
        description: "",
        embalagem: trimmedEmb,
        especificacao: trimmedEmb,
        image: trimmedImg,
        imagem: trimmedImg,
        estoqueAtual: isCombo ? newDocData.estoqueAtual : stockNum,
        estoqueMinimo: isCombo ? 1 : minStockNum,
        estoqueMaximo: isCombo ? 30 : maxStockNum
      };

      if (isCombo) {
        newProductFormatted.isCombo = true;
        newProductFormatted.comboItems = newDocData.comboItems;
      } else {
        newProductFormatted.estoqueGarrafas = garrafasNum;
        newProductFormatted.fatorFracionamento = addInfo.fator;
        newProductFormatted.tipoFracionamento = addInfo.tipo;
      }

      const updatedList = [...products, newProductFormatted].sort((a, b) => compareProductsCustom(a, b));
      setProducts(updatedList);
      setShowAddProductModal(false);
    } catch (err) {
      console.error("Erro ao cadastrar novo produto no PDV:", err);
      alert("Erro ao cadastrar o produto. Tente novamente.");
    } finally {
      setSavingNewProduct(false);
    }
  };

  // Busca em tempo real para Trocar Cliente da Comanda Aberta por cadastro existente (CRM)
  useEffect(() => {
    if (!showSwitchClientModal) return;
    const term = switchSearchTerm.trim().toLowerCase();
    if (term.length < 2) {
      setSwitchSearchResults([]);
      setSwitchIsSearching(false);
      return;
    }

    setSwitchIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const [snapCrm, snapLeads] = await Promise.all([
          getDocs(collection(db, 'crm_contatos')),
          getDocs(collection(db, 'leads'))
        ]);

        const termDigits = term.replace(/\D/g, '');
        const results: any[] = [];
        const seen = new Set<string>();

        // 1. Processar crm_contatos
        snapCrm.forEach((d) => {
          const data = d.data();
          const fullName = `${data.nome || ''} ${data.sobrenome || ''}`.trim() || data.name || '';
          const phone = data.whatsapp || data.telefone || '';
          const email = data.email || '';
          const docNum = data.documento || data.cpf || '';
          const phoneDigits = phone.replace(/\D/g, '');
          const docDigits = docNum.replace(/\D/g, '');

          const matches =
            fullName.toLowerCase().includes(term) ||
            (email && email.toLowerCase().includes(term)) ||
            (termDigits && phoneDigits.includes(termDigits)) ||
            (termDigits && docDigits.includes(termDigits));

          if (matches) {
            const key = (phoneDigits || email || fullName).toLowerCase();
            if (!seen.has(key)) {
              seen.add(key);
              results.push({
                id: d.id,
                name: fullName || 'Sem Nome',
                nome: data.nome || '',
                sobrenome: data.sobrenome || '',
                whatsapp: phone,
                email: email,
                cpf: docNum,
                documento: docNum,
                tags: data.tags || [],
                isVip: isVipVitalicio({ nome: fullName, email, whatsapp: phone, cpf: docNum }) || (data.tags && data.tags.includes('VIP')),
                source: 'crm_contatos'
              });
            }
          }
        });

        // 2. Processar leads
        snapLeads.forEach((d) => {
          const data = d.data();
          const fullName = data.name || data.nome || '';
          const phone = data.whatsapp || data.phone || '';
          const email = data.email || '';
          const docNum = data.cpf || data.documento || '';
          const phoneDigits = phone.replace(/\D/g, '');
          const docDigits = docNum.replace(/\D/g, '');

          const matches =
            fullName.toLowerCase().includes(term) ||
            (email && email.toLowerCase().includes(term)) ||
            (termDigits && phoneDigits.includes(termDigits)) ||
            (termDigits && docDigits.includes(termDigits));

          if (matches) {
            const key = (phoneDigits || email || fullName).toLowerCase();
            if (!seen.has(key)) {
              seen.add(key);
              results.push({
                id: d.id,
                name: fullName || 'Lead Sem Nome',
                nome: data.nome || data.name || '',
                sobrenome: data.sobrenome || '',
                whatsapp: phone,
                email: email,
                cpf: docNum,
                documento: docNum,
                tags: data.tags || [],
                isVip: isVipVitalicio({ nome: fullName, email, whatsapp: phone, cpf: docNum }),
                source: 'leads'
              });
            }
          }
        });

        // Ordenação inteligente
        results.sort((a, b) => {
          const aStarts = a.name.toLowerCase().startsWith(term);
          const bStarts = b.name.toLowerCase().startsWith(term);
          if (aStarts && !bStarts) return -1;
          if (!aStarts && bStarts) return 1;
          return a.name.localeCompare(b.name);
        });

        setSwitchSearchResults(results.slice(0, 30));
      } catch (err) {
        console.error("Erro na busca de contatos para troca:", err);
      } finally {
        setSwitchIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [switchSearchTerm, showSwitchClientModal]);

  const executeSwitchClient = async (targetClient: any) => {
    if (!comanda) return;

    const targetName = (targetClient.name || `${targetClient.nome || ''} ${targetClient.sobrenome || ''}`).trim();
    const targetWhatsapp = targetClient.whatsapp || targetClient.phone || '';
    const targetEmail = targetClient.email || '';
    const targetCpf = targetClient.cpf || targetClient.documento || '';

    // Checagem de segurança (proprietário ou blacklist)
    if (isStaffOrBlockedAdminContact(targetName, targetEmail, targetWhatsapp, targetCpf)) {
      alert(`⚠️ Ação não permitida para "${targetName}": Este cadastro está bloqueado ou é reservado para a administração.`);
      return;
    }

    try {
      setLoading(true);
      setSwitchingClient(true);

      const cleanPhone = targetWhatsapp.replace(/\D/g, '');
      const cleanEmail = targetEmail.toLowerCase().trim();

      // Verificar se o cliente selecionado JÁ possui outra comanda aberta
      const openSnap = await getDocs(query(collection(db, 'comandas'), where('status', '==', 'aberta')));
      for (const docSnap of openSnap.docs) {
        if (docSnap.id === comanda.id) continue;
        const other = docSnap.data();
        const otherPhone = (other.clienteWhatsapp || '').replace(/\D/g, '');
        const otherEmail = (other.clienteEmail || '').toLowerCase().trim();
        const otherId = other.clienteId;

        if (targetClient.id && otherId && otherId === targetClient.id) {
          alert(`⚠️ Não é possível vincular: O cliente "${targetName}" já possui a comanda aberta no armário #${other.armarioNumero}.`);
          setLoading(false);
          setSwitchingClient(false);
          return;
        }

        if (cleanPhone && otherPhone && arePhonesEquivalent(cleanPhone, otherPhone)) {
          alert(`⚠️ Não é possível vincular: Já existe outra comanda aberta no armário #${other.armarioNumero} para "${other.clienteNome}" com este mesmo WhatsApp (${targetWhatsapp}).`);
          setLoading(false);
          setSwitchingClient(false);
          return;
        }

        if (cleanEmail && otherEmail && areEmailsEquivalent(cleanEmail, otherEmail)) {
          alert(`⚠️ Não é possível vincular: Já existe outra comanda aberta no armário #${other.armarioNumero} para "${other.clienteNome}" com este mesmo E-mail (${targetEmail}).`);
          setLoading(false);
          setSwitchingClient(false);
          return;
        }
      }

      const isVip = isVipVitalicio({ nome: targetName, email: targetEmail, whatsapp: targetWhatsapp, cpf: targetCpf });

      const batch = writeBatch(db);
      const comandaRef = doc(db, "comandas", comanda.id);

      const updateData: any = {
        clienteId: targetClient.id || null,
        clienteNome: targetName,
        clienteWhatsapp: targetWhatsapp,
        clienteEmail: targetEmail,
        clienteCpf: targetCpf
      };
      if (isVip) {
        updateData.isVipVitalicio = true;
      }

      batch.update(comandaRef, updateData);

      // Atualizar armário vinculado
      if (comanda.armarioNumero) {
        const armQuery = query(collection(db, 'pdv_armarios'), where('numero', '==', comanda.armarioNumero));
        const armSnap = await getDocs(armQuery);
        if (!armSnap.empty) {
          const armUpdateData: any = {
            clienteId: targetClient.id || null,
            clienteNome: targetName,
            clienteWhatsapp: targetWhatsapp,
            clienteEmail: targetEmail,
            clienteCpf: targetCpf
          };
          if (isVip) {
            armUpdateData.isVipVitalicio = true;
          }
          batch.update(doc(db, 'pdv_armarios', armSnap.docs[0].id), armUpdateData);
        }
      }

      await batch.commit();

      // Auditoria
      await registrarAuditoria('transfer_comanda', {
        acao: 'troca_cliente_comanda',
        comandaId: comanda.id,
        armarioNumero: comanda.armarioNumero,
        clienteAnteriorNome: comanda.clienteNome,
        clienteAnteriorId: comanda.clienteId || null,
        novoClienteNome: targetName,
        novoClienteId: targetClient.id || null,
        novoClienteWhatsapp: targetWhatsapp,
        novoClienteEmail: targetEmail
      }).catch(() => {});

      // Atualizar estado local
      setComanda((prev: any) => ({
        ...prev,
        clienteId: targetClient.id || null,
        clienteNome: targetName,
        clienteWhatsapp: targetWhatsapp,
        clienteEmail: targetEmail,
        clienteCpf: targetCpf,
        ...(isVip ? { isVipVitalicio: true } : {})
      }));

      setComandasAbertas((prev: any[]) => prev.map(c => c.id === comanda.id ? {
        ...c,
        clienteId: targetClient.id || null,
        clienteNome: targetName,
        clienteWhatsapp: targetWhatsapp,
        clienteEmail: targetEmail,
        clienteCpf: targetCpf
      } : c));

      setShowEditClientModal(false);
      setShowSwitchClientModal(false);
      alert(`✅ Comanda #${comanda.armarioNumero} vinculada com sucesso ao cliente "${targetName}"!`);
    } catch (err: any) {
      console.error("Erro ao trocar cliente da comanda:", err);
      alert("Erro ao trocar cliente da comanda: " + (err.message || 'Tente novamente.'));
    } finally {
      setLoading(false);
      setSwitchingClient(false);
    }
  };

  const handleEditClientSubmit = async (e: any) => {
      e.preventDefault();
      
      const errors: any = {};
      const nameValidation = validateName(editClientNome);
      if (!nameValidation.isValid) errors.nome = nameValidation.message;
      
      let surnameValidation = { isValid: true, message: '', formatted: editClientSobrenome };
      if (!editClientSobrenome || !editClientSobrenome.trim()) {
        errors.sobrenome = "Sobrenome é obrigatório";
      } else {
        surnameValidation = validateSobrenome(editClientSobrenome, editClientNome);
        if (!surnameValidation.isValid) errors.sobrenome = surnameValidation.message;
      }

      const hasPhone = !!editClientWhatsapp.trim();
      const hasEmail = !!editClientEmail.trim();
      const hasCpf = !!editClientCpf.trim();

      if (!hasPhone && !hasEmail && !hasCpf) {
        errors.whatsapp = "Preencha WhatsApp, E-mail ou CPF";
        errors.email = "Preencha WhatsApp, E-mail ou CPF";
        errors.cpf = "Preencha WhatsApp, E-mail ou CPF";
        alert("⚠️ É expressamente necessário cadastrar o cliente com pelo menos um dado válido: WhatsApp, E-mail ou CPF. Não é permitido salvar apenas o nome!");
        setEditClientErrors(errors);
        return;
      }

      let phoneValidation = { isValid: true, message: '', formatted: '' };
      if (hasPhone) {
        phoneValidation = validatePhone(editClientWhatsapp);
        if (!phoneValidation.isValid) errors.whatsapp = phoneValidation.message;
      }

      let emailValidation = { isValid: true, message: '', formatted: '' };
      if (hasEmail) {
        emailValidation = validateEmail(editClientEmail);
        if (!emailValidation.isValid) errors.email = emailValidation.message;
      }

      let cpfValidation = { isValid: true, message: '', formatted: '' };
      if (hasCpf) {
        cpfValidation = validateCPF(editClientCpf);
        if (!cpfValidation.isValid) errors.cpf = cpfValidation.message;
      }

      if (Object.keys(errors).length > 0) {
        setEditClientErrors(errors);
        return;
      }

      try {
         setLoading(true);
         const cleanEmail = emailValidation.formatted ? emailValidation.formatted.toLowerCase().trim() : '';
         const cleanPhone = phoneValidation.formatted ? phoneValidation.formatted.replace(/\D/g, '') : '';
         const cleanCpf = cpfValidation.formatted ? cpfValidation.formatted.replace(/\D/g, '') : editClientCpf.replace(/\D/g, '');

         // 1. Verificar duplicidade em outras comandas abertas
         const openSnap = await getDocs(query(collection(db, 'comandas'), where('status', '==', 'aberta')));
         for (const docSnap of openSnap.docs) {
           if (docSnap.id === comanda.id) continue;
           const other = docSnap.data();
           const otherPhone = (other.clienteWhatsapp || '').replace(/\D/g, '');
           const otherEmail = (other.clienteEmail || '').toLowerCase().trim();
           const otherCpf = (other.clienteCpf || '').replace(/\D/g, '');

           if (cleanPhone && otherPhone && arePhonesEquivalent(cleanPhone, otherPhone)) {
             alert(`⚠️ Não é possível alterar: Já existe outra ficha/comanda aberta (Ativa) no armário ${other.armarioNumero} para "${other.clienteNome}" com este mesmo WhatsApp (${editClientWhatsapp}).`);
             setLoading(false);
             return;
           }

           if (cleanEmail && otherEmail && areEmailsEquivalent(cleanEmail, otherEmail)) {
             alert(`⚠️ Não é possível alterar: Já existe outra ficha/comanda aberta (Ativa) no armário ${other.armarioNumero} para "${other.clienteNome}" com este mesmo E-mail (${editClientEmail}).`);
             setLoading(false);
             return;
           }

           if (cleanCpf && otherCpf && areCpfsEquivalent(cleanCpf, otherCpf)) {
             alert(`⚠️ Não é possível alterar: Já existe outra ficha/comanda aberta (Ativa) no armário ${other.armarioNumero} para "${other.clienteNome}" com este mesmo CPF (${editClientCpf}).`);
             setLoading(false);
             return;
           }
         }

         // 2. Verificar duplicidade de contato no CRM/Leads
         const dupResult = await checkStrictContactDuplicate(
           { email: cleanEmail, whatsapp: cleanPhone, documento: cleanCpf },
           comanda.clienteId
         );
         if (dupResult.hasDuplicate) {
           const existing = dupResult.existingContact;
           if (existing) {
             const existingFullName = `${existing.nome || ''} ${existing.sobrenome || ''}`.trim() || existing.name || 'Cliente Cadastrado';
             const shouldSwitch = window.confirm(
               `⚠️ ${dupResult.reason || 'Este dado já pertence a outro cliente cadastrado no sistema.'}\n\n` +
               `👤 Cadastro encontrado no banco: ${existingFullName}\n` +
               `📞 WhatsApp: ${existing.whatsapp || '-'}\n` +
               `✉️ E-mail: ${existing.email || '-'}\n` +
               `📄 CPF: ${existing.documento || existing.cpf || '-'}\n\n` +
               `Deseja VINCULAR a Comanda #${comanda.armarioNumero} diretamente ao cadastro existente de "${existingFullName}"?`
             );
             if (shouldSwitch) {
               await executeSwitchClient({
                 id: existing.id,
                 name: existingFullName,
                 whatsapp: existing.whatsapp || '',
                 email: existing.email || '',
                 cpf: existing.documento || existing.cpf || '',
                 documento: existing.documento || existing.cpf || '',
                 tags: existing.tags || []
               });
               return;
             }
           } else {
             alert(`⚠️ Não é possível alterar: ${dupResult.reason || 'Este dado já pertence a outro cliente cadastrado no sistema.'}`);
           }
           setLoading(false);
           return;
         }

         // 3. Checar duplicidade de Nome + Sobrenome (Homônimo no banco de dados)
         const checkFirst = nameValidation.formatted.trim().toLowerCase();
         const checkLast = surnameValidation.formatted.trim().toLowerCase();
         const checkFull = `${checkFirst} ${checkLast}`;

         let homonimoContact: any = null;
         try {
           const snapCrm = await getDocs(collection(db, 'crm_contatos'));
           for (const d of snapCrm.docs) {
             if (comanda.clienteId && d.id === comanda.clienteId) continue;
             const data = d.data();
             const cFirst = (data.nome || '').trim().toLowerCase();
             const cLast = (data.sobrenome || '').trim().toLowerCase();
             const cFull = `${cFirst} ${cLast}`.trim();
             if (checkFull === cFull || (checkFirst === cFirst && checkLast === cLast)) {
               homonimoContact = { id: d.id, name: `${data.nome || ''} ${data.sobrenome || ''}`.trim(), ...data };
               break;
             }
           }
         } catch (errH) {
           console.warn("Erro ao checar homônimo no CRM:", errH);
         }

         if (homonimoContact) {
           const hName = homonimoContact.name || `${homonimoContact.nome || ''} ${homonimoContact.sobrenome || ''}`.trim();
           const shouldSwitch = window.confirm(
             `⚠️ HOMÔNIMO DETECTADO:\n\n` +
             `Já existe um cliente cadastrado no banco com este Nome e Sobrenome: "${hName}".\n` +
             `📞 WhatsApp: ${homonimoContact.whatsapp || '-'}\n` +
             `✉️ E-mail: ${homonimoContact.email || '-'}\n` +
             `📄 CPF: ${homonimoContact.documento || homonimoContact.cpf || '-'}\n\n` +
             `Deseja SUBSTITUIR / VINCULAR esta comanda ao cadastro já existente de "${hName}"?\n\n` +
             `• Clique em [OK] para VINCULAR ao cadastro existente.\n` +
             `• Clique em [Cancelar] se for uma outra pessoa (homônimo) e desejar continuar com este cadastro.`
           );
           if (shouldSwitch) {
             await executeSwitchClient({
               id: homonimoContact.id,
               name: hName,
               whatsapp: homonimoContact.whatsapp || '',
               email: homonimoContact.email || '',
               cpf: homonimoContact.documento || homonimoContact.cpf || '',
               documento: homonimoContact.documento || homonimoContact.cpf || '',
               tags: homonimoContact.tags || []
             });
             return;
           }
         }

         const fullName = `${nameValidation.formatted} ${surnameValidation.formatted}`.trim();
         const formattedCpfVal = cpfValidation.formatted || (editClientCpf.trim() ? formatCPF(editClientCpf.trim()) : '');
         
         const batch = writeBatch(db);
         const comandaRef = doc(db, "comandas", comanda.id);
         
         batch.update(comandaRef, {
            clienteNome: fullName,
            clienteWhatsapp: phoneValidation.formatted || '',
            clienteEmail: emailValidation.formatted || '',
            clienteCpf: formattedCpfVal || ''
         });
         
         // Update armário se existir
         if (comanda.armarioNumero) {
            const qs = await getDocs(query(collection(db, 'pdv_armarios'), where('numero', '==', comanda.armarioNumero)));
            if (!qs.empty) {
               batch.update(doc(db, 'pdv_armarios', qs.docs[0].id), {
                  clienteNome: fullName,
                  clienteWhatsapp: phoneValidation.formatted || editClientWhatsapp.trim(),
                  clienteCpf: formattedCpfVal || ''
               });
            }
         }

         // Update no CRM / Leads se tiver clienteId
         if (comanda.clienteId) {
            try {
              const crmRef = doc(db, 'crm_contatos', comanda.clienteId);
              const crmSnap = await getDoc(crmRef);
              if (crmSnap.exists()) {
                batch.update(crmRef, {
                  nome: nameValidation.formatted,
                  sobrenome: surnameValidation.formatted,
                  whatsapp: phoneValidation.formatted || '',
                  email: emailValidation.formatted || '',
                  cpf: formattedCpfVal || '',
                  documento: formattedCpfVal || '',
                  updatedAt: new Date().toISOString()
                });
              } else {
                const leadRef = doc(db, 'leads', comanda.clienteId);
                const leadSnap = await getDoc(leadRef);
                if (leadSnap.exists()) {
                  batch.update(leadRef, {
                    name: fullName,
                    whatsapp: phoneValidation.formatted || '',
                    email: emailValidation.formatted || '',
                    cpf: formattedCpfVal || '',
                    documento: formattedCpfVal || '',
                    updatedAt: new Date().toISOString()
                  });
                }
              }
            } catch (eSync) {
              console.error("Erro ao sincronizar CRM no update:", eSync);
            }
         }
         
         await batch.commit();
         
         setComanda({
            ...comanda,
            clienteNome: fullName,
            clienteWhatsapp: phoneValidation.formatted || editClientWhatsapp.trim(),
            clienteEmail: emailValidation.formatted || editClientEmail.trim(),
            clienteCpf: formattedCpfVal || ''
         });
         setShowEditClientModal(false);
      } catch (err) {
         console.error("Erro ao atualizar cliente:", err);
         alert("Erro ao atualizar os dados do cliente.");
      } finally {
         setLoading(false);
      }
   };

  const getComandaClassificationTag = (cmd: any): { label: string; bgClass: string } => {
    if (!cmd) {
      return { 
        label: 'CLIENTE', 
        bgClass: isLight 
          ? 'bg-slate-700 text-white font-bold shadow-sm' 
          : 'bg-slate-700 text-white font-black border border-white/20' 
      };
    }

    const tipoIng = (cmd.ingresso?.tipo || cmd.tipoIngresso || '').toLowerCase();
    const subTipoIng = (cmd.ingresso?.subTipo || cmd.subTipoIngresso || '').toLowerCase();

    // 0. VIP VITALÍCIO
    const isVitalicio = !!(
      cmd.isVipVitalicio ||
      subTipoIng.includes('vitalicio') ||
      isVipVitalicio(cmd)
    );
    if (isVitalicio) {
      return { 
        label: 'PARCEIRO', 
        bgClass: isLight 
          ? 'bg-amber-600 text-white font-bold shadow-sm' 
          : 'bg-amber-400 text-black font-black' 
      };
    }

    // 1. VIP / Cortesia / Niver
    const isAniv = !!(cmd.isAniversariante || subTipoIng.includes('aniver') || tipoIng.includes('aniver'));
    if (isAniv) {
      return { 
        label: 'NIVER', 
        bgClass: isLight 
          ? 'bg-pink-800 text-white font-bold shadow-sm' 
          : 'bg-pink-600 text-white font-black' 
      };
    }
    const isVip = !!(cmd.isVipCortesia || tipoIng.includes('vip') || tipoIng.includes('cortesia') || subTipoIng.includes('vip') || subTipoIng.includes('cortesia'));
    if (isVip) {
      const isCortesia = tipoIng.includes('cortesia') || subTipoIng.includes('cortesia');
      return { 
        label: isCortesia ? 'CORTESIA' : 'VIP', 
        bgClass: isLight 
          ? 'bg-amber-700 text-white font-bold shadow-sm' 
          : 'bg-amber-500 text-black font-black' 
      };
    }

    // 2. Promo
    const isPromo = !!(cmd.isPromo || tipoIng.includes('promo') || subTipoIng.includes('promo') || subTipoIng.includes('desafio') || subTipoIng.includes('fist') || subTipoIng.includes('leather') || subTipoIng.includes('1ª') || subTipoIng.includes('1a'));
    if (isPromo) {
      return { 
        label: 'PROMO', 
        bgClass: isLight 
          ? 'bg-emerald-700 text-white font-bold shadow-sm' 
          : 'bg-emerald-600 text-white font-black' 
      };
    }

    // 3. Antecipado
    const isAntecipado = !!(cmd.isAntecipado || cmd.codigoSite || cmd.voucher || tipoIng.includes('site') || tipoIng.includes('antecip'));
    const isNovo = !!cmd.isNovoCliente;
    const temEstrela = !!(cmd.temEstrelaVisitas || (typeof cmd.visitas90Dias === 'number' && cmd.visitas90Dias >= 15));

    if (isAntecipado) {
      if (isNovo) {
        return { 
          label: 'NOVO', 
          bgClass: isLight 
            ? 'bg-purple-800 text-white font-bold shadow-sm' 
            : 'bg-purple-600 text-white font-black' 
        };
      }
      return { 
        label: temEstrela ? '⭐ CLIENTE' : 'CLIENTE', 
        bgClass: isLight 
          ? 'bg-purple-800 text-white font-bold shadow-sm' 
          : 'bg-purple-600 text-white font-black' 
      };
    }

    // 4. Balcao Normal
    if (isNovo) {
      return { 
        label: 'NOVO', 
        bgClass: isLight 
          ? 'bg-sky-800 text-white font-bold shadow-sm' 
          : 'bg-blue-600 text-white font-black' 
      };
    }
    return {
      label: temEstrela ? '⭐ CLIENTE' : 'CLIENTE',
      bgClass: temEstrela 
        ? (isLight 
            ? 'bg-amber-700 text-white font-bold shadow-sm' 
            : 'bg-amber-400 text-black font-black border border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.4)]')
        : (isLight 
            ? 'bg-slate-700 text-white font-bold shadow-sm' 
            : 'bg-slate-700 text-white font-black border border-white/20')
    };
  };

  const openEditClientModal = () => {
     const parts = (comanda?.clienteNome || '').trim().split(' ');
     setEditClientNome(formatName(parts[0] || ''));
     setEditClientSobrenome(formatName(parts.slice(1).join(' ') || ''));
     setEditClientWhatsapp(formatPhone(comanda?.clienteWhatsapp || ''));
     setEditClientEmail(comanda?.clienteEmail || '');
     setEditClientCpf(formatCPF(comanda?.clienteCpf || ''));
     setEditClientErrors({});
     setShowEditClientModal(true);
  };

  useEffect(() => {
    if (comanda) {
      const fetchPointsAndVoucher = async () => {
        setPointsLoading(true);
        try {
          const { calculateAndSyncPoints, findContactDuplicate } = await import("../../../utils/crm");
          const pts = await calculateAndSyncPoints(
            comanda.clienteEmail || "",
            comanda.clienteWhatsapp || "",
            comanda.clienteNome || ""
          );
          setClientPoints(pts);

          const crmDoc = await findContactDuplicate({
            email: comanda.clienteEmail || "",
            whatsapp: comanda.clienteWhatsapp || "",
            nome: comanda.clienteNome || ""
          });

          if (crmDoc && crmDoc.voucherStatus === 'Ativo') {
             setClientVoucher(crmDoc);
          } else {
             setClientVoucher(null);
          }

          // AUTO-ENFORCEMENT: se for VIP Vitalício e a entrada não estiver zerada
          if (comanda && isVipVitalicio(comanda) && (Number(comanda.ingresso?.valor || 0) > 0 || comanda.ingresso?.tipo !== 'vip')) {
            try {
              const { doc: docFb, updateDoc: upDFb } = await import("firebase/firestore");
              const { db: firestoreDb } = await import("../../../lib/pdvDb");
              await upDFb(docFb(firestoreDb, 'comandas', comanda.id), {
                'ingresso.valor': 0,
                'ingresso.tipo': 'vip',
                'ingresso.subTipo': 'VIP VITALÍCIO',
                isVipVitalicio: true,
                isVipCortesia: true
              });
              setComanda((prev: any) => prev ? ({
                ...prev,
                ingresso: {
                  ...(prev.ingresso || {}),
                  valor: 0,
                  tipo: 'vip',
                  subTipo: 'VIP VITALÍCIO'
                },
                isVipVitalicio: true,
                isVipCortesia: true
              }) : prev);
            } catch (errVit) {
              console.error("Erro ao auto-zerar entrada de VIP Vitalício:", errVit);
            }
          }

          // REGRA DE NÃO-CUMULATIVIDADE E EXPURGO DE VOUCHER INDEVIDO:
          // 1. Ingressos promocionais (First Time, etc.) anulam qualquer voucher de consumação!
          // 2. Clientes já cadastrados (!comanda.isNovoCliente e não é primeiro cadastro do site) NUNCA têm direito a voucher de consumação!
          const isPromoIngresso = isIngressoPromoComanda(comanda);
          // O voucher de consumação de R$ 30 SÓ existe para:
          // 1. Primeiro cadastro feito na hora no balcão (comanda.isNovoCliente === true)
          // 2. Primeiro cadastro feito no site (comanda.primeiroCadastro === true)
          // Fora isso, NÃO EXISTE voucher consumação para quem é cliente / já está cadastrado.
          const temDireitoVoucherConsuma = !isPromoIngresso && (
            comanda.isNovoCliente === true || 
            comanda.primeiroCadastro === true
          );

          if (!temDireitoVoucherConsuma && (Number(comanda?.creditoVoucher || 0) > 0 || Number(comanda?.voucherConsumacao || 0) > 0 || comanda?.codigoVoucherAplicado)) {
            try {
              const { updateDoc: upDFb, doc: docFb } = await import("firebase/firestore");
              const { db: firestoreDb } = await import("../../../lib/pdvDb");
              console.log("[PDVConsumo] Expurgando voucher indevido da comanda:", comanda.id, "Motivo:", isPromoIngresso ? "Ingresso Promo" : "Cliente já cadastrado");
              await upDFb(docFb(firestoreDb, 'comandas', comanda.id), {
                creditoVoucher: 0,
                voucherConsumacao: 0,
                codigoVoucherAplicado: null
              });
              if (comanda.armarioNumero || comanda.armarioId) {
                const targetArmStr = String(comanda.armarioNumero || comanda.armarioId).padStart(3, "0");
                await upDFb(docFb(firestoreDb, 'pdv_armarios', targetArmStr), {
                  creditoVoucher: 0,
                  voucherConsumacao: 0,
                  codigoConsumacao: null,
                  codigoVoucherAplicado: null
                }).catch(() => {});
              }
              setComanda((prev: any) => prev ? ({
                ...prev,
                creditoVoucher: 0,
                voucherConsumacao: 0,
                codigoVoucherAplicado: null
              }) : prev);
            } catch (errExpurgo) {
              console.error("Erro no expurgo do voucher indevido:", errExpurgo);
            }
          }

          // AUTO-RECUPERAÇÃO / OBRIGATORIEDADE DE PRIMEIRO CADASTRO:
          // Apenas em 2 hipóteses estritas:
          // 1. Primeiro cadastro feito na hora no balcão PDV (comanda.isNovoCliente === true)
          // 2. Primeiro cadastro feito no site com ingresso antecipado (cd.primeiroCadastro === true)
          const isPrimeiroCadastroBalcao = !!(
            comanda &&
            !isPromoIngresso &&
            comanda.isNovoCliente === true
          );

          if (comanda && !isPromoIngresso && Number(comanda.creditoVoucher || 0) <= 0 && (comanda.ingresso?.codigoSite || isPrimeiroCadastroBalcao)) {
            try {
              const { collection: colFb, query: qFb, where: whFb, getDocs: getDFb, updateDoc: upDFb, doc: docFb } = await import("firebase/firestore");
              const { db: firestoreDb } = await import("../../../lib/pdvDb");
              
              let aplicarVoucher = false;
              let valVoucher = 30;
              let codVoucher = `CONSUMA30-${comanda.armarioNumero || 'NOVO'}`;

              if (isPrimeiroCadastroBalcao) {
                aplicarVoucher = true;
                valVoucher = 30;
                codVoucher = `CONSUMA30-${comanda.armarioNumero || 'NOVO'}`;
              } else if (comanda.ingresso?.codigoSite) {
                const qCompra = qFb(colFb(firestoreDb, 'compras'), whFb('codigoIngresso', '==', comanda.ingresso.codigoSite.trim()));
                const sCompra = await getDFb(qCompra);
                if (!sCompra.empty) {
                  const cDoc = sCompra.docs[0];
                  const cd = cDoc.data();
                  // SÓ aplica se for comprovadamente primeiro cadastro no site e não utilizado!
                  if (cd.primeiroCadastro === true && !cd.voucherConsumacaoUsado && (cd.voucherConsumacao > 0 || cd.creditoVoucher > 0)) {
                    aplicarVoucher = true;
                    valVoucher = Number(cd.voucherConsumacao || cd.creditoVoucher || 30);
                    codVoucher = cd.codigoConsumacao || `CONSUMA30-${comanda.ingresso.codigoSite.trim()}`;
                    await upDFb(cDoc.ref, {
                      voucherConsumacaoUsado: true,
                      comandaId: comanda.id
                    });
                  }
                }
              }

              if (aplicarVoucher) {
                console.log(`[PDVConsumo] Auto-aplicando voucher de consumação R$ ${valVoucher} para primeiro cadastro legítimo na comanda ${comanda.id}`);
                await upDFb(docFb(firestoreDb, 'comandas', comanda.id), {
                  creditoVoucher: valVoucher,
                  voucherConsumacao: valVoucher,
                  codigoVoucherAplicado: codVoucher
                });
                if (comanda.armarioNumero || comanda.armarioId) {
                  const targetArmStr = String(comanda.armarioNumero || comanda.armarioId).padStart(3, "0");
                  await upDFb(docFb(firestoreDb, 'pdv_armarios', targetArmStr), {
                    creditoVoucher: valVoucher,
                    voucherConsumacao: valVoucher,
                    codigoConsumacao: codVoucher
                  }).catch(() => {});
                }
                setComanda((prev: any) => prev ? ({
                  ...prev,
                  creditoVoucher: valVoucher,
                  voucherConsumacao: valVoucher,
                  codigoVoucherAplicado: codVoucher
                }) : prev);
              }
            } catch (errAutoVoucher) {
              console.error("Erro na auto-aplicacao do voucher:", errAutoVoucher);
            }
          }
        } catch (e) {
          console.error("Erro ao buscar pontos ou voucher do cliente:", e);
        } finally {
          setPointsLoading(false);
        }
      };
      fetchPointsAndVoucher();
    } else {
      setClientPoints(0);
      setClientVoucher(null);
    }
  }, [comanda?.id, comanda?.clienteNome, comanda?.clienteWhatsapp, comanda?.clienteEmail]);

  const handleApplyVoucher = async () => {
     if (!comanda || !clientVoucher) return;
     if (isIngressoPromoComanda(comanda)) {
       alert("Ingresso Promocional: Não é permitido aplicar voucher de consumação cumulativamente com ingressos promocionais (ex: First Time).");
       return;
     }
     const newItem = {
        id: Math.random().toString(),
        produtoId: 'voucher_30',
        nome: `VOUCHER $30: ${clientVoucher.codigoVoucher || 'PROMO'}`,
        preco: -30,
        categoria: "voucher",
        qtd: 1,
     };
     const novas = [...(comanda.itens || []), newItem];
     const updated = { ...comanda, itens: novas };
     setComanda(updated);
     updateDoc(doc(db, "comandas", comanda.id), { itens: novas });
     
     const tags = Array.isArray(clientVoucher.tags) ? clientVoucher.tags : [];
     const updatePayload: any = { voucherStatus: 'Utilizado' };
     
     if (tags.includes('NEW')) {
       updatePayload.tags = tags.filter((t: string) => t !== 'NEW');
       if (!updatePayload.tags.includes('MEMBRO')) updatePayload.tags.push('MEMBRO');
     }

     updateDoc(doc(db, 'crm_contatos', clientVoucher.id), updatePayload);
     setClientVoucher(null);
  };

  const [products, setProducts] = useState<any[]>([]);

  const availableEmbalagens = useMemo(() => {
    const list = [...EMBALAGENS_PADRAO];
    products.forEach(p => {
      let emb = (p.embalagem || p.especificacao || "").trim();
      if (emb.toLowerCase().includes("porção") || emb.toLowerCase().includes("porcao")) {
        emb = "Unidade";
      }
      if (emb.toLowerCase() === "caixinha") {
        emb = "Caixinha 200ml";
      }
      if (emb && !list.includes(emb)) {
        list.push(emb);
      }
    });
    return list;
  }, [products]);
  const [categories, setCategories] = useState<string[]>(["Todos"]);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [productSearch, setProductSearch] = useState("");
  const [categoryColorsMap, setCategoryColorsMap] = useState<Record<string, string>>({});
  const [tributacaoConfig, setTributacaoConfig] = useState<Record<string, any>>({});

  // Sincronização em tempo real das comandas abertas
  useEffect(() => {
    const q1 = query(
      collection(db, "comandas"),
      where("status", "in", ["aberta", "reservado"]),
    );
    const unsub = onSnapshot(q1, (snap) => {
      const res = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setComandasAbertas(res);
      setLoading(false);
    }, (err) => {
      console.error("Erro no listener de comandas abertas:", err);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  // Sincronização em tempo real da comanda ativa
  useEffect(() => {
    if (!activeComandaId) {
      setComanda(null);
      setShowComandasList(true);
      return;
    }
    setShowComandasList(false);
    const unsub = onSnapshot(doc(db, "comandas", activeComandaId), (docSnap) => {
      if (docSnap.exists()) {
        setComanda({ id: docSnap.id, ...docSnap.data() });
      }
      setLoading(false);
    }, (err) => {
      console.error("Erro no listener da comanda ativa:", err);
      setLoading(false);
    });

    return () => unsub();
  }, [activeComandaId]);

  useEffect(() => {
    const fetchAllProducts = async () => {
      try {
        await ensurePdvBarMenuSeeded();
        const [sPdv, sPdvConfig] =
          await Promise.all([
            getDocs(collection(db, "pdv_produtos")),
            getDoc(doc(db, "system_settings", "pdv")),
          ]);

        let list: any[] = [];
        const predefinedColors: Record<string, string> = {
          "Cervejas": "#ca8a04",
          "Refrigerantes": "#16a34a",
          "Doses": "#b91c1c",
          "Drinks": "#db2777",
          "Sucos e Águas": "#3b82f6",
          "Águas": "#3b82f6",
          "Energéticos": "#2563eb",
          "Serviços": "#9333ea",
          "Coquetéis": "#d97706",
          "Combos": "#4f46e5",
          "Autorais": "#7c3aed",
          "Toys": "#e11d48",
          "Loja": "#d10a0a"
        };
        let categoryColors: Record<string, string> = {};
        Object.keys(predefinedColors).forEach(k => {
           categoryColors[k.toUpperCase()] = predefinedColors[k];
           categoryColors[k.toUpperCase() + "S"] = predefinedColors[k];
        });

        if (sPdvConfig.exists() && sPdvConfig.data().tributacao) {
           const trib = sPdvConfig.data().tributacao;
           Object.keys(trib).forEach(cat => {
              if (trib[cat].cor) {
                 categoryColors[cat.toUpperCase()] = trib[cat].cor;
              }
           });
           setTributacaoConfig(trib);
        }
        setCategoryColorsMap(categoryColors);

        const loadedNames = new Set<string>();
        if (!sPdv.empty) {
          sPdv.docs.forEach((d) => {
            const data = d.data();
            const isInactive = data.ativo === false || data.status === 'inativo' || data.oculto === true || data.hideFromPDV === true;
            const prodName = data.nome || data.name;
            if (prodName) loadedNames.add(String(prodName).trim().toLowerCase());
            list.push({
              id: d.id,
              name: prodName,
              price: Number(data.venda || data.preco || data.price) || 0,
              category: data.categoria || data.category || "Geral",
              origin: data.sourceCollection || "pdv_produtos",
              description: data.descricao || data.description || "",
              embalagem: (data.embalagem || data.especificacao || "").replace(/Porção|Porcao/gi, "Unidade").replace(/^Caixinha$/i, "Caixinha 200ml"),
              image: data.imagem || data.image || data.imagemPDV || data.imageUrl || resolveBarProductImage(prodName, data.categoria || data.category || ""),
              comboItems: data.comboItems || undefined,
              estoqueAtual: Number(data.estoqueAtual) || 0,
              estoqueMinimo: Number(data.estoqueMinimo) || 0,
              estoqueMaximo: Number(data.estoqueMaximo) || 0,
              ativo: !isInactive,
              status: isInactive ? 'inativo' : 'ativo',
            });
          });
        }

        const hasActiveBarItems = list.some(
          (item) =>
            item.ativo &&
            ["Cervejas", "Cerveja", "Refrigerantes", "Drinks", "Doses", "Coquetéis"].includes(item.category)
        );
        if (!hasActiveBarItems) {
          DEFAULT_BAR_CONSOLIDATED_CATALOG.forEach((item) => {
            if (!loadedNames.has(item.nome.trim().toLowerCase())) {
              list.push({
                id: item.id,
                name: item.nome,
                price: item.venda,
                category: item.categoria,
                origin: item.categoria === "Toys" ? "toys_items" : "pdv_produtos",
                description: item.descricao,
                embalagem: item.embalagem,
                image: item.imagem,
                estoqueAtual: item.estoqueAtual,
                estoqueMinimo: item.estoqueMinimo,
                estoqueMaximo: item.estoqueMaximo,
                ativo: true,
                status: "ativo",
              });
            }
          });
        }

        list.sort((a, b) => compareProductsCustom(a, b));
        setProducts(list);
        const originalCats = Array.from(new Set(list.map((x) => x.category))).filter(Boolean) as string[];

        // User requested order: Cerveja, Refrigerante, Drinks, Coquetéis, Sucos e Águas, Energéticos, Autorais, Combos, Serviços, Doses, Toys e Loja
        const orderedAllowedCats = [
           "Cerveja", "Cervejas", 
           "Refrigerante", "Refrigerantes", 
           "Drinks", "Drink",
           "Coquetéis", "Coquetel", "Coqueteis", 
           "Sucos e Águas", "Suco e Água", "Sucos e Aguas", "Suco e Agua", "Sucos", "Suco", "Águas", "Água", "Agua", "Aguas", 
           "Energéticos", "Energético", "Energeticos", "Energetico", 
           "Autorais", "Autoral", 
           "Combos", "Combo", 
           "Serviços", "Serviço", "Servicos", "Servico", 
           "Doses", "Dose", 
           "Toys", "Toy",
           "Loja"
         ];
        
        let activeTabs: string[] = [];
        orderedAllowedCats.forEach(cat => {
            const foundInDbCat = originalCats.find(c => c.toLowerCase() === cat.toLowerCase());
            if (foundInDbCat) {
               activeTabs.push(foundInDbCat);
            }
        });

        if (sPdvConfig.exists() && sPdvConfig.data().tributacao) {
          const trib = sPdvConfig.data().tributacao;
          activeTabs = activeTabs.filter(cat => {
            const matchedKey = Object.keys(trib).find(
              k => k.toLowerCase() === cat.toLowerCase()
            );
            if (matchedKey) {
              return trib[matchedKey].exibirNaComanda !== 'false';
            }
            return true;
          });
        }
        
        // Ensure no duplicates by exact name case ignoring
        const uniqueKeys = new Set();
        const deduplicatedTabs = [];
        for (const t of activeTabs) {
            const k = t.toLowerCase();
            if (!uniqueKeys.has(k)) {
                uniqueKeys.add(k);
                deduplicatedTabs.push(t);
            }
        }

        setCategories(["Todos", ...deduplicatedTabs]);
      } catch (err) {
        console.error(err);
      }
    };
    fetchAllProducts();
  }, []);

  const loadComanda = async (id: string) => {
    if (!comanda) setLoading(true);
    const docRef = await getDoc(doc(db, "comandas", id));
    if (docRef.exists()) {
      setComanda({ id: docRef.id, ...docRef.data() });
    }
    setLoading(false);
  };

  const loadComandasAbertas = async () => {
    if (comandasAbertas.length === 0) setLoading(true);
    const q1 = query(
      collection(db, "comandas"),
      where("status", "==", "aberta"),
    );
    const q2 = query(
      collection(db, "comandas"),
      where("status", "==", "reservado"),
    );
    // Since naive OR implies two queries:
    const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
    const res = [...snap1.docs, ...snap2.docs].map((d) => ({
      id: d.id,
      ...d.data(),
    }));
    setComandasAbertas(res);
    setLoading(false);
  };

  // Funções mocadas para adicionar item
  const handleAddItem = async (product: any) => {
    if (product.ativo === false || product.status === 'inativo') {
       alert("Este produto está inativo. Ative-o na edição do produto para poder lançá-lo na comanda.");
       return;
    }
    if (!caixaAberto) {
       alert("Você precisa abrir o caixa antes de adicionar um produto.");
       return;
    }
    if (!comanda) {
       alert("Selecione ou abra uma comanda primeiro.");
       return;
    }

    // 3. VALIDAÇÃO DAS COMANDAS: Evitar consumos negativos, validar o produto e a comanda
    if (product.price < 0) {
       alert("ERRO CRÍTICO: Preço do produto não pode ser negativo!");
       return;
    }
    if (!product.id || !product.name) {
       alert("ERRO CRÍTICO: Produto inválido ou inexistente!");
       return;
    }
    if (comanda.status !== 'aberta') {
       alert("ERRO CRÍTICO: Esta comanda não está ativa (Status: " + comanda.status + ")!");
       return;
    }

    const itemEmbalagem = product.embalagem || product.especificacao || "";
    const isComboProd = product.isCombo || product.category?.toLowerCase() === "combos" || product.origin?.toLowerCase() === "combos" || itemEmbalagem.toLowerCase().includes("combo") || (product.comboItems && Array.isArray(product.comboItems) && product.comboItems.length > 0);

    // CONTROLE DE ESTOQUE INTELIGENTE PARA COMBOS: DEDUZIR DOS ITENS INDIVIDUAIS
    if (isComboProd && product.comboItems && Array.isArray(product.comboItems) && product.comboItems.length > 0) {
      // 1. Validar se todos os itens componentes têm estoque suficiente
      for (const ci of product.comboItems) {
        const requiredQty = Number(ci.quantidade || ci.qtdTotal || 1);
        const subProd = products.find(p => p.id === ci.produtoId || (ci.nome && (p.name || p.nome)?.toLowerCase() === ci.nome.toLowerCase()));
        const subStock = subProd && subProd.estoqueAtual !== undefined ? Number(subProd.estoqueAtual) : 0;
        if (!subProd || subStock < requiredQty) {
          alert(`Estoque insuficiente de "${ci.nome || subProd?.name || 'Item do Combo'}"!\nEstoque atual: ${subStock} un (necessário: ${requiredQty} un para montar o combo).`);
          return;
        }
      }

      // 2. Montar item para a comanda
      let newItem: any = {
        id: Math.random().toString(),
        produtoId: product.id,
        nome: product.name,
        embalagem: itemEmbalagem || "Combo",
        preco: product.price,
        categoria: product.category?.toLowerCase() || "combos",
        qtd: 1,
        isCombo: true,
        comboItems: product.comboItems.map((ci: any) => ({
          produtoId: ci.produtoId,
          nome: ci.nome,
          embalagem: ci.embalagem || "",
          preco: Number(ci.preco || 0),
          qtdTotal: Number(ci.quantidade || ci.qtdTotal || 1),
          qtdEntregue: 0,
        })),
      };

      const novas = [...(comanda.itens || []), newItem];
      const updated = { ...comanda, itens: novas };
      setComanda(updated);
      updateDoc(doc(db, "comandas", comanda.id), { itens: novas });

      // 3. Deduzir a quantidade de cada produto individual no estoque
      const updatedProductsMap = new Map<string, any>();
      for (const ci of product.comboItems) {
        const requiredQty = Number(ci.quantidade || ci.qtdTotal || 1);
        const subProd = products.find(p => p.id === ci.produtoId || (ci.nome && (p.name || p.nome)?.toLowerCase() === ci.nome.toLowerCase()));
        if (subProd) {
          const currentEst = updatedProductsMap.has(subProd.id) ? updatedProductsMap.get(subProd.id).novoEstoque : (subProd.estoqueAtual || 0);
          const novoEstoque = Math.max(0, currentEst - requiredQty);
          const subInfo = getFracionamentoInfo(subProd.embalagem || subProd.especificacao || "");
          const novoGarrafas = subInfo.isFracionado ? Number((novoEstoque / subInfo.fator).toFixed(2)) : novoEstoque;

          updatedProductsMap.set(subProd.id, {
            novoEstoque,
            novoGarrafas,
            isFracionado: subInfo.isFracionado,
            origin: subProd.origin || "pdv_produtos"
          });
        }
      }

      // Atualizar localmente
      setProducts(prev => prev.map(p => {
        if (updatedProductsMap.has(p.id)) {
          const up = updatedProductsMap.get(p.id);
          return { ...p, estoqueAtual: up.novoEstoque, estoqueGarrafas: up.novoGarrafas };
        }
        return p;
      }));

      // Atualizar no Firestore os subitens
      updatedProductsMap.forEach((val, pId) => {
        const payload: any = { estoqueAtual: val.novoEstoque };
        if (val.isFracionado) payload.estoqueGarrafas = val.novoGarrafas;
        updateDoc(doc(db, val.origin, pId), payload).catch(() => {});
        if (pId.startsWith("loja_")) {
          updateDoc(doc(db, "loja", pId), payload).catch(() => {});
        }
      });

      // Deduzir tambem o contador semanal do combo (de 5 ate zerar)
      const curComboStock = product.estoqueAtual !== undefined ? Number(product.estoqueAtual) : 5;
      const novoEstoqueCombo = Math.max(0, curComboStock - 1);
      updateDoc(doc(db, "pdv_produtos", product.id), { estoqueAtual: novoEstoqueCombo, estoque: novoEstoqueCombo }).catch(() => {});
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, estoqueAtual: novoEstoqueCombo } : p));

      // LOG AUDITORIA: combo adicionado
      registrarAuditoria('adicionar_item', {
        armarioNumero: comanda.armarioNumero || 'N/A',
        clienteNome: comanda.clienteNome || 'S/N',
        comandaId: comanda.id,
        produto: product.name,
        qtd: 1,
        valor: product.price,
      }).catch(() => {});

      return;
    }

    // Validação de estoque para produtos simples com controle de estoque
    if (product.estoqueAtual !== undefined && product.estoqueAtual <= 0) {
       alert("ERRO: Este produto está ESGOTADO!");
       return;
    }

    let newItem: any = {
      id: Math.random().toString(),
      produtoId: product.id,
      nome: product.name,
      embalagem: itemEmbalagem,
      preco: product.price,
      categoria: product.category?.toLowerCase() || "",
      qtd: 1,
    };

    const novas = [...(comanda.itens || []), newItem];
    const updated = { ...comanda, itens: novas };
    setComanda(updated);

    // Update firebase comanda
    updateDoc(doc(db, "comandas", comanda.id), { itens: novas });

    // Atualizar estoque no banco e no estado local para produto individual
    if (product.estoqueAtual !== undefined && product.id) {
      const novoEstoque = Math.max(0, (product.estoqueAtual || 0) - 1);
      const stockInfo = getFracionamentoInfo(itemEmbalagem);
      const novoGarrafas = stockInfo.isFracionado 
        ? Number((novoEstoque / stockInfo.fator).toFixed(2)) 
        : novoEstoque;

      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, estoqueAtual: novoEstoque, estoqueGarrafas: novoGarrafas } : p));
      
      const targetCol = product.origin || "pdv_produtos";
      const payloadStock: any = { estoqueAtual: novoEstoque };
      if (stockInfo.isFracionado) payloadStock.estoqueGarrafas = novoGarrafas;
      
      updateDoc(doc(db, targetCol, product.id), payloadStock).catch(() => {});
      if (product.id.startsWith("loja_")) {
        updateDoc(doc(db, "loja", product.id), payloadStock).catch(() => {});
      }
    }

    // LOG AUDITORIA: item adicionado
    registrarAuditoria('adicionar_item', {
      armarioNumero: comanda.armarioNumero || 'N/A',
      clienteNome: comanda.clienteNome || 'S/N',
      comandaId: comanda.id,
      produto: product.name,
      qtd: 1,
      valor: product.price,
    }).catch(() => {});
  };

  const handleSetComboSubItemQty = (
    comboItemIndex: number,
    subItemIndex: number,
    qty: number,
  ) => {
    if (!comanda) return;
    const novas = [...comanda.itens];
    const item = novas[comboItemIndex];
    if (item && item.isCombo && item.comboItems) {
      const subItem = item.comboItems[subItemIndex];
      if (subItem.qtdEntregue === qty) {
        subItem.qtdEntregue = qty - 1;
      } else {
        subItem.qtdEntregue = qty;
      }
    }
    const updated = { ...comanda, itens: novas };
    setComanda(updated);
    updateDoc(doc(db, "comandas", comanda.id), { itens: novas });
  };

  const handleRemoveItem = (index: number) => {
    if (!comanda) return;
    const removedItem = comanda.itens?.[index];
    const novas = [...comanda.itens];
    novas.splice(index, 1);
    const updated = { ...comanda, itens: novas };
    setComanda(updated);
    updateDoc(doc(db, "comandas", comanda.id), { itens: novas });

    // ESTORNO INTELIGENTE DE ESTOQUE: SE COMBO, DEVOLVER AOS SUBITENS INDIVIDUAIS
    if (removedItem?.isCombo && removedItem.comboItems && Array.isArray(removedItem.comboItems) && removedItem.comboItems.length > 0) {
      const itemQtd = Number(removedItem.qtd) || 1;
      const returnedMap = new Map<string, any>();
      for (const ci of removedItem.comboItems) {
        const qtyToReturn = (Number(ci.qtdTotal) || Number(ci.quantidade) || 1) * itemQtd;
        const subProd = products.find(p => p.id === ci.produtoId || (ci.nome && (p.name || p.nome)?.toLowerCase() === ci.nome.toLowerCase()));
        if (subProd) {
          const currentEst = returnedMap.has(subProd.id) ? returnedMap.get(subProd.id).estqDevolvido : (subProd.estoqueAtual || 0);
          const estqDevolvido = currentEst + qtyToReturn;
          const subInfo = getFracionamentoInfo(subProd.embalagem || subProd.especificacao || "");
          const garrafasDevolvidas = subInfo.isFracionado ? Number((estqDevolvido / subInfo.fator).toFixed(2)) : estqDevolvido;
          returnedMap.set(subProd.id, {
            estqDevolvido,
            garrafasDevolvidas,
            isFracionado: subInfo.isFracionado,
            origin: subProd.origin || "pdv_produtos"
          });
        }
      }

      setProducts(prev => prev.map(p => {
        if (returnedMap.has(p.id)) {
          const up = returnedMap.get(p.id);
          return { ...p, estoqueAtual: up.estqDevolvido, estoqueGarrafas: up.garrafasDevolvidas };
        }
        return p;
      }));

      returnedMap.forEach((val, pId) => {
        const payload: any = { estoqueAtual: val.estqDevolvido };
        if (val.isFracionado) payload.estoqueGarrafas = val.garrafasDevolvidas;
        updateDoc(doc(db, val.origin, pId), payload).catch(() => {});
        if (pId.startsWith("loja_")) {
          updateDoc(doc(db, "loja", pId), payload).catch(() => {});
        }
      });

      // Estornar tambem o contador semanal do combo
      if (removedItem.produtoId) {
        const comboProd = products.find(p => p.id === removedItem.produtoId);
        const curComboStock = comboProd?.estoqueAtual !== undefined ? Number(comboProd.estoqueAtual) : 4;
        const estqComboDevolvido = curComboStock + (Number(removedItem.qtd) || 1);
        updateDoc(doc(db, "pdv_produtos", removedItem.produtoId), { estoqueAtual: estqComboDevolvido, estoque: estqComboDevolvido }).catch(() => {});
        setProducts(prev => prev.map(p => p.id === removedItem.produtoId ? { ...p, estoqueAtual: estqComboDevolvido } : p));
      }
    } else if (removedItem?.produtoId) {
      // Devolver estoque se o item for produto individual
      const foundProd = products.find(p => p.id === removedItem.produtoId);
      if (foundProd && foundProd.estoqueAtual !== undefined) {
        const estqDevolvido = (foundProd.estoqueAtual || 0) + (Number(removedItem.qtd) || 1);
        const subInfo = getFracionamentoInfo(foundProd.embalagem || foundProd.especificacao || "");
        const garrafasDevolvidas = subInfo.isFracionado ? Number((estqDevolvido / subInfo.fator).toFixed(2)) : estqDevolvido;
        setProducts(prev => prev.map(p => p.id === foundProd.id ? { ...p, estoqueAtual: estqDevolvido, estoqueGarrafas: garrafasDevolvidas } : p));
        const targetCol = foundProd.origin || "pdv_produtos";
        const payloadStock: any = { estoqueAtual: estqDevolvido };
        if (subInfo.isFracionado) payloadStock.estoqueGarrafas = garrafasDevolvidas;
        updateDoc(doc(db, targetCol, foundProd.id), payloadStock).catch(() => {});
        if (foundProd.id.startsWith("loja_")) {
          updateDoc(doc(db, "loja", foundProd.id), payloadStock).catch(() => {});
        }
      }
    }
  };

  const handleUpdateItemQty = (index: number, delta: number) => {
    if (!comanda || !comanda.itens) return;
    const item = comanda.itens[index];
    if (!item) return;

    const currentQty = Number(item.qtd) || 1;
    const newQty = currentQty + delta;

    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }

    // Se for combo
    if (item.isCombo && item.comboItems && Array.isArray(item.comboItems) && item.comboItems.length > 0) {
      if (delta > 0) {
        // Verificar estoque dos subitens
        for (const ci of item.comboItems) {
          const req = (Number(ci.qtdTotal) || Number(ci.quantidade) || 1) * delta;
          const subProd = products.find(p => p.id === ci.produtoId || (ci.nome && (p.name || p.nome)?.toLowerCase() === ci.nome.toLowerCase()));
          const subStock = subProd && subProd.estoqueAtual !== undefined ? Number(subProd.estoqueAtual) : 0;
          if (!subProd || subStock < req) {
            alert(`Estoque insuficiente de "${ci.nome || subProd?.name || 'Item do Combo'}" para adicionar mais unidades!`);
            return;
          }
        }
        // Deduzir dos subitens
        for (const ci of item.comboItems) {
          const req = (Number(ci.qtdTotal) || Number(ci.quantidade) || 1) * delta;
          const subProd = products.find(p => p.id === ci.produtoId || (ci.nome && (p.name || p.nome)?.toLowerCase() === ci.nome.toLowerCase()));
          if (subProd) {
            const novoEstoque = Math.max(0, (subProd.estoqueAtual || 0) - req);
            const subInfo = getFracionamentoInfo(subProd.embalagem || subProd.especificacao || "");
            const novoGarrafas = subInfo.isFracionado ? Number((novoEstoque / subInfo.fator).toFixed(2)) : novoEstoque;
            setProducts(prev => prev.map(p => p.id === subProd.id ? { ...p, estoqueAtual: novoEstoque, estoqueGarrafas: novoGarrafas } : p));
            const targetCol = subProd.origin || "pdv_produtos";
            const payloadStock: any = { estoqueAtual: novoEstoque };
            if (subInfo.isFracionado) payloadStock.estoqueGarrafas = novoGarrafas;
            updateDoc(doc(db, targetCol, subProd.id), payloadStock).catch(() => {});
          }
        }
      } else if (delta < 0) {
        // Estornar para os subitens
        const absDelta = Math.abs(delta);
        for (const ci of item.comboItems) {
          const toReturn = (Number(ci.qtdTotal) || Number(ci.quantidade) || 1) * absDelta;
          const subProd = products.find(p => p.id === ci.produtoId || (ci.nome && (p.name || p.nome)?.toLowerCase() === ci.nome.toLowerCase()));
          if (subProd) {
            const estqDevolvido = (subProd.estoqueAtual || 0) + toReturn;
            const subInfo = getFracionamentoInfo(subProd.embalagem || subProd.especificacao || "");
            const garrafasDevolvidas = subInfo.isFracionado ? Number((estqDevolvido / subInfo.fator).toFixed(2)) : estqDevolvido;
            setProducts(prev => prev.map(p => p.id === subProd.id ? { ...p, estoqueAtual: estqDevolvido, estoqueGarrafas: garrafasDevolvidas } : p));
            const targetCol = subProd.origin || "pdv_produtos";
            const payloadStock: any = { estoqueAtual: estqDevolvido };
            if (subInfo.isFracionado) payloadStock.estoqueGarrafas = garrafasDevolvidas;
            updateDoc(doc(db, targetCol, subProd.id), payloadStock).catch(() => {});
          }
        }
      }
    } else if (delta > 0 && item.produtoId) {
      const foundProd = products.find(p => p.id === item.produtoId);
      if (foundProd && foundProd.estoqueAtual !== undefined && foundProd.estoqueAtual <= 0) {
        alert("Não há mais unidades deste produto no estoque!");
        return;
      }
      if (foundProd && foundProd.estoqueAtual !== undefined) {
        const novoEstoque = Math.max(0, (foundProd.estoqueAtual || 0) - 1);
        const subInfo = getFracionamentoInfo(foundProd.embalagem || foundProd.especificacao || "");
        const novoGarrafas = subInfo.isFracionado ? Number((novoEstoque / subInfo.fator).toFixed(2)) : novoEstoque;
        setProducts(prev => prev.map(p => p.id === foundProd.id ? { ...p, estoqueAtual: novoEstoque, estoqueGarrafas: novoGarrafas } : p));
        const targetCol = foundProd.origin || "pdv_produtos";
        const payloadStock: any = { estoqueAtual: novoEstoque };
        if (subInfo.isFracionado) payloadStock.estoqueGarrafas = novoGarrafas;
        updateDoc(doc(db, targetCol, foundProd.id), payloadStock).catch(() => {});
      }
    } else if (delta < 0 && item.produtoId) {
      // Devolver 1 unidade para o estoque
      const foundProd = products.find(p => p.id === item.produtoId);
      if (foundProd && foundProd.estoqueAtual !== undefined) {
        const estqDevolvido = (foundProd.estoqueAtual || 0) + 1;
        const subInfo = getFracionamentoInfo(foundProd.embalagem || foundProd.especificacao || "");
        const garrafasDevolvidas = subInfo.isFracionado ? Number((estqDevolvido / subInfo.fator).toFixed(2)) : estqDevolvido;
        setProducts(prev => prev.map(p => p.id === foundProd.id ? { ...p, estoqueAtual: estqDevolvido, estoqueGarrafas: garrafasDevolvidas } : p));
        const targetCol = foundProd.origin || "pdv_produtos";
        const payloadStock: any = { estoqueAtual: estqDevolvido };
        if (subInfo.isFracionado) payloadStock.estoqueGarrafas = garrafasDevolvidas;
        updateDoc(doc(db, targetCol, foundProd.id), payloadStock).catch(() => {});
      }
    }

    const novas = [...comanda.itens];
    novas[index] = { ...novas[index], qtd: newQty };
    const updated = { ...comanda, itens: novas };
    setComanda(updated);
    updateDoc(doc(db, "comandas", comanda.id), { itens: novas });
  };

  // Ticker for time
  const [elapsed, setElapsed] = useState("");
  const [timeLeftWarning, setTimeLeftWarning] = useState(false);
  const [expandedCombos, setExpandedCombos] = useState<Record<string, boolean>>(
    {},
  );

  useEffect(() => {
    if (!comanda?.horaEntrada) return;
    
    const updateElapsed = () => {
      const ms = new Date().getTime() - new Date(comanda.horaEntrada).getTime();
      const hrs = Math.floor(ms / 3600000);
      const mins = Math.floor((ms % 3600000) / 60000);
      setElapsed(`${hrs.toString().padStart(2, '0')}h ${mins.toString().padStart(2, '0')}m`);

      if (eventoCaixa?.date) {
         const evDate = new Date(eventoCaixa.date + 'T12:00:00');
         const endDateTime = new Date(evDate);
         endDateTime.setDate(endDateTime.getDate() + 1);
         endDateTime.setHours(6, 0, 0, 0);

         const timeLeftMs = endDateTime.getTime() - new Date().getTime();
         if (timeLeftMs > 0 && timeLeftMs <= 3600000) {
            setTimeLeftWarning(true);
         } else {
            setTimeLeftWarning(false);
         }
      }
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 15000);
    return () => clearInterval(interval);
  }, [comanda?.horaEntrada, eventoCaixa?.date]);

  const valorEntrada =
    comanda?.ingresso?.tipo === "site" ? 0 : Number(comanda?.ingresso?.valor || 0);

  const comandaAtualSubtotal =
    comanda?.itens?.reduce((acc: number, item: any) => {
      return acc + (Number(item.preco) || 0) * (Number(item.qtd) || 1);
    }, 0) || 0;

  const processedComandaData = {
    items: comanda?.itens || [],
    subtotal: comandaAtualSubtotal,
  };
  const creditoVoucher = Number(comanda?.creditoVoucher || 0);
  const creditoPromocional = Number(comanda?.creditoPromocional || 0);
  const creditoRestanteConsumo = Math.max(0, creditoPromocional - valorEntrada);

  const totalGeral = creditoPromocional > 0
    ? Math.max(0, comandaAtualSubtotal - creditoRestanteConsumo - creditoVoucher)
    : Math.max(0, comandaAtualSubtotal + valorEntrada - creditoVoucher);

  const isLight = theme === "light";

  return (
    <div className="flex h-full w-full gap-3 md:gap-4 overflow-hidden">
      {/* Lado Esquerdo: Produtos (Layout Datacaixa) */}
      <div className="flex-1 flex flex-col gap-2.5 min-w-0 h-full overflow-hidden">
        {/* Grupos de Produtos (Categorias como Botões Quadrados Grandes com Ícone Sem Texto) */}
        <div className="flex flex-wrap items-center gap-2.5 pb-1 shrink-0">
          {categories.map((c) => {
            const isSelected = selectedCategory === c;
            const CatIcon = getCategoryIcon(c);
            return (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                title={`Categoria: ${c}`}
                className={`w-14 h-14 sm:w-16 sm:h-16 md:w-[70px] md:h-[70px] rounded-xl border flex flex-col items-center justify-center transition-all select-none cursor-pointer relative group ${
                  isSelected
                    ? "pdv-cat-btn-active bg-[#d10a0a] text-white border-[#d10a0a] shadow-lg shadow-[#d10a0a]/30 scale-105"
                    : isLight
                      ? "bg-white text-slate-800 border-[#d10a0a]/50 hover:bg-black hover:text-white shadow-sm"
                      : "bg-[#141414] text-gray-200 border-white/10 hover:border-[#d10a0a] hover:text-white hover:bg-white/5 shadow-sm"
                }`}
              >
                <CatIcon
                  size={32}
                  weight={isSelected ? "fill" : "bold"}
                  data-icon-keep={isSelected ? "true" : undefined}
                  className={`transition-transform group-hover:scale-110 shrink-0 ${
                    isSelected
                      ? "text-white no-icon-grad"
                      : isLight
                        ? "text-slate-800 group-hover:text-white"
                        : "text-gray-200 group-hover:text-[#d10a0a]"
                  }`}
                />
                {/* Tooltip on hover */}
                <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-black/90 text-white text-[10px] font-barlow tracking-wider whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-30 shadow-lg">
                  {c}
                </span>
              </button>
            );
          })}
        </div>

        {/* Barra de Busca de Produtos */}
        <div className={`p-2.5 rounded-xl border flex gap-3 shrink-0 ${
          isLight ? "bg-white border-[#d10a0a]/50 shadow-sm" : "bg-[#0c0c0c] border-white/10"
        }`}>
          <div className="relative flex-1">
            <MagnifyingGlass
              className={`absolute left-3 top-1/2 -translate-y-1/2 ${isLight ? "text-slate-400" : "text-gray-400"}`}
              size={18}
            />
            <input
              type="text"
              placeholder="Buscar produto por nome, marca ou código..."
              className={`w-full p-2 pl-9 rounded-lg outline-none font-barlow text-sm border transition-colors ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-[#d10a0a] focus:bg-white"
                  : "bg-[#141414] border-white/10 text-white focus:border-[#d10a0a]"
              }`}
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
            />
          </div>
          {productSearch && (
            <button
              onClick={() => setProductSearch("")}
              className={`px-3 py-1 text-xs uppercase font-oswald font-bold rounded border ${
                isLight ? "bg-slate-100 text-slate-700 border-slate-300 hover:bg-black hover:text-white" : "bg-white/10 text-gray-300 border-white/10 hover:bg-black hover:text-white"
              }`}
            >
              Limpar
            </button>
          )}
        </div>

        {/* Grade de Produtos (Datacaixa Dense Grid) */}
        <div className="overflow-y-auto pr-1 pb-4 w-full flex-1 min-h-0 flex flex-col gap-4 custom-scrollbar">
          {(() => {
            const filtered = products
              .filter((p) => {
                if (
                  selectedCategory !== "Todos" &&
                  p.category !== selectedCategory
                )
                  return false;
                if (
                  productSearch &&
                  !p.name?.toLowerCase().includes(productSearch.toLowerCase())
                )
                  return false;
                return true;
              })
              .sort((a, b) => compareProductsCustom(a, b, selectedCategory !== "Todos" ? selectedCategory : undefined));

            const renderProductCard = (p: any) => {
              const isComboProd = p.isCombo || p.category?.toLowerCase() === 'combos' || (p.embalagem || '').toLowerCase().includes('combo') || (Array.isArray(p.comboItems) && p.comboItems.length > 0);
              let estAtual = p.estoqueAtual !== undefined ? Number(p.estoqueAtual) : 0;
              if (isComboProd) {
                // Combos: limite semanal de 5 combos, deduzindo ate zerar, limitado pelo estoque dos componentes
                const virtStock = Array.isArray(p.comboItems) && p.comboItems.length > 0 ? calculateComboStock(p.comboItems, products) : 5;
                const comboSemanal = p.estoqueAtual !== undefined ? Number(p.estoqueAtual) : 5;
                estAtual = Math.min(comboSemanal, virtStock);
              }
              const estMin = p.estoqueMinimo !== undefined ? Number(p.estoqueMinimo) : 1;
              const estMax = p.estoqueMaximo !== undefined && Number(p.estoqueMaximo) > 0 ? Number(p.estoqueMaximo) : Math.max(estMin * 3, 10);

              // Formato de exibição do estoque:
              // Para Doses e Copos: formato Garrafas/Doses (ex: 1/8 para dose, 1/4 para copo)
              // Conforme for saindo, zera as doses da garrafa e depois as garrafas (0/0)
              const embInfo = getFracionamentoInfo(p.embalagem || p.especificacao || "");
              let stockDisplay = String(estAtual);
              if (embInfo.isFracionado) {
                const fator = embInfo.fator; // 8 para dose, 4 para copo
                if (estAtual <= 0) {
                  stockDisplay = "0/0";
                } else {
                  const garrafas = Math.ceil(estAtual / fator);
                  const dosesNaGarrafa = estAtual % fator === 0 ? fator : (estAtual % fator);
                  stockDisplay = `${garrafas}/${dosesNaGarrafa}`;
                }
              }

              const isInactive = p.ativo === false || p.status === 'inativo' || p.oculto === true;

              const isEsgotado = estAtual <= 0;
              // Vermelho: estoque abaixo ou zerado (menor ou igual ao mínimo)
              const isVermelho = isEsgotado || estAtual <= estMin;
              // Amarelo: estoque acabando (acima do mínimo, mas abaixo de 60% da quantidade semanal abastecida)
              const isAmarelo = !isVermelho && estAtual < Math.max(estMin + 2, estMax * 0.6);
              // Verde: estoque abastecido com a quantidade semanal
              const isVerde = !isVermelho && !isAmarelo;

              const isBaixoEstoque = isVermelho && !isEsgotado;

              let cardStyle = "";
              if (isInactive) {
                cardStyle = isLight 
                  ? "bg-slate-100/90 border-slate-300 text-slate-400 grayscale opacity-60 hover:opacity-85 hover:border-slate-400 cursor-pointer"
                  : "bg-[#141414] border-white/10 text-gray-400 grayscale opacity-55 hover:opacity-75 hover:border-white/20 cursor-pointer";
              } else if (isEsgotado) {
                cardStyle = "border-2 border-red-500 bg-red-500/10 opacity-60 cursor-not-allowed shadow-[0_0_10px_rgba(239,68,68,0.2)]";
              } else if (isVermelho) {
                cardStyle = "border-2 border-red-500 bg-red-500/10 opacity-75 cursor-pointer shadow-[0_0_12px_rgba(239,68,68,0.25)] hover:opacity-90 active:scale-[0.98]";
              } else if (isLight) {
                cardStyle = "bg-white border-[#d10a0a]/50 hover:border-[#d10a0a] hover:shadow-md cursor-pointer active:scale-[0.98]";
              } else {
                cardStyle = "bg-[#0d0d0d] border-white/10 hover:border-[#d10a0a] hover:bg-white/5 cursor-pointer active:scale-[0.98]";
              }

              return (
                <div
                  key={p.id}
                  onClick={(e) => {
                    if (isInactive) {
                      openEditProductModal(p, e);
                      return;
                    }
                    if (isEsgotado) {
                      alert("Produto esgotado no estoque.");
                      return;
                    }
                    handleAddItem(p);
                  }}
                  title={
                    isInactive
                      ? `${p.name} - INATIVO (Clique para editar e ativar)`
                      : isEsgotado
                        ? `${p.name} - ESGOTADO`
                        : isVermelho
                          ? `${p.name} - ESTOQUE BAIXO (${estAtual} UN)`
                          : isAmarelo
                            ? `${p.name} - ESTOQUE ACABANDO (${estAtual} UN)`
                            : `${p.name} - ABASTECIDO (${estAtual} UN)`
                  }
                  className={`w-full min-h-[102px] h-auto p-2.5 rounded-xl border flex flex-col justify-between text-left transition-all group relative overflow-hidden select-none ${cardStyle}`}
                  style={{ fontFamily: "Tahoma, 'Segoe UI', Geneva, Verdana, sans-serif" }}
                >
                  {/* Botão de Edição Rápida */}
                  <button
                    onClick={(e) => openEditProductModal(p, e)}
                    className={`absolute top-1 right-1 w-6 h-6 rounded flex items-center justify-center transition-opacity z-20 ${
                      isInactive 
                        ? "opacity-90 group-hover:opacity-100 " + (isLight ? "bg-slate-300 text-slate-800" : "bg-white/20 text-white")
                        : "opacity-0 group-hover:opacity-100 " + (isLight ? "bg-slate-200 text-slate-700 hover:bg-black hover:text-white" : "bg-black/70 text-gray-400 hover:text-white")
                    }`}
                    title={isInactive ? "Editar e Ativar Produto" : "Editar Produto"}
                  >
                    <PencilSimple size={13} weight="bold" />
                  </button>

                  {/* Conteúdo: Imagem à esquerda (+10% aumentada, fundo transparente) + Título, Embalagem e Preço com Tag de Estoque */}
                  <div className="flex items-center gap-2.5 flex-1 min-h-0 w-full pr-3 py-0.5">
                    {p.image ? (
                      <div className={`w-[56px] h-[56px] sm:w-[60px] sm:h-[60px] shrink-0 rounded-lg flex items-center justify-center p-0.5 overflow-hidden ${
                        isLight ? "bg-slate-50 border border-slate-200" : "bg-transparent border border-transparent"
                      }`}>
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-full h-full object-contain filter drop-shadow-sm transition-transform duration-200 group-hover:scale-105"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    ) : (
                      <div className={`w-[56px] h-[56px] sm:w-[60px] sm:h-[60px] shrink-0 rounded-lg flex items-center justify-center ${
                        isLight ? "bg-slate-100 border border-slate-200 text-slate-400" : "bg-white/5 border border-white/10 text-gray-500"
                      }`}>
                        <Package size={26} weight="duotone" />
                      </div>
                    )}

                    <div className="flex flex-col items-start justify-center flex-1 min-w-0 text-left">
                      {/* Linha 1: Título do produto */}
                      <h4
                        style={{ fontFamily: "Tahoma, 'Segoe UI', Geneva, Verdana, sans-serif" }}
                        className={`font-black text-[13.5px] sm:text-[14.5px] uppercase leading-tight line-clamp-1 truncate text-left tracking-tight w-full ${
                          isLight ? "text-black font-black" : "text-white font-black"
                        }`}
                        title={p.name}
                      >
                        {p.name}
                      </h4>

                      {/* Linha 2: Especificação / Embalagem (fonte aumentada no tamanho do valor) */}
                      {p.embalagem ? (
                        <div
                          className={`text-[13px] sm:text-[14px] font-barlow font-bold uppercase truncate max-w-full leading-tight mt-0.5 ${
                            isLight ? "text-slate-600" : "text-gray-300"
                          }`}
                          title={p.embalagem}
                        >
                          {p.embalagem}
                        </div>
                      ) : (
                        <div className="text-[13px] sm:text-[14px] font-barlow font-bold uppercase truncate max-w-full leading-tight mt-0.5 opacity-0">
                          -
                        </div>
                      )}

                      {/* Linha 3: Preço (tamanho reduzido para o tamanho da embalagem) + Bolinha de Status de Estoque */}
                      <div className="flex items-center justify-between w-full mt-1 gap-1">
                        <div
                          style={{ fontFamily: "Tahoma, 'Segoe UI', Geneva, Verdana, sans-serif" }}
                          className={`font-black text-[10.5px] sm:text-[11.5px] leading-tight tracking-tight shrink-0 text-left ${
                            isLight ? "text-[#1d4ed8]" : "text-[#60a5fa]"
                          }`}
                        >
                          R$ {(Number(p.price) || 0).toFixed(2).replace(".", ",")}
                        </div>

                        {/* Indicador / Bolinha de Estoque: Cinza se Inativo, Vermelha pulsante se Baixo/Zerado, Amarela se Acabando, Verde se Abastecido */}
                        <div className="flex items-center gap-1.5 shrink-0" title={
                          isInactive 
                            ? `Produto inativo (${estAtual} un)` 
                            : isVermelho 
                              ? `Estoque baixo: ${estAtual} un` 
                              : isAmarelo 
                                ? `Estoque acabando: ${estAtual} un` 
                                : `Estoque abastecido: ${estAtual} un`
                        }>
                          {/* Número correspondente do estoque em cinza discreto ao lado da bolinha (1/8 ou 1/4 para doses/copos, número para unidades/combos) */}
                          <span className="text-[10px] sm:text-[11px] font-mono text-gray-400 dark:text-gray-500 font-medium select-none" title={embInfo.isFracionado ? `${stockDisplay} (${estAtual} ${embInfo.labelUnidade.toLowerCase()} disponíveis)` : `${estAtual} disponíveis`}>
                            {stockDisplay}
                          </span>
                          {isInactive ? (
                            <span className="inline-flex rounded-full h-2.5 w-2.5 bg-gray-400 dark:bg-gray-500 shadow-sm border border-gray-500/40" title="Item inativo" />
                          ) : isVermelho ? (
                            <span className="relative flex h-2.5 w-2.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                            </span>
                          ) : isAmarelo ? (
                            <span className="inline-flex rounded-full h-2.5 w-2.5 bg-amber-400 shadow-sm" />
                          ) : (
                            <span className="inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 shadow-sm" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            };

            if (selectedCategory === "Todos") {
              // Agrupado por categoria
              const grouped: Record<string, any[]> = {};
              filtered.forEach((p) => {
                const cat = p.category || "Geral";
                if (!grouped[cat]) grouped[cat] = [];
                grouped[cat].push(p);
              });

              const sortedEntries = Object.entries(grouped).sort(([catA], [catB]) => {
                let idxA = categories.indexOf(catA);
                let idxB = categories.indexOf(catB);
                if (idxA === -1) idxA = 999;
                if (idxB === -1) idxB = 999;
                return idxA - idxB;
              });

              return sortedEntries.map(([catName, catsProducts]) => {
                const sortedCatsProducts = [...catsProducts].sort((a, b) => compareProductsCustom(a, b, catName));
                const CatIcon = getCategoryIcon(catName);
                return (
                  <div key={catName} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between border-b pb-1.5 border-[#d10a0a]/30 mb-1">
                      <div className="flex items-center gap-2">
                        <CatIcon size={18} weight="bold" className="text-[#d10a0a]" />
                        <h3 className={`font-oswald text-sm md:text-base font-bold uppercase tracking-wider ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}>
                          {catName}
                        </h3>
                        <span className={`text-xs font-mono font-normal ${
                          isLight ? "text-slate-600 font-semibold" : "text-gray-400"
                        }`}>
                          ({sortedCatsProducts.length} itens)
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2">
                      {sortedCatsProducts.map(renderProductCard)}

                      {/* Box Quadrado Adicionar Item Após o Último Produto */}
                      <button
                        type="button"
                        onClick={() => openAddProductModal(catName)}
                        className={`w-full min-h-[102px] h-full p-2.5 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all group cursor-pointer select-none active:scale-[0.98] ${
                          isLight
                            ? "border-indigo-300 hover:border-[#d10a0a] bg-indigo-50/40 hover:bg-indigo-50/90 text-red-600 hover:text-[#d10a0a] hover:shadow-sm"
                            : "border-white/15 hover:border-[#d10a0a] bg-white/[0.02] hover:bg-[#d10a0a]/10 text-gray-400 hover:text-[#d10a0a]"
                        }`}
                        title={`Adicionar novo item em ${catName}`}
                      >
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                          isLight
                            ? "bg-white group-hover:bg-[#d10a0a] text-[#d10a0a] group-hover:text-white shadow-sm border border-indigo-200 group-hover:border-[#d10a0a]"
                            : "bg-white/5 group-hover:bg-[#d10a0a] text-gray-300 group-hover:text-white border border-white/10 group-hover:border-[#d10a0a]"
                        }`}>
                          <Plus size={20} weight="bold" />
                        </div>
                        <span className="font-oswald text-xs uppercase tracking-wider font-bold text-center">
                          Adicionar Item
                        </span>
                      </button>
                    </div>
                  </div>
                );
              });
            }

            const CatIcon = getCategoryIcon(selectedCategory);
            return (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between border-b pb-1.5 border-[#d10a0a]/30 mb-1">
                  <div className="flex items-center gap-2">
                    <CatIcon size={18} weight="bold" className="text-[#d10a0a]" />
                    <h3 className={`font-oswald text-sm md:text-base font-bold uppercase tracking-wider ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>
                      {selectedCategory}
                    </h3>
                    <span className={`text-xs font-mono font-normal ${
                      isLight ? "text-slate-600 font-semibold" : "text-gray-400"
                    }`}>
                      ({filtered.length} itens)
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2">
                  {filtered.map(renderProductCard)}

                  {/* Box Quadrado Adicionar Item Após o Último Produto */}
                  <button
                    type="button"
                    onClick={() => openAddProductModal(selectedCategory)}
                    className={`w-full min-h-[102px] h-full p-2.5 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all group cursor-pointer select-none active:scale-[0.98] ${
                      isLight
                        ? "border-indigo-300 hover:border-[#d10a0a] bg-indigo-50/40 hover:bg-indigo-50/90 text-red-600 hover:text-[#d10a0a] hover:shadow-sm"
                        : "border-white/15 hover:border-[#d10a0a] bg-white/[0.02] hover:bg-[#d10a0a]/10 text-gray-400 hover:text-[#d10a0a]"
                    }`}
                    title={`Adicionar novo item em ${selectedCategory}`}
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                      isLight
                        ? "bg-white group-hover:bg-[#d10a0a] text-[#d10a0a] group-hover:text-white shadow-sm border border-indigo-200 group-hover:border-[#d10a0a]"
                        : "bg-white/5 group-hover:bg-[#d10a0a] text-gray-300 group-hover:text-white border border-white/10 group-hover:border-[#d10a0a]"
                    }`}>
                      <Plus size={20} weight="bold" />
                    </div>
                    <span className="font-oswald text-xs uppercase tracking-wider font-bold text-center">
                      Adicionar Item
                    </span>
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Lado Direito: Comanda Lateral (Estilo Datacaixa / Venda) */}
      <div className={`w-[440px] lg:w-[480px] xl:w-[500px] 2xl:w-[520px] h-full rounded-xl border flex-shrink-0 relative overflow-hidden flex flex-col shadow-2xl transition-colors ${
        isLight ? "bg-white border-[#d10a0a]/50 text-slate-900" : "bg-black border-white/10 text-white"
      }`}>
        {/* Painel da Comanda Ativa */}
        <div
          className={`absolute inset-0 flex flex-col transition-transform duration-300 ease-in-out ${
            showComandasList ? "-translate-x-full" : "translate-x-0"
          } ${isLight ? "bg-white" : "bg-black"}`}
        >
          {/* Cabeçalho Minimalista da Comanda (Menos de 80px de altura total) */}
          <div className={`p-3 border-b shrink-0 transition-colors ${
            isLight ? "bg-slate-50 border-slate-200" : "bg-[#0e0e0e] border-white/10"
          }`}>
            {/* Linha 1: Armário, Tempo decorrido, Status e Ações Minimalistas */}
            <div className="flex justify-between items-center gap-2 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-oswald font-black text-xl md:text-2xl tracking-wide uppercase leading-none text-[#d10a0a]">
                  Armário {comanda?.armarioNumero || "..."}
                </span>
                <span className={`font-mono text-xs px-2 py-0.5 rounded font-bold inline-flex items-center gap-1 ${
                  timeLeftWarning
                    ? "bg-red-500/20 text-red-500 animate-pulse"
                    : isLight
                      ? "bg-slate-200 text-slate-700"
                      : "bg-white/10 text-gray-300"
                }`} title="Tempo decorrido">
                  <Clock size={13} className="shrink-0" />
                  <span>{elapsed || "00:00"}</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span title="Comanda Aberta / Ativa" className="w-2.5 h-2.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>

                {/* Ícone Espelhar com Tooltip */}
                <button
                  title="Espelhar Comanda"
                  onClick={() => {
                    const current = localStorage.getItem("activeEspelhoId");
                    if (current === comanda.id) {
                      localStorage.removeItem("activeEspelhoId");
                      window.dispatchEvent(new StorageEvent("storage", { key: "activeEspelhoId", newValue: null }));
                    } else {
                      localStorage.setItem("activeEspelhoId", comanda.id);
                      window.dispatchEvent(new StorageEvent("storage", { key: "activeEspelhoId", newValue: comanda.id }));
                    }
                  }}
                  className={`p-1.5 rounded transition-colors border ${
                    localStorage.getItem("activeEspelhoId") === comanda?.id
                      ? "bg-green-500/20 text-green-500 border-green-500/50"
                      : isLight
                        ? "bg-white text-slate-600 border-slate-300 hover:text-[#d10a0a] hover:border-[#d10a0a]"
                        : "bg-black text-gray-400 border-white/20 hover:text-white"
                  }`}
                >
                  <MonitorPlay size={18} weight="bold" />
                </button>

                {/* Ícone Ver Todas as Comandas com Tooltip */}
                <button
                  title="Ver todas as comandas abertas"
                  onClick={() => setShowComandasList(true)}
                  className={`p-1.5 rounded transition-colors border ${
                    isLight
                      ? "bg-white text-slate-700 border-slate-300 hover:text-[#d10a0a] hover:border-[#d10a0a]"
                      : "bg-[#d10a0a] text-white border-[#d10a0a] hover:bg-[#b00808]"
                  }`}
                >
                  <ListDashes size={18} weight="bold" />
                </button>
              </div>
            </div>

            {/* Linha 2: Nome do Cliente + Tag de Classificação (depois do nome) + Botão Editar */}
            <div className="flex justify-between items-center gap-2 mb-1.5 w-full">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className={`font-barlow font-bold uppercase text-base leading-tight truncate ${
                  isLight ? "text-slate-900" : "text-white"
                }`}>
                  {comanda?.clienteNome || "Carregando..."}
                </span>
                {comanda?.clienteNome && (
                  <>
                    {(() => {
                      const cTag = getComandaClassificationTag(comanda);
                      return (
                        <span className={`text-[10px] md:text-xs uppercase font-black px-2 py-0.5 rounded shadow-sm shrink-0 tracking-wider inline-flex items-center gap-1 ${cTag.bgClass}`}>
                          {cTag.label}
                        </span>
                      );
                    })()}
                    {/* Botão Sólido 1: Editar Cliente (Lápis - Âmbar Dourado) */}
                    <button
                      onClick={openEditClientModal}
                      className="w-7 h-7 md:w-8 md:h-8 rounded-lg flex items-center justify-center shrink-0 shadow-md cursor-pointer transition-all active:scale-95 bg-amber-500 hover:bg-amber-400 text-black border border-amber-400"
                      title="Editar dados cadastrais do cliente"
                    >
                      <PencilSimple size={18} weight="bold" />
                    </button>

                    {/* Botão Sólido 2: Trocar Cliente (Duas Flechinhas - Laranja Oficial RG) */}
                    <button
                      onClick={openSwitchClientModal}
                      className="w-7 h-7 md:w-8 md:h-8 rounded-lg flex items-center justify-center shrink-0 shadow-md cursor-pointer transition-all active:scale-95 bg-[#d10a0a] hover:bg-[#b00808] text-white border border-[#d10a0a] shadow-[0_0_8px_rgba(209,10,10,0.35)]"
                      title="Trocar cliente da comanda por cadastro do banco"
                    >
                      <ArrowsClockwise size={18} weight="bold" />
                    </button>

                    {/* Botão Sólido 3: Bate e Volta (Curva de Retorno - Ciano Elétrico) */}
                    <button
                      onClick={handleIniciarBateVolta}
                      className="w-7 h-7 md:w-8 md:h-8 rounded-lg flex items-center justify-center shrink-0 shadow-md cursor-pointer transition-all active:scale-95 bg-cyan-500 hover:bg-cyan-400 text-black border border-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.35)]"
                      title="Bate e Volta (Acertar conta mantendo armário e comanda reservados)"
                    >
                      <ArrowUUpLeft size={18} weight="bold" />
                    </button>

                    {/* Tag visual caso a comanda já esteja em status Bate e Volta */}
                    {(comanda?.isBateVolta || comanda?.bateVoltaReservada) && (
                      <span className="text-[10px] md:text-xs uppercase font-black px-2 py-0.5 rounded shadow-sm shrink-0 tracking-wider inline-flex items-center gap-1 bg-cyan-500 text-black border border-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.4)]">
                        <ArrowUUpLeft size={12} weight="bold" />
                        BATE E VOLTA
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Tag de Pontuação alinhada à direita: Apenas moeda e pontos, sem 'saldo de pontos' */}
              {comanda?.clienteNome && (
                <div
                  className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-bold shrink-0 border ${
                    isLight
                      ? "bg-amber-50 text-amber-900 border-amber-300 shadow-sm"
                      : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                  }`}
                  title={`Saldo de pontos: ${clientPoints} pts`}
                >
                  <span>🪙</span>
                  <span>{pointsLoading ? "..." : `${clientPoints} pts`}</span>
                </div>
              )}
            </div>

            {/* Linha 3: Tipo de Entrada (Ocupa uma única linha) */}
            <div className="flex justify-between items-center gap-2 text-xs font-barlow w-full">
              <div className="flex items-center gap-1.5 truncate">
                <span className={isLight ? "text-slate-500" : "text-gray-400"}>Entrada:</span>
                <span className={`font-oswald uppercase tracking-wider font-bold ${
                  isLight ? "text-slate-800" : "text-white"
                }`}>
                  {(comanda?.isVipVitalicio || isVipVitalicio(comanda) || comanda?.ingresso?.subTipo === 'VIP VITALÍCIO')
                    ? "PARCEIRO"
                    : comanda?.ingresso?.tipo === "vip"
                    ? `VIP ${comanda.ingresso.subTipo || "Convidado"}`
                    : comanda?.ingresso?.tipo === "promo"
                      ? `Promoção ${comanda.ingresso.subTipo?.toUpperCase() === 'INTERATIVO' ? 'DESAFIO' : (comanda.ingresso.subTipo || "DESAFIO")}`
                      : comanda?.ingresso?.tipo === "site"
                        ? `Site Antecipado ${comanda.ingresso.codigoSite ? `#${comanda.ingresso.codigoSite}` : ''}`
                        : "Balcão"}
                </span>
              </div>
              <div className="font-oswald font-bold text-xs shrink-0">
                {comanda?.ingresso?.tipo === "site" ? (
                  <span className={isLight ? "text-slate-500" : "text-gray-400"}>
                    Pago online (R$ {(comanda?.ingresso?.valor || 0).toFixed(2).replace(".", ",")})
                  </span>
                ) : (comanda?.isVipVitalicio || isVipVitalicio(comanda) || comanda?.ingresso?.subTipo === 'VIP VITALÍCIO') ? (
                  <span className="text-emerald-400 font-bold">
                    R$ 0,00 (ISENÇÃO)
                  </span>
                ) : (
                  <span className="text-[#d10a0a]">
                    R$ {(comanda?.ingresso?.valor || 0).toFixed(2).replace(".", ",")}
                  </span>
                )}
              </div>
            </div>

            {/* Banner de Voucher Consumação Ativo na Comanda */}
            {!isIngressoPromoComanda(comanda) && Number(comanda?.creditoVoucher || 0) > 0 && (
              <div className={`mt-2 flex items-center justify-between p-2 rounded border text-xs ${
                isLight 
                  ? "bg-emerald-50 border-emerald-300 text-emerald-900 shadow-sm" 
                  : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
              }`}>
                <div className="flex items-center gap-2 truncate">
                  <span className="text-base shrink-0">🎟️</span>
                  <div className="flex flex-col truncate">
                    <span className="font-oswald uppercase font-bold text-xs tracking-wider text-emerald-400 truncate">
                      Voucher Consumação: R$ {Number(comanda.creditoVoucher).toFixed(2).replace('.', ',')}
                    </span>
                    <span className={`font-barlow text-[10px] truncate ${isLight ? "text-emerald-700" : "text-emerald-300/80"}`}>
                      {comanda.codigoVoucherAplicado ? `Código: ${comanda.codigoVoucherAplicado}` : 'Benefício Cliente Novo'} • Descontado no consumo
                    </span>
                  </div>
                </div>
                <span className="bg-emerald-500 text-black font-oswald font-black text-[10px] uppercase px-2 py-0.5 rounded shadow shrink-0">
                  ATIVO
                </span>
              </div>
            )}

            {/* Mini-banners opcionais se houver Voucher ou Promoção */}
            {clientVoucher && (
              isIngressoPromoComanda(comanda) ? (
                <div className="mt-1.5 p-1.5 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center gap-1.5">
                  <span className="shrink-0">⚠️</span>
                  <span className="font-barlow text-[11px] truncate">
                    Voucher {clientVoucher.codigoVoucher} não cumulativo com ingresso promocional
                  </span>
                </div>
              ) : (
                <div className="mt-1.5 flex items-center justify-between gap-2 p-1.5 rounded bg-green-500/10 border border-green-500/30 text-xs">
                  <span className="text-green-500 font-bold truncate">🎟️ Voucher $30: {clientVoucher.codigoVoucher}</span>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleApplyVoucher(); }}
                    className="bg-green-600 hover:bg-green-500 text-white font-oswald uppercase text-[10px] font-bold px-2 py-0.5 rounded tracking-wider shrink-0 cursor-pointer"
                  >
                    Aplicar (-R$ 30)
                  </button>
                </div>
              )
            )}

            {((comanda?.creditoPromocional || 0) > 0 || comanda?.ingresso?.subTipo?.toUpperCase() === 'INTERATIVO' || comanda?.ingresso?.subTipo?.toUpperCase() === 'DESAFIO') && (() => {
              const totalCredito = comanda?.creditoPromocional || 120;
              const valorEntrada = Number(comanda?.ingresso?.valor || 60);
              const entradaAbatida = Math.min(totalCredito, valorEntrada);
              const saldoConsumoDisponivel = Math.max(0, totalCredito - entradaAbatida - comandaAtualSubtotal);

              return (
                <div className="mt-1.5 flex items-center justify-between p-1.5 rounded bg-purple-500/10 border border-purple-500/30 text-xs font-oswald uppercase">
                  <span className="text-purple-400 font-bold">🎁 DESAFIO (R$ {totalCredito.toFixed(0)})</span>
                  <span className="text-green-400 font-bold">Saldo: R$ {saldoConsumoDisponivel.toFixed(2).replace('.', ',')}</span>
                </div>
              );
            })()}
          </div>

          {/* Cabeçalho de Colunas dos Itens (Sem quantidade nem valor unitário, apenas Produto e Valor Total) */}
          <div className={`flex justify-between items-center text-sm font-oswald uppercase tracking-wider px-3 py-2.5 border-b font-bold shrink-0 ${
            isLight ? "bg-slate-100 text-slate-700 border-slate-200" : "bg-white/5 text-gray-300 border-white/10"
          }`}>
            <span>Item / Produto</span>
            <span className="text-right">Valor</span>
          </div>

          {/* Lista de Itens da Comanda */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2 flex flex-col gap-1.5 custom-scrollbar">
            {processedComandaData.items.length > 0 ? (
              processedComandaData.items.map((item: any, idx: number) => {
                const itemId = `${comanda?.id}-${idx}`;
                const isComboFullyConsumed =
                  item.isCombo &&
                  item.comboItems &&
                  item.comboItems.every(
                    (ci: any) => ci.qtdEntregue >= ci.qtdTotal,
                  );
                const isComboExpanded =
                  expandedCombos[itemId] ?? !isComboFullyConsumed;
                const itemTotal = (Number(item.preco) || 0) * (Number(item.qtd) || 1);

                return (
                  <div
                    key={idx}
                    className={`flex flex-col border rounded p-2 transition-colors group relative ${
                      isLight
                        ? "bg-slate-50 border-slate-200 hover:bg-slate-100/70 text-slate-800"
                        : "bg-[#111] border-white/5 hover:bg-white/5 text-gray-200"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full gap-2">
                      <div className="min-w-0 flex-1 pr-1">
                        {(() => {
                          const emb = item.embalagem || item.especificacao || products.find((p: any) => p.id === item.produtoId)?.embalagem || products.find((p: any) => p.id === item.produtoId)?.especificacao;
                          const fullLabel = `${item.nome}${emb ? ' ' + emb : ''}`;
                          return (
                            <h4 
                              style={{ fontFamily: "Tahoma, 'Segoe UI', Geneva, Verdana, sans-serif" }}
                              className="font-black text-sm sm:text-base uppercase leading-snug truncate"
                              title={`${fullLabel} - R$ ${itemTotal.toFixed(2).replace('.', ',')}`}
                            >
                              {item.nome}
                              {emb && (
                                <span className="font-bold text-xs sm:text-sm text-gray-500 dark:text-gray-400 uppercase ml-1.5 inline-block">
                                  {emb}
                                </span>
                              )}
                              {item.isCombo && (
                                <span className="text-[#d10a0a] text-xs ml-1.5 uppercase font-bold">[Combo]</span>
                              )}
                            </h4>
                          );
                        })()}
                      </div>

                      {/* Preço Total da Linha com fonte Tahoma e cor laranja */}
                      <div 
                        style={{ fontFamily: "Tahoma, 'Segoe UI', Geneva, Verdana, sans-serif" }}
                        className="text-right font-black text-sm sm:text-base text-[#d10a0a] shrink-0"
                      >
                        R$ {itemTotal.toFixed(2).replace(".", ",")}
                      </div>

                      {/* Botão de Excluir Item */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveItem(idx);
                        }}
                        className="text-gray-400 hover:text-red-500 p-1.5 rounded transition-colors shrink-0 cursor-pointer"
                        title="Remover item da comanda"
                      >
                        <Trash size={17} weight="bold" />
                      </button>
                    </div>

                    {/* Itens do Combo */}
                    {item.isCombo &&
                      item.comboItems &&
                      item.comboItems.length > 0 && (
                        <div className="mt-2 flex flex-col gap-1.5 border-t border-dashed border-slate-300 dark:border-white/10 pt-1.5">
                          <div
                            className="flex justify-between items-center cursor-pointer text-xs"
                            onClick={() =>
                              setExpandedCombos((prev) => ({
                                ...prev,
                                [itemId]: !isComboExpanded,
                              }))
                            }
                          >
                            <span className="text-gray-400 text-[11px] font-bold uppercase tracking-wider">
                              Subitens do Combo
                            </span>
                            {isComboExpanded ? (
                              <CaretUp size={12} className="text-gray-400" />
                            ) : (
                              <CaretDown size={12} className="text-gray-400" />
                            )}
                          </div>
                          {isComboExpanded &&
                            item.comboItems.map((ci: any, ciIdx: number) => (
                              <div
                                key={ciIdx}
                                className={`flex flex-col gap-1 pl-2 p-1.5 rounded text-xs ${
                                  isLight ? "bg-slate-200/50" : "bg-white/5"
                                }`}
                              >
                                <span className="font-barlow">
                                  {ci.nome}{" "}
                                  <span className="text-gray-400 text-[10px]">
                                    ({ci.qtdEntregue}/{ci.qtdTotal})
                                  </span>
                                </span>
                                <div className="flex flex-wrap gap-1 mt-0.5">
                                  {Array.from({ length: ci.qtdTotal }).map(
                                    (_, i) => (
                                      <div
                                        key={i}
                                        onClick={() =>
                                          handleSetComboSubItemQty(
                                            idx,
                                            ciIdx,
                                            i + 1,
                                          )
                                        }
                                        className={`w-5 h-5 rounded-sm border cursor-pointer flex items-center justify-center transition-colors ${
                                          i < ci.qtdEntregue
                                            ? "bg-[#d10a0a] border-[#d10a0a]"
                                            : "border-gray-400/40 bg-transparent hover:border-[#d10a0a]"
                                        }`}
                                      >
                                        {i < ci.qtdEntregue && (
                                          <Check
                                            size={12}
                                            weight="bold"
                                            className="text-white"
                                          />
                                        )}
                                      </div>
                                    ),
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                  </div>
                );
              })
            ) : (
              <div className="text-center text-gray-400 font-barlow text-sm my-auto py-10">
                Nenhum item adicionado à comanda.
              </div>
            )}
          </div>

          {/* Rodapé Datacaixa (Valor Total Grande em Caixa Destacada) */}
          <div className={`p-3 md:p-4 border-t flex flex-col gap-2.5 shrink-0 shadow-2xl ${
            isLight ? "bg-slate-50 border-slate-200" : "bg-[#111] border-white/10"
          }`}>
            <div className="flex justify-between items-center font-barlow text-xs">
              <span className={isLight ? "text-slate-500" : "text-gray-400"}>Subtotal (Consumo):</span>
              <span className="font-mono font-semibold">
                R$ {comandaAtualSubtotal.toFixed(2).replace(".", ",")}
              </span>
            </div>
            {creditoVoucher > 0 && (
              <div className="flex justify-between items-center font-barlow text-xs text-[#f22288]">
                <span>Desconto Voucher:</span>
                <span className="font-mono font-semibold">
                  - R$ {creditoVoucher.toFixed(2).replace(".", ",")}
                </span>
              </div>
            )}

            {/* Caixa de Valor Total Exata ao Datacaixa */}
            <div className={`p-2.5 sm:p-3 rounded border flex flex-col text-right ${
              isLight ? "bg-white border-2 border-[#d10a0a]/40 shadow-inner" : "bg-[#070707] border-white/10"
            }`}>
              <span className={`font-oswald uppercase tracking-widest text-[11px] font-bold ${
                isLight ? "text-slate-600" : "text-gray-400"
              }`}>
                Valor Total
              </span>
              <div className="font-oswald md:font-alfa font-black text-3xl sm:text-4xl text-[#d10a0a] leading-tight">
                R$ {totalGeral.toFixed(2).replace(".", ",")}
              </div>
            </div>

            {/* Botão de Fechar Comanda */}
            <button
              onClick={() => setActiveTab("fechamento")}
              className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-base md:text-lg uppercase py-3 rounded transition-colors tracking-wider shadow-lg shrink-0 cursor-pointer active:scale-[0.99]"
            >
              FECHAR COMANDA
            </button>
          </div>
        </div>

        {/* Painel da Lista de Comandas (Slider) */}
        <div
          className={`absolute inset-0 flex flex-col transition-transform duration-300 ease-in-out ${
            showComandasList ? "translate-x-0" : "translate-x-full"
          } ${isLight ? "bg-white text-slate-900" : "bg-[#0a0a0a] text-white"}`}
        >
          <div className={`p-4 border-b flex justify-between items-center shrink-0 ${
            isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/10"
          }`}>
            <h2 className="font-oswald text-lg md:text-xl uppercase tracking-wider font-bold">
              Comandas abertas ({comandasAbertas.length})
            </h2>
            {activeComandaId && (
              <button
                onClick={() => setShowComandasList(false)}
                className="bg-[#d10a0a] text-white hover:bg-[#b00808] px-3.5 py-1.5 font-oswald uppercase text-xs tracking-widest rounded shadow transition-colors text-center inline-flex items-center font-bold cursor-pointer"
              >
                Voltar
              </button>
            )}
          </div>

          <div className={`p-3 border-b shrink-0 ${
            isLight ? "border-slate-200" : "border-white/10"
          }`}>
            <div className="relative">
              <MagnifyingGlass
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={16}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar Cliente ou Armário..."
                className={`w-full p-2.5 pl-9 outline-none rounded text-sm font-barlow border ${
                  isLight
                    ? "bg-slate-50 border-slate-300 text-slate-900 focus:border-[#d10a0a]"
                    : "bg-[#111] border-white/10 text-white focus:border-[#d10a0a]"
                }`}
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 flex flex-col gap-3 custom-scrollbar">
            <div className="grid grid-cols-3 gap-2.5 pb-8">
              {comandasAbertas
                .filter(
                  (c) =>
                    c.clienteNome
                      ?.toLowerCase()
                      .includes(searchTerm.toLowerCase()) ||
                    String(c.armarioNumero).includes(searchTerm),
                )
                .map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveComandaId(c.id)}
                    className={`border p-3 rounded flex flex-col items-center justify-center gap-1.5 hover:border-[#d10a0a] transition-all text-center aspect-square ${
                      isLight
                        ? "bg-white border-slate-200 hover:bg-indigo-50/50 shadow-sm"
                        : "bg-black border-white/10 hover:bg-[#d10a0a]/5"
                    }`}
                  >
                    <Receipt size={22} className="text-[#d10a0a]" />
                    <h3 className="font-oswald font-black text-xl leading-none">
                      #{c.armarioNumero}
                    </h3>
                    <p className={`font-barlow text-[11px] font-bold uppercase truncate w-full ${
                      isLight ? "text-slate-600" : "text-gray-400"
                    }`}>
                      {c.clienteNome}
                    </p>
                  </button>
                ))}
              {comandasAbertas.length === 0 && !loading && (
                <div className="col-span-3 py-10 text-center text-gray-400 font-barlow text-sm">
                  Nenhuma comanda aberta no momento.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {showEditClientModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur z-[80] flex items-center justify-center p-4">
           <div className={`p-6 rounded-xl border w-full max-w-lg shadow-2xl transition-colors ${
             isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#111] border-white/10 text-white"
           }`}>
              <h3 className={`font-oswald font-bold text-2xl uppercase mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>Editar Cliente</h3>
              <p className={`font-barlow text-sm mb-4 ${isLight ? "text-slate-500" : "text-gray-400"}`}>Atualize os dados do cliente da comanda. Isso também atualizará no armário.</p>
              
              {/* Opção Rápida de Trocar Cliente por Cadastrado no CRM */}
              <div className={`p-3 rounded-lg border mb-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                isLight ? "bg-indigo-50/70 border-indigo-200" : "bg-[#d10a0a]/10 border-[#d10a0a]/30"
              }`}>
                <div className="flex items-center gap-2">
                  <Users size={20} className="text-[#d10a0a] shrink-0" />
                  <div>
                    <p className={`font-oswald text-xs uppercase font-bold tracking-wider leading-none ${isLight ? "text-slate-800" : "text-white"}`}>
                      Cliente errado na comanda?
                    </p>
                    <p className={`font-barlow text-xs ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                      Vincule a um cliente já cadastrado no banco de dados.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowEditClientModal(false);
                    openSwitchClientModal();
                  }}
                  className="w-full sm:w-auto px-3 py-1.5 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald text-xs uppercase font-bold tracking-wider rounded transition-colors shrink-0 shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowsClockwise size={14} weight="bold" />
                  <span>Trocar por Cadastrado</span>
                </button>
              </div>
              
              <form onSubmit={handleEditClientSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <ValidatedInput
                        label="Nome *"
                        value={editClientNome}
                        onChange={e=>setEditClientNome(formatName(e.target.value))}
                        required
                        placeholder="Nome"
                        error={editClientErrors.nome}
                        onClearError={() => setEditClientErrors({ ...editClientErrors, nome: '' })}
                     />
                     <ValidatedInput
                        label="Sobrenome *"
                        value={editClientSobrenome}
                        onChange={e=>setEditClientSobrenome(formatName(e.target.value))}
                        required
                        placeholder="Sobrenome"
                        error={editClientErrors.sobrenome}
                        onClearError={() => setEditClientErrors({ ...editClientErrors, sobrenome: '' })}
                     />
                  </div>

                  <p className={`font-oswald text-[11px] uppercase tracking-wider mt-2 mb-1 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                     Preencha pelo menos um dado de contato/documento (WhatsApp, E-mail ou CPF) *:
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                     <ValidatedInput
                        label="WhatsApp"
                        value={editClientWhatsapp}
                        onChange={e=>setEditClientWhatsapp(formatPhone(e.target.value))}
                        placeholder="(11) 98029-5452"
                        error={editClientErrors.whatsapp}
                        onClearError={() => setEditClientErrors({ ...editClientErrors, whatsapp: '' })}
                     />
                     <ValidatedInput
                        label="E-mail"
                        type="email"
                        value={editClientEmail}
                        onChange={e=>setEditClientEmail(e.target.value)}
                        placeholder="cliente@email.com"
                        error={editClientErrors.email}
                        onClearError={() => setEditClientErrors({ ...editClientErrors, email: '' })}
                     />
                     <ValidatedInput
                        label="CPF"
                        value={editClientCpf}
                        onChange={e=>setEditClientCpf(formatCPF(e.target.value))}
                        placeholder="000.000.000-00"
                        error={editClientErrors.cpf}
                        onClearError={() => setEditClientErrors({ ...editClientErrors, cpf: '' })}
                     />
                  </div>
                 
                 <div className={`flex gap-4 pt-4 border-t mt-6 ${isLight ? "border-slate-200" : "border-white/10"}`}>
                    <button type="button" onClick={() => setShowEditClientModal(false)} className={`flex-1 font-oswald uppercase tracking-widest py-3 rounded transition-colors ${isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-white/5 text-white hover:bg-white/10"}`}>Cancelar</button>
                    <button type="submit" disabled={loading} className="flex-1 bg-[#d10a0a] text-white font-oswald font-bold text-lg uppercase py-3 rounded hover:bg-[#b00808] transition-colors disabled:opacity-50 shadow-md">
                       {loading ? 'Salvando...' : 'Salvar Alterações'}
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}

      {showSwitchClientModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur z-[85] flex items-center justify-center p-4">
          <div className={`p-6 rounded-xl border w-full max-w-lg shadow-2xl transition-all ${
            isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#111] border-white/10 text-white"
          }`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-[#d10a0a] text-white text-xs font-oswald font-black px-2 py-0.5 rounded uppercase">
                    Armário #{comanda?.armarioNumero}
                  </span>
                  <h3 className={`font-oswald font-bold text-2xl uppercase ${isLight ? "text-slate-900" : "text-white"}`}>
                    Trocar Cliente da Comanda
                  </h3>
                </div>
                <p className={`font-barlow text-xs mt-1 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                  Cliente atual na comanda: <strong className="text-[#d10a0a] font-bold">{comanda?.clienteNome || "Sem Nome"}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSwitchClientModal(false)}
                className="text-gray-400 hover:text-white p-1 rounded hover:bg-white/10 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Input de Busca */}
            <div className="relative mb-4">
              <MagnifyingGlass size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                autoFocus
                value={switchSearchTerm}
                onChange={(e) => setSwitchSearchTerm(e.target.value)}
                placeholder="Buscar por nome, WhatsApp, e-mail ou CPF..."
                className={`w-full pl-10 pr-10 py-3 rounded-lg border font-barlow text-sm outline-none transition-all ${
                  isLight
                    ? "bg-slate-50 border-slate-300 text-slate-900 focus:border-[#d10a0a] focus:bg-white"
                    : "bg-black/50 border-white/10 text-white focus:border-[#d10a0a]"
                }`}
              />
              {switchSearchTerm && (
                <button
                  type="button"
                  onClick={() => setSwitchSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Lista de Resultados */}
            <div className="max-h-[340px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {switchIsSearching && (
                <div className="py-8 text-center text-gray-400 font-barlow text-sm flex items-center justify-center gap-2">
                  <ArrowsClockwise size={18} className="animate-spin text-[#d10a0a]" />
                  <span>Buscando na base de contatos...</span>
                </div>
              )}

              {!switchIsSearching && switchSearchTerm.trim().length >= 2 && switchSearchResults.length === 0 && (
                <div className="py-8 text-center text-gray-400 font-barlow text-sm">
                  Nenhum cliente encontrado com "<strong className={isLight ? "text-slate-800" : "text-white"}>{switchSearchTerm}</strong>".
                </div>
              )}

              {!switchIsSearching && switchSearchTerm.trim().length < 2 && (
                <div className="py-8 text-center text-gray-500 font-barlow text-xs">
                  Digite ao menos 2 caracteres para pesquisar na base de contatos.
                </div>
              )}

              {!switchIsSearching && switchSearchResults.map((client) => (
                <div
                  key={client.id}
                  className={`p-3 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                    isLight
                      ? "bg-slate-50 hover:bg-indigo-50/50 border-slate-200"
                      : "bg-white/5 hover:bg-white/10 border-white/5"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`font-oswald font-bold text-sm uppercase truncate ${isLight ? "text-slate-900" : "text-white"}`}>
                        {client.name}
                      </span>
                      {client.isVip && (
                        <span className="text-[10px] uppercase font-black px-1.5 py-0.2 rounded bg-amber-400 text-black">
                          VIP
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs font-mono text-gray-400 flex-wrap">
                      {client.whatsapp && (
                        <span>📞 {formatPhone(client.whatsapp)}</span>
                      )}
                      {client.email && (
                        <span className="truncate max-w-[180px]">✉️ {client.email}</span>
                      )}
                      {client.cpf && (
                        <span>🆔 {client.cpf}</span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={switchingClient}
                    onClick={() => {
                      if (window.confirm(`Deseja vincular a Comanda #${comanda?.armarioNumero} ao cliente "${client.name}"?`)) {
                        executeSwitchClient(client);
                      }
                    }}
                    className="px-3 py-2 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald text-xs uppercase font-bold tracking-wider rounded transition-colors shrink-0 shadow-sm flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Check size={14} weight="bold" />
                    <span>{switchingClient ? "Vinculando..." : "Vincular"}</span>
                  </button>
                </div>
              ))}
            </div>

            <div className={`pt-4 border-t mt-4 flex justify-end ${isLight ? "border-slate-200" : "border-white/10"}`}>
              <button
                type="button"
                onClick={() => setShowSwitchClientModal(false)}
                className={`px-5 py-2.5 font-oswald uppercase tracking-widest text-xs rounded transition-colors cursor-pointer ${
                  isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-white/5 text-white hover:bg-white/10"
                }`}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditProductModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur z-[80] flex items-center justify-center p-4">
           <div className={`p-6 rounded-xl border w-full ${editProductEmbalagem === 'Combo' ? 'max-w-xl' : 'max-w-md'} max-h-[92vh] overflow-y-auto custom-scrollbar shadow-2xl transition-all ${
             isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#111] border-white/10 text-white"
           }`}>
              <h3 className={`font-oswald font-bold text-2xl uppercase mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>Editar Produto</h3>
              <p className={`font-barlow text-sm mb-6 ${isLight ? "text-slate-500" : "text-gray-400"}`}>Altere as informações deste produto e atualize o estoque.</p>
              
              <form onSubmit={handleEditProductSubmit} className="space-y-4">
                  {/* Status do Produto no Balcão: Ativo / Inativo */}
                  <div>
                     <label className={`block font-oswald uppercase tracking-widest text-xs mb-1.5 ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                       Status do Produto no Balcão PDV
                     </label>
                     <div className="grid grid-cols-2 gap-2">
                       <button
                         type="button"
                         onClick={() => setEditProductAtivo(true)}
                         className={`py-2 px-3 rounded-lg border font-oswald text-xs uppercase font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                           editProductAtivo
                             ? "bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 ring-2 ring-emerald-500/30"
                             : isLight
                               ? "bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600"
                               : "bg-white/5 border-white/10 text-gray-400 hover:text-white"
                         }`}
                       >
                         <Check size={14} weight="bold" />
                         Ativo
                       </button>
                       <button
                         type="button"
                         onClick={() => setEditProductAtivo(false)}
                         className={`py-2 px-3 rounded-lg border font-oswald text-xs uppercase font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                           !editProductAtivo
                             ? "bg-red-500/15 border-red-500 text-red-600 dark:text-red-400 ring-2 ring-red-500/30"
                             : isLight
                               ? "bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600"
                               : "bg-white/5 border-white/10 text-gray-400 hover:text-white"
                         }`}
                       >
                         <X size={14} weight="bold" />
                         Inativo
                       </button>
                     </div>
                     {!editProductAtivo && (
                       <p className="text-[11px] font-barlow text-gray-400 mt-1">
                         Item inativo: será exibido acinzentado no balcão e não poderá ser vendido na comanda até ser reativado.
                       </p>
                     )}
                  </div>

                  <div>
                     <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 ${isLight ? "text-slate-600" : "text-gray-400"}`}>Nome do Produto *</label>
                     <input type="text" value={editProductName} onChange={e=>setEditProductName(e.target.value)} className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm ${isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"}`} required />
                  </div>

                  <div>
                     <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                       Embalagem (Especificação) *
                     </label>
                     <select 
                       value={editProductEmbalagem} 
                       onChange={e => {
                         const val = e.target.value;
                         setEditProductEmbalagem(val);
                         const inf = getFracionamentoInfo(val);
                         if (inf.isFracionado) {
                           const curGarrafas = Number(editProductGarrafas) || (Number(editProductStock) > 0 ? Number((Number(editProductStock) / inf.fator).toFixed(1)) : 1);
                           setEditProductGarrafas(String(curGarrafas));
                           setEditProductStock(String(Math.round(curGarrafas * inf.fator)));
                         } else {
                           setEditProductGarrafas("");
                         }
                       }} 
                       className={`w-full p-3 font-barlow font-bold focus:border-[#d10a0a] outline-none rounded border text-sm cursor-pointer ${
                         isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"
                       }`}
                       required
                     >
                       <option value="" disabled>Selecione a Embalagem...</option>
                       {availableEmbalagens.map((embOption) => (
                         <option key={embOption} value={embOption} className={isLight ? "text-slate-900 bg-white" : "text-white bg-black"}>
                           {embOption}
                         </option>
                       ))}
                       {editProductEmbalagem && !availableEmbalagens.includes(editProductEmbalagem) && (
                         <option value={editProductEmbalagem} className={isLight ? "text-slate-900 bg-white" : "text-white bg-black"}>
                           {editProductEmbalagem}
                         </option>
                       )}
                     </select>
                  </div>

                  <div>
                     <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 ${isLight ? "text-slate-600" : "text-gray-400"}`}>Link da Imagem (URL ou Upload)</label>
                     <div className="flex items-center gap-2">
                        {editProductImage && (
                           <div className="w-11 h-11 rounded-lg border border-white/20 overflow-hidden shrink-0 bg-white/5 flex items-center justify-center p-0.5">
                              <img src={editProductImage} alt="Preview" className="w-full h-full object-contain" onError={(e)=>{ e.currentTarget.style.display='none'; }} />
                           </div>
                        )}
                        <input 
                           type="text" 
                           value={editProductImage} 
                           onChange={e=>setEditProductImage(e.target.value)} 
                           onBlur={async (e) => {
                             const val = e.target.value.trim();
                             if (val && !val.startsWith('/products/')) {
                               setIsProcessingImgBg(true);
                               try {
                                 const res = await processProductImageAutoTransparent(val, editProductName);
                                 if (res.success && res.url) setEditProductImage(res.url);
                               } finally {
                                 setIsProcessingImgBg(false);
                               }
                             }
                           }}
                           placeholder="https://exemplo.com/imagem.png ou /products/..."
                           className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm ${isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"}`} 
                        />
                        <label htmlFor="modal-edit-img-upload" className="px-3 py-3 bg-[#d10a0a] hover:bg-[#b00808] text-white rounded cursor-pointer transition-colors flex items-center gap-1 font-oswald uppercase text-xs font-bold tracking-wider shrink-0" title="Upload de Imagem (fundo removido automaticamente)">
                          <span>✨ Foto</span>
                        </label>
                        <input 
                          type="file" 
                          id="modal-edit-img-upload" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setIsProcessingImgBg(true);
                              try {
                                const res = await processProductImageAutoTransparent(file, editProductName);
                                if (res.success && res.url) setEditProductImage(res.url);
                              } finally {
                                setIsProcessingImgBg(false);
                              }
                            }
                          }}
                        />
                     </div>
                     {isProcessingImgBg ? (
                       <p className="text-[11px] text-[#d10a0a] font-barlow mt-1 animate-pulse">✨ Removendo fundo e aplicando transparência automaticamente...</p>
                     ) : (
                       <p className="text-[10px] text-gray-500 mt-0.5">✨ Fundo removido automaticamente em qualquer link ou imagem enviada.</p>
                     )}
                  </div>

                  {/* SE FOR COMBO: RENDERIZA O CONSTRUTOR DE COMBO COM BUSCA, SUBITENS E SOMA */}
                  {editProductEmbalagem === 'Combo' ? (
                     <div className={`p-4 rounded-xl border flex flex-col gap-3 ${
                       isLight ? "bg-indigo-50/60 border-indigo-200" : "bg-[#d10a0a]/5 border-[#d10a0a]/25"
                     }`}>
                       <div className="flex items-center justify-between">
                         <div className="flex items-center gap-2">
                           <Package size={18} className="text-[#d10a0a]" weight="bold" />
                           <span className="font-oswald text-xs uppercase tracking-wider font-bold text-[#d10a0a]">
                             Montagem do Combo &amp; Estoque Inteligente
                           </span>
                         </div>
                         <span className={`text-[10px] font-barlow px-2 py-0.5 rounded font-bold uppercase ${
                           isLight ? "bg-white text-slate-700 border border-slate-200" : "bg-black/60 text-gray-300 border border-white/10"
                         }`}>
                           {editComboItems.length} {editComboItems.length === 1 ? "Item" : "Itens"}
                         </span>
                       </div>

                       {/* Barra de Pesquisa de Produtos */}
                       <div className="relative">
                         <label className={`block font-oswald uppercase tracking-widest text-[11px] mb-1 ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                           Pesquisar Produtos para o Combo
                         </label>
                         <div className="relative flex items-center">
                           <MagnifyingGlass size={16} className="absolute left-3 text-gray-400 pointer-events-none" />
                           <input 
                             type="text" 
                             value={editComboSearch} 
                             onChange={e => setEditComboSearch(e.target.value)}
                             placeholder="Digite o nome do produto (ex: Coca, Gin, Red Bull)..."
                             className={`w-full p-2.5 pl-9 font-barlow text-sm rounded border outline-none focus:border-[#d10a0a] ${
                               isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"
                             }`}
                           />
                           {editComboSearch && (
                             <button 
                               type="button" 
                               onClick={() => setEditComboSearch("")}
                               className="absolute right-2.5 text-xs text-gray-400 hover:text-gray-200 cursor-pointer"
                             >
                               Limpar
                             </button>
                           )}
                         </div>

                         {/* Dropdown de Resultados da Busca */}
                         {editComboSearch.trim().length > 0 && (
                           <div className={`absolute top-full left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-lg border shadow-2xl z-30 flex flex-col ${
                             isLight ? "bg-white border-slate-200 divide-y divide-slate-100" : "bg-[#181818] border-white/15 divide-y divide-white/5"
                           }`}>
                             {(() => {
                               const searchTokens = editComboSearch.toLowerCase().split(/\s+/).filter(Boolean);
                               const results = products.filter(p => {
                                 if (showEditProductModal && p.id === showEditProductModal.id) return false;
                                 if (p.isCombo || (p.embalagem || "").toLowerCase().includes("combo") || p.category?.toLowerCase() === "combos") return false;
                                 const targetStr = `${p.name || p.nome || ""} ${p.codigo || ""} ${p.embalagem || ""} ${p.category || ""}`.toLowerCase();
                                 return searchTokens.every(tok => targetStr.includes(tok));
                               }).slice(0, 8);

                               if (results.length === 0) {
                                 return (
                                   <div className="p-3 text-center text-xs text-gray-400 font-barlow">
                                     Nenhum produto individual encontrado para "{editComboSearch}".
                                   </div>
                                 );
                               }

                               return results.map(p => {
                                 const emb = p.embalagem || p.especificacao || "";
                                 const currentStock = p.estoqueAtual !== undefined ? p.estoqueAtual : 0;
                                 return (
                                   <div key={p.id} className={`p-2.5 flex items-center justify-between gap-2 transition-colors ${
                                     isLight ? "hover:bg-slate-50" : "hover:bg-white/5"
                                   }`}>
                                     <div className="flex items-center gap-2 min-w-0">
                                       {p.image || p.imagem ? (
                                         <img src={p.image || p.imagem} alt={p.name} className="w-8 h-8 object-contain shrink-0 rounded bg-white/5 p-0.5" onError={e=>e.currentTarget.style.display='none'} />
                                       ) : (
                                         <div className="w-8 h-8 rounded bg-gray-500/10 flex items-center justify-center text-xs text-gray-400 shrink-0">📦</div>
                                       )}
                                       <div className="min-w-0">
                                         <div className="font-barlow font-bold text-xs uppercase truncate" title={p.name || p.nome}>
                                           {p.name || p.nome}
                                         </div>
                                         <div className="text-[11px] text-gray-400 flex items-center gap-1.5 flex-wrap">
                                           {emb && <span className="text-[#d10a0a] font-semibold">{emb}</span>}
                                           <span>• R$ {Number(p.price || p.venda || 0).toFixed(2).replace('.', ',')}</span>
                                           <span>• Estoque: {currentStock} un</span>
                                         </div>
                                       </div>
                                     </div>
                                     <button
                                       type="button"
                                       onClick={() => {
                                         setEditComboItems(prev => {
                                           const exist = prev.find(ci => ci.produtoId === p.id);
                                           if (exist) {
                                             return prev.map(ci => ci.produtoId === p.id ? { ...ci, quantidade: ci.quantidade + 1 } : ci);
                                           }
                                           return [...prev, {
                                             produtoId: p.id,
                                             nome: p.name || p.nome,
                                             embalagem: emb,
                                             preco: Number(p.price || p.venda || 0),
                                             quantidade: 1,
                                             image: p.image || p.imagem || ""
                                           }];
                                         });
                                         setEditComboSearch("");
                                       }}
                                       className="shrink-0 px-2.5 py-1 rounded bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald text-xs uppercase font-bold tracking-wider cursor-pointer transition-colors flex items-center gap-1"
                                     >
                                       <Plus size={12} weight="bold" /> Adicionar
                                     </button>
                                   </div>
                                 );
                               });
                             })()}
                           </div>
                         )}
                       </div>

                       {/* Lista de Itens do Combo */}
                       <div className={`rounded-lg border overflow-hidden flex flex-col ${
                         isLight ? "bg-white border-slate-200" : "bg-black/60 border-white/10"
                       }`}>
                         {editComboItems.length === 0 ? (
                           <div className="p-4 text-center text-xs text-gray-400 font-barlow flex flex-col items-center gap-1">
                             <Package size={24} className="opacity-40 text-gray-400 mb-0.5" />
                             <span>Nenhum item adicionado a este combo ainda.</span>
                             <span className="text-[11px] text-gray-500">Use o campo de busca acima para pesquisar e adicionar produtos.</span>
                           </div>
                         ) : (
                           <div className="divide-y divide-white/5 max-h-52 overflow-y-auto custom-scrollbar">
                             {editComboItems.map((ci, idx) => {
                               const itemProd = products.find(p => p.id === ci.produtoId);
                               const currentStock = itemProd && itemProd.estoqueAtual !== undefined ? itemProd.estoqueAtual : undefined;
                               const subTotal = (Number(ci.preco) || 0) * (Number(ci.quantidade) || 1);

                               return (
                                 <div key={ci.produtoId || idx} className={`p-2.5 flex items-center justify-between gap-2 text-xs font-barlow ${
                                   isLight ? "hover:bg-slate-50" : "hover:bg-white/[0.02]"
                                 }`}>
                                   <div className="flex items-center gap-2 min-w-0 flex-1">
                                     {ci.image ? (
                                       <img src={ci.image} alt={ci.nome} className="w-7 h-7 object-contain shrink-0 rounded bg-white/5 p-0.5" onError={e=>e.currentTarget.style.display='none'} />
                                     ) : (
                                       <div className="w-7 h-7 rounded bg-gray-500/10 flex items-center justify-center text-xs text-gray-400 shrink-0">🍹</div>
                                     )}
                                     <div className="min-w-0 flex-1">
                                       <div className="font-bold uppercase truncate" title={ci.nome}>
                                         {ci.nome}
                                       </div>
                                       <div className="text-[11px] text-gray-400 flex items-center gap-1.5 flex-wrap">
                                         {ci.embalagem && <span className="text-[#d10a0a] font-semibold">{ci.embalagem}</span>}
                                         <span>Unit: R$ {Number(ci.preco || 0).toFixed(2).replace('.', ',')}</span>
                                         {currentStock !== undefined && (
                                           <span className={currentStock <= 0 ? "text-red-400 font-bold" : "text-emerald-400 font-bold"}>
                                             • Est: {currentStock} un
                                           </span>
                                         )}
                                       </div>
                                     </div>
                                   </div>

                                   {/* Controles de Quantidade e Subtotal */}
                                   <div className="flex items-center gap-2.5 shrink-0">
                                     <div className={`flex items-center rounded border overflow-hidden ${
                                       isLight ? "bg-slate-100 border-slate-300" : "bg-black border-white/20"
                                     }`}>
                                       <button
                                         type="button"
                                         onClick={() => {
                                           if (ci.quantidade <= 1) {
                                             setEditComboItems(prev => prev.filter(item => item.produtoId !== ci.produtoId));
                                           } else {
                                             setEditComboItems(prev => prev.map(item => item.produtoId === ci.produtoId ? { ...item, quantidade: item.quantidade - 1 } : item));
                                           }
                                         }}
                                         className="px-2 py-1 hover:bg-[#d10a0a] hover:text-white transition-colors cursor-pointer"
                                         title="Diminuir quantidade"
                                       >
                                         <Minus size={12} weight="bold" />
                                       </button>
                                       <span className="w-6 text-center font-bold font-mono text-xs">
                                         {ci.quantidade}
                                       </span>
                                       <button
                                         type="button"
                                         onClick={() => {
                                           setEditComboItems(prev => prev.map(item => item.produtoId === ci.produtoId ? { ...item, quantidade: item.quantidade + 1 } : item));
                                         }}
                                         className="px-2 py-1 hover:bg-[#d10a0a] hover:text-white transition-colors cursor-pointer"
                                         title="Aumentar quantidade"
                                       >
                                         <Plus size={12} weight="bold" />
                                       </button>
                                     </div>

                                     <span className="font-bold text-xs text-[#d10a0a] font-mono min-w-[65px] text-right">
                                       R$ {subTotal.toFixed(2).replace('.', ',')}
                                     </span>

                                     <button
                                       type="button"
                                       onClick={() => setEditComboItems(prev => prev.filter(item => item.produtoId !== ci.produtoId))}
                                       className="text-gray-400 hover:text-red-500 p-1 transition-colors cursor-pointer"
                                       title="Remover item do combo"
                                     >
                                       <Trash size={15} weight="bold" />
                                     </button>
                                   </div>
                                 </div>
                               );
                             })}
                           </div>
                         )}
                       </div>

                       {/* Boxes Lado a Lado: Somatória dos Itens e Valor Final do Combo */}
                       {(() => {
                         const somaItens = editComboItems.reduce((acc, ci) => acc + (Number(ci.preco || 0) * Number(ci.quantidade || 1)), 0);
                         const totalQtd = editComboItems.reduce((acc, ci) => acc + Number(ci.quantidade || 1), 0);

                         return (
                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                             {/* Caixa 1: Somatória dos Itens */}
                             <div className={`p-3 rounded-lg border flex flex-col justify-between ${
                               isLight ? "bg-white border-slate-200" : "bg-black/60 border-white/15"
                             }`}>
                               <div className="flex items-center justify-between mb-1">
                                 <label className={`block font-oswald uppercase tracking-wider text-[11px] font-bold ${
                                   isLight ? "text-slate-600" : "text-gray-400"
                                 }`}>
                                   Somatória dos Itens
                                 </label>
                                 <span className="text-[10px] text-gray-400 font-mono">
                                   {totalQtd} un
                                 </span>
                               </div>
                               <div className="flex items-baseline justify-between">
                                 <span className={`text-xl font-black font-oswald ${isLight ? "text-slate-800" : "text-gray-200"}`}>
                                   R$ {somaItens.toFixed(2).replace('.', ',')}
                                 </span>
                                 <button
                                   type="button"
                                   onClick={() => setEditProductPrice(String(somaItens.toFixed(2)))}
                                   className="text-[10px] text-[#d10a0a] hover:underline font-bold uppercase tracking-wider cursor-pointer"
                                   title="Copiar valor da soma para o valor de venda"
                                 >
                                   Sugerir Soma
                                 </button>
                               </div>
                             </div>

                             {/* Caixa 2: Definir Valor Final do Combo */}
                             <div className={`p-3 rounded-lg border flex flex-col justify-between ${
                               isLight ? "bg-white border-[#d10a0a]/30 ring-1 ring-[#d10a0a]/20" : "bg-black/60 border-[#d10a0a]/40 ring-1 ring-[#d10a0a]/20"
                             }`}>
                               <label className="block font-oswald uppercase tracking-wider text-[11px] font-bold text-[#d10a0a] mb-1">
                                 Valor Final do Combo (R$) *
                               </label>
                               <div className="flex items-center gap-1.5">
                                 <span className="font-bold text-sm text-[#d10a0a] font-mono">R$</span>
                                 <input 
                                   type="text" 
                                   value={editProductPrice} 
                                   onChange={e => setEditProductPrice(e.target.value)} 
                                   placeholder="0,00"
                                   className={`w-full p-1.5 font-barlow focus:border-[#d10a0a] outline-none rounded border text-base font-black text-[#d10a0a] ${
                                     isLight ? "bg-slate-50 border-slate-300" : "bg-black border-white/20"
                                   }`} 
                                   required 
                                 />
                               </div>
                             </div>
                           </div>
                         );
                       })()}

                       <p className={`text-[11px] font-barlow ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                         ⚡ O estoque deste combo é calculado dinamicamente com base nos itens individuais acima. Ao vender o combo na comanda, a quantidade de cada produto será deduzida automaticamente do estoque individual.
                       </p>
                     </div>
                  ) : (
                     <>
                        <div>
                           <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 whitespace-nowrap ${isLight ? "text-slate-600" : "text-gray-400"}`}>Valor de Venda (R$) *</label>
                           <input type="text" value={editProductPrice} onChange={e=>setEditProductPrice(e.target.value)} className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm font-bold text-[#d10a0a] ${isLight ? "bg-slate-50 border-slate-300" : "bg-black border-white/20"}`} required />
                        </div>

                        {/* CONTROLE DE ESTOQUE INTELIGENTE: Fracionado se Copo ou Dose, Direto se Lata/Pet/Long Neck */}
                        {(() => {
                           const editInfo = getFracionamentoInfo(editProductEmbalagem);
                           if (editInfo.isFracionado) {
                             return (
                               <div className={`p-3.5 rounded-lg border ${
                                 isLight ? "bg-indigo-50/70 border-indigo-200" : "bg-[#d10a0a]/5 border-[#d10a0a]/25"
                               }`}>
                                 <div className="flex items-center justify-between mb-2">
                                   <span className="font-oswald text-xs uppercase tracking-wider font-bold text-[#d10a0a] flex items-center gap-1.5">
                                     <span>⚡</span> Fracionamento Inteligente: 1 Garrafa = {editInfo.fator} {editInfo.labelUnidade}
                                   </span>
                                   <span className={`text-[10px] font-barlow px-2 py-0.5 rounded font-bold uppercase ${
                                     isLight ? "bg-white text-slate-700 border border-slate-200" : "bg-black/60 text-gray-300 border border-white/10"
                                   }`}>
                                     Bebida Principal
                                   </span>
                                 </div>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                   <div>
                                     <label className={`block font-oswald uppercase tracking-wider text-xs mb-1 whitespace-nowrap truncate ${isLight ? "text-slate-600" : "text-gray-400"}`} title="Garrafas (Bebida Principal) *">
                                       Garrafas (Principal) *
                                     </label>
                                     <input 
                                       type="number" 
                                       step="0.5" 
                                       min="0" 
                                       value={editProductGarrafas} 
                                       onChange={e => {
                                         const val = e.target.value;
                                         setEditProductGarrafas(val);
                                         const g = Number(val) || 0;
                                         setEditProductStock(String(Math.round(g * editInfo.fator)));
                                       }} 
                                       placeholder="Ex: 1, 2, 5..."
                                       className={`w-full p-2.5 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm font-bold ${
                                         isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"
                                       }`} 
                                     />
                                   </div>
                                   <div>
                                     <label className={`block font-oswald uppercase tracking-wider text-xs mb-1 whitespace-nowrap truncate ${isLight ? "text-slate-600" : "text-gray-400"}`} title={`Rendimento Fixo (${editInfo.labelUnidade})`}>
                                       Rendimento ({editInfo.labelUnidade}) [Fixo]
                                     </label>
                                     <input 
                                       type="number" 
                                       readOnly 
                                       tabIndex={-1}
                                       value={Math.round((Number(editProductGarrafas) || 0) * editInfo.fator)} 
                                       className={`w-full p-2.5 font-barlow outline-none rounded border text-sm font-bold text-[#d10a0a] cursor-not-allowed select-none ${
                                         isLight ? "bg-slate-100 border-slate-300" : "bg-black/50 border-white/10"
                                       }`} 
                                     />
                                   </div>
                                 </div>
                                 <p className={`text-[11px] font-barlow mt-2 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                                   💡 O rendimento em {editInfo.labelUnidade.toLowerCase()} é um campo fixo calculado automaticamente pela multiplicação da garrafa principal (1 garrafa = {editInfo.fator} {editInfo.labelUnidade.toLowerCase()}).
                                 </p>
                               </div>
                             );
                           }

                           return (
                             <div>
                               <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 whitespace-nowrap ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                                 Estoque Atual (Unidades)
                               </label>
                               <input 
                                 type="number" 
                                 min="0" 
                                 value={editProductStock} 
                                 onChange={e => setEditProductStock(e.target.value)} 
                                 className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm ${isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"}`} 
                               />
                             </div>
                           );
                        })()}
                     </>
                  )}
                  
                  <div className={`flex gap-4 pt-4 border-t mt-6 ${isLight ? "border-slate-200" : "border-white/10"}`}>
                    <button type="button" onClick={() => setShowEditProductModal(null)} className={`flex-1 font-oswald uppercase tracking-widest py-3 rounded transition-colors ${isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-white/5 text-white hover:bg-white/10"}`}>Cancelar</button>
                    <button type="submit" disabled={loading} className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-lg uppercase py-3 rounded transition-colors disabled:opacity-50 shadow-md flex items-center justify-center gap-2 cursor-pointer">
                       {loading ? 'Salvando...' : 'OK'}
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}

      {/* MODAL ADICIONAR ITEM POR CATEGORIA */}
      {showAddProductModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur z-[80] flex items-center justify-center p-4">
           <div className={`p-6 rounded-xl border w-full ${newProductEmbalagem === 'Combo' ? 'max-w-xl' : 'max-w-lg'} shadow-2xl transition-all max-h-[92vh] overflow-y-auto custom-scrollbar ${
             isLight ? "bg-white border-slate-300 text-slate-800" : "bg-[#111] border-white/10 text-white"
           }`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[#d10a0a]/10 flex items-center justify-center text-[#d10a0a]">
                    <Plus size={18} weight="bold" />
                  </div>
                  <div>
                    <h3 className={`font-oswald font-bold text-xl uppercase ${isLight ? "text-slate-900" : "text-white"}`}>
                      Novo Produto
                    </h3>
                    <p className="font-barlow text-xs text-[#d10a0a] font-bold uppercase tracking-wider">
                      Categoria: {newProductCategory}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className={`text-gray-400 hover:text-white p-1 rounded transition-colors cursor-pointer text-lg font-bold ${
                    isLight ? "hover:text-black" : "hover:text-white"
                  }`}
                  title="Fechar"
                >
                  ✕
                </button>
              </div>

              <p className={`font-barlow text-xs mb-5 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                Preencha as informações do produto. A tributação será herdada automaticamente da categoria e o item ficará visível no cardápio e em todo o sistema.
              </p>
              
              <form onSubmit={handleAddProductSubmit} className="space-y-4">
                  <div>
                     <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 ${isLight ? "text-slate-600" : "text-gray-400"}`}>Nome do Produto *</label>
                     <input 
                       type="text" 
                       value={newProductName} 
                       onChange={e=>setNewProductName(e.target.value)} 
                       placeholder="Ex: COMBO VODKA + ENERGÉTICO, HEINEKEN..." 
                       className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm ${isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"}`} 
                       required 
                       autoFocus
                     />
                  </div>

                  <div>
                     <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                       Embalagem (Especificação) *
                     </label>
                     <select 
                       value={newProductEmbalagem} 
                       onChange={e => {
                         const val = e.target.value;
                         setNewProductEmbalagem(val);
                         const inf = getFracionamentoInfo(val);
                         if (inf.isFracionado) {
                           const curG = Number(newProductGarrafas) || 1;
                           setNewProductGarrafas(String(curG));
                           setNewProductStock(String(Math.round(curG * inf.fator)));
                         } else {
                           setNewProductGarrafas("");
                           setNewProductStock("10");
                         }
                       }} 
                       className={`w-full p-3 font-barlow font-bold focus:border-[#d10a0a] outline-none rounded border text-sm cursor-pointer ${
                         isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"
                       }`}
                       required
                     >
                       <option value="" disabled>Selecione a Embalagem...</option>
                       {availableEmbalagens.map((embOption) => (
                         <option key={embOption} value={embOption} className={isLight ? "text-slate-900 bg-white" : "text-white bg-black"}>
                           {embOption}
                         </option>
                       ))}
                       {newProductEmbalagem && !availableEmbalagens.includes(newProductEmbalagem) && (
                         <option value={newProductEmbalagem} className={isLight ? "text-slate-900 bg-white" : "text-white bg-black"}>
                           {newProductEmbalagem}
                         </option>
                       )}
                     </select>
                  </div>

                  <div>
                     <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 ${isLight ? "text-slate-600" : "text-gray-400"}`}>Link da Imagem (URL ou Upload)</label>
                     <div className="flex items-center gap-2">
                        {newProductImage && (
                           <div className="w-11 h-11 rounded-lg border border-white/20 overflow-hidden shrink-0 bg-white/5 flex items-center justify-center p-0.5">
                              <img src={newProductImage} alt="Preview" className="w-full h-full object-contain" onError={(e)=>{ e.currentTarget.style.display='none'; }} />
                           </div>
                        )}
                        <input 
                           type="text" 
                           value={newProductImage} 
                           onChange={e=>setNewProductImage(e.target.value)} 
                           onBlur={async (e) => {
                             const val = e.target.value.trim();
                             if (val && !val.startsWith('/products/')) {
                               setIsProcessingImgBg(true);
                               try {
                                 const res = await processProductImageAutoTransparent(val, newProductName || 'produto');
                                 if (res.success && res.url) setNewProductImage(res.url);
                               } finally {
                                 setIsProcessingImgBg(false);
                               }
                             }
                           }}
                           placeholder="https://exemplo.com/imagem.png ou /products/..." 
                           className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm ${isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"}`} 
                        />
                        <label htmlFor="modal-add-img-upload" className="px-3 py-3 bg-[#d10a0a] hover:bg-[#b00808] text-white rounded cursor-pointer transition-colors flex items-center gap-1 font-oswald uppercase text-xs font-bold tracking-wider shrink-0" title="Upload de Imagem (fundo removido automaticamente)">
                          <span>✨ Foto</span>
                        </label>
                        <input 
                          type="file" 
                          id="modal-add-img-upload" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setIsProcessingImgBg(true);
                              try {
                                const res = await processProductImageAutoTransparent(file, newProductName || 'produto');
                                if (res.success && res.url) setNewProductImage(res.url);
                              } finally {
                                setIsProcessingImgBg(false);
                              }
                            }
                          }}
                        />
                     </div>
                     {isProcessingImgBg ? (
                       <p className="text-[11px] text-[#d10a0a] font-barlow mt-1 animate-pulse">✨ Removendo fundo e aplicando transparência automaticamente...</p>
                     ) : (
                       <p className="text-[10px] text-gray-500 mt-0.5">✨ Fundo removido automaticamente em qualquer link ou imagem enviada.</p>
                     )}
                  </div>

                  {/* SE FOR COMBO: RENDERIZA O CONSTRUTOR DE COMBO COM BUSCA, SUBITENS E SOMA */}
                  {newProductEmbalagem === 'Combo' ? (
                     <div className={`p-4 rounded-xl border flex flex-col gap-3 ${
                       isLight ? "bg-indigo-50/60 border-indigo-200" : "bg-[#d10a0a]/5 border-[#d10a0a]/25"
                     }`}>
                       <div className="flex items-center justify-between">
                         <div className="flex items-center gap-2">
                           <Package size={18} className="text-[#d10a0a]" weight="bold" />
                           <span className="font-oswald text-xs uppercase tracking-wider font-bold text-[#d10a0a]">
                             Montagem do Combo &amp; Estoque Inteligente
                           </span>
                         </div>
                         <span className={`text-[10px] font-barlow px-2 py-0.5 rounded font-bold uppercase ${
                           isLight ? "bg-white text-slate-700 border border-slate-200" : "bg-black/60 text-gray-300 border border-white/10"
                         }`}>
                           {newComboItems.length} {newComboItems.length === 1 ? "Item" : "Itens"}
                         </span>
                       </div>

                       {/* Barra de Pesquisa de Produtos */}
                       <div className="relative">
                         <label className={`block font-oswald uppercase tracking-widest text-[11px] mb-1 ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                           Pesquisar Produtos para o Combo
                         </label>
                         <div className="relative flex items-center">
                           <MagnifyingGlass size={16} className="absolute left-3 text-gray-400 pointer-events-none" />
                           <input 
                             type="text" 
                             value={newComboSearch} 
                             onChange={e => setNewComboSearch(e.target.value)}
                             placeholder="Digite o nome do produto (ex: Coca, Gin, Red Bull)..."
                             className={`w-full p-2.5 pl-9 font-barlow text-sm rounded border outline-none focus:border-[#d10a0a] ${
                               isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"
                             }`}
                           />
                           {newComboSearch && (
                             <button 
                               type="button" 
                               onClick={() => setNewComboSearch("")}
                               className="absolute right-2.5 text-xs text-gray-400 hover:text-gray-200 cursor-pointer"
                             >
                               Limpar
                             </button>
                           )}
                         </div>

                         {/* Dropdown de Resultados da Busca */}
                         {newComboSearch.trim().length > 0 && (
                           <div className={`absolute top-full left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-lg border shadow-2xl z-30 flex flex-col ${
                             isLight ? "bg-white border-slate-200 divide-y divide-slate-100" : "bg-[#181818] border-white/15 divide-y divide-white/5"
                           }`}>
                             {(() => {
                               const searchTokens = newComboSearch.toLowerCase().split(/\s+/).filter(Boolean);
                               const results = products.filter(p => {
                                 if (p.isCombo || (p.embalagem || "").toLowerCase().includes("combo") || p.category?.toLowerCase() === "combos") return false;
                                 const targetStr = `${p.name || p.nome || ""} ${p.codigo || ""} ${p.embalagem || ""} ${p.category || ""}`.toLowerCase();
                                 return searchTokens.every(tok => targetStr.includes(tok));
                               }).slice(0, 8);

                               if (results.length === 0) {
                                 return (
                                   <div className="p-3 text-center text-xs text-gray-400 font-barlow">
                                     Nenhum produto individual encontrado para "{newComboSearch}".
                                   </div>
                                 );
                               }

                               return results.map(p => {
                                 const emb = p.embalagem || p.especificacao || "";
                                 const currentStock = p.estoqueAtual !== undefined ? p.estoqueAtual : 0;
                                 return (
                                   <div key={p.id} className={`p-2.5 flex items-center justify-between gap-2 transition-colors ${
                                     isLight ? "hover:bg-slate-50" : "hover:bg-white/5"
                                   }`}>
                                     <div className="flex items-center gap-2 min-w-0">
                                       {p.image || p.imagem ? (
                                         <img src={p.image || p.imagem} alt={p.name} className="w-8 h-8 object-contain shrink-0 rounded bg-white/5 p-0.5" onError={e=>e.currentTarget.style.display='none'} />
                                       ) : (
                                         <div className="w-8 h-8 rounded bg-gray-500/10 flex items-center justify-center text-xs text-gray-400 shrink-0">📦</div>
                                       )}
                                       <div className="min-w-0">
                                         <div className="font-barlow font-bold text-xs uppercase truncate" title={p.name || p.nome}>
                                           {p.name || p.nome}
                                         </div>
                                         <div className="text-[11px] text-gray-400 flex items-center gap-1.5 flex-wrap">
                                           {emb && <span className="text-[#d10a0a] font-semibold">{emb}</span>}
                                           <span>• R$ {Number(p.price || p.venda || 0).toFixed(2).replace('.', ',')}</span>
                                           <span>• Estoque: {currentStock} un</span>
                                         </div>
                                       </div>
                                     </div>
                                     <button
                                       type="button"
                                       onClick={() => {
                                         setNewComboItems(prev => {
                                           const exist = prev.find(ci => ci.produtoId === p.id);
                                           if (exist) {
                                             return prev.map(ci => ci.produtoId === p.id ? { ...ci, quantidade: ci.quantidade + 1 } : ci);
                                           }
                                           return [...prev, {
                                             produtoId: p.id,
                                             nome: p.name || p.nome,
                                             embalagem: emb,
                                             preco: Number(p.price || p.venda || 0),
                                             quantidade: 1,
                                             image: p.image || p.imagem || ""
                                           }];
                                         });
                                         setNewComboSearch("");
                                       }}
                                       className="shrink-0 px-2.5 py-1 rounded bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald text-xs uppercase font-bold tracking-wider cursor-pointer transition-colors flex items-center gap-1"
                                     >
                                       <Plus size={12} weight="bold" /> Adicionar
                                     </button>
                                   </div>
                                 );
                               });
                             })()}
                           </div>
                         )}
                       </div>

                       {/* Lista de Itens do Combo */}
                       <div className={`rounded-lg border overflow-hidden flex flex-col ${
                         isLight ? "bg-white border-slate-200" : "bg-black/60 border-white/10"
                       }`}>
                         {newComboItems.length === 0 ? (
                           <div className="p-4 text-center text-xs text-gray-400 font-barlow flex flex-col items-center gap-1">
                             <Package size={24} className="opacity-40 text-gray-400 mb-0.5" />
                             <span>Nenhum item adicionado a este combo ainda.</span>
                             <span className="text-[11px] text-gray-500">Use o campo de busca acima para pesquisar e adicionar produtos.</span>
                           </div>
                         ) : (
                           <div className="divide-y divide-white/5 max-h-52 overflow-y-auto custom-scrollbar">
                             {newComboItems.map((ci, idx) => {
                               const itemProd = products.find(p => p.id === ci.produtoId);
                               const currentStock = itemProd && itemProd.estoqueAtual !== undefined ? itemProd.estoqueAtual : undefined;
                               const subTotal = (Number(ci.preco) || 0) * (Number(ci.quantidade) || 1);

                               return (
                                 <div key={ci.produtoId || idx} className={`p-2.5 flex items-center justify-between gap-2 text-xs font-barlow ${
                                   isLight ? "hover:bg-slate-50" : "hover:bg-white/[0.02]"
                                 }`}>
                                   <div className="flex items-center gap-2 min-w-0 flex-1">
                                     {ci.image ? (
                                       <img src={ci.image} alt={ci.nome} className="w-7 h-7 object-contain shrink-0 rounded bg-white/5 p-0.5" onError={e=>e.currentTarget.style.display='none'} />
                                     ) : (
                                       <div className="w-7 h-7 rounded bg-gray-500/10 flex items-center justify-center text-xs text-gray-400 shrink-0">🍹</div>
                                     )}
                                     <div className="min-w-0 flex-1">
                                       <div className="font-bold uppercase truncate" title={ci.nome}>
                                         {ci.nome}
                                       </div>
                                       <div className="text-[11px] text-gray-400 flex items-center gap-1.5 flex-wrap">
                                         {ci.embalagem && <span className="text-[#d10a0a] font-semibold">{ci.embalagem}</span>}
                                         <span>Unit: R$ {Number(ci.preco || 0).toFixed(2).replace('.', ',')}</span>
                                         {currentStock !== undefined && (
                                           <span className={currentStock <= 0 ? "text-red-400 font-bold" : "text-emerald-400 font-bold"}>
                                             • Est: {currentStock} un
                                           </span>
                                         )}
                                       </div>
                                     </div>
                                   </div>

                                   {/* Controles de Quantidade e Subtotal */}
                                   <div className="flex items-center gap-2.5 shrink-0">
                                     <div className={`flex items-center rounded border overflow-hidden ${
                                       isLight ? "bg-slate-100 border-slate-300" : "bg-black border-white/20"
                                     }`}>
                                       <button
                                         type="button"
                                         onClick={() => {
                                           if (ci.quantidade <= 1) {
                                             setNewComboItems(prev => prev.filter(item => item.produtoId !== ci.produtoId));
                                           } else {
                                             setNewComboItems(prev => prev.map(item => item.produtoId === ci.produtoId ? { ...item, quantidade: item.quantidade - 1 } : item));
                                           }
                                         }}
                                         className="px-2 py-1 hover:bg-[#d10a0a] hover:text-white transition-colors cursor-pointer"
                                         title="Diminuir quantidade"
                                       >
                                         <Minus size={12} weight="bold" />
                                       </button>
                                       <span className="w-6 text-center font-bold font-mono text-xs">
                                         {ci.quantidade}
                                       </span>
                                       <button
                                         type="button"
                                         onClick={() => {
                                           setNewComboItems(prev => prev.map(item => item.produtoId === ci.produtoId ? { ...item, quantidade: item.quantidade + 1 } : item));
                                         }}
                                         className="px-2 py-1 hover:bg-[#d10a0a] hover:text-white transition-colors cursor-pointer"
                                         title="Aumentar quantidade"
                                       >
                                         <Plus size={12} weight="bold" />
                                       </button>
                                     </div>

                                     <span className="font-bold text-xs text-[#d10a0a] font-mono min-w-[65px] text-right">
                                       R$ {subTotal.toFixed(2).replace('.', ',')}
                                     </span>

                                     <button
                                       type="button"
                                       onClick={() => setNewComboItems(prev => prev.filter(item => item.produtoId !== ci.produtoId))}
                                       className="text-gray-400 hover:text-red-500 p-1 transition-colors cursor-pointer"
                                       title="Remover item do combo"
                                     >
                                       <Trash size={15} weight="bold" />
                                     </button>
                                   </div>
                                 </div>
                               );
                             })}
                           </div>
                         )}
                       </div>

                       {/* Boxes Lado a Lado: Somatória dos Itens e Valor Final do Combo */}
                       {(() => {
                         const somaItens = newComboItems.reduce((acc, ci) => acc + (Number(ci.preco || 0) * Number(ci.quantidade || 1)), 0);
                         const totalQtd = newComboItems.reduce((acc, ci) => acc + Number(ci.quantidade || 1), 0);

                         return (
                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                             {/* Caixa 1: Somatória dos Itens */}
                             <div className={`p-3 rounded-lg border flex flex-col justify-between ${
                               isLight ? "bg-white border-slate-200" : "bg-black/60 border-white/15"
                             }`}>
                               <div className="flex items-center justify-between mb-1">
                                 <label className={`block font-oswald uppercase tracking-wider text-[11px] font-bold ${
                                   isLight ? "text-slate-600" : "text-gray-400"
                                 }`}>
                                   Somatória dos Itens
                                 </label>
                                 <span className="text-[10px] text-gray-400 font-mono">
                                   {totalQtd} un
                                 </span>
                               </div>
                               <div className="flex items-baseline justify-between">
                                 <span className={`text-xl font-black font-oswald ${isLight ? "text-slate-800" : "text-gray-200"}`}>
                                   R$ {somaItens.toFixed(2).replace('.', ',')}
                                 </span>
                                 <button
                                   type="button"
                                   onClick={() => setNewProductPrice(String(somaItens.toFixed(2)))}
                                   className="text-[10px] text-[#d10a0a] hover:underline font-bold uppercase tracking-wider cursor-pointer"
                                   title="Copiar valor da soma para o valor de venda"
                                 >
                                   Sugerir Soma
                                 </button>
                               </div>
                             </div>

                             {/* Caixa 2: Definir Valor Final do Combo */}
                             <div className={`p-3 rounded-lg border flex flex-col justify-between ${
                               isLight ? "bg-white border-[#d10a0a]/30 ring-1 ring-[#d10a0a]/20" : "bg-black/60 border-[#d10a0a]/40 ring-1 ring-[#d10a0a]/20"
                             }`}>
                               <label className="block font-oswald uppercase tracking-wider text-[11px] font-bold text-[#d10a0a] mb-1">
                                 Valor Final do Combo (R$) *
                               </label>
                               <div className="flex items-center gap-1.5">
                                 <span className="font-bold text-sm text-[#d10a0a] font-mono">R$</span>
                                 <input 
                                   type="text" 
                                   value={newProductPrice} 
                                   onChange={e => setNewProductPrice(e.target.value)} 
                                   placeholder="0,00"
                                   className={`w-full p-1.5 font-barlow focus:border-[#d10a0a] outline-none rounded border text-base font-black text-[#d10a0a] ${
                                     isLight ? "bg-slate-50 border-slate-300" : "bg-black border-white/20"
                                   }`} 
                                   required 
                                 />
                               </div>
                             </div>
                           </div>
                         );
                       })()}

                       <p className={`text-[11px] font-barlow ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                         ⚡ O estoque deste combo é calculado dinamicamente com base nos itens individuais acima. Ao vender o combo na comanda, a quantidade de cada produto será deduzida automaticamente do estoque individual.
                       </p>
                     </div>
                  ) : (
                     <>
                        <div>
                           <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 whitespace-nowrap ${isLight ? "text-slate-600" : "text-gray-400"}`}>Valor de Venda (R$) *</label>
                           <input 
                             type="text" 
                             value={newProductPrice} 
                             onChange={e=>setNewProductPrice(e.target.value)} 
                             placeholder="0,00"
                             className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm font-bold text-[#d10a0a] ${isLight ? "bg-slate-50 border-slate-300" : "bg-black border-white/20"}`} 
                             required 
                           />
                        </div>

                        {/* CONTROLE DE ESTOQUE INTELIGENTE: Fracionado se Copo ou Dose, Direto se Lata/Pet/Long Neck */}
                        {(() => {
                           const addInfo = getFracionamentoInfo(newProductEmbalagem);
                           if (addInfo.isFracionado) {
                             return (
                               <div className={`p-3.5 rounded-lg border ${
                                 isLight ? "bg-indigo-50/70 border-indigo-200" : "bg-[#d10a0a]/5 border-[#d10a0a]/25"
                               }`}>
                                 <div className="flex items-center justify-between mb-2">
                                   <span className="font-oswald text-xs uppercase tracking-wider font-bold text-[#d10a0a] flex items-center gap-1.5">
                                     <span>⚡</span> Fracionamento Inteligente: 1 Garrafa = {addInfo.fator} {addInfo.labelUnidade}
                                   </span>
                                   <span className={`text-[10px] font-barlow px-2 py-0.5 rounded font-bold uppercase ${
                                     isLight ? "bg-white text-slate-700 border border-slate-200" : "bg-black/60 text-gray-300 border border-white/10"
                                    }`}>
                                     Bebida Principal
                                   </span>
                                 </div>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                   <div>
                                     <label className={`block font-oswald uppercase tracking-wider text-xs mb-1 whitespace-nowrap truncate ${isLight ? "text-slate-600" : "text-gray-400"}`} title="Garrafas (Bebida Principal) *">
                                       Garrafas (Principal) *
                                     </label>
                                     <input 
                                       type="number" 
                                       step="0.5" 
                                       min="0" 
                                       value={newProductGarrafas} 
                                       onChange={e => {
                                         const val = e.target.value;
                                         setNewProductGarrafas(val);
                                         const g = Number(val) || 0;
                                         setNewProductStock(String(Math.round(g * addInfo.fator)));
                                       }} 
                                       placeholder="Ex: 1, 2, 5..."
                                       className={`w-full p-2.5 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm font-bold ${
                                         isLight ? "bg-white border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"
                                       }`} 
                                     />
                                   </div>
                                   <div>
                                     <label className={`block font-oswald uppercase tracking-wider text-xs mb-1 whitespace-nowrap truncate ${isLight ? "text-slate-600" : "text-gray-400"}`} title={`Rendimento Fixo (${addInfo.labelUnidade})`}>
                                       Rendimento ({addInfo.labelUnidade}) [Fixo]
                                     </label>
                                     <input 
                                       type="number" 
                                       readOnly 
                                       tabIndex={-1}
                                       value={Math.round((Number(newProductGarrafas) || 0) * addInfo.fator)} 
                                       className={`w-full p-2.5 font-barlow outline-none rounded border text-sm font-bold text-[#d10a0a] cursor-not-allowed select-none ${
                                         isLight ? "bg-slate-100 border-slate-300" : "bg-black/50 border-white/10"
                                       }`} 
                                     />
                                   </div>
                                 </div>
                                 <p className={`text-[11px] font-barlow mt-2 ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                                   💡 O rendimento em {addInfo.labelUnidade.toLowerCase()} é um campo fixo calculado automaticamente pela multiplicação da garrafa principal (1 garrafa = {addInfo.fator} {addInfo.labelUnidade.toLowerCase()}).
                                 </p>
                               </div>
                             );
                           }

                           return (
                             <div>
                               <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 whitespace-nowrap ${isLight ? "text-slate-600" : "text-gray-400"}`}>
                                 Estoque Inicial (Unidades)
                               </label>
                               <input 
                                 type="number" 
                                 min="0" 
                                 value={newProductStock} 
                                 onChange={e => setNewProductStock(e.target.value)} 
                                 className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm ${isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"}`} 
                               />
                             </div>
                           );
                        })()}

                        {/* Estoque Mínimo e Máximo (Padrão: 10 e 30) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                           <div>
                              <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 whitespace-nowrap ${isLight ? "text-slate-600" : "text-gray-400"}`}>Estoque Mínimo (Padrão 10)</label>
                              <input 
                                type="number" 
                                min="0" 
                                value={newProductMinStock} 
                                onChange={e=>setNewProductMinStock(e.target.value)} 
                                className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm ${isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"}`} 
                                required
                              />
                           </div>
                           <div>
                              <label className={`block font-oswald uppercase tracking-widest text-xs mb-1 whitespace-nowrap ${isLight ? "text-slate-600" : "text-gray-400"}`}>Estoque Máximo (Padrão 30)</label>
                              <input 
                                type="number" 
                                min="0" 
                                value={newProductMaxStock} 
                                onChange={e=>setNewProductMaxStock(e.target.value)} 
                                className={`w-full p-3 font-barlow focus:border-[#d10a0a] outline-none rounded border text-sm ${isLight ? "bg-slate-50 border-slate-300 text-slate-900" : "bg-black border-white/20 text-white"}`} 
                                required
                              />
                           </div>
                        </div>
                     </>
                  )}

                  {/* Informação de Tributação Herdada */}
                  <div className={`p-3 rounded-lg border text-xs font-barlow flex items-center justify-between ${
                    isLight ? "bg-indigo-50/50 border-indigo-200 text-slate-700" : "bg-white/5 border-white/10 text-gray-300"
                  }`}>
                    <div>
                      <span className="font-bold text-[#d10a0a] block uppercase tracking-wider font-oswald">Tributação Herdada</span>
                      <span>Categoria {newProductCategory}</span>
                    </div>
                    <span className="text-emerald-500 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded text-[11px] uppercase tracking-wider">
                      Automático
                    </span>
                  </div>
                  
                  <div className={`flex gap-3 pt-3 border-t mt-5 ${isLight ? "border-slate-200" : "border-white/10"}`}>
                    <button 
                      type="button" 
                      onClick={() => setShowAddProductModal(false)} 
                      className={`flex-1 font-oswald uppercase tracking-widest py-3 rounded transition-colors text-xs font-bold cursor-pointer ${
                        isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-white/5 text-white hover:bg-white/10"
                      }`}
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit" 
                      disabled={savingNewProduct} 
                      className="flex-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-sm uppercase py-3 rounded transition-all disabled:opacity-50 shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                    >
                       <Plus size={16} weight="bold" />
                       {savingNewProduct ? 'Salvando...' : 'Cadastrar Produto'}
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}
